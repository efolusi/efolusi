import { jwksFromUrl, jwksKeys, verifyJwt } from './jwt.js';

/* The review side (plan step 9). Two locks, each refusing on its own: Cloudflare Access in front of /api/team/*,
   and this check of the Access JWT (RS256, issuer = the team domain, audience = the Access application) plus the
   reviewer list. The list is the secret CAREERS_REVIEWERS (emails, comma or newline separated), never committed;
   adding a person is one change to that secret. */
export function readReviewers(env) {
  return new Set(String(env?.CAREERS_REVIEWERS ?? '').split(/[,\n]/).map((e) => e.trim().toLowerCase()).filter(Boolean));
}

const keysByTeam = new Map();

/* The reviewer's email, or null. Missing settings refuse everyone. */
export async function reviewerOf(req, deps) {
  const team = String(deps.env.ACCESS_TEAM_DOMAIN ?? '').trim();
  const aud = String(deps.env.ACCESS_AUD ?? '').trim();
  const reviewers = readReviewers(deps.env);
  const token = req.headers.get('cf-access-jwt-assertion');
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !aud || reviewers.size === 0 || !token) return null;
  const keys = deps.accessKeys
    ? jwksKeys(deps.accessKeys, 'RS256')
    : (keysByTeam.get(team) ?? keysByTeam.set(team, jwksKeys(jwksFromUrl(`${team}/cdn-cgi/access/certs`), 'RS256')).get(team));
  try {
    const claims = await verifyJwt(token, { keys, alg: 'RS256', issuer: team, audience: aud, now: Math.floor(deps.now().getTime() / 1000) });
    const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : '';
    return reviewers.has(email) ? email : null;
  } catch {
    return null;
  }
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
