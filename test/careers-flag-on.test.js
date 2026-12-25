import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/* app/lib/careers.mjs with APPLY_FORM_ON = true, loaded as a real module (not a mock), so an ordering mistake that
   only throws with the flag on is caught while it ships off. */
describe('app/lib/careers.mjs with the build flag on', () => {
  it('loads, and lists every opening', async () => {
    const src = readFileSync(new URL('../app/lib/careers.mjs', import.meta.url), 'utf8');
    expect(src).toContain('export const APPLY_FORM_ON = false;');
    const dir = mkdtempSync(join(tmpdir(), 'careers-flag-'));
    try {
      const file = join(dir, 'careers.mjs');
      writeFileSync(file, src.replace('export const APPLY_FORM_ON = false;', 'export const APPLY_FORM_ON = true;'));
      const on = await import(pathToFileURL(file).href);
      expect(on.APPLY_FORM_ON).toBe(true);
      expect(on.LISTED_OPENINGS).toEqual(on.OPENINGS);
      expect(on.LISTED_OPENINGS.length).toBe(6);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
