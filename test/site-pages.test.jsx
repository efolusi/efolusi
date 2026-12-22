import { existsSync, readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

/* The five redesigned pages, rendered in both languages: every product with its mark, its newest tag or "Coming soon"
   and its link; every link on a page lands on a page or an anchor that exists; one h1 and no skipped heading level;
   and the routes that moved answer with a permanent redirect. */

const RELEASES = { komando: 'v0.33.0', cops: 'v1.0.0-rc.2', meridian: 'v2.16.0' };
vi.hoisted(() => {
  process.env.EFOLUSI_RELEASES = JSON.stringify({ komando: 'v0.33.0', cops: 'v1.0.0-rc.2', meridian: 'v2.16.0' });
});
const route = vi.hoisted(() => ({ pathname: '/en' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('next/server', () => ({ connection: async () => undefined }));
vi.mock('../app/components/SitePage.jsx', async () => {
  const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');
  const { default: SiteFooter } = await import('../app/components/SiteFooter.jsx');
  return { default: ({ lang, children }) => <><SiteHeader lang={lang} /><main id="main">{children}</main><SiteFooter lang={lang} /></> };
});

const { LOCALES, PRODUCTS } = await import('../app/dictionaries/site.mjs');
const PAGES = {
  '': (await import('../app/[lang]/page.js')).default,
  '/products': (await import('../app/[lang]/products/page.js')).default,
  '/about': (await import('../app/[lang]/about/page.js')).default,
  '/security': (await import('../app/[lang]/security/page.js')).default,
  '/contact': (await import('../app/[lang]/contact/page.js')).default
};
const { default: nextConfig } = await import('../next.config.mjs');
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
  if (clean === '/.well-known/security.txt') return existsSync(new URL('../public/.well-known/security.txt', import.meta.url));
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
      if (!routeExists(href)) broken.push(href);
      const [path, anchor] = href.split('#');
      if (anchor && html[path] && !ids(html[path]).has(anchor)) broken.push(href);
    }
    expect(broken).toEqual([]);
  });

  it('every picture and control has a name', () => {
    const page = html[url];
    for (const [tag] of page.matchAll(/<img\b[^>]*>/g)) expect(tag).toMatch(/\salt="/);
    for (const [tag] of page.matchAll(/<svg class="art[^"]*"[^>]*>/g)) expect(tag).toMatch(/role="img" aria-label="[^"]{20,}"/);
    for (const [whole, attrs, inner] of page.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      expect(/aria-label="[^"]+"/.test(attrs) || text(inner).trim().length > 0, whole.slice(0, 120)).toBe(true);
    }
  });

  it('says nothing is "planned", "early" or "in testing"', () => {
    expect(text(html[url])).not.toMatch(/\b(planned|early access|in testing|beta)\b|direncanakan|uji coba/i);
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

  it('keep the old unprefixed pages on their English page', async () => {
    const redirects = await nextConfig.redirects();
    for (const path of ['about', 'careers', 'token', 'brand', 'privacy', 'terms']) {
      expect(redirects).toContainEqual({ source: `/${path}`, destination: `/en/${path}`, permanent: true });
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
    const { lang: _en, other: _eo, otherLabel: _el, otherName: _en2, ...en } = LOCALES.en;
    const { lang: _id, other: _io, otherLabel: _il, otherName: _in2, ...id } = LOCALES.id;
    expect(shape(id)).toEqual(shape(en));
  });
});
