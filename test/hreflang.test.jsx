import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import { pagePaths } from '../app/lib/page-paths.mjs';

/* hreflang x-default points at /, the language gateway (middleware.ts): a reader whose language the site does not
   offer gets the language rule there, not a fixed English page. Every page under app/[lang] is read, found by
   scanning, so a new page is held to the same rule. */

vi.mock('next/navigation', () => ({ usePathname: () => '/en', notFound: () => { throw new Error('not found'); } }));

const appDir = fileURLToPath(new URL('../app', import.meta.url));
const pages = pagePaths(appDir).filter((path) => path !== '/not-found');

async function metadataOf(file, lang) {
  const mod = await import(file);
  if (mod.generateMetadata) return mod.generateMetadata({ params: Promise.resolve({ lang }) });
  return mod.metadata;
}

describe('hreflang x-default', () => {
  it('finds the pages to check', () => {
    expect(pages).toContain('');
    expect(pages).toContain('/products');
    expect(pages).toContain('/newsletter/confirmed');
  });

  for (const lang of ['en', 'id']) {
    it(`is / in the layout, the default of every page (${lang})`, async () => {
      const meta = await metadataOf(join(appDir, '[lang]', 'layout.js'), lang);
      expect(meta.alternates.languages).toEqual({ en: '/en', id: '/id', 'x-default': '/' });
    });

    it.each(pages)(`is / on the page %s, next to the two languages of the same page (${lang})`, async (path) => {
      const meta = await metadataOf(join(appDir, '[lang]', path, 'page.js'), lang);
      const languages = meta?.alternates?.languages;
      // A page without its own alternates keeps the layout's, checked above.
      if (!languages) return;
      expect(languages).toEqual({ en: `/en${path}`, id: `/id${path}`, 'x-default': '/' });
    });
  }
});
