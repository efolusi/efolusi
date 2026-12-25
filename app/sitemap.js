import { LEGAL_DRAFTS } from './lib/legal-drafts.js';
import { LISTED_OPENINGS, openingPath } from './lib/careers.mjs';

const base = 'https://efolusi.com';

// The day the content of each page last changed, from git at build time (app/lib/page-dates.mjs, next.config.mjs).
// A page without one gets no lastmod: the build time would say every page changed on every release.
const dates = JSON.parse(process.env.EFOLUSI_PAGE_DATES ?? '{}');

const pages = [
  ['', 'monthly', 1],
  ['/products', 'monthly', 0.9],
  ['/security', 'monthly', 0.7],
  ['/contact', 'yearly', 0.5],
  ['/token', 'weekly', 0.9],
  ['/about', 'monthly', 0.7],
  ['/careers', 'monthly', 0.7],
  ...LISTED_OPENINGS.map(({ slug }) => [openingPath(slug), 'monthly', 0.6]),
  ['/brand', 'yearly', 0.4],
  ['/privacy', 'yearly', 0.3],
  ['/terms', 'yearly', 0.3],
  ['/trust', 'yearly', 0.3]
];

// The draft legal documents stay out (app/lib/legal-drafts.js); this check keeps one from coming back by hand.
for (const [path] of pages) if (LEGAL_DRAFTS.includes(path.slice(1))) throw new Error(`${path} is a draft and stays out of the sitemap`);

export default function sitemap() {
  const entries = [];

  for (const [path, changeFrequency, priority] of pages) {
    const languages = { en: `${base}/en${path}`, id: `${base}/id${path}` };
    for (const lang of ['en', 'id']) {
      entries.push({
        url: `${base}/${lang}${path}`,
        ...(dates[path] ? { lastModified: dates[path] } : {}),
        changeFrequency,
        priority,
        alternates: { languages }
      });
    }
  }

  return entries;
}
