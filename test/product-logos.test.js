import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { PRODUCTS } from '../app/dictionaries/site.mjs';

/* The eight family marks of brand/logos/; cops, zoyya and serv carry their own sites' marks (scripts/art/marks/). */
const FAMILY = ['komando', 'trady', 'toolips', 'cuwan', 'kongkow', 'meridian', 'glamor', 'design-tokens'];

const path = (p) => new URL(p, import.meta.url);

describe('product marks (EF21, EF24)', () => {
  it('every family mark is at /<id>.svg', () => {
    for (const id of FAMILY) expect(existsSync(path(`../public/${id}.svg`)), id).toBe(true);
    expect(existsSync(path('../public/meridian-mark.svg'))).toBe(false);
  });

  it('each public mark is a byte-for-byte copy of its source in brand/logos', () => {
    for (const id of FAMILY) {
      const source = readFileSync(path(`../brand/logos/${id}.svg`));
      expect(readFileSync(path(`../public/${id}.svg`)).equals(source), id).toBe(true);
    }
  });

  it('every product that shows a mark has its source: brand/logos for the family, scripts/art/marks for the rest', () => {
    for (const product of PRODUCTS.filter((p) => p.mark)) {
      const file = FAMILY.includes(product.mark) ? `../brand/logos/${product.mark}.svg` : `../scripts/art/marks/${product.mark}.svg`;
      expect(existsSync(path(file)), product.id).toBe(true);
    }
  });

  it('the sources and the public marks pass the logo system check', () => {
    for (const dir of ['brand/logos', 'public']) {
      const out = execFileSync('node', ['brand/logos/check.mjs', dir], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
      expect(out, dir).toContain('CHECK: PASS');
    }
  });

  it('ProductLogo draws every mark size by size, with no per-mark trim', () => {
    const source = readFileSync(path('../app/components/ProductLogo.jsx'), 'utf8');
    expect(source).not.toMatch(/OPTICAL|logoRatio|Math\.sqrt/);
  });
});
