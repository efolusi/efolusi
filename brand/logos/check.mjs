#!/usr/bin/env node
// Checks every logo file in this folder (or the folders given) against README.md: the one-colour <product>.svg and
// its four coloured forms; in this folder also the favicon set of every product (favicons/<product>/). Reads forms.json here and the Meridian tokens of the installed package.
// Usage: node check.mjs [dir ...]   Exit 1 on any FAIL.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const dirs = process.argv.length > 2 ? process.argv.slice(2) : [here];
const COLOR = '#2C1709';
const BOXES = { wide: [60, 40], square: [52, 52], tall: [50, 58] };
const KIND = { komando: 'wide', trady: 'wide', meridian: 'wide', glamor: 'tall', toolips: 'square', cuwan: 'square', kongkow: 'square', 'design-tokens': 'square', cops: 'square', zoyya: 'square' };
const NAMES = ['komando', 'trady', 'toolips', 'cuwan', 'kongkow', 'meridian', 'glamor', 'design-tokens', 'cops', 'zoyya'];
const FORMS = ['', '-light', '-dark', '-box-light', '-box-dark'];
let fails = 0;
const CEILING = { komando: 38, trady: 115, toolips: 42, cuwan: 63, kongkow: 32, meridian: 27, glamor: 27, 'design-tokens': 30, cops: 41, zoyya: 141 };
// 2026-12-30: zoyya replaced (owner-approved new mark); measured 113 segments in spec form; ceiling = N + 25% by the spec's own rule.

// The colours of the forms: a hex value, or a Meridian token written as {group.step}.
const SPEC = JSON.parse(readFileSync(join(here, 'forms.json'), 'utf8'));
const TOKENS = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('@efolusi/meridian/tokens.json'), 'utf8'));
function colour(v) {
  while (v.startsWith('{')) v = v.slice(1, -1).split('.').reduce((node, k) => node[k], TOKENS).$value;
  return v.toUpperCase();
}

function polys(cmds) {
  const out = []; let cur = [0, 0], poly = [];
  for (const { c, n } of cmds) {
    if (c === 'M') { if (poly.length) out.push(poly); poly = [[n[0], n[1]]]; cur = [n[0], n[1]]; }
    else if (c === 'L') { cur = [n[0], n[1]]; poly.push(cur); }
    else if (c === 'H') { cur = [n[0], cur[1]]; poly.push(cur); }
    else if (c === 'V') { cur = [cur[0], n[0]]; poly.push(cur); }
    else if (c === 'Q') { for (let t = 0.1; t <= 1.0001; t += 0.1) poly.push([(1 - t) ** 2 * cur[0] + 2 * (1 - t) * t * n[0] + t * t * n[2], (1 - t) ** 2 * cur[1] + 2 * (1 - t) * t * n[1] + t * t * n[3]]); cur = [n[2], n[3]]; }
    else if (c === 'C') { for (let t = 0.1; t <= 1.0001; t += 0.1) { const u = 1 - t; poly.push([u ** 3 * cur[0] + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t ** 3 * n[4], u ** 3 * cur[1] + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t ** 3 * n[5]]); } cur = [n[4], n[5]]; }
  }
  if (poly.length) out.push(poly);
  return out;
}
function ink(cmds, evenodd) {
  const ps = polys(cmds); let hit = 0; const N = 128;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (i + 0.5) * 64 / N, y = (j + 0.5) * 64 / N; let wn = 0;
    for (const p of ps) for (let k = 0; k < p.length; k++) {
      const a = p[k], b = p[(k + 1) % p.length];
      if (a[1] <= y) { if (b[1] > y && (b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1]) > 0) wn++; }
      else if (b[1] <= y && (b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1]) < 0) wn--;
    }
    if (evenodd ? (Math.abs(wn) % 2 === 1) : wn !== 0) hit++;
  }
  return hit / (N * N);
}

function sample(cmds) {
  const pts = []; let cur = [0, 0], start = [0, 0];
  for (const { c, n } of cmds) {
    if (c === 'M') { cur = start = [n[0], n[1]]; pts.push(cur); }
    else if (c === 'L') { cur = [n[0], n[1]]; pts.push(cur); }
    else if (c === 'H') { cur = [n[0], cur[1]]; pts.push(cur); }
    else if (c === 'V') { cur = [cur[0], n[0]]; pts.push(cur); }
    else if (c === 'Q') {
      for (let t = 0.05; t <= 1.0001; t += 0.05) {
        pts.push([(1 - t) ** 2 * cur[0] + 2 * (1 - t) * t * n[0] + t * t * n[2], (1 - t) ** 2 * cur[1] + 2 * (1 - t) * t * n[1] + t * t * n[3]]);
      }
      cur = [n[2], n[3]];
    } else if (c === 'C') {
      for (let t = 0.05; t <= 1.0001; t += 0.05) {
        const u = 1 - t;
        pts.push([u ** 3 * cur[0] + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t ** 3 * n[4], u ** 3 * cur[1] + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t ** 3 * n[5]]);
      }
      cur = [n[4], n[5]];
    } else if (c === 'Z') cur = start;
  }
  return pts;
}

function check(file) {
  const errs = [];
  const name = basename(file, '.svg');
  const src = readFileSync(file, 'utf8');
  if (/<!--|<\?xml|<!DOCTYPE|<metadata|<defs|<g[\s>]|<use|<mask|<style|<text|<image|<linearGradient|<radialGradient|<circle|<rect|<polygon|<line|<ellipse/.test(src)) errs.push('forbidden element or comment');
  if (/\stransform=|\sid=|\sstyle=|\sclass=|stroke/.test(src)) errs.push('forbidden attribute (transform, id, style, class, stroke)');
  const root = src.match(/<svg([^>]*)>/);
  if (!root || root[1].trim() !== 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"') errs.push('root must be exactly: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">');
  const title = src.match(/<title>([^<]+)<\/title>/);
  if (!title) errs.push('missing <title>');
  const paths = [...src.matchAll(/<path\b([^>]*)\/>/g)];
  if (paths.length !== 1) { errs.push(`needs exactly one <path>, found ${paths.length}`); return errs; }
  const attrs = paths[0][1].trim();
  const m = attrs.match(/^fill="([^"]+)"( fill-rule="evenodd")? d="([^"]+)"$/);
  if (!m) { errs.push('path attributes must be: fill, optional fill-rule="evenodd", d (in that order)'); return errs; }
  if (m[1] !== COLOR) errs.push(`fill must be ${COLOR}, found ${m[1]}`);
  const d = m[3];
  if (/[^MLHVQCZ0-9.\-\s,]/.test(d)) errs.push('path uses a command other than absolute M L H V Q C Z');
  const cmds = [...d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)].map(x => ({ c: x[1], n: (x[2].match(/-?\d*\.?\d+/g) || []).map(Number) }));
  const need = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0 };
  for (const { c, n } of cmds) if (n.length !== need[c]) { errs.push(`command ${c} has ${n.length} numbers, needs ${need[c]}`); break; }
  const dec = (d.match(/\d+\.\d{3,}/g) || []);
  if (dec.length) errs.push(`${dec.length} number(s) with more than two decimals, e.g. ${dec[0]}`);
  let prev = [0, 0], short = null, count = 0;
  for (const { c, n } of cmds) {
    if (c === 'Z') continue;
    const end = c === 'H' ? [n[0], prev[1]] : c === 'V' ? [prev[0], n[0]] : n.slice(-2);
    if (c !== 'M') { count++; const l = Math.hypot(end[0] - prev[0], end[1] - prev[1]); if (l < 0.5 && !short) short = `a ${c} segment is ${l.toFixed(2)} long (minimum 0.5), ending at ${end.map(v => +v.toFixed(2)).join(' ')}`; }
    prev = end;
  }
  if (short) errs.push(short);
  if (CEILING[name] && count > CEILING[name]) errs.push(`${count} segments is over the ceiling of ${CEILING[name]}`);
  const coverage = ink(cmds, !!m[2]);
  const pts = sample(cmds);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = x1 - x0, h = y1 - y0;
  const kind = KIND[name] || 'square';
  const [bw, bh] = BOXES[kind];
  if (w > bw + 0.6 || h > bh + 0.6) errs.push(`mark ${w.toFixed(1)} x ${h.toFixed(1)} is outside the ${kind} box ${bw} x ${bh}`);
  if (!(Math.abs(w - bw) <= 0.8 || Math.abs(h - bh) <= 0.8)) errs.push(`mark ${w.toFixed(1)} x ${h.toFixed(1)} does not fill the ${kind} box ${bw} x ${bh} on either side`);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (Math.abs(cx - 32) > 0.8 || Math.abs(cy - 32) > 0.8) errs.push(`mark is centred at ${cx.toFixed(1)}, ${cy.toFixed(1)}, not 32, 32`);
  if (x0 < 2 - 0.6 || y0 < 2 - 0.6 || x1 > 62 + 0.6 || y1 > 62 + 0.6) errs.push('mark leaves the live area (2 to 62)');
  return { errs, info: `${kind} ${w.toFixed(1)}x${h.toFixed(1)} at ${cx.toFixed(1)},${cy.toFixed(1)}, ${count} segments (ceiling ${CEILING[name]}), ink ${(coverage * 100).toFixed(1)}%` };
}

// Splits a path into commands and numbers, as check() reads it.
const parse = (d) => [...d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)].map((x) => ({ c: x[1], n: (x[2].match(/-?\d*\.?\d+/g) || []).map(Number) }));
const fmt = (v) => String(Math.round(v * 100) / 100);

// The box: the whole artboard, corners of radius forms.json "radius" times the side, each a quarter circle drawn as one
// cubic with the standard constant 4/3 tan(pi/8).
function boxPath() {
  const r = SPEC.radius * 64, k = r * (4 / 3) * Math.tan(Math.PI / 8), f = fmt, e = 64 - r;
  return `M${f(r)} 0H${f(e)}C${f(e + k)} 0 64 ${f(r - k)} 64 ${f(r)}V${f(e)}C64 ${f(e + k)} ${f(e + k)} 64 ${f(e)} 64H${f(r)}`
    + `C${f(r - k)} 64 0 ${f(e + k)} 0 ${f(e)}V${f(r)}C0 ${f(r - k)} ${f(r - k)} 0 ${f(r)} 0Z`;
}

// A coloured form: the same file as the one-colour mark, with the colours of forms.json; in a box form the mark is the
// one-colour path scaled about the centre (zoyya's tile is scaled to become the box).
function checkForm(file, name, form, plain) {
  const errs = [];
  const src = readFileSync(file, 'utf8');
  const head = src.match(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 64 64">\n  <title>([^<]+)<\/title>\n/);
  const title = plain.match(/<title>([^<]+)<\/title>/);
  const source = plain.match(/<path fill="[^"]+"( fill-rule="evenodd")? d="([^"]+)"\/>/);
  if (!title || !source) return [`${name}.svg has no <title> or no path of the right form, so this form cannot be checked`];
  const want = title[1];
  if (!head || head[1] !== want) errs.push(`root and <title>${want}</title> must match ${name}.svg`);
  if (/<!--|<defs|<g[\s>]|<use|<mask|<style|<text|<image|Gradient|<circle|<rect|<polygon|<line|<ellipse|\stransform=|\sid=|\sstyle=|\sclass=|stroke/.test(src)) errs.push('forbidden element, attribute or comment');
  const [, rule, d] = source;
  const paths = [...src.matchAll(/<path fill="([^"]+)"( fill-rule="evenodd")? d="([^"]+)"\/>/g)].map((m) => ({ fill: m[1], rule: m[2] || '', d: m[3] }));
  const theme = form.endsWith('dark') ? 1 : 0;
  const cols = SPEC.colours[name];
  if (!form.startsWith('-box')) {
    if (paths.length !== 1) return [`needs exactly one <path>, found ${paths.length}`];
    if (paths[0].fill !== colour(cols.mark[theme])) errs.push(`fill must be ${colour(cols.mark[theme])}, found ${paths[0].fill}`);
    if (paths[0].d !== d || paths[0].rule !== (rule || '')) errs.push(`path must be the path of ${name}.svg`);
    return errs;
  }
  const [box, ink] = cols.box[theme];
  const scale = ink === null ? 64 / BOXES[KIND[name]][0] : (SPEC.scale[name] ?? SPEC.scale.default);
  const marks = ink === null ? paths : paths.slice(1);
  if (paths.length !== (ink === null ? 1 : 2)) return [`needs ${ink === null ? 'one <path> (the mark is the box)' : 'two <path>s (box, then mark)'}, found ${paths.length}`];
  if (ink !== null) {
    if (paths[0].fill !== colour(box) || paths[0].rule) errs.push(`box must be fill ${colour(box)} with no fill-rule`);
    if (paths[0].d !== boxPath()) errs.push(`box must be the rounded square ${boxPath().slice(0, 30)}...`);
  }
  const m = marks[0];
  if (m.fill !== colour(ink ?? box)) errs.push(`mark fill must be ${colour(ink ?? box)}, found ${m.fill}`);
  if (m.rule !== (rule || '')) errs.push(`mark fill-rule must match ${name}.svg`);
  const a = parse(d), b = parse(m.d);
  const off = a.length !== b.length || a.some((x, i) => x.c !== b[i].c || x.n.length !== b[i].n.length
    || x.n.some((v, j) => Math.abs(32 + scale * (v - 32) - b[i].n[j]) > 0.0051));
  if (off) errs.push(`mark must be ${name}.svg scaled ${+scale.toFixed(4)} about 32, 32`);
  return errs;
}

// ---------- favicons ----------
const FAVICONS = ['apple-touch-icon.png', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon.svg'];
const SAFE = 0.4;

// Reads an 8-bit RGBA PNG: { size, data: 4 bytes (r, g, b, a) per pixel, row by row }. These loops and those of
// checkIcon run for every byte and pixel of the favicons: allocate nothing inside them.
function readPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let pos = 8, w = 0, h = 0, idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('latin1', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error('must be 8-bit RGBA, not interlaced');
    } else if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  if (w !== h) throw new Error(`must be square, is ${w} by ${h}`);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * 4, out = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= 4 ? out[y * stride + i - 4] : 0, b = y ? out[(y - 1) * stride + i] : 0, c = i >= 4 && y ? out[(y - 1) * stride + i - 4] : 0;
      let add = f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : 0;
      if (f === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - c - c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[y * stride + i] = f > 4 ? 0 : (line[i] + add) & 255; // 0 for a filter byte PNG does not have
    }
  }
  return { size: w, data: out };
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = ([r, g, b]) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

// One raster icon: its side, its corners (clear or the box), the box at the middle of its top edge, the mark present
// (pixels nearer its colour than the box's),
// and for the maskable icon nothing but the box outside the safe circle.
function checkIcon(img, want, box, ink, kind) {
  const errs = [], { size, data } = img, n = size;
  if (size !== want) return [`is ${size} px, must be ${want}`];
  const px = (x, y) => data.subarray((y * n + x) * 4, (y * n + x) * 4 + 4);
  const corner = px(0, 0), top = px(n >> 1, 1);
  if (kind === 'clear' && corner[3] !== 0) errs.push('corner must be clear (the box has round corners)');
  if (kind !== 'clear' && (corner[3] !== 255 || hex(corner) !== box)) errs.push(`corner must be the box ${box}, opaque, found ${hex(corner)} alpha ${corner[3]}`);
  if (top[3] !== 255 || hex(top) !== box) errs.push(`top edge must be the box ${box}, found ${hex(top)}`);
  let inks = 0, clear = 0, outside = 0;
  const [ir, ig, ib] = rgb(ink), [br, bg, bb] = rgb(box);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4, r = data[o], g = data[o + 1], b = data[o + 2], a = data[o + 3];
    if (a > 128 && (r - ir) ** 2 + (g - ig) ** 2 + (b - ib) ** 2 < (r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2) inks++;
    if (a < 255) clear++;
    if (kind === 'maskable' && Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) > SAFE * n && (a !== 255 || r !== br || g !== bg || b !== bb)) outside++;
  }
  if (inks < n * n * 0.03) errs.push(`pixels nearer the mark colour ${ink} than the box cover ${(100 * inks / n / n).toFixed(1)}% (under 3%)`);
  if (kind !== 'clear' && clear) errs.push(`${clear} pixels are not opaque`);
  if (outside) errs.push(`${outside} pixels outside the safe circle (radius ${SAFE * n} px) are not the box`);
  return errs;
}

function checkFavicons(dir) {
  const out = [];
  for (const name of Object.keys(SPEC.colours)) {
    const folder = join(dir, 'favicons', name);
    const theme = ['light', 'dark'].indexOf(SPEC.favicon.theme);
    const [b, i] = SPEC.colours[name].box[theme];
    const box = colour(b), ink = colour(i ?? SPEC.favicon.hole[name]);
    const have = existsSync(folder) ? readdirSync(folder).sort() : [];
    if (have.join() !== FAVICONS.join()) out.push([`favicons/${name}/`, [`must hold exactly ${FAVICONS.join(', ')}; holds ${have.join(', ') || 'nothing'}`]]);
    const read = (f) => readFileSync(join(folder, f));
    const run = (f, fn) => { if (!have.includes(f)) return; try { out.push([`favicons/${name}/${f}`, fn(read(f))]); } catch (e) { out.push([`favicons/${name}/${f}`, [e.message]]); } };
    run('icon-192.png', (x) => checkIcon(readPng(x), 192, box, ink, 'clear'));
    run('icon-512.png', (x) => checkIcon(readPng(x), 512, box, ink, 'clear'));
    run('apple-touch-icon.png', (x) => checkIcon(readPng(x), 180, box, ink, 'full'));
    run('icon-maskable-512.png', (x) => checkIcon(readPng(x), 512, box, ink, 'maskable'));
    run('favicon.ico', (x) => {
      if (x.readUInt16LE(0) !== 0 || x.readUInt16LE(2) !== 1) return ['not an ICO file'];
      const count = x.readUInt16LE(4), errs = [], sizes = [];
      for (let k = 0; k < count; k++) {
        const e = 6 + 16 * k, side = x[e] || 256, len = x.readUInt32LE(e + 8), off = x.readUInt32LE(e + 12);
        sizes.push(side);
        errs.push(...checkIcon(readPng(x.subarray(off, off + len)), side, box, ink, 'clear').map((m) => `${side} px: ${m}`));
      }
      if (sizes.join() !== '16,32,48') errs.push(`must hold 16, 32 and 48 px, holds ${sizes.join(', ')}`);
      return errs;
    });
    run('icon.svg', (x) => {
      // A tab draws icon.svg at 16 or 32 px: from the 16 box form, else the small box form, else the box form.
      const src = [`${name}-box-16-light.svg`, `${name}-box-small-light.svg`, `${name}-box-light.svg`].find((f) => existsSync(join(dir, f)));
      const svg = x.toString('utf8'), light = readFileSync(join(dir, src), 'utf8');
      const strip = (t) => t.replace(/ *<style>.*?<\/style>\n/, '').replace(/ class="[a-z]+"/g, '');
      const dark = SPEC.colours[name].box[1].filter((c) => c !== null).map(colour);
      const style = `<style>@media (prefers-color-scheme:dark){${dark.map((c, k) => `.${['box', 'mark'][k]}{fill:${c}}`).join('')}}</style>`;
      const errs = [];
      if (strip(svg) !== light) errs.push(`must be ${src} with a class on each path`);
      if (!svg.includes(style)) errs.push(`must switch to the dark box colours: ${style}`);
      return errs;
    });
  }
  return out;
}

// ---------- small forms and 16-forms ----------
// A product may add small forms (below 32 px) and 16-forms (16 px), drawn on their own, so they are not the scaled
// one-colour path. They are held to the spec rules that do not depend on the drawing: the file format, the colours of
// forms.json, the node ceiling of the mark, the fit (a form without box fills its box like the mark; a box form's box is
// the whole artboard), and the minimum feature (4) and gap (3), measured on a raster of the file.
const SMALL_FORMS = ['small', '16'].flatMap((t) => [`-${t}-light`, `-${t}-dark`, `-box-${t}-light`, `-box-${t}-dark`]);
const PX = 4; // raster samples per unit
const MIN_FEATURE = 4, MIN_GAP = 3;
const TOLERANCE = 0.25; // units: the curve sampling and the raster grid
// units²: a disc leaves a wedge in a corner (0.7 in a right angle of ink, 7.4 at a 30 degree tip); a part or gap under the
// minimum leaves its whole length (a feature of 3 longer than 2.7 units, a gap of 2 longer than 4)
const MAX_THIN = 8;

// The filled area of the paths on a 64 * PX square grid, by scanlines: 1 inside, 0 outside.
function raster(cmdsList, evenodd) {
  const n = 64 * PX, out = new Uint8Array(n * n);
  const edges = cmdsList.flatMap((cmds) => polys(cmds).flatMap((p) => p.map((a, k) => [a, p[(k + 1) % p.length]])));
  for (let row = 0; row < n; row++) {
    const y = (row + 0.5) / PX, hits = [];
    for (const [a, b] of edges) {
      if ((a[1] <= y) === (b[1] <= y)) continue;
      hits.push([a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]), a[1] < b[1] ? 1 : -1]);
    }
    hits.sort((p, q) => p[0] - q[0]);
    let wn = 0;
    for (let k = 0; k < hits.length - 1; k++) {
      wn += hits[k][1];
      if (evenodd ? Math.abs(wn) % 2 !== 1 : wn === 0) continue;
      for (let col = Math.max(0, Math.ceil(hits[k][0] * PX - 0.5)); col < n && (col + 0.5) / PX < hits[k + 1][0]; col++) out[row * n + col] = 1;
    }
  }
  return out;
}

// The largest part of `mask` (in units²) that no disc of the given diameter, lying wholly in the mask, can reach. A part
// under the minimum leaves a long strip; a sharp corner only a small wedge. Outside the grid counts as `outside`.
function thinPart(mask, diameter, outside) {
  const n = 64 * PX, r = (diameter / 2 - TOLERANCE) * PX, disc = [];
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) if (dx * dx + dy * dy <= r * r) disc.push([dx, dy]);
  const at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? outside : mask[y * n + x]);
  const reached = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!mask[y * n + x] || !disc.every(([dx, dy]) => at(x + dx, y + dy))) continue;
    for (const [dx, dy] of disc) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < n && v < n) reached[v * n + u] = 1; }
  }
  let largest = 0;
  const seen = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) {
    if (!mask[i] || reached[i] || seen[i]) continue;
    let size = 0; const todo = [i]; seen[i] = 1;
    while (todo.length) {
      const j = todo.pop(), x = j % n, y = (j - x) / n; size++;
      for (const k of [x > 0 ? j - 1 : -1, x < n - 1 ? j + 1 : -1, y > 0 ? j - n : -1, y < n - 1 ? j + n : -1]) if (k >= 0 && mask[k] && !reached[k] && !seen[k]) { seen[k] = 1; todo.push(k); }
    }
    largest = Math.max(largest, size);
  }
  return largest / PX / PX;
}

// The minimum feature (ink) and the minimum gap (what is not ink) of one drawing.
function featureAndGap(cmdsList, evenodd) {
  const ink = raster(cmdsList, evenodd), gap = ink.map((v) => 1 - v), errs = [];
  const thin = thinPart(ink, MIN_FEATURE, 0), narrow = thinPart(gap, MIN_GAP, 1);
  if (thin > MAX_THIN) errs.push(`a part of ${thin.toFixed(1)} units² is thinner than the minimum feature of ${MIN_FEATURE}`);
  if (narrow > MAX_THIN) errs.push(`a gap of ${narrow.toFixed(1)} units² is narrower than the minimum gap of ${MIN_GAP}`);
  return errs;
}

// The format rules of one path: absolute commands, their numbers, two decimals, no segment under 0.5, the ceiling.
function pathRules(d, ceiling) {
  const errs = [];
  if (/[^MLHVQCZ0-9.\-\s,]/.test(d)) errs.push('path uses a command other than absolute M L H V Q C Z');
  const cmds = parse(d), need = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, Z: 0 };
  for (const { c, n } of cmds) if (n.length !== need[c]) { errs.push(`command ${c} has ${n.length} numbers, needs ${need[c]}`); break; }
  const dec = d.match(/\d+\.\d{3,}/g) || [];
  if (dec.length) errs.push(`${dec.length} number(s) with more than two decimals, e.g. ${dec[0]}`);
  let prev = [0, 0], short = null, count = 0;
  for (const { c, n } of cmds) {
    if (c === 'Z') continue;
    const end = c === 'H' ? [n[0], prev[1]] : c === 'V' ? [prev[0], n[0]] : n.slice(-2);
    if (c !== 'M') { count++; const l = Math.hypot(end[0] - prev[0], end[1] - prev[1]); if (l < 0.5 && !short) short = `a ${c} segment is ${l.toFixed(2)} long (minimum 0.5)`; }
    prev = end;
  }
  if (short) errs.push(short);
  if (ceiling && count > ceiling) errs.push(`${count} segments is over the ceiling of ${ceiling}`);
  return { errs, cmds, count };
}

function bounds(cmds) {
  const pts = sample(cmds), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
}

function checkSmall(file, name, form, plain) {
  const errs = [], src = readFileSync(file, 'utf8');
  const title = plain.match(/<title>([^<]+)<\/title>/);
  const head = src.match(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 64 64">\n  <title>([^<]+)<\/title>\n/);
  if (!title || !head || head[1] !== title[1]) errs.push(`root and <title> must match ${name}.svg`);
  if (/<!--|<defs|<g[\s>]|<use|<mask|<style|<text|<image|Gradient|<circle|<rect|<polygon|<line|<ellipse|\stransform=|\sid=|\sstyle=|\sclass=|stroke/.test(src)) errs.push('forbidden element, attribute or comment');
  const paths = [...src.matchAll(/<path fill="([^"]+)"( fill-rule="evenodd")? d="([^"]+)"\/>/g)].map((m) => ({ fill: m[1], rule: !!m[2], d: m[3] }));
  if (paths.length !== (src.match(/<path\b/g) || []).length) return [...errs, 'path attributes must be: fill, optional fill-rule="evenodd", d (in that order)'];
  const theme = form.endsWith('dark') ? 1 : 0, cols = SPEC.colours[name];
  const boxed = form.startsWith('-box');
  const [box, ink] = boxed ? cols.box[theme] : [null, cols.mark[theme]];
  const want = boxed && ink !== null ? [colour(box), colour(ink)] : [colour(ink ?? box)];
  if (paths.length !== want.length) return [...errs, `needs ${want.length} <path>${want.length > 1 ? 's (box, then mark)' : ''}, found ${paths.length}`];
  paths.forEach((p, k) => { if (p.fill !== want[k]) errs.push(`fill must be ${want[k]}, found ${p.fill}`); });
  const mark = paths.at(-1), rules = pathRules(mark.d, CEILING[name]);
  errs.push(...rules.errs);
  if (boxed && ink !== null && paths[0].d !== boxPath()) errs.push(`box must be the rounded square ${boxPath().slice(0, 30)}...`);
  const [x0, x1, y0, y1] = bounds(boxed ? parse(paths[0].d) : rules.cmds);
  const [bw, bh] = boxed ? [64, 64] : BOXES[KIND[name] || 'square'];
  const w = x1 - x0, h = y1 - y0;
  if (w > bw + 0.6 || h > bh + 0.6 || !(Math.abs(w - bw) <= 0.8 || Math.abs(h - bh) <= 0.8)) errs.push(`${boxed ? 'box' : 'mark'} ${w.toFixed(1)} x ${h.toFixed(1)} must fill ${bw} x ${bh}`);
  if (Math.abs((x0 + x1) / 2 - 32) > 0.8 || Math.abs((y0 + y1) / 2 - 32) > 0.8) errs.push(`${boxed ? 'box' : 'mark'} is not centred on 32, 32`);
  errs.push(...featureAndGap([rules.cmds], mark.rule));
  return { errs, info: `${rules.count} segments (ceiling ${CEILING[name]})` };
}

for (const dir of dirs) {
  // A FAIL line names a file, not its folder.
  if (dirs.length > 1) console.log(`== ${dir}`);
  const files = readdirSync(dir).filter((f) => f.endsWith('.svg')).sort();
  const known = new Map(NAMES.flatMap((n) => FORMS.map((f) => [`${n}${f}.svg`, [n, f]])));
  for (const f of files) {
    if (!known.has(f)) {
      // The optional small forms (below 32 px) and 16-forms (16 px); scripts/build-art.mjs checks their light and dark shapes agree.
      const small = dir === here && NAMES.flatMap((n) => SMALL_FORMS.map((x) => [n, x])).find(([n, x]) => f === `${n}${x}.svg`);
      if (small) {
        const [name, form] = small;
        const r = files.includes(`${name}.svg`) ? checkSmall(join(dir, f), name, form, readFileSync(join(dir, `${name}.svg`), 'utf8')) : [`${name}.svg is missing, the form has nothing to match`];
        const errs = Array.isArray(r) ? r : r.errs;
        if (errs.length) { fails++; console.log(`FAIL ${f}`); errs.forEach((e) => console.log(`     ${e}`)); }
        else console.log(`PASS ${f}  ${r.info}`);
        continue;
      }
      if (dir === here) { fails++; console.log(`FAIL ${f}\n     not a logo file: <product>.svg, -light, -dark, -box-light or -box-dark of the ten`); }
      continue;
    }
    const [name, form] = known.get(f);
    let errs, info = '';
    if (form === '') {
      const r = check(join(dir, f));
      errs = Array.isArray(r) ? r : r.errs; info = r.info || '';
    } else if (!files.includes(`${name}.svg`)) errs = [`${name}.svg is missing, the form has nothing to match`];
    else errs = checkForm(join(dir, f), name, form, readFileSync(join(dir, `${name}.svg`), 'utf8'));
    if (errs.length) { fails++; console.log(`FAIL ${f}`); errs.forEach((e) => console.log(`     ${e}`)); }
    else console.log(`PASS ${f}  ${info}`.trimEnd());
  }
  for (const f of known.keys()) if (!files.includes(f)) { fails++; console.log(`FAIL ${f} is missing in ${dir}`); }
  if (dir === here || existsSync(join(dir, 'favicons'))) {
    for (const [f, errs] of checkFavicons(dir)) {
      if (errs.length) { fails++; console.log(`FAIL ${f}`); errs.forEach((e) => console.log(`     ${e}`)); }
      else console.log(`PASS ${f}`);
    }
  }
}
console.log(fails ? `CHECK: FAIL (${fails})` : 'CHECK: PASS');
// Not process.exit(): it can hang for good in Node's shutdown (main thread joins a V8 compiler thread that waits for a
// garbage collection of the main thread; nodejs/node#54918). Seen in 17 of 400 runs on a folder with broken favicons.
process.exitCode = fails ? 1 : 0;
