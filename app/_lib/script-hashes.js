/* The inline scripts the page CSP allows by hash (middleware.ts).

   The pages under /en and /id are prerendered at build time, so a per-request nonce cannot reach their HTML. Their
   CSP names each inline script by its sha256 instead. Those hashes exist only after the build: scripts/csp-hashes.mjs
   reads every prerendered page and writes its list over BUILT_PAGES in the built middleware. Before that step (next dev,
   tests) the text below is not JSON, so the map is empty and every page gets the nonce policy.

   STATIC holds the two inline scripts the site writes itself (Meridian's theme script, the hero entrance). The pages
   rendered per request (contact, privacy, the 404) carry them without a nonce, so the nonce policy names them too.
   test/script-hashes.test.js fails when either script changes and this list does not. */
export const STATIC_SCRIPT_HASHES = [
  "'sha256-uH/Matre5py61NwrMuUv1KqqE2Hu37mKHVcjBggk2E4='",
  "'sha256-iFobMsA0hqtpYFj4CWPARj1q8TFGcJDMjN1d3LVI4bU='"
];

const BUILT_PAGES = '__EFOLUSI_PAGE_SCRIPT_HASHES__';

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/** Path ('/en/about') to the CSP sources of its inline scripts, for every prerendered page. */
export const PAGE_SCRIPT_HASHES = parse(BUILT_PAGES);
