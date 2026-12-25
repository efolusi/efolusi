import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';
import { themeInitScript } from '@efolusi/meridian/theme';

import { STATIC_SCRIPT_HASHES } from '../app/_lib/script-hashes.js';
import { expectedPages, fillMiddleware, hashSource, inlineScripts, pageHashes, PLACEHOLDER } from '../scripts/csp-hashes.mjs';
import { scriptProblems } from '../scripts/check-csp.mjs';

/* Error 1102 (2026-12-23): every page was rendered per request because the layout read the request headers for a CSP
   nonce. A Next render costs about 10 to 20 ms of CPU, over the 10 ms of the Workers Free plan. The pages under
   /en and /id are now prerendered and served from the build; these tests keep them so. */
const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const ENTRANCE = (await import('../app/components/SitePage.jsx')).ENTRANCE;

/** Every source file a page or a 404 renders from: the [lang] tree, the global 404 and the shared components. */
function renderPathFiles() {
  const files = ['app/global-not-found.js'];
  const walk = (dir) => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(path);
      else if (/\.(m?js|jsx|ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) files.push(path);
    }
  };
  for (const dir of ['app/[lang]', 'app/components', 'app/lib', 'app/dictionaries']) walk(dir);
  return files;
}

describe('every page under /en and /id renders at build time, the 404s among them', () => {
  it('no file a page or a 404 renders from reads the request headers or cookies', () => {
    const readers = renderPathFiles().filter((file) => /from ['"]next\/headers['"]/.test(read(file)));
    expect(readers).toEqual([]);
  });

  it('no page asks for a request: contact and privacy show the build\'s answers for Turnstile and the newsletter', () => {
    const perRequest = renderPathFiles().filter((file) => /\bconnection\(\)|from ['"]next\/server['"]/.test(read(file)));
    expect(perRequest).toEqual([]);
  });

  // While the careers switch is off (app/lib/careers.mjs) no role page and no apply page is listed.
  it('expects all 34 pages in the prerender output: 16 pages and the 404, in both languages', () => {
    const pages = expectedPages(join(root, 'app'));
    for (const path of ['/en', '/id/newsletter/confirmed', '/en/contact', '/id/privacy', '/en/not-found', '/id/not-found']) expect(pages).toContain(path);
    expect(pages.filter((p) => p.startsWith('/en/careers/'))).toEqual([]);
    expect(pages.length).toBe(34);
  });
});

describe('scripts/csp-hashes.mjs', () => {
  const dirs = [];
  afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

  /** An .open-next folder with the given prerendered pages and a built middleware holding the placeholder. */
  function build(pages) {
    const dir = mkdtempSync(join(tmpdir(), 'csp-hashes-'));
    dirs.push(dir);
    for (const [path, html] of Object.entries(pages)) {
      const file = join(dir, 'cache', 'BUILD', 'route-cache', 'APP_PAGE', 'key', '$', `${path.slice(1)}.cache`);
      mkdirSync(join(file, '..'), { recursive: true });
      writeFileSync(file, JSON.stringify({ type: 'app', html, rsc: '' }));
    }
    mkdirSync(join(dir, 'middleware'), { recursive: true });
    writeFileSync(join(dir, 'middleware', 'handler.mjs'), `const a=JSON.parse("${PLACEHOLDER}");`);
    return dir;
  }
  const page = '<html><body><script>one()</script><script src="/x.js"></script><script type="application/ld+json">{}</script><script>two()</script></body></html>';
  const all = (html) => Object.fromEntries(expectedPages(join(root, 'app')).map((path) => [path, html]));

  it('reads the scripts the browser runs and leaves out external scripts and JSON-LD', () => {
    expect(inlineScripts(page).map((s) => s.body)).toEqual(['one()', 'two()']);
  });

  it('hashes a script as the CSP does: sha256 of its exact text, base64', () => {
    // Known value: printf 'one()' | openssl dgst -sha256 -binary | base64
    expect(hashSource('one()')).toBe("'sha256-HR7iaask9daLMRRskMI++QeJtjWDOjyPA6lGzYGzKW4='");
  });

  it('stops the deploy when a page is not prerendered', () => {
    const pages = all(page);
    delete pages['/id/about'];
    expect(() => pageHashes({ appDir: join(root, 'app'), openNextDir: build(pages) })).toThrow(/not prerendered.*\/id\/about/);
  });

  it('stops the deploy when a prerendered page still carries a nonce', () => {
    const pages = all(page);
    pages['/en/token'] = '<script nonce="abc">one()</script>';
    expect(() => pageHashes({ appDir: join(root, 'app'), openNextDir: build(pages) })).toThrow(/\/en\/token.*nonce/);
  });

  it('writes the map over the placeholder, so the middleware reads it as JSON', () => {
    const dir = build(all(page));
    const map = pageHashes({ appDir: join(root, 'app'), openNextDir: dir });
    expect(map['/en']).toEqual([hashSource('one()'), hashSource('two()')]);
    fillMiddleware(dir, map);
    const built = readFileSync(join(dir, 'middleware', 'handler.mjs'), 'utf8');
    expect(built).not.toContain(PLACEHOLDER);
    expect(JSON.parse(JSON.parse(built.slice('const a=JSON.parse('.length, -2)))).toEqual(map);
    expect(() => fillMiddleware(dir, map)).toThrow(/no built middleware/);
  });
});

describe('scripts/check-csp.mjs', () => {
  const policy = (scripts) => `default-src 'self'; script-src 'self' ${scripts} https://challenges.cloudflare.com; base-uri 'self'`;

  it('passes a page whose inline scripts are all named by hash or carry the nonce of the policy', () => {
    const html = '<script>one()</script><script nonce="n1">two()</script>';
    expect(scriptProblems(html, policy(`${hashSource('one()')} 'nonce-n1'`))).toEqual([]);
  });

  it('fails a hash the page has no script for', () => {
    expect(scriptProblems('<script>one()</script>', policy(`${hashSource('one()')} ${hashSource('two()')}`))).toEqual([`hash with no script on the page: ${hashSource('two()')}`]);
  });

  it('fails a script the policy does not name, a wrong nonce, and unsafe-inline', () => {
    expect(scriptProblems('<script>one()</script>', policy(hashSource('one()').replace('H', 'h')))).toEqual([
      'inline script not allowed: one()',
      `hash with no script on the page: ${hashSource('one()').replace('H', 'h')}`
    ]);
    expect(scriptProblems('<script nonce="n2">one()</script>', policy("'nonce-n1'"))).toHaveLength(1);
    expect(scriptProblems('', policy("'unsafe-inline'"))).toEqual(["script-src allows 'unsafe-inline'"]);
    expect(scriptProblems('<script>one()</script>', null)).toEqual(['no script-src in the CSP']);
  });
});

describe('the two inline scripts the site writes itself', () => {
  it('are named by hash in app/_lib/script-hashes.js (update the list when one changes)', () => {
    expect(STATIC_SCRIPT_HASHES).toEqual([hashSource(themeInitScript()), hashSource(ENTRANCE)]);
  });
});

describe('the deploy fills the hashes', () => {
  const steps = read('.github/workflows/deploy.yml').split(/\n(?= {6}- )/);
  const at = (pattern) => steps.findIndex((step) => pattern.test(step));

  it('runs scripts/csp-hashes.mjs right after the build and before the deploy', () => {
    const build = at(/run: pnpm exec opennextjs-cloudflare build/);
    const fill = at(/run: node scripts\/csp-hashes\.mjs/);
    expect(build).toBeGreaterThan(-1);
    expect(fill).toBe(build + 1);
    expect(fill).toBeLessThan(at(/opennextjs-cloudflare deploy/));
  });

  it('runs it in the local preview and deploy scripts too', () => {
    const { scripts } = JSON.parse(read('package.json'));
    for (const name of ['preview', 'deploy']) expect(scripts[name]).toMatch(/^opennextjs-cloudflare build && node scripts\/csp-hashes\.mjs && /);
  });
});
