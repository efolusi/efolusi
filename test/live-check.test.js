import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import { PAGES, RELEASED, failureMessage, liveCheck, markerOf, versionProblems } from '../scripts/live-check.mjs';

/* After a deploy, the job reads the live site: every page in PAGES answers 200 itself (no redirect) and carries the
   release marker of the commit that was deployed. The new version needs a moment to reach every edge, so the check
   tries again; it fails the job only when the pages never agree. No test here calls the network: fetch is a fake. */

const SHA = 'a'.repeat(40);
const OLD = 'b'.repeat(40);
const ORIGIN = 'https://efolusi.com';
const card = (id, badge) => `<a class="card pcard" id="${id}" href="https://example.com"><div class="top"><span class="tile"></span>${badge}</div><h3 class="t-h3">${id}</h3></a>`;
const VER = '<span class="badge badge-ver">v1.2.3</span>';
const SOON = '<span class="badge badge-soon" lang="en"><svg></svg>Coming soon</span>';
const cards = (badge) => ['komando', 'cops', 'kidstream'].map((id) => card(id, id === 'kidstream' ? SOON : badge)).join('');
const page = (sha, badge = VER) => `<!DOCTYPE html><html><head><meta charSet="utf-8"/><meta name="release" content="${sha}"/></head><body>${cards(badge)}</body></html>`;
const answer = (status, body = '') => ({ status, text: async () => body });

const health = (release, ok = true) => answer(200, JSON.stringify({ ok, release }));

/* A fake fetch: `serve(url, call)` gives the answer for each page and `healthz()` the one for /healthz; every request
   is recorded. */
function fakeFetch(serve, healthz = () => health(SHA)) {
  const calls = [];
  const fetch = vi.fn(async (url, init) => {
    calls.push({ url, init });
    return url === `${ORIGIN}/healthz` ? healthz() : serve(url, calls.filter((c) => c.url === url).length);
  });
  return { fetch, calls };
}

const run = (fetch, extra = {}) => liveCheck({ origin: ORIGIN, sha: SHA, fetch, attempts: 3, pauseMs: 1, sleep: async () => {}, ...extra });

describe('markerOf', () => {
  it('reads the 40-character sha of <meta name="release">', () => {
    expect(markerOf(page(SHA))).toBe(SHA);
  });

  it('is null when the page has no marker or a malformed one', () => {
    expect(markerOf('<html><head></head></html>')).toBeNull();
    expect(markerOf('<meta name="release" content="abc"/>')).toBeNull();
  });
});

describe('the pages it reads', () => {
  it('are four pages in both languages, the heaviest one and the products page among them', () => {
    expect(PAGES).toEqual(['/en', '/id', '/en/token', '/en/products']);
  });

  it('reads on the products page that Komando and cops show their version', () => {
    expect(RELEASED).toEqual({ '/en/products': ['komando', 'cops'] });
  });
});

describe('liveCheck', () => {
  it('passes on the first try when every page answers 200 with the deployed sha', async () => {
    const { fetch, calls } = fakeFetch(() => answer(200, page(SHA)));
    const result = await run(fetch);
    expect(result).toEqual({ ok: true, attempts: 1, problems: [] });
    expect(calls.map((c) => c.url)).toEqual([...PAGES, '/healthz'].map((path) => `${ORIGIN}${path}`));
  });

  it('asks without following redirects and without a cached copy', async () => {
    const { fetch, calls } = fakeFetch(() => answer(200, page(SHA)));
    await run(fetch);
    for (const { init } of calls) {
      expect(init.redirect).toBe('manual');
      expect(init.headers['cache-control']).toBe('no-cache');
      expect(init.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it('tries again while a page still serves the previous release, and passes once all agree', async () => {
    const { fetch } = fakeFetch((url, nth) => answer(200, page(url.endsWith('/id') && nth === 1 ? OLD : SHA)));
    const sleep = vi.fn(async () => {});
    const result = await run(fetch, { sleep });
    expect(result.ok).toBe(true);
    expect(result.attempts).toBe(2);
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it('fails after the last try and names each page and what it found', async () => {
    const { fetch } = fakeFetch((url) => (url.endsWith('/en/token') ? answer(500) : answer(200, page(OLD))));
    const result = await run(fetch);
    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(3);
    expect(result.problems).toEqual([
      `/en: release ${OLD}, expected ${SHA}`,
      `/id: release ${OLD}, expected ${SHA}`,
      '/en/token: status 500',
      `/en/products: release ${OLD}, expected ${SHA}`
    ]);
  });

  it('counts a redirect, a page without a marker and a network error as problems, never as a pass or a crash', async () => {
    const { fetch } = fakeFetch((url) => {
      if (url.endsWith('/en')) return answer(307);
      if (url.endsWith('/id')) return answer(200, '<html></html>');
      throw new TypeError('fetch failed');
    });
    const result = await run(fetch, { attempts: 1 });
    expect(result.ok).toBe(false);
    expect(result.problems).toEqual(['/en: status 307', '/id: no release marker', '/en/token: fetch failed', '/en/products: fetch failed']);
  });
});

describe('/healthz', () => {
  it.each([
    ['the release before', health(OLD), `/healthz: release ${OLD}, expected ${SHA}`],
    ['an answer that is not ok', health(SHA, false), '/healthz: not ok'],
    ['a status other than 200', answer(404), '/healthz: status 404']
  ])('fails the check on %s, while every page passes', async (_, reply, problem) => {
    const { fetch } = fakeFetch(() => answer(200, page(SHA)), () => reply);
    expect((await run(fetch, { attempts: 1 })).problems).toEqual([problem]);
  });

  it('fails the check when it answers a page instead of JSON', async () => {
    const { fetch } = fakeFetch(() => answer(200, page(SHA)), () => answer(200, page(SHA)));
    const result = await run(fetch, { attempts: 1 });
    expect(result.problems).toEqual([expect.stringMatching(/^\/healthz: .*JSON/)]);
  });
});

describe('a released product on the products page', () => {
  it('passes when its card shows a version tag, a pre-release included', () => {
    expect(versionProblems(cards(VER), ['komando', 'cops'])).toEqual([]);
    expect(versionProblems(cards('<span class="badge badge-ver">v1.0.0-rc.2</span>'), ['cops'])).toEqual([]);
  });

  it('fails when its card shows "Coming soon", and the live check names it after its tries', async () => {
    expect(versionProblems(cards(SOON), ['komando', 'cops'])).toEqual(['komando: shows "Coming soon", not its version', 'cops: shows "Coming soon", not its version']);
    const { fetch } = fakeFetch(() => answer(200, page(SHA, SOON)));
    const result = await run(fetch);
    expect(result.ok).toBe(false);
    expect(result.problems).toEqual(['/en/products: komando: shows "Coming soon", not its version, cops: shows "Coming soon", not its version']);
  });

  it('does not take the version of the next card for its own', () => {
    const html = card('komando', SOON) + card('cops', VER);
    expect(versionProblems(html, ['komando', 'cops'])).toEqual(['komando: shows "Coming soon", not its version']);
  });

  it('fails when the card is missing', () => {
    expect(versionProblems('<html></html>', ['komando'])).toEqual(['komando: no card']);
  });

  it('reads the markup the site really renders (ProductCard), with a tag and without', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { createElement } = await import('react');
    const render = async (releases) => {
      vi.resetModules();
      vi.stubEnv('EFOLUSI_RELEASES', JSON.stringify(releases));
      const { ProductCard, byId } = await import('../app/components/SiteParts.jsx');
      const { LOCALES } = await import('../app/dictionaries/site.mjs');
      return ['komando', 'cops'].map((id) => renderToStaticMarkup(createElement(ProductCard, { p: byId[id], t: LOCALES.en, lang: 'en', long: true, id }))).join('');
    };
    try {
      expect(versionProblems(await render({ komando: 'v0.17.0', cops: 'v1.0.0-rc.2' }), ['komando', 'cops'])).toEqual([]);
      expect(versionProblems(await render({}), ['komando', 'cops'])).toEqual(['komando: shows "Coming soon", not its version', 'cops: shows "Coming soon", not its version']);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

describe('failureMessage', () => {
  it('says the deploy went out, that the site may serve this release in part, and how to go back', () => {
    const text = failureMessage({ origin: ORIGIN, sha: SHA, attempts: 12, problems: [`/en: release ${OLD}, expected ${SHA}`, '/en/token: status 500'] });
    expect(text).toBe(
      `The deploy step finished, but ${ORIGIN} does not serve ${SHA} on every page after 12 tries, so the site may serve this release in part:\n` +
        `/en: release ${OLD}, expected ${SHA}\n` +
        '/en/token: status 500\n' +
        'To go back, run the Deploy workflow by hand on the previous tag.'
    );
  });
});

describe('the command line', () => {
  const cli = (env) => {
    try {
      execFileSync(process.execPath, ['scripts/live-check.mjs'], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8', stdio: 'pipe' });
      return { code: 0 };
    } catch (error) {
      return { code: error.status, stderr: error.stderr };
    }
  };

  it('refuses to run without a 40-character sha, before any request', () => {
    expect(cli({})).toMatchObject({ code: 2, stderr: expect.stringContaining('RELEASE_SHA') });
    expect(cli({ RELEASE_SHA: 'abc' })).toMatchObject({ code: 2 });
  });

  it('can be imported where there is no script path (node -e), without running the check', () => {
    const out = execFileSync(process.execPath, ['-e', "import('./scripts/live-check.mjs').then((m) => console.log(m.PAGES.length))"], { encoding: 'utf8' });
    expect(out.trim()).toBe('4');
  });

  it('refuses an origin that is not https', () => {
    expect(cli({ RELEASE_SHA: SHA, LIVE_ORIGIN: 'http://efolusi.com' })).toMatchObject({ code: 2, stderr: expect.stringContaining('LIVE_ORIGIN') });
  });
});

describe('the deploy workflow runs it after the deploy', () => {
  const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
  const steps = deploy.split(/\n(?= {6}- )/);
  const at = (pattern) => steps.findIndex((step) => pattern.test(step));

  it('has a live-check step right after the deploy step, then the CSP and forms checks, the rollback, and the cleanup that always runs', () => {
    const deployStep = at(/opennextjs-cloudflare deploy/);
    const check = at(/node scripts\/live-check\.mjs/);
    const csp = at(/node scripts\/check-csp\.mjs https:\/\/efolusi\.com/);
    const forms = at(/node scripts\/check-forms\.mjs https:\/\/efolusi\.com/);
    const rollback = at(/wrangler rollback/);
    const cleanup = at(/rm -f "\$RUNNER_TEMP\/worker-secrets\.json"/);
    expect(deployStep).toBeGreaterThan(-1);
    expect(check).toBe(deployStep + 1);
    expect(csp).toBe(check + 1);
    expect(forms).toBe(csp + 1);
    for (const step of [csp, forms]) expect(steps[step]).not.toMatch(/secrets\./);
    expect(rollback).toBe(forms + 1);
    expect(cleanup).toBe(rollback + 1);
    expect(steps[cleanup]).toMatch(/if: always\(\)/);
  });

  it('gives the step the deployed sha and no secret', () => {
    const step = steps[at(/node scripts\/live-check\.mjs/)];
    expect(step).toContain('RELEASE_SHA: ${{ github.sha }}');
    expect(step).not.toMatch(/secrets\./);
    expect(step).toMatch(/timeout-minutes: \d+/);
  });
});
