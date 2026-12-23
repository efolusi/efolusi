// The five isometric illustrations of the approved design. Each one shows one fact.
// Copied from the approved design (2026-12-22); `laptop` is exported for the trust picture (trust.mjs).
import { scene } from './iso.mjs';

// Screen content of a laptop: a prompt and a few output lines, drawn on the face the screen shows.
function screenLines(a, face, X, Y, Z) {
  const at = (du, dv) => (face === 'left' ? [X + du, Y, Z - dv] : [X, Y - du, Z - dv]);
  a.glyph('terminal', face, ...at(0.35, 0.35), 0.9, 'var(--iso-screen-hi)', 2.4);
  a.slot(face, ...at(1.45, 0.62), 2.4, 0.3, 'var(--iso-screen-hi)');
  a.slot(face, ...at(0.4, 1.35), 3.4, 0.28, 'var(--iso-screen-lo)');
  a.slot(face, ...at(0.4, 1.9), 2.7, 0.28, 'var(--iso-screen-lo)');
  a.slot(face, ...at(0.4, 2.45), 1.5, 0.28, 'var(--iso-screen-hi)');
}
// The laptop returns its base, the part a link joins.
export function laptop(a, x, y, z, w, facing = 'left') {
  const base = a.box(x, y, z, w, w, 0.35, 'cream');
  const keys = 'var(--iso-key)';
  for (let i = 0; i < 3; i++) a.slot('top', x + 0.55, y + 0.9 + i * 0.75, z + 0.35, w - 1.1, 0.42, keys);
  a.slot('top', x + w / 2 - 0.9, y + w - 1.5, z + 0.35, 1.8, 1.05, keys);
  if (facing === 'left') {
    a.box(x, y - 0.05, z + 0.35, w, 0.3, 3.6, 'code');
    screenLines(a, 'left', x + 0.2, y + 0.25, z + 0.35 + 3.6 - 0.15);
  } else {
    a.box(x - 0.05, y, z + 0.35, 0.3, w, 3.6, 'code');
    screenLines(a, 'right', x + 0.25, y + w - 0.2, z + 0.35 + 3.6 - 0.15);
  }
  return base;
}

// Home hero: one row on one slab, from the security and operations products through your machine with its AI agent
// and the Efolusi account with Efolusi Pay to the content products. Each link runs straight along the slab from the
// centre of one part to the centre of the next; nothing stands behind a labelled part, so every label rises clear.
export function heroArt(L) {
  const a = scene({ ox: 380, oy: 118, s: 15 });
  a.ground(0, 0, 0, 38, 11, 1.2, 'cocoa');
  a.glyph('key-round', 'left', 1.2, 11, 1.15, 1.0, 'var(--iso-cocoa-ink)');
  a.glyph('wallet', 'right', 38, 9.8, 1.15, 1.0, 'var(--iso-cocoa-ink)');
  // security and operations (komando, cops, zoyya)
  const sec = a.box(1.2, 1.2, 1.2, 5, 8.6, 0.8, 'sand');
  const racks = [['komando', 'server', 3.0], ['cops', 'shield-check', 2.4], ['zoyya', 'network', 1.9]].map(([mk, ic, h], i) => {
    const y = 1.7 + i * 2.8;
    const p = a.box(1.6, y, 2, 4.2, 2.4, h, 'stone');
    if (mk === 'komando') {
      for (let k = 0; k < 2; k++) a.slot('right', 5.8, y + 2.05, 2 + h - 1.95 - k * 0.6, 1.6, 0.32, 'var(--iso-slot)');
      a.glyph(ic, 'right', 5.8, y + 2.0, 2 + h - 0.25, 1.4);
    } else a.glyph(ic, 'right', 5.8, y + 2.05, 2 + h - 0.3, 1.5);
    a.mark(mk, 'top', 2.6, y + 0.1, 2 + h, 2.2);
    return p;
  });
  // the person's machine, and the AI agent in front of it
  const machine = laptop(a, 12.4, 3.2, 1.2, 4.6, 'right');
  a.box(15.4, 8.6, 1.2, 1.5, 1.5, 1.5, 'copper');
  a.glyph('bot', 'left', 15.6, 10.1, 2.55, 1.1, 'var(--iso-ink-warm)');
  // the account and Pay pillar
  const account = a.box(22.2, 3.9, 1.2, 3.2, 3.2, 3.4, 'copper');
  a.glyph('key-round', 'left', 22.5, 7.1, 4.0, 1.7, 'var(--iso-ink-warm)');
  a.glyph('wallet', 'right', 25.4, 6.8, 4.0, 1.7, 'var(--iso-ink-warm)');
  // content (trady, toolips, kongkow)
  const content = a.box(31.8, 1.2, 1.2, 5, 8.6, 0.8, 'sand');
  const tops = [['trady', 'mic', 2.4], ['toolips', 'files', 1.8], ['kongkow', 'send', 2.1]].map(([mk, ic, h], i) => {
    const y = 1.7 + i * 2.8;
    const p = a.box(32.2, y, 2, 4.2, 2.4, h, 'stone');
    a.glyph(ic, 'right', 36.4, y + 2.05, 2 + h - 0.3, 1.5);
    a.mark(mk, 'top', 33.2, y + 0.1, 2 + h, 2.2);
    return p;
  });
  a.link(sec, machine);
  a.link(machine, account);
  a.link(account, content);
  a.label(L.sec, racks[0], 40, { align: 'start', at: [2.1, 2.9] });
  a.label(L.machine, machine, 96, { align: 'start', at: [16.5, 3.7] });
  a.label(L.account, account, 40, { align: 'start' });
  a.label(L.content, tops[0], 40, { align: 'start', at: [32.7, 2.9] });
  return a.svg('', L.alt, 'art-hero');
}

// Home platform and pricing: free command lines on one account layer, the Efolusi Pay layer under it. In one row: the
// account key at the start of the account layer, the three products on it, and the payment card on the Efolusi Pay
// layer past the account layer's end, so every label rises from a part with nothing behind it.
export function platformArt(L) {
  const a = scene({ ox: 300, oy: 120, s: 19 });
  a.ground(0, 0, 0, 27, 6.4, 1.4, 'copper');
  a.glyph('wallet', 'left', 1.0, 6.4, 1.3, 1.1, 'var(--iso-ink-warm)');
  a.glyph('credit-card', 'right', 27, 5.4, 1.3, 1.1, 'var(--iso-ink-warm)');
  [[1.4, 5.0], [19.6, 5.0], [19.6, 1.0]].forEach(([x, y]) => a.box(x, y, 1.4, 0.4, 0.4, 0.5, 'stone'));
  a.box(0.8, 0.8, 1.9, 19.6, 4.8, 1.3, 'stone');
  a.glyph('user', 'left', 1.6, 5.6, 3.0, 1.05);
  const key = a.box(1.4, 0.8, 3.2, 2.6, 2.6, 0.6, 'cream');
  a.glyph('key-round', 'top', 1.9, 1.7, 3.8, 1.4, 'var(--iso-ink-warm)');
  const products = [['terminal', 'cream'], ['laptop', 'sand'], ['cloud', 'sand']].map(([ic, t], i) => {
    const x = 6.0 + i * 4.8;
    const p = a.box(x, 0.8, 3.2, 3.2, 3.2, 1.0, t, i ? 'is-soon' : '');
    a.glyph(ic, 'top', x + 0.7, 1.9, 4.2, 1.8, i ? 'var(--iso-ink)' : 'var(--iso-ink-warm)');
    return p;
  });
  const card = a.box(22.6, 0.8, 1.4, 3.2, 3.2, 0.5, 'cream');
  a.glyph('credit-card', 'top', 23.3, 1.9, 1.9, 1.8, 'var(--iso-ink-warm)');
  // each end dot on the strip of its top behind the glyph
  a.label(L.account, key, 40, { align: 'start', at: [2.7, 1.2] });
  products.forEach((p, i) => a.label([L.cli, L.apps, L.cloud][i], p, 40, { align: 'start', soon: i > 0, at: [p.cx, 1.25] }));
  a.label(L.pay, card, 40, { align: 'start', at: [24.2, 1.25] });
  return a.svg('', L.alt, 'art-platform');
}

// About: our team in Indonesia builds every product in the open. In one row: a laptop of the team, the repository on
// GitHub that a second laptop in front also sends its work to, and the shelf of products we run ourselves.
export function aboutArt(L) {
  const a = scene({ ox: 330, oy: 70, s: 17 });
  a.ground(0, 0, 0, 34, 14, 1, 'sand');
  const team = laptop(a, 1.4, 1.4, 1, 4.2, 'right');
  const repo = a.box(12, 1.3, 1, 4.4, 4.4, 1.4, 'cocoa');
  a.glyph('code', 'left', 12.6, 5.7, 2.3, 1.15, 'var(--iso-cocoa-ink)');
  a.box(12.6, 2.7, 2.4, 3.2, 2.4, 0.5, 'copper');
  a.glyph('github-brand', 'top', 13.3, 2.95, 2.9, 1.9, 'var(--iso-ink-warm)');
  // the shelf of the products we run, one tile with its mark for each
  const shelf = a.box(22.6, 1.5, 1, 10, 4, 0.4, 'stone');
  const tiles = ['komando', 'kongkow', 'cops'].map((mk, i) => {
    const x = 22.9 + i * 3.2;
    const p = a.box(x, 1.5, 1.4, 2.8, 3.4, 0.5, 'cream');
    a.mark(mk, 'top', x + 0.45, 2.9, 1.9, 1.9, 'var(--iso-ink-warm)');
    return p;
  });
  const team2 = laptop(a, 12.1, 9.4, 1, 4.2, 'right');
  a.link(team, repo);
  a.link(team2, repo);
  a.link(repo, shelf);
  a.label(L.team, team, 40, { align: 'start', at: [5.1, 1.9] });
  a.label(L.open, repo, 40, { align: 'start', at: [14.2, 1.7] });
  a.label(L.run, tiles[0], 40, { align: 'start', at: [24.3, 2.0] });
  return a.svg('', L.alt, 'art-about');
}

// Security: in one row, the security mailbox, the vault and the release package; the laptop in front of the vault
// keeps its secrets there, takes release files with checksums and sends reports to the mailbox.
export function securityArt(L) {
  const a = scene({ ox: 330, oy: 96, s: 17 });
  a.ground(0, 0, 0, 30, 15, 1, 'sand');
  const report = a.box(1.4, 1.4, 1, 4, 4, 2.4, 'stone');
  a.glyph('shield-check', 'right', 5.4, 4.9, 3.0, 1.9);
  a.glyph('mail', 'left', 2.0, 5.4, 3.0, 1.7);
  const vault = a.box(12.2, 1.3, 1, 4.2, 4.2, 3.2, 'cocoa');
  a.glyph('lock', 'right', 16.4, 4.8, 3.6, 1.9, 'var(--iso-cocoa-ink)');
  a.glyph('key-round', 'left', 12.8, 5.5, 3.4, 1.5, 'var(--iso-cocoa-ink)');
  const release = a.box(23.6, 1.4, 1, 4, 4, 3, 'copper');
  a.glyph('package', 'left', 24.4, 5.4, 3.6, 2.1, 'var(--iso-ink-warm)');
  a.box(24.7, 3.2, 4, 1.8, 1.8, 0.45, 'cream');
  a.glyph('badge-check', 'top', 24.85, 3.35, 4.45, 1.5, 'var(--iso-ink-warm)');
  const machine = laptop(a, 11.8, 9.2, 1, 5, 'right');
  a.link(machine, report);
  a.link(vault, machine);
  a.link(machine, release);
  a.label(L.report, report, 40, { align: 'start' });
  a.label(L.vault, vault, 40, { align: 'start' });
  a.label(L.release, release, 40, { align: 'start', at: [25.6, 1.9] });
  return a.svg('', L.alt, 'art-security');
}

// Contact: in one row, the hi@ mailbox for everything, the laptop that writes, and the security@ mailbox for
// security reports.
export function contactArt(L) {
  const a = scene({ ox: 300, oy: 120, s: 19 });
  a.ground(0, 0, 0, 26, 7.4, 1, 'sand');
  const hi = a.box(1.2, 1.2, 1, 5, 5, 1.6, 'copper');
  a.slot('top', 1.6, 1.6, 2.6, 4.2, 4.2, 'var(--iso-tray)');
  a.box(1.8, 3.0, 2.0, 2.4, 0.25, 2.0, 'cream');
  a.glyph('mail', 'left', 2.3, 3.25, 3.75, 1.4, 'var(--iso-ink-warm)');
  const machine = laptop(a, 11.2, 1.7, 1, 4.0);
  const sec = a.box(19.8, 1.2, 1, 5, 5, 1.6, 'cocoa');
  a.slot('top', 20.2, 1.6, 2.6, 4.2, 4.2, 'var(--iso-tray)');
  a.box(20.4, 3.0, 2.0, 2.4, 0.25, 2.0, 'cream');
  a.glyph('shield-check', 'left', 20.9, 3.25, 3.75, 1.4, 'var(--iso-ink-warm)');
  a.link(machine, hi);
  a.link(machine, sec);
  // each end dot on the tray, to the right of the card standing in it
  a.label(L.hi, hi, 40, { align: 'start', at: [5.2, 2.2] });
  a.label(L.sec, sec, 40, { align: 'start', at: [23.8, 2.2] });
  return a.svg('', L.alt, 'art-contact');
}
