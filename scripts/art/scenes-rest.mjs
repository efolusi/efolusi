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
// The three wallets stand in a row; the burn address stands past the pool, in front, so every label rises clear.
export function tokenArt(L) {
  const a = scene({ ox: 340, oy: 96, s: 17 });
  a.ground(0, 0, 0, 36, 13, 1, 'sand');
  // the revenue wallet, in USDT
  const revenue = a.box(1.2, 1.2, 1, 4, 4, 2.2, 'stone');
  a.glyph('banknote', 'left', 1.7, 5.2, 2.9, 1.8);
  a.glyph('wallet', 'right', 5.2, 4.6, 2.9, 1.6);
  // the dev wallet that buys back
  const dev = a.box(10.4, 1.2, 1, 4, 4, 2.4, 'cocoa');
  a.glyph('wallet', 'left', 11.0, 5.2, 3.1, 1.9, 'var(--iso-cocoa-ink)');
  a.glyph('refresh-cw', 'right', 14.4, 4.6, 3.1, 1.7, 'var(--iso-cocoa-ink)');
  // the EFO/USDT pool, two reserves on one block
  const pool = a.box(19.6, 1.2, 1, 4.6, 4, 2.6, 'copper');
  a.glyph('refresh-cw', 'left', 20.3, 5.2, 3.2, 2.0, 'var(--iso-ink-warm)');
  a.box(19.9, 3.1, 3.6, 2.0, 1.8, 1.1, 'cream');
  a.glyph('coins', 'top', 20.15, 3.25, 4.7, 1.5, 'var(--iso-ink-warm)');
  a.box(22.2, 3.1, 3.6, 1.8, 1.8, 0.8, 'stone');
  a.glyph('banknote', 'top', 22.35, 3.25, 4.4, 1.5);
  // the burn address, with bought-back EFO arriving on it
  const burn = a.box(30.4, 7.2, 1, 4.4, 4.4, 1.8, 'code');
  a.glyph('flame', 'left', 31.2, 11.6, 2.5, 1.5, 'var(--iso-screen-hi)', 2.2);
  a.glyph('lock', 'right', 34.8, 10.7, 2.5, 1.4, 'var(--iso-screen-hi)', 2.2);
  a.box(31.9, 9.4, 3.0, 1.4, 1.4, 0.3, 'cream', 'float');
  a.glyph('coins', 'top', 32.0, 9.5, 3.3, 1.2, 'var(--iso-ink-warm)');
  a.link(revenue, dev);
  a.link(dev, pool);
  a.link(dev, burn, true);
  a.label(L.revenue, revenue, 40, { align: 'start' });
  a.label(L.dev, dev, 40, { align: 'start' });
  a.label(L.pool, pool, 40, { align: 'start', at: [22.2, 1.6] });
  a.label(L.burn, burn, 40, { align: 'start', at: [32.6, 7.8] });
  return a.svg('', L.alt, 'art-token');
}

// Careers: three desks (code, AI, design) in a row, each shipping into the one release bench in front of them.
export function careersArt(L) {
  const a = scene({ ox: 330, oy: 90, s: 17 });
  a.ground(0, 0, 0, 25.2, 13.2, 1, 'sand');
  const desks = [0, 1, 2].map((i) => {
    const x = 1.2 + i * 9;
    const desk = a.box(x, 1.2, 1, 4.8, 3.6, 0.6, 'stone');
    if (i === 0) laptop(a, x + 0.3, 2.2, 1.6, 2.6);
    else if (i === 1) {
      a.box(x + 0.4, 2.0, 1.6, 2.4, 2.4, 2.4, 'cocoa');
      a.glyph('bot', 'left', x + 0.7, 4.4, 3.6, 1.8, 'var(--iso-cocoa-ink)');
      a.glyph('brain', 'right', x + 2.8, 4.1, 3.6, 1.7, 'var(--iso-cocoa-ink)');
    } else {
      a.box(x + 0.4, 2.2, 1.6, 3.0, 2.4, 0.25, 'cream');
      a.glyph('layout-dashboard', 'top', x + 0.9, 2.4, 1.85, 2.0, 'var(--iso-ink-warm)');
      a.box(x + 3.8, 3.4, 1.85, 0.4, 0.4, 1.9, 'copper', 'float');
    }
    return desk;
  });
  // the release every desk ships into: a long copper bench, marked with the package and the checked seal
  const release = a.box(1.2, 9.0, 1, 22.8, 3.0, 1.4, 'copper');
  a.glyph('package', 'left', 7.2, 12.0, 2.2, 1.2, 'var(--iso-ink-warm)');
  a.glyph('badge-check', 'left', 16.2, 12.0, 2.2, 1.2, 'var(--iso-ink-warm)');
  desks.forEach((desk) => a.link(desk, release, true));
  // each desk's label rises from the back right corner of its desk
  desks.forEach((desk, i) => a.label(L.desks[i], desk, 80, { align: 'start', at: [desk.x + 4.3, 1.7] }));
  return a.svg('', L.alt, 'art-careers');
}

// 404: a row of pages on one slab, and a path from the link to the empty place where the asked page would stand: a
// dashed page filled with the ground, so the path goes in under it as under any page.
export function lostArt() {
  const a = scene({ ox: 260, oy: 60, s: 20 });
  a.ground(0, 0, 0, 14, 10, 1, 'sand');
  [[1.2, 'cream'], [4.6, 'stone']].forEach(([x, tone]) => {
    a.box(x, 1.4, 1, 2.6, 0.4, 3.6, tone);
    a.glyph('file-text', 'left', x + 0.3, 1.8, 4.2, 2.0);
  });
  const missing = a.box(8.0, 1.4, 1, 2.6, 0.4, 3.6, 'sand', 'is-missing');
  a.box(11.4, 1.4, 1, 2.0, 0.4, 3.0, 'stone');
  a.glyph('file', 'left', 11.6, 1.8, 3.4, 1.5);
  const link = a.box(1.4, 6.6, 1, 2.2, 2.2, 1.1, 'copper');
  a.glyph('link', 'top', 1.75, 6.95, 2.1, 1.5, 'var(--iso-ink-warm)');
  // the search, over the link that was followed
  a.box(1.4, 6.9, 3.2, 2.2, 1.6, 0.3, 'cream', 'float');
  a.glyph('search', 'top', 1.8, 7.0, 3.5, 1.4, 'var(--iso-ink-warm)');
  a.link(link, missing);
  return a.svg('', '', 'art-lost');
}

// Newsletter confirmed: a confirmed mail lands in the tray of the list, with a way to leave on every mail.
export function confirmedArt() {
  const a = scene({ ox: 260, oy: 70, s: 21 });
  a.ground(0, 0, 0, 15, 9.2, 1, 'sand');
  const tray = a.box(1.4, 1.4, 1, 6.4, 6.4, 1.4, 'copper');
  a.slot('top', 1.9, 1.9, 2.4, 5.4, 5.4, 'var(--iso-tray)');
  [0, 1].forEach((i) => {
    a.box(2.6 + i * 0.4, 3.0 + i * 1.6, 2.4, 3.6, 0.25, 1.6 - i * 0.3, 'cream');
    a.glyph('mail', 'left', 3.5 + i * 0.4, 3.25 + i * 1.6, 3.7 - i * 0.3, 1.2, 'var(--iso-ink-warm)');
  });
  const badge = a.box(11.4, 3.5, 1, 2.6, 2.2, 1.6, 'cocoa');
  a.glyph('badge-check', 'left', 11.9, 5.7, 2.4, 1.3, 'var(--iso-cocoa-ink)');
  a.box(4.0, 1.6, 4.8, 2.8, 1.8, 0.25, 'cream', 'float');
  a.glyph('mail', 'top', 4.5, 1.75, 5.05, 1.4, 'var(--iso-ink-warm)');
  a.link(badge, tray);
  return a.svg('', '', 'art-confirmed');
}
