// The pictures of the token, careers, 404 and newsletter pages, in the kit and palette of scenes.mjs, as approved on
// 2026-12-23. Each shows one fact. Labels come from the site's dictionaries, never typed here.
import { scene } from './iso.mjs';

// The small laptop of the careers desk: lid and keys only, smaller than the laptop of scenes.mjs.
function laptop(a, x, y, z, w) {
  a.box(x, y, z, w, w, 0.35, 'cream');
  for (let i = 0; i < 3; i++) a.slot('top', x + 0.55, y + 0.9 + i * 0.75, z + 0.35, w - 1.1, 0.42, 'var(--iso-key)');
  a.box(x, y - 0.05, z + 0.35, w, 0.3, 3.2, 'code');
}

// Token: revenue (USDT) funds the dev wallet, which buys EFO in the EFO/USDT pool and sends it to the burn address.
export function tokenArt(L) {
  const a = scene({ ox: 340, oy: 96, s: 19 });
  a.box(0, 0, 0, 18, 16, 1, 'sand');
  // flows on the slab. A box hides the ground behind it, so every flow leaves and meets a box on a face in sight (the
  // front face, y + d, or the right face, x + w) and keeps out of the ground the boxes hide.
  a.path([[3.5, 5.5], [3.5, 7.5], [15.8, 7.5], [15.8, 11], [15, 11]], 1);
  a.path([[15, 13.2], [17.2, 13.2], [17.2, 4], [16.5, 4]], 1);
  a.path([[12.75, 14.5], [12.75, 15.3], [3.75, 15.3], [3.75, 14.5]], 1);
  // back left: the revenue wallet, in USDT
  a.box(1.5, 1.5, 1, 4, 4, 2.2, 'stone');
  a.glyph('banknote', 'left', 2.0, 5.5, 2.9, 1.8);
  a.glyph('wallet', 'right', 5.5, 4.9, 2.9, 1.6);
  // back right: the EFO/USDT pool, two reserves on one block
  a.box(11, 1.5, 1, 5.5, 5, 2.6, 'copper');
  a.glyph('refresh-cw', 'left', 11.7, 6.5, 3.2, 2.0, 'var(--iso-ink-warm)');
  a.box(11.6, 2.1, 3.6, 2.0, 1.9, 1.1, 'cream');
  a.glyph('coins', 'top', 11.8, 2.3, 4.7, 1.5, 'var(--iso-ink-warm)');
  a.box(14.0, 2.1, 3.6, 2.0, 1.9, 0.8, 'stone');
  a.glyph('banknote', 'top', 14.2, 2.3, 4.4, 1.5);
  // front right: the dev wallet that buys back
  a.box(10.5, 10, 1, 4.5, 4.5, 2.4, 'cocoa');
  a.glyph('wallet', 'left', 11.2, 14.5, 3.1, 1.9, 'var(--iso-cocoa-ink)');
  a.glyph('refresh-cw', 'right', 15, 13.8, 3.1, 1.7, 'var(--iso-cocoa-ink)');
  // front left: the burn address
  a.box(1.5, 10, 1, 4.5, 4.5, 1.8, 'code');
  a.glyph('flame', 'left', 2.3, 14.5, 2.5, 1.5, 'var(--iso-screen-hi)', 2.2);
  a.glyph('lock', 'right', 6, 13.6, 2.5, 1.4, 'var(--iso-screen-hi)', 2.2);
  // bought-back EFO on its way to the burn address
  a.box(7.6, 14.7, 1.6, 1.2, 1.2, 0.3, 'cream', 'float');
  a.glyph('coins', 'top', 7.65, 14.75, 1.9, 1.1, 'var(--iso-ink-warm)');
  // Leaders stand vertical, from a face in sight, clear of the glyphs and the flows.
  a.label(L.revenue, [3.5, 3.5, 3.2], 0, -72, { align: 'middle', axis: 'z' });
  a.label(L.pool, [16.3, 1.7, 3.6], 0, -100, { align: 'middle', axis: 'z' });
  a.label(L.dev, [14.6, 14.5, 2.2], 0, 85, { align: 'middle', axis: 'z' });
  a.label(L.burn, [1.8, 14.5, 1.4], 0, 80, { align: 'middle', axis: 'z' });
  return a.svg('', L.alt, 'art-token');
}

// Careers: the three open roles, each at its own remote desk, shipping into one release of the products.
export function careersArt(L) {
  const a = scene({ ox: 330, oy: 90, s: 18 });
  a.box(0, 0, 0, 20, 14, 1, 'sand');
  // the release every role ships into
  a.box(7.5, 1.2, 1, 5, 4.2, 2.8, 'copper');
  a.glyph('package', 'left', 8.3, 5.4, 3.5, 2.0, 'var(--iso-ink-warm)');
  a.box(8.6, 2.1, 3.8, 2.8, 2.4, 0.4, 'cream');
  a.glyph('badge-check', 'top', 9.1, 2.4, 4.2, 1.8, 'var(--iso-ink-warm)');
  // Each desk ships from its right face, along the gaps between the desks, into the front of the release; the flows
  // keep out of the ground the boxes hide.
  a.path([[6, 10.8], [6.6, 10.8], [6.6, 6.6], [10, 6.6], [10, 5.4]], 1);
  a.path([[12.4, 10.8], [13.2, 10.8], [13.2, 6.6], [10, 6.6]], 1);
  a.path([[18.8, 10.8], [19.4, 10.8], [19.4, 6.6], [13.2, 6.6]], 1);
  // three desks: engineering, AI research, design
  [[1.2, 'code'], [7.6, 'bot'], [14.0, 'pencil']].forEach(([x, ic], i) => {
    a.box(x, 8.6, 1, 4.8, 4.4, 0.6, 'stone');
    if (i === 0) {
      laptop(a, x + 0.7, 9.4, 1.6, 3.4);
    } else if (i === 1) {
      a.box(x + 2.2, 9.6, 1.6, 2.4, 2.4, 2.4, 'cocoa');
      a.glyph('bot', 'left', x + 2.5, 12.0, 3.6, 1.8, 'var(--iso-cocoa-ink)');
      a.glyph('brain', 'right', x + 4.6, 11.7, 3.6, 1.7, 'var(--iso-cocoa-ink)');
    } else {
      a.box(x + 0.8, 9.5, 1.6, 3.2, 2.6, 0.25, 'cream');
      a.glyph('layout-dashboard', 'top', x + 1.2, 9.7, 1.85, 2.0, 'var(--iso-ink-warm)');
      a.box(x + 3.0, 12.4, 1.6, 0.4, 0.4, 1.9, 'copper', 'float');
    }
  });
  // Each role hangs from the front face of its desk on a vertical leader.
  a.label(L.roles[0], [2.0, 13, 1.3], 0, 84, { align: 'middle', axis: 'z' });
  a.label(L.roles[1], [10, 13, 1.3], 0, 76, { align: 'middle', axis: 'z' });
  a.label(L.roles[2], [17, 13, 1.3], 0, 50, { align: 'middle', axis: 'z' });
  return a.svg('', L.alt, 'art-careers');
}

// 404: a row of pages on one slab, and a path that ends at the empty place where the asked page would stand.
export function lostArt() {
  const a = scene({ ox: 260, oy: 60, s: 20 });
  a.box(0, 0, 0, 14, 9, 1, 'sand');
  [[1.2, 'cream'], [4.6, 'stone']].forEach(([x, tone]) => {
    a.box(x, 1.4, 1, 2.6, 0.4, 3.6, tone);
    a.glyph('file-text', 'left', x + 0.3, 1.8, 4.2, 2.0);
  });
  // the place of the page that is not there: a dashed outline standing where it would stand
  const pt = (x, y, z) => a.P(x, y, z).map((n) => Math.round(n * 10) / 10).join(',');
  a.add(`<polygon points="${[pt(8.0, 1.8, 1), pt(10.6, 1.8, 1), pt(10.6, 1.8, 4.6), pt(8.0, 1.8, 4.6)].join(' ')}" fill="var(--accent-subtle)" fill-opacity=".5" stroke="var(--iso-flow)" stroke-width="2" stroke-dasharray="5 5" stroke-linejoin="round"/>`);
  a.add(`<polygon points="${[pt(8.0, 1.4, 1), pt(10.6, 1.4, 1), pt(10.6, 1.8, 1), pt(8.0, 1.8, 1)].join(' ')}" fill="var(--iso-sand-r)"/>`);
  a.box(11.4, 1.4, 1, 2.0, 0.4, 3.0, 'stone');
  a.glyph('file', 'left', 11.6, 1.8, 3.4, 1.5);
  a.path([[3.6, 7.4], [9.3, 7.4], [9.3, 1.8]], 1);
  a.box(1.4, 6.4, 1, 2.2, 2.2, 1.1, 'copper');
  a.glyph('link', 'top', 1.75, 6.75, 2.1, 1.5, 'var(--iso-ink-warm)');
  a.box(8.2, 4.6, 3.4, 2.2, 1.6, 0.3, 'cream', 'float');
  a.glyph('search', 'top', 8.6, 4.7, 3.7, 1.4, 'var(--iso-ink-warm)');
  return a.svg('', '', 'art-lost');
}

// Newsletter confirmed: a confirmed mail lands in the tray of the list, with a way to leave on every mail.
export function confirmedArt() {
  const a = scene({ ox: 260, oy: 70, s: 21 });
  a.box(0, 0, 0, 12, 10, 1, 'sand');
  a.box(1.4, 1.4, 1, 6.4, 6.4, 1.4, 'copper');
  a.slot('top', 1.9, 1.9, 2.4, 5.4, 5.4, 'var(--iso-tray)');
  [0, 1].forEach((i) => {
    a.box(2.6 + i * 0.4, 3.0 + i * 1.6, 2.4, 3.6, 0.25, 1.6 - i * 0.3, 'cream');
    a.glyph('mail', 'left', 3.5 + i * 0.4, 3.25 + i * 1.6, 3.7 - i * 0.3, 1.2, 'var(--iso-ink-warm)');
  });
  a.path([[11, 8.5], [11.5, 8.5], [11.5, 4.6], [7.8, 4.6]], 1);
  a.box(8.4, 7.4, 1, 2.6, 2.2, 1.6, 'cocoa');
  a.glyph('badge-check', 'left', 8.9, 9.6, 2.4, 1.3, 'var(--iso-cocoa-ink)');
  a.box(4.0, 1.6, 4.8, 2.8, 1.8, 0.25, 'cream', 'float');
  a.glyph('mail', 'top', 4.5, 1.75, 5.05, 1.4, 'var(--iso-ink-warm)');
  return a.svg('', '', 'art-confirmed');
}
