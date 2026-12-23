// Isometric drawing kit for the efolusi.com illustrations.
// World units: x to the lower right, y to the lower left, z up. One unit = o.s px.
// Every fill is a CSS variable, so light and dark come from site.css. Icons are Meridian 2.16.0 glyphs
// (24px grid, 2px stroke); product marks are the official 64px marks from each product's site.
// Copied from the approved design (2026-12-22); only the two file readers below differ.
import { readFileSync } from 'node:fs';
import { SVGS as MERIDIAN } from '@efolusi/meridian/icons/_svg.js';
import { EXTRA_SVGS } from '../../app/lib/extra-icons.js';
const C = Math.cos(Math.PI / 6), S = 0.5;
const r = (n) => Math.round(n * 10) / 10;

// The glyphs come from the installed Meridian package, the same table its Icon component draws from, and the few
// glyphs it lacks (app/lib/extra-icons.js).
const SVGS = { ...MERIDIAN, ...EXTRA_SVGS };
export const iconInner = (name) => {
  const s = SVGS[name];
  if (!s) throw new Error(`not a Meridian icon: ${name}`);
  return s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
};
// The eight family marks live in brand/logos/; cops, zoyya and serv are copies of their own sites' marks.
export const markFile = (name) => {
  const own = new URL(`./marks/${name}.svg`, import.meta.url);
  try { return readFileSync(own, 'utf8'); } catch { return readFileSync(new URL(`../../brand/logos/${name}.svg`, import.meta.url), 'utf8'); }
};
export const markPaths = (name) => [...markFile(name).matchAll(/<path[^>]*?d="([^"]+)"/g)].map((m) => m[1]);

export function scene(o) {
  const B = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const grow = (x, y) => { B.x0 = Math.min(B.x0, x); B.y0 = Math.min(B.y0, y); B.x1 = Math.max(B.x1, x); B.y1 = Math.max(B.y1, y); };
  const P = (x, y, z) => [o.ox + (x - y) * C * o.s, o.oy + (x + y) * S * o.s - z * o.s];
  const pts = (list) => list.map((p) => { const q = P(...p); grow(...q); return q.map(r).join(','); }).join(' ');
  const out = [];
  const api = {
    P,
    add: (s) => out.push(s),
    // A box with its three visible faces. tone: sand | stone | copper | cocoa | code | cream
    box(x, y, z, w, d, h, tone = 'sand', cls = '') {
      const t = `var(--iso-${tone}-t)`, l = `var(--iso-${tone}-l)`, rr = `var(--iso-${tone}-r)`;
      out.push(`<g class="iso-box ${cls}">`
        + `<polygon points="${pts([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]])}" fill="${l}"/>`
        + `<polygon points="${pts([[x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]])}" fill="${rr}"/>`
        + `<polygon points="${pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])}" fill="${t}"/>`
        + `<polygon points="${pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z], [x, y + d, z + h]])}" fill="none" stroke="var(--iso-edge)" stroke-width="1" stroke-linejoin="round"/>`
        + `</g>`);
    },
    // The matrix that maps a flat 0..n square onto a face. face: top | left (the y+d face) | right (the x+w face)
    m(face, x, y, z, size, n) {
      const k = size / n, s = o.s;
      let a, b, c, d, X, Y;
      if (face === 'top') { [X, Y] = P(x, y, z); a = C * s * k; b = S * s * k; c = -C * s * k; d = S * s * k; }
      else if (face === 'left') { [X, Y] = P(x, y, z); a = C * s * k; b = S * s * k; c = 0; d = s * k; }
      else { [X, Y] = P(x, y, z); a = C * s * k; b = -S * s * k; c = 0; d = s * k; }
      return `matrix(${[a, b, c, d, X, Y].map((v) => Math.round(v * 1000) / 1000).join(' ')})`;
    },
    // A Meridian glyph printed on a face. (x, y, z) is the face corner the glyph starts from:
    // top: the back corner; left: the upper left corner of the y face; right: the upper left corner of the x face.
    glyph(name, face, x, y, z, size, ink = 'var(--iso-ink)', sw = 2) {
      out.push(`<g transform="${api.m(face, x, y, z, size, 24)}" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${iconInner(name)}</g>`);
    },
    mark(name, face, x, y, z, size, ink = 'var(--iso-mark)') {
      out.push(`<g transform="${api.m(face, x, y, z, size, 64)}" fill="${ink}">${markPaths(name).map((d) => `<path fill-rule="evenodd" d="${d}"/>`).join('')}</g>`);
    },
    // A flat rounded slot on a face (screen lines, rack slots).
    slot(face, x, y, z, w, h, fill) {
      out.push(`<rect x="0" y="0" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="${fill}" transform="${api.m(face, x, y, z, 1, 1)}"/>`);
    },
    // A path on the ground plane z, through world points; animated pulses when cls includes flow.
    path(list, z, cls = 'flow') {
      const d = list.map((p, i) => (i ? 'L' : 'M') + P(p[0], p[1], z).map(r).join(' ')).join(' ');
      out.push(`<path class="${cls}" d="${d}" fill="none"/>`);
    },
    // A flat callout chip with a leader to a world point. opts.align: the chip's anchor side. opts.axis lays the
    // leader on an axis of the drawing, dy long: z (vertical), x (down to the right) or y (down to the left); dx is
    // then ignored.
    label(text, at, dx, dy, opts = {}) {
      const [ax, ay] = P(...at);
      const w = Math.round(text.length * 7.1 + 28), h = 30;
      const run = { z: 0, x: dy * C / S, y: -dy * C / S }[opts.axis] ?? dx;
      const cx = ax + run, cy = ay + dy;
      const left = opts.align === 'end' ? cx - w : opts.align === 'middle' ? cx - w / 2 : cx;
      grow(left, cy - h / 2); grow(left + w, cy + h / 2);
      out.push(`<g class="iso-label${opts.soon ? ' is-soon' : ''}"><path d="M${r(ax)} ${r(ay)} L${r(cx)} ${r(cy)}" class="leader"/><circle cx="${r(ax)}" cy="${r(ay)}" r="3.5" class="pin"/>`
        + `<rect x="${r(left)}" y="${r(cy - h / 2)}" width="${w}" height="${h}" rx="15" class="chip"/>`
        + `<text x="${r(left + w / 2)}" y="${r(cy + 4.5)}" text-anchor="middle">${text}</text></g>`);
    },
    // The viewBox is the bounds of everything drawn plus a margin, so every scene fills its frame.
    svg(_vb, alt, cls = '') {
      const m = 20, vb = [B.x0 - m, B.y0 - m, B.x1 - B.x0 + 2 * m, B.y1 - B.y0 + 2 * m].map(r).join(' ');
      return `<svg class="art ${cls}" viewBox="${vb}" role="img" aria-label="${alt.replace(/"/g, '&quot;')}">${out.join('')}</svg>`;
    },
  };
  return api;
}
