import { describe, expect, it } from 'vitest';

import { GET } from '../app/llms.txt/route.js';
import { LOCALES, PRODUCTS, installLine } from '../app/dictionaries/site.mjs';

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

  it('says what Toolips does in v1.0.0: PDFs, images, QR codes, checksums and web checks, not secret scans', () => {
    expect(body).toMatch(/Toolips \(https:\/\/toolips\.efolusi\.com\): one local command line for PDFs, images, QR codes, checksums and web checks/);
    expect(body).not.toMatch(/secret scans/);
  });

  it('says Zoyya blocks on Linux, and that Ask mode, macOS and Windows are coming soon', () => {
    const line = body.split('\n').find((l) => l.startsWith('- Zoyya ('));
    expect(line).toContain('see and block which program connects where, on Linux');
    expect(line).toContain('silent-deny');
    expect(line).toContain('block-all');
    expect(line).toContain('Ask mode, which asks you, is coming soon, and so are macOS, Windows,');
  });

  it('speaks as the company: no "studio", no hedge about the status of its products', () => {
    expect(body).toContain('is a software company in Indonesia. Every\n> tool we build makes heavy work light');
    expect(body).not.toMatch(/software studio|status varies|validate software/i);
  });

  it('takes the systems and the install line of each command line from the products page, word for word', () => {
    expect(body).toContain('Runs on macOS, Linux and Windows; installs with Homebrew, Scoop or the install script.');
    expect(body).toContain('Runs on macOS and Linux; installs with Homebrew or the install script.');
    for (const id of ['komando', 'cops', 'zoyya', 'trady', 'kongkow', 'toolips', 'cuwan']) {
      const line = body.split('\n').find((l) => l.startsWith(`- ${PRODUCTS.find((p) => p.id === id).name} (`));
      expect(line, id).toContain(`Runs on ${LOCALES.en.p[id].plat}`);
      const install = installLine(id, 'en');
      if (install) expect(line, id).toContain(install.slice(1));
    }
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

  it('says who makes each product, as the terms do: the command lines are made and published by their author, the rest by the company', () => {
    for (const p of PRODUCTS) {
      const line = body.split('\n').find((l) => l.startsWith(`- ${p.name} (`) || l.startsWith(`- ${p.name}:`));
      expect(line, p.id).toBeDefined();
      expect(line, p.id).toMatch(p.holder === 'person'
        ? /\. Made and published by Sugeng Agung Suganda\.( Source: https:\/\/github\.com\/sgnd\/[a-z]+)?$/
        : /\. Made by PT Efolusi Dunia Teknologi\.( Source: \S+)?$/);
      expect(line, p.id).not.toMatch(/published by PT/);
    }
  });
});
