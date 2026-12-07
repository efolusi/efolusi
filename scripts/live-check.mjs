// After a deploy: read the live site until every page in PAGES answers 200 itself (no redirect) and carries the
// release marker (<meta name="release">) of the deployed commit. The new version takes a moment to reach every edge,
// so it tries again; it fails only when the pages never agree.
// Usage (deploy.yml): RELEASE_SHA=<40 hex> [LIVE_ORIGIN=https://efolusi.com] node scripts/live-check.mjs
import { pathToFileURL } from 'node:url';

export const PAGES = ['/en', '/id', '/en/token'];

/** The release sha a page carries, or null. */
export function markerOf(html) {
  return html.match(/<meta name="release" content="([0-9a-f]{40})"\s*\/?>/)?.[1] ?? null;
}

async function readPage({ origin, path, sha, fetch }) {
  try {
    const res = await fetch(`${origin}${path}`, { redirect: 'manual', headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(10_000) });
    if (res.status !== 200) return `${path}: status ${res.status}`;
    const found = markerOf(await res.text());
    if (!found) return `${path}: no release marker`;
    return found === sha ? null : `${path}: release ${found}, expected ${sha}`;
  } catch (error) {
    return `${path}: ${error.message}`;
  }
}

/** Reads every page up to `attempts` times, `pauseMs` apart. Resolves to { ok, attempts, problems }. */
export async function liveCheck({ origin, sha, fetch = globalThis.fetch, attempts = 12, pauseMs = 10_000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => {} }) {
  let problems = [];
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    problems = (await Promise.all(PAGES.map((path) => readPage({ origin, path, sha, fetch })))).filter(Boolean);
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
  console.log(`${origin} serves ${sha} on ${PAGES.join(', ')} (try ${result.attempts}).`);
}
