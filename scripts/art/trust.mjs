// Home "Security you can check": the one picture the approved design left out, drawn with the same kit.
// The fact (served on efolusi.com, checked 2026-12-22): /.well-known/security.txt names the security mailbox as its
// Contact, so a person who finds a flaw reads the file and writes to that private inbox.
import { scene } from './iso.mjs';
import { laptop } from './scenes.mjs';

export function trustArt(L) {
  const a = scene({ ox: 300, oy: 120, s: 22 });
  a.box(0, 0, 0, 16, 13, 1, 'sand');
  // the reports path: the laptop reads the file on the site, then writes to the private inbox
  a.path([[3.4, 8.2], [3.4, 6.0]], 1);
  a.path([[5.6, 10.6], [8.6, 10.6], [8.6, 6.6], [10.4, 6.6]], 1);
  // efolusi.com: the site, with security.txt lifted off it
  a.box(1.4, 1.2, 1, 5, 4.6, 2.6, 'stone');
  a.glyph('globe', 'left', 2.1, 5.8, 3.2, 1.7);
  for (let k = 0; k < 3; k++) a.slot('right', 6.4, 5.2, 3.0 - k * 0.6, 2.6, 0.32, 'var(--iso-slot)');
  a.box(2.4, 2.0, 4.6, 3.0, 2.4, 0.25, 'cream', 'float');
  a.glyph('file-text', 'top', 2.95, 2.3, 4.85, 1.8, 'var(--iso-ink-warm)');
  // the security mailbox: the private inbox, a cocoa tray with a shield card
  a.box(10.4, 3.6, 1, 4.6, 5.2, 1.6, 'cocoa');
  a.slot('top', 10.8, 4.0, 2.6, 3.8, 4.4, 'var(--iso-tray)');
  a.box(11.2, 5.4, 2.0, 3, 0.25, 2.0, 'cream');
  a.glyph('shield-check', 'left', 12.0, 5.65, 3.75, 1.4, 'var(--iso-ink-warm)');
  a.glyph('mail', 'left', 11.0, 8.8, 2.25, 1.0, 'var(--iso-cocoa-ink)');
  // the person who found the flaw
  laptop(a, 1.6, 8.2, 1, 4.0, 'right');
  a.label(L.file, [5.4, 2.0, 4.85], 0, -60, { align: 'middle' });
  a.label(L.inbox, [15.0, 6.2, 2.6], 10, -100, { align: 'middle' });
  a.label(L.you, [1.6, 12.2, 1.35], -10, 70, { align: 'middle' });
  return a.svg('', L.alt, 'art-trust');
}
