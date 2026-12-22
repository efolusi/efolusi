import { describe, expect, it } from 'vitest';

import { GET } from '../app/llms.txt/route.js';
import { PRODUCTS } from '../app/dictionaries/site.mjs';

/* llms.txt tells AI answer engines what Efolusi makes. It names every product of the product list, with its own
   address, and the pages the site has now; a line the products have outgrown fails here. */
const body = await GET().text();

describe('llms.txt', () => {
  it('names every product, each with its own address where it has one', () => {
    for (const p of PRODUCTS) {
      expect(body, p.id).toContain(`- ${p.name}`);
      if (p.href) expect(body, p.id).toContain(`(${p.href})`);
    }
  });

  it('says what Toolips does today: PDFs, images and QR codes, not secret scans or TLS checks', () => {
    expect(body).toMatch(/Toolips \(https:\/\/toolips\.efolusi\.com\): one local command line for PDFs, images and QR codes/);
    expect(body).not.toMatch(/secret scans|TLS checks/);
  });

  it('lists the pages the site has, and none that moved', () => {
    for (const path of ['', '/products', '/about', '/security', '/contact', '/token', '/careers', '/brand']) {
      expect(body).toContain(`- https://efolusi.com/en${path}:`);
    }
    expect(body).not.toContain('/portfolio');
  });

  it('writes no release number by hand: without the build-time lookup it shows none', () => {
    expect(body).not.toMatch(/\bv\d+\.\d+\.\d+/);
  });
});
