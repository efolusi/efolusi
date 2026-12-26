import { readAuthConfig } from '../../careers/_lib/auth.js';
import { careersApplyEnabled } from '../../careers/_lib/switch.js';
import { readReviewers } from '../../careers/_lib/team.js';
import { startSignIn } from '../../auth/login/route.js';

/* GET /api/team/login: entering the review area always asks for the password again (prompt=login). The flow
   records when it started; the callback accepts only an ID token whose auth_time is not older than that. */
export async function handleTeamLogin(req, { env, now = () => new Date() }) {
  if (!careersApplyEnabled(env)) return new Response('Not Found', { status: 404 });
  const config = readAuthConfig(env);
  if (!config) return new Response('Sign-in is not available', { status: 503, headers: { 'cache-control': 'no-store' } });
  if (readReviewers(env).size === 0) return new Response('Forbidden', { status: 403, headers: { 'cache-control': 'no-store' } });
  const startedAt = Math.floor(now().getTime() / 1000);
  return startSignIn(config, { returnTo: '/api/team/careers', purpose: 'team', startedAt }, { prompt: 'login' }, startedAt);
}

export async function GET(req) {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  return handleTeamLogin(req, { env: getCloudflareContext().env });
}
