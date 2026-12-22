import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { latestReleases, releaseRepos } from '../app/lib/latest-releases.mjs';
import { PRODUCTS } from '../app/dictionaries/site.mjs';

const repos = { komando: 'sgnd/komando', cops: 'sgnd/cops', cuwan: 'sgnd/cuwan', trady: 'sgnd/trady', toolips: 'sgnd/toolips' };

const answer = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const list = (...tags) => answer(200, tags.map((tag_name) => ({ tag_name })));

describe('release tags come from the repos, never from the source (EF23)', () => {
  it('asks for the newest release of each repo, a pre-release included', async () => {
    const asked = [];
    await latestReleases({ cops: 'sgnd/cops' }, async (url) => {
      asked.push(url);
      return list('v1.0.0-rc.2');
    });
    expect(asked).toEqual(['https://api.github.com/repos/sgnd/cops/releases?per_page=1']);
  });

  it('reads the newest release tag of each repo, a pre-release tag as it is', async () => {
    const fetchImpl = async (url) => (url.includes('/sgnd/komando/') ? list('v0.17.0') : url.includes('/sgnd/cops/') ? list('v1.0.0-rc.2') : list('v0.0.1'));
    const { tags, failed } = await latestReleases(repos, fetchImpl);
    expect(tags).toEqual({ komando: 'v0.17.0', cops: 'v1.0.0-rc.2', cuwan: 'v0.0.1', trady: 'v0.0.1', toolips: 'v0.0.1' });
    expect(failed).toEqual([]);
  });

  it('a repo without a release, or with none published, has no tag, and that is not a failure', async () => {
    const { tags, failed } = await latestReleases({ zoyya: 'sgnd/zoyya', serv: 'sgnd/serv' }, async (url) =>
      url.includes('zoyya') ? answer(200, []) : answer(404, { message: 'Not Found' })
    );
    expect(tags).toEqual({ zoyya: null, serv: null });
    expect(failed).toEqual([]);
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
    expect(failed.sort()).toEqual(['cops', 'komando', 'toolips', 'trady']);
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
