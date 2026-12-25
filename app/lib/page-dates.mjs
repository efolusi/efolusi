import { execFileSync } from 'node:child_process';

import { LISTED_OPENINGS, openingPath } from './careers.mjs';

/* The files whose text makes up each page of the sitemap, without the language. A page's lastmod is the day of the
   newest commit that changed one of them, so it moves when the content does, never when the site is built. A file
   that feeds several pages (app/dictionaries/en.js holds the token, careers and brand copy) moves all of them. */
const LEGAL = ['app/dictionaries/legal-en.js', 'app/dictionaries/legal-id.js', 'app/dictionaries/legal-base-en.js', 'app/dictionaries/legal-base-id.js'];
const REST = ['app/dictionaries/en.js', 'app/dictionaries/id.js'];
export const PAGE_SOURCES = {
  '': ['app/[lang]/page.js', 'app/dictionaries/site.mjs'],
  '/products': ['app/[lang]/products/page.js', 'app/dictionaries/site.mjs'],
  '/security': ['app/[lang]/security/page.js', 'app/dictionaries/site.mjs', 'public/.well-known/security.txt'],
  '/contact': ['app/[lang]/contact/page.js', 'app/dictionaries/site.mjs'],
  '/token': ['app/[lang]/token/page.js', ...REST],
  '/about': ['app/[lang]/about/page.js', 'app/dictionaries/site.mjs'],
  '/careers': ['app/[lang]/careers/page.js', 'app/lib/careers.mjs', ...REST],
  ...Object.fromEntries(LISTED_OPENINGS.map(({ slug }) => [openingPath(slug), ['app/[lang]/careers/[slug]/page.js', 'app/lib/careers.mjs', ...REST]])),
  '/brand': ['app/[lang]/brand/page.js', ...REST, 'brand/logos'],
  '/privacy': ['app/[lang]/privacy/page.js', ...LEGAL],
  '/terms': ['app/[lang]/terms/page.js', ...LEGAL],
  '/trust': ['app/[lang]/trust/page.js', ...LEGAL]
};

/** { path: 'YYYY-MM-DD' } for each page of PAGE_SOURCES, read from git in `root`. A page git cannot date (no history,
    no git) is left out, and the sitemap then gives it no lastmod rather than a wrong one. `git` runs the command; tests
    hand in their own. */
export function pageDates(root, git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) {
  const dates = {};
  for (const [path, files] of Object.entries(PAGE_SOURCES)) {
    try {
      const day = git(['log', '-1', '--format=%cs', '--', ...files]).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) dates[path] = day;
    } catch {
      // no git here: this page gets no date
    }
  }
  return dates;
}
