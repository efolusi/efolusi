import { describe, expect, it } from 'vitest';

import { DASH, layerLinks, pairLink, periodFor, treeLinks } from '../app/lib/links.js';

/* The dotted links of the diagrams, worked out from laid-out boxes. Seen 2026-12-24 on the products tree: the trunk,
   the bus and the drops were three kinds of separate stripes, so the drops met the bus off its dots, the bus ran past
   the first and the last drop, the trunk ended beside the junction, and the drops did not move. Now every link is one
   path from edge centre to edge centre, and links that share a stretch share its dots. */

const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });
const points = (d) => [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
const pxLength = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]), 0);
// the distance along the path to every bend
const bends = (pts) => {
  const out = [];
  let s = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    s += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
    out.push(s);
  }
  return out;
};
const crosses = (pts, b) => pts.slice(1).some((p, i) => {
  const q = pts[i];
  const [x1, x2] = [Math.min(p[0], q[0]), Math.max(p[0], q[0])];
  const [y1, y2] = [Math.min(p[1], q[1]), Math.max(p[1], q[1])];
  return x2 > b.left + 0.5 && x1 < b.right - 0.5 && y2 > b.top + 0.5 && y1 < b.bottom - 0.5;
});
const near = (a, b) => expect(Math.abs(a - b)).toBeLessThan(0.02);

// the products tree at 1440 px: the pill centred over five columns of 214.4 px with 16 px gaps
const COL = 214.4;
const five = [0, 1, 2, 3, 4].map((i) => box(i * (COL + 16), 144, COL, 41));
const root5 = box((5 * COL + 4 * 16) / 2 - 68.2, 32, 136.4, 56);

describe('the tree in one row (a wide screen)', () => {
  const { period, paths } = treeLinks(root5, five);
  const x0 = (root5.left + root5.right) / 2;

  it('draws one path per leaf, from the bottom centre of the root to the top centre of the leaf', () => {
    expect(paths).toHaveLength(5);
    paths.forEach((p, i) => {
      const pts = points(p.d);
      near(pts[0][0], x0);
      near(pts[0][1], root5.bottom);
      near(pts.at(-1)[0], (five[i].left + five[i].right) / 2);
      near(pts.at(-1)[1], five[i].top);
    });
  });

  it('runs along the two axes only, and the leaf under the root is one straight line', () => {
    for (const p of paths) {
      const pts = points(p.d);
      pts.slice(1).forEach((q, i) => expect(q[0] === pts[i][0] || q[1] === pts[i][1]).toBe(true));
    }
    expect(points(paths[2].d)).toHaveLength(2);
  });

  it('shares one trunk and one bus height, so the shared dots fall on each other', () => {
    const trunks = paths.filter((_, i) => i !== 2).map((p) => points(p.d).slice(0, 2));
    for (const t of trunks) expect(t).toEqual(trunks[0]);
    const busY = trunks[0][1][1];
    expect(busY).toBeGreaterThan(root5.bottom);
    expect(busY).toBeLessThan(five[0].top);
  });

  it('puts a dot on the junction and on every bend: each bend lies a whole number of periods along the path', () => {
    expect(period).toBeGreaterThan(6.5);
    expect(period).toBeLessThan(10);
    for (const p of paths) for (const s of bends(points(p.d))) near(s / period, Math.round(s / period));
  });

  it('gives each path the pathLength that makes one dash unit one period', () => {
    for (const p of paths) near(p.length, (pxLength(points(p.d)) * DASH) / period);
  });

  it('never crosses a leaf or the root', () => {
    for (const p of paths) for (const b of [root5, ...five]) expect(crosses(points(p.d), b)).toBe(false);
  });
});

describe('the tree in two rows (a tablet: three columns)', () => {
  const W = 250;
  const leaves = [0, 1, 2].map((i) => box(i * (W + 16), 144, W, 140)).concat([0, 1].map((i) => box(i * (W + 16), 332, W, 100)));
  const root = box((3 * W + 32) / 2 - 68, 32, 136, 56);
  const { period, paths } = treeLinks(root, leaves);

  it('reaches the second row by a riser down the column gap, crossing no leaf', () => {
    const second = points(paths[3].d);
    const riser = second.filter((p) => p[0] === W + 8);
    expect(riser.length).toBeGreaterThanOrEqual(2);
    for (const p of paths) for (const b of leaves) expect(crosses(points(p.d), b)).toBe(false);
  });

  it('ends every path at the top centre of its leaf, with every bend on a dot', () => {
    paths.forEach((p, i) => {
      const end = points(p.d).at(-1);
      near(end[0], (leaves[i].left + leaves[i].right) / 2);
      near(end[1], leaves[i].top);
      for (const s of bends(points(p.d))) near(s / period, Math.round(s / period));
    });
  });
});

describe('the tree in one column (a phone)', () => {
  // leaf middles at uneven distances, as real groups of 1 to 4 products give them
  const leaves = [box(40, 136.3, 300, 40.8), box(40, 329.7, 300, 40.8), box(40, 521.15, 300, 40.8), box(40, 818.9, 300, 40.8), box(40, 1013.4, 300, 40.8)];
  const root = box(190 - 68, 16, 136, 56);
  const { period, paths } = treeLinks(root, leaves, { gutter: 40 });

  it('runs down a spine left of the column and into each leaf\'s left edge, within half a period of its middle', () => {
    paths.forEach((p, i) => {
      const pts = points(p.d);
      const b = leaves[i];
      near(pts[0][0], 190);
      near(pts[0][1], root.bottom);
      near(pts.at(-1)[0], b.left);
      expect(Math.abs(pts.at(-1)[1] - (b.top + b.bottom) / 2)).toBeLessThanOrEqual(period / 2 + 0.01);
      // the middle third of the edge, clear of the rounded corners
      expect(pts.at(-1)[1]).toBeGreaterThanOrEqual(b.top + (b.bottom - b.top) / 3);
      expect(pts.at(-1)[1]).toBeLessThanOrEqual(b.bottom - (b.bottom - b.top) / 3);
      near(pts.at(-2)[0], 20);
    });
  });

  it('shares the trunk and the spine, and puts a dot on every bend of every path', () => {
    const heads = paths.map((p) => points(p.d).slice(0, 3));
    for (const h of heads) expect(h).toEqual(heads[0]);
    for (const p of paths) for (const v of bends(points(p.d))) near(v / period, Math.round(v / period));
    for (const p of paths) for (const b of leaves) expect(crosses(points(p.d), b)).toBe(false);
  });
});

describe('a root centred a fraction of a pixel off the grid', () => {
  // a centred pill and a grid of fractional columns round differently: seen as a smeared dot at the junction
  const shifted = { ...root5, left: root5.left + 0.4, right: root5.right + 0.4 };
  const { period, paths } = treeLinks(shifted, five);

  it('stands the trunk on the middle of the row, so the middle leaf is one straight line and every bend is on a dot', () => {
    expect(points(paths[2].d)).toHaveLength(2);
    near(points(paths[2].d)[0][0], (five[2].left + five[2].right) / 2);
    for (const p of paths) for (const v of bends(points(p.d))) near(v / period, Math.round(v / period));
  });
});

describe('a link between two boxes (chains, lanes, building blocks)', () => {
  it('joins two boxes side by side straight from edge centre to edge centre, with a dot at both ends', () => {
    const p = pairLink(box(16, 16, 300, 120), box(348, 16, 300, 120));
    expect(points(p.d)).toEqual([[316, 76], [348, 76]]);
    near(p.length / DASH, Math.round(p.length / DASH));
  });

  it('joins a box to the one below it straight down the centre line of the narrower one', () => {
    const top = box(24, 24, 500, 90);
    const left = box(24, 142, 242, 60);
    const right = box(282, 142, 242, 60);
    const base = box(24, 230, 500, 60);
    const { paths } = layerLinks([[top], [left, right], [base]]);
    expect(paths.map((p) => points(p.d))).toEqual([
      [[145, 114], [145, 142]],
      [[403, 114], [403, 142]],
      [[145, 202], [145, 230]],
      [[403, 202], [403, 230]]
    ]);
  });

  it('bends once half way when the centre lines do not meet', () => {
    const p = pairLink(box(0, 0, 100, 40), box(300, 80, 100, 40));
    expect(points(p.d)).toEqual([[50, 40], [50, 60], [350, 60], [350, 80]]);
  });

  it('shows four whole dots across a 40 px gap', () => {
    const p = pairLink(box(0, 0, 100, 50), box(140, 0, 100, 50));
    expect(p.length / DASH - 1).toBe(4);
  });

  it('picks a period near 8 px that fits the span a whole number of times', () => {
    expect(periodFor(32)).toBe(8);
    near(periodFor(115.2) * 14, 115.2);
    expect(periodFor(0)).toBe(DASH);
  });
});
