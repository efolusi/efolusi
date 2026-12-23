import { notFound } from 'next/navigation';
import { LOCALES } from '../dictionaries/site.mjs';

/* The site copy of `lang` for a page under app/[lang] and its generateMetadata. Next renders a page and resolves its
   metadata alongside the layout, so the layout's own language check comes too late for them: a [lang] that names no
   language must be a 404 here, not a crash. Next routed /en.rsc to the home page with lang "en.rsc"; worker.js now
   sends such URLs to the 404 before they reach Next (app/_lib/data-paths.js), and this stays as the check at the
   place the copy is read. */
export function siteCopy(lang) {
  if (!Object.hasOwn(LOCALES, lang)) notFound();
  return LOCALES[lang];
}
