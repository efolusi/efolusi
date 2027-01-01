import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

import nextConfig from '../next.config.mjs';

// next.config.mjs lists the pages at build time and hands the list to middleware through env.
process.env.EFOLUSI_PAGE_PATHS = nextConfig.env.EFOLUSI_PAGE_PATHS;

/* The CSP of a prerendered page, as the built middleware has it once scripts/csp-hashes.mjs has filled the map: the
   page's own inline scripts by hash, no nonce, every other directive as on a page rendered per request. */
const ABOUT = ["'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='", "'sha256-BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB='"];
vi.mock('../app/_lib/script-hashes.js', async (original) => ({
  ...(await original()),
  PAGE_SCRIPT_HASHES: { '/en/about': ABOUT, '/en/products': ["'sha256-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC='"] }
}));
const { middleware, pagePolicy } = await import('../middleware');

const csp = (res) => res.headers.get('content-security-policy') ?? '';
const scriptSrc = (policy) => /script-src ([^;]*)/.exec(policy)?.[1] ?? '';
const others = (policy) => policy.replace(/script-src [^;]*/, 'script-src');
const get = (path, headers = {}) => middleware(new NextRequest(new URL(`https://efolusi.com${path}`), { headers }));

describe('the CSP of a prerendered page', () => {
  it('names the page\'s inline scripts by hash and carries no nonce', () => {
    const res = get('/en/about', { cookie: 'lang=en' });
    expect(scriptSrc(csp(res))).toBe(`'self' ${ABOUT.join(' ')} https://static.cloudflareinsights.com https://challenges.cloudflare.com https://www.googletagmanager.com`);
    expect(csp(res)).not.toContain("'nonce-");
  });

  it('hands the render no nonce, also when the client sent one', () => {
    const res = get('/en/about', { 'x-nonce': 'from-the-client' });
    expect(res.headers.get('x-middleware-request-x-nonce')).toBeNull();
    expect(res.headers.get('x-middleware-request-content-security-policy')).toBe(csp(res));
  });

  it('hands the render of a page without hashes the nonce of its own policy, also when the client sent one', () => {
    const res = get('/en/contact', { 'x-nonce': 'from-the-client' });
    const [, nonce] = /'nonce-([^']+)'/.exec(csp(res)) ?? [];
    expect(nonce).toBeTruthy();
    expect(res.headers.get('x-middleware-request-x-nonce')).toBe(nonce);
  });

  it('tells every cache what a page rendered per request does: keep no copy', () => {
    // The same with or without the cookie: a page answer sets none, and only the root's 307 is `private, no-store`.
    expect(get('/en/about', { cookie: 'lang=en' }).headers.get('cache-control')).toBe('private, no-cache, no-store, max-age=0, must-revalidate');
    expect(get('/en/about').headers.get('cache-control')).toBe('private, no-cache, no-store, max-age=0, must-revalidate');
    expect(get('/en/about').headers.get('set-cookie')).toBeNull();
    expect(get('/en/contact', { cookie: 'lang=en' }).headers.get('cache-control')).toBeNull();
  });

  it('keeps every other directive as on a page rendered per request', () => {
    expect(others(csp(get('/en/about')))).toBe(others(csp(get('/en/contact'))));
  });

  it('gives a page the map does not name (here contact, privacy and the 404) a fresh nonce', () => {
    for (const path of ['/en/contact', '/id/privacy', '/en/nope']) expect(scriptSrc(csp(get(path))), path).toMatch(/'nonce-[A-Za-z0-9+/=]{24}'/);
  });

  it('renders no page at an old address: /products moves with a 308 to /en/products, which takes its own hashes', () => {
    const old = get('/products', { cookie: 'lang=id' });
    expect(old.status).toBe(308);
    expect(old.headers.get('location')).toBe('https://efolusi.com/en/products');
    expect(old.headers.get('x-middleware-rewrite')).toBeNull();
    expect(scriptSrc(csp(get('/en/products')))).toContain("'sha256-CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC='");
  });

  it('gives a path that only names a property every object has (__proto__, constructor) the nonce policy', () => {
    // Called directly: middleware itself only looks up paths that start with '/', which no such property does.
    for (const path of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      const { nonce, policy } = pagePolicy(path);
      expect(nonce, path).toMatch(/^[A-Za-z0-9+/=]{24}$/);
      expect(scriptSrc(policy), path).toContain(`'nonce-${nonce}'`);
    }
  });
});
