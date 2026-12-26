import { RELEASE_SHA } from '../lib/release.js';

/* GET /healthz, in the same form as the other product sites: the Worker answers and says which release it is, the
   commit the build ran on. middleware.ts leaves this path alone, so no language rewrite turns it into a page. Never
   cached: a stale answer would hide a deploy that did not land. */
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ok: true, release: RELEASE_SHA }, { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
