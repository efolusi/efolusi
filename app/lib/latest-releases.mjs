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

const API = 'https://api.github.com';

/* Why one lookup failed, for the build log: the status and the two rate-limit headers that explain a 403 or 429.
   It is built from the answer only, never from the request, so the token cannot reach it. */
function reasonOf(res) {
  const remaining = res.headers?.get?.('x-ratelimit-remaining');
  const reset = res.headers?.get?.('x-ratelimit-reset');
  return [`HTTP ${res.status}`, remaining != null && `x-ratelimit-remaining ${remaining}`, reset != null && `x-ratelimit-reset ${reset}`].filter(Boolean).join(', ');
}

/**
 * The newest published release tag of each repo, a pre-release included, from the GitHub API.
 * With `token` (the deploy workflow's own GITHUB_TOKEN) the requests are authenticated, which lifts the rate limit a
 * shared hosted runner hits without one; the token goes only into the Authorization header of these requests to
 * api.github.com. Without it (a local build) they go unauthenticated. GitHub lists releases newest first; a token
 * may also see drafts, so the newest release that is not a draft counts. A repo with no published release is `null`
 * and is not a failure. Every repo in `releaseRepos` exists, so a 404 is a failure, as is any other lookup that
 * fails (network, rate limit, an answer that is not a version tag): it is `null` too and its id is listed in `failed`, with the reason in `reasons` (status and rate-limit headers, never
 * the token), for the caller to report or to stop the build.
 */
export async function latestReleases(repos, fetchImpl = fetch, { token } = {}) {
  const tags = {};
  const failed = [];
  const reasons = {};
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'site-build', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  await Promise.all(Object.entries(repos).map(async ([id, repo]) => {
    tags[id] = null;
    try {
      const res = await fetchImpl(`${API}/repos/${repo}/releases?per_page=10`, { headers, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(reasonOf(res));
      const list = await res.json();
      if (!Array.isArray(list)) throw new Error('not a list of releases');
      const published = list.find((release) => !release.draft);
      if (!published) return;
      const { tag_name: tag } = published;
      if (!TAG.test(tag)) throw new Error('not a version tag');
      tags[id] = tag;
    } catch (error) {
      failed.push(id);
      // Our own messages carry the status; any other error (a timeout, a network failure, no fetch at all) gives its
      // class, message and cause code, so a failure of every repo at once shows what it was. The token is cut out.
      const cause = error?.cause?.code ? ` (${error.cause.code})` : '';
      const reason = error?.constructor === Error ? error.message : `${error?.name ?? 'Error'}: ${error?.message ?? String(error)}${cause}`;
      reasons[id] = token ? reason.split(token).join('[redacted]') : reason;
    }
  }));
  failed.sort();
  return { tags, failed, reasons };
}

/**
 * The build's answer to a failed lookup. In a deploy build (RELEASE_LOOKUP_REQUIRED=1) it throws, so the site never
 * goes out with a false "Coming soon" on a released product; elsewhere it warns and the build goes on.
 */
export function reportFailures({ failed, reasons }, { required = false, warn = console.warn } = {}) {
  if (failed.length === 0) return;
  const detail = failed.map((id) => `${id} (${reasons[id]})`).join(', ');
  if (required) throw new Error(`Release lookup failed for ${detail}. A deploy build stops here rather than show "Coming soon" for a released product.`);
  warn(`WARNING: release lookup failed for ${detail}; the site shows "Coming soon" for them.`);
}
