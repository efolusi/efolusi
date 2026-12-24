/* The dotted links of the diagrams (the products tree, the product chains, the building blocks, the lanes of the about
   page), worked out from the boxes the browser laid out. Pure: boxes in, SVG paths out; app/components/Links.jsx
   measures the boxes and draws the paths.

   A box is { left, top, right, bottom } in px from the top left corner of the frame. A path is { d, length }: `d` runs
   from the centre of one box's edge to the centre of the other's, along the two axes; `length` is the pathLength the
   path gets, in dash units. Every path is drawn with the same dash (CSS: `stroke-dasharray:0 8`, round caps, so one
   round dot every 8 units) and the same loop (`stroke-dashoffset` 0 to -48), so every segment moves in the same
   direction at the same speed, and at rest (offset 0) a dot stands at every 8 units from the start.

   One dash unit is `period` px of the frame. Paths that share a stretch (the trunk and the bus of the tree) start at
   the same point with the same period, so their dots fall on each other and never double. The period is picked near
   8 px so that the joints fall on a dot. */

export const DASH = 8;
const MIN_PERIOD = 6.5;
const MAX_PERIOD = 10;

const cx = (b) => (b.left + b.right) / 2;
const cy = (b) => (b.top + b.bottom) / 2;
const r2 = (v) => Math.round(v * 100) / 100;

/** A period near DASH px that fits a whole number of times into `span` px. */
export function periodFor(span) {
  const p = span / Math.max(1, Math.round(span / DASH));
  return p >= MIN_PERIOD && p <= MAX_PERIOD ? p : DASH;
}

/** `length` px rounded to a whole number of periods, at least one. */
const whole = (length, period) => Math.max(1, Math.round(length / period)) * period;

/** One path through `points` (each [x, y]): repeated points dropped, `length` in dash units. */
export function path(points, period) {
  const pts = points.filter((p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]);
  let px = 0;
  for (let i = 1; i < pts.length; i++) px += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r2(x)} ${r2(y)}`).join(' ');
  return { d, length: r2((px * DASH) / period) };
}

/** Boxes grouped into rows by their top edge, top row first, each row left to right. */
function rows(boxes) {
  const out = [];
  for (const b of [...boxes].sort((a, z) => a.top - z.top || a.left - z.left)) {
    const row = out.find((r) => Math.abs(r[0].top - b.top) < 2);
    if (row) row.push(b);
    else out.push([b]);
  }
  return out.map((r) => r.sort((a, z) => a.left - z.left));
}

/** The family tree: one path from the bottom centre of `root` to each leaf, in the order of `leaves`.
    Leaves in rows: down to a bus above the first row, along it, down to the top centre of each leaf; a later row is
    reached by a riser down the column gap nearest its middle to a bus above that row. Leaves in one column (a phone):
    down, along to a spine left of the column, down the spine and in to each leaf's left edge, within half a period of
    its middle, so that every bend of the spine falls on a dot. `gutter` is the room left of the column for the spine,
    in px. */
export function treeLinks(root, leaves, { gutter = 16 } = {}) {
  if (!leaves.length) return { period: DASH, paths: [] };
  const grid = rows(leaves);
  const first = grid[0];
  // the trunk stands on the middle of the first row when the root's centre is less than a pixel off it (a centred
  // root and a grid round differently), so that each column centre lies whole pitches from the junction
  const mid = (cx(first[0]) + cx(first[first.length - 1])) / 2;
  const x0 = first.length > 1 && Math.abs(mid - cx(root)) < 1 ? mid : cx(root);
  const y0 = root.bottom;

  if (grid.every((r) => r.length === 1) && grid.length > 1) {
    // one column: the spine stands half the gutter left of the column, a whole number of periods from the root
    const left = Math.min(...leaves.map((b) => b.left));
    const run = x0 - (left - gutter / 2);
    const period = periodFor(run);
    const xs = x0 - whole(run, period);
    const yj = y0 + whole((first[0].top - y0) / 2, period);
    // each branch leaves the spine a whole number of periods below its top corner: the one nearest the leaf's middle
    // that stays in the middle third of the leaf's edge, clear of its rounded corners
    const branch = (b) => {
      const n = (cy(b) - yj) / period;
      const fits = (k) => yj + k * period >= b.top + (b.bottom - b.top) / 3 && yj + k * period <= b.bottom - (b.bottom - b.top) / 3;
      const k = [Math.round(n), Math.floor(n), Math.ceil(n)].find(fits);
      return k === undefined ? cy(b) : yj + k * period;
    };
    return {
      period,
      paths: leaves.map((b) => path([[x0, y0], [x0, yj], [xs, yj], [xs, branch(b)], [b.left, branch(b)]], period))
    };
  }

  // rows: the joints sit on whole periods when the period divides half the distance between two column centres
  const pitch = first.length > 1 ? (cx(first[first.length - 1]) - cx(first[0])) / (first.length - 1) : 2 * DASH * 4;
  const period = periodFor(pitch / 2);
  const busY = [y0 + whole(((first[0].top - y0) * 4) / 7, period)];
  const riserX = [x0];
  for (let i = 1; i < grid.length; i++) {
    const row = grid[i];
    const middle = (cx(row[0]) + cx(row[row.length - 1])) / 2;
    // the gap between two leaves of the row above, nearest the middle of this row
    const above = grid[i - 1];
    let x = row[0].left - gutter / 2;
    for (let k = 1; k < above.length; k++) {
      const gap = (above[k - 1].right + above[k].left) / 2;
      if (k === 1 || Math.abs(gap - middle) < Math.abs(x - middle)) x = gap;
    }
    riserX.push(x);
    const prev = busY[i - 1];
    busY.push(prev + whole(row[0].top - prev - (first[0].top - busY[0]), period));
  }
  const paths = leaves.map((b) => {
    const r = grid.findIndex((row) => row.includes(b));
    const pts = [[x0, y0], [x0, busY[0]]];
    for (let i = 1; i <= r; i++) pts.push([riserX[i], busY[i - 1]], [riserX[i], busY[i]]);
    pts.push([cx(b), busY[r]], [cx(b), b.top]);
    // a leaf straight under the root: one straight line, no bus
    if (r === 0 && Math.abs(cx(b) - x0) < 0.5) return path([[x0, y0], [x0, b.top]], period);
    return path(pts, period);
  });
  return { period, paths };
}

/** A link from box `a` to box `b` beside or below it: straight from edge centre to edge centre when one box's centre
    line meets the other, else with one bend half way. Its own period fits it a whole number of times. */
export function pairLink(a, b) {
  let pts;
  if (b.top >= a.bottom - 1) {
    // below: the centre line of the narrower box, when it crosses the other one
    const narrow = a.right - a.left <= b.right - b.left ? a : b;
    const wide = narrow === a ? b : a;
    const x = cx(narrow);
    if (x > wide.left && x < wide.right) pts = [[x, a.bottom], [x, b.top]];
    else {
      const ym = (a.bottom + b.top) / 2;
      pts = [[cx(a), a.bottom], [cx(a), ym], [cx(b), ym], [cx(b), b.top]];
    }
  } else if (b.left >= a.right - 1) {
    const low = a.bottom - a.top <= b.bottom - b.top ? a : b;
    const tall = low === a ? b : a;
    const y = cy(low);
    if (y > tall.top && y < tall.bottom) pts = [[a.right, y], [b.left, y]];
    else {
      const xm = (a.right + b.left) / 2;
      pts = [[a.right, cy(a)], [xm, cy(a)], [xm, cy(b)], [b.left, cy(b)]];
    }
  } else return null;
  let px = 0;
  for (let i = 1; i < pts.length; i++) px += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
  return path(pts, periodFor(px));
}

/** Layers in order (each a list of boxes): every box of a layer linked to every box of the next. */
export function layerLinks(layers) {
  const paths = [];
  for (let i = 1; i < layers.length; i++) for (const a of layers[i - 1]) for (const b of layers[i]) {
    const p = pairLink(a, b);
    if (p) paths.push(p);
  }
  return { paths };
}
