import { robotsFor } from '../lib/robots.js';

/* Decided per request from Host, since every host runs the same build. A route, not Next's robots.js: that form has no
   field for Content-Signal. */
export const dynamic = 'force-dynamic';

export function GET(request) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  return new Response(robotsFor(host), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
