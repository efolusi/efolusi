import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// The footer of the home page as the browser lays it out, at every 20 px from 320 to 1440 px, in English and
// Indonesian (SITE_URL: the OpenNext Worker preview, `pnpm preview`; `next start` blocks the inline scripts under
// the page CSP, so it is not a valid target). Three rounds of the
// contact routes broke at widths nobody had looked at (2026-12-26: links spilling over the next column from 761 to
// 1024 px, routes past the content edge at 761 px). Measured from the rendered text, not from the boxes, because a
// link that does not wrap overflows its box without growing it:
//   1. no text of a link, title or control runs past its column (its grid cell) or the content edge;
//   2. no route address breaks onto a second line;
//   3. no two hit areas (links and buttons, padding included) overlap.
// A failure lists each fault as "<width> <lang> <element>: <what> by <px>".

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const WIDTHS = [...new Set([...Array.from({ length: (1440 - 320) / 20 + 1 }, (_, i) => 320 + i * 20), 760, 761, 899, 900, 1009, 1010, 1239, 1240])].sort((a, b) => a - b);
const SLACK = 0.5;

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

const MEASURE = `((slack) => {
  const out = [];
  const foot = document.querySelector('.site-footer');
  const wrap = foot.querySelector('.wrap').getBoundingClientRect();
  const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.className).trim().replace(/\\s+/g, ' ').slice(0, 40);
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  // the extent of an element's own text, wherever it is drawn (a nowrap link overflows its box)
  const textRect = (el) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
  // line boxes of an element's text only (an icon beside the text sits a sub-pixel off and is not a line): a Range over
  // each text node, its rects grouped as one line when their tops are within 2 px
  const lines = (el) => {
    const tops = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 1 && !tops.some((t) => Math.abs(t - r.top) <= 2)) tops.push(r.top);
    }
    return tops.length;
  };
  window.__footerLines = lines; // for the self-check below
  const inside = (el, cell, what) => {
    const t = textRect(el);
    if (!t.width) return;
    const c = cell.getBoundingClientRect();
    if (t.right > c.right + slack) out.push(name(el) + ': past its ' + what + ' by ' + (t.right - c.right).toFixed(1));
    if (t.left < c.left - slack) out.push(name(el) + ': before its ' + what + ' by ' + (c.left - t.left).toFixed(1));
    if (t.right > wrap.right + slack) out.push(name(el) + ': past the content edge by ' + (t.right - wrap.right).toFixed(1));
    if (t.left < wrap.left - slack) out.push(name(el) + ': before the content edge by ' + (wrap.left - t.left).toFixed(1));
  };

  // 1. text inside its cell and the content edge
  for (const li of foot.querySelectorAll('.foot-route')) {
    if (!shown(li)) continue;
    for (const el of li.querySelectorAll('b, a')) inside(el, li, 'route cell');
    const list = li.parentElement.getBoundingClientRect(), r = li.getBoundingClientRect();
    if (r.right > list.right + slack) out.push(name(li) + ': route cell past the route grid by ' + (r.right - list.right).toFixed(1));
  }
  for (const col of foot.querySelectorAll('.foot-col')) for (const el of col.querySelectorAll('b, a')) inside(el, col, 'column');
  for (const el of foot.querySelectorAll('.foot-brand .foot-tag, .foot-brand .backed, .foot-bottom p, .foot-end > a, .foot-end > button, #foot-routes-h')) if (shown(el)) inside(el, el.parentElement, 'block');
  const art = foot.querySelector('.foot-art');
  if (art && shown(art)) {
    const r = art.getBoundingClientRect();
    if (r.right > wrap.right + slack || r.left < wrap.left - slack) out.push('picture: past the content edge');
  }
  // columns of the link grid must not overlap each other
  const cols = [...foot.querySelectorAll('.foot-brand, .foot-col')].map((el) => [el, el.getBoundingClientRect()]);
  for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
    const [a, b] = [cols[i][1], cols[j][1]];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > slack && y > slack) out.push(name(cols[i][0]) + ' / ' + name(cols[j][0]) + ': columns overlap by ' + x.toFixed(1));
  }

  // the two route columns stand at most 64 px apart (a wide empty middle is a fault)
  const routes = [...foot.querySelectorAll('.foot-route')].filter(shown).map((li) => li.getBoundingClientRect());
  for (let i = 1; i < routes.length; i++) {
    const [a, b] = [routes[i - 1], routes[i]];
    if (Math.abs(a.top - b.top) <= 2) { const gap = b.left - a.right; if (gap > 64 + slack) out.push('route columns: ' + gap.toFixed(1) + ' px apart, over 64 by ' + (gap - 64).toFixed(1)); }
  }
  // the route grid per range: four in a row from 1010 px, two from 761 to 1009 px, one on a phone
  if (routes.length) {
    const perRow = routes.filter((r) => Math.abs(r.top - routes[0].top) <= 2).length;
    const want = innerWidth >= 1010 ? 4 : innerWidth >= 761 ? 2 : 1;
    if (perRow !== want) out.push('route grid: ' + perRow + ' in a row, want ' + want + ', by ' + Math.abs(perRow - want));
  }
  // the four link columns stand at equal pitch from 761 to 1239 px (left edges evenly spaced, within 2 px)
  if (innerWidth >= 761 && innerWidth <= 1239) {
    const lefts = [...foot.querySelectorAll('.foot-col')].map((el) => el.getBoundingClientRect().left);
    const steps = lefts.slice(1).map((x, i) => x - lefts[i]);
    if (steps.length && Math.max(...steps) - Math.min(...steps) > 2) out.push('link columns: uneven by ' + (Math.max(...steps) - Math.min(...steps)).toFixed(1));
  }
  // cookie settings and service status share one line at 761 px and up
  if (innerWidth >= 761) {
    const ctl = [...foot.querySelectorAll('.foot-end > a, .foot-end > button')].filter(shown).map((el) => [el, textRect(el)]);
    if (ctl.length === 2 && Math.abs(ctl[0][1].top - ctl[1][1].top) > 2) out.push(name(ctl[0][0]) + ' / ' + name(ctl[1][0]) + ': not on one line, by ' + Math.abs(ctl[0][1].top - ctl[1][1].top).toFixed(1));
  }

  // 2. a route address stays on one line
  for (const a of foot.querySelectorAll('.foot-route a')) if (shown(a) && a.textContent.includes('@') && lines(a) > 1) out.push(name(a) + ': address on ' + lines(a) + ' lines by 1 extra');

  // 3. no two hit areas overlap (inline links count each line box)
  const hits = [...foot.querySelectorAll('a, button')].filter(shown).flatMap((el) => [...el.getClientRects()].map((r) => [el, r]));
  for (let i = 0; i < hits.length; i++) for (let j = i + 1; j < hits.length; j++) {
    const [ea, a] = hits[i], [eb, b] = hits[j];
    if (ea === eb || ea.contains(eb) || eb.contains(ea)) continue;
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > slack && y > slack) out.push(name(ea) + ' / ' + name(eb) + ': hit areas overlap by ' + Math.min(x, y).toFixed(1));
  }
  return [...new Set(out)];
})(${SLACK})`;

describe('the footer at every width', () => {
  it('self-check: the address rule sees an address that truly wraps', async () => {
    const tab = await chrome.open(`${SITE}/en`, { width: 1440, theme: 'light' });
    try {
      await tab.ev(MEASURE); // defines window.__footerLines
      const n = await tab.ev(`(() => {
        const a = [...document.querySelectorAll('.site-footer .foot-route a')].find((el) => el.textContent.includes('security@'));
        const style = document.createElement('style');
        style.textContent = '.foot-route a.__wrap{display:block;max-width:60px;white-space:normal;word-break:break-all}';
        document.head.append(style);
        a.classList.add('__wrap');
        const lines = window.__footerLines(a);
        a.classList.remove('__wrap');
        style.remove();
        return lines;
      })()`);
      expect(n, 'a wrapped security@ address must count as more than one line').toBeGreaterThan(1);
    } finally {
      await tab.close();
    }
  });

  it('keeps text in its cell and the content, addresses on one line, and hit areas apart, 320 to 1440 px', async () => {
    const faults = [];
    for (const lang of ['en', 'id']) {
      const tab = await chrome.open(`${SITE}/${lang}`, { width: 1440, theme: 'light' });
      try {
        for (const width of WIDTHS) {
          await tab.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
          await tab.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))');
          for (const f of await tab.ev(MEASURE)) faults.push(`${width} ${lang} ${f}`);
        }
      } finally {
        await tab.close();
      }
    }
    expect(faults, `${faults.length} footer faults:\n${faults.join('\n')}`).toEqual([]);
  });

  /* The same sweep with a classic 17 px scrollbar, which takes width from the page while the media width stays the
     window's (Windows, Linux, macOS set to always show). A second Chrome starts with overlay scrollbars off and the page
     scrolls always. Where that Chrome still draws an overlay (0 px) or a narrower bar (macOS: 15 px), the missing
     width is SIMULATED with padding on the html element: the layout loses the same 17 px and the media width is
     unchanged, which is what a classic scrollbar does to the layout. The guard fails at any width where the page does
     not lose exactly 17 px. */
  it('passes the same checks with a classic 17 px scrollbar, 320 to 1440 px', async () => {
    const classic = await Chrome.start(['--disable-features=OverlayScrollbar,OverlayScrollbars']);
    const faults = [];
    try {
      for (const lang of ['en', 'id']) {
        const tab = await classic.open(`${SITE}/${lang}`, { width: 1440, theme: 'light' });
        try {
          const bar = await tab.ev(`(() => { const s = document.createElement('style'); s.textContent = 'html{overflow-y:scroll}'; document.head.append(s); return innerWidth - document.documentElement.clientWidth; })()`);
          if (bar < 17) await tab.ev(`(() => { const s = document.createElement('style'); s.textContent = 'html{padding-right:${17 - bar}px}'; document.head.append(s); return 1; })()`);
          const mode = bar >= 17 ? 'real 17px scrollbar' : bar > 0 ? `${bar}px scrollbar + ${17 - bar}px simulated` : 'simulated 17px scrollbar';
          for (const width of WIDTHS) {
            // desktop emulation at every width: a phone draws an overlay scrollbar, and a classic bar is a desktop case
            await tab.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
            await tab.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))');
            const lost = await tab.ev('innerWidth - document.documentElement.clientWidth + parseFloat(getComputedStyle(document.documentElement).paddingRight)');
            if (Math.abs(lost - 17) > 0.5) faults.push(`${width} ${lang} [${mode}] guard: the page lost ${lost} px, not 17`);
            for (const f of await tab.ev(MEASURE)) faults.push(`${width} ${lang} [${mode}] ${f}`);
          }
        } finally {
          await tab.close();
        }
      }
    } finally {
      await classic.stop();
    }
    expect(faults, `${faults.length} footer faults with a scrollbar:\n${faults.join('\n')}`).toEqual([]);
  });
});
