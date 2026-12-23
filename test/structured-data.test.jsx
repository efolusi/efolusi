import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

/* The JSON-LD of efolusi.com: the company record with the @id every Efolusi site points to, exactly as the shared
   shape gives it, plus one Brand per product, and the WebSite record on the home page. Each block parses as JSON,
   carries no "<" that could close its tag, and is a data block the CSP hashes leave out. */
vi.mock('next/navigation', () => ({ usePathname: () => '/en', notFound: () => { throw new Error('not found'); } }));
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => <main id="main">{children}</main> }));

const { PRODUCTS, LOCALES } = await import('../app/dictionaries/site.mjs');
const { getDictionary } = await import('../app/dictionaries/config.js');
const { ORGANIZATION_ID, organizationLd, websiteLd, ldJson } = await import('../app/lib/structured-data.js');
const { default: Layout } = await import('../app/[lang]/layout.js');
const { default: Home } = await import('../app/[lang]/page.js');
const { inlineScripts } = await import('../scripts/csp-hashes.mjs');

const blocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);

describe('the company record', () => {
  it('is the shared Organization record, field for field', () => {
    const { brand, ...rest } = organizationLd;
    expect(rest).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': 'https://efolusi.com/#organization',
      name: 'Efolusi',
      legalName: 'PT Efolusi Dunia Teknologi',
      url: 'https://efolusi.com',
      logo: 'https://efolusi.com/efolusi/logo-owl-240.png',
      email: 'hi@efolusi.com',
      address: { '@type': 'PostalAddress', addressLocality: 'Serang', addressRegion: 'Banten', addressCountry: 'ID' },
      sameAs: ['https://github.com/efolusi', 'https://linkedin.com/company/efolusi', 'https://x.com/efolusicom']
    });
    expect(ORGANIZATION_ID).toBe('https://efolusi.com/#organization');
  });

  it('names every one of the 13 products as a Brand, with its address where it has one', () => {
    expect(organizationLd.brand).toHaveLength(13);
    expect(organizationLd.brand).toEqual(PRODUCTS.map((p) => (p.href ? { '@type': 'Brand', name: p.name, url: p.href } : { '@type': 'Brand', name: p.name })));
  });

  it('claims no rating, review, award or user number', () => {
    expect(JSON.stringify(organizationLd)).not.toMatch(/rating|review|award|userInteraction/i);
  });

  it.each(['en', 'id'])('is on every page of %s through the layout, as valid JSON', async (lang) => {
    const html = renderToStaticMarkup(await Layout({ params: Promise.resolve({ lang }), children: <p>page</p> }));
    const [block] = blocks(html);
    expect(JSON.parse(block)).toEqual(organizationLd);
  });

  it('the logo it names is a file of the site', () => {
    expect(() => readFileSync(new URL('../public/efolusi/logo-owl-240.png', import.meta.url))).not.toThrow();
  });
});

describe('the home page record', () => {
  it.each(['en', 'id'])('is the same WebSite in %s: one @id, one address, both languages, published by the company', async (lang) => {
    const html = renderToStaticMarkup(await Home({ params: Promise.resolve({ lang }) }));
    const parsed = blocks(html).map((b) => JSON.parse(b));
    expect(parsed).toEqual([websiteLd]);
    expect(websiteLd).toEqual({ '@context': 'https://schema.org', '@type': 'WebSite', '@id': 'https://efolusi.com/#website', url: 'https://efolusi.com', name: 'Efolusi', inLanguage: ['en', 'id'], publisher: { '@id': ORGANIZATION_ID } });
  });
});

describe('the JSON-LD blocks are safe in the page', () => {
  it('escape every "<", so a text holding "</script>" cannot close the tag', () => {
    const out = ldJson({ name: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('<');
    expect(JSON.parse(out).name).toBe('</script><script>alert(1)</script>');
  });

  it('are data blocks the CSP hash step leaves out', async () => {
    const html = renderToStaticMarkup(await Home({ params: Promise.resolve({ lang: 'en' }) }));
    expect(blocks(html)).toHaveLength(1);
    expect(inlineScripts(html).some(({ attrs }) => attrs.includes('ld+json'))).toBe(false);
  });
});

describe('the title and description of each main page', () => {
  /* The search plan of 2026-12-24: a title of about 60 characters at most, a description of 110 to 160 that says what
     the page answers, in each language. The legal pages keep the descriptions of their own text. */
  const pages = (lang) => {
    const t = LOCALES[lang];
    const d = getDictionary(lang);
    return [
      ['home', t.home.title, t.home.desc],
      ...['products', 'about', 'security', 'contact'].map((k) => [k, t[k].title, t[k].desc]),
      ...['careers', 'token', 'brand'].map((k) => [k, d[k].meta.title, d[k].meta.description])
    ];
  };

  it.each(['en', 'id'])('%s: titles up to 60 characters, descriptions from 110 to 160', (lang) => {
    for (const [page, title, description] of pages(lang)) {
      expect(title.length, `${page} title`).toBeLessThanOrEqual(60);
      expect(description.length, `${page} description: ${description}`).toBeGreaterThanOrEqual(110);
      expect(description.length, `${page} description: ${description}`).toBeLessThanOrEqual(160);
    }
  });
});
