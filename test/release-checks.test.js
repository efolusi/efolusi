import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { LOCALES, RELEASE_CHECKS } from '../app/dictionaries/site.mjs';
import { getDictionary } from '../app/dictionaries/config.js';

/* Two statements about how we ship, pinned to what was checked on 2026-12-23. When a release adds or drops a
   signature, change RELEASE_CHECKS and this test together. */
describe('the release lines on home and security say what the releases carry', () => {
  it('records the facts read from each newest release: signed checksums for these four only', () => {
    // gh release view -R sgnd/<repo> --json assets: checksums.txt.sig in komando v0.33.1, kongkow, toolips and cuwan
    // v1.0.0; none in cops v1.0.0-rc.4, trady v1.0.0 or zoyya v0.1.1. gh api repos/sgnd/<repo>/attestations/<digest>:
    // an SLSA provenance from .github/workflows/release.yml for an archive of each of the seven.
    expect(Object.entries(RELEASE_CHECKS).filter(([, c]) => c.signed).map(([id]) => id)).toEqual(['komando', 'kongkow', 'toolips', 'cuwan']);
    expect(Object.keys(RELEASE_CHECKS).sort()).toEqual(['komando', 'cops', 'zoyya', 'trady', 'kongkow', 'toolips', 'cuwan'].sort());
  });

  it('names exactly the signing products, in both languages, on home and security', () => {
    expect(LOCALES.en.home.trust[1][2]).toBe('Command-line releases are published on GitHub with checksums and a build attestation; Komando, Kongkow, Toolips and Cuwan also sign their checksums.');
    expect(LOCALES.id.home.trust[1][2]).toBe('Rilis command line terbit di GitHub dengan checksum dan atestasi build; Komando, Kongkow, Toolips, dan Cuwan juga menandatangani checksum-nya.');
    expect(LOCALES.en.security.build[4][2]).toBe('Command-line releases come from GitHub with checksums and a build attestation. Komando, Kongkow, Toolips and Cuwan also sign their checksums.');
    expect(LOCALES.id.security.build[4][2]).toBe('Rilis command line datang dari GitHub dengan checksum dan atestasi build. Komando, Kongkow, Toolips, dan Cuwan juga menandatangani checksum-nya.');
  });

  it('says nowhere else that a product signs its releases', () => {
    const all = JSON.stringify([LOCALES, getDictionary('en'), getDictionary('id')]);
    const lines = all.match(/[^"]*(sign their|sign theirs|signs its|menandatangani)[^"]*/g) ?? [];
    expect(lines).toHaveLength(4);
  });
});

describe('the brand page names the licence the site code is under', () => {
  it('is the licence in LICENSE, in both languages', () => {
    expect(readFileSync(new URL('../LICENSE', import.meta.url), 'utf8').split('\n')[0]).toBe('Efolusi Reference License');
    for (const lang of ['en', 'id']) {
      const { lede } = getDictionary(lang).brand;
      expect(lede, lang).toContain('Efolusi Reference License');
      expect(lede, lang).not.toMatch(/\bMIT\b/);
    }
  });
});
