/* The pages that have a Markdown copy for AI agents, without the language: those of the sitemap. A draft and the
   newsletter confirmation have none. This file holds no import, so middleware and the Worker entry can read it. */
export const AGENT_PAGES = ['', '/products', '/security', '/contact', '/token', '/about', '/careers', '/brand', '/privacy', '/terms', '/trust'];

/** Whether the page at `pathname` (/en, /id/about) has a Markdown copy. */
export function hasMarkdown(pathname) {
  const page = /^\/(?:en|id)(\/.*)?$/.exec(pathname);
  return page !== null && AGENT_PAGES.includes(page[1] ?? '');
}

/** The route that holds the copy asked for at `pathname` (/en/about.md, /en.md), or null when no page has it. */
export function markdownRoute(pathname) {
  if (!pathname.endsWith('.md')) return null;
  const page = pathname.slice(0, -3);
  return hasMarkdown(page) ? `/markdown${page}` : null;
}
