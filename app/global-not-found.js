// This page has no layout above it, so it loads Meridian's tokens and base styles itself, as app/[lang]/layout.js does.
import '@efolusi/meridian/base.css';
import './chrome.css';
import { defaultLocale, getDictionary } from './dictionaries/config.js';
import NotFoundView from './components/NotFoundView.jsx';
import { themeInitScript } from '@efolusi/meridian/theme';
import { RELEASE_SHA } from './lib/release.js';

/*
 * The 404 of the URLs middleware never sees (middleware.ts, config.matcher): an unknown path under /api/ or under
 * /_next/static/ and /_next/image. Every other unknown URL gets the prerendered 404 of the reader's language
 * (app/[lang]/not-found/page.js), rewritten to by middleware.
 *
 * The root layout lives under the dynamic [lang] segment, so there is no app/layout.js above this file. Without it
 * Next answered those URLs with an empty <html id="__next_error__"> shell that only filled in after JavaScript ran. It
 * needs experimental.globalNotFound in next.config.mjs. It reads nothing from the request, so Next prerenders it.
 */
export const metadata = {
  title: getDictionary(defaultLocale).notFound.meta,
  robots: { index: false },
  other: { release: RELEASE_SHA }
};

export default function GlobalNotFound() {
  return (
    <html lang={getDictionary(defaultLocale).htmlLang} data-shape="pill" suppressHydrationWarning>
      <body>
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
        <NotFoundView lang={defaultLocale} />
      </body>
    </html>
  );
}
