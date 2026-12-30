import { describe, expect, it } from 'vitest';

import { checkSearch } from '../scripts/check-search.mjs';

const origin = 'https://efolusi.com';
const url = `${origin}/en`;

const PAGE = `<html><head><title>Efolusi</title><meta name="description" content="d"/><link rel="canonical" href="${url}"/>
<link rel="alternate" hrefLang="en" href="${url}"/><link rel="alternate" hrefLang="id" href="${origin}/id"/><link rel="alternate" hrefLang="x-default" href="${origin}/"/>
<meta property="og:image" content="${origin}/og-image.png"/><meta name="twitter:card" content="summary_large_image"/><link rel="icon" href="/favicon.ico"/>
<script type="application/ld+json">{"@type":"Organization"}</script></head><body><h1>Efolusi</h1></body></html>`;

const SITE = {
  '/robots.txt': `User-Agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
  '/llms.txt': '# Efolusi',
  '/sitemap.xml': `<urlset><url><loc>${url}</loc></url></urlset>`,
  '/en': PAGE,
  '/favicon.ico': 'icon'
};

const check = (changes = {}) => {
  const site = { ...SITE, ...changes };
  return checkSearch({
    origin,
    fetchImpl: async (address) => {
      const body = site[new URL(address).pathname];
      return body === undefined ? new Response('', { status: 404 }) : new Response(body, { status: 200 });
    }
  });
};

describe('scripts/check-search.mjs', () => {
  it('passes a site that search engines can read', async () => {
    expect(await check()).toEqual({ pages: 1, problems: [] });
  });

  it.each([
    ['a robots.txt that shuts the site', { '/robots.txt': `User-Agent: *\nDisallow: /\nSitemap: ${origin}/sitemap.xml` }, '/robots.txt: disallows the whole site'],
    ['a sitemap with no address', { '/sitemap.xml': '<urlset></urlset>' }, '/sitemap.xml: no address'],
    ['a page marked noindex', { '/en': PAGE.replace('<title>', '<meta name="robots" content="noindex"/><title>') }, `${url}: marked noindex`],
    ['a canonical elsewhere', { '/en': PAGE.replace(`rel="canonical" href="${url}"`, `rel="canonical" href="${origin}/id"`) }, `${url}: canonical is ${origin}/id`],
    ['a second h1', { '/en': PAGE.replace('</body>', '<h1>Two</h1></body>') }, `${url}: 2 h1 headings`],
    ['a missing icon', { '/favicon.ico': undefined }, '/favicon.ico: status 404, 0 characters']
  ])('names %s', async (_, changes, problem) => {
    expect((await check(changes)).problems).toEqual([problem]);
  });
});
