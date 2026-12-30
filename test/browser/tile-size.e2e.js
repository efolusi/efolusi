import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';
import { BOXES, BOXES_SMALL } from '../../app/lib/site-art.generated.js';
import { formAt } from '../../app/lib/mark-form.js';

// Each call of <Tile> gives `px`, the tile's size as its CSS sets it at its smallest layout, by hand
// (app/components/SiteParts.jsx); `px` picks the full or the small box form. This reads every tile the browser drew
// (SITE_URL, the OpenNext Worker preview, `pnpm preview`) at the three widths, takes its smallest size, and checks the
// form drawn is the form of that size. So a CSS size that moves across 32 px without its `px` fails here.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const PAGES = ['', '/products', '/about', '/security', '/brand', '/contact', '/token', '/careers'];
const WIDTHS = [390, 820, 1440];

// The product of a drawn box, found by its first path in the full or the small forms.
const OWNER = new Map(Object.entries({ ...BOXES }).flatMap(([id, b]) => [[b.paths[0].d, id], [BOXES_SMALL[id]?.paths[0].d, id]]));

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

describe('tile size and its form', () => {
  it.each(PAGES)('every tile on /en%s draws the form of its smallest CSS size', async (page) => {
    const seen = [];
    for (const width of WIDTHS) {
      const tab = await chrome.open(`${SITE}/en${page}`, { width, theme: 'light' });
      const tiles = await tab.ev(`[...document.querySelectorAll('.mark.box')].map((t) => ({ size: t.getBoundingClientRect().width, d: t.querySelector('path').getAttribute('d') }))`);
      await tab.close();
      tiles.forEach((t, i) => {
        seen[i] ??= { d: t.d, size: Infinity };
        // a tile hidden at this width (a closed menu) has no size there
        if (t.size > 0) seen[i].size = Math.min(seen[i].size, t.size);
      });
    }
    // the products page holds a tile of every product, zoyya's small form among them
    if (page === '/products') expect(seen.length).toBeGreaterThanOrEqual(Object.keys(BOXES).length);
    for (const { d, size } of seen.filter((t) => t.size < Infinity)) {
      const id = OWNER.get(d);
      expect(id, `a tile on /en${page} draws no known box`).toBeTruthy();
      expect(d, `${id} on /en${page} at ${size} px`).toBe(formAt(size, BOXES, BOXES_SMALL, id).paths[0].d);
    }
  });
});
