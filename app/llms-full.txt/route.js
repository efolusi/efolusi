import { llmsFullTxt } from '@efolusi/meridian/agent';

import { LOCALES } from '../dictionaries/site.mjs';
import { AGENT_PAGES } from '../lib/agent-pages.js';
import { pageMarkdown } from '../lib/page-markdown.js';

/* llms-full.txt: every English page in full, in the order of the sitemap, for an agent that reads one file. */
export const dynamic = 'force-static';

export async function GET() {
  const pages = await Promise.all(AGENT_PAGES.map(async (path) => ({ url: `https://efolusi.com/en${path}`, markdown: await pageMarkdown('en', path) })));
  return new Response(llmsFullTxt({ name: 'Efolusi', summary: LOCALES.en.home.desc, pages }), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
