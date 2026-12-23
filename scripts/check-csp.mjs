// Reads every page of a running site and checks that its CSP lets each inline script run: by its sha256 (the
// prerendered pages) or by the nonce of that response (the pages rendered per request). A script the policy does not
// name would be blocked in the browser, and the page would stop working (theme, entrance, Next's hydration). It also
// fails on a hash the page has no script for: the policy allows nothing the page does not run.
// With RELEASE_SHA set (after a deploy) a URL counts only when the release that answers it is that one: for a short
// time after a deploy some requests still reach the version before it (seen on the v0.4.5 deploy: /id.rsc answered
// by v0.4.4 with its 500 and its /id policy, the request before and after it by v0.4.5). Such a URL is asked again,
// as scripts/live-check.mjs asks its pages, and fails only when it never answers from this release.
// Usage: [RELEASE_SHA=<40 hex>] node scripts/check-csp.mjs <origin>   (a local preview: http://localhost:8787; the live
// site after a deploy)
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { expectedPages, hashSource, inlineScripts } from './csp-hashes.mjs';
import { markerOf } from './live-check.mjs';

/** The problems of one page: each inline script the policy would block, each hash with no script on the page, and a
    policy that allows any inline script or eval. */
export function scriptProblems(html, policy) {
  const scriptSrc = /(?:^|;)\s*script-src ([^;]*)/.exec(policy ?? '')?.[1]?.trim().split(/\s+/) ?? [];
  if (!scriptSrc.length) return ['no script-src in the CSP'];
  const problems = [];
  for (const loose of ["'unsafe-inline'", "'unsafe-eval'"]) if (scriptSrc.includes(loose)) problems.push(`script-src allows ${loose}`);
  const scripts = inlineScripts(html);
  const used = new Set();
  for (const { attrs, body } of scripts) {
    const nonce = /\snonce\s*=\s*"([^"]*)"/i.exec(attrs)?.[1];
    const hash = hashSource(body);
    used.add(hash);
    if (nonce && scriptSrc.includes(`'nonce-${nonce}'`)) continue;
    if (scriptSrc.includes(hash)) continue;
    problems.push(`inline script not allowed: ${body.slice(0, 60).replace(/\s+/g, ' ')}`);
  }
  for (const source of scriptSrc) if (source.startsWith("'sha256-") && !used.has(source)) problems.push(`hash with no script on the page: ${source}`);
  return problems;
}

/** URLs no page claims: each gets the prerendered 404 of its language, with status 404. The last four are URLs of
    Next's data routes, which worker.js sends on as unknown paths (app/_lib/data-paths.js). */
export const UNKNOWN = ['/en/csp-check-unknown', '/id/csp-check-unknown', '/csp-check-unknown', '/en.rsc', '/id.rsc', '/en/about.rsc', '/_next/data/csp-check/en.json'];

/** Every page under /en and /id, and the unknown URLs, each with the status it must answer. */
export function pagesToCheck(appDir) {
  const pages = expectedPages(appDir).map((path) => [path, path.endsWith('/not-found') ? 404 : 200]);
  return [...pages, ...UNKNOWN.map((path) => [path, 404])];
}

/** One URL: fetched until the release `release` answers it (when given), at most `attempts` times, `pauseMs` apart.
    Resolves to { status, html, policy, from } of the last answer; `from` is its release marker or null. */
export async function readUrl({ origin, path, release, fetch, attempts, pauseMs, sleep }) {
  let answer;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const res = await fetch(`${origin}${path}`, { redirect: 'manual', headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(15_000) });
    const html = await res.text();
    answer = { status: res.status, html, policy: res.headers.get('content-security-policy'), from: markerOf(html) };
    if (!release || answer.from === release) return answer;
    if (attempt < attempts) await sleep(pauseMs);
  }
  return answer;
}

/** Every URL of pagesToCheck against a running site. Resolves to { problems, scripts, largest, count }. */
export async function checkSite({ origin, appDir, release = null, fetch = globalThis.fetch, attempts = 12, pauseMs = 5_000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const problems = [];
  let scripts = 0;
  let largest = { path: '', bytes: 0 };
  const pages = pagesToCheck(appDir);
  for (const [path, want] of pages) {
    const { status, html, policy, from } = await readUrl({ origin, path, release, fetch, attempts, pauseMs, sleep });
    if (release && from !== release) problems.push(`${path}: answered by release ${from ?? 'unknown (no marker)'}, expected ${release}`);
    if (status !== want) problems.push(`${path}: status ${status}, expected ${want}`);
    scripts += inlineScripts(html).length;
    const bytes = (policy ?? '').length;
    if (bytes > largest.bytes) largest = { path, bytes };
    for (const problem of scriptProblems(html, policy)) problems.push(`${path}: ${problem}`);
  }
  return { problems, scripts, largest, count: pages.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const origin = process.argv[2] ?? '';
  const release = process.env.RELEASE_SHA || null;
  if (!/^https?:\/\/[a-z0-9.-]+(:\d+)?$/.test(origin) || (release && !/^[0-9a-f]{40}$/.test(release))) {
    console.error('usage: [RELEASE_SHA=<40 hex>] node scripts/check-csp.mjs <origin>, such as http://localhost:8787');
    process.exit(2);
  }
  const appDir = join(fileURLToPath(new URL('..', import.meta.url)), 'app');
  const { problems, scripts, largest, count } = await checkSite({ origin, appDir, release });
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`CSP covers all ${scripts} inline scripts on ${count} pages of ${origin}${release ? `, every one answered by ${release}` : ''}, with no extra hash; largest CSP ${largest.bytes} bytes (${largest.path}).`);
}
