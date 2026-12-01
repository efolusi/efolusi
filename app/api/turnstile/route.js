import { publicSiteKey } from '../_lib/turnstile.js';

/* The environment is read per request: a build-time answer would freeze the roll-out switch. */
export const dynamic = 'force-dynamic';

/* Tells the page whether to show the Turnstile widget. The site key is public; the answer is
   null while the server check is off, so a widget never shows without a check behind it. */
export async function GET() {
  return Response.json({ siteKey: publicSiteKey() }, { headers: { 'Cache-Control': 'no-store' } });
}
