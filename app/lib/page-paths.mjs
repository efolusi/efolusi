import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/* The page of the 404, under each language (app/[lang]/not-found/page.js). Middleware rewrites every URL that names no
   page to it, with status 404. */
export const NOT_FOUND_PAGE = '/not-found';

/** The path of every page under app/[lang], without the language: '' for the home page, '/about', '/newsletter/confirmed'.
    next.config.mjs hands the list to middleware, and scripts/csp-hashes.mjs expects each one prerendered in both
    languages. */
export function pagePaths(appDir) {
  const paths = [];
  const walk = (dir, url) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name), `${url}/${entry.name}`);
      else if (/^page\.[jt]sx?$/.test(entry.name)) paths.push(url);
    }
  };
  walk(join(appDir, '[lang]'), '');
  return paths.sort();
}
