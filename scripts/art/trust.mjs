// Home "Security you can check": the one picture the approved design left out, drawn with the same kit.
// The fact (served on efolusi.com, checked 2026-12-22): /.well-known/security.txt names the security mailbox as its
// Contact, so a person who finds a flaw reads the file and writes to that private inbox.
import { scene } from './iso.mjs';
import { laptop } from './scenes.mjs';

// In one row: efolusi.com with security.txt lifted off it, the laptop of the person who found the flaw, and the
// private security inbox. The laptop reads the file on the site, then writes to the inbox.
export function trustArt(L) {
  const a = scene({ ox: 300, oy: 120, s: 19 });
  a.ground(0, 0, 0, 30, 7.2, 1, 'sand');
  // efolusi.com: the site, with security.txt lifted off it
  const site = a.box(1.2, 1.2, 1, 4.4, 4.4, 2.6, 'stone');
  a.glyph('globe', 'left', 1.7, 5.6, 3.2, 1.7);
  for (let k = 0; k < 3; k++) a.slot('right', 5.6, 5.1, 3.0 - k * 0.6, 2.6, 0.32, 'var(--iso-slot)');
  const file = a.box(1.6, 1.2, 4.6, 3.6, 3.6, 0.25, 'cream', 'float');
  a.glyph('file-text', 'top', 2.5, 2.4, 4.85, 1.8, 'var(--iso-ink-warm)');
  // the person who found the flaw
  const you = laptop(a, 11.8, 1.3, 1, 4.2, 'right');
  // the security mailbox: the private inbox, a cocoa tray with a shield card
  const inbox = a.box(22.4, 1.2, 1, 5, 4.4, 1.6, 'cocoa');
  a.slot('top', 22.8, 1.6, 2.6, 4.2, 3.6, 'var(--iso-tray)');
  a.box(23.0, 3.0, 2.0, 2.4, 0.25, 2.0, 'cream');
  a.glyph('shield-check', 'left', 23.5, 3.25, 3.75, 1.4, 'var(--iso-ink-warm)');
  a.glyph('mail', 'left', 25.2, 5.6, 2.25, 1.0, 'var(--iso-cocoa-ink)');
  a.link(you, site);
  a.link(you, inbox);
  a.label(L.file, file, 40, { align: 'start', at: [3.4, 1.7] });
  a.label(L.you, you, 40, { align: 'start', at: [15.5, 1.8] });
  a.label(L.inbox, inbox, 40, { align: 'start', at: [26.4, 2.2] });
  return a.svg('', L.alt, 'art-trust');
}
