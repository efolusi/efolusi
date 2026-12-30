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
// Every product mark is read from brand/logos/; serv has no file there yet, and its own mark is the one file left in
// scripts/art/marks/.
export const markFile = (name) => {
  const logo = new URL(`../../brand/logos/${name}.svg`, import.meta.url);
  try { return readFileSync(logo, 'utf8'); } catch { return readFileSync(new URL(`./marks/${name}.svg`, import.meta.url), 'utf8'); }
};
// The box form of a mark (brand/logos/<name>-box-light.svg and -box-dark.svg): its paths, the same in both files, and
// the fill of each path in the light and the dark file; null for a mark without a box form.
// suffix '-box-small' reads the optional small box form drawn for tiles below 32 px.
export const boxForm = (name, suffix = '-box') => {
  const read = (theme) => {
    try { return readFileSync(new URL(`../../brand/logos/${name}${suffix}-${theme}.svg`, import.meta.url), 'utf8'); } catch { return null; }
  };
  const [light, dark] = [read('light'), read('dark')];
  if (!light || !dark) return null;
  const parts = (svg) => [...svg.matchAll(/<path fill="([^"]+)"( fill-rule="evenodd")? d="([^"]+)"\/>/g)].map((m) => ({ fill: m[1], rule: m[2] ? 'evenodd' : 'nonzero', d: m[3] }));
  const [l, k] = [parts(light), parts(dark)];
  if (!l.length || l.length !== k.length || l.some((p, i) => p.d !== k[i].d)) throw new Error(`${name}: the light and dark box forms differ in shape`);
  return { paths: l.map(({ d, rule }) => ({ d, rule })), light: l.map((p) => p.fill), dark: k.map((p) => p.fill) };
};
export const markPaths = (name) => [...markFile(name).matchAll(/<path[^>]*?d="([^"]+)"/g)].map((m) => m[1]);
// The optional small form of a mark (brand/logos/<name>-small-light.svg and -small-dark.svg), drawn for sizes below
// 32 px where the traces of the full drawing merge: its paths, the same in both files; null for a mark without one.
export const smallMarkPaths = (name) => {
  const read = (theme) => {
    try { return readFileSync(new URL(`../../brand/logos/${name}-small-${theme}.svg`, import.meta.url), 'utf8'); } catch { return null; }
  };
  const [light, dark] = [read('light'), read('dark')];
  if (!light || !dark) return null;
  const d = (svg) => [...svg.matchAll(/<path[^>]*?d="([^"]+)"/g)].map((m) => m[1]);
  if (d(light).join() !== d(dark).join()) throw new Error(`${name}: the light and dark small forms differ in shape`);
  return d(light);
};
// The width every picture is drawn at on a 390 px phone: the 358 px wrap less the 16 px padding and the border of its
// stage. One picture scales across widths, so a mark is judged at this, its smallest layout.
export const PHONE_ART_PX = 324;

// The scene data of the picture drawn last, read by scripts/art/pictures.mjs right after it draws one.
let last = null;
export const lastScene = () => last;

export function scene(o) {
  const B = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const grow = (x, y) => { B.x0 = Math.min(B.x0, x); B.y0 = Math.min(B.y0, y); B.x1 = Math.max(B.x1, x); B.y1 = Math.max(B.y1, y); };
  const P = (x, y, z) => [o.ox + (x - y) * C * o.s, o.oy + (x + y) * S * o.s - z * o.s];
  const pts = (list) => list.map((p) => { const q = P(...p); grow(...q); return q.map(r).join(','); }).join(' ');
  const out = [];
  // What the tests read (test/art-lines.test.js): every box, link, label and glyph, in drawing order. Links are
  // painted right after the ground they lie on and before every part, so each part hides its own end of a link.
  const parts = [], links = [], labels = [], glyphs = [], marks = [];
  let order = 0, under = null;
  const api = {
    P,
    data: () => ({ parts, links, labels, glyphs, marks, origin: [o.ox, o.oy], scale: o.s }),
    // A box with its three visible faces. tone: sand | stone | copper | cocoa | code | cream
    box(x, y, z, w, d, h, tone = 'sand', cls = '') {
      const c6 = (n) => Math.round(n * 1e6) / 1e6;
      const part = { x, y, z, w, d, h, tone, float: /\bfloat\b/.test(cls), order: order++, cx: c6(x + w / 2), cy: c6(y + d / 2), top: [c6(x + w / 2), c6(y + d / 2), c6(z + h)] };
      parts.push(part);
      const t = `var(--iso-${tone}-t)`, l = `var(--iso-${tone}-l)`, rr = `var(--iso-${tone}-r)`;
      out.push(`<g class="iso-box ${cls}">`
        + `<polygon points="${pts([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]])}" fill="${l}"/>`
        + `<polygon points="${pts([[x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]])}" fill="${rr}"/>`
        + `<polygon points="${pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])}" fill="${t}"/>`
        + `<polygon points="${pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z], [x, y + d, z + h]])}" fill="none" stroke="var(--iso-edge)" stroke-width="1" stroke-linejoin="round"/>`
        + `</g>`);
      return part;
    },
    // The ground the links lie on: a box, and right after it the layer every link is painted in.
    ground(...args) {
      const part = api.box(...args);
      under = { at: out.length, list: [], order: part.order };
      out.push('');
      return part;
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
      api.spot(face, x, y, z, size);
      // a brand glyph (github-brand) is a filled shape, not a stroke
      if (/-brand$/.test(name)) return out.push(`<g transform="${api.m(face, x, y, z, size, 24)}" fill="${ink}">${iconInner(name)}</g>`);
      out.push(`<g transform="${api.m(face, x, y, z, size, 24)}" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${iconInner(name)}</g>`);
    },
    // Every mark of the pictures is below 32 px on a phone (test/mark-small.test.js checks it), so it is printed in
    // its small form when the mark has one.
    mark(name, face, x, y, z, size, ink = 'var(--iso-mark)') {
      api.spot(face, x, y, z, size);
      marks.push({ name, side: size * o.s });
      out.push(`<g transform="${api.m(face, x, y, z, size, 64)}" fill="${ink}">${(smallMarkPaths(name) ?? markPaths(name)).map((d) => `<path fill-rule="evenodd" d="${d}"/>`).join('')}</g>`);
    },
    // The square a glyph or mark takes on its face, on screen, for the tests.
    spot(face, x, y, z, size) {
      const sq = { top: [[0, 0, 0], [size, 0, 0], [size, size, 0], [0, size, 0]], left: [[0, 0, 0], [size, 0, 0], [size, 0, -size], [0, 0, -size]], right: [[0, 0, 0], [0, -size, 0], [0, -size, -size], [0, 0, -size]] }[face];
      glyphs.push({ face, z, square: sq.map(([a, b, c]) => P(x + a, y + b, z + c)), order: order++ });
    },
    // A flat rounded slot on a face (screen lines, rack slots).
    slot(face, x, y, z, w, h, fill) {
      out.push(`<rect x="0" y="0" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="${fill}" transform="${api.m(face, x, y, z, 1, 1)}"/>`);
    },
    // A link on the ground between two parts standing on it: from the centre of one footprint to the centre of the
    // other, along the ground axes, bending once at the corner (x of the end, y of the start) or, with yFirst, (x of
    // the start, y of the end). It is painted in the layer under every part, with animated pulses.
    link(from, to, yFirst = false) {
      if (!under) throw new Error('a link needs a ground');
      const z = from.z;
      const corner = yFirst ? [from.cx, to.cy] : [to.cx, from.cy];
      const list = [[from.cx, from.cy], corner, [to.cx, to.cy]].filter((p, i, all) => !i || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
      links.push({ pts: list.map(([x, y]) => [x, y, z]), order: under.order + 0.5 });
      const d = list.map((p, i) => (i ? 'L' : 'M') + P(p[0], p[1], z).map(r).join(' ')).join(' ');
      under.list.push(`<path class="flow" d="${d}" fill="none"/>`);
    },
    // A flat callout chip on an upright leader that rises `rise` px from a free spot of a part's top: its middle, or
    // opts.at, a point [x, y] of the top in world units, clear of the glyph printed there. align: the chip stands
    // centred on the leader, or starts (start) or ends (end) beside it.
    label(text, part, rise, opts = {}) {
      const [ax, ay] = P(...(opts.at ? [...opts.at, part.z + part.h] : part.top));
      const w = Math.round(text.length * 7.1 + 28), h = 30;
      const ty = ay - rise;
      const left = opts.align === 'start' ? ax - 24 : opts.align === 'end' ? ax + 24 - w : ax - w / 2;
      const chip = { x: r(left), y: r(ty - h), w, h };
      labels.push({ text, part, at: opts.at ?? part.top.slice(0, 2), pin: [r(ax), r(ay)], top: [r(ax), r(ty)], chip, order: order++ });
      grow(left, ty - h); grow(left + w, ay);
      out.push(`<g class="iso-label${opts.soon ? ' is-soon' : ''}"><path d="M${r(ax)} ${r(ay)} L${r(ax)} ${r(ty)}" class="leader"/><circle cx="${r(ax)}" cy="${r(ay)}" r="3.5" class="pin"/>`
        + `<rect x="${chip.x}" y="${chip.y}" width="${w}" height="${h}" rx="15" class="chip"/>`
        + `<text x="${r(left + w / 2)}" y="${r(ty - h / 2 + 4.5)}" text-anchor="middle">${text}</text></g>`);
    },
    // The viewBox is the bounds of everything drawn plus a margin, so every scene fills its frame.
    svg(_vb, alt, cls = '') {
      last = api.data();
      if (under) out[under.at] = under.list.join('');
      const m = 20, vb = [B.x0 - m, B.y0 - m, B.x1 - B.x0 + 2 * m, B.y1 - B.y0 + 2 * m].map(r).join(' ');
      return `<svg class="art ${cls}" viewBox="${vb}" role="img" aria-label="${alt.replace(/"/g, '&quot;')}">${out.join('')}</svg>`;
    },
  };
  return api;
}
