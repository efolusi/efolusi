/* The answer to one request, for a person or an AI agent (@efolusi/meridian/agent, the same on every Efolusi site). A
   page with a Markdown copy answers with that copy when the request ranks text/markdown above text/html; its HTML names
   llms.txt and the copy in a Link header; both say Vary: Accept, beside what Next already varies on. Every other
   request passes through untouched. worker.js runs it around the site, because only the outermost step can add to the
   Vary header of a page served from the build. */
import { agentResponse, markdownPath } from '@efolusi/meridian/agent';

import { hasMarkdown } from '../lib/agent-pages.js';

export function answerForAgents(request, serve) {
  const url = new URL(request.url);
  if ((request.method !== 'GET' && request.method !== 'HEAD') || !hasMarkdown(url.pathname)) return serve(request);
  return agentResponse(request, {
    html: () => serve(request),
    markdown: () => serve(new Request(new URL(markdownPath(url.pathname), url), request))
  });
}
