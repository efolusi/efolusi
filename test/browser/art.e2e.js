import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// What the browser drew of the labelled pictures on the built site (SITE_URL, the OpenNext Worker preview,
// `pnpm preview`). Copied from the cops site's label and margin tests (test/browser/site.e2e.ts) and fitted to this site's
// chips: every label of a picture is a chip on a leader, drawn after the parts. Seen: a chip under the old pause button,
// an end dot on a product logo, words running to the rounded end of their chip, an end dot that did not show on the copper account cube in dark.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const PAGES = ['', '/about', '/security', '/contact', '/token', '/careers'];
const VIEWS = ['light', 'dark'].flatMap((theme) => ['en', 'id'].flatMap((lang) => PAGES.map((page) => ({ lang, page, theme }))));
const MARGIN = 4;

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

// Every chip of every picture on the page: whether each letter, the end dot and the chip edges show as drawn. Not the
// footer's picture: it hides its chips at every width (app/chrome.css) and names them in the legend under it.
const READ = `(() => {
  const M = ${MARGIN}, out = []; let n = 0;
  const near = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return [a[0] + t * dx, a[1] + t * dy]; };
  const rgb = (c) => { const m = /^rgba?[(]/.test(c) && c.match(/[0-9.]+/g); return m ? m.slice(0, 3).map(Number) : null; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const scr = (el, [x, y]) => { const m = el.getScreenCTM(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
  for (const svg of document.querySelectorAll('.stage svg.art')) {
    if (svg.closest('.foot-art')) continue;
    svg.scrollIntoView({ block: 'center' });
    const flows = [...svg.querySelectorAll('path.flow')].map((p) => { const k = p.getAttribute('d').match(/-?[\\d.]+/g).map(Number); const s = []; for (let i = 0; i < k.length; i += 2) s.push(scr(p, [k[i], k[i + 1]])); return { p, s }; });
    for (const g of svg.querySelectorAll('.iso-label')) {
      const t = g.querySelector('text'), chip = g.querySelector('rect'), pin = g.querySelector('.pin');
      n++;
      const name = t.textContent;
      // each letter, at its middle: the topmost thing there is this label's own word or chip
      let covered = 0; const probe = [];
      for (let i = 0; i < t.getNumberOfChars(); i++) {
        if (!t.textContent[i].trim()) continue;
        const r = t.getExtentOfChar(i);
        const [x, y] = scr(t, [r.x + r.width / 2, r.y + r.height / 2]);
        if (!g.contains(document.elementFromPoint(x, y))) covered++;
        for (const q of [[r.x, r.y], [r.x + r.width, r.y], [r.x, r.y + r.height], [r.x + r.width, r.y + r.height]]) probe.push(scr(t, q));
      }
      if (covered) out.push(name + ': ' + covered + ' letters covered');
      // the words keep M px inside their chip
      const c = chip.getBoundingClientRect();
      const left = Math.min(...probe.map((p) => p[0])), right = Math.max(...probe.map((p) => p[0]));
      if (left - c.left < M || c.right - right < M) out.push(name + ': words run to the end of the chip');
      // and keep M px from every flow that shows beside them
      for (const { p, s } of flows) for (let i = 1; i < s.length; i++) for (const q of probe) {
        const k = near(q, s[i - 1], s[i]);
        if (Math.hypot(q[0] - k[0], q[1] - k[1]) < M && document.elementFromPoint(k[0], k[1]) === p) out.push(name + ': a flow beside the words');
      }
      // the end dot shows: nothing lies on its middle, it sits on a face (not on a logo or glyph), and its fill or its
      // ring stands 3:1 against that face
      const d = pin.getBoundingClientRect(), dx = d.left + d.width / 2, dy = d.top + d.height / 2;
      if (document.elementFromPoint(dx, dy) !== pin) out.push(name + ': end dot hidden');
      const under = document.elementsFromPoint(dx, dy).find((e) => svg.contains(e) && !g.contains(e) && e !== svg && getComputedStyle(e).fill !== 'none');
      // a face, or a tray or slot printed on one; never a glyph or a logo (drawn in a transformed group)
      if (!under || !['polygon', 'rect'].includes(under.tagName) || under.closest('g[transform]')) out.push(name + ': end dot not on a face');
      else {
        const face = rgb(getComputedStyle(under).fill), cs = getComputedStyle(pin);
        if (!face) out.push(name + ': end dot on ' + getComputedStyle(under).fill);
        else if (Math.max(...[cs.fill, cs.stroke].map(rgb).filter(Boolean).map((v) => ratio(v, face))) < 3) out.push(name + ': end dot faint on its face');
      }
    }
  }
  return { n, out: [...new Set(out)] };
})()`;

describe('a label in a picture', () => {
  it('shows every letter and its end dot, inside its chip and clear of the flows', async () => {
    let labels = 0;
    for (const { lang, page, theme } of VIEWS) {
      const tab = await chrome.open(`${SITE}/${lang}${page}`, { width: 1440, theme });
      try {
        const r = await tab.ev(READ);
        labels += r.n;
        expect(r.out, `/${lang}${page} ${theme}`).toEqual([]);
      } finally {
        await tab.close();
      }
    }
    expect(labels).toBeGreaterThan(80);
  });

  it('becomes a legend of the same words on a phone', async () => {
    for (const lang of ['en', 'id']) for (const page of PAGES) {
      const tab = await chrome.open(`${SITE}/${lang}${page}`, { width: 390, theme: 'light' });
      try {
        const r = await tab.ev(`[...document.querySelectorAll('.stage')].filter((s) => s.querySelector('.iso-label')).map((s) => ({ chips: [...s.querySelectorAll('.iso-label text')].map((t) => t.textContent).sort(), legend: [...s.querySelectorAll('.legend li')].map((l) => l.textContent).sort(), shown: [...s.querySelectorAll('.iso-label')].some((g) => g.getBoundingClientRect().width > 0) }))`);
        for (const s of r) {
          expect(s.legend, `/${lang}${page}`).toEqual(s.chips);
          expect(s.shown, `/${lang}${page}`).toBe(false);
        }
      } finally {
        await tab.close();
      }
    }
  });
});
