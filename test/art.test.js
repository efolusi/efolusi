import { describe, expect, it } from 'vitest';
import { ART } from '../app/lib/site-art.generated.js';

// Seen: links in a picture that rose at 15 degrees or ran almost level, off the projection. In the isometric pictures
// a line runs along a ground axis (30 degrees either way on screen) or straight up; every flow, leader and dashed
// outline of every picture is read here, segment by segment, from the generated file the pages render. Copied from
// the cops site (test/art.test.ts); the glyphs and marks are drawn in their own grid and left out.

// The segments of every line: a flow, a leader, the dashed outline of the 404.
function segments(body) {
  const out = [];
  const lines = [...body.matchAll(/<path class="flow" d="([^"]+)"|<path d="([^"]+)" class="leader"\/>|<polygon points="([^"]+)"[^>]*stroke-dasharray/g)];
  for (const m of lines) {
    const n = (m[1] ?? m[2] ?? m[3]).match(/-?\d+(?:\.\d+)?/g).map(Number);
    const pts = n.reduce((o, v, i) => (i % 2 ? o : [...o, [v, n[i + 1]]]), []);
    if (m[3]) pts.push(pts[0]);
    for (let i = 1; i < pts.length; i++) out.push({ from: pts[i - 1], to: pts[i], path: m[0].slice(0, 90) });
  }
  return out;
}

const pictures = Object.entries(ART).flatMap(([lang, set]) => Object.keys(set).map((name) => [name, lang, set[name].body]));

describe('the lines of the pictures', () => {
  it('are found: the reader sees the flows, leaders and outlines', () => {
    expect(pictures.reduce((n, [, , body]) => n + segments(body).length, 0)).toBeGreaterThan(40);
  });
  it.each(pictures)('run along the projection\'s axes in the %s picture (%s)', (name, _lang, body) => {
    const segs = segments(body).filter(({ from, to }) => Math.hypot(to[0] - from[0], to[1] - from[1]) >= 2);
    for (const { from, to, path } of segs) {
      const deg = (Math.atan2(Math.abs(to[1] - from[1]), Math.abs(to[0] - from[0])) * 180) / Math.PI;
      // 30 degrees: an x or y line; 90: a vertical edge. Coordinates are kept to 0.1, so 1.5 degrees of slack.
      const onAxis = Math.abs(deg - 30) < 1.5 || Math.abs(deg - 90) < 1.5;
      expect(onAxis, `${name}: ${from} to ${to} runs at ${deg.toFixed(1)} degrees (${path})`).toBe(true);
    }
  });
});
