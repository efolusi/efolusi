import { headers } from 'next/headers';
import { defaultLocale, isLocale } from '../dictionaries/config.js';
import NotFoundView from '../components/NotFoundView.jsx';
import { LOCALE_HEADER } from '../_lib/locale-header.js';

/* The 404 of a page under /en or /id that calls notFound(). An unknown URL is rendered by app/global-not-found.js.
   not-found boundaries receive no params, so the locale comes from the header middleware.ts sets for the path. */
export default async function NotFound() {
  const lang = (await headers()).get(LOCALE_HEADER);
  return <NotFoundView lang={isLocale(lang) ? lang : defaultLocale} />;
}
