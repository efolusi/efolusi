/** The repo that holds each product's releases. Products not listed here (Kidstream, Studio) have none yet. */
export const releaseRepos = {
  komando: 'sgnd/komando',
  cops: 'sgnd/cops',
  zoyya: 'sgnd/zoyya',
  trady: 'sgnd/trady',
  kongkow: 'sgnd/kongkow',
  toolips: 'sgnd/toolips',
  cuwan: 'sgnd/cuwan',
  serv: 'sgnd/serv',
  meridian: 'efolusi/meridian',
  glamor: 'efolusi/glamor',
  'design-tokens': 'efolusi/design-tokens'
};

/* A version tag, a pre-release included (v1.0.0-rc.2): the site shows each product's newest tag. */
const TAG = /^v\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/;

/**
 * The newest published release tag of each repo, a pre-release included, from the public GitHub API (no token).
 * GitHub lists releases newest first; a token-less call never sees drafts. A repo with no release is `null` and
 * is not a failure. A lookup that fails (network, rate limit, an answer that is not a version tag) is also `null`,
 * so the site shows "Coming soon" rather than an old number, and the id is listed in `failed` for the caller to report.
 */
export async function latestReleases(repos, fetchImpl = fetch) {
  const tags = {};
  const failed = [];
  await Promise.all(Object.entries(repos).map(async ([id, repo]) => {
    tags[id] = null;
    try {
      const res = await fetchImpl(`https://api.github.com/repos/${repo}/releases?per_page=1`, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'site-build' },
        signal: AbortSignal.timeout(8000)
      });
      if (res.status === 404) return;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = await res.json();
      if (!Array.isArray(list)) throw new Error('not a list of releases');
      if (list.length === 0) return;
      const { tag_name: tag } = list[0];
      if (!TAG.test(tag)) throw new Error('not a version tag');
      tags[id] = tag;
    } catch {
      failed.push(id);
    }
  }));
  return { tags, failed };
}
