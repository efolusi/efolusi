import { SESSION_COOKIE, cookie, sameOrigin } from '../../careers/_lib/auth.js';

/* POST /api/auth/logout: ends the efolusi.com session (not the Efolusi ID session on my.efolusi.com). */
export async function handleLogout(req) {
  if (!sameOrigin(req)) return new Response('Forbidden', { status: 403 });
  return new Response(null, { status: 204, headers: { 'set-cookie': cookie(SESSION_COOKIE, '', 0), 'cache-control': 'no-store' } });
}

export async function POST(req) {
  return handleLogout(req);
}
