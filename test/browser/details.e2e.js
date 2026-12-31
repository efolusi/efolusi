import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome, SHOWN } from './chrome.js';

// Detail rules of the design system, measured on the rendered pages at 1440 and 390 px, light and dark, in English and
// Indonesian (SITE_URL: the OpenNext Worker preview, `pnpm preview`). Gaps are minimums. A failure lists each fault as
// "<page> <width> <theme> <rule>: <element>: <what>".
//   dividers  a row's divider is drawn across the full row, at one height and thickness; on a tinted cell it stands out
//             at least as much as on a plain one
//   tags      a tag of a list row sits inside the row's hover ground
//   blocks    a code or address block inside a card keeps the card's padding on all four sides
//   focus     a focused field shows one line, its ring: in the styles, and in the screen's pixels across its left edge
//   header    at most one download control, labelled Download, with no Download link in the nav beside it; a GitHub
//             control is the icon alone
//   titles    a list stands under its title, on the same left edge
//   strips    no strip of words moves on its own; it counts the elements of more than three words it examined
//   ground    the sticky header is opaque: with a dark block under it, its pixels are even across the width and equal
//             --surface-page

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const PAGES = ['', '/products', '/about', '/security', '/contact', '/token', '/careers', '/brand', '/terms', '/privacy', '/dpa', '/sla', '/aup', '/cookie', '/trust'];
const SLACK = 1;

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

const MEASURE = `((slack) => {
  const out = [], seen = { dividers: 0, tags: 0, blocks: 0, focus: 0, header: 0, titles: 0, strips: 0 };
  // read before the animations are stopped below
  const moving = new Set([...document.querySelectorAll('marquee'), ...document.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity && a.effect.getKeyframes().some((k) => /translate(X|3d)?\\(\\s*-?[1-9]/.test(k.transform ?? ''))).map((a) => a.effect.target)]);
  const still = document.createElement('style');
  still.textContent = '*{transition:none!important;animation:none!important}';
  document.head.append(still);
  const box = (el) => el.getBoundingClientRect();
  const css = (el) => getComputedStyle(el);
  const shown = (el) => box(el).width > 1 && box(el).height > 1 && css(el).visibility !== 'hidden';
  const name = (el) => (el.getAttribute('name') || el.textContent || el.className || el.tagName).toString().trim().replace(/\\s+/g, ' ').slice(0, 40);
  const fault = (rule, el, what) => out.push(rule + ': ' + name(el) + ': ' + what);
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => rgba(c).slice(0, 3).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

  // every element that could be a strip of words is examined, moving or not
  for (const el of document.querySelectorAll('body, body :not(script, style, template)')) {
    if (el.closest('svg') || el.textContent.trim().split(/\\s+/).length <= 3) continue;
    seen.strips++;
    if (moving.has(el)) fault('strips', el, 'a moving strip of words');
  }

  // what a cell is drawn on: its own fill, else the nearest one behind it
  const ground = (el) => { for (; el; el = el.parentElement) if (rgba(css(el).backgroundColor)[3] === 255) return css(el).backgroundColor; return css(document.body).backgroundColor; };

  // dividers: table rows, and the name and value pairs of a fact list
  const rows = [...document.querySelectorAll('.table tbody tr')].map((tr) => [tr, [...tr.children].filter(shown)]);
  for (const dl of document.querySelectorAll('.facts')) {
    const items = [...dl.children];
    for (let i = 0; i + 1 < items.length; i += 2) rows.push([dl, [items[i], items[i + 1]]]);
  }
  for (const [row, cells] of rows) {
    if (!cells.length) continue;
    seen.dividers++;
    // a table row drawn as one block has one line of its own; so has a pair stacked in one column
    if (row.tagName === 'TR' && css(row).display === 'block') {
      if (row.nextElementSibling && !parseFloat(css(row).borderBottomWidth)) fault('dividers', row, 'no line');
      continue;
    }
    if (cells.length > 1 && box(cells[1]).top >= box(cells[0]).bottom - slack) continue;
    const first = cells[0];
    // the plain divider: its colour on what lies behind the whole table or list
    const plain = contrast(css(first).borderBottomColor, ground(row.closest('table, dl').parentElement));
    for (const cell of cells) {
      if (Math.abs(box(cell).bottom - box(first).bottom) > slack) fault('dividers', cell, 'line at another height');
      if (css(cell).borderBottomWidth !== css(first).borderBottomWidth) fault('dividers', cell, 'line of another thickness');
      if (!parseFloat(css(cell).borderBottomWidth)) fault('dividers', cell, 'no line');
      const tint = css(cell).backgroundColor;
      if (rgba(tint)[3] > 0 && contrast(css(cell).borderBottomColor, tint) < plain - 0.01) fault('dividers', cell, 'line fainter on the tint than on a plain cell');
    }
    if (Math.abs(box(first).left - box(row).left) > slack || Math.abs(box(cells.at(-1)).right - box(row).right) > slack) fault('dividers', first, 'line short of the row');
    for (let i = 1; i < cells.length; i++) if (box(cells[i]).left - box(cells[i - 1]).right > slack) fault('dividers', cells[i], 'line broken between cells');
  }

  // tags inside the row's hover ground
  for (const row of document.querySelectorAll('.prow')) for (const tag of row.querySelectorAll('.badge')) {
    seen.tags++;
    const r = box(row), t = box(tag);
    if (t.left < r.left || t.right > r.right || t.top < r.top || t.bottom > r.bottom) fault('tags', tag, 'outside its row');
  }

  // blocks inside a card
  for (const el of document.querySelectorAll('.card pre, .card .addr, .card .file')) {
    seen.blocks++;
    const card = el.closest('.card'), c = box(card), s = css(card), r = box(el);
    const inset = { Left: r.left - c.left, Right: c.right - r.right, Top: r.top - c.top, Bottom: c.bottom - r.bottom };
    for (const side in inset) {
      const want = parseFloat(s['padding' + side]) + parseFloat(s['border' + side + 'Width']);
      if (inset[side] < want - slack) fault('blocks', el, side + ' inset ' + inset[side].toFixed(1) + ' under ' + want);
    }
  }

  // focus: the ring is the outline, with the shadow on the same band in the same colour; the field's own border is
  // transparent, and nothing around it changes
  const look = (el) => [css(el).outlineStyle, css(el).boxShadow, css(el).borderTopColor].join('|');
  for (const field of document.querySelectorAll('input:not([type="hidden"]):not([tabindex="-1"]):not(:disabled), textarea')) {
    if (!shown(field)) continue;
    seen.focus++;
    document.activeElement?.blur();
    const around = [];
    for (let el = field.parentElement; el && el !== document.body; el = el.parentElement) around.push([el, look(el)]);
    field.focus({ focusVisible: true });
    const s = css(field), width = parseFloat(s.outlineWidth), offset = parseFloat(s.outlineOffset);
    if (s.outlineStyle === 'none' || !width) fault('focus', field, 'no ring');
    if (parseFloat(s.borderTopWidth) && rgba(s.borderTopColor)[3]) fault('focus', field, 'the border is a second line');
    for (const layer of s.boxShadow === 'none' ? [] : s.boxShadow.split(/,(?![^(]*\\))/)) {
      const colour = /(rgba?|color|oklch|oklab)\\([^)]*\\)/.exec(layer)?.[0];
      const spread = parseFloat(layer.replace(colour, '').trim().split(/\\s+/)[3] || '0');
      if (spread > offset + slack / 2 && (Math.abs(spread - offset - width) > 0.5 || colour !== s.outlineColor)) fault('focus', field, 'the shadow draws a second ring');
    }
    for (const [el, before] of around) if (look(el) !== before) fault('focus', el, 'a wrapper rings too');
    field.blur();
  }

  // header
  const downloads = [];
  for (const a of document.querySelectorAll('header a')) {
    seen.header++;
    const label = (a.textContent + ' ' + (a.getAttribute('aria-label') ?? '')).trim();
    if (shown(a) && (a.hasAttribute('download') || /download|unduh/i.test(label))) downloads.push(a);
    if (/^(install|pasang)\\b/i.test(label)) fault('header', a, 'the download control is labelled Install');
    // the words a person reads on the control: its tooltip is not one of them
    const words = [...a.childNodes].filter((n) => !n.classList?.contains('ef-header-tools__tip')).map((n) => n.textContent).join('');
    if (a.href.includes('github.com') && words.trim()) fault('header', a, 'GitHub with words');
  }

  if (downloads.length > 1) fault('header', downloads[1], 'a second download control');

  // titles: every list under its title, on the title's left edge
  const LISTS = '.faq,.steps,.steps3,.plat2,.feats,.facts,.tiers,.trust-list,.people,.meters,.legal-list,.lines,.lanes,.marks-grid,.pgrid,.ask-list';
  for (const list of document.querySelectorAll('main :is(' + LISTS + ')')) {
    if (!shown(list)) continue;
    const own = list.classList.contains('ask-list') ? list.previousElementSibling : null;
    const h2 = own || [...(list.closest('section')?.querySelectorAll('h2') ?? [])].filter((h) => h.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
    if (!h2) continue;
    seen.titles++;
    const title = h2.closest('.group-title') || h2;
    // a list drawn inside a card of its own section lines up with the card
    const card = list.parentElement.closest('.card');
    const edge = card && !card.contains(title) ? card : list;
    if (box(list).top < box(title).bottom - slack) fault('titles', title, 'its list is not under it');
    if (Math.abs(box(edge).left - box(title).left) > slack) fault('titles', title, 'its list starts ' + (box(edge).left - box(title).left).toFixed(1) + ' px off its edge');
  }

  still.remove();
  return { out: [...new Set(out)], seen };
})(${SLACK})`;

// Puts a block of hard black and white stripes under the header, then returns --surface-page as sRGB. A ground that
// lets anything through differs from it, and differs between the stripes, in light and in dark.
const UNDER = `(() => {
  const block = document.createElement('div');
  block.style.cssText = 'height:100vh;background:linear-gradient(90deg,#000 0 35%,#fff 35% 65%,#000 65%)';
  block.dataset.under = '';
  document.querySelector('main').prepend(block);
  window.scrollTo({ top: block.getBoundingClientRect().top + window.scrollY + 100, behavior: 'instant' });
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.background = 'var(--surface-page)';
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  canvas.fillStyle = getComputedStyle(probe).backgroundColor;
  canvas.fillRect(0, 0, 1, 1);
  probe.remove();
  return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done([...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3)))));
})()`;

// Resolves once React has taken over <main>. A node put into it before that can make React draw the page anew, without
// the node and without a style set on the header, and the pixels would then say nothing about the header.
const HYDRATED = `new Promise((done, fail) => {
  const end = Date.now() + 5000;
  const look = () => {
    if (Object.keys(document.querySelector('main')).some((key) => key.startsWith('__react'))) done(1);
    else if (Date.now() > end) fail(new Error('React did not take over <main> in 5 s'));
    else setTimeout(look, 20);
  };
  look();
})`;

// The screen's pixels at five x positions, 4 px from the top: inside the header, above its controls.
async function headerGround(tab) {
  const want = await tab.ev(UNDER);
  const { data } = await tab.send('Page.captureScreenshot', { format: 'png' });
  // whether the stripes are still where the samples are read, behind the header
  const under = await tab.ev(`(() => { const r = document.querySelector('[data-under]')?.getBoundingClientRect(); return !!r && r.top <= 4 && r.bottom > 4; })()`);
  const got = await tab.ev(`(async () => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob('${data}'), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d');
    canvas.drawImage(image, 0, 0);
    const width = document.documentElement.clientWidth;
    return [2, width * 0.25, width * 0.5, width * 0.75, width - 3].map((x) => [...canvas.getImageData(Math.round(x), 4, 1, 1).data].slice(0, 3));
  })()`);
  const far = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 2);
  const uneven = got.some((a) => got.some((b) => far(a, b)));
  return { under, faulty: uneven || got.some((a) => far(a, want)), what: `samples ${JSON.stringify(got)}, --surface-page ${JSON.stringify(want)}` };
}

// Focuses the nth text field of the page and reads the screen along its mid height, from 10 px left of it to 8 px inside
// (its text starts at 17 px). A line is a run of pixels that differ from both the ground around the field and the
// field's own ground. A disabled field (the newsletter one without its key) is enabled first, so that it is read too.
// Returns null when the page has no nth field.
async function edgeLines(tab, n) {
  const at = await tab.ev(`(() => {
    const field = [...document.querySelectorAll('.field input, .field textarea, .field select')].filter((el) => el.tabIndex >= 0 || el.disabled)[${n}];
    if (!field) return null;
    const still = document.createElement('style');
    still.textContent = '*{transition:none!important;animation:none!important;caret-color:transparent!important}';
    document.head.append(still);
    field.disabled = false;
    field.scrollIntoView({ block: 'center', behavior: 'instant' });
    field.focus({ focusVisible: true, preventScroll: true });
    const r = field.getBoundingClientRect();
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done({ name: field.name || field.type, x: Math.round(r.left), y: Math.round(r.top + r.height / 2) }))));
  })()`);
  if (!at) return null;
  const { data } = await tab.send('Page.captureScreenshot', { format: 'png' });
  const row = await tab.ev(`(async () => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob('${data}'), (c) => c.charCodeAt(0))], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d');
    canvas.drawImage(image, 0, 0);
    return Array.from({ length: 19 }, (_, i) => [...canvas.getImageData(${at.x} - 10 + i, ${at.y}, 1, 1).data].slice(0, 3));
  })()`);
  const lum = (c) => c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const far = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 8);
  const [around, inside] = [row[0], row.at(-1)];
  const line = row.map((p) => far(p, around) && far(p, inside));
  const runs = line.filter((on, i) => on && !line[i - 1]).length;
  const faintest = Math.min(...row.filter((_, i) => line[i]).map((p) => contrast(p, around)));
  return { runs, faintest, what: `${at.name}: ${JSON.stringify(row)}` };
}

describe('detail rules', () => {
  it('self-check: a second ring and a line at another height are reported', async () => {
    for (const [path, style, rule] of [
      ['/contact', '.field input:focus{box-shadow:0 0 0 6px red!important}', 'focus:'],
      ['/security', '.table tbody th{border-bottom-width:3px!important}', 'dividers:']
    ]) {
      const tab = await chrome.open(`${SITE}/en${path}`, { width: 1440, theme: 'light' });
      try {
        await tab.ev(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(style)}; document.head.append(s); return 1; })()`);
        const { out } = await tab.ev(MEASURE);
        expect(out.some((f) => f.startsWith(rule)), `${rule} ${out.join('; ')}`).toBe(true);
      } finally {
        await tab.close();
      }
    }
  });

  it.each([[1440, 'light'], [1440, 'dark'], [390, 'light'], [390, 'dark']])('ground: the header at %i px, %s, shows nothing of a dark block under it', async (width, theme) => {
    for (const translucent of [false, true]) {
      const tab = await chrome.open(`${SITE}/en`, { width, theme });
      try {
        await tab.ev(HYDRATED);
        // the self-check: a ground that lets 8% through is reported
        if (translucent) await tab.ev(`(() => { document.querySelector('.site-header').style.background = 'color-mix(in srgb, var(--surface-page) 92%, transparent)'; return 1; })()`);
        const { under, faulty, what } = await headerGround(tab);
        expect(under, `no block under the header; ${what}`).toBe(true);
        expect(faulty, what).toBe(translucent);
      } finally {
        await tab.close();
      }
    }
  });

  it.each([[1440, 'light'], [1440, 'dark'], [390, 'light'], [390, 'dark']])('focus: at %i px, %s, one line crosses the left edge of each focused field', async (width, theme) => {
    for (const bordered of [false, true]) {
      const tab = await chrome.open(`${SITE}/en/contact`, { width, theme });
      try {
        // the self-check: the field's grey border beside the ring is counted as a second line
        if (bordered) await tab.ev(`(() => { const s = document.createElement('style'); s.textContent = '.field input:focus,.field textarea:focus{border-color:var(--border-control)!important}'; document.head.append(s); return 1; })()`);
        let n = 0;
        for (let edge = await edgeLines(tab, n); edge; edge = await edgeLines(tab, ++n)) {
          expect(edge.runs, edge.what).toBe(bordered ? 2 : 1);
          expect(edge.faintest, edge.what).toBeGreaterThanOrEqual(3);
        }
        // name, email and message of the contact form, and the newsletter's email
        expect(n).toBe(4);
      } finally {
        await tab.close();
      }
    }
  });

  // The header standard: the theme button is right in the first frame and without script.
  it.each([['en', 'dark', 'Switch to light theme', 'theme-dark-only'], ['en', 'light', 'Switch to dark theme', 'theme-light-only'], ['id', 'dark', 'Ganti ke tema terang', 'theme-dark-only'], ['id', 'light', 'Ganti ke tema gelap', 'theme-light-only']])('theme: /%s on a %s system, without script, is named "%s"', async (lang, theme, name, icon) => {
    const tab = await chrome.open(`${SITE}/${lang}`, { width: 1440, theme, script: false });
    try {
      // no data-theme: the script did not run, so the media query alone chose
      expect(await tab.ev(`document.documentElement.getAttribute('data-theme')`)).toBeNull();
      const { root } = await tab.send('DOM.getDocument');
      const { nodeId } = await tab.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.ef-site-header__inner [data-slot="theme-toggle"]' });
      const { nodes } = await tab.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
      expect(nodes[0].name.value).toBe(name);
      const faces = await tab.ev(`[...document.querySelectorAll('.ef-site-header__inner [data-slot="theme-toggle"] [data-theme-for]')].filter((f) => getComputedStyle(f).display !== 'none').map((f) => f.getAttribute('data-theme-for'))`);
      expect(faces).toEqual([icon === 'theme-dark-only' ? 'dark' : 'light']);
    } finally {
      await tab.close();
    }
  });

  it.each([['en', 'dark', 'Switch to light theme'], ['en', 'light', 'Switch to dark theme'], ['id', 'dark', 'Ganti ke tema terang'], ['id', 'light', 'Ganti ke tema gelap']])('theme: the menu\'s theme button of /%s on a %s system is the icon alone, 44 by 44, named "%s"', async (lang, theme, name) => {
    const tab = await chrome.open(`${SITE}/${lang}`, { width: 390, theme });
    try {
      // the menu opens once React has taken the page over
      await tab.ev(`new Promise((done, fail) => { let tries = 0; const open = () => { const b = document.querySelector('.ef-site-header__menu'); if (b.getAttribute('aria-expanded') === 'true') return done(1); if (++tries > 50) return fail(new Error('the menu did not open')); b.click(); setTimeout(open, 100); }; open(); })`);
      const box = await tab.ev(`(() => { const r = document.querySelector('.ef-site-header__panel [data-slot="theme-toggle"]').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
      expect(box).toEqual([44, 44]);
      expect(await tab.ev(`(${SHOWN})(document.querySelector('.ef-site-header__panel [data-slot="theme-toggle"]'))`)).toBe('');
      const { root } = await tab.send('DOM.getDocument');
      const { nodeId } = await tab.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.ef-site-header__panel [data-slot="theme-toggle"]' });
      const { nodes } = await tab.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
      expect(nodes[0].name.value).toBe(name);
    } finally {
      await tab.close();
    }
  });

  // Seen on the Meridian 2.21.0 move: Sign in rendered as a ~32 px circle with its label spilling out and no icon.
  it.each(['en', 'id'])('header at 1440 (%s): Sign in fits its label and icon, and every tool is as high as Contact us', async (lang) => {
    const tab = await chrome.open(`${SITE}/${lang}`, { width: 1440 });
    try {
      const m = await tab.ev(`(() => {
        const bar = document.querySelector('.ef-site-header__inner > [data-slot="header-tools"]');
        const sign = bar.querySelector('.ef-header-tools__account');
        const contact = bar.querySelector('.ef-header-tools__primary');
        const words = document.createTreeWalker(sign, NodeFilter.SHOW_TEXT);
        let label = words.nextNode(); while (label && !label.textContent.trim()) label = words.nextNode();
        const text = document.createRange(); text.selectNodeContents(label);
        const tools = [...bar.querySelectorAll('.ef-header-tools__button')].map((b) => b.getBoundingClientRect().height);
        const langBox = bar.querySelector('.ef-header-tools__language').getBoundingClientRect();
        const inner = [bar.querySelector('.ef-header-tools__language svg'), bar.querySelector('.ef-header-tools__code')].map((e) => e.getBoundingClientRect());
        const language = { left: Math.min(...inner.map((r) => r.left)) - langBox.left, right: langBox.right - Math.max(...inner.map((r) => r.right)) };
        const theme = bar.querySelector('[data-slot="theme-toggle"]').getBoundingClientRect();
        const github = bar.querySelector('.ef-header-tools__github').getBoundingClientRect();
        const boxes = [...bar.children].map((b) => b.getBoundingClientRect());
        const gaps = boxes.slice(1).map((r, i) => r.left - boxes[i].right);
        return { github: [github.width, github.height], gaps, width: sign.getBoundingClientRect().width, text: text.getBoundingClientRect().width, overflow: sign.scrollWidth - sign.clientWidth,
          icon: Boolean(sign.querySelector('svg')), height: sign.getBoundingClientRect().height, contact: contact.getBoundingClientRect().height, tools,
          language, theme: [theme.width, theme.height] };
      })()`);
      expect(m.icon).toBe(true);
      expect(m.overflow).toBeLessThanOrEqual(0);
      // the label, its icon and the gap, inside the side padding
      expect(m.width).toBeGreaterThanOrEqual(m.text + 16 + 8);
      expect(m.height).toBe(m.contact);
      expect(m.contact).toBe(44);
      expect(m.tools.length).toBe(3);
      expect(m.github).toEqual([44, 44]);
      expect(Math.max(...m.gaps) - Math.min(...m.gaps)).toBeLessThanOrEqual(1);
      for (const h of m.tools) expect(h).toBe(m.contact);
      // the globe and the code sit inside the language box with the header standard's 10 px padding (less the 1 px edge)
      expect(m.language.left).toBeGreaterThanOrEqual(9);
      expect(m.language.right).toBeGreaterThanOrEqual(9);
      expect(m.theme).toEqual([44, 44]);
    } finally {
      await tab.close();
    }
  });

  it('holds on every page at 1440 and 390 px, light and dark', async () => {
    const faults = [];
    const total = {};
    for (const lang of ['en', 'id']) for (const path of PAGES) for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      const tab = await chrome.open(`${SITE}/${lang}${path}`, { width, theme });
      try {
        const { out, seen } = await tab.ev(MEASURE);
        for (const f of out) faults.push(`/${lang}${path} ${width} ${theme} ${f}`);
        for (const [rule, n] of Object.entries(seen)) total[rule] = (total[rule] ?? 0) + n;
      } finally {
        await tab.close();
      }
    }
    console.log(`detail rules, examined: ${Object.entries(total).map(([rule, n]) => `${rule} ${n}`).join(', ')}`);
    // a rule that measured nothing proves nothing
    for (const [rule, n] of Object.entries(total)) expect(n, `${rule} measured nothing`).toBeGreaterThan(0);
    expect(faults, `${faults.length} faults:\n${faults.join('\n')}`).toEqual([]);
  });
});
