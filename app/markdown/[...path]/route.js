import { AGENT_PAGES, hasMarkdown } from '../../lib/agent-pages.js';
import { siteUrl } from '../../lib/page-meta.js';
import { pageMarkdown } from '../../lib/page-markdown.js';

/* The Markdown copies, written at build time. Nobody asks for /markdown/... itself: middleware.ts sends /en/about.md
   here, and answers this address with the 404. Each names its page as the canonical address, so a search engine lists
   the page and not the copy. */
export const dynamic = 'force-static';

export function generateStaticParams() {
  return AGENT_PAGES.flatMap((path) => ['en', 'id'].map((lang) => ({ path: [lang, ...path.split('/').filter(Boolean)] })));
}

export async function GET(_request, { params }) {
  const [lang, ...rest] = (await params).path;
  const path = rest.map((part) => `/${part}`).join('');
  if (!hasMarkdown(`/${lang}${path}`)) return new Response('Not found\n', { status: 404 });
  return new Response(await pageMarkdown(lang, path), {
    headers: { 'content-type': 'text/markdown; charset=utf-8', link: `<${siteUrl}/${lang}${path}>; rel="canonical"` }
  });
}
