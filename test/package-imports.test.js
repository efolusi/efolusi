import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import nextConfig from '../next.config.mjs';

// Next does not shake a package's root barrel in the client graph: a client component that
// imports one name from '@efolusi/meridian' ships every component of the library (on the
// /en/token page, 1,583,826 B of first-load JavaScript without this setting, 669,653 B with it).
// optimizePackageImports rewrites each root import to the file that holds the name.
describe('package imports', () => {
  it('lets Next rewrite imports from the Meridian root to the files that hold them', () => {
    expect(nextConfig.experimental?.optimizePackageImports).toContain('@efolusi/meridian');
  });

  it('keeps the global not-found page', () => {
    expect(nextConfig.experimental?.globalNotFound).toBe(true);
  });
});

describe('Meridian stylesheets', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const order = ['layers', 'fonts', 'colors', 'typography', 'spacing', 'effects', 'base'];

  it('every page gets the tokens and base styles of styles.css, in its order, without components.css', () => {
    const meridian = read('node_modules/@efolusi/meridian/styles.css');
    expect([...meridian.matchAll(/@import "\.\/tokens\/([a-z]+)\.css";/g)].map((m) => m[1])).toEqual(order);
    const layout = read('app/[lang]/layout.js');
    expect([...layout.matchAll(/import '@efolusi\/meridian\/tokens\/([a-z]+)\.css';/g)].map((m) => m[1])).toEqual(order);
    expect(layout).not.toContain("@efolusi/meridian/styles.css");
    expect(layout).not.toContain("@efolusi/meridian/components.css");
  });

  it.each(['app/[lang]/token/page.js', 'app/[lang]/brand/page.js', 'app/[lang]/careers/page.js', 'app/[lang]/newsletter/confirmed/page.js', 'app/components/LegalDocument.jsx', 'app/components/NotFoundView.jsx'])(
    '%s, a kept page with Meridian components, loads components.css before its own stylesheet',
    (file) => {
      const source = read(file);
      expect(source.indexOf("import '@efolusi/meridian/components.css';")).toBe(0);
      expect(source).toMatch(/^import '@efolusi\/meridian\/components\.css';\nimport '[./]+globals\.css';/);
    }
  );
});
