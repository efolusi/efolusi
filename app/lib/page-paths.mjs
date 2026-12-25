import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { APPLY_FORM_ON, LISTED_OPENINGS } from './careers.mjs';

/* The values of each dynamic folder under app/[lang]: one page per value. The careers page has one per opening. */
const DYNAMIC = { 'careers/[slug]': LISTED_OPENINGS.map((o) => o.slug) };

/* The page of the 404, under each language (app/[lang]/not-found/page.js). Middleware rewrites every URL that names no
   page to it, with status 404. */
export const NOT_FOUND_PAGE = '/not-found';

/* The pages of the apply flow exist only while its switch is on (app/lib/careers.mjs). Off, they are not pages:
   middleware answers their URLs with the 404, and no list of pages changes. */
const applyFlowPage = (path) => path === '/careers/applications' || /^\/careers\/[^/]+\/apply$/.test(path);

/** The path of every page under app/[lang], without the language: '' for the home page, '/about', '/newsletter/confirmed'.
    next.config.mjs hands the list to middleware, and scripts/csp-hashes.mjs expects each one prerendered in both
    languages. */
export function pagePaths(appDir) {
  const paths = [];
  const walk = (dir, url) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) {
        if (/^page\.[jt]sx?$/.test(entry.name) && (APPLY_FORM_ON || !applyFlowPage(url))) paths.push(url);
        continue;
      }
      const values = DYNAMIC[`${url}/${entry.name}`.slice(1)];
      if (values) for (const value of values) walk(join(dir, entry.name), `${url}/${value}`);
      else walk(join(dir, entry.name), `${url}/${entry.name}`);
    }
  };
  walk(join(appDir, '[lang]'), '');
  return paths.sort();
}
