// The Worker entry: OpenNext's worker (.open-next/worker.js, written by `opennextjs-cloudflare build`), with one step
// in front of it: a URL of one of Next's data routes is served as an unknown path (app/_lib/data-paths.js), so it
// gets the prerendered 404 of its language instead of an error shell under another page's CSP. Around both, a page
// answers an AI agent that asks for Markdown with its copy (app/_lib/agent-answer.js).
import openNext from './.open-next/worker.js';
import { answerForAgents } from './app/_lib/agent-answer.js';
import { unknownDataPath } from './app/_lib/data-paths.js';

export { BucketCachePurge, DOQueueHandler, DOShardedTagCache } from './.open-next/worker.js';

function serve(request, env, ctx) {
  const target = unknownDataPath(new URL(request.url));
  return openNext.fetch(target ? new Request(target, request) : request, env, ctx);
}

export default {
  fetch(request, env, ctx) {
    return answerForAgents(request, (asked) => serve(asked, env, ctx));
  }
};
