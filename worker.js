// The Worker entry: OpenNext's worker (.open-next/worker.js, written by `opennextjs-cloudflare build`), with one step
// in front of it: a URL of one of Next's data routes is served as an unknown path (app/_lib/data-paths.js), so it
// gets the prerendered 404 of its language instead of an error shell under another page's CSP.
import openNext from './.open-next/worker.js';
import { unknownDataPath } from './app/_lib/data-paths.js';
import { careersScheduled } from './app/api/careers/_lib/scheduled.js';

export { BucketCachePurge, DOQueueHandler, DOShardedTagCache } from './.open-next/worker.js';

export default {
  fetch(request, env, ctx) {
    const target = unknownDataPath(new URL(request.url));
    return openNext.fetch(target ? new Request(target, request) : request, env, ctx);
  },
  // The careers retention run (wrangler.jsonc triggers): deletes expired applications and unclaimed uploads.
  scheduled(controller, env, ctx) {
    ctx.waitUntil(careersScheduled(env, new Date(controller.scheduledTime)));
  }
};
