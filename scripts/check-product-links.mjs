/* Link check for the own-product addresses of this site: `pnpm run check:links`.
   Requests every product address (app/lib/products.js), the own-product subdomains that only the legal text or the header
   link to, and every https://<name>.efolusi.com link in the legal text, in both languages.
   An address passes on 200, or on redirects that stay on the same host and end in 200. Anything else fails: another host,
   a 3xx without a Location, a 4xx or 5xx (the old toolips.xyz, cuwan.xyz and kongkow.xyz answered 526), no answer.
   It reads the live site, so it is not part of `pnpm test`: run it after a deploy and before a release.
   Exit 0: everything passes, or fails only where KNOWN_DOWN says so. Exit 1: a new failure, or a KNOWN_DOWN entry that
   answers now (remove it). KNOWN_DOWN is printed on every run, never hidden. Network only, writes nothing. */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { productMeta } from '../app/lib/products.js';

const MAX_HOPS = 5;
const TIMEOUT_MS = 15000;
const LANGS = ['en', 'id'];
const LEGAL_FILES = ['app/dictionaries/legal-en.js', 'app/dictionaries/legal-id.js'];
/* Own subdomains that no product card links to: the account and billing hosts, and the products the legal text names (zoyya, relay, loop, runa, sanctum). */
const EXTRA_HOSTS = ['zoyya', 'my', 'pay', 'relay', 'loop', 'runa', 'sanctum'];

/* What is known not to answer, with the reason and what it waits on. */
export const KNOWN_DOWN = [
  { host: 'zoyya.efolusi.com', reason: 'no answer today (no DNS record); ZOYYA is linked only from the legal text, no product card or home page link' },
  ...['relay', 'loop', 'runa', 'sanctum'].map((id) => ({ host: `${id}.efolusi.com`, reason: 'no answer today (no DNS record); the platform terms name it as a product host in plain text, not as a link' })),
  { url: 'https://cuwan.efolusi.com/risk', reason: 'answers 404: the legal text links Cuwan\'s risk disclosure here, and the page is not there' }
];

const isKnown = (url) => KNOWN_DOWN.find((entry) => entry.url === url || (entry.host && new URL(url).host === entry.host));

/* One address: follow redirects by hand, each hop on the first host. */
export async function checkLink(url, fetchImpl = fetch) {
  const host = new URL(url).host;
  let current = url;
  for (let hop = 0; hop <= MAX_HOPS; hop += 1) {
    let res;
    try {
      res = await fetchImpl(current, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'User-Agent': 'efolusi-link-check' } });
    } catch (error) {
      return { url, ok: false, status: 0, reason: `no answer (${error?.cause?.code ?? error?.name ?? 'error'})` };
    }
    await res.body?.cancel?.();
    if (res.status === 200) return { url, ok: true, status: 200, finalUrl: current };
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) return { url, ok: false, status: res.status, reason: `${res.status} without a Location` };
      const next = new URL(location, current);
      if (next.host !== host) return { url, ok: false, status: res.status, reason: `redirects to another host: ${next.host}` };
      current = next.href;
      continue;
    }
    return { url, ok: false, status: res.status, reason: `answers ${res.status}` };
  }
  return { url, ok: false, status: 0, reason: `more than ${MAX_HOPS} redirects` };
}

/* Every address to check, deduplicated, with where it comes from. */
export function collectTargets(readText = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')) {
  const targets = new Map();
  const add = (url, source) => { if (!targets.has(url)) targets.set(url, source); };
  for (const { id, href } of productMeta) {
    if (href.startsWith(`https://${id}.efolusi.com`)) add(href, `product ${id}`);
  }
  for (const id of EXTRA_HOSTS) add(`https://${id}.efolusi.com`, `host ${id}`);
  for (const file of LEGAL_FILES) {
    for (const [raw] of readText(file).matchAll(/https:\/\/[a-z]+\.efolusi\.com[^\s)'"`]*/g)) {
      for (const lang of LANGS) add(raw.replace('{lang}', lang), `legal text ${file.split('/').pop()}`);
    }
  }
  return targets;
}

export async function run({ fetchImpl = fetch, log = console.log, readText } = {}) {
  const targets = collectTargets(readText);
  const results = await Promise.all([...targets].map(async ([url, source]) => ({ ...(await checkLink(url, fetchImpl)), source })));
  let failed = 0;
  for (const result of results) {
    const known = isKnown(result.url);
    if (result.ok && known) {
      failed += 1;
      log(`FAIL  ${result.url}  answers 200 now, but KNOWN_DOWN lists it: remove the entry (${known.reason})`);
    } else if (result.ok) {
      log(`ok    ${result.status}  ${result.url}  (${result.source})`);
    } else if (known) {
      log(`DOWN  ${result.status || '---'}  ${result.url}  ${result.reason}  KNOWN: ${known.reason}`);
    } else {
      failed += 1;
      log(`FAIL  ${result.status || '---'}  ${result.url}  ${result.reason}  (${result.source})`);
    }
  }
  log(`${results.length} addresses, ${failed} unexpected, ${results.filter((r) => !r.ok && isKnown(r.url)).length} known down`);
  return failed === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run();
}
