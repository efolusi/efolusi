import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// What the browser drew of the dotted links of the diagrams on the built site (SITE_URL): the products tree, the chains
// and the building blocks of the home page, the lanes of the about page. Seen 2026-12-24 on the products tree: drops
// that met the bus off its dots, a bus that ran past the first and the last drop, a trunk that ended beside the
// junction, and drops that did not move. Every link is one path from the centre of one box's edge to the centre of
// another's (a box wider than the other is met where the narrow box's centre line reaches it); it crosses no box;
// every path moves with one loop and rests with its frame.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const PAGES = ['', '/products', '/about'];
const WIDTHS = [1440, 900, 390];

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

// The links are drawn once the page has hydrated: wait for a path in every frame, for up to 5 s.
const DRAWN = `(async () => {
  for (let i = 0; i < 50 && [...document.querySelectorAll('svg.links')].some((s) => !s.querySelector('path')); i++) await new Promise((r) => setTimeout(r, 100));
  return document.querySelectorAll('svg.links path').length;
})()`;

const READ = `(() => {
  const out = []; let n = 0;
  for (const svg of document.querySelectorAll('svg.links')) {
    const frame = svg.parentElement, s = svg.getBoundingClientRect();
    const boxes = [...frame.querySelectorAll('[data-link]')].map((el) => el.getBoundingClientRect());
    const centres = boxes.flatMap((b, i) => [[b.left + b.width / 2, b.top, i], [b.left + b.width / 2, b.bottom, i], [b.left, b.top + b.height / 2, i], [b.right, b.top + b.height / 2, i]]);
    const on = (p) => centres.find((c) => Math.abs(c[0] - p[0]) < 0.6 && Math.abs(c[1] - p[1]) < 0.6);
    // a point on the edge of a box: a box wider than the other is met where the narrow box's centre line reaches it
    const edge = (p) => boxes.findIndex((b) => ((Math.abs(p[1] - b.top) < 0.6 || Math.abs(p[1] - b.bottom) < 0.6) && p[0] > b.left && p[0] < b.right) || ((Math.abs(p[0] - b.left) < 0.6 || Math.abs(p[0] - b.right) < 0.6) && p[1] > b.top && p[1] < b.bottom));
    const paths = [...svg.querySelectorAll('path')];
    if (!paths.length) out.push(frame.className + ': no links');
    if (frame.querySelector('[data-link="root"]') && paths.length !== frame.querySelectorAll('[data-link="leaf"]').length) out.push(frame.className + ': not one link per leaf');
    const anim = new Set(paths.map((p) => { const c = getComputedStyle(p); return [c.animationName, c.animationDuration, c.strokeDasharray, c.strokeLinecap].join(' '); }));
    if (anim.size > 1) out.push(frame.className + ': links move differently: ' + [...anim].join(' | '));
    for (const p of paths) {
      n++;
      const pts = [...p.getAttribute('d').matchAll(/[ML]([-\\d.]+) ([-\\d.]+)/g)].map((m) => [s.left + Number(m[1]), s.top + Number(m[2])]);
      const a = edge(pts[0]), z = edge(pts.at(-1));
      if (a < 0 || z < 0 || a === z || !(on(pts[0]) || on(pts.at(-1)))) out.push(frame.className + ': a link that does not run from the edge of one box to an edge centre of another: ' + p.getAttribute('d'));
      for (let i = 1; i < pts.length; i++) {
        const [x1, x2] = [Math.min(pts[i][0], pts[i - 1][0]), Math.max(pts[i][0], pts[i - 1][0])];
        const [y1, y2] = [Math.min(pts[i][1], pts[i - 1][1]), Math.max(pts[i][1], pts[i - 1][1])];
        if (x1 !== x2 && y1 !== y2) out.push(frame.className + ': a slanted stretch');
        if (boxes.some((b) => x2 > b.left + 1 && x1 < b.right - 1 && y2 > b.top + 1 && y1 < b.bottom - 1)) out.push(frame.className + ': a link across a box');
      }
    }
  }
  return { n, out: [...new Set(out)] };
})()`;

describe('a link in a diagram', () => {
  it('runs from an edge centre to the edge of another box, crosses no box, and every link of a frame moves alike', async () => {
    let links = 0;
    for (const lang of ['en', 'id']) for (const page of PAGES) for (const width of WIDTHS) {
      const tab = await chrome.open(`${SITE}/${lang}${page}`, { width, theme: 'light', motion: 'no-preference' });
      try {
        await tab.ev(DRAWN);
        const r = await tab.ev(READ);
        links += r.n;
        expect(r.out, `/${lang}${page} ${width}`).toEqual([]);
      } finally {
        await tab.close();
      }
    }
    expect(links).toBeGreaterThan(30);
  });

  it('moves, then rests on its finished frame within 5 seconds; under reduced motion it stands still', async () => {
    const tab = await chrome.open(`${SITE}/en/products`, { width: 1440, theme: 'light', motion: 'no-preference' });
    try {
      const running = `document.getAnimations().filter((a) => a.effect.target.closest('svg.links')).length`;
      expect(await tab.ev(DRAWN)).toBe(5);
      expect(await tab.ev(running)).toBe(5);
      await new Promise((r) => setTimeout(r, 5500));
      expect(await tab.ev(`document.querySelector('.tree').hasAttribute('data-rest')`)).toBe(true);
      expect(await tab.ev(running)).toBe(0);
    } finally {
      await tab.close();
    }
    const still = await chrome.open(`${SITE}/en/products`, { width: 1440, theme: 'light' });
    try {
      expect(await still.ev(DRAWN)).toBe(5);
      expect(await still.ev(`[...document.querySelectorAll('svg.links path')].map((p) => getComputedStyle(p).animationName)`)).toEqual(Array(5).fill('none'));
    } finally {
      await still.close();
    }
  });
});
