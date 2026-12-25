import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it, vi } from 'vitest';

/* /en.rsc and /id.rsc reached app/[lang] with lang "en.rsc" (the .rsc suffix of an RSC request). Next resolves the
   metadata and renders the page alongside the layout, so the layout's own language check came too late: the home page
   indexed the site copy with that language, crashed, and the URL answered 500. worker.js now serves such URLs as
   unknown paths (test/data-paths.test.js); each page and generateMetadata also answers or calls notFound() for a
   language that does not exist (app/lib/site-copy.js). */
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => children }));

const root = fileURLToPath(new URL('..', import.meta.url));
const modules = [join(root, 'app/[lang]/layout.js')];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) walk(join(dir, entry.name));
    else if (/^page\.[jt]sx?$/.test(entry.name)) modules.push(join(dir, entry.name));
  }
};
walk(join(root, 'app/[lang]'));

/** What a generateMetadata or a page does with this language: 'ok', 'not-found', or the error it throws. */
async function outcome(fn, lang) {
  try {
    await fn({ params: Promise.resolve({ lang }), children: null });
    return 'ok';
  } catch (error) {
    return String(error?.digest ?? '').startsWith('NEXT_HTTP_ERROR_FALLBACK;404') ? 'not-found' : `${error?.name}: ${error?.message}`;
  }
}

describe('a [lang] that names no language is a 404, never a crash', () => {
  it('reads the layout and all 20 pages (17, the page of one careers opening, and the 2 pages of the apply flow)', () => {
    expect(modules).toHaveLength(21);
  });

  it.each(['en.rsc', 'id.rsc', '__proto__', 'constructor', 'xx'])('every page and generateMetadata with lang %s answers or calls notFound()', async (lang) => {
    for (const file of modules) {
      const { default: page, generateMetadata } = await import(file);
      for (const fn of [page, generateMetadata].filter(Boolean)) {
        expect(['ok', 'not-found'], `${file.slice(root.length)} ${fn.name} with ${lang}`).toContain(await outcome(fn, lang));
      }
    }
  });

  it('the home page itself, the one /en.rsc reaches, calls notFound()', async () => {
    const { default: HomePage, generateMetadata } = await import(join(root, 'app/[lang]/page.js'));
    expect(await outcome(HomePage, 'en.rsc')).toBe('not-found');
    expect(await outcome(generateMetadata, 'id.rsc')).toBe('not-found');
  });

  it('the layout calls notFound() itself, for the pages whose metadata falls back to English', async () => {
    const { default: LangLayout } = await import(join(root, 'app/[lang]/layout.js'));
    await expect(LangLayout({ children: null, params: Promise.resolve({ lang: 'en.rsc' }) })).rejects.toMatchObject({ digest: expect.stringMatching(/^NEXT_HTTP_ERROR_FALLBACK;404/) });
  });

  it('keeps both languages working', async () => {
    for (const file of modules) {
      const { generateMetadata } = await import(file);
      if (generateMetadata) for (const lang of ['en', 'id']) expect(await outcome(generateMetadata, lang), file).toBe('ok');
    }
  });
});
