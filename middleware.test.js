import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import nextConfig from './next.config.mjs';

import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';

import { apexRedirectUrl, config, languageRedirectUrl, middleware } from './middleware';

// next.config.mjs lists public/ and the pages at build time and hands both lists to middleware through env.
process.env.EFOLUSI_PUBLIC_FILES = nextConfig.env.EFOLUSI_PUBLIC_FILES;
process.env.EFOLUSI_PAGE_PATHS = nextConfig.env.EFOLUSI_PAGE_PATHS;

describe('www to apex redirect', () => {
  it('moves a www page to the apex, keeping path and query', () => {
    expect(apexRedirectUrl(new URL('https://www.efolusi.com/en/about?x=1'))?.href).toBe('https://efolusi.com/en/about?x=1');
  });

  it.each(['//evil.example/x?y=1', '/\\evil.example/x', '/%2F%2Fevil.example'])('never leaves efolusi.com: %s', (path) => {
    const url = apexRedirectUrl(new URL(`https://www.efolusi.com${path}`));
    expect(url?.origin).toBe('https://efolusi.com');
  });

  it('answers on https, also for a page asked for over http', () => {
    expect(apexRedirectUrl(new URL('http://www.efolusi.com/en'))?.href).toBe('https://efolusi.com/en');
  });

  it('names no port in the new address', () => {
    expect(apexRedirectUrl(new URL('https://www.efolusi.com:8443/en'))?.href).toBe('https://efolusi.com/en');
  });

  it('leaves the www address of another domain alone', () => {
    expect(apexRedirectUrl(new URL('https://www.example.com/en'))).toBeNull();
  });

  it('is what a visitor on www gets: a permanent 301 to the same page', () => {
    const res = middleware(new NextRequest('https://www.efolusi.com/en/about?x=1'));
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://efolusi.com/en/about?x=1');
  });

  it('leaves the apex and other hosts alone', () => {
    expect(apexRedirectUrl(new URL('https://efolusi.com/en'))).toBeNull();
    expect(apexRedirectUrl(new URL('http://localhost:3000/en'))).toBeNull();
  });
});

describe('what middleware runs on', () => {
  const runs = (path) => unstable_doesMiddlewareMatch({ config, url: `https://efolusi.com${path}` });

  it('leaves /healthz to its route, so no language rewrite turns it into a page', () => {
    expect(runs('/healthz')).toBe(false);
  });

  it('leaves the image route to Next', () => {
    expect(runs('/_next/image')).toBe(false);
  });

  it.each(['/', '/en', '/healthzz', '/en/healthz', '/nope'])('still runs on %s', (path) => {
    expect(runs(path)).toBe(true);
  });
});

describe('language redirect external origin', () => {
  it('preserves the request origin when no override is configured', () => {
    const url = languageRedirectUrl(new URL('https://efolusi.com/?source=direct'), undefined);
    expect(url.href).toBe('https://efolusi.com/?source=direct');
  });

  it('uses the canonical HTTPS origin behind the native reverse proxy', () => {
    const url = languageRedirectUrl(
      new URL('http://localhost:13000/?source=proxy'),
      'https://dev-efolusi.efolusi.com',
    );
    expect(url.href).toBe('https://dev-efolusi.efolusi.com/?source=proxy');
  });

  it.each([
    'http://dev-efolusi.efolusi.com',
    'https://user@example.com',
    'https://:password@example.com',
    'https://dev-efolusi.efolusi.com/path',
    'https://dev-efolusi.efolusi.com/?query=1',
    'https://dev-efolusi.efolusi.com/#top',
  ])('rejects an unsafe external origin: %s', (origin) => {
    expect(() => languageRedirectUrl(new URL('http://localhost:13000/'), origin)).toThrow(
      'EFOLUSI_EXTERNAL_ORIGIN must be an HTTPS origin',
    );
  });

  it('deploys only from a v* tag on main, CI runs on main', () => {
    const ciWorkflow = readFileSync('.github/workflows/ci.yml', 'utf8');
    const packageJson = JSON.parse(readFileSync('package.json', 'utf8'));
    const nvmVersion = readFileSync('.nvmrc', 'utf8').trim();
    // The Worker deploys only from a v* tag on main, on a GitHub-hosted runner.
    const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
    const on = deploy.slice(deploy.indexOf('\non:\n'), deploy.indexOf('\npermissions:'));
    expect(on).toContain("tags: ['v*']");
    expect(on).toContain('workflow_dispatch:');
    expect(on).not.toMatch(/branches:|pull_request/);
    expect(deploy).toContain('[[ "$GITHUB_REF" == refs/tags/v* ]]');
    // The guard reads origin/main from the full-depth checkout; no fetch runs first and no token stays in .git/config.
    expect(deploy).toContain('git merge-base --is-ancestor "$GITHUB_SHA" refs/remotes/origin/main');
    expect(deploy).not.toMatch(/git fetch/);
    expect(deploy).toContain('fetch-depth: 0');
    expect(deploy).toContain('persist-credentials: false');
    // No package cache feeds the production build (zizmor cache-poisoning).
    expect(deploy).toContain('package-manager-cache: false');
    expect(ciWorkflow).toContain('persist-credentials: false');
    expect(deploy).toContain('runs-on: ubuntu-latest');
    // The Worker secrets come from the production environment and go up with the deploy.
    expect(deploy).not.toMatch(/SENTRY/);
    expect(deploy).toContain('pnpm exec opennextjs-cloudflare deploy --secrets-file "$RUNNER_TEMP/worker-secrets.json"');
    expect(deploy.indexOf('opennextjs-cloudflare build')).toBeLessThan(deploy.indexOf('worker-secrets.json'));
    for (const name of ['BREVO_API_KEY', 'EMAIL_FROM', 'EMAIL_TO']) {
      expect(deploy).toContain(`${name}: \${{ secrets.${name} }}`);
    }
    // The Worker has the repo's name and serves the custom domains.
    const wrangler = readFileSync('wrangler.jsonc', 'utf8');
    expect(wrangler).toContain('"name": "efolusi",');
    expect(wrangler).toContain('{ "pattern": "efolusi.com", "custom_domain": true }');
    expect(wrangler).toContain('{ "pattern": "www.efolusi.com", "custom_domain": true }');
    expect(deploy).toContain("if: github.repository == 'efolusi/efolusi' && startsWith(github.ref, 'refs/tags/v')");
    expect(ciWorkflow).toContain('branches: [main]');
    expect(ciWorkflow).not.toContain('[main, dev]');
    // The repo is public: every job runs on a GitHub-hosted runner.
    expect(ciWorkflow).toContain('runs-on: ubuntu-latest');
    expect(ciWorkflow.match(/runs-on:/g)).toHaveLength(1);
    expect(ciWorkflow).not.toContain('self-hosted');
    expect(deploy).not.toContain('self-hosted');
    expect(ciWorkflow).toContain('actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020');
    expect(ciWorkflow).toContain('node-version: 26.13.1');
    expect(packageJson.engines.node).toBe('26.13.1');
    expect(nvmVersion).toBe('26.13.1');
  });
});

describe('unknown-path rewrite', () => {
  const run = (path) => middleware(new NextRequest(`https://efolusi.com${path}`, { headers: { 'cf-ipcountry': 'ID' } }));

  it('renders the 404 page of the reader\'s language on the same origin, with status 404, keeping the query', () => {
    const res = run('/nope?q=1&b=2');
    expect(res.headers.get('x-middleware-rewrite')).toBe('https://efolusi.com/id/not-found?q=1&b=2');
    expect(res.status).toBe(404);
  });

  it('takes the language from the path, then the cookie, then the country', () => {
    const at = (path, headers = {}) => middleware(new NextRequest(`https://efolusi.com${path}`, { headers }));
    expect(at('/en/nope', { 'cf-ipcountry': 'ID', cookie: 'lang=id' }).headers.get('x-middleware-rewrite')).toBe('https://efolusi.com/en/not-found');
    expect(at('/id/nope/deeper').headers.get('x-middleware-rewrite')).toBe('https://efolusi.com/id/not-found');
    expect(at('/nope', { 'cf-ipcountry': 'ID', cookie: 'lang=en' }).headers.get('x-middleware-rewrite')).toBe('https://efolusi.com/en/not-found');
    expect(at('/nope', { 'cf-ipcountry': 'US' }).headers.get('x-middleware-rewrite')).toBe('https://efolusi.com/en/not-found');
    for (const path of ['/en/nope', '/id/nope/deeper', '/nope']) expect(at(path).status, path).toBe(404);
  });

  it('sets no cookie with a 404 under /en or /id: the page script remembers the language', () => {
    const res = run('/id/nope');
    expect(res.status).toBe(404);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('gives the 404 page itself the 404 status', () => {
    for (const lang of ['en', 'id']) {
      const res = run(`/${lang}/not-found`);
      expect(res.status).toBe(404);
      expect(res.headers.get('x-middleware-rewrite')).toBe(`https://efolusi.com/${lang}/not-found`);
    }
  });

  it('serves every page of both languages as itself', () => {
    for (const path of JSON.parse(nextConfig.env.EFOLUSI_PAGE_PATHS).filter((p) => p !== '/not-found')) {
      for (const lang of ['en', 'id']) {
        const res = run(`/${lang}${path}`);
        expect(res.status, `/${lang}${path}`).toBe(200);
        expect(res.headers.get('x-middleware-rewrite'), `/${lang}${path}`).toBeNull();
        expect(res.headers.get('location'), `/${lang}${path}`).toBeNull();
      }
    }
  });

  it('sends a path that only starts like a language (/en.rsc, /enx) to the 404', () => {
    for (const path of ['/en.rsc', '/id.rsc', '/en.html', '/enx', '/en%2Fabout']) {
      const res = run(path);
      expect(res.status, path).toBe(404);
      expect(res.headers.get('x-middleware-rewrite'), path).toBe('https://efolusi.com/id/not-found');
    }
  });

  it('never rewrites to another host', () => {
    const target = new URL(run('//evil.example/x').headers.get('x-middleware-rewrite') ?? '');
    expect(target.origin).toBe('https://efolusi.com');
  });
});

describe('the language rule on /: the cookie, then the browser, then the country, then English', () => {
  const root = (headers) => middleware(new NextRequest('https://efolusi.com/', { headers }));
  const target = (res) => res.headers.get('location');

  it('takes the stored choice over the browser and the country', () => {
    expect(target(root({ cookie: 'lang=en', 'accept-language': 'id-ID', 'cf-ipcountry': 'ID' }))).toBe('https://efolusi.com/en');
    expect(target(root({ cookie: 'lang=id', 'accept-language': 'en-US', 'cf-ipcountry': 'US' }))).toBe('https://efolusi.com/id');
  });

  it('takes the browser language over the country when no choice is stored', () => {
    const res = root({ 'accept-language': 'en-US', 'cf-ipcountry': 'ID' });
    expect(res.status).toBe(307);
    expect(target(res)).toBe('https://efolusi.com/en');
    expect(target(root({ 'accept-language': 'id', 'cf-ipcountry': 'US' }))).toBe('https://efolusi.com/id');
  });

  it('ignores a cookie or a browser language the site does not offer', () => {
    expect(target(root({ cookie: 'lang=fr', 'accept-language': 'fr-FR, de;q=0.8', 'cf-ipcountry': 'ID' }))).toBe('https://efolusi.com/id');
  });

  it('takes the country when the browser names no language the site offers', () => {
    expect(target(root({ 'cf-ipcountry': 'ID' }))).toBe('https://efolusi.com/id');
  });

  it('falls back to English', () => {
    expect(target(root({}))).toBe('https://efolusi.com/en');
    expect(target(root({ 'cf-ipcountry': 'US' }))).toBe('https://efolusi.com/en');
  });

  it('sends a guessed redirect as a 307 that no shared cache keeps', () => {
    const res = root({ 'accept-language': 'en-US', 'cf-ipcountry': 'ID' });
    expect(res.status).toBe(307);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('vary')).toBe('Cookie, Accept-Language');
  });

  it('leaves /en and /id as they are, whatever the browser and the country say', () => {
    for (const lang of ['en', 'id']) {
      const res = middleware(new NextRequest(`https://efolusi.com/${lang}`, { headers: { 'accept-language': lang === 'en' ? 'id' : 'en', 'cf-ipcountry': lang === 'en' ? 'ID' : 'US' } }));
      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
      expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    }
  });
});

describe('the addresses of the site, one kind at a time', () => {
  const at = (path, headers = { 'accept-language': 'id-ID', 'cf-ipcountry': 'ID', cookie: 'lang=id' }) =>
    middleware(new NextRequest(`https://efolusi.com${path}`, { headers }));

  it('root: a guessed 307 to a language, kept by no shared cache', () => {
    const res = at('/');
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('https://efolusi.com/id');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('an old page address: a permanent 308 to the same page under /en, whatever the reader\'s language', () => {
    const res = at('/products');
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://efolusi.com/en/products');
  });

  it('every old page address moves to its page under /en', () => {
    for (const path of JSON.parse(nextConfig.env.EFOLUSI_PAGE_PATHS).filter((p) => p && p !== '/not-found')) {
      const res = at(path);
      expect(res.status, path).toBe(308);
      expect(res.headers.get('location'), path).toBe(`https://efolusi.com/en${path}`);
    }
  });

  it('a nested old address: a 308 to the nested page under /en', () => {
    const res = at('/newsletter/confirmed');
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://efolusi.com/en/newsletter/confirmed');
  });

  it('an old address with a query: the 308 keeps the query', () => {
    const res = at('/about?ref=mail&x=1%202');
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://efolusi.com/en/about?ref=mail&x=1%202');
  });

  // Byte for byte as middleware receives it; on the Worker that query is already normalised (%20 arrives as +).
  it('an old address keeps its query exactly as middleware receives it', () => {
    for (const search of ['?x=1%202', '?a=%2B&b=+&c=%26d', '?q=caf%C3%A9&empty=&flag']) {
      const res = at(`/token${search}`);
      expect(res.status, search).toBe(308);
      expect(res.headers.get('location'), search).toBe(`https://efolusi.com/en/token${search}`);
    }
  });

  it('an old address behind the native proxy moves on the configured origin', () => {
    process.env.EFOLUSI_EXTERNAL_ORIGIN = 'https://dev-efolusi.efolusi.com';
    try {
      const res = middleware(new NextRequest('http://localhost:13000/about?x=1'));
      expect(res.headers.get('location')).toBe('https://dev-efolusi.efolusi.com/en/about?x=1');
    } finally {
      delete process.env.EFOLUSI_EXTERNAL_ORIGIN;
    }
  });

  it('the root behind the native proxy moves on the configured origin too', () => {
    process.env.EFOLUSI_EXTERNAL_ORIGIN = 'https://dev-efolusi.efolusi.com';
    try {
      const res = middleware(new NextRequest('http://localhost:13000/', { headers: { cookie: 'lang=id' } }));
      expect(res.headers.get('location')).toBe('https://dev-efolusi.efolusi.com/id');
    } finally {
      delete process.env.EFOLUSI_EXTERNAL_ORIGIN;
    }
  });

  it('a prefixed address under /en or /id: served as itself, no redirect', () => {
    for (const path of ['/en/products', '/id/products', '/id/newsletter/confirmed']) {
      const res = at(path, { 'accept-language': 'en-US' });
      expect(res.status, path).toBe(200);
      expect(res.headers.get('location'), path).toBeNull();
    }
  });

  it('a static file, the metadata routes and an unknown old address: no redirect', () => {
    for (const path of ['/favicon.ico', '/efolusi/logo-owl-240.png', '/komando.svg', '/robots.txt', '/sitemap.xml', '/llms.txt']) {
      const res = at(path);
      expect(res.headers.get('location'), path).toBeNull();
      expect(res.headers.get('x-middleware-rewrite'), path).toBeNull();
    }
    const unknown = at('/nope');
    expect(unknown.status).toBe(404);
    expect(unknown.headers.get('location')).toBeNull();
  });

  it('api routes and /healthz never reach middleware, so nothing redirects them', () => {
    const runs = (path) => unstable_doesMiddlewareMatch({ config, url: `https://efolusi.com${path}` });
    for (const path of ['/healthz', '/api/contact', '/api/newsletter', '/_next/static/chunks/a.js']) expect(runs(path), path).toBe(false);
  });

  it('no answer sets a cookie: the pages, the 404s, the 308s, the 307 and the files', () => {
    for (const path of ['/', '/en', '/id', '/en/products', '/id/about', '/en/nope', '/products', '/about?x=1', '/nope', '/favicon.ico', '/komando.svg', '/sitemap.xml']) {
      for (const cookie of [undefined, 'lang=en', 'lang=id']) {
        const res = at(path, { 'cf-ipcountry': 'ID', ...(cookie ? { cookie } : {}) });
        expect(res.headers.get('set-cookie'), `${path} ${cookie}`).toBeNull();
      }
    }
  });
});

describe('no shared cache for pages', () => {
  it('next.config.mjs gives no page a shared-cache header (middleware sets it per page)', async () => {
    const { default: config } = await import('./next.config.mjs');
    const rules = (await config.headers()).filter((rule) => rule.headers.some((h) => h.key === 'Cache-Control'));
    expect(rules).toEqual([]);
  });
});

describe('content security policy', () => {
  const csp = (res) => res.headers.get('content-security-policy') ?? '';
  const scriptSrc = (policy) => /script-src ([^;]*)/.exec(policy)?.[1] ?? '';

  // Before scripts/csp-hashes.mjs fills the built middleware (as in these tests and `next dev`), no page is known to
  // be prerendered, so every page gets the nonce policy. test/page-csp.test.js covers the prerendered pages.
  it('puts a per-request nonce and the two site scripts in script-src of a page response', () => {
    const res = middleware(new NextRequest(new URL('https://efolusi.com/en'), { headers: { cookie: 'lang=en' } }));
    const [, nonce, rest] = /^'self' 'nonce-([A-Za-z0-9+/=]{24})' (.*)$/.exec(scriptSrc(csp(res))) ?? [];
    expect(nonce).toBeTruthy();
    expect(rest).toBe(
      "'sha256-uH/Matre5py61NwrMuUv1KqqE2Hu37mKHVcjBggk2E4=' 'sha256-iFobMsA0hqtpYFj4CWPARj1q8TFGcJDMjN1d3LVI4bU=' https://static.cloudflareinsights.com https://challenges.cloudflare.com https://www.googletagmanager.com"
    );
  });

  it('hands the same policy to the render so Next nonces its own scripts', () => {
    const res = middleware(new NextRequest(new URL('https://efolusi.com/en'), { headers: { cookie: 'lang=en' } }));
    expect(res.headers.get('x-middleware-request-content-security-policy')).toBe(csp(res));
  });

  it('gives two requests different nonces', () => {
    const one = csp(middleware(new NextRequest(new URL('https://efolusi.com/en'))));
    const two = csp(middleware(new NextRequest(new URL('https://efolusi.com/en'))));
    expect(one).not.toBe(two);
  });

  it('keeps no unsafe-inline in script-src', () => {
    for (const path of ['/en', '/id/about', '/nope', '/nope.php']) {
      expect(scriptSrc(csp(middleware(new NextRequest(new URL(`https://efolusi.com${path}`)))))).not.toContain("'unsafe-inline'");
    }
  });

  it('sends an unknown dotted path to the branded 404 in the reader language', () => {
    const res = middleware(new NextRequest(new URL('https://efolusi.com/nope.php')));
    expect(csp(res)).toContain("'nonce-");
    expect(res.headers.get('x-middleware-rewrite')).toBe('https://efolusi.com/en/not-found');
    const id = middleware(new NextRequest(new URL('https://efolusi.com/nope.php'), { headers: { cookie: 'lang=id' } }));
    expect(id.headers.get('x-middleware-rewrite')).toBe('https://efolusi.com/id/not-found');
  });

  it('leaves the metadata routes without a locale rewrite', () => {
    for (const path of ['/robots.txt', '/sitemap.xml', '/favicon.ico', '/llms.txt']) {
      const res = middleware(new NextRequest(new URL(`https://efolusi.com${path}`)));
      expect(csp(res)).toContain("'nonce-");
      expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    }
  });

  it('gives look-alikes of the metadata routes the branded 404', () => {
    for (const path of ['/sitemap.php', '/robots-x', '/favicon.evil', '/llms.txt.bak', '/llms-full-txt', '/en/robots.txt']) {
      const res = middleware(new NextRequest(new URL(`https://efolusi.com${path}`)));
      expect(res.headers.get('x-middleware-rewrite'), path).toBe('https://efolusi.com/en/not-found');
    }
  });

  it('exempts every dotted route under app/ from the locale rewrite (found by scanning, not by memory)', () => {
    const found = ['/llms-full.txt', '/llms.txt', '/robots.txt', '/sitemap.xml'];
    const dotted = [];
    // Next metadata files at the root serve fixed or dotted URLs (robots.txt, manifest.webmanifest, icon.png ...).
    const METADATA = /^(robots|sitemap|manifest|icon|apple-icon|opengraph-image|twitter-image)(\.[^.]+)+$/;
    const urlOf = (name) => {
      const base = name.replace(/\.[jt]sx?$/, '');
      if (base === 'robots') return '/robots.txt';
      if (base === 'sitemap') return '/sitemap.xml';
      if (base === 'manifest') return '/manifest.webmanifest';
      return `/${/\.[^.]+$/.test(base) ? base : name}`;
    };
    const walk = (dir, url) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) {
          // _private and [dynamic] folders serve no fixed dotted URL; (group) folders add no URL segment.
          if (e.name.startsWith('_') || e.name.startsWith('[')) continue;
          const next = e.name.startsWith('(') ? url : `${url}/${e.name}`;
          if (!e.name.startsWith('(') && e.name.includes('.') && readdirSync(join(dir, e.name)).some((f) => /^route\.[jt]sx?$/.test(f))) dotted.push(next);
          walk(join(dir, e.name), next);
        } else if (url === '' && !/\.test\./.test(e.name) && METADATA.test(e.name)) {
          dotted.push(urlOf(e.name));
        }
      }
    };
    walk(fileURLToPath(new URL('./app', import.meta.url)), '');
    expect(dotted.sort()).toEqual(found);
    for (const path of dotted) {
      const res = middleware(new NextRequest(new URL(`https://efolusi.com${path}`)));
      expect(res.headers.get('x-middleware-rewrite'), path).toBeNull();
    }
  });

  it('exempts every file in public/ from the locale rewrite', () => {
    const files = [];
    const walk = (dir, url) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(dir, e.name), `${url}/${e.name}`);
        else files.push(`${url}/${e.name}`);
      }
    };
    walk(fileURLToPath(new URL('./public', import.meta.url)), '');
    expect(files.length).toBeGreaterThan(0);
    // Names starting with _ (_headers, _redirects) are Cloudflare config, never served.
    const served = files.filter((path) => !path.split('/').pop().startsWith('_'));
    expect(served.length).toBeGreaterThan(0);
    for (const path of served) {
      const res = middleware(new NextRequest(new URL(`https://efolusi.com${path}`)));
      expect(res.headers.get('x-middleware-rewrite'), path).toBeNull();
    }
    for (const path of files.filter((p) => !served.includes(p))) {
      const res = middleware(new NextRequest(new URL(`https://efolusi.com${path}`)));
      expect(res.headers.get('x-middleware-rewrite'), path).toBe('https://efolusi.com/en/not-found');
    }
    const missing = middleware(new NextRequest(new URL('https://efolusi.com/efolusi/missing.php')));
    expect(missing.headers.get('x-middleware-rewrite')).toBe('https://efolusi.com/en/not-found');
  });

  it('lets the Turnstile script and frame load from challenges.cloudflare.com, and nothing else widens', () => {
    const policy = csp(middleware(new NextRequest(new URL('https://efolusi.com/en'))));
    expect(scriptSrc(policy)).toContain('https://challenges.cloudflare.com');
    expect(policy).toContain('frame-src https://challenges.cloudflare.com;');
    // The two additions are the only places the host appears.
    expect(policy.match(/challenges\.cloudflare\.com/g)).toHaveLength(2);
    expect(policy).toContain("connect-src 'self' https://cloudflareinsights.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com;");
    expect(policy).toContain("default-src 'self'; ");
  });

  it('allows Google Tag Manager and Google Analytics by host only: no eval, no inline, no other Google host', () => {
    const policy = csp(middleware(new NextRequest(new URL('https://efolusi.com/en'))));
    expect(scriptSrc(policy)).toContain('https://www.googletagmanager.com');
    expect(scriptSrc(policy)).not.toMatch(/unsafe-eval|unsafe-inline|google-analytics|analytics\.google|doubleclick|googleadservices|googlesyndication|www\.google\.com/);
    expect(policy).not.toMatch(/doubleclick|googleadservices|googlesyndication|www\.google\.com|strict-dynamic/);
    expect(policy).toMatch(/frame-src https:\/\/challenges\.cloudflare\.com;/);
  });

  it('keeps the other directives', () => {
    const policy = csp(middleware(new NextRequest(new URL('https://efolusi.com/en'))));
    expect(policy).toContain("connect-src 'self' https://cloudflareinsights.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com;");
    expect(policy).toContain("default-src 'self'; ");
    expect(policy).toContain("style-src 'self' 'unsafe-inline'; img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com; font-src 'self';");
    expect(policy).toMatch(/frame-ancestors 'none'; base-uri 'self'; form-action 'self'$/);
  });
});
