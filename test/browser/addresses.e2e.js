import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// The answer of each kind of address on the built site (SITE_URL, the OpenNext Worker preview, `pnpm preview`): the
// same Worker, next.config redirects and middleware matcher as production, so it sees what middleware.test.js cannot
// (a redirect of next.config running first, a route middleware never reaches). CI runs it on every pull request.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const ask = (path, headers = { 'cf-ipcountry': 'ID', 'accept-language': 'id-ID' }) => fetch(`${SITE}${path}`, { redirect: 'manual', headers });
const where = (res) => {
  const location = res.headers.get('location');
  if (!location) return null;
  const url = new URL(location, SITE);
  return `${url.pathname}${url.search}`;
};

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

describe('each kind of address', () => {
  it('root: a guessed 307, kept by no shared cache', async () => {
    const res = await ask('/');
    expect(res.status).toBe(307);
    expect(where(res)).toBe('/id');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    const en = await ask('/', { 'cf-ipcountry': 'ID', cookie: 'lang=en' });
    expect(where(en)).toBe('/en');
  });

  it.each([
    ['an old page address', '/products', '/en/products'],
    ['an old page address once listed in next.config', '/about', '/en/about'],
    ['a nested old address', '/newsletter/confirmed', '/en/newsletter/confirmed'],
    ['an old address with a query', '/token?ref=mail&x=1%202', '/en/token?ref=mail&x=1%202'],
    ['the renamed portfolio page', '/portfolio', '/en/products']
  ])('%s: a permanent 308 to /en', async (_, path, target) => {
    const res = await ask(path);
    expect(res.status, path).toBe(308);
    // The query is compared by its decoded entries: the Worker hands middleware a URL whose query is already
    // normalised (%20 arrives as +), and both mean a space in a query.
    const [got, want] = [where(res), target].map((u) => new URL(u, SITE));
    expect(got.pathname, path).toBe(want.pathname);
    expect([...got.searchParams], path).toEqual([...want.searchParams]);
  });

  it.each(['/en', '/id', '/en/products', '/id/products', '/id/newsletter/confirmed'])('a prefixed address %s: 200, no redirect', async (path) => {
    const res = await ask(path, { 'accept-language': 'en-US', 'cf-ipcountry': 'US' });
    expect(res.status, path).toBe(200);
    expect(res.headers.get('location'), path).toBeNull();
  });

  it.each(['/favicon.ico', '/apple-touch-icon.png', '/efolusi/logo-owl-240.png', '/komando.svg', '/zoyya-box-light.svg', '/sitemap.xml', '/robots.txt', '/llms.txt', '/healthz'])(
    'a static file, a brand file or a route of its own, %s: 200, no redirect',
    async (path) => {
      const res = await ask(path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('location'), path).toBeNull();
    }
  );

  it('an api route answers itself, never a redirect', async () => {
    const res = await ask('/api/contact');
    expect([301, 302, 307, 308]).not.toContain(res.status);
  });

  it('an unknown old address: the 404, no redirect', async () => {
    const res = await ask('/nope');
    expect(res.status).toBe(404);
    expect(res.headers.get('location')).toBeNull();
  });

  it('hreflang x-default is / on the pages, as the browser reads the head', async () => {
    for (const path of ['/en', '/id/products', '/en/privacy']) {
      const tab = await chrome.open(`${SITE}${path}`, { width: 1440, theme: 'light' });
      const href = await tab.ev(`document.querySelector('link[rel=alternate][hreflang=x-default]')?.getAttribute('href')`);
      await tab.close();
      expect(['https://efolusi.com', 'https://efolusi.com/'], path).toContain(href);
    }
  });
});
