import { describe, expect, it } from 'vitest';

import nextConfig from '../next.config.mjs';

// Next does not shake a package's root barrel in the client graph: a client component that
// imports one name from '@efolusi/meridian' ships every component of the library (on the sso
// sign-in page, 1,584,911 B of JavaScript without this setting, 671,103 B with it).
// optimizePackageImports rewrites each root import to the file that holds the name.
describe('package imports', () => {
  it('lets Next rewrite imports from the Meridian root to the files that hold them', () => {
    expect(nextConfig.experimental?.optimizePackageImports).toContain('@efolusi/meridian');
  });

  it('keeps the global not-found page', () => {
    expect(nextConfig.experimental?.globalNotFound).toBe(true);
  });
});
