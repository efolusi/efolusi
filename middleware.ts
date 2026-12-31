import { chooseLanguage, guessRedirectHeaders } from '@efolusi/meridian/lang';
import { NextResponse, type NextRequest } from 'next/server';

import { PAGE_SCRIPT_HASHES, STATIC_SCRIPT_HASHES } from './app/_lib/script-hashes.js';
import { markdownRoute } from './app/lib/agent-pages.js';

/**
 * The language gateway, with the design system's one rule for every Efolusi site (@efolusi/meridian/lang).
 *
 * A visitor on `/` gets, in this order: the language they chose before (the cookie `lang`), the browser's language
 * (`Accept-Language`), the country Cloudflare puts in `cf-ipcountry` (`ID` gives Indonesian), then English. So a
 * browser set to English in Jakarta gets English, and a choice always beats a guess. An old page address without a
 * language (/products) moved for good to the same page under /en. A page under /en or /id sets no cookie: its own
 * script writes `lang` for a year (Path=/, SameSite=Lax, Secure), so only this picker on / reads it.
 *
 * This lives in middleware rather than next.config's redirects because those
 * run BEFORE middleware and cannot see a header or a cookie.
 */

type Locale = 'en' | 'id';

/** The one cookie this site writes: the reader's language. */
const COOKIE = 'lang';

function externalOrigin(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;

  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error('EFOLUSI_EXTERNAL_ORIGIN must be an HTTPS origin without credentials, path, query, or fragment');
  }
  return url.origin;
}

/** Keep Cloudflare's request origin by default; native dev pins its public proxy origin. */
export function languageRedirectUrl(requestUrl: URL, configuredOrigin: string | undefined): URL {
  const origin = externalOrigin(configuredOrigin);
  if (!origin) return new URL(requestUrl.href);
  return new URL(`${requestUrl.pathname}${requestUrl.search}`, origin);
}

/** www.efolusi.com serves nothing of its own: every page moves to the apex. */
export function apexRedirectUrl(requestUrl: URL): URL | null {
  if (requestUrl.hostname !== 'www.efolusi.com') return null;
  // Change only the host. Joining the path onto a base would read "//host" as a new host.
  const url = new URL(requestUrl.href);
  url.protocol = 'https:';
  url.hostname = 'efolusi.com';
  url.port = '';
  return url;
}

/** The host of the Google Tag Manager container and of the Google tag it loads. */
const GOOGLE_TAG = 'https://www.googletagmanager.com';
/** Where Google Analytics receives its hits: Google's CSP guide (no Ads features) and its page on EU data. */
const GOOGLE_ANALYTICS = 'https://*.google-analytics.com https://*.analytics.google.com';

/**
 * The page CSP. script-src names the inline scripts a page may run in one of two ways:
 *
 * - A prerendered page (every page under /en and /id, the 404 of each language among them) lists the sha256 of each
 *   of its inline scripts, read from the built HTML after the build (app/_lib/script-hashes.js,
 *   scripts/csp-hashes.mjs). The HTML is the same for every visitor, so nothing per request goes into it, and the
 *   Worker serves it from the build without rendering.
 * - Anything else (the metadata routes and public files, which run no script, and every page under `next dev`, where
 *   the map is empty) gets a fresh nonce per request. Next reads the nonce from this header on the request and puts
 *   it on its own scripts; the site's two inline scripts are named by hash (STATIC_SCRIPT_HASHES).
 *
 * No 'strict-dynamic': with it, browsers ignore the host list, and Cloudflare
 * injects its beacon as a parser-inserted <script> without a nonce, so the
 * beacon would be blocked. Next's chunks load from 'self'.
 *
 * Cloudflare Turnstile (the contact and newsletter forms) loads its script from
 * challenges.cloudflare.com and runs the challenge in a frame from the same host,
 * so that host is in script-src and frame-src and nowhere else.
 *
 * Google Analytics runs only after the visitor accepts in the consent bar (app/consent/): the bar's loader, a
 * same-origin chunk, adds the Google Tag Manager container from www.googletagmanager.com, which loads the Google tag
 * from the same host and sends its hits to Google Analytics' collection hosts (*.google-analytics.com, and
 * *.analytics.google.com for visitors in the EU, Switzerland and the UK). Allowing the hosts requests nothing: before
 * "Accept" the page names no Google address at all. The container holds only Google's built-in tags and variables,
 * which need no 'unsafe-eval' (a Custom JavaScript variable would, and is not used: docs/consent.md).
 */
export function contentSecurityPolicy(scripts: string[], dev = process.env.NODE_ENV === 'development'): string {
  const turnstile = 'https://challenges.cloudflare.com';
  const inline = scripts.join(' ');
  // Next's dev tooling needs eval for source maps; production stays strict.
  const scriptSrc = dev
    ? `'self' ${inline} 'unsafe-eval' ${turnstile} ${GOOGLE_TAG}`
    : `'self' ${inline} https://static.cloudflareinsights.com ${turnstile} ${GOOGLE_TAG}`;
  return `default-src 'self'; script-src ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data: ${GOOGLE_TAG} ${GOOGLE_ANALYTICS}; font-src 'self'; connect-src 'self' https://cloudflareinsights.com ${GOOGLE_TAG} ${GOOGLE_ANALYTICS}; frame-src ${turnstile}; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`;
}

/** The URL paths of public/, listed by next.config.mjs at build time and parsed once. */
let publicFileSet: Set<string> | undefined;
function publicFiles(): Set<string> {
  publicFileSet ??= new Set(JSON.parse(process.env.EFOLUSI_PUBLIC_FILES ?? '[]') as string[]);
  return publicFileSet;
}

/** The pages under each language without it ('' is the home page, '/about'), listed by next.config.mjs at build time
    from app/[lang] and parsed once. The 404 page is not among them: a request for it gets the 404 like any other
    unknown URL. */
const NOT_FOUND_PAGE = '/not-found';
let pagePathSet: Set<string> | undefined;
function isPage(path: string): boolean {
  pagePathSet ??= new Set((JSON.parse(process.env.EFOLUSI_PAGE_PATHS ?? '[]') as string[]).filter((p) => p !== NOT_FOUND_PAGE));
  return pagePathSet.has(path);
}

function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/** Request headers for the render: the nonce (none for a prerendered page) and the policy. */
function renderHeaders(source: Headers, nonce: string | null, policy: string): Headers {
  const headers = new Headers(source);
  if (nonce) headers.set('x-nonce', nonce);
  else headers.delete('x-nonce');
  headers.set('Content-Security-Policy', policy);
  return headers;
}

/** The policy of the page that renders at `path` (after any rewrite), and its nonce: none for a prerendered page. */
export function pagePolicy(path: string): { nonce: string | null; policy: string } {
  const hashes = Object.hasOwn(PAGE_SCRIPT_HASHES, path) ? PAGE_SCRIPT_HASHES[path] : null;
  if (hashes) return { nonce: null, policy: contentSecurityPolicy(hashes) };
  const nonce = newNonce();
  return { nonce, policy: contentSecurityPolicy([`'nonce-${nonce}'`, ...STATIC_SCRIPT_HASHES]) };
}

/** What Next sends with a page rendered per request; a prerendered page gets it too, so no shared cache keeps a page
    (and its CSP) past the next deploy. Without it the build cache answers with s-maxage of a year. */
const PAGE_CACHE_CONTROL = 'private, no-cache, no-store, max-age=0, must-revalidate';

/** The page at `path` (after any rewrite): its render gets the policy and nonce on the request, the reader gets the
    policy on the response. A rewrite to the 404 page carries status 404, which the Worker sends with the page it
    serves from the build. */
function servePage(request: NextRequest, path: string, rewrite?: URL, status?: number): NextResponse {
  const { nonce, policy } = pagePolicy(path);
  const init = { request: { headers: renderHeaders(request.headers, nonce, policy) }, ...(status ? { status } : {}) };
  const response = rewrite ? NextResponse.rewrite(rewrite, init) : NextResponse.next(init);
  response.headers.set('Content-Security-Policy', policy);
  if (!nonce) response.headers.set('Cache-Control', PAGE_CACHE_CONTROL);
  return response;
}

/** The prerendered 404 of `locale`, with status 404, for a URL no page claims. */
function serveNotFound(request: NextRequest, locale: Locale): NextResponse {
  const target = request.nextUrl.clone();
  target.pathname = `/${locale}${NOT_FOUND_PAGE}`;
  return servePage(request, target.pathname, target, 404);
}

export function middleware(request: NextRequest) {
  const apex = apexRedirectUrl(new URL(request.url));
  if (apex) return NextResponse.redirect(apex, 301);

  const { pathname } = request.nextUrl;

  // The exact metadata routes (app/robots.txt, app/sitemap.js, app/llms.txt, app/llms-full.txt) and every file in public/ take no locale.
  // Any other dotted path (/nope.php) has no file and falls through to the branded 404 below.
  if (/^\/(robots\.txt|sitemap\.xml|llms\.txt|llms-full\.txt)$/.test(pathname) || publicFiles().has(pathname)) {
    return servePage(request, pathname);
  }

  // The Markdown copy of a page (/en/about.md), built with the site. No shared cache keeps it past the next deploy, as
  // for the page itself.
  const copy = markdownRoute(pathname);
  if (copy) {
    const target = request.nextUrl.clone();
    target.pathname = copy;
    const response = servePage(request, copy, target);
    response.headers.set('Cache-Control', PAGE_CACHE_CONTROL);
    return response;
  }

  // A page under /en or /id is the same for every reader and sets no cookie: the page's own script remembers the
  // language (app/components/RememberLanguage.jsx).
  const onLocalePath = /^\/(en|id)(\/.*)?$/.exec(pathname);
  if (onLocalePath) {
    return isPage(onLocalePath[2] ?? '') ? servePage(request, pathname) : serveNotFound(request, onLocalePath[1] as Locale);
  }

  // An old page address without a language (/products, /newsletter/confirmed) moved for good to the same page under
  // /en, with its query. A permanent redirect may be kept by any cache: its target does not depend on who asks.
  if (pathname !== '/' && isPage(pathname)) {
    // From request.url, not NextURL, which writes its search back through URLSearchParams. On the Worker the URL that
    // reaches middleware is already normalised (%20 arrives as +), so the query keeps its meaning, not its bytes.
    const moved = languageRedirectUrl(new URL(request.url), process.env.EFOLUSI_EXTERNAL_ORIGIN);
    moved.pathname = `/en${pathname}`;
    return NextResponse.redirect(moved, 308);
  }

  const locale = chooseLanguage(request, { cookie: COOKIE }).lang as Locale;

  // Any other path outside both locales names no page: the 404 of the reader's language. The URL stays as typed.
  if (pathname !== '/') return serveNotFound(request, locale);

  const url = languageRedirectUrl(request.nextUrl, process.env.EFOLUSI_EXTERNAL_ORIGIN);
  url.pathname = `/${locale}`;
  // 307, not 308, and no shared cache: the destination depends on who is asking, so it must never be kept as a fact
  // about this URL.
  const response = NextResponse.redirect(url, 307);
  for (const [name, value] of Object.entries(guessRedirectHeaders())) response.headers.set(name, value);
  return response;
}

export const config = {
  // Every page and every 404 need the CSP; built assets, API routes and /healthz do not (app/global-not-found.js answers
  // an unknown path under the first two). /healthz takes no language: without this it would get the 404 page.
  matcher: ['/((?!_next/static|_next/image|api/|healthz$).*)'],
};
