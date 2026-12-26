// After a deploy: read the live site until every page in PAGES answers 200 itself (no redirect) and carries the
// release marker (<meta name="release">) of the deployed commit. The new version takes a moment to reach every edge,
// so it tries again; it fails only when the pages never agree. On /en/products it also reads that the products that
// certainly have releases show a version tag and not "Coming soon": a failed release lookup at build time once
// published "Coming soon" on every released product. /healthz must answer JSON that names the same commit.
// Usage (deploy.yml): RELEASE_SHA=<40 hex> [LIVE_ORIGIN=https://efolusi.com] node scripts/live-check.mjs
import { pathToFileURL } from 'node:url';

export const PAGES = ['/en', '/id', '/en/token', '/en/products'];

/* Products with published releases for good, so their cards on /en/products must show a tag. */
export const RELEASED = { '/en/products': ['komando', 'cops'] };

export const HEALTH_PATH = '/healthz';

/** For each id, the problem with its card on the products page (no card, or no version tag), or nothing. */
export function versionProblems(html, ids) {
  return ids.flatMap((id) => {
    const at = html.indexOf(`id="${id}"`);
    if (at === -1) return [`${id}: no card`];
    const next = html.indexOf('class="card pcard"', at);
    const card = html.slice(at, next === -1 ? undefined : next);
    if (/class="badge badge-ver">v\d+\.\d+\.\d+[^<]*</.test(card)) return [];
    return [/badge-soon/.test(card) ? `${id}: shows "Coming soon", not its version` : `${id}: no version tag`];
  });
}

/** The release sha a page carries, or null. */
export function markerOf(html) {
  return html.match(/<meta name="release" content="([0-9a-f]{40})"\s*\/?>/)?.[1] ?? null;
}

const ask = (fetch, url) => fetch(url, { redirect: 'manual', headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(10_000) });

async function readHealth({ origin, sha, fetch }) {
  try {
    const res = await ask(fetch, `${origin}${HEALTH_PATH}`);
    if (res.status !== 200) return `${HEALTH_PATH}: status ${res.status}`;
    const body = JSON.parse(await res.text());
    if (body?.ok !== true) return `${HEALTH_PATH}: not ok`;
    return body.release === sha ? null : `${HEALTH_PATH}: release ${body.release}, expected ${sha}`;
  } catch (error) {
    return `${HEALTH_PATH}: ${error.message}`;
  }
}

async function readPage({ origin, path, sha, fetch }) {
  try {
    const res = await ask(fetch, `${origin}${path}`);
    if (res.status !== 200) return `${path}: status ${res.status}`;
    const html = await res.text();
    const found = markerOf(html);
    if (!found) return `${path}: no release marker`;
    if (found !== sha) return `${path}: release ${found}, expected ${sha}`;
    const problems = versionProblems(html, RELEASED[path] ?? []);
    return problems.length ? `${path}: ${problems.join(', ')}` : null;
  } catch (error) {
    return `${path}: ${error.message}`;
  }
}

/** Reads every page and /healthz up to `attempts` times, `pauseMs` apart. Resolves to { ok, attempts, problems }. */
export async function liveCheck({ origin, sha, fetch = globalThis.fetch, attempts = 12, pauseMs = 10_000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => {} }) {
  let problems = [];
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const reads = [...PAGES.map((path) => readPage({ origin, path, sha, fetch })), readHealth({ origin, sha, fetch })];
    problems = (await Promise.all(reads)).filter(Boolean);
    if (problems.length === 0) return { ok: true, attempts: attempt, problems };
    log(`attempt ${attempt} of ${attempts}: ${problems.join('; ')}`);
    if (attempt < attempts) await sleep(pauseMs);
  }
  return { ok: false, attempts, problems };
}

/** The job's error when the pages never agree. The Worker is already deployed by then, so it says so. */
export function failureMessage({ origin, sha, attempts, problems }) {
  return [
    `The deploy step finished, but ${origin} does not serve ${sha} on every page after ${attempts} tries, so the site may serve this release in part:`,
    ...problems,
    'To go back, run the Deploy workflow by hand on the previous tag.'
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sha = process.env.RELEASE_SHA ?? '';
  const origin = process.env.LIVE_ORIGIN ?? 'https://efolusi.com';
  if (!/^[0-9a-f]{40}$/.test(sha)) {
    console.error('RELEASE_SHA must be the 40-character sha of the deployed commit.');
    process.exit(2);
  }
  if (!/^https:\/\/[a-z0-9.-]+$/.test(origin)) {
    console.error('LIVE_ORIGIN must be https://<host> with no path.');
    process.exit(2);
  }
  const result = await liveCheck({ origin, sha, log: (line) => console.log(line) });
  if (!result.ok) {
    console.error(failureMessage({ origin, sha, attempts: result.attempts, problems: result.problems }));
    process.exit(1);
  }
  console.log(`${origin} serves ${sha} on ${[...PAGES, HEALTH_PATH].join(', ')} (try ${result.attempts}).`);
}
