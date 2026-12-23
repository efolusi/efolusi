// The five isometric illustrations of the approved design. Each one shows one fact.
// Copied from the approved design (2026-12-22); `laptop` is exported for the trust picture (trust.mjs).
import { scene, iconInner } from './iso.mjs';

// Screen content of a laptop: a prompt and a few output lines, drawn on the face the screen shows.
function screenLines(a, face, X, Y, Z) {
  const at = (du, dv) => (face === 'left' ? [X + du, Y, Z - dv] : [X, Y - du, Z - dv]);
  a.glyph('terminal', face, ...at(0.35, 0.35), 0.9, 'var(--iso-screen-hi)', 2.4);
  a.slot(face, ...at(1.45, 0.62), 2.4, 0.3, 'var(--iso-screen-hi)');
  a.slot(face, ...at(0.4, 1.35), 3.4, 0.28, 'var(--iso-screen-lo)');
  a.slot(face, ...at(0.4, 1.9), 2.7, 0.28, 'var(--iso-screen-lo)');
  a.slot(face, ...at(0.4, 2.45), 1.5, 0.28, 'var(--iso-screen-hi)');
}
export function laptop(a, x, y, z, w, facing = 'left') {
  a.box(x, y, z, w, w, 0.35, 'cream');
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
}

// Home hero: two product lines and the person's machine on one Efolusi account and Efolusi Pay.
export function heroArt(L) {
  const a = scene({ ox: 380, oy: 118, s: 18 });
  a.box(0, 0, 0, 20, 20, 1.2, 'cocoa');
  a.glyph('key-round', 'left', 1.2, 20, 1.15, 1.0, 'var(--iso-cocoa-ink)');
  a.glyph('wallet', 'right', 20, 18.8, 1.15, 1.0, 'var(--iso-cocoa-ink)');
  // back: the account and Pay pillars
  a.box(1.6, 1.6, 1.2, 3.2, 3.2, 2.6, 'copper');
  a.glyph('key-round', 'left', 2.2, 4.8, 3.3, 1.8, 'var(--iso-ink-warm)');
  a.glyph('wallet', 'right', 4.8, 4.2, 3.3, 1.8, 'var(--iso-ink-warm)');
  // flows on the slab, from the machine to everything
  a.path([[12, 14.8], [8.2, 14.8]], 1.2);
  a.path([[14.8, 12], [14.8, 8.2]], 1.2);
  a.path([[12, 12], [5.2, 5.2]], 1.2);
  // right: content (trady, toolips, kongkow)
  a.box(10, 1, 1.2, 9, 7, 0.8, 'sand');
  [['trady', 'mic', 2.8], ['toolips', 'files', 2.1], ['kongkow', 'send', 3.3]].forEach(([mk, ic, h], i) => {
    const x = 10.6 + i * 2.8;
    a.box(x, 2, 2, 2.4, 4.2, h, 'stone');
    a.glyph(ic, 'left', x + 0.35, 6.2, 2 + h - 0.35, 1.7);
    a.mark(mk, 'top', x + 0.1, 3.0, 2 + h, 2.2);
  });
  // left: security and operations (komando, cops, zoyya)
  a.box(1, 10, 1.2, 7, 9, 0.8, 'sand');
  [['komando', 'server', 3.8], ['cops', 'shield-check', 2.9], ['zoyya', 'network', 2.2]].forEach(([mk, ic, h], i) => {
    const y = 10.6 + i * 2.8;
    a.box(2, y, 2, 4.2, 2.4, h, 'stone');
    if (mk === 'komando') {
      for (let k = 0; k < 3; k++) a.slot('right', 6.2, y + 2.4 - 0.35 - k * 0, 2 + h - 1.95 - k * 0.6, 1.6, 0.32, 'var(--iso-slot)');
      a.glyph(ic, 'right', 6.2, y + 2.4 - 0.4, 2 + h - 0.25, 1.4);
    } else a.glyph(ic, 'right', 6.2, y + 2.4 - 0.35, 2 + h - 0.3, 1.7);
    a.mark(mk, 'top', 3.0, y + 0.1, 2 + h, 2.2);
  });
  // front: the person's machine and the AI agent beside it
  laptop(a, 12, 12, 1.2, 5.4);
  a.box(18.2, 13.6, 1.2, 1.5, 1.5, 1.5, 'copper');
  a.glyph('bot', 'left', 18.4, 15.1, 2.55, 1.1, 'var(--iso-ink-warm)');
  a.label(L.sec, [1, 14.6, 2], 0, -112, { align: 'middle' });
  a.label(L.content, [19, 4.5, 2], -10, -150, { align: 'middle' });
  a.label(L.machine, [17.4, 17.4, 1.55], 0, 92, { align: 'middle' });
  a.label(L.account, [3.2, 1.6, 3.8], 46, -46, { align: 'start' });
  return a.svg('0 0 760 520', L.alt, 'art-hero');
}

// Home platform and pricing: free command lines on one account layer and the Efolusi Pay layer.
export function platformArt(L) {
  const a = scene({ ox: 300, oy: 120, s: 23 });
  a.box(0, 0, 0, 14, 10, 1.4, 'copper');
  a.glyph('wallet', 'left', 1.0, 10, 1.3, 1.1, 'var(--iso-ink-warm)');
  a.glyph('credit-card', 'right', 14, 9.0, 1.3, 1.1, 'var(--iso-ink-warm)');
  [[1.4, 8.2], [12.2, 8.2], [12.2, 1.4]].forEach(([x, y]) => a.box(x, y, 1.4, 0.4, 0.4, 0.5, 'stone'));
  a.box(1, 1, 1.9, 12, 8, 1.3, 'stone');
  a.glyph('key-round', 'left', 2.0, 9, 3.0, 1.05);
  a.glyph('user', 'right', 13, 8.0, 3.0, 1.05);
  [['terminal', 'cream'], ['laptop', 'sand'], ['cloud', 'sand']].forEach(([ic, t], i) => {
    const x = 1.6 + i * 3.9;
    a.box(x, 2.0, 3.6, 3.3, 6.0, 1.0, t, i ? 'is-soon' : '');
    a.glyph(ic, 'top', x + 0.65, 3.6, 4.6, 2.0, i ? 'var(--iso-ink)' : 'var(--iso-ink-warm)');
  });
  // Vertical, so the leader clears the key glyph on the layer below.
  a.label(L.cli, [3.25, 8, 4.6], 0, 170, { align: 'end', axis: 'z' });
  a.label(L.apps, [7.15, 2, 4.6], -40, -84, { align: 'middle', soon: true });
  a.label(L.cloud, [11.05, 2, 4.6], 50, -50, { align: 'middle', soon: true });
  a.label(L.account, [13, 4.5, 2.6], 40, 22, { align: 'start' });
  a.label(L.pay, [14, 7, 0.7], 30, 48, { align: 'start' });
  return a.svg('0 0 680 500', L.alt, 'art-platform');
}

// About: a distributed team in Indonesia builds every product in the open.
export function aboutArt(L) {
  const a = scene({ ox: 330, oy: 70, s: 19 });
  a.box(9, 0, 0, 6.5, 6.5, 1, 'sand');
  laptop(a, 10.2, 1.2, 1, 4.1);
  a.box(0, 9, 0, 6.5, 6.5, 1, 'sand');
  laptop(a, 1.2, 10.2, 1, 4.1);
  a.path([[12.25, 6.5], [12.25, 9.5]], 0.6);
  a.path([[6.5, 12.25], [9.5, 12.25]], 0.6);
  a.box(9.5, 9.5, 0, 6, 6, 1.4, 'cocoa');
  a.glyph('code', 'left', 10.2, 15.5, 1.3, 1.15, 'var(--iso-cocoa-ink)');
  a.box(10.3, 10.3, 1.4, 4.4, 4.4, 0.5, 'copper');
  a.add(`<g transform="${a.m('top', 11.0, 11.0, 1.9, 3.0, 24)}" fill="var(--iso-ink-warm)">${iconInner('github-brand')}</g>`);
  [['komando', 9.7], ['kongkow', 11.8], ['cops', 13.9]].forEach(([mk, x]) => {
    a.box(x, 10.0, 5.2, 1.8, 1.8, 0.3, 'cream', 'float');
    a.mark(mk, 'top', x + 0.25, 10.25, 5.5, 1.3, 'var(--iso-ink-warm)');
  });
  a.label(L.team, [1.2, 15.5, 0.5], -20, 56, { align: 'middle' });
  a.label(L.open, [15.5, 13, 0.7], 30, 46, { align: 'start' });
  a.label(L.run, [15.7, 10.9, 5.5], 30, -30, { align: 'start' });
  return a.svg('', L.alt, 'art-about');
}

// Security: secrets stay local, release files carry checksums, reports go to the security mailbox.
export function securityArt(L) {
  const a = scene({ ox: 330, oy: 96, s: 19 });
  a.box(0, 0, 0, 19, 18, 1, 'sand');
  a.path([[14, 6], [14, 8.6], [10.5, 8.6], [10.5, 11]], 1);
  a.path([[8.6, 11], [8.6, 7.4], [7, 7.4], [7, 3.4], [5.6, 3.4]], 1);
  a.path([[5.8, 11.1], [8, 11.1], [8, 12.6]], 1);
  a.box(1.6, 1.6, 1, 4, 4, 2.4, 'stone');
  a.glyph('shield-check', 'right', 5.6, 5.2, 3.0, 1.9);
  a.glyph('mail', 'left', 2.2, 5.6, 3.0, 1.7);
  a.box(12, 2, 1, 4, 4, 3, 'copper');
  a.glyph('package', 'left', 12.9, 6, 3.6, 2.1, 'var(--iso-ink-warm)');
  a.box(13.1, 3.1, 4, 1.8, 1.8, 0.45, 'cream');
  a.glyph('badge-check', 'top', 13.25, 3.25, 4.45, 1.5, 'var(--iso-ink-warm)');
  a.box(1.6, 9, 1, 4.2, 4.2, 3.2, 'cocoa');
  a.glyph('lock', 'right', 5.8, 12.4, 3.6, 1.9, 'var(--iso-cocoa-ink)');
  a.glyph('key-round', 'left', 2.2, 13.2, 3.4, 1.5, 'var(--iso-cocoa-ink)');
  laptop(a, 8, 11, 1, 5);
  a.label(L.vault, [1.6, 13.2, 2.6], -10, 90, { align: 'middle' });
  a.label(L.release, [14, 2, 4.4], 10, -70, { align: 'middle' });
  a.label(L.report, [1.6, 3.6, 3.4], -20, -60, { align: 'middle' });
  return a.svg('0 0 700 470', L.alt, 'art-security');
}

// Contact: two mailboxes, hi@ for everything and security@ for security reports.
export function contactArt(L) {
  const a = scene({ ox: 300, oy: 120, s: 22 });
  a.box(0, 0, 0, 16, 12, 1, 'sand');
  a.path([[8.2, 9], [8.2, 6.4], [9.2, 6.4]], 1);
  a.path([[6.4, 9.4], [5.2, 9.4]], 1);
  a.box(9.2, 1.2, 1, 5, 5, 1.6, 'cocoa');
  a.slot('top', 9.6, 1.6, 2.6, 4.2, 4.2, 'var(--iso-tray)');
  a.box(10.2, 3.0, 2.0, 3, 0.25, 2.0, 'cream');
  a.glyph('shield-check', 'left', 11.0, 3.25, 3.75, 1.4, 'var(--iso-ink-warm)');
  a.box(1.2, 6.2, 1, 5, 5, 1.6, 'copper');
  a.slot('top', 1.6, 6.6, 2.6, 4.2, 4.2, 'var(--iso-tray)');
  a.box(2.2, 8.0, 2.0, 3, 0.25, 2.0, 'cream');
  a.glyph('mail', 'left', 3.0, 8.25, 3.75, 1.4, 'var(--iso-ink-warm)');
  laptop(a, 7.6, 7.6, 1, 4.0);
  a.box(4.8, 1.6, 4.6, 2.8, 1.8, 0.25, 'cream', 'float');
  a.glyph('message-square', 'top', 5.2, 1.7, 4.85, 1.6, 'var(--iso-ink-warm)');
  a.label(L.hi, [1.2, 9, 2.0], -10, 84, { align: 'middle' });
  a.label(L.sec, [14.2, 3.7, 2.0], 10, -70, { align: 'middle' });
  return a.svg('0 0 640 440', L.alt, 'art-contact');
}
