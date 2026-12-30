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

/* A version tag, a pre-release included (v1.0.0-rc.2), and the stable form of one (v1.0.0). */
const TAG = /^v\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/;
const STABLE = /^v\d+\.\d+\.\d+$/;

/* How many releases one lookup reads. A stable release with this many newer releases or drafts is not seen. */
const PAGE = 30;

const API = 'https://api.github.com';

/* Why one lookup failed, for the build log: the status and the two rate-limit headers that explain a 403 or 429.
   It is built from the answer only, never from the request, so the token cannot reach it. */
function reasonOf(res) {
  const remaining = res.headers?.get?.('x-ratelimit-remaining');
  const reset = res.headers?.get?.('x-ratelimit-reset');
  return [`HTTP ${res.status}`, remaining != null && `x-ratelimit-remaining ${remaining}`, reset != null && `x-ratelimit-reset ${reset}`].filter(Boolean).join(', ');
}

/**
 * The release tag each product card names, from the GitHub API: the newest stable release (vX.Y.Z, not marked as a
 * pre-release on GitHub), or the newest pre-release while the newest `PAGE` releases hold no stable one.
 * With `token` (the deploy workflow's own GITHUB_TOKEN) the requests are authenticated, which lifts the rate limit a
 * shared hosted runner hits without one; the token goes only into the Authorization header of these requests to
 * api.github.com. Without it (a local build) they go unauthenticated. GitHub lists releases newest first; a token
 * may also see drafts, which never count. A repo with no published release is `null`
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
      const res = await fetchImpl(`${API}/repos/${repo}/releases?per_page=${PAGE}`, { headers, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(reasonOf(res));
      const list = await res.json();
      if (!Array.isArray(list)) throw new Error('not a list of releases');
      const published = list.filter((release) => !release.draft);
      if (published.length === 0) return;
      if (!TAG.test(published[0].tag_name)) throw new Error('not a version tag');
      const stable = published.find((release) => !release.prerelease && STABLE.test(release.tag_name));
      tags[id] = (stable ?? published[0]).tag_name;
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

/* The repositories that may have no published release yet: a required lookup accepts no version from these only. From
   any other one an empty or drafts-only answer is a failure. A listed one that has a release shows its version. */
export const UNRELEASED = ['serv'];

/**
 * The build's answer to the lookup. In a deploy build (RELEASE_LOOKUP_REQUIRED=1) every repository in `tags` has a
 * version or is in UNRELEASED, or it throws, so the site never goes out with a false "Coming soon" on a released
 * product; elsewhere it warns of the failed lookups and the build goes on.
 */
export function reportFailures({ failed, reasons, tags = {} }, { required = false, warn = console.warn } = {}) {
  const without = required ? Object.keys(tags).filter((id) => tags[id] === null && !failed.includes(id) && !UNRELEASED.includes(id)) : [];
  if (failed.length === 0 && without.length === 0) return;
  const detail = [...failed.map((id) => `${id} (${reasons[id]})`), ...without.map((id) => `${id} (no published release in the answer)`)].join(', ');
  if (required) throw new Error(`Release lookup failed for ${detail}. A deploy build stops here rather than show "Coming soon" for a released product.`);
  warn(`WARNING: release lookup failed for ${detail}; the site shows "Coming soon" for them.`);
}

/**
 * The versions of a capture fixture (RELEASE_FIXTURE), for local pictures only: `{ "readAt": <time>, "tags": { id: tag } }`,
 * versions read from GitHub at `readAt`, in place of the lookup. A deploy build refuses it, and the build log names the
 * file and the time. A product the file leaves out has no version.
 */
export function fixtureTags(file, { required = false, read, warn = console.warn }) {
  if (required) throw new Error('RELEASE_FIXTURE is for local pictures only: a deploy build (RELEASE_LOOKUP_REQUIRED=1) refuses it.');
  const { readAt, tags } = JSON.parse(read(file));
  if (!readAt || Number.isNaN(Date.parse(readAt))) throw new Error(`${file}: "readAt" must be the time the versions were read`);
  for (const [id, tag] of Object.entries(tags ?? {})) {
    if (!Object.hasOwn(releaseRepos, id)) throw new Error(`${file}: no product "${id}"`);
    if (tag !== null && !TAG.test(tag)) throw new Error(`${file}: "${tag}" is not a version tag (${id})`);
  }
  warn(`WARNING: release versions come from the fixture ${file}, read from GitHub at ${readAt}. For local pictures only.`);
  return { ...Object.fromEntries(Object.keys(releaseRepos).map((id) => [id, null])), ...tags };
}
