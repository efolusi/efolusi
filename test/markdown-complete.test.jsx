// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { AGENT_PAGES } from '../app/lib/agent-pages.js';

/* The Markdown copy of a page says everything the page says. Each page is drawn once as a reader gets it, client
   components and all, and once as its copy; every piece of text on the page must stand in the copy. Left out on
   purpose: what is hidden from a screen reader, controls and forms, the list of a legal page's own headings, the crumb,
   and a live region, whose words change after the page has loaded. A page with such a region must say so in its copy. */
vi.mock('next/navigation', () => ({ usePathname: () => '/en', notFound: () => { throw new Error('not found'); } }));

const LEFT_OUT = 'svg, script, style, form, button, nav, details.toc-m, .crumb, [hidden], [aria-hidden="true"], [aria-live], [role="status"]';
const CLIENT = ['AnimFrame', 'WordHighlight', 'ContactForm', 'NewsletterForm', 'BuybackBurn', 'CopyButton', 'Roving'];
const LANGS = ['en', 'id'];
const PAGES = {
  '': () => import('../app/[lang]/page.js'),
  '/products': () => import('../app/[lang]/products/page.js'),
  '/security': () => import('../app/[lang]/security/page.js'),
  '/contact': () => import('../app/[lang]/contact/page.js'),
  '/token': () => import('../app/[lang]/token/page.js'),
  '/about': () => import('../app/[lang]/about/page.js'),
  '/careers': () => import('../app/[lang]/careers/page.js'),
  '/brand': () => import('../app/[lang]/brand/page.js'),
  '/privacy': () => import('../app/[lang]/privacy/page.js'),
  '/terms': () => import('../app/[lang]/terms/page.js'),
  '/trust': () => import('../app/[lang]/trust/page.js')
};

const shown = {};
const copies = {};
const plain = (text) => text.replace(/[*#|`]/g, '').replace(/\s+/g, ' ').trim();
/** A copy without its markup: a link as its words, no escapes. */
const words = (markdown) => plain(markdown.replace(/\[((?:\\.|[^\]\\])*)\]\([^)\s]*\)/g, '$1').replace(/\\(.)/g, '$1'));

beforeAll(async () => {
  for (const path of AGENT_PAGES) {
    const { default: Page } = await PAGES[path]();
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ lang }) }));
      shown[`/${lang}${path}`] = new DOMParser().parseFromString(html, 'text/html').querySelector('main');
    }
  }
  // The same pages again as the server's build reads them, where a client component is a reference that cannot be called.
  const ref = () => Object.defineProperty(() => {
    throw new Error('a client component was called on the server');
  }, '$$typeof', { value: Symbol.for('react.client.reference') });
  vi.resetModules();
  for (const name of CLIENT) vi.doMock(`../app/components/${name}.jsx`, () => ({ default: ref() }));
  vi.doMock('../app/components/LegalToc.jsx', () => ({ TocPhone: ref(), TocSide: ref() }));
  const { pageMarkdown } = await import('../app/lib/page-markdown.js');
  for (const path of AGENT_PAGES) for (const lang of LANGS) copies[`/${lang}${path}`] = await pageMarkdown(lang, path);
}, 60_000);

function texts(root) {
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = plain(node.textContent);
    if (text && !node.parentElement.closest(LEFT_OUT)) out.push(text);
  }
  return out;
}

describe.each(LANGS.flatMap((lang) => AGENT_PAGES.map((path) => [`/${lang}${path}`])))('the copy of %s', (url) => {
  it('holds every piece of text the page shows', () => {
    const page = texts(shown[url]);
    expect(page.length).toBeGreaterThan(5);
    const copy = words(copies[url]);
    expect(page.filter((text) => !copy.includes(text))).toEqual([]);
  });

  it('names the page for what changes there, and holds none of it', () => {
    const live = [...shown[url].querySelectorAll('[aria-live]')].filter((el) => !el.closest('form'));
    expect(live.length > 0).toBe(url.endsWith('/token'));
    if (live.length) {
      expect(copies[url]).toMatch(/\]\(https:\/\/efolusi\.com\/(en|id)\/token#buyback\)/);
      expect(copies[url]).not.toContain('\u2026');
    }
  });
});
