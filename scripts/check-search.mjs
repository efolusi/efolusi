/* What search and answer engines get from the live site: `node scripts/check-search.mjs`.
   robots.txt lets every crawler in and names the sitemap; llms.txt and the icons answer; every address of sitemap.xml
   answers 200 itself, is not marked noindex, and has a title, a description, itself as canonical, the hreflang of both
   languages and x-default, a share picture, one h1 and JSON-LD that parses. It reads public pages only (no secret) and
   the live site, so it is not part of `pnpm test`: .github/workflows/site-checks.yml runs it once a week.
   LIVE_ORIGIN names another origin. Exit 0: no problem. Exit 1: each problem is printed. */
import { pathToFileURL } from 'node:url';

const TIMEOUT_MS = 15000;

const attributes = (tag) => Object.fromEntries([...tag.matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)].map(([, name, value]) => [name.toLowerCase(), value]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(([tag]) => attributes(tag));

async function get(fetchImpl, url) {
  try {
    const res = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': 'efolusi-search-check' } });
    return { status: res.status, headers: res.headers, body: await res.text() };
  } catch (error) {
    return { status: 0, headers: new Headers(), body: '', reason: error?.cause?.code ?? error?.name ?? 'error' };
  }
}

/** The problems of one page of the sitemap. */
export function pageProblems(url, { status, headers, body }) {
  if (status !== 200) return [`${url}: status ${status}`];
  const problems = [];
  const metas = tags(body, 'meta');
  const links = tags(body, 'link');
  const meta = (key) => metas.find((m) => m.name === key || m.property === key)?.content;
  if (/noindex/i.test(`${headers.get('x-robots-tag')} ${meta('robots')}`)) problems.push('marked noindex');
  if (!/<title>[^<]+<\/title>/.test(body)) problems.push('no title');
  if (!meta('description')) problems.push('no description');
  const canonical = links.find((l) => l.rel === 'canonical')?.href;
  if (canonical !== url) problems.push(`canonical is ${canonical ?? 'missing'}`);
  for (const lang of ['en', 'id', 'x-default']) if (!links.some((l) => l.rel === 'alternate' && l.hreflang === lang)) problems.push(`no hreflang ${lang}`);
  for (const key of ['og:image', 'twitter:card']) if (!meta(key)) problems.push(`no ${key}`);
  const headings = body.match(/<h1\b/g)?.length ?? 0;
  if (headings !== 1) problems.push(`${headings} h1 headings`);
  const records = [...body.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)];
  if (records.length === 0) problems.push('no JSON-LD');
  for (const [, json] of records) {
    try {
      JSON.parse(json);
    } catch {
      problems.push('JSON-LD that does not parse');
    }
  }
  return problems.map((problem) => `${url}: ${problem}`);
}

export async function checkSearch({ origin = 'https://efolusi.com', fetchImpl = fetch } = {}) {
  const problems = [];
  const read = async (path) => {
    const res = await get(fetchImpl, new URL(path, origin).href);
    if (res.status !== 200 || !res.body) problems.push(`${path}: status ${res.status}${res.reason ? ` (${res.reason})` : ''}, ${res.body.length} characters`);
    return res.body;
  };

  const robots = await read('/robots.txt');
  if (/^disallow:[ \t]*\/[ \t]*$/im.test(robots)) problems.push('/robots.txt: disallows the whole site');
  if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`)) problems.push('/robots.txt: does not name the sitemap');
  await read('/llms.txt');

  const urls = [...(await read('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  if (urls.length === 0) problems.push('/sitemap.xml: no address');
  const icons = new Set(['/favicon.ico']);
  for (const url of urls) {
    const res = await get(fetchImpl, url);
    problems.push(...pageProblems(url, res));
    for (const link of tags(res.body, 'link')) if (/icon|manifest/.test(link.rel ?? '') && link.href) icons.add(link.href);
  }
  for (const icon of icons) await read(icon);
  return { pages: urls.length, problems };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pages, problems } = await checkSearch({ origin: process.env.LIVE_ORIGIN ?? 'https://efolusi.com' });
  for (const problem of problems) console.log(`FAIL  ${problem}`);
  console.log(`${pages} sitemap pages, ${problems.length} problems`);
  process.exitCode = problems.length ? 1 : 0;
}
