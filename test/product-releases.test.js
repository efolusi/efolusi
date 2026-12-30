import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import { UNRELEASED, fixtureTags, latestReleases, releaseRepos, reportFailures } from '../app/lib/latest-releases.mjs';
import { PRODUCTS } from '../app/dictionaries/site.mjs';

const repos = { komando: 'sgnd/komando', cops: 'sgnd/cops', cuwan: 'sgnd/cuwan', trady: 'sgnd/trady', toolips: 'sgnd/toolips' };

const answer = (status, body, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: new Headers(headers), json: async () => body });
const list = (...tags) => answer(200, tags.map((tag_name) => ({ tag_name })));

describe('release tags come from the repos, never from the source', () => {
  it('asks once per repo for its newest 30 releases', async () => {
    const asked = [];
    await latestReleases({ cops: 'sgnd/cops' }, async (url) => {
      asked.push(url);
      return list('v1.0.0-rc.2');
    });
    expect(asked).toEqual(['https://api.github.com/repos/sgnd/cops/releases?per_page=30']);
  });

  it('reads the release tag of each repo', async () => {
    const fetchImpl = async (url) => (url.includes('/sgnd/komando/') ? list('v0.17.0') : url.includes('/sgnd/cops/') ? list('v1.0.0-rc.2') : list('v0.0.1'));
    const { tags, failed } = await latestReleases(repos, fetchImpl);
    expect(tags).toEqual({ komando: 'v0.17.0', cops: 'v1.0.0-rc.2', cuwan: 'v0.0.1', trady: 'v0.0.1', toolips: 'v0.0.1' });
    expect(failed).toEqual([]);
  });

  it('a repo with no published release has no tag, and that is not a failure', async () => {
    const { tags, failed } = await latestReleases({ zoyya: 'sgnd/zoyya', serv: 'sgnd/serv' }, async (url) =>
      url.includes('zoyya') ? answer(200, []) : answer(200, [{ tag_name: 'v0.1.0', draft: true }])
    );
    expect(tags).toEqual({ zoyya: null, serv: null });
    expect(failed).toEqual([]);
  });

  const release = (tag_name, flags = {}) => ({ tag_name, draft: false, prerelease: tag_name.includes('-'), ...flags });
  const rcs = Array.from({ length: 12 }, (_, i) => release(`v2.0.0-rc.${12 - i}`));

  it.each([
    ['the stable release, not a newer release candidate', [release('v1.1.0-rc.1'), release('v1.0.0')], 'v1.0.0'],
    ['the newest release candidate while there is no stable release', [release('v1.0.0-rc.2'), release('v1.0.0-rc.1')], 'v1.0.0-rc.2'],
    ['the newest of the stable releases', [release('v1.1.0'), release('v1.0.0')], 'v1.1.0'],
    ['a stable release older than several release candidates', [...rcs, release('v1.0.0')], 'v1.0.0'],
    ['not a release that GitHub marks as a pre-release', [release('v1.1.0', { prerelease: true }), release('v1.0.0')], 'v1.0.0'],
    ['not a tag with a suffix, whatever GitHub marks it', [release('v1.1.0-beta', { prerelease: false }), release('v1.0.0')], 'v1.0.0'],
    ['never a draft, stable or not', [release('v2.0.0', { draft: true }), release('v1.9.1-rc.1', { draft: true }), release('v1.9.0')], 'v1.9.0'],
    ['the release candidate when the only stable release is a draft', [release('v1.0.0', { draft: true }), release('v1.0.0-rc.3')], 'v1.0.0-rc.3']
  ])('names %s', async (_, releases, expected) => {
    const { tags, failed } = await latestReleases({ komando: 'sgnd/komando' }, async () => answer(200, releases));
    expect(tags).toEqual({ komando: expected });
    expect(failed).toEqual([]);
  });

  it('a 404 is a failure: every repo in the list exists', async () => {
    const { tags, failed, reasons } = await latestReleases({ serv: 'sgnd/serv' }, async () => answer(404, { message: 'Not Found' }));
    expect(tags).toEqual({ serv: null });
    expect(failed).toEqual(['serv']);
    expect(reasons.serv).toBe('HTTP 404');
  });

  it('a failed lookup gives no tag, never an old number, and is reported', async () => {
    const fetchImpl = async (url) => {
      if (url.includes('/sgnd/komando/')) throw new Error('network down');
      if (url.includes('/sgnd/trady/')) return answer(403, { message: 'rate limit exceeded' });
      if (url.includes('/sgnd/toolips/')) return list('not-a-version');
      if (url.includes('/sgnd/cops/')) return answer(200, { message: 'not a list' });
      return list('v0.0.1');
    };
    const { tags, failed } = await latestReleases(repos, fetchImpl);
    expect(tags).toEqual({ komando: null, cops: null, cuwan: 'v0.0.1', trady: null, toolips: null });
    expect(failed).toEqual(['cops', 'komando', 'toolips', 'trady']);
  });

  it('every product with a release repo is in the product list, and only Kidstream and Studio have none', () => {
    const ids = PRODUCTS.map((p) => p.id);
    for (const id of Object.keys(releaseRepos)) expect(ids, id).toContain(id);
    expect(ids.filter((id) => !(id in releaseRepos))).toEqual(['kidstream', 'studio']);
  });

  it('no version number is written into the site source', () => {
    for (const file of ['../app/lib/products.js', '../app/dictionaries/site.mjs', '../app/dictionaries/en.js', '../app/dictionaries/id.js', '../app/llms.txt/route.js']) {
      expect(readFileSync(new URL(file, import.meta.url), 'utf8'), file).not.toMatch(/'v\d+\.\d+\.\d+'|\bv\d+\.\d+\.\d+\b/);
    }
  });
});

/* The deploy build sends the workflow's own token; the log says why a lookup failed; a deploy build stops on a
   failure. The token value here is a made-up marker, so a test can search every output for it. */
const TOKEN = 'ghs_TESTTOKENMARKER0123456789';

describe('the token and the failure log', () => {
  it('sends the token as a Bearer Authorization header to api.github.com when it is given', async () => {
    const seen = [];
    await latestReleases({ komando: 'sgnd/komando' }, async (url, init) => { seen.push({ url, init }); return list('v1.0.0'); }, { token: TOKEN });
    expect(seen[0].url.startsWith('https://api.github.com/')).toBe(true);
    expect(seen[0].init.headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it('sends no Authorization header without a token (a local build)', async () => {
    for (const options of [undefined, {}, { token: '' }]) {
      const seen = [];
      await latestReleases({ komando: 'sgnd/komando' }, async (url, init) => { seen.push(init); return list('v1.0.0'); }, options);
      expect(Object.keys(seen[0].headers)).not.toContain('Authorization');
    }
  });

  it('gives the status and the rate-limit headers of a refused lookup', async () => {
    const { failed, reasons } = await latestReleases({ komando: 'sgnd/komando' }, async () =>
      answer(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1798300000' }), { token: TOKEN });
    expect(failed).toEqual(['komando']);
    expect(reasons.komando).toBe('HTTP 403, x-ratelimit-remaining 0, x-ratelimit-reset 1798300000');
  });

  it('gives the class, message and cause of a network error or a timeout', async () => {
    const { reasons } = await latestReleases({ komando: 'sgnd/komando', cops: 'sgnd/cops' }, async (url) => {
      if (url.includes('komando')) throw new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } });
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    });
    expect(reasons).toEqual({ komando: 'TypeError: fetch failed (ENOTFOUND)', cops: 'TimeoutError: The operation was aborted due to timeout' });
  });

  it('never puts the token in a reason, even when an error message carries it', async () => {
    const { reasons } = await latestReleases({ komando: 'sgnd/komando' }, async (url, init) => {
      throw new TypeError(`bad header ${init.headers.Authorization}`);
    }, { token: TOKEN });
    expect(reasons.komando).not.toContain(TOKEN);
    expect(reasons.komando).toContain('[redacted]');
  });

  it('an empty release list does not stop a deploy build for a product with no release yet; a 404 does', async () => {
    expect(UNRELEASED).toEqual(['serv']);
    const empty = await latestReleases({ serv: 'sgnd/serv' }, async () => answer(200, []), { token: TOKEN });
    expect(empty.tags).toEqual({ serv: null });
    expect(() => reportFailures(empty, { required: true })).not.toThrow();
    const missing = await latestReleases({ serv: 'sgnd/serv' }, async () => answer(404, {}), { token: TOKEN });
    expect(() => reportFailures(missing, { required: true })).toThrow('serv (HTTP 404)');
  });

  it.each([['an empty list', []], ['drafts only', [{ tag_name: 'v9.0.0', draft: true }]]])('a deploy build throws when a released product answers %s', async (_, releases) => {
    const result = await latestReleases({ zoyya: 'sgnd/zoyya' }, async () => answer(200, releases), { token: TOKEN });
    expect(() => reportFailures(result, { required: true })).toThrow('zoyya (no published release in the answer)');
    const warn = vi.fn();
    reportFailures(result, { warn });
    expect(warn).not.toHaveBeenCalled();
  });

  it('a product that may have no release yet shows its version once it has one, and the deploy build goes on', async () => {
    const result = await latestReleases({ serv: 'sgnd/serv' }, async () => list('v0.1.0'), { token: TOKEN });
    expect(result.tags).toEqual({ serv: 'v0.1.0' });
    expect(() => reportFailures(result, { required: true })).not.toThrow();
  });

  it('a deploy build throws on a failed lookup, naming the repo and the status, never the token', async () => {
    const result = await latestReleases({ komando: 'sgnd/komando', cops: 'sgnd/cops' }, async (url) =>
      url.includes('komando') ? answer(429, {}, { 'x-ratelimit-remaining': '0' }) : list('v1.0.0'), { token: TOKEN });
    let error;
    try { reportFailures(result, { required: true }); } catch (e) { error = e; }
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toContain('komando (HTTP 429, x-ratelimit-remaining 0)');
    expect(error.message).not.toContain('cops');
    expect(error.message).not.toContain(TOKEN);
  });

  it('any other build warns once and goes on', async () => {
    const warn = vi.fn();
    reportFailures({ failed: ['komando'], reasons: { komando: 'HTTP 403' } }, { warn });
    expect(warn).toHaveBeenCalledWith('WARNING: release lookup failed for komando (HTTP 403); the site shows "Coming soon" for them.');
    reportFailures({ failed: [], reasons: {} }, { required: true, warn });
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('the capture fixture (RELEASE_FIXTURE), for local pictures only', () => {
  const file = (body) => () => JSON.stringify(body);
  const good = { readAt: '2026-12-26T22:21:00+07:00', tags: { komando: 'v0.33.1', serv: null } };

  it('gives its versions, null for a product it leaves out, and says in the log which file and time', () => {
    const warn = vi.fn();
    const tags = fixtureTags('f.json', { read: file(good), warn });
    expect(tags).toMatchObject({ komando: 'v0.33.1', serv: null, cops: null });
    expect(Object.keys(tags)).toEqual(Object.keys(releaseRepos));
    expect(warn).toHaveBeenCalledWith('WARNING: release versions come from the fixture f.json, read from GitHub at 2026-12-26T22:21:00+07:00. For local pictures only.');
  });

  it('is refused by a deploy build before it is read', () => {
    const read = vi.fn();
    expect(() => fixtureTags('f.json', { required: true, read })).toThrow('a deploy build (RELEASE_LOOKUP_REQUIRED=1) refuses it');
    expect(read).not.toHaveBeenCalled();
  });

  it.each([
    ['no time', { tags: {} }, '"readAt" must be the time'],
    ['an unknown product', { ...good, tags: { nope: 'v1.0.0' } }, 'no product "nope"'],
    ['a value that is no version', { ...good, tags: { komando: 'latest' } }, '"latest" is not a version tag (komando)']
  ])('is refused with %s', (_, body, message) => {
    expect(() => fixtureTags('f.json', { read: file(body), warn: vi.fn() })).toThrow(message);
  });

  it('the committed fixture reads, and has a version for every released product', () => {
    const read = (path) => readFileSync(path, 'utf8');
    const tags = fixtureTags(new URL('./fixtures/releases.json', import.meta.url).pathname, { read, warn: vi.fn() });
    expect(UNRELEASED).toEqual(expect.arrayContaining(Object.keys(tags).filter((id) => tags[id] === null)));
  });
});

describe('the token stays out of the bundle', () => {
  it('only next.config.mjs reads GITHUB_TOKEN, and nothing exposes it as NEXT_PUBLIC_ or through next.config env', () => {
    const config = readFileSync(new URL('../next.config.mjs', import.meta.url), 'utf8');
    const env = config.match(/\n  env: \{([^\n]*)\}/)[1];
    expect(env).not.toMatch(/GITHUB_TOKEN|process\.env\b(?!\.)/);
    expect(config).not.toMatch(/NEXT_PUBLIC_GITHUB|NEXT_PUBLIC_\w*TOKEN/);
    // No code that ships reads it: git grep exits 1 when nothing matches.
    let readers = '';
    try {
      readers = execFileSync('git', ['grep', '-l', 'env.GITHUB_TOKEN', '--', 'app', 'middleware.ts', 'worker.js', 'open-next.config.ts', 'wrangler.jsonc'], { encoding: 'utf8', cwd: new URL('..', import.meta.url).pathname });
    } catch (error) {
      if (error.status !== 1) throw error;
    }
    expect(readers).toBe('');
  });
});
