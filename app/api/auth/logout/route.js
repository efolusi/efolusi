import { SESSION_COOKIE, TEAM_COOKIE, cookie, sameOrigin } from '../../careers/_lib/auth.js';
import { careersApplyEnabled } from '../../careers/_lib/switch.js';

/* POST /api/auth/logout: ends the efolusi.com sessions, the applicant's and the team's (not the Efolusi ID session
   on my.efolusi.com). */
export async function handleLogout(req, { env } = {}) {
  if (!careersApplyEnabled(env)) return new Response('Not Found', { status: 404 });
  if (!sameOrigin(req)) return new Response('Forbidden', { status: 403 });
  const headers = new Headers({ 'cache-control': 'no-store' });
  headers.append('set-cookie', cookie(SESSION_COOKIE, '', 0));
  headers.append('set-cookie', cookie(TEAM_COOKIE, '', 0, 'Strict'));
  return new Response(null, { status: 204, headers });
}

export async function POST(req) {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  return handleLogout(req, { env: getCloudflareContext().env });
}
