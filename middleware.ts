import { NextResponse, type NextRequest } from 'next/server';

import { LOCALE_HEADER } from './app/_lib/locale-header.js';
import { PAGE_SCRIPT_HASHES, STATIC_SCRIPT_HASHES } from './app/_lib/script-hashes.js';

/**
 * The language gateway.
 *
 * A visitor landing on `/` is sent to the language their location suggests:
 * Indonesia gets `/id`, everywhere else gets `/en`. Cloudflare resolves the
 * country at the edge and puts it in `cf-ipcountry`, so this costs no lookup
 * and no third-party call.
 *
 * A CHOICE ALWAYS BEATS A GUESS. Every visit to a language path writes
 * `lang`, and this handler reads that cookie first — so someone in Jakarta who
 * switched to English stays in English on their next visit, and the guess only
 * runs for people who have never expressed one.
 *
 * This lives in middleware rather than next.config's redirects because those
 * run BEFORE middleware and cannot see a header or a cookie.
 */

const LOCALES = ['en', 'id'] as const;
type Locale = (typeof LOCALES)[number];

const COOKIE = 'lang';
/** A year: long enough that the choice survives, short enough to lapse. */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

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

/**
 * The request headers a page render receives, with the locale it renders in.
 * app/global-not-found.js gets no params, so this is how an unknown URL's 404
 * learns its language. Any incoming value is overwritten, never trusted.
 */
export function withLocaleHeader(source: Headers, locale: Locale): Headers {
  const headers = new Headers(source);
  headers.set(LOCALE_HEADER, locale);
  return headers;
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

/**
 * The page CSP. script-src names the inline scripts a page may run in one of two ways:
 *
 * - A prerendered page (every page under /en and /id except the ones that read a setting per request) lists the
 *   sha256 of each of its inline scripts, read from the built HTML after the build (app/_lib/script-hashes.js,
 *   scripts/csp-hashes.mjs). The HTML is the same for every visitor, so nothing per request goes into it, and the
 *   Worker serves it from the build without rendering.
 * - Any other page (contact and privacy, which read the Turnstile and newsletter settings per request, the 404, and
 *   every page under `next dev`) gets a fresh nonce per request. Next reads the nonce from this header on the
 *   request and puts it on its own scripts; the site's two inline scripts are named by hash (STATIC_SCRIPT_HASHES).
 *
 * No 'strict-dynamic': with it, browsers ignore the host list, and Cloudflare
 * injects its beacon as a parser-inserted <script> without a nonce, so the
 * beacon would be blocked. Next's chunks load from 'self'.
 *
 * Cloudflare Turnstile (the contact and newsletter forms) loads its script from
 * challenges.cloudflare.com and runs the challenge in a frame from the same host,
 * so that host is in script-src and frame-src and nowhere else.
 */
export function contentSecurityPolicy(scripts: string[], dev = process.env.NODE_ENV === 'development'): string {
  const turnstile = 'https://challenges.cloudflare.com';
  const inline = scripts.join(' ');
  // Next's dev tooling needs eval for source maps; production stays strict.
  const scriptSrc = dev
    ? `'self' ${inline} 'unsafe-eval' ${turnstile}`
    : `'self' ${inline} https://static.cloudflareinsights.com ${turnstile}`;
  return `default-src 'self'; script-src ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; frame-src ${turnstile}; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`;
}

/** The URL paths of public/, listed by next.config.mjs at build time and parsed once. */
let publicFileSet: Set<string> | undefined;
function publicFiles(): Set<string> {
  publicFileSet ??= new Set(JSON.parse(process.env.EFOLUSI_PUBLIC_FILES ?? '[]') as string[]);
  return publicFileSet;
}

function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/** Request headers for the render: the nonce (none for a prerendered page), the policy, and the locale when known. */
function renderHeaders(source: Headers, nonce: string | null, policy: string, locale?: Locale): Headers {
  const headers = locale ? withLocaleHeader(source, locale) : new Headers(source);
  if (nonce) headers.set('x-nonce', nonce);
  else headers.delete('x-nonce');
  headers.set('Content-Security-Policy', policy);
  return headers;
}

function isLocale(value: string | undefined): value is Locale {
  return value === 'en' || value === 'id';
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

/** The page at `path` (after any rewrite): its render gets the policy, nonce and locale on the request, the reader
    gets the policy on the response. */
function servePage(request: NextRequest, path: string, locale?: Locale, rewrite?: URL): NextResponse {
  const { nonce, policy } = pagePolicy(path);
  const init = { request: { headers: renderHeaders(request.headers, nonce, policy, locale) } };
  const response = rewrite ? NextResponse.rewrite(rewrite, init) : NextResponse.next(init);
  response.headers.set('Content-Security-Policy', policy);
  if (!nonce) response.headers.set('Cache-Control', PAGE_CACHE_CONTROL);
  return response;
}

export function middleware(request: NextRequest) {
  const apex = apexRedirectUrl(new URL(request.url));
  if (apex) return NextResponse.redirect(apex, 301);

  const { pathname } = request.nextUrl;

  // The exact metadata routes (app/robots.js, app/sitemap.js, app/llms.txt) and every file in public/ take no locale.
  // Any other dotted path (/nope.php) has no file and falls through to the branded 404 below.
  if (/^\/(robots\.txt|sitemap\.xml|llms\.txt)$/.test(pathname) || publicFiles().has(pathname)) {
    return servePage(request, pathname);
  }

  // Remember the language the reader is actually in, including a manual switch.
  const onLocalePath = /^\/(en|id)(\/|$)/.exec(pathname);
  if (onLocalePath) {
    const current = onLocalePath[1] as Locale;
    const response = servePage(request, pathname, current);
    if (request.cookies.get(COOKIE)?.value !== current) {
      response.cookies.set(COOKIE, current, {
        maxAge: COOKIE_MAX_AGE,
        path: '/',
        sameSite: 'lax',
      });
      // A shared cache must never store a response that sets a cookie.
      response.headers.set('Cache-Control', 'private, no-store');
    }
    return response;
  }

  const stored = request.cookies.get(COOKIE)?.value;
  const country = request.headers.get('cf-ipcountry');
  const locale: Locale = isLocale(stored) ? stored : country === 'ID' ? 'id' : 'en';

  // A page path outside both locales has no page. Render the branded 404 in
  // the reader's language (the URL stays as typed, the status stays 404).
  if (pathname !== '/') {
    // Same origin, path set on a copy: the Worker serves the rewrite itself.
    const target = request.nextUrl.clone();
    target.pathname = `/${locale}${pathname}`;
    return servePage(request, target.pathname, locale, target);
  }

  const url = languageRedirectUrl(request.nextUrl, process.env.EFOLUSI_EXTERNAL_ORIGIN);
  url.pathname = `/${locale}`;
  // 307, not 308: the destination depends on who is asking, so it must never
  // be cached as a permanent fact about this URL.
  return NextResponse.redirect(url, 307);
}

export const config = {
  // Every page and the global 404 need the CSP; built assets and API routes do not.
  matcher: ['/((?!_next/static|_next/image|api/).*)'],
};
