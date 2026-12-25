import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

/* The JSON-LD of efolusi.com: the company record with the @id every Efolusi site points to, exactly as the shared
   shape gives it, the holder of the open-source command lines as a Person, each product a Brand of its holder, and
   the WebSite record on the home page. Each block parses as JSON,
   carries no "<" that could close its tag, and is a data block the CSP hashes leave out. */
vi.mock('next/navigation', () => ({ usePathname: () => '/en', notFound: () => { throw new Error('not found'); } }));
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => <main id="main">{children}</main> }));

const { PRODUCTS, LOCALES } = await import('../app/dictionaries/site.mjs');
const { getDictionary } = await import('../app/dictionaries/config.js');
const { HOLDER_ID, HOLDER_NAME, ORGANIZATION_ID, holderLd, organizationLd, siteGraphLd, websiteLd, ldJson } = await import('../app/lib/structured-data.js');
const { default: Layout } = await import('../app/[lang]/layout.js');
const { default: Home } = await import('../app/[lang]/page.js');
const { inlineScripts } = await import('../scripts/csp-hashes.mjs');

const blocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);

describe('the company record', () => {
  it('is the shared Organization record, field for field', () => {
    const { brand, ...rest } = organizationLd;
    expect(rest).toEqual({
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

  it('names every one of the 13 products as a Brand of its holder, with its address where it has one', () => {
    const brand = (p) => (p.href ? { '@type': 'Brand', name: p.name, url: p.href } : { '@type': 'Brand', name: p.name });
    expect(organizationLd.brand.length + holderLd.brand.length).toBe(13);
    expect(organizationLd.brand).toEqual(PRODUCTS.filter((p) => p.holder === 'company').map(brand));
    expect(holderLd.brand).toEqual(PRODUCTS.filter((p) => p.holder === 'person').map(brand));
    // The open-source command lines are held by their author in person; the app-only product and the design systems
    // by the company (the about page, "Who holds what").
    expect(holderLd.brand.map((b) => b.name)).toEqual(['Komando', 'Cops', 'Zoyya', 'Trady', 'Kongkow', 'Toolips', 'Cuwan', 'Serv']);
    expect(organizationLd.brand.map((b) => b.name)).toEqual(['Kidstream', 'Meridian', 'Glamor', 'Design Tokens', 'Studio']);
  });

  it('names the holder of the command lines as the about page and the footer do', () => {
    expect(holderLd).toMatchObject({ '@type': 'Person', '@id': 'https://efolusi.com/#holder', name: HOLDER_NAME });
    expect(HOLDER_ID).toBe('https://efolusi.com/#holder');
    for (const lang of ['en', 'id']) {
      expect(LOCALES[lang].about.people[0][1]).toBe(HOLDER_NAME);
      expect(LOCALES[lang].footer.holders).toContain(HOLDER_NAME);
    }
  });

  it('claims no rating, review, award or user number', () => {
    expect(JSON.stringify(organizationLd)).not.toMatch(/rating|review|award|userInteraction/i);
  });

  it.each(['en', 'id'])('is on every page of %s through the layout, as valid JSON', async (lang) => {
    const html = renderToStaticMarkup(await Layout({ params: Promise.resolve({ lang }), children: <p>page</p> }));
    const [block] = blocks(html);
    expect(JSON.parse(block)).toEqual(siteGraphLd);
    expect(siteGraphLd['@context']).toBe('https://schema.org');
    expect(siteGraphLd['@graph']).toEqual([organizationLd, holderLd]);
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

describe('the titles name the page and what it answers', () => {
  /* The plan: a title of its own per page that names the product and what the page answers, up to about 60
     characters. Seen live on v0.5.0: "Products · Efolusi", 18 characters, said nothing of the page. */
  it.each(['en', 'id'])('%s: every main page title is at least 40 characters and names Efolusi', (lang) => {
    const t = LOCALES[lang];
    const d = getDictionary(lang);
    const titles = [...['products', 'about', 'security', 'contact'].map((k) => t[k].title), ...['careers', 'token', 'brand'].map((k) => d[k].meta.title)];
    for (const title of titles) {
      expect(title.length, title).toBeGreaterThanOrEqual(40);
      expect(title, title).toContain('Efolusi');
    }
  });
});

describe('the breadcrumb record of every inner page', () => {
  /* Each inner page carries a BreadcrumbList: Efolusi (the home page of its language), then the page under the name
     its crumb shows, at its canonical address. The home page has none. */
  const INNER = ['/products', '/about', '/security', '/contact', '/token', '/careers', '/brand', '/terms', '/privacy', '/trust'];
  const PAGES = {
    '/products': () => import('../app/[lang]/products/page.js'),
    '/about': () => import('../app/[lang]/about/page.js'),
    '/security': () => import('../app/[lang]/security/page.js'),
    '/contact': () => import('../app/[lang]/contact/page.js'),
    '/token': () => import('../app/[lang]/token/page.js'),
    '/careers': () => import('../app/[lang]/careers/page.js'),
    '/brand': () => import('../app/[lang]/brand/page.js'),
    '/terms': () => import('../app/[lang]/terms/page.js'),
    '/privacy': () => import('../app/[lang]/privacy/page.js'),
    '/trust': () => import('../app/[lang]/trust/page.js')
  };
  const render = async (path, lang) => {
    const { default: Page } = await PAGES[path]();
    return renderToStaticMarkup(await Page({ params: Promise.resolve({ lang }) }));
  };

  it.each(INNER.flatMap((path) => ['en', 'id'].map((lang) => [path, lang])))('%s (%s)', async (path, lang) => {
    const html = await render(path, lang);
    const lists = blocks(html).map((b) => JSON.parse(b)).filter((r) => r['@type'] === 'BreadcrumbList');
    expect(lists).toHaveLength(1);
    const [home, page] = lists[0].itemListElement;
    expect(home).toEqual({ '@type': 'ListItem', position: 1, name: 'Efolusi', item: `https://efolusi.com/${lang}` });
    expect(page.position).toBe(2);
    expect(page.item).toBe(`https://efolusi.com/${lang}${path}`);
    // the name is the one the page shows: its crumb, or the title of a legal document
    expect(html).toMatch(new RegExp(`Efolusi / ${page.name.replace(/[$.]/g, '\\$&')}<|>${page.name.replace(/[$.()]/g, '\\$&')}</h1>`));
    expect(inlineScripts(html).some(({ attrs }) => attrs.includes('ld+json'))).toBe(false);
  });

  it('is not on the home page', async () => {
    const html = renderToStaticMarkup(await Home({ params: Promise.resolve({ lang: 'en' }) }));
    expect(blocks(html).map((b) => JSON.parse(b)['@type'])).not.toContain('BreadcrumbList');
  });
});

describe('the answers on the contact page', () => {
  /* The plan's direct answers: the questions people ask, answered in the first sentences, 40 to 60 words, true when
     quoted alone. They live in the existing questions of the contact page, and its FAQPage record repeats them word for
     word. */
  it.each(['en', 'id'])('%s: the new answers run 40 to 60 words and the record repeats every question', async (lang) => {
    const { faq } = LOCALES[lang].contact;
    for (const [q, a] of faq.slice(-3)) {
      const words = a.split(/\s+/).length;
      expect(words, q).toBeGreaterThanOrEqual(40);
      expect(words, q).toBeLessThanOrEqual(60);
    }
    const html = renderToStaticMarkup(await (await import('../app/[lang]/contact/page.js')).default({ params: Promise.resolve({ lang }) }));
    const record = blocks(html).map((b) => JSON.parse(b)).find((r) => r['@type'] === 'FAQPage');
    // the record repeats each answer as the page shows it: an answer that ends on a link adds the link's text
    expect(record.mainEntity.map((e) => [e.name, e.acceptedAnswer.text])).toEqual(faq.map(([q, a, link]) => [q, link ? `${a} ${link[0]}` : a]));
  });

  it('the systems answer agrees with the platform line of each product', () => {
    const p = LOCALES.en.p;
    for (const id of ['komando', 'cops', 'trady', 'kongkow', 'toolips']) expect(p[id].plat, id).toBe('macOS, Linux and Windows');
    expect(p.cuwan.plat).toBe('macOS and Linux');
    expect(p.zoyya.plat).toBe('Linux');
    expect(p.kidstream.plat).toBe('iPhone, iPad and Android');
    const answer = LOCALES.en.contact.faq.find(([q]) => q === 'Which systems do the products run on?')[1];
    expect(answer).toContain('Komando, Cops, Trady, Kongkow and Toolips run on macOS, Linux and Windows; Cuwan on macOS and Linux; Zoyya on Linux');
    expect(answer).toContain('Kidstream is an app for iPhone, iPad and Android');
    const id = LOCALES.id.p;
    for (const k of ['komando', 'cops', 'trady', 'kongkow', 'toolips']) expect(id[k].plat, k).toBe('macOS, Linux, dan Windows');
    expect(id.cuwan.plat).toBe('macOS dan Linux');
    expect(id.zoyya.plat).toBe('Linux');
    expect(id.kidstream.plat).toBe('iPhone, iPad, dan Android');
    const jawaban = LOCALES.id.contact.faq.find(([q]) => q === 'Produknya berjalan di sistem apa saja?')[1];
    expect(jawaban).toContain('Komando, Cops, Trady, Kongkow, dan Toolips berjalan di macOS, Linux, dan Windows; Cuwan di macOS dan Linux; Zoyya di Linux');
    expect(jawaban).toContain('Kidstream adalah aplikasi untuk iPhone, iPad, dan Android');
  });
});

describe('the sitemap dates', () => {
  /* Every sitemap URL carries the day its content last changed, read from git (app/lib/page-dates.mjs), never the
     build time; a page git cannot date gets no lastmod. */
  it('dates each page by the newest commit that touched its files', async () => {
    const { PAGE_SOURCES, pageDates } = await import('../app/lib/page-dates.mjs');
    const calls = [];
    const git = (args) => {
      calls.push(args);
      return args.includes('app/dictionaries/site.mjs') ? '2026-12-20\n' : '2026-11-02\n';
    };
    const dates = pageDates('/repo', git);
    expect(dates['/products']).toBe('2026-12-20');
    expect(dates['/terms']).toBe('2026-11-02');
    expect(calls.every((a) => a[0] === 'log' && a.includes('--format=%cs'))).toBe(true);
    expect(Object.keys(dates)).toEqual(Object.keys(PAGE_SOURCES));
    expect(pageDates('/repo', () => { throw new Error('no git'); })).toEqual({});
    expect(pageDates('/repo', () => '')).toEqual({});
  });

  it('names a source file that exists for every page, and every sitemap page has sources', async () => {
    const { PAGE_SOURCES } = await import('../app/lib/page-dates.mjs');
    const { existsSync } = await import('node:fs');
    for (const files of Object.values(PAGE_SOURCES)) for (const f of files) expect(existsSync(new URL(`../${f}`, import.meta.url)), f).toBe(true);
    const { default: sitemap } = await import('../app/sitemap.js');
    const paths = [...new Set(sitemap().map((e) => e.url.replace(/^https:\/\/efolusi\.com\/(en|id)/, '')))];
    expect(paths.sort()).toEqual(Object.keys(PAGE_SOURCES).sort());
  });

  it('puts the dates the build read on each URL of both languages, and nothing else', async () => {
    vi.resetModules();
    process.env.EFOLUSI_PAGE_DATES = JSON.stringify({ '/products': '2026-12-20' });
    try {
      const { default: sitemap } = await import('../app/sitemap.js');
      const entries = sitemap();
      expect(entries.filter((e) => e.lastModified).map((e) => [e.url, e.lastModified])).toEqual([
        ['https://efolusi.com/en/products', '2026-12-20'],
        ['https://efolusi.com/id/products', '2026-12-20']
      ]);
    } finally {
      delete process.env.EFOLUSI_PAGE_DATES;
      vi.resetModules();
    }
  });

  it('reads the real history of this repository: every page has a day, none later than today', async () => {
    const { pageDates } = await import('../app/lib/page-dates.mjs');
    const dates = pageDates(new URL('..', import.meta.url).pathname);
    // a commit's day is in its own time zone, up to a day ahead of UTC
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    // eleven pages; the role pages are listed only while the careers switch is on
    expect(Object.keys(dates)).toHaveLength(11);
    for (const [path, day] of Object.entries(dates)) expect(day <= tomorrow, `${path} ${day}`).toBe(true);
  });
});
