import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// What an AI agent gets from the built site (SITE_URL: the OpenNext Worker preview, `pnpm preview`): the same Worker,
// middleware and build output as production. Most tests are plain HTTP requests; one opens a page in Chrome, whose own
// Accept header must keep getting the page.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const PAGES = ['', '/products', '/security', '/contact', '/token', '/about', '/careers', '/brand', '/privacy', '/terms', '/trust'];
const ask = (path, accept = 'text/html') => fetch(`${SITE}${path}`, { redirect: 'manual', headers: { accept } });

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

// The preview (wrangler dev) plays the first route of wrangler.jsonc: the Worker sees the host efolusi.com, and wrangler
// writes the preview's own address over https://efolusi.com in every response header. This undoes that. The address the
// site itself sends is pinned in test/markdown-copies.test.jsx.
const linkOf = (res) => res.headers.get('link')?.replaceAll(new URL(SITE).origin, 'https://efolusi.com');
const varies = (res) => (res.headers.get('vary') ?? '').toLowerCase().split(',').map((part) => part.trim());

describe('robots.txt and llms-full.txt', () => {
  // The other hosts, where every crawler is kept out, are in test/agent-answers.test.js.
  it('robots.txt lets crawlers into efolusi.com, the host the preview plays, and names the sitemap', async () => {
    const res = await ask('/robots.txt');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    const text = await res.text();
    expect(text).toContain('User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\nAllow: /\n');
    expect(text).toContain('\nSitemap: https://efolusi.com/sitemap.xml\n');
    expect(text).not.toMatch(/disallow/i);
  });

  it('llms-full.txt holds every English page', async () => {
    const res = await ask('/llms-full.txt');
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    for (const path of PAGES) expect(text, path).toContain(`<!-- https://efolusi.com/en${path} -->`);
  });
});

describe.each(['en', 'id'])('every page (%s)', (lang) => {
  it.each(PAGES.map((path) => [`/${lang}${path}`]))('%s as Markdown, by Accept and by its .md address', async (path) => {
    const page = await ask(path, 'text/markdown');
    expect(page.status).toBe(200);
    expect(page.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(varies(page)).toContain('accept');
    expect(linkOf(page)).toBe(`<https://efolusi.com${path}>; rel="canonical"`);
    const text = await page.text();
    expect(text).toMatch(/^---\ntitle: ".+"\ndescription: ".+"\n---\n\n/);
    expect(text.match(/^# \S/gm)).toHaveLength(1);
    const copy = await ask(`${path}.md`);
    expect(copy.status).toBe(200);
    expect(copy.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(linkOf(copy)).toBe(`<https://efolusi.com${path}>; rel="canonical"`);
    expect(await copy.text()).toBe(text);
  });

  it.each(PAGES.map((path) => [`/${lang}${path}`]))('%s as HTML names llms.txt and its copy', async (path) => {
    const res = await ask(path);
    await res.body?.cancel();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('link')).toContain('</llms.txt>; rel="describedby"; type="text/plain"');
    expect(res.headers.get('link')).toContain(`<${path}.md>; rel="alternate"; type="text/markdown"`);
    expect(varies(res)).toEqual(expect.arrayContaining(['accept', 'rsc']));
  });
});

describe('what has no copy', () => {
  it.each(['/en/dpa.md', '/en/nope.md', '/markdown/en'])('%s: the 404', async (path) => {
    expect((await ask(path)).status).toBe(404);
  });

  it('a draft answers HTML, also to an agent', async () => {
    const res = await ask('/en/dpa', 'text/markdown');
    await res.body?.cancel();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
  });
});

describe('a person in a browser', () => {
  it('gets the page, never its Markdown copy', async () => {
    const tab = await chrome.open(`${SITE}/en/about`, { width: 1440 });
    expect(await tab.ev('document.contentType')).toBe('text/html');
    expect(await tab.ev("document.querySelectorAll('main h1').length")).toBe(1);
    await tab.close();
  });
});
