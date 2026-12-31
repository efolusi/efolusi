import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

/* Every page, rendered in both languages: on the products page every product with its mark, its newest tag or
   "Coming soon" and its link; on every page each link lands on a page, a file or an anchor that exists, one h1 and no
   skipped heading level, and every picture and control has a name; and the routes that moved answer with a permanent
   redirect. */

const RELEASES = { komando: 'v0.33.0', cops: 'v1.0.0-rc.2', meridian: 'v2.16.0' };
vi.hoisted(() => {
  process.env.EFOLUSI_RELEASES = JSON.stringify({ komando: 'v0.33.0', cops: 'v1.0.0-rc.2', meridian: 'v2.16.0' });
});
const route = vi.hoisted(() => ({ pathname: '/en' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
vi.mock('../app/components/SitePage.jsx', async () => {
  const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');
  const { default: SiteFooter } = await import('../app/components/SiteFooter.jsx');
  return { default: ({ lang, children }) => <><SiteHeader lang={lang} /><main id="main">{children}</main><SiteFooter lang={lang} /></> };
});

const { LOCALES, PRODUCTS } = await import('../app/dictionaries/site.mjs');
const { getDictionary } = await import('../app/dictionaries/config.js');
const PAGES = {
  '': (await import('../app/[lang]/page.js')).default,
  '/products': (await import('../app/[lang]/products/page.js')).default,
  '/about': (await import('../app/[lang]/about/page.js')).default,
  '/security': (await import('../app/[lang]/security/page.js')).default,
  '/contact': (await import('../app/[lang]/contact/page.js')).default,
  '/token': (await import('../app/[lang]/token/page.js')).default,
  '/brand': (await import('../app/[lang]/brand/page.js')).default,
  '/careers': (await import('../app/[lang]/careers/page.js')).default,
  '/terms': (await import('../app/[lang]/terms/page.js')).default,
  '/privacy': (await import('../app/[lang]/privacy/page.js')).default,
  '/dpa': (await import('../app/[lang]/dpa/page.js')).default,
  '/sla': (await import('../app/[lang]/sla/page.js')).default,
  '/aup': (await import('../app/[lang]/aup/page.js')).default,
  '/cookie': (await import('../app/[lang]/cookie/page.js')).default,
  '/trust': (await import('../app/[lang]/trust/page.js')).default,
  '/newsletter/confirmed': (await import('../app/[lang]/newsletter/confirmed/page.js')).default,
  // The 404 has no route of its own: /nope stands for any address no page claims.
  '/nope': async ({ params }) => {
    const { default: NotFoundView } = await import('../app/components/NotFoundView.jsx');
    return <NotFoundView lang={(await params).lang} />;
  }
};
const { default: nextConfig } = await import('../next.config.mjs');
const { middleware } = await import('../middleware');
const { NextRequest } = await import('next/server');
const { default: sitemap } = await import('../app/sitemap.js');

const html = {};
beforeAll(async () => {
  for (const lang of ['en', 'id']) {
    for (const [path, Page] of Object.entries(PAGES)) {
      route.pathname = `/${lang}${path}`;
      html[`/${lang}${path}`] = renderToStaticMarkup(await Page({ params: Promise.resolve({ lang }) }));
    }
  }
});

const text = (markup) => markup.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const ids = (markup) => new Set([...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const routeExists = (path) => {
  const clean = path.replace(/[#?].*$/, '');
  if (/\.[a-z0-9]+$/.test(clean)) return existsSync(new URL(`../public${clean}`, import.meta.url));
  const m = /^\/(en|id)(\/.*)?$/.exec(clean);
  if (!m) return false;
  return existsSync(new URL(`../app/[lang]${m[2] ?? ''}/page.js`, import.meta.url));
};

describe.each(['en', 'id'])('the products page (%s)', (lang) => {
  const t = LOCALES[lang];

  it('shows every product once as a card, with its id as the anchor the tree links to', () => {
    const page = html[`/${lang}/products`];
    for (const p of PRODUCTS) {
      expect(page.match(new RegExp(`class="card pcard" id="${p.id}"`, 'g')), p.id).toHaveLength(1);
      expect(page, p.id).toContain(`href="#${p.id}"`);
    }
  });

  it('shows the newest tag read at build time, or "Coming soon" where there is none', () => {
    const page = html[`/${lang}/products`];
    const card = (id) => {
      const at = page.indexOf(`class="card pcard" id="${id}"`);
      return page.slice(at, page.indexOf('class="foot', at) + 200);
    };
    for (const [id, tag] of Object.entries(RELEASES)) expect(card(id)).toContain(`<span class="badge badge-ver">${tag}</span>`);
    for (const id of ['zoyya', 'serv', 'kidstream', 'studio', 'trady']) expect(card(id)).toContain(`badge badge-soon" lang="${lang}"`);
    expect(card('kidstream')).toContain(t.noSite);
  });

  it('links each product to its own site, serv to its source, and gives the two without a site no link', () => {
    const page = html[`/${lang}/products`];
    for (const p of PRODUCTS.filter((x) => x.href)) expect(page, p.id).toContain(`<a class="card pcard" id="${p.id}" href="${p.href}" rel="noopener">`);
    for (const id of ['kidstream', 'studio']) expect(page).toContain(`<div class="card pcard" id="${id}">`);
  });
});

describe.each(Object.keys(PAGES).flatMap((path) => ['en', 'id'].map((lang) => `/${lang}${path}`)))('%s', (url) => {
  it('has no button that starts or pauses the motion: the loops come to rest by themselves', () => {
  for (const [path, markup] of Object.entries(html)) {
    expect(markup, path).not.toMatch(/art-pause|aria-pressed|Pause the animation|Jeda animasi/);
    for (const frame of markup.match(/<[a-z]+ [^>]*data-anim=""[^>]*>/g) ?? []) expect(frame, path).not.toContain('<button');
  }
  expect(Object.values(html).filter((markup) => markup.includes('data-anim=""')).length).toBeGreaterThan(10);
});

it('has one h1 and never skips a heading level', () => {
    const page = html[url];
    const levels = [...page.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.forEach((level, i) => {
      if (i) expect(level - levels[i - 1], `h${levels[i - 1]} then h${level}`).toBeLessThanOrEqual(1);
    });
  });

  it('every link on the page lands on a page or an anchor that exists', () => {
    const page = html[url];
    const broken = [];
    for (const [, href] of page.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) {
      if (/^(https?:|mailto:)/.test(href)) continue;
      if (href.startsWith('#')) {
        if (!ids(page).has(href.slice(1))) broken.push(href);
        continue;
      }
      // The 404's language link keeps the asked address: the same 404 in the other language.
      if (url.endsWith('/nope') && /^\/(en|id)\/nope$/.test(href)) continue;
      if (!routeExists(href)) broken.push(href);
      const [path, anchor] = href.split('#');
      if (anchor && html[path] && !ids(html[path]).has(anchor)) broken.push(href);
    }
    expect(broken).toEqual([]);
  });

  it('every picture and control has a name', () => {
    const page = html[url];
    for (const [tag] of page.matchAll(/<img\b[^>]*>/g)) expect(tag).toMatch(/\salt="/);
    // A picture that shows a fact has its name; the 404 and newsletter pictures say nothing the text does not, so
    // they are hidden from screen readers.
    for (const [tag] of page.matchAll(/<svg class="art[^"]*"[^>]*>/g)) {
      if (/art-(lost|confirmed)/.test(tag)) expect(tag).toContain('aria-hidden="true"');
      else expect(tag).toMatch(/role="img" aria-label="[^"]{20,}"/);
    }
    for (const [whole, attrs, inner] of page.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      expect(/aria-label="[^"]+"/.test(attrs) || text(inner).trim().length > 0, whole.slice(0, 120)).toBe(true);
    }
  });

  // The legal text is the lawyers' text, word for word (test/legal-text.test.jsx); this rule is for the site's copy.
  it.skipIf(/\/(terms|privacy|dpa|sla|aup|cookie|trust)$/.test(url))('says nothing is "planned", "early" or "in testing"', () => {
    expect(text(html[url])).not.toMatch(/\b(planned|early access|in testing|beta)\b|direncanakan|uji coba/i);
  });
});

describe.each(['en', 'id'])('the brand page (%s)', (lang) => {
  it('offers the owl and the four coloured files of every logo as real downloads of files that exist', () => {
    const page = html[`/${lang}/brand`];
    const downloads = [...page.matchAll(/<a\b[^>]*\shref="([^"]+\.(?:png|svg))"[^>]*>/g)];
    const logos = ['komando', 'cops', 'zoyya', 'trady', 'kongkow', 'toolips', 'cuwan', 'meridian', 'glamor', 'design-tokens'];
    expect(downloads.map(([, href]) => href)).toEqual(['/efolusi/logo-owl.png', ...logos.flatMap((id) => ['-box-light', '-box-dark', '-light', '-dark'].map((f) => `/${id}${f}.svg`))]);
    for (const [tag, href] of downloads) {
      expect(tag, href).toMatch(/\sdownload="[^"]+"/);
      expect(routeExists(href), href).toBe(true);
    }
  });
});

describe.each(['en', 'id'])('the numbered steps (%s)', (lang) => {
  // The label of each step counts to the number of steps there are, so a fourth step reads "4 / 4", never "4 / 3".
  it.each(['/token', '/security'])('on %s count to the real number of steps', (path) => {
    const page = html[`/${lang}${path}`];
    const items = [...page.matchAll(/<li class="card step step-item">[\s\S]*?<span class="t-label">([^<]+)<\/span>/g)].map((m) => m[1]);
    expect(items.length).toBeGreaterThan(0);
    expect(items).toEqual(items.map((_, i) => `${i + 1} / ${items.length}`));
  });
});

describe('the brand page hero owl', () => {
  // React 18 knows the attribute only in lower case; the camel-case spelling printed a warning on every render.
  it('asks for the owl first, without a React warning', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const page = renderToStaticMarkup(await PAGES['/brand']({ params: Promise.resolve({ lang: 'en' }) }));
      expect(page).toMatch(/<img src="\/efolusi\/logo-owl-480\.webp"[^>]*fetchpriority="high"/);
      expect(errors.mock.calls.flat().join(' ')).not.toMatch(/fetchPriority/);
    } finally {
      errors.mockRestore();
    }
  });
});

describe('the routes that moved', () => {
  it('send the portfolio pages, with and without a language, to the products page for good', async () => {
    const redirects = await nextConfig.redirects();
    const find = (source) => redirects.find((r) => r.source === source);
    expect(find('/portfolio')).toEqual({ source: '/portfolio', destination: '/en/products', permanent: true });
    expect(find('/en/portfolio')).toEqual({ source: '/en/portfolio', destination: '/en/products', permanent: true });
    expect(find('/id/portfolio')).toEqual({ source: '/id/portfolio', destination: '/id/products', permanent: true });
    expect(existsSync(new URL('../app/[lang]/portfolio', import.meta.url))).toBe(false);
  });

  it('keep the old unprefixed pages on their English page: a permanent 308 from middleware', () => {
    process.env.EFOLUSI_PAGE_PATHS = nextConfig.env.EFOLUSI_PAGE_PATHS;
    for (const path of ['about', 'careers', 'token', 'brand', 'privacy', 'terms']) {
      const res = middleware(new NextRequest(`https://efolusi.com/${path}`, { headers: { cookie: 'lang=id', 'cf-ipcountry': 'ID' } }));
      expect(res.status, path).toBe(308);
      expect(res.headers.get('location'), path).toBe(`https://efolusi.com/en/${path}`);
    }
  });

  it('the sitemap lists the new pages in both languages and no page that moved', () => {
    const urls = sitemap().map((entry) => entry.url);
    for (const path of ['', '/products', '/security', '/contact', '/about']) {
      for (const lang of ['en', 'id']) expect(urls).toContain(`https://efolusi.com/${lang}${path}`);
    }
    expect(urls.some((url) => url.includes('portfolio'))).toBe(false);
  });

  it('every page the header and footer link to exists', () => {
    for (const lang of ['en', 'id']) {
      const chrome = html[`/${lang}`];
      const header = chrome.slice(0, chrome.indexOf('<main'));
      const footer = chrome.slice(chrome.indexOf('<footer'));
      for (const [, href] of `${header}${footer}`.matchAll(/<a\b[^>]*\shref="(\/[^"]*)"/g)) expect(routeExists(href), href).toBe(true);
    }
  });
});

describe('the copy of the redesigned pages', () => {
  const site = readFileSync(new URL('../app/dictionaries/site.mjs', import.meta.url), 'utf8');

  it('writes no em or en dash and no "My Efolusi"', () => {
    expect(site).not.toMatch(/[—–]/);
    expect(site).not.toMatch(/My Efolusi/);
  });

  it('has the same keys in both languages', () => {
    const shape = (value) => (Array.isArray(value) ? value.map(shape) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)])) : typeof value);
    const { lang: _en, other: _eo, otherName: _en2, ...en } = LOCALES.en;
    const { lang: _id, other: _io, otherName: _in2, ...id } = LOCALES.id;
    expect(shape(id)).toEqual(shape(en));
  });
});

describe('no open role is offered', () => {
  /* The careers page listed three roles that were not open, and the home, about and contact pages repeated them:
     people could apply for a job that did not exist. No page, picture, llms.txt line or structured data names a role
     or says one is open while none is. */
  const ROLE_NAMES = /Senior JavaScript Engineer|AI Research Engineer|Product Designer/;
  const OPEN_CLAIMS = /(?<!No )open roles\b|three roles|hiring now|we.re hiring|(?<!tidak ada )posisi (yang )?terbuka|tiga posisi|kami buka sekarang|\b(Yes|Ya): /gi;
  const careersDict = (lang) => getDictionary(lang).careers;

  it('no rendered page names a role or carries a JobPosting', () => {
    for (const [url, page] of Object.entries(html)) {
      expect(page, url).not.toMatch(ROLE_NAMES);
      expect(page, url).not.toContain('JobPosting');
    }
  });

  it.each(['en', 'id'])('no string of the %s copy names a role or says roles are open', (lang) => {
    const all = JSON.stringify(LOCALES[lang]) + JSON.stringify(getDictionary(lang));
    expect(all).not.toMatch(ROLE_NAMES);
    expect(all.match(OPEN_CLAIMS) ?? []).toEqual([]);
  });

  it('the careers picture labels its desks Code, AI and Design, not role titles', async () => {
    const { ART } = await import('../app/lib/site-art.generated.js');
    for (const [lang, words] of [['en', ['Code', 'AI', 'Design']], ['id', ['Kode', 'AI', 'Desain']]]) {
      expect(ART[lang].careers.body, lang).not.toMatch(ROLE_NAMES);
      expect(ART[lang].careers.label, lang).not.toMatch(/open role|posisi terbuka/i);
      for (const word of words) expect(ART[lang].careers.body, `${lang} ${word}`).toContain(`>${word}</text>`);
    }
  });

  it('llms.txt says no role is open, and the sitemap keeps the careers page in both languages', async () => {
    const { GET } = await import('../app/llms.txt/route.js');
    const body = await GET().text();
    expect(body).not.toMatch(ROLE_NAMES);
    expect(body).toContain('- https://efolusi.com/en/careers: what working here is like; no role is open right now\n');
    expect(sitemap().map((entry) => entry.url).filter((url) => url.includes('careers'))).toEqual(['https://efolusi.com/en/careers', 'https://efolusi.com/id/careers']);
  });

  it.each([
    ['en', 'No open roles right now', 'Say hello'],
    ['id', 'Saat ini tidak ada posisi terbuka', 'Sapa kami']
  ])('the careers page (%s) says no role is open and offers a way to say hello', (lang, heading, button) => {
    const page = html[`/${lang}/careers`];
    const at = page.indexOf('id="roles"');
    const block = page.slice(at, page.indexOf('</section>', at));
    expect(block).toContain(`<h2 class="t-h2" id="roles-h">${heading}</h2>`);
    expect(block).toContain(`<a class="btn btn-primary" href="/${lang}/contact">`);
    // what to write about: plain items, not links that look like job posts
    expect(block).not.toMatch(/class="roles/);
    expect([...block.matchAll(/<li\b/g)]).toHaveLength(careersDict(lang).askItems.length);
    expect(block.match(/<a\b/g)).toHaveLength(1);
    // in the page body, the hero and the block each offer the same contact button (the closing band is gone)
    const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
    const buttons = [...main.matchAll(/<a class="btn btn-primary" href="([^"]+)"[^>]*>[\s\S]*?<\/svg>([^<]+)<\/a>/g)].map(([, href, label]) => [href, label]);
    expect(buttons).toEqual([[`/${lang}/contact`, button], [`/${lang}/contact`, button]]);
  });
});

describe('where we are and how we work', () => {
  /* The about page said "Indonesia, distributed team" as the headquarters and the careers page "async across
     timezones": both suggested a team spread over several countries and offices. The company is in Serang, Indonesia,
     and works online. Every page, the art labels and llms.txt say so in the same words, in both languages. */
  const OLD = /distributed|work async|bekerja async|across timezones|tersebar|lintas zona waktu/i;

  it.each([
    ['en', 'Online by default', "We&#x27;re in Indonesia and work online. We care what you ship, not when you&#x27;re online."],
    ['id', 'Bekerja daring', 'Kami di Indonesia dan bekerja daring. Kami peduli apa yang Anda rilis, bukan jam berapa Anda daring.']
  ])('the careers page (%s) names the perk of working online', (lang, title, text) => {
    expect(html[`/${lang}/careers`]).toContain(`>${title}</`);
    expect(html[`/${lang}/careers`]).toContain(text);
  });

  it.each([
    ['en', 'Headquarters', "We&#x27;re in Indonesia and work online."],
    ['id', 'Kantor pusat', 'Kami di Indonesia dan bekerja daring.']
  ])('about and contact (%s) give Serang, Indonesia, and nothing after it', (lang, fact, answer) => {
    const about = html[`/${lang}/about`];
    expect(about.slice(about.indexOf(`>${fact}<`)).match(/Serang, Indonesia(<|$)/)).not.toBeNull();
    expect(html[`/${lang}/contact`]).toContain('>Serang, Indonesia<');
    expect(html[`/${lang}/contact`]).toContain(answer);
  });

  it.each([['en', 'Our team in Indonesia'], ['id', 'Tim kami di Indonesia']])('the about picture (%s) labels the team "%s"', async (lang, label) => {
    const { ART } = await import('../app/lib/site-art.generated.js');
    expect(ART[lang].about.body).toContain(`>${label}</text>`);
  });

  it('no page, picture or llms.txt line calls the team distributed or async', async () => {
    const { ART } = await import('../app/lib/site-art.generated.js');
    const { GET } = await import('../app/llms.txt/route.js');
    for (const [url, page] of Object.entries(html)) expect(page.match(OLD), url).toBeNull();
    for (const lang of ['en', 'id']) expect(JSON.stringify(ART[lang]).match(OLD), lang).toBeNull();
    const body = await GET().text();
    expect(body.match(OLD)).toBeNull();
    expect(body).toContain('- Headquarters: Serang, Indonesia\n');
  });

  it('the Indonesian careers page invites a message in standard words', () => {
    expect(html['/id/careers']).toContain('Kalau Anda suka cara kami bekerja, Anda tetap bisa menulis dan menyapa kami.');
    for (const [url, page] of Object.entries(html)) expect(page.match(/Tulis ke kami|tetap tulis dan sapa/), url).toBeNull();
  });

  it.each(['en', 'id'])('the careers page (%s) keeps the list role on its list of what to tell us', (lang) => {
    // Safari drops the list role of a list styled with list-style:none, so the role is given back by hand.
    expect(html[`/${lang}/careers`]).toContain('<ul class="ask-list" role="list">');
  });
});

describe('the legend of a picture on a phone', () => {
  /* Seen: after the pictures were redrawn as rows, the phone legend still listed the labels in their old order, so it
     read in a different order from the picture. Each legend lists its labels in the order the chips stand, left to
     right. */
  it('lists the labels in the order the chips stand in the picture', () => {
    let legends = 0;
    for (const [url, page] of Object.entries(html)) {
      for (const [, stage] of page.matchAll(/<figure class="stage[^"]*"[^>]*>([\s\S]*?)<\/figure>/g)) {
        const plain = (t) => t.replace(/&amp;/g, '&');
        const items = [...stage.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => plain(m[1]));
        if (!items.length) continue;
        legends++;
        const chips = [...stage.matchAll(/<rect x="([-\d.]+)"[^>]*class="chip"\/><text[^>]*>([^<]*)<\/text>/g)].sort((a, b) => a[1] - b[1]).map((m) => plain(m[2]));
        expect(items, url).toEqual(chips);
      }
    }
    expect(legends).toBeGreaterThanOrEqual(16);
  });
});

describe('the draft legal documents of Efolusi Pay', () => {
  /* The four drafts say "not yet in effect" in their first line. Their pages stay reachable by address, but no search
     engine or AI reader is pointed at them and no page links to one. */
  const DRAFT_LINK = /href="(?:https:\/\/efolusi\.com)?\/(?:en|id)\/(?:dpa|sla|aup|cookie)(?:[#"?])/;

  it('are the dpa, sla, aup and cookie pages', async () => {
    const { LEGAL_DRAFTS } = await import('../app/lib/legal-drafts.js');
    expect(LEGAL_DRAFTS).toEqual(['dpa', 'sla', 'aup', 'cookie']);
  });

  it('stand neither in the sitemap nor in llms.txt; terms, privacy and trust do', async () => {
    const urls = sitemap().map((entry) => entry.url);
    for (const lang of ['en', 'id']) {
      for (const kind of ['dpa', 'sla', 'aup', 'cookie']) expect(urls).not.toContain(`https://efolusi.com/${lang}/${kind}`);
      for (const kind of ['terms', 'privacy', 'trust']) expect(urls).toContain(`https://efolusi.com/${lang}/${kind}`);
    }
    const { GET } = await import('../app/llms.txt/route.js');
    const body = await GET().text();
    expect(body).not.toMatch(/efolusi\.com\/(en|id)\/(dpa|sla|aup|cookie)\b/);
    expect(body).toContain('- https://efolusi.com/en/trust:');
  });

  it('carry noindex, and the documents in effect do not', async () => {
    const { legalMetadata } = await import('../app/lib/page-meta.js');
    for (const lang of ['en', 'id']) {
      for (const kind of ['dpa', 'sla', 'aup', 'cookie']) {
        expect((await legalMetadata(kind, Promise.resolve({ lang }))).robots, `${lang} ${kind}`).toEqual({ index: false, follow: true });
      }
      for (const kind of ['terms', 'privacy', 'trust']) {
        expect((await legalMetadata(kind, Promise.resolve({ lang }))).robots, `${lang} ${kind}`).toBeUndefined();
      }
    }
  });

  it('are linked from no page, and their pages still render their text', () => {
    for (const [url, page] of Object.entries(html)) {
      const own = url.match(/\/(en|id)\/(dpa|sla|aup|cookie)$/);
      // A draft page links its twin in the other language through the language switch; nothing else.
      const links = [...page.matchAll(new RegExp(DRAFT_LINK.source, 'g'))].map((m) => m[0]).filter((m) => !own || !m.includes(`/${own[1] === 'en' ? 'id' : 'en'}/${own[2]}`));
      expect(links, url).toEqual([]);
    }
    expect(text(html['/en/dpa'])).toContain('Draft: pending legal review and not yet in effect.');
    expect(text(html['/id/cookie'])).toContain('Draf: belum ditinjau hukum dan belum berlaku.');
  });

  it.each(['en', 'id'])('keep their place on the security page (%s) as cards marked coming soon, without a link', (lang) => {
    const pay = html[`/${lang}/security`].match(/<section[^>]*id="pay"[\s\S]*?<\/section>/)[0];
    expect(pay.match(/<a class="tier lift"/g)).toHaveLength(1);
    expect(pay.match(/<div class="tier">/g)).toHaveLength(4);
    expect(pay.match(/badge-soon/g)).toHaveLength(4);
  });
});

describe('the product facts on the products page', () => {
  /* Read on 2026-12-24 from each repository's README and release assets, sgnd/homebrew-tap and sgnd/scoop-bucket:
     Homebrew has trady, kongkow and cuwan; Scoop has trady, kongkow and toolips; Cuwan ships no Windows build. */
  const card = (lang, id) => html[`/${lang}/products`].match(new RegExp(`<a class="card pcard" id="${id}"[\\s\\S]*?</a>`))[0];

  it.each([
    ['trady', 'Installs with Homebrew, Scoop or the install script', 'Dipasang dengan Homebrew, Scoop, atau skrip instal'],
    ['kongkow', 'Installs with Homebrew, Scoop or the install script', 'Dipasang dengan Homebrew, Scoop, atau skrip instal'],
    ['toolips', 'Installs with Scoop or the install script', 'Dipasang dengan Scoop atau skrip instal'],
    ['cuwan', 'Installs with Homebrew or the install script', 'Dipasang dengan Homebrew atau skrip instal'],
  ])('%s says how it installs, in both languages', (id, en, idText) => {
    expect(text(card('en', id))).toContain(en);
    expect(text(card('id', id))).toContain(idText);
  });

  /* Zoyya CLI v0.4.0 blocks on Linux, and its own site says so (v0.2.11). Asking the person, macOS and Windows are
     not built yet. */
  it.each([
    ['en', 'See and block which program connects where, on Linux.', 'Ask mode, which asks you, is coming soon, and so are macOS, Windows,'],
    ['id', 'Lihat dan blokir program mana tersambung ke mana, di Linux.', 'Mode ask, yang bertanya kepada Anda, segera hadir, begitu pula macOS, Windows,'],
  ])('zoyya says it blocks on Linux, with Ask mode, macOS and Windows coming soon (%s)', (lang, short, soon) => {
    expect(text(html[`/${lang}`])).toContain(short);
    const products = text(html[`/${lang}/products`]);
    expect(products).toContain('silent-deny');
    expect(products).toContain('block-all');
    expect(products).toContain(soon);
  });

  it('zoyya names Linux alone as its platform, as its release ships only for Linux', () => {
    for (const lang of ['en', 'id']) expect(card(lang, 'zoyya'), lang).toMatch(/<p class="t-label row-8"><svg[^>]*>[\s\S]*?<\/svg>Linux<\/p>/);
  });

  it('shows no install line for a product whose install methods were not read', () => {
    for (const id of ['komando', 'cops', 'zoyya']) expect(text(card('en', id)), id).not.toContain('Installs with');
  });

  it.each([
    ['trady', 'macOS, Linux and Windows', 'macOS, Linux, dan Windows'],
    ['kongkow', 'macOS, Linux and Windows', 'macOS, Linux, dan Windows'],
    ['toolips', 'macOS, Linux and Windows', 'macOS, Linux, dan Windows'],
    ['cuwan', 'macOS and Linux', 'macOS dan Linux'],
    ['zoyya', 'Linux', 'Linux'],
  ])('%s names the systems its release ships for', (id, en, idText) => {
    expect(text(card('en', id))).toContain(en);
    expect(text(card('id', id))).toContain(idText);
  });

  it('describes what is built and calls the rest of the scope "coming soon"', () => {
    const en = text(html['/en/products']);
    expect(en).toContain('Give Trady a long recording and it finds the minutes worth sharing');
    expect(text(html['/en'])).toContain('Cuts long recordings into short captioned clips');
    expect(en).toContain('Clips from YouTube and TikTok, and sharing through Kongkow, are coming soon.');
    expect(en).toContain('publish it to Telegram, Mastodon, Bluesky and a folder.');
    expect(en).toContain('job boards, your feed and your DMs are coming soon.');
    expect(en).toContain('hash files and check TLS, HTTP, DNS and email records');
    expect(en).toContain('More everyday internet tools are coming soon.');
    expect(en).toContain('proves which program it really is. On Linux, rules in one file you can read decide each connection. Strict modes block: silent-deny, and block-all, which goes back to the mode before after 60 seconds unless you confirm.');
    expect(en).not.toMatch(/turns what you say|every network you use/i);
    expect(text(card('en', 'glamor').replace('<a class="card pcard" id="glamor"', ''))).toContain('Mac, iPhone and iPad');
  });
});

describe('the utility heading of the token page', () => {
  /* Seen 2026-12-23: the heading said utility is documented "before it ships" while its lead says it shows up "once
     it's live". The heading now agrees with the lead. */
  it.each([['en', 'Utility, documented when it ships'], ['id', 'Utilitas, didokumentasikan saat dirilis']])('%s', (lang, heading) => {
    expect(html[`/${lang}/token`]).toContain(`id="utility-h">${heading}</h2>`);
    expect(html[`/${lang}/token`]).not.toMatch(/before it ships|sebelum dirilis/);
  });
});

describe('the home hero on a tall window', () => {
  /* Seen at 1440 x 1500: the hero filled the whole window height and its heading started about 600 px down. It fills
     the first screen up to 780 px, as the product sites do, and the next section follows. */
  it('caps its height at 780 px and keeps it automatic on a phone', () => {
    const css = readFileSync(new URL('../app/site.css', import.meta.url), 'utf8');
    expect(css).toContain('.hero{padding-block:72px 96px;min-height:min(calc(100svh - 72px),780px);');
    expect(css).toContain('.hero{min-height:auto;padding-block:40px 64px}');
  });
});

describe('the coloured product logos', () => {
  /* The product cards, rows, chips, chains and the brand page show each product on its box form in its own colour
     (brand/logos, the plan of 2026-12-23: the box where a tile shows); serv has no colour form yet and keeps its
     one-colour mark on the plain tile; Kidstream and Studio have no mark and keep their icon. */
  const boxed = ['komando', 'cops', 'zoyya', 'trady', 'kongkow', 'toolips', 'cuwan', 'meridian', 'glamor', 'design-tokens'];
  const tile = (page, id) => {
    const at = page.indexOf(`class="card pcard" id="${id}"`);
    return page.slice(at, page.indexOf('</svg>', at));
  };

  it.each(['en', 'id'])('every product card with a logo shows its box form in the light and dark colours (%s)', async (lang) => {
    const { BOXES } = await import('../app/lib/site-art.generated.js');
    const page = html[`/${lang}/products`];
    for (const id of boxed) {
      const card = tile(page, id);
      expect(card, id).toContain('<span class="mark box">');
      const [b, k] = BOXES[id].light, [bd, kd] = BOXES[id].dark;
      expect(card, id).toContain(`--b:${b}`);
      expect(card, id).toContain(`--bd:${bd}`);
      if (k) expect(card, id).toContain(`--k:${k};--kd:${kd}`);
    }
    expect(tile(page, 'serv')).toContain('<span class="mark"><svg viewBox="0 0 64 64"');
    for (const id of ['kidstream', 'studio']) expect(tile(page, id)).toContain('<span class="mark"><svg class="i"');
  });

  it('the box form takes its colours from the theme, light and dark, in the stylesheet', () => {
    const css = readFileSync(new URL('../app/site.css', import.meta.url), 'utf8');
    expect(css).toContain('.mbox .p0{fill:var(--b)}.mbox .p1{fill:var(--k)}');
    expect(css).toContain(':root[data-theme="dark"] .mbox .p0{fill:var(--bd)}');
    expect(css).toMatch(/@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\) \.mbox \.p0\{fill:var\(--bd\)\}/);
  });

  it.each(['en', 'id'])('the brand page offers every product logo that has a file, eleven in all (%s)', (lang) => {
    const page = html[`/${lang}/brand`];
    const tiles = [...page.matchAll(/<h3 class="t-h4" id="m-([a-z-]+)"/g)].map((m) => m[1]);
    expect(tiles).toEqual(PRODUCTS.filter((p) => p.mark).map((p) => p.id));
    expect(tiles).toHaveLength(11);
    for (const id of boxed) {
      for (const file of [`${id}-box-light.svg`, `${id}-box-dark.svg`, `${id}-light.svg`, `${id}-dark.svg`]) {
        expect(page, file).toContain(`href="/${file}" download="${file}"`);
        expect(existsSync(new URL(`../public/${file}`, import.meta.url)), file).toBe(true);
      }
    }
    // serv: its mark, and "Coming soon" where the colour files will be
    const serv = page.slice(page.indexOf('id="m-serv"'), page.indexOf('class="card mtile"', page.indexOf('id="m-serv"')));
    expect(serv).toContain('badge badge-soon');
    expect(serv).not.toContain('download=');
    // the line about the four files belongs to a logo that has them
    expect(serv).not.toContain(getDictionary(lang).brand.marksMeta);
    expect(page.split(getDictionary(lang).brand.marksMeta).length - 1).toBe(boxed.length);
    expect(page).not.toMatch(/all eight|kedelapannya/);
  });
});

describe('the low items of the 2026-12-23 sweep', () => {
  it('no heading on any page ends with a full stop, as on the five redesigned pages', () => {
    const found = [];
    for (const [url, markup] of Object.entries(html)) {
      for (const [, , inner] of markup.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/g)) {
        const words = text(inner).trim();
        if (words.endsWith('.')) found.push(`${url}: ${words}`);
      }
    }
    expect(found).toEqual([]);
  });

  it.each(['en', 'id'])('the careers card on review shows a review icon, not the generic sparkles (%s)', (lang) => {
    const perk = getDictionary(lang).careers.perks[2];
    expect(perk[0]).toBe('git-pull-request');
    expect(JSON.stringify(getDictionary(lang).careers)).not.toContain('sparkles');
    expect(html[`/${lang}/careers`]).toContain('M13 6h3a2 2 0 0 1 2 2v7');
  });

  it('the Indonesian pages call the owl one name, logo burung hantu, and say daring', () => {
    const id = JSON.stringify(getDictionary('id'));
    expect(id).not.toMatch(/\b[Oo]wl\b/);
    expect(id).not.toMatch(/Anda online/);
    for (const page of ['/id/brand', '/id/careers', '/id/token']) expect(text(html[page]), page).not.toMatch(/\bowl\b/i);
    expect(text(html['/id/brand'])).toContain('Logo burung hantu');
  });

  it.each([['en', 'App'], ['id', 'Aplikasi']])('the Products column of the footer lists all five groups, the app too (%s)', (lang, name) => {
    const [, links] = LOCALES[lang].footer.cols[0];
    expect(links.map(([, href]) => href)).toEqual(['security', 'content', 'experiments', 'app', 'blocks'].map((g) => `products.html#${g}`));
    expect(links[3][0]).toBe(name);
    expect(html[`/${lang}`]).toContain(`href="/${lang}/products#app"`);
  });

  it('Cuwan names the exchanges its README names: Binance spot and USD-M futures, the Hyperliquid testnet', () => {
    expect(LOCALES.en.p.cuwan.long).toContain('Binance spot and USD-M futures, live or on the testnet, and on the Hyperliquid testnet');
    expect(LOCALES.en.p.cuwan.long).toContain('Hyperliquid mainnet is coming soon.');
    expect(LOCALES.id.p.cuwan.long).toContain('Binance spot dan USD-M futures');
    expect(LOCALES.id.p.cuwan.long).toContain('Mainnet Hyperliquid segera hadir.');
    expect(JSON.stringify(LOCALES)).not.toMatch(/on crypto exchanges|di bursa kripto/);
  });
});

describe.each(['en', 'id'])('the products page groups and platform icons (%s)', (lang) => {
  const page = () => html[`/${lang}/products`];
  const section = (id) => page().match(new RegExp(`<section class="sec[^"]*" id="${id}"[\\s\\S]*?</section>`))?.[0] ?? '';

  it('gives Experiments and App each a section and band of their own, alternating plain and sunken', () => {
    for (const g of ['experiments', 'app']) expect(section(g), g).toContain(`<h2 id="${g}-h" class="t-h2 t-h2-s">`);
    expect(section('experiments')).not.toContain('id="app"');
    expect(section('experiments')).toContain('id="cuwan"');
    expect(section('app')).toContain('id="kidstream"');
    const bands = [...page().matchAll(/<section class="(sec[^"]*)" id="(security|content|experiments|app|blocks)"/g)].map(([, c, id]) => [id, c]);
    expect(bands).toEqual([['security', 'sec'], ['content', 'sec sunken'], ['experiments', 'sec'], ['app', 'sec sunken'], ['blocks', 'sec']]);
  });

  // Expected icon per platform line, written by hand from what the line says: desktop systems a monitor, phones and
  // tablets a phone, the web a globe, source or a framework code, a data format a file, two design systems layers.
  const ICON = { komando: 'monitor', cops: 'monitor', zoyya: 'monitor', trady: 'monitor', kongkow: 'monitor', toolips: 'monitor', cuwan: 'monitor', serv: 'code', kidstream: 'smartphone', meridian: 'globe', glamor: 'code', 'design-tokens': 'file-text', studio: 'layers' };
  it.each(Object.entries(ICON))('%s shows the %s icon beside its platform line', async (id, name) => {
    const { Icon } = await import('../app/components/SiteParts.jsx');
    const card = page().match(new RegExp(`class="card pcard" id="${id}"[\\s\\S]*?class="foot`))[0];
    const line = card.match(/<p class="t-label row-8">([\s\S]*?)<\/p>/)[1];
    expect(line).toContain(renderToStaticMarkup(<Icon name={name} size={16} />));
    expect(line).toContain(LOCALES[lang].p[id].plat.replace(/&/g, '&amp;'));
  });
});

describe.each(['en', 'id'])('the home page product lines with the chains switched off (%s)', (lang) => {
  it('renders no chain, no caption with its badge and no empty box in either line card', async () => {
    const { SHOW_CHAINS } = await import('../app/dictionaries/site.mjs');
    expect(SHOW_CHAINS).toBe(false);
    const lines = html[`/${lang}`].match(/<section class="sec" id="lines"[\s\S]*?<\/section>/)[0];
    expect(lines).not.toContain('data-diagram="chain"');
    expect(lines).not.toContain('chain-foot');
    expect(text(lines)).not.toContain(LOCALES[lang].home.together);
    for (const g of ['security', 'content']) {
      const card = lines.match(new RegExp(`<article class="card line" id="${g}">([\\s\\S]*?)</article>`))[1];
      expect(card).toMatch(/<div class="plist">[\s\S]*<\/div>$/);
    }
  });

  it('keeps the chain component: switched on it draws the three products and their verbs', async () => {
    const { Chain } = await import('../app/components/SiteParts.jsx');
    const markup = renderToStaticMarkup(<Chain list={LOCALES[lang].home.chains.security} t={LOCALES[lang]} />);
    expect(markup).toContain('data-diagram="chain"');
    for (const name of ['Cops', 'Komando', 'Zoyya']) expect(markup).toContain(`<b>${name}</b>`);
  });
});

describe.each(['en', 'id'])('the sections reworked on 2026-12-25 (%s)', (lang) => {
  const sec = (path, id) => html[`/${lang}${path}`].match(new RegExp(`<section class="[^"]*" id="${id}"[\\s\\S]*?</section>`))[0];

  it('gives the price steps a section of their own, before Platform, as three cards in their real order', () => {
    const page = html[`/${lang}/products`];
    expect(page.indexOf('id="pricing"')).toBeLessThan(page.indexOf('id="platform"'));
    const pricing = sec('/products', 'pricing');
    expect(pricing).toContain('<h2 id="pricing-h" class="t-h2 t-h2-s">');
    expect([...pricing.matchAll(/class="card step3"/g)]).toHaveLength(3);
    expect(text(pricing).indexOf(LOCALES[lang].home.tiers[0][1])).toBeLessThan(text(pricing).indexOf(LOCALES[lang].home.tiers[2][1]));
  });

  it('shows Platform as two cards whose actions are buttons, and no second heading style', () => {
    const platform = sec('/products', 'platform');
    expect([...platform.matchAll(/class="card plat-card"/g)]).toHaveLength(2);
    expect([...platform.matchAll(/<a class="btn btn-secondary"/g)]).toHaveLength(2);
    expect(platform).not.toContain('t-h3');
  });

  it.each([['/contact', 'faq'], ['/token', 'faq'], ['/token', 'address'], ['/token', 'buyback'], ['/about', 'company']])('%s #%s puts its title above its list, not beside it', (path, id) => {
    const s = sec(path, id);
    expect(s).not.toContain('split');
    expect(s).toContain('class="sec-head"');
  });

  it.each(['/contact'])('says on "%s" that the team reads every message', (path) => {
    const line = lang === 'en' ? 'Our team reads every message.' : 'Tim kami membaca setiap pesan.';
    expect(text(html[`/${lang}${path}`])).toContain(line);
  });

  it('keeps the footer to one short line that names both holders and links the terms section', () => {
    const foot = html[`/${lang}`].match(/<div class="foot-bottom"><p class="t-small">([\s\S]*?)<\/p>/)[1];
    expect(text(foot)).toContain(lang === 'en' ? 'Command lines © Sugeng Agung Suganda.' : 'Command line © Sugeng Agung Suganda.');
    expect(foot).toContain(`href="/${lang}/terms#licences"`);
    expect(text(html[`/${lang}/terms`])).toContain(lang === 'en' ? 'The Efolusi name and the owl belong to PT Efolusi Dunia Teknologi.' : 'Nama Efolusi dan logo burung hantu adalah milik PT Efolusi Dunia Teknologi.');
  });
});

describe('the stacked sections run the full content width (2026-12-25, round 2)', () => {
  const site = readFileSync(new URL('../app/site.css', import.meta.url), 'utf8');
  const rest = readFileSync(new URL('../app/rest.css', import.meta.url), 'utf8');

  it('caps no FAQ, fact list or buyback card at 792 px; the text inside keeps a reading measure', () => {
    expect(site).not.toMatch(/\.faq[^{]*\{max-width:792px\}/);
    expect(site).not.toMatch(/\.facts\.sec-body[^{]*\{max-width/);
    expect(site).toContain('.faq details p{padding-bottom:24px;max-width:720px}');
    expect(site).toContain('.facts dd{padding-inline-end:max(0px,calc(100% - 72ch))}');
  });

  it('sets the buyback meters and wallets side by side above 760 px', () => {
    expect(rest).toMatch(/@media \(min-width:761px\)\{\s*\.card\.bb\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
  });

  it.each(['en', 'id'])('draws the one product of the App group as the same box as a card of the other groups (%s)', (lang) => {
    const section = (id) => html[`/${lang}/products`].match(new RegExp(`<section class="sec[^"]*" id="${id}"[\\s\\S]*?</section>`))[0];
    expect(PRODUCTS.filter((p) => p.group === 'app').map((p) => p.id)).toEqual(['kidstream']);
    for (const id of ['security', 'app']) expect(section(id), id).toContain('class="pgrid span-4"');
    expect(section('app').match(/class="card pcard" id="[^"]+"/g)).toEqual(['class="card pcard" id="kidstream"']);
  });

  it('gives no product card a full row or a layout of its own above the phone width', () => {
    const wide = site.replace(/@media \(max-width:760px\)\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    const rules = [...wide.matchAll(/([^{}]*\.pcard[^{}]*)\{([^{}]*)\}/g)];
    expect(rules.length).toBeGreaterThan(0);
    for (const [, selector, body] of rules) expect(body, selector.trim()).not.toMatch(/grid-column:1\/-1|grid-template|grid-row/);
    expect(site).not.toContain('.span-12');
  });
});

describe('the status table on a phone', () => {
  it('stacks each service as a block under 760 px, so it fits at 320 px', () => {
    const site = readFileSync(new URL('../app/site.css', import.meta.url), 'utf8');
    for (const lang of ['en', 'id']) expect(html[`/${lang}/security`]).toContain('<table class="table status-table" role="table">');
    expect(site).toContain('.status-table tbody,.status-table tr,.status-table tbody th,.status-table td{display:block}');
    expect(site).toContain('.status-table td a{overflow-wrap:anywhere}');
  });

  /* display:block takes the table meaning away in some screen readers, and with it the hidden column headers. */
  it.each(['en', 'id'])('names every part of the table with its role, so the stacked rows keep their headers (%s)', (lang) => {
    const table = html[`/${lang}/security`].match(/<table class="table status-table"[\s\S]*?<\/table>/)[0];
    const roles = { thead: 'rowgroup', tbody: 'rowgroup', tr: 'row', td: 'cell' };
    for (const [tag, attributes] of [...table.matchAll(/<(thead|tbody|tr|th|td)\b([^>]*)>/g)].map((m) => [m[1], m[2]])) {
      const role = tag === 'th' ? (attributes.includes('scope="col"') ? 'columnheader' : 'rowheader') : roles[tag];
      expect(attributes, `<${tag}${attributes}>`).toContain(`role="${role}"`);
    }
    for (const role of ['rowgroup', 'row', 'columnheader', 'rowheader', 'cell']) expect(table).toContain(`role="${role}"`);
  });
});

describe('the ways to write to Efolusi, in the footer (variant B)', () => {
  const ROUTES = {
    en: [['Partnership', 'mailto:hi@efolusi.com?subject=Partnership', 'hi@efolusi.com'], ['Press', '/en/about#press', 'Open the press kit'], ['A product question', '/en/products', 'Find your product'], ['A security report', 'mailto:security@efolusi.com', 'security@efolusi.com']],
    id: [['Kemitraan', 'mailto:hi@efolusi.com?subject=Kemitraan', 'hi@efolusi.com'], ['Pers', '/id/about#press', 'Buka kit pers'], ['Pertanyaan soal produk', '/id/products', 'Cari produk Anda'], ['Laporan keamanan', 'mailto:security@efolusi.com', 'security@efolusi.com']]
  };

  it.each(Object.keys(PAGES))('every page ends with the four routes in its footer, in both languages: %s', (path) => {
    for (const lang of ['en', 'id']) {
      const page = html[`/${lang}${path}`];
      const foot = page.slice(page.indexOf('<footer'));
      const row = foot.slice(foot.indexOf('class="foot-routes"'), foot.indexOf('class="foot-top"'));
      expect(row, `${lang}${path}`).toContain(`id="foot-routes-h">${lang === 'en' ? 'Write to Efolusi' : 'Tulis ke Efolusi'}</h2>`);
      const items = [...row.matchAll(/<li class="foot-route"><span[\s\S]*?<\/span><b>([^<]+)<\/b><a class="link" href="([^"]+)"[^>]*>[\s\S]*?<\/svg>([^<]+)<\/a><\/li>/g)].map((m) => m.slice(1));
      expect(items, `${lang}${path}`).toEqual(ROUTES[lang]);
      // no icon twice in a route: the security tile has the shield, its link the mail icon
      for (const li of row.match(/<li class="foot-route">[\s\S]*?<\/li>/g)) {
        const [tile, link] = li.match(/<svg[\s\S]*?<\/svg>/g);
        expect(tile.replace(/width="\d+" height="\d+"/, '')).not.toBe(link.replace(/width="\d+" height="\d+"/, ''));
      }
      // the picture beside the routes is the about picture, named, with its legend
      expect(row).toMatch(/<svg class="art art-about"[^>]*role="img"/);
    }
  });

  it.each(Object.keys(PAGES))('no page has the closing contact band any more: %s', (path) => {
    for (const lang of ['en', 'id']) {
      const page = html[`/${lang}${path}`];
      expect(page, `${lang}${path}`).not.toContain('class="close"');
      expect(page).not.toContain('id="close-h"');
      expect(page).not.toContain('logo-owl-480.webp" width="240" height="240" alt="Efolusi"');
    }
  });

  /* The rules of app/chrome.css in file order: [media or '', selector, declarations]. */
  const cssRules = (css) => {
    const out = [];
    const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
    let i = 0;
    const block = (media) => {
      while (i < src.length) {
        const open = src.indexOf('{', i);
        const close = src.indexOf('}', i);
        if (close !== -1 && (open === -1 || close < open)) { i = close + 1; return; }
        if (open === -1) { i = src.length; return; }
        const head = src.slice(i, open).trim();
        i = open + 1;
        if (head.startsWith('@media')) { block(head.slice(6).trim()); continue; }
        if (head.startsWith('@')) { let depth = 1; while (depth && i < src.length) { if (src[i] === '{') depth++; if (src[i] === '}') depth--; i++; } continue; }
        const end = src.indexOf('}', i);
        out.push([media, head, src.slice(i, end)]);
        i = end + 1;
      }
    };
    block('');
    return out;
  };
  const chrome = readFileSync('app/chrome.css', 'utf8');
  const rules = cssRules(chrome);
  const inMedia = (media, sel) => rules.find(([m, s]) => m === media && s === sel)?.[2] ?? '';
  /* The value of one property on one selector at a window width: the last rule (in file order) whose media matches. */
  const matches = (media, width) => !media || media.split(' and ').every((q) => {
    const m = q.match(/\((min|max)-width:(\d+)px\)/);
    if (!m) return false;
    return m[1] === 'min' ? width >= Number(m[2]) : width <= Number(m[2]);
  });
  const winning = (width, sel, prop) => {
    let value;
    for (const [m, s, d] of rules) {
      if (!s.split(',').map((x) => x.trim()).includes(sel) || !matches(m, width)) continue;
      const hit = d.split(';').find((x) => x.startsWith(prop + ':'));
      if (hit) value = hit.slice(prop.length + 1);
    }
    return value;
  };

  it('puts every footer media override after its base rule, so the override wins', () => {
    rules.forEach(([media, sel], at) => {
      if (!media || !/foot|socials/.test(sel)) return;
      const base = rules.findIndex(([m, s]) => !m && s === sel);
      if (base !== -1) expect(base, `${sel} in ${media}`).toBeLessThan(at);
    });
  });

  it('the footer routes keep an address on one line, 44 px tall, and the picture\'s shadow small', () => {
    expect(inMedia('', '.foot-route .link')).toMatch(/min-height:44px[^}]*white-space:nowrap/);
    expect(inMedia('', '.foot-art .stage')).toContain('box-shadow:var(--shadow-sm)');
    expect(inMedia('', '.foot-route')).toContain('grid-template-rows:subgrid');
    expect(inMedia('', '.foot-route .disc-s svg')).toBe('width:18px;height:18px');
    // one row of four from 1240 px; two equal columns below, text left-aligned; one column on a phone
    expect(inMedia('', '.foot-route-list')).toContain('grid-template-columns:repeat(4,max-content)');
    expect(inMedia('(max-width:1239px)', '.foot-route-list')).toBe('grid-template-columns:repeat(2,minmax(max-content,1fr));column-gap:32px');
    expect(inMedia('(min-width:761px) and (max-width:899px)', '.foot-bottom')).toBe('flex-direction:column;gap:28px');
    expect(inMedia('(min-width:761px) and (max-width:899px)', '.foot-end')).toBe('flex-wrap:nowrap');
    expect(inMedia('(max-width:760px)', '.foot-route-list')).toBe('grid-template-columns:minmax(0,1fr)');
    // from 761 to 1239 px the routes stand alone, two by two, and the picture is left out
    expect(inMedia('(min-width:761px) and (max-width:1239px)', '.foot-routes')).toBe('grid-template-columns:minmax(0,1fr)');
    expect(inMedia('(min-width:761px) and (max-width:1239px)', '.foot-art')).toBe('display:none');
    // the rule that wins at each width (the last one whose media matches) sets the routes' columns
    for (const [width, cols] of [[1440, 'repeat(4,max-content)'], [1239, 'repeat(4,minmax(max-content,1fr))'], [1024, 'repeat(4,minmax(max-content,1fr))'], [1010, 'repeat(4,minmax(max-content,1fr))'], [1009, 'repeat(2,minmax(max-content,1fr))'], [800, 'repeat(2,minmax(max-content,1fr))'], [761, 'repeat(2,minmax(max-content,1fr))'], [390, 'minmax(0,1fr)']]) {
      expect(winning(width, '.foot-route-list', 'grid-template-columns'), `${width}`).toBe(cols);
    }
    // footer column links: hit area <= row pitch (>= 24 px) above the phone; 44 px boxes with no gap on a phone
    const lineHeight = Number(inMedia('', '.foot-col a').match(/line-height:([\d.]+)/)[1]) * 14;
    const gap = Number(inMedia('', '.foot-col').match(/gap:(\d+)px/)[1]);
    const pad = Number(inMedia('(min-width:761px)', '.foot-col a').match(/padding-block:([\d.]+)px;margin-block:-\1px/)[1]);
    expect(lineHeight + gap).toBeGreaterThanOrEqual(24);
    expect(lineHeight + 2 * pad).toBeLessThanOrEqual(lineHeight + gap + 0.001);
    expect(inMedia('(max-width:760px)', '.foot-col')).toContain('gap:0');
    expect(inMedia('(max-width:760px)', '.foot-col a,.foot-bottom a,.logo')).toContain('min-height:44px');
  });

  it('keeps the footer compact between phone and desktop: one-line links at 1024, 44 px bottom targets, a picture of at most 280 px', () => {
    // 1024 lies in 761 to 1239, after the base rules: the link columns take their own width and their links never wrap
    const mid = '(min-width:761px) and (max-width:1239px)';
    // the brand takes its own row and the four link columns are equal, never narrower than their longest link
    for (const width of [1024, 800]) {
      expect(winning(width, '.foot-top', 'grid-template-columns'), `${width}`).toBe('repeat(4,minmax(max-content,1fr))');
      expect(winning(width, '.foot-brand', 'grid-column'), `${width}`).toBe('1/-1');
      expect(winning(width, '.foot-col', 'grid-column'), `${width}`).toBe('auto');
    }
    expect(winning(1440, '.foot-top', 'grid-template-columns')).toBe('repeat(12,minmax(0,1fr))');
    expect(inMedia(mid, '.foot-col a')).toBe('white-space:nowrap');
    // bottom row: line + 2 x padding >= 44 (cookie settings and service status 21 px, "Who holds what" 17 px)
    const end = Number(inMedia('(min-width:761px)', '.foot-end > a,.foot-end > button').match(/padding-block:([\d.]+)px/)[1]);
    const holder = Number(inMedia('(min-width:761px)', '.foot-bottom p > .link').match(/padding-block:([\d.]+)px/)[1]);
    expect(21 + 2 * end).toBeGreaterThanOrEqual(44);
    expect(17 + 2 * holder).toBeGreaterThanOrEqual(44);
    // the picture: at most 280 px wherever it shows beside the routes (1240 px and up; left out at 1024)
    expect(inMedia('(min-width:761px)', '.foot-art')).toBe('max-width:280px');
    expect(inMedia('(min-width:1240px)', '.foot-art .art')).toBe('max-height:104px');
  });

  it('the old band and its switches leave no trace in the code', () => {
    const site = readFileSync('app/site.css', 'utf8');
    expect(site).not.toMatch(/\.close\b|\.owl-stage|\.sec-head\.center/);
    for (const file of ['app/components/SiteParts.jsx', 'app/components/SiteFooter.jsx', 'app/dictionaries/site.mjs']) {
      expect(readFileSync(file, 'utf8')).not.toMatch(/EFOLUSI_CLOSE_|export function Close\b|closeH|closeLead/);
    }
  });
});

describe('a stacked split keeps the section spacing (seen 2026-12-26: the contact inbox heading touched the form card)', () => {
  const site = readFileSync('app/site.css', 'utf8');
  const block = (head) => { const at = site.indexOf(head); return site.slice(at, site.indexOf('\n}', at)); };

  it('761 to 1080 px: the second block of a split stands --head-gap (48 px) below the first', () => {
    expect(block('@media (max-width:1080px) and (min-width:761px){')).toContain('.split>*+[class*="col-"]{margin-top:var(--head-gap)}');
  });

  it('760 px and down: the row gap plus the margin make --head-gap (32 px)', () => {
    const phone = block('@media (max-width:760px){\n  :root{--sec:64px;--head-gap:32px');
    expect(phone).toContain('.split,.feats');
    expect(phone).toContain('row-gap:16px');
    expect(phone).toContain('.split>*+[class*="col-"]{margin-top:calc(var(--head-gap) - 16px)}');
  });

  it('rest.css sets no margin of its own on a split\'s card, so careers uses the one rule', () => {
    expect(readFileSync('app/rest.css', 'utf8')).not.toMatch(/\.split\s*>\s*\.card\s*\{[^}]*margin/);
  });

  it.each([['en', '/careers', 'roles'], ['id', '/careers', 'roles']])('%s%s #%s: its card is a col- block after the copy, so the stacked-split rule gives it the gap', (lang, path, id) => {
    const page = html[`/${lang}${path}`];
    const at = page.indexOf(`id="${id}"`);
    const sec = page.slice(at, page.indexOf('</section>', at));
    expect(sec).toMatch(/class="[^"]*split[^"]*"><div class="s-copy[^"]*">[\s\S]*?<\/div><div class="card[^"]*col-7-6">/);
  });

  it.each(['en', 'id'])('the contact page (%s) puts the inbox list in the second column block of its split', (lang) => {
    const page = html[`/${lang}/contact`];
    const at = page.indexOf('id="write"');
    expect(page.slice(at, page.indexOf('</section>', at))).toMatch(/<div class="wrap split ai-start"><div class="card col-1-7">[\s\S]*<\/div><div class="col-9-4"><h2 class="t-h3">/);
  });

  it.each(['en', 'id'])('the token page (%s) puts the allocations under their title, not beside it', (lang) => {
    const page = html[`/${lang}/token`];
    const at = page.indexOf('id="supply"');
    const sec = page.slice(at, page.indexOf('</section>', at));
    expect(sec).not.toContain('split');
    expect(sec).toMatch(/<div class="wrap"><div class="sec-head"[^>]*><h2 [\s\S]*?<\/div><div class="card alloc sec-body">/);
  });
});

describe('a button that follows running text stands at least --space-4 below its last line (Meridian spacing rule)', () => {
  const site = readFileSync('app/site.css', 'utf8');
  const spacing = readFileSync('node_modules/@efolusi/meridian/tokens/spacing.css', 'utf8');
  const token = (name) => Number(spacing.match(new RegExp(`${name}:\\s*(\\d+)px`))?.[1]);
  // The px of one declaration in the rule with exactly this selector: a length, or a spacing token.
  const px = (selector, property) => {
    const rule = site.match(new RegExp(`(?:^|\\n)${selector.replace(/[.>]/g, '\\$&')}\\{([^}]*)\\}`))?.[1];
    const value = rule?.match(new RegExp(`(?:^|;)${property}:([^;]+)`))?.[1];
    return value?.startsWith('var(') ? token(value.slice(4, -1)) : Number(value?.match(/^(\d+)px$/)?.[1]);
  };

  it('the platform cards: the card gap plus the margin under the text', () => {
    expect(px('.step3,.plat-card', 'gap') + px('.plat-card>p', 'margin-bottom')).toBeGreaterThanOrEqual(token('--space-4'));
  });

  it('the profile links under a person\'s role', () => {
    expect(px('.person .socials', 'margin-top')).toBeGreaterThanOrEqual(token('--space-4'));
  });
});

describe('the icon tile of a group heading is centred on the first line of its title', () => {
  const site = readFileSync(new URL('../app/site.css', import.meta.url), 'utf8');

  it('is 40 px with a 20 px icon, starts at the top and is centred on the title line box', () => {
    expect(site).toContain('.group-title{display:flex;align-items:flex-start;');
    expect(site).toContain('.group-title .disc{width:40px;height:40px;border-radius:12px;margin-top:calc(var(--text-4xl) * 1.1 / 2 - 20px)}');
    expect(site).toContain('.group-title .disc svg{width:var(--icon-lg);height:var(--icon-lg)}');
  });

  it.each(['en', 'id'])('uses that heading on the products page, the tile before the title (%s)', (lang) => {
    expect(html[`/${lang}/products`]).toMatch(/<div class="group-title"><span class="disc">[\s\S]*?<\/span><div><h2 /);
  });
});

describe('detail rules of the design system', () => {
  it('a header has at most one download control, none in its nav beside it, and a GitHub control is the icon alone', () => {
    const headers = Object.values(html).map((page) => /<header[\s\S]*?<\/header>/.exec(page)?.[0]).filter(Boolean);
    expect(headers.length).toBeGreaterThan(0);
    const downloads = (part) => (part.match(/<a\b[\s\S]*?<\/a>/g) ?? []).filter((link) => /download|unduh/i.test(link));
    for (const header of headers) {
      const nav = (header.match(/<nav\b[\s\S]*?<\/nav>/g) ?? []).join('');
      // The whole bar of tools: Meridian's header tools, from their row to the menu button.
      const actions = /<div[^>]*data-slot="header-tools"[\s\S]*?ef-site-header__menu/.exec(header)[0];
      expect(/<a\b[^>]*ef-header-tools__primary[^>]*>/.exec(actions)[0]).toMatch(/href="[^"]*\/contact"/);
      expect(downloads(actions).length).toBeLessThanOrEqual(1);
      if (downloads(actions).length) expect(downloads(nav)).toEqual([]);
      expect(header).not.toMatch(/>\s*(Install|Pasang)\b/);
      for (const link of header.match(/<a\b[\s\S]*?<\/a>/g) ?? []) {
        // the tooltip is not a word on the control
        if (link.includes('github.com')) expect(link.replace(/<span class="ef-header-tools__tip"[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]*>/g, '').trim()).toBe('');
      }
    }
  });

  it('no strip of words moves on its own', () => {
    for (const page of Object.values(html)) expect(page).not.toMatch(/<marquee|class="[^"]*(marquee|ticker)/);
    const css = ['app/site.css', 'app/rest.css', 'app/chrome.css'].map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(css).not.toMatch(/marquee|ticker|@keyframes[^{]*\{(?:[^{}]*\{[^{}]*translate(X|3d)\()/);
  });

  it('a focused field shows one line: the ring of base.css, with the field\'s own border transparent', () => {
    const css = ['app/site.css', 'app/rest.css', 'app/chrome.css'].map((f) => readFileSync(f, 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = css.match(/[^{}]+\{[^{}]*\}/g).map((r) => r.trim());
    const focused = rules.filter((r) => /(\.field|\.news|input|textarea|select)[^{]*:focus/.test(r.split('{')[0]));
    const only = '.field input:focus-visible,.field textarea:focus-visible{border-color:transparent}';
    expect(focused).toEqual([only]);
    // the same specificity as the error border, so it has to come later to win
    expect(css.indexOf(only)).toBeGreaterThan(css.indexOf('.field input[aria-invalid="true"]'));
  });

  it('the sticky header has an opaque ground of the page surface, with no blur', () => {
    // Meridian's SiteHeader draws the ground; the site's own rules for the header add none over it.
    const part = readFileSync('node_modules/@efolusi/meridian/marketing/SiteHeader.css', 'utf8');
    expect(part).toMatch(/\.ef-site-header\{position:sticky;[^}]*background:var\(--surface-page\)/);
    const css = ['app/site.css', 'app/rest.css', 'app/chrome.css'].map((f) => readFileSync(f, 'utf8')).join('\n');
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+\{[^{}]*\}/g);
    const header = rules.filter((r) => /\.(ef-)?site-header(?![-\w])/.test(r.split('{')[0]));
    for (const rule of header) expect(rule).not.toMatch(/backdrop-filter|background/);
  });
});
