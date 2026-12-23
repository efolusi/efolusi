// After `opennextjs-cloudflare build`, before the deploy: allow each prerendered page's inline scripts by hash.
//
// The pages under /en and /id are prerendered (no per-request nonce can reach their HTML), so the page CSP names each
// inline script by its sha256 (middleware.ts, app/_lib/script-hashes.js). This reads every prerendered page the Worker
// will serve, hashes its inline scripts and writes the list into the built middleware in place of the placeholder.
// It stops the deploy when a page that should be prerendered is not (a page that reads a request header or cookie is
// rendered per request, the cost that Error 1102 came from), when a page still carries a nonce, or when the built
// middleware has no placeholder to fill.
// Usage: node scripts/csp-hashes.mjs [.open-next folder]
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PLACEHOLDER = '__EFOLUSI_PAGE_SCRIPT_HASHES__';
const LOCALES = ['en', 'id'];
// A script the browser runs: no type, or a JavaScript one. JSON-LD and other data blocks are not run, so the CSP
// does not apply to them.
const RUNS = /^(|text\/javascript|application\/javascript|module)$/i;

/** The text of every inline script in `html` that the browser runs, in document order. */
export function inlineScripts(html) {
  const out = [];
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (/\ssrc\s*=/i.test(attrs)) continue;
    const type = /\stype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
    if (type && !RUNS.test((type[1] ?? type[2] ?? type[3]).trim())) continue;
    out.push({ attrs, body });
  }
  return out;
}

/** The CSP source that allows a script with exactly this text. */
export function hashSource(text) {
  return `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
}

/** The CSP sources of a page's inline scripts, each once. Throws when a script carries a nonce. */
export function pageSources(html, path = 'page') {
  const sources = [];
  for (const { attrs, body } of inlineScripts(html)) {
    if (/\snonce\s*=/i.test(attrs)) throw new Error(`${path}: an inline script carries a nonce, so the page was rendered per request`);
    const source = hashSource(body);
    if (!sources.includes(source)) sources.push(source);
  }
  return sources;
}

/** The URL paths that must be prerendered: every page under app/[lang] that does not ask for a request (connection()),
    in both languages. */
export function expectedPages(appDir) {
  const pages = [];
  const walk = (dir, url) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name), `${url}/${entry.name}`);
      else if (/^page\.[jt]sx?$/.test(entry.name) && !/\bconnection\(\)/.test(readFileSync(join(dir, entry.name), 'utf8'))) {
        for (const lang of LOCALES) pages.push(`/${lang}${url}`);
      }
    }
  };
  walk(join(appDir, '[lang]'), '');
  return pages.sort();
}

/** Path to HTML of every prerendered page in the OpenNext build (.open-next/cache/<build>/route-cache/APP_PAGE). */
export function builtPages(openNextDir) {
  const pages = {};
  const cacheRoot = join(openNextDir, 'cache');
  if (!existsSync(cacheRoot)) return pages;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.name.endsWith('.cache') && file.split(sep).includes('APP_PAGE')) {
        // .../APP_PAGE/<key>/$/en/about.cache serves /en/about.
        const path = `/${file.split(`${sep}$${sep}`)[1].split(sep).join('/').replace(/\.cache$/, '')}`;
        pages[path] = JSON.parse(readFileSync(file, 'utf8')).html;
      }
    }
  };
  walk(cacheRoot);
  return pages;
}

/** The map the middleware gets, or throws with every problem found. */
export function pageHashes({ appDir, openNextDir }) {
  const built = builtPages(openNextDir);
  const missing = expectedPages(appDir).filter((path) => typeof built[path] !== 'string');
  if (missing.length) throw new Error(`not prerendered (rendered per request instead): ${missing.join(', ')}`);
  return Object.fromEntries(Object.entries(built).sort().map(([path, html]) => [path, pageSources(html, path)]));
}

/** Writes the map into every built file that holds the placeholder; returns those files. */
export function fillMiddleware(openNextDir, map) {
  const literal = JSON.stringify(JSON.stringify(map));
  const filled = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== 'assets' && entry.name !== 'cache') walk(file);
      } else if (/\.(m?js)$/.test(entry.name)) {
        const text = readFileSync(file, 'utf8');
        if (!text.includes(PLACEHOLDER)) continue;
        writeFileSync(file, text.replace(/(["'])__EFOLUSI_PAGE_SCRIPT_HASHES__\1/g, literal));
        if (readFileSync(file, 'utf8').includes(PLACEHOLDER)) throw new Error(`${file}: the placeholder is not a plain string literal`);
        filled.push(file);
      }
    }
  };
  walk(openNextDir);
  if (!filled.some((file) => file.split(sep).includes('middleware'))) throw new Error('no built middleware holds the placeholder (already filled, or the build changed)');
  return filled;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const openNextDir = process.argv[2] ?? join(root, '.open-next');
  try {
    const map = pageHashes({ appDir: join(root, 'app'), openNextDir });
    const files = fillMiddleware(openNextDir, map);
    const count = Object.values(map).reduce((n, list) => n + list.length, 0);
    console.log(`CSP: ${Object.keys(map).length} prerendered pages, ${count} inline script hashes, written into ${files.map((f) => relative(root, f)).join(', ')}`);
  } catch (error) {
    console.error(`csp-hashes: ${error.message}`);
    process.exit(1);
  }
}
