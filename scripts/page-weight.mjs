/* What a first visit to a page downloads from the site itself: the HTML, and every stylesheet, script, preloaded file and
   picture the HTML names. Text is weighed as gzip, whatever the server sends, so a preview and the live site compare; fonts
   and pictures as they are. Not counted: fonts and pictures
   that only a stylesheet names, the icons of the tab and the home screen, the script for browsers without modules, files of
   other hosts, and what a script asks for later.
   `node scripts/page-weight.mjs <site>` prints one line per page. With `--check` it also fails when a page passes its limit
   in page-weight.json: KiB, 10 percent over what the live site weighed on 2026-12-31. A page that needs more gets a new
   limit in the same change, with the reason in the pull request. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { pagePaths } from '../app/lib/page-paths.mjs';

const PAGES = pagePaths(fileURLToPath(new URL('../app', import.meta.url)));
const PATHS = ['en', 'id'].flatMap((lang) => PAGES.map((page) => `/${lang}${page}`));

const KINDS = [
  ['css', /\.css$/],
  ['js', /\.js$/],
  ['font', /\.woff2?$/]
];
const kindOf = (path) => KINDS.find(([, pattern]) => pattern.test(path))?.[0] ?? 'picture';
const isText = (path) => /\.(css|js|svg|json)$/.test(path);
const attribute = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`, 'i').exec(tag)?.[1]?.replaceAll('&amp;', '&');

/** The addresses the HTML itself makes a browser download, on the same host, each once. */
export function filesOf(html, page) {
  const found = new Set();
  for (const [tag, name] of html.matchAll(/<(link|script|img)\b[^>]*>/gi)) {
    // A browser that knows modules, which is every one the site supports, does not load a nomodule script.
    if (/\snomodule\b/i.test(tag)) continue;
    const address = attribute(tag, name.toLowerCase() === 'link' ? 'href' : 'src');
    if (!address || address.startsWith('data:')) continue;
    if (name.toLowerCase() === 'link' && !/^(stylesheet|preload|modulepreload)$/i.test(attribute(tag, 'rel') ?? '')) continue;
    const url = new URL(address, page);
    if (url.origin === new URL(page).origin) found.add(url.href);
  }
  return [...found];
}

const read = async (address) => {
  const answer = await fetch(address, { headers: { accept: 'text/html,*/*' }, redirect: 'manual', signal: AbortSignal.timeout(20_000) });
  // A redirect is not followed: it would weigh another page under this name. The 404 page is a page people see too, and it answers 404 as it should.
  if (!answer.ok && !(answer.status === 404 && new URL(address).pathname.endsWith('/not-found'))) throw new Error(`${address} answers ${answer.status}`);
  return Buffer.from(await answer.arrayBuffer());
};

/** Bytes per kind for each path of a site. A file shared by several pages is read once and counted on each of them. */
export async function weigh(site, paths = PATHS) {
  const seen = new Map();
  const sizeOf = (address) => {
    if (!seen.has(address)) {
      const { pathname } = new URL(address);
      seen.set(address, read(address).then((body) => (isText(pathname) ? gzipSync(body, { level: 9 }).length : body.length)));
    }
    return seen.get(address);
  };
  const pages = [];
  for (const path of paths) {
    const page = new URL(path, site).href;
    const html = await read(page);
    const weight = { path, html: gzipSync(html, { level: 9 }).length, css: 0, js: 0, font: 0, picture: 0 };
    const files = filesOf(html.toString('utf8'), page);
    const sizes = await Promise.all(files.map(sizeOf));
    files.forEach((address, i) => {
      weight[kindOf(new URL(address).pathname)] += sizes[i];
    });
    weight.total = weight.html + weight.css + weight.js + weight.font + weight.picture;
    pages.push(weight);
  }
  return pages;
}

const COLUMNS = ['html', 'css', 'js', 'font', 'picture', 'total'];
const lineOf = (weight) => [weight.path.padEnd(28), ...COLUMNS.map((name) => String(Math.round(weight[name] / 102.4) / 10).padStart(8))].join(' ');
const HEADING = ['KiB per first visit'.padEnd(28), ...COLUMNS.map((name) => name.padStart(8))].join(' ');

/** What is wrong with the weighed pages against the limits: a page without a limit, a limit without a page, a page that
    was not read as one, a page over its limit. */
export function faultsOf(pages, limits) {
  const paths = pages.map((page) => page.path);
  return [
    ...paths.filter((path) => !(path in limits)).map((path) => `${path} has no limit`),
    ...Object.keys(limits).filter((path) => !paths.includes(path)).map((path) => `${path} has a limit and is no page`),
    ...pages.filter((page) => !page.html || !page.css || !page.js).map((page) => `${page.path} names no stylesheet or no script`),
    ...pages.filter((page) => page.total > limits[page.path] * 1024).map((page) => `${page.path} weighs ${Math.ceil(page.total / 1024)} KiB, its limit is ${limits[page.path]}`)
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [site, check] = process.argv.slice(2);
  if (!site || (check && check !== '--check')) throw new Error('usage: node scripts/page-weight.mjs <site address> [--check]');
  const pages = await weigh(site);
  console.log([HEADING, ...pages.map(lineOf)].join('\n'));
  if (check) {
    const faults = faultsOf(pages, JSON.parse(readFileSync(new URL('page-weight.json', import.meta.url), 'utf8')));
    if (faults.length) {
      console.error(faults.join('\n'));
      process.exitCode = 1;
    }
  }
}
