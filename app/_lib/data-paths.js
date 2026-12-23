/* URLs of Next's data routes: a path that ends in .rsc (/en.rsc, /en/about.rsc, /en.segments/x.segment.rsc) or that
   starts with /_next/data/. Next strips the suffix or the prefix before middleware runs, so middleware sees /en.rsc
   as /en and gives it the home page's CSP, and Next then renders its error shell under that policy: scripts blocked,
   or a 500. The site never asks for such a URL (a client navigation asks the page's own path with an RSC header).
   worker.js sends each one on as an unknown path under the same language, which middleware answers with the
   prerendered 404 of that language. */
const DATA_ROUTE = /\.rsc$|^\/_next\/data\//;
const LANGUAGE = /^\/(en|id)(?=[./]|$)/;

/** The URL to serve in place of a data-route URL, or null for any other URL. */
export function unknownDataPath(url) {
  if (!DATA_ROUTE.test(url.pathname)) return null;
  const target = new URL(url.href);
  const lang = LANGUAGE.exec(url.pathname)?.[1];
  target.pathname = lang ? `/${lang}/data-route` : '/data-route';
  return target;
}
