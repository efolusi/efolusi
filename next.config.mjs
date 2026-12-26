import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fixtureTags, latestReleases, releaseRepos, reportFailures } from './app/lib/latest-releases.mjs';
import { pageDates } from './app/lib/page-dates.mjs';
import { pagePaths } from './app/lib/page-paths.mjs';
import { pageSettings } from './app/lib/page-settings.mjs';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
];

// The release marker: the full git sha of this build, in every page's head
// (`<meta name="release">`). CI gives it as GITHUB_SHA; locally it comes from git.
// A build without a valid sha stops, so no page ships a wrong marker.
const releaseSha = process.env.GITHUB_SHA ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (!/^[0-9a-f]{40}$/.test(releaseSha)) throw new Error('release sha is not 40 lowercase hex characters');

// The fields of public/.well-known/security.txt, shown as a file on the home page (SecurityTxt), read here so the
// page always shows the file that is served.
const securityTxt = readFileSync(new URL('./public/.well-known/security.txt', import.meta.url), 'utf8')
  .split('\n')
  .filter((line) => /^[A-Za-z-]+: /.test(line))
  .map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 2)]);

// Every file in public/ as a URL path. Middleware cannot read the disk, so it gets this list through env.
const publicDir = fileURLToPath(new URL('./public', import.meta.url));
const publicFiles = readdirSync(publicDir, { recursive: true, withFileTypes: true })
  // Names starting with _ (_headers, _redirects) are Cloudflare config, never served.
  .filter((entry) => entry.isFile() && !entry.name.startsWith('_'))
  .map((entry) => `/${relative(publicDir, `${entry.parentPath}/${entry.name}`)}`);

// Every page under app/[lang], without the language. Middleware sends any other path to the 404, so it gets this list
// through env too.
const pages = pagePaths(fileURLToPath(new URL('./app', import.meta.url)));

// The day the content of each sitemap page last changed, read from git (app/lib/page-dates.mjs).
const dates = pageDates(fileURLToPath(new URL('.', import.meta.url)));

// The two public answers the contact and privacy pages show (the Turnstile site key, whether the newsletter is open),
// fixed at build time so those pages are prerendered. scripts/page-settings.mjs works them out before the build.
const settings = pageSettings(process.env);

// The newest release tag of each product, read from GitHub on every build so the cards cannot go stale.
// The lookup sends GITHUB_TOKEN when the workflow gives one (authenticated, so the hosted runner's shared rate limit
// does not apply); a local build without it asks unauthenticated. GITHUB_TOKEN is read here only and is never put in
// `env` below, so it is not inlined into the bundle. A failed lookup stops a deploy build (RELEASE_LOOKUP_REQUIRED=1);
// in any other build it leaves that product on "Coming soon" and says so in the build log. RELEASE_FIXTURE names a
// file of versions to use instead, for local pictures; a deploy build refuses it.
// `next build` evaluates this file in several processes (four in Next 15). The first one asks GitHub and hands the
// answer to the processes it starts through EFOLUSI_RELEASES_READ, so one build asks once per repository: eleven
// calls of the sixty an hour GitHub allows without a token, not forty-four.
// Tests import this file, so they skip the network (VITEST) and see no versions.
async function readReleases() {
  if (process.env.VITEST) return {};
  const required = process.env.RELEASE_LOOKUP_REQUIRED === '1';
  const fixture = process.env.RELEASE_FIXTURE;
  if (process.env.EFOLUSI_RELEASES_READ && !(required && fixture)) {
    const read = JSON.parse(process.env.EFOLUSI_RELEASES_READ);
    // a deploy build holds an answer it was handed to the same rule as one it asked for
    if (required) reportFailures({ failed: [], reasons: {}, tags: Object.fromEntries(Object.keys(releaseRepos).map((id) => [id, read[id] ?? null])) }, { required });
    return read;
  }
  let tags;
  if (fixture) tags = fixtureTags(fixture, { required, read: (path) => readFileSync(path, 'utf8') });
  else {
    const result = await latestReleases(releaseRepos, fetch, { token: process.env.GITHUB_TOKEN });
    reportFailures(result, { required });
    tags = result.tags;
  }
  process.env.EFOLUSI_RELEASES_READ = JSON.stringify(tags);
  return tags;
}
const releases = await readReleases();
// Recorded in the build output, so that scripts/deploy-guard.mjs can refuse to deploy a build made from a fixture.
const releaseFixture = process.env.RELEASE_FIXTURE ?? '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_RELEASE_SHA: releaseSha, EFOLUSI_PUBLIC_FILES: JSON.stringify(publicFiles), EFOLUSI_PAGE_PATHS: JSON.stringify(pages), ...settings, EFOLUSI_RELEASES: JSON.stringify(releases), EFOLUSI_RELEASE_FIXTURE: releaseFixture, EFOLUSI_SECURITY_TXT: JSON.stringify(securityTxt), EFOLUSI_PAGE_DATES: JSON.stringify(dates) },
  // app/global-not-found.js renders every unknown URL. The root layout sits
  // under [lang], so without it unknown URLs got an empty error shell.
  experimental: { globalNotFound: true },
  // Every client gets the title, description and share tags in <head>, not streamed into <body> after it: the
  // metadata is static, so blocking on it costs nothing, and a crawler or link preview missing from Next's own list
  // of bots (Lighthouse 13's agent among them) still finds them where it looks.
  htmlLimitedBots: /.*/,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders
      },
      {
        // Every host except production (workers.dev, previews, localhost)
        // is kept out of search indexes, pages and assets alike.
        source: '/(.*)',
        missing: [{ type: 'host', value: 'efolusi.com' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
      },
      // Pages get their CSP from middleware.ts: the hashes of their inline scripts, or a per-request nonce.
      // API routes answer JSON and run no scripts.
      {
        source: '/api/:path*',
        headers: [{ key: 'Content-Security-Policy', value: "default-src 'none'; frame-ancestors 'none'" }]
      }
    ];
  },
  async redirects() {
    // The old unprefixed content URLs moved permanently to their English
    // equivalents. `/` is NOT here: it is the language gateway, and these
    // redirects run before middleware, which would make the guess unreachable.
    const moved = ['about', 'careers', 'token', 'brand', 'privacy', 'terms'];
    return [
      ...moved.map((path) => ({ source: `/${path}`, destination: `/en/${path}`, permanent: true })),
      // The portfolio page became the products page (2026-12-22 redesign).
      { source: '/portfolio', destination: '/en/products', permanent: true },
      ...['en', 'id'].map((lang) => ({ source: `/${lang}/portfolio`, destination: `/${lang}/products`, permanent: true }))
    ];
  }
};

export default nextConfig;

// `next dev` gets the wrangler.jsonc bindings (rate limits) through the OpenNext adapter.
if (process.env.NODE_ENV === 'development') {
  const { initOpenNextCloudflareForDev } = await import('@opennextjs/cloudflare');
  initOpenNextCloudflareForDev();
}
