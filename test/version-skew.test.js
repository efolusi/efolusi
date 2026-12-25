import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { checkSite, pagesToCheck } from '../scripts/check-csp.mjs';
import { checkForms } from '../scripts/check-forms.mjs';
import { hashSource } from '../scripts/csp-hashes.mjs';

/* The v0.4.5 deploy: right after it, the CSP check read /id.rsc from v0.4.4 (status 500, the 66 hashes of v0.4.4's /id
   policy, no release marker of v0.4.5), while the URL before and after it came from v0.4.5. The job rolled back a
   release that was fine. After a deploy the checks now count a URL only when this release answers it, and ask again
   while the version before it still does. */
const appDir = fileURLToPath(new URL('../app', import.meta.url));
const NEW = 'a'.repeat(40);
const OLD = 'b'.repeat(40);
const page = (release, script) => `<html><head>${release ? `<meta name="release" content="${release}"/>` : ''}</head><body><script>${script}</script></body></html>`;
const policy = (...scripts) => `default-src 'self'; script-src 'self' ${scripts.map(hashSource).join(' ')}; base-uri 'self'`;

/** A site that answers every URL of the check from the new release, except the URLs in `old`, which the version before
    answers the first `times` times: as v0.4.4 answered /id.rsc (500, the home page's policy, no new marker). */
function site({ old = {}, times = 1 } = {}) {
  const asked = {};
  const want = Object.fromEntries(pagesToCheck(appDir));
  const fetch = async (url) => {
    const path = new URL(url).pathname;
    asked[path] = (asked[path] ?? 0) + 1;
    if (old[path] && asked[path] <= times) return new Response(page(null, 'crash()'), { status: 500, headers: { 'content-security-policy': policy('home(1)', 'home(2)') } });
    return new Response(page(NEW, `p(${JSON.stringify(path)})`), { status: want[path] ?? 200, headers: { 'content-security-policy': policy(`p(${JSON.stringify(path)})`) } });
  };
  return { fetch, asked };
}
const noWait = async () => {};

describe('scripts/check-csp.mjs right after a deploy', () => {
  it('without the release, fails on a URL the version before answers, as the v0.4.5 deploy did', async () => {
    const { fetch } = site({ old: { '/id.rsc': true } });
    const { problems } = await checkSite({ origin: 'https://efolusi.com', appDir, fetch, sleep: noWait });
    expect(problems[0]).toBe('/id.rsc: status 500, expected 404');
  });

  it('with the release, asks that URL again until the new release answers, and passes', async () => {
    const { fetch, asked } = site({ old: { '/id.rsc': true }, times: 2 });
    const { problems, count } = await checkSite({ origin: 'https://efolusi.com', appDir, release: NEW, fetch, sleep: noWait });
    expect(problems).toEqual([]);
    // 34 pages (no role page while the careers switch is off) and 7 unknown URLs
    expect(count).toBe(41);
    expect(asked['/id.rsc']).toBe(3);
    expect(asked['/en.rsc']).toBe(1);
  });

  it('fails, naming the release, when the version before keeps answering', async () => {
    const { fetch } = site({ old: { '/id.rsc': true }, times: 99 });
    const { problems } = await checkSite({ origin: 'https://efolusi.com', appDir, release: NEW, fetch, attempts: 3, sleep: noWait });
    expect(problems[0]).toBe('/id.rsc: answered by release unknown (no marker), expected ' + NEW);
    expect(problems).toContain('/id.rsc: status 500, expected 404');
  });

  it('still fails a page of the new release whose policy does not fit it, without asking again', async () => {
    const want = Object.fromEntries(pagesToCheck(appDir));
    const asked = {};
    const fetch = async (url) => {
      const path = new URL(url).pathname;
      asked[path] = (asked[path] ?? 0) + 1;
      return new Response(page(NEW, 'x()'), { status: want[path], headers: { 'content-security-policy': path === '/en' ? policy('y()') : policy('x()') } });
    };
    const { problems } = await checkSite({ origin: 'https://efolusi.com', appDir, release: NEW, fetch, sleep: noWait });
    expect(problems).toContain('/en: inline script not allowed: x()');
    expect(asked['/en']).toBe(1);
  });

  it('reads the marker of the version before as that release', async () => {
    const fetch = async () => new Response(page(OLD, 'x()'), { status: 200, headers: { 'content-security-policy': policy('x()') } });
    const { problems } = await checkSite({ origin: 'https://efolusi.com', appDir, release: NEW, fetch, attempts: 1, sleep: noWait });
    expect(problems).toContain(`/en: answered by release ${OLD}, expected ${NEW}`);
  });
});

describe('scripts/check-forms.mjs right after a deploy', () => {
  const contact = (release) => `<meta name="release" content="${release}"/><form class="contact"></form><form class="news"><input disabled/></form>`;

  it('makes the check again while the version before answers, then passes', async () => {
    let first = true;
    const fetchImpl = async (url) => {
      if (url.endsWith('/en/contact')) {
        const release = first ? OLD : NEW;
        first = false;
        return new Response(contact(release), { status: 200 });
      }
      return url.endsWith('/api/contact') ? Response.json({}, { status: 400 }) : Response.json({ code: 'newsletter_closed' }, { status: 503 });
    };
    const waits = [];
    expect(await checkForms({ origin: 'https://efolusi.com', release: NEW, fetchImpl, sleep: async (ms) => waits.push(ms) })).toEqual([]);
    expect(waits).toEqual([10_000]);
  });

  it('fails when the version before keeps answering', async () => {
    const fetchImpl = async () => new Response(contact(OLD), { status: 200 });
    expect(await checkForms({ origin: 'https://efolusi.com', release: NEW, fetchImpl, attempts: 2, sleep: async () => {} })).toEqual([`/en/contact: answered by release ${OLD}, expected ${NEW}`]);
  });
});

describe('deploy.yml gives both checks the release', () => {
  it('passes the deployed sha to the CSP and forms checks after the deploy', async () => {
    const { readFileSync } = await import('node:fs');
    const steps = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8').split(/\n(?= {6}- )/);
    for (const check of [/check-csp\.mjs https:\/\/efolusi\.com/, /check-forms\.mjs https:\/\/efolusi\.com/]) {
      const step = steps.find((s) => check.test(s));
      expect(step).toContain('RELEASE_SHA: ${{ github.sha }}');
      expect(step).not.toMatch(/secrets\./);
    }
  });
});
