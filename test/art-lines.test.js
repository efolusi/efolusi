import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PICTURES, LANGS, draw } from '../scripts/art/pictures.mjs';
import { ART } from '../app/lib/site-art.generated.js';
import { layerLinks, treeLinks } from '../app/lib/links.js';

/* How a link joins two parts in the isometric pictures, read from the scene data scripts/art/iso.mjs records while it
   draws (every box, link, label and glyph, in drawing order). Seen: links that ended in the air or on a hidden face,
   ran over the tops of parts and along their edges, ran behind the laptop, or went under a label; the eye saw a line
   that did not join the two things. The rules, for every picture in both languages:
   1. a link lies on the ground (one z, on a part that carries it) and runs from the centre of one part's footprint
      to the centre of the other's, along the ground axes, with one bend at most;
   2. it is painted before every part that stands on that ground, so each part hides its own end;
   3. where it shows, it crosses no third part, no label and no word;
   4. at least four dashes of it show between the two parts (the dash repeats every 12 px), and where it shows it
      never runs along an edge: no outline of a part parallel to it lies within 14 px;
   5. a label stands clear of the art: a short upright leader from a free spot of its part's top. The end dot lies
      on that top, in sight, off every logo and glyph, and shows in both themes; the leader runs over no edge of
      another part, no glyph, link or chip; the chip is off every part but the ground and off every link and chip.
   The angles of every line are test/art.test.js. A test can be passed by an ugly picture: every picture is also
   looked at, at 2x in both themes. */

// The colours of the end dot and of the top faces, light and dark, read from the site's own stylesheet.
const CSS = readFileSync(new URL('../app/site.css', import.meta.url), 'utf8');
const tokens = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const LIGHT = tokens(/:root\{([^}]*)\}/.exec(CSS)[1]);
const THEMES = { light: LIGHT, dark: { ...LIGHT, ...tokens(/:root\[data-theme="dark"\]\{([^}]*)\}/.exec(CSS)[1]) } };
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

const C = Math.cos(Math.PI / 6);
const E = 1e-6;
const DASH = 12;

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
// The outline of a box on screen: the convex hull of its eight corners, and of where they rise to when the part
// floats (site.css, @keyframes bob: 6 px up).
function hull(p, P) {
  const corners = [];
  for (const dx of [0, p.w]) for (const dy of [0, p.d]) for (const dz of [0, p.h]) {
    const q = P(p.x + dx, p.y + dy, p.z + dz);
    corners.push(q);
    if (p.float) corners.push([q[0], q[1] - 6]);
  }
  const pts = corners.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(pts), ...half([...pts].reverse())];
}
const segDist = ([x, y], [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const inPoly = (q, poly, margin = 0) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > q[1]) !== (yj > q[1]) && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c && poly.every((a, i) => segDist(q, a, poly[(i + 1) % poly.length]) > margin);
};
// Inside the polygon, or within m px of its outline.
const nearPoly = (q, poly, m) => inPoly(q, poly) || poly.some((a, i) => segDist(q, a, poly[(i + 1) % poly.length]) < m);
const rect = ({ x, y, w, h }, m = 0) => [[x - m, y - m], [x + w + m, y - m], [x + w + m, y + h + m], [x - m, y + h + m]];
const polysMeet = (a, b) => a.some((q) => inPoly(q, b)) || b.some((q) => inPoly(q, a)) || a.some((p, i) => b.some((q, j) => {
  const p2 = a[(i + 1) % a.length], q2 = b[(j + 1) % b.length];
  return cross(p, p2, q) * cross(p, p2, q2) < 0 && cross(q, q2, p) * cross(q, q2, p2) < 0;
}));
const inFoot = ([x, y], p) => x > p.x + E && x < p.x + p.w - E && y > p.y + E && y < p.y + p.d - E;
const footsMeet = (a, b) => a.x < b.x + b.w - E && b.x < a.x + a.w - E && a.y < b.y + b.d - E && b.y < a.y + a.d - E;
const sampleWorld = (pts, step) => pts.slice(1).flatMap((b, i) => {
  const a = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2]]);
});

function readScene(name, lang) {
  const { data } = draw(name, lang);
  const { origin, scale: s } = data;
  const P = (x, y, z) => [origin[0] + (x - y) * C * s, origin[1] + (x + y) * 0.5 * s - z * s];
  const hulls = new Map(data.parts.map((p) => [p, hull(p, P)]));
  return { ...data, P, hulls };
}

// The part a link end sits at: standing on the link's ground with the end at the centre of its footprint.
const endPart = (parts, [x, y, z]) => parts.find((p) => Math.abs(p.z - z) < E && Math.abs(p.cx - x) < E && Math.abs(p.cy - y) < E);
// A part and everything that stands on it or leans into its footprint (a laptop's lid, the pillars on a base).
const stack = (parts, base) => parts.filter((p) => p === base || (p.z >= base.z - E && footsMeet(p, base)));

// What a link looks like on screen: every sample point, whether it shows, and what covers it.
function linkView(sc, link) {
  const z = link.pts[0][2];
  const standing = sc.parts.filter((p) => p.z >= z - E);
  const a = endPart(sc.parts, link.pts[0]), b = endPart(sc.parts, link.pts[link.pts.length - 1]);
  const ends = new Set([...(a ? stack(sc.parts, a) : []), ...(b ? stack(sc.parts, b) : [])]);
  const step = 1 / sc.scale;
  return sampleWorld(link.pts, step).map((q) => {
    const at = sc.P(...q);
    const cover = standing.find((p) => inPoly(at, sc.hulls.get(p)));
    const third = standing.find((p) => !ends.has(p) && (inFoot(q, p) || (cover === p)));
    const word = sc.labels.find((l) => inPoly(at, rect(l.chip, 2)));
    return { q, at, shows: !cover, third, word };
  });
}

const scenes = LANGS.flatMap((lang) => PICTURES.map((name) => [name, lang]));

it('reads every picture: parts, links, labels and glyphs are found', () => {
  const all = scenes.map(([n, l]) => readScene(n, l));
  for (const k of ['parts', 'links', 'labels', 'glyphs']) expect(all.reduce((n, sc) => n + sc[k].length, 0), k).toBeGreaterThan(0);
});

describe.each(scenes)('the %s picture (%s)', (name, lang) => {
  const sc = readScene(name, lang);
  const where = (l) => l.pts.map((p) => p.slice(0, 2).join(',')).join(' > ');

  it('runs every link on the ground, centre to centre, along the axes, with one bend at most', () => {
    const bad = [];
    for (const l of sc.links) {
      const z = l.pts[0][2];
      if (l.pts.some((p) => Math.abs(p[2] - z) > E)) bad.push(`${where(l)}: leaves the ground`);
      if (!sc.parts.some((p) => Math.abs(p.z + p.h - z) < E && l.pts.every((q) => q[0] >= p.x - E && q[0] <= p.x + p.w + E && q[1] >= p.y - E && q[1] <= p.y + p.d + E))) bad.push(`${where(l)}: on no ground`);
      if (l.pts.length > 3) bad.push(`${where(l)}: bends ${l.pts.length - 2} times`);
      l.pts.slice(1).forEach((q, i) => { const p = l.pts[i]; if (Math.abs(q[0] - p[0]) > E && Math.abs(q[1] - p[1]) > E) bad.push(`${where(l)}: off the ground axes`); });
      if (!endPart(sc.parts, l.pts[0])) bad.push(`${where(l)}: starts off the centre of a part`);
      if (!endPart(sc.parts, l.pts[l.pts.length - 1])) bad.push(`${where(l)}: ends off the centre of a part`);
    }
    expect(bad).toEqual([]);
  });

  it('paints every link before every part that stands on its ground', () => {
    const bad = sc.links.flatMap((l) => sc.parts.filter((p) => p.z >= l.pts[0][2] - E && p.order < l.order).map((p) => `${where(l)}: painted after the part at ${p.x},${p.y}`));
    expect(bad).toEqual([]);
    // and in the generated file the pages render: every link sits after the ground's box and before the next box
    const body = ART[lang][name].body;
    const boxes = [...body.matchAll(/<g class="iso-box/g)].map((m) => m.index);
    const flows = [...body.matchAll(/<path class="flow"/g)].map((m) => m.index);
    expect(flows.length).toBe(sc.links.length);
    expect(flows.filter((at) => at < boxes[0] || at > boxes[1])).toEqual([]);
  });

  it('crosses no third part, label or word where a link shows', () => {
    const bad = new Set();
    for (const l of sc.links) for (const v of linkView(sc, l)) {
      if (v.third) bad.add(`${where(l)}: crosses the part at ${v.third.x},${v.third.y}`);
      if (v.shows && v.word) bad.add(`${where(l)}: runs under the label ${v.word.text}`);
    }
    expect([...bad]).toEqual([]);
  });

  it('shows at least four dashes of every link between its two parts, clear of every edge', () => {
    const bad = new Set();
    const outlines = sc.parts.filter((p) => p.z > E).map((p) => [p, sc.hulls.get(p)]);
    for (const l of sc.links) {
      const view = linkView(sc, l);
      const shown = view.filter((v) => v.shows).length; // one sample per pixel along the ground
      if (shown < 4 * DASH) bad.add(`${where(l)}: ${shown} px show`);
      // where it shows, 8 px past the place it comes out from under a part
      view.forEach((v, i) => {
        if (!v.shows || i === 0 || view.slice(Math.max(0, i - 8), i + 9).some((u) => !u.shows)) return;
        const d = [v.at[0] - view[i - 1].at[0], v.at[1] - view[i - 1].at[1]], dl = Math.hypot(...d);
        const along = (a, b) => Math.abs(d[0] * (b[1] - a[1]) - d[1] * (b[0] - a[0])) / (dl * Math.hypot(b[0] - a[0], b[1] - a[1])) < 0.1;
        const near = outlines.find(([, h]) => h.some((a, k) => along(a, h[(k + 1) % h.length]) && segDist(v.at, a, h[(k + 1) % h.length]) < 14));
        if (near) bad.add(`${where(l)}: runs within 14 px of the part at ${near[0].x},${near[0].y}`);
      });
    }
    expect([...bad]).toEqual([]);
  });

  it('stands every label clear of the art on a short upright leader from a free spot of its part\'s top', () => {
    const bad = [];
    const linkPts = sc.links.flatMap((l) => linkView(sc, l).filter((v) => v.shows).map((v) => v.at));
    const grounds = sc.parts.filter((q) => q.z < E);
    for (const l of sc.labels) {
      const p = l.part;
      const own = sc.hulls.get(p);
      // the end dot (3.5 px and its ring): on the part's top, in sight, off every logo and glyph
      const top = [[p.x, p.y], [p.x + p.w, p.y], [p.x + p.w, p.y + p.d], [p.x, p.y + p.d]].map(([x, y]) => sc.P(x, y, p.z + p.h));
      const pin = sc.P(...l.at, p.z + p.h);
      if (Math.abs(pin[0] - l.pin[0]) > 0.1 || Math.abs(pin[1] - l.pin[1]) > 0.1) bad.push(`${l.text}: dot off its point`);
      if (!inPoly(l.pin, top, 4.5)) bad.push(`${l.text}: dot not on the top of its part`);
      if (sc.parts.some((q) => q.order > p.order && nearPoly(l.pin, sc.hulls.get(q), 5))) bad.push(`${l.text}: dot hidden by a part in front`);
      if (sc.glyphs.some((g) => nearPoly(l.pin, g.square, 5))) bad.push(`${l.text}: dot on a logo or glyph`);
      for (const [theme, t] of Object.entries(THEMES)) {
        const face = t[`iso-${p.tone}-t`];
        if (Math.max(contrast(t['iso-chip-ink'], face), contrast(t['iso-chip'], face)) < 3) bad.push(`${l.text}: dot faint on its top (${theme})`);
      }
      if (Math.abs(l.top[0] - l.pin[0]) > 0.1 || l.top[1] >= l.pin[1]) bad.push(`${l.text}: leader not upright`);
      // the leader from 5 px above its dot to the chip
      const lead = Array.from({ length: Math.max(0, Math.floor(l.pin[1] - l.top[1] - 5)) }, (_, k) => [l.pin[0], l.pin[1] - 5 - k]);
      if (lead.length < 12 || lead.length > 160) bad.push(`${l.text}: leader ${lead.length} px long`);
      // over its own part it may run only where nothing drawn later lies; past it, over no part but the ground
      const over = sc.parts.find((q) => q !== p && !grounds.includes(q) && lead.some((t) => nearPoly(t, sc.hulls.get(q), 1) && (q.order > p.order || !inPoly(t, own))));
      if (over) bad.push(`${l.text}: leader over the edge of the part at ${over.x},${over.y}`);
      if (lead.some((q) => sc.glyphs.some((g) => nearPoly(q, g.square, 1)))) bad.push(`${l.text}: leader across a glyph`);
      if (lead.some((q) => linkPts.some((r) => Math.hypot(q[0] - r[0], q[1] - r[1]) < 3))) bad.push(`${l.text}: leader across a link`);
      const chip = rect(l.chip, 4);
      const hit = sc.parts.find((q) => !grounds.includes(q) && polysMeet(chip, sc.hulls.get(q)));
      if (hit) bad.push(`${l.text}: chip on the part at ${hit.x},${hit.y}`);
      if (linkPts.some((q) => inPoly(q, chip))) bad.push(`${l.text}: chip on a link`);
      for (const o of sc.labels) {
        if (o === l) continue;
        if (polysMeet(chip, rect(o.chip))) bad.push(`${l.text}: chip on the chip of ${o.text}`);
        if (lead.some((q) => inPoly(q, rect(o.chip, 2)))) bad.push(`${l.text}: leader across the chip of ${o.text}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

/* Where the dotted lines of the four diagrams stop (app/lib/links.js; the products tree, the product chains, the
   building blocks, the lanes of the about page). Every line starts on the edge of one part and stops on the edge of
   another: no stub past the first or the last part. The boxes follow app/site.css at each side of its two
   breakpoints (1080 and 760 px); the theme changes colours only, so one geometry stands for both. */

const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });
const columns = (n, width, gap, x, y, height) => Array.from({ length: n }, (_, i) => box(x + i * ((width - gap * (n - 1)) / n + gap), y, (width - gap * (n - 1)) / n, height));
const stacked = (heights, width, gap, x, y) => heights.map((h, i) => box(x, y + heights.slice(0, i).reduce((s, v) => s + v + gap, 0), width, h));

// the products tree: the pill and the five column heads; five columns, then three, then one
function tree(width) {
  const phone = width <= 760, pad = phone ? 16 : 32, inner = Math.min(width, 1200) - 2 * pad - (phone ? 32 : 64);
  const root = box(pad + inner / 2 - 68, pad, 136, 56);
  const y = root.bottom + (phone ? 40 : 56);
  if (phone) return { root, gutter: 40, leaves: stacked([19, 19, 19, 19, 19], inner - 40, 190, pad + 40, y) };
  if (width > 1080) return { root, gutter: 16, leaves: columns(5, inner, 16, pad, y, 19) };
  return { root, gutter: 16, leaves: [...columns(3, inner, 16, pad, y, 19), ...columns(3, inner, 16, pad, y + 220, 19).slice(0, 2)] };
}
// three boxes in a row that stands as one column on a phone (the chains and the lanes)
const row = (pad, heights) => (width) => {
  const inner = Math.min(width, 1200) - 2 * pad - 32;
  if (width <= 760) return stacked(heights, inner, 40, pad, pad).map((b) => [b]);
  return columns(3, inner, 40, pad, pad, Math.max(...heights)).map((b) => [b]);
};
// the building blocks: one, two, one, at every width
const blocks = (width) => {
  const inner = Math.min(width > 1080 ? width / 2 : width, 600) - 80;
  return [[box(24, 24, inner, 96)], columns(2, inner, 16, 24, 160, 60), [box(24, 260, inner, 60)]];
};

const WIDTHS = [1440, 1081, 1080, 761, 760, 390, 320];
const corners = (d) => [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
const onEdge = ([x, y], b) => x >= b.left - 1 && x <= b.right + 1 && y >= b.top - 1 && y <= b.bottom + 1
  && Math.min(Math.abs(x - b.left), Math.abs(x - b.right), Math.abs(y - b.top), Math.abs(y - b.bottom)) <= 1;
const between = (v, a, b) => v >= Math.min(a, b) - 1 && v <= Math.max(a, b) + 1;

describe.each(WIDTHS)('where the diagram lines stop at %i px', (width) => {
  it('the products tree: from the foot of the pill to the edge of each column head', () => {
    const { root, leaves, gutter } = tree(width);
    const { paths } = treeLinks(root, leaves, { gutter });
    expect(paths).toHaveLength(leaves.length);
    paths.forEach((p, i) => {
      const pts = corners(p.d), first = pts[0], last = pts.at(-1);
      expect(onEdge(first, root), `line ${i} starts at ${first}`).toBe(true);
      expect(onEdge(last, leaves[i]), `line ${i} stops at ${last}`).toBe(true);
      // no corner above the pill's foot or below the end of its own line, such as a spine that runs on
      expect(pts.filter(([, y]) => !between(y, first[1], last[1])), `line ${i} runs past an end`).toEqual([]);
      expect(pts.filter(([x]) => x < Math.min(...leaves.map((b) => b.left)) - gutter), `line ${i} leaves the frame`).toEqual([]);
    });
  });

  it.each([
    ['the product chains', row(16, [150, 150, 150])],
    ['the about lanes', row(16, [190, 210, 170])],
    ['the building blocks', blocks]
  ])('%s: from edge to edge of the two parts each line joins', (_, layout) => {
    const layers = layout(width);
    const pairs = layers.slice(1).flatMap((next, i) => layers[i].flatMap((a) => next.map((b) => [a, b])));
    const { paths } = layerLinks(layers);
    expect(paths).toHaveLength(pairs.length);
    paths.forEach((p, i) => {
      const [a, b] = pairs[i];
      const pts = corners(p.d), first = pts[0], last = pts.at(-1);
      expect(onEdge(first, a), `line ${i} starts at ${first}`).toBe(true);
      expect(onEdge(last, b), `line ${i} stops at ${last}`).toBe(true);
      expect(pts.filter(([x, y]) => !between(x, first[0], last[0]) || !between(y, first[1], last[1])), `line ${i} runs past an end`).toEqual([]);
    });
  });
});
