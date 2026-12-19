import { describe, expect, it } from 'vitest';

import { checkLink, collectTargets, run } from '../scripts/check-product-links.mjs';

/* A fake fetch: `routes` maps a URL to [status, location?]; an unlisted URL fails to connect. */
const fakeFetch = (routes) => async (url) => {
  const route = routes[url];
  if (!route) throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } });
  const [status, location] = route;
  return { status, headers: new Headers(location ? { location } : {}), body: null };
};

describe('checkLink passes on 200 or on same-host redirects that end in 200, and on nothing else', () => {
  it('200 passes', async () => {
    expect(await checkLink('https://a.efolusi.com', fakeFetch({ 'https://a.efolusi.com': [200] }))).toMatchObject({ ok: true, status: 200 });
  });

  it('a same-host redirect chain (/ to /id to /id/home) that ends in 200 passes', async () => {
    const routes = { 'https://a.efolusi.com/': [307, '/id'], 'https://a.efolusi.com/id': [308, 'https://a.efolusi.com/id/home'], 'https://a.efolusi.com/id/home': [200] };
    expect(await checkLink('https://a.efolusi.com/', fakeFetch(routes))).toMatchObject({ ok: true, finalUrl: 'https://a.efolusi.com/id/home' });
  });

  it('a redirect to another host fails, and says which host', async () => {
    const result = await checkLink('https://a.efolusi.com/', fakeFetch({ 'https://a.efolusi.com/': [301, 'https://a.xyz/'] }));
    expect(result).toMatchObject({ ok: false, status: 301, reason: 'redirects to another host: a.xyz' });
  });

  it('a 3xx without a Location fails', async () => {
    expect(await checkLink('https://a.efolusi.com/', fakeFetch({ 'https://a.efolusi.com/': [302] }))).toMatchObject({ ok: false, reason: '302 without a Location' });
  });

  it.each([404, 500, 526])('%i fails with its status', async (status) => {
    expect(await checkLink('https://a.efolusi.com/', fakeFetch({ 'https://a.efolusi.com/': [status] }))).toMatchObject({ ok: false, status, reason: `answers ${status}` });
  });

  it('no answer (no DNS record) fails with its code', async () => {
    expect(await checkLink('https://a.efolusi.com/', fakeFetch({}))).toMatchObject({ ok: false, status: 0, reason: 'no answer (ENOTFOUND)' });
  });

  it('a redirect loop stops after 5 hops and fails', async () => {
    const routes = { 'https://a.efolusi.com/': [302, '/x'], 'https://a.efolusi.com/x': [302, '/']};
    expect(await checkLink('https://a.efolusi.com/', fakeFetch(routes))).toMatchObject({ ok: false, reason: 'more than 5 redirects' });
  });
});

describe('collectTargets', () => {
  const legal = "x [terms](https://cuwan.efolusi.com/terms) y [p](https://toolips.efolusi.com/{lang}/privacy), [z](https://kongkow.efolusi.com/terms) and https://github.com/efolusi";
  const targets = collectTargets(() => legal);

  it('holds every product address on a subdomain, my and pay', () => {
    for (const id of ['komando', 'trady', 'toolips', 'cuwan', 'kongkow', 'meridian', 'my', 'pay']) {
      expect(targets.has(`https://${id}.efolusi.com`), id).toBe(true);
    }
  });

  it('holds the legal links, {lang} written out in en and id, and not GitHub', () => {
    expect(targets.has('https://toolips.efolusi.com/en/privacy')).toBe(true);
    expect(targets.has('https://toolips.efolusi.com/id/privacy')).toBe(true);
    expect(targets.has('https://cuwan.efolusi.com/terms')).toBe(true);
    expect(targets.has('https://kongkow.efolusi.com/terms')).toBe(true);
    expect([...targets.keys()].some((url) => url.includes('github.com'))).toBe(false);
  });
});

describe('run: exit code and report', () => {
  const legal = 'https://cuwan.efolusi.com/risk https://trady.efolusi.com/{lang}/terms';
  /* A sample list: the shipped KNOWN_DOWN may be empty, the rules for an entry stay the same. */
  const knownDown = [{ url: 'https://cuwan.efolusi.com/risk', reason: 'sample: the page is not there' }];
  const all = collectTargets(() => legal);
  const answering = Object.fromEntries([...all.keys()].map((url) => [url, [200]]));
  const down = Object.fromEntries(knownDown.flatMap((entry) => [...all.keys()].filter((url) => url === entry.url || (entry.host && new URL(url).host === entry.host))).map((url) => [url, null]));
  const routes = Object.fromEntries(Object.entries(answering).filter(([url]) => !(url in down)));

  it('exit 0 when only the known-down addresses do not answer, and the report says KNOWN', async () => {
    const lines = [];
    expect(await run({ fetchImpl: fakeFetch(routes), log: (line) => lines.push(line), readText: () => legal, knownDown })).toBe(0);
    expect(lines.some((line) => line.startsWith('DOWN') && line.includes('cuwan.efolusi.com/risk') && line.includes('KNOWN:'))).toBe(true);
  });

  it('exit 1 when an unlisted address fails', async () => {
    const broken = { ...routes, 'https://kongkow.efolusi.com': [526] };
    const lines = [];
    expect(await run({ fetchImpl: fakeFetch(broken), log: (line) => lines.push(line), readText: () => legal, knownDown })).toBe(1);
    expect(lines.some((line) => line.startsWith('FAIL') && line.includes('kongkow.efolusi.com') && line.includes('answers 526'))).toBe(true);
  });

  it('exit 1 when a KNOWN_DOWN address answers 200 now: the entry is stale', async () => {
    const lines = [];
    expect(await run({ fetchImpl: fakeFetch(answering), log: (line) => lines.push(line), readText: () => legal, knownDown })).toBe(1);
    expect(lines.some((line) => line.startsWith('FAIL') && line.includes('remove the entry'))).toBe(true);
  });
});
