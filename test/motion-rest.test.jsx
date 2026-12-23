import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/* Every loop comes to rest on its finished frame (the owner removed the start/pause button on 2026-12-24): the frame's
   `data-rest` takes each loop's animation away, so every part stands in its own place, and reduced motion shows that
   frame from the start. No pause button, no room kept for one. */
const css = readFileSync(join(process.cwd(), 'app/site.css'), 'utf8');
const LOOPS = ['.flow', '.float', '.wire', '.tree-trunk', '.tree-bar::before', '.lane + .lane::before', '.b-wires i'];
const rested = [...css.matchAll(/\[data-rest\][^{]*\{animation:none\}/g)].map((m) => m[0]).join(' ');

describe('the loops at rest', () => {
  it.each(LOOPS)('%s stops on its finished frame inside a resting frame', (selector) => {
    expect(rested).toContain(`[data-rest] ${selector}`);
  });

  it('keeps no pause button, no paused state and no room for a button', () => {
    expect(css).not.toMatch(/art-pause|data-paused|animation-play-state/);
    expect(css).not.toContain('.chain,.lanes{padding-bottom:72px}');
    expect(css).not.toContain('.blocks{padding-bottom:72px}');
  });

  it('shows the finished frame at once under reduced motion', () => {
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce){\n'));
    expect(reduced.slice(0, reduced.indexOf('\n}'))).toContain('.art .flow,.art .float,.wire,.tree-trunk,.tree-bar::before,.lane + .lane::before{animation:none}');
    expect(css).toContain('@media (prefers-reduced-motion:reduce){.b-wires i{animation:none}}');
  });
});
