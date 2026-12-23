import { describe, expect, it } from 'vitest';
import { ART } from '../app/lib/site-art.generated.js';

/* The lines of the isometric pictures, read from the generated file the pages render. A flow line never runs or ends
   out of sight behind a box: the picture is painted in order, so a box drawn after a flow covers it wherever one
   of its faces lies over the line. The dashed outline of the missing page on the 404 is held to the same rule. Label
   leaders run on an axis of the drawing (vertical, or 30 degrees either side of horizontal) and stay clear of the
   glyphs on the faces. */

const nums = (s) => s.match(/-?\d+(?:\.\d+)?/g).map(Number);
const pairs = (list) => list.reduce((out, n, i) => (i % 2 ? out : [...out, [n, list[i + 1]]]), []);
// Each drawn part in paint order: boxes (their three faces), flows, dashed outlines, leaders and glyph groups.
function parts(body) {
  const out = [];
  const re = /<g class="iso-box([^"]*)">([\s\S]*?)<\/g>|<path class="flow" d="([^"]+)"|<polygon points="([^"]+)"[^>]*stroke-dasharray[^>]*\/>|<path d="([^"]+)" class="leader"\/>|<g transform="matrix\(([^)]+)\)" fill="none"[^>]*>/g;
  for (const m of body.matchAll(re)) {
    // A box covers what its three filled faces cover.
    if (m[2]) out.push({ kind: 'box', float: /\bfloat\b/.test(m[1]), faces: [...m[2].matchAll(/<polygon points="([^"]+)" fill="var/g)].map((f) => pairs(nums(f[1]))) });
    else if (m[3]) out.push({ kind: 'line', what: 'flow', pts: pairs(nums(m[3])) });
    else if (m[4]) { const p = pairs(nums(m[4])); out.push({ kind: 'line', what: 'outline', pts: [...p, p[0]] }); }
    else if (m[5]) out.push({ kind: 'leader', pts: pairs(nums(m[5])) });
    else out.push({ kind: 'glyph', m: nums(m[6]) });
  }
  return out;
}
// Distance from a point to the segment a-b.
const segDist = ([x, y], [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
// Inside the polygon by more than `margin` px (a line that only touches a box's edge is in sight).
const deepInside = (p, poly, margin) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside && poly.every((q, i) => segDist(p, q, poly[(i + 1) % poly.length]) > margin);
};
const samples = (pts, step = 2) => pts.slice(1).flatMap((b, i) => {
  const a = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n + 1 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
});

// The pictures whose label leaders stand on an axis of the drawing; the others keep the leaders of their approved
// design for now.
const ON_AXIS = ['token', 'careers'];
const angle = ([[x0, y0], [x1, y1]]) => (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
const onAxis = (deg) => [90, -90, 30, -30, 150, -150].some((a) => Math.abs(deg - a) < 0.5);

// The five pictures of the home, about, security and contact pages were approved and shipped before this rule was
// measured: their flows still run into the laptop or under a box. They are listed here until they are redrawn; a
// picture on this list whose flows all show fails as stale, so the list only shrinks.
const KNOWN_HIDDEN = ['hero', 'trust', 'about', 'security', 'contact'];

const pictures = Object.entries(ART).flatMap(([lang, set]) => Object.entries(set).map(([name, p]) => [`${name} (${lang})`, p.body, KNOWN_HIDDEN.includes(name)]));

describe.each(pictures)('the %s picture', (_, body, known) => {
  const drawn = parts(body);

  it(known ? 'still hides a flow (known, listed above)' : 'shows every flow line, start to end, in front of the boxes', () => {
    const hidden = [];
    drawn.forEach((line, i) => {
      if (line.kind !== 'line') return;
      // A parcel carried along a flow (a floating box) sits on its line on purpose; the dashed outline has none.
      const later = drawn.slice(i + 1).filter((b) => b.kind === 'box' && (line.what === 'outline' || !b.float));
      for (const p of samples(line.pts)) {
        const box = later.find((b) => b.faces.some((f) => deepInside(p, f, 2)));
        if (box) hidden.push(`${line.what} ${line.pts.map((q) => q.join(' ')).join(' / ')} behind the box at ${box.faces[2][0].join(' ')}`);
      }
    });
    if (known) expect(hidden.length, 'stale: remove it from KNOWN_HIDDEN').toBeGreaterThan(0);
    else expect([...new Set(hidden)]).toEqual([]);
  });

  it('runs every label leader past the glyphs, not across them', () => {
    // The square a glyph is drawn in (24 by 24 on its face), less a 2 px edge where a leader may start beside it.
    const glyphs = drawn.filter((g) => g.kind === 'glyph').map(({ m: [a, b, c, d, e, f] }) => [[0, 0], [24, 0], [24, 24], [0, 24]].map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]));
    const crossed = drawn.filter((l) => l.kind === 'leader' && samples(l.pts).slice(3).some((p) => glyphs.some((g) => deepInside(p, g, 2))));
    expect(crossed.map((l) => l.pts.map((q) => q.join(' ')).join(' / '))).toEqual([]);
  });
});

describe.each(Object.keys(ART))('the label leaders (%s)', (lang) => {
  it.each(ON_AXIS)('of the %s picture lie on an axis of the drawing', (name) => {
    const leaders = parts(ART[lang][name].body).filter((l) => l.kind === 'leader');
    expect(leaders.length).toBeGreaterThan(0);
    expect(leaders.map((l) => angle(l.pts)).filter((d) => !onAxis(d))).toEqual([]);
  });
});
