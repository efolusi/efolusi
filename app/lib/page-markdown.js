/* The Markdown copy of each page of agent-pages.js, from the page itself. Built once, with the site: the routes that
   hold the copies (app/markdown, app/llms-full.txt) are static. */
import { markdownPage } from '@efolusi/meridian/agent';

import * as home from '../[lang]/page.js';
import * as about from '../[lang]/about/page.js';
import * as brand from '../[lang]/brand/page.js';
import * as careers from '../[lang]/careers/page.js';
import * as contact from '../[lang]/contact/page.js';
import * as privacy from '../[lang]/privacy/page.js';
import * as products from '../[lang]/products/page.js';
import * as security from '../[lang]/security/page.js';
import * as terms from '../[lang]/terms/page.js';
import * as token from '../[lang]/token/page.js';
import * as trust from '../[lang]/trust/page.js';
import SitePage from '../components/SitePage.jsx';
import { toMarkdown } from './markdown.js';

const PAGES = {
  '': home,
  '/products': products,
  '/security': security,
  '/contact': contact,
  '/token': token,
  '/about': about,
  '/careers': careers,
  '/brand': brand,
  '/privacy': privacy,
  '/terms': terms,
  '/trust': trust
};

/** The copy of the page at `path` ('' for home) in `lang`: its title and description, then its text. */
export async function pageMarkdown(lang, path) {
  const page = PAGES[path];
  const params = Promise.resolve({ lang });
  const { title, description } = await page.generateMetadata({ params });
  const body = await toMarkdown(await page.default({ params }), { base: `https://efolusi.com/${lang}${path}`, frame: SitePage });
  return markdownPage({ title, description, body });
}
