import { readTeamSession } from './auth.js';
import { jwksFromUrl, jwksKeys, verifyJwt } from './jwt.js';

/* The review area (plan step 9, decided 2026-12-26). The lock is the Efolusi ID team session: a fresh sign-in on
   entry, 30 minutes, a verified email on the reviewer list. The list is the secret CAREERS_REVIEWERS (emails,
   comma or newline separated), never committed; adding a person is one change to that secret, and an empty or
   missing list refuses everyone. Cloudflare Access is an optional second lock: off while ACCESS_TEAM_DOMAIN and
   ACCESS_AUD are both unset, required when both are set, and refusing everyone when only one is. */
export function readReviewers(env) {
  return new Set(String(env?.CAREERS_REVIEWERS ?? '').split(/[,\n]/).map((e) => plainEmail(e.trim())).filter(Boolean));
}

/* An address as plain ASCII, lower case, or null. Checked before any compare: lower-casing maps some other
   characters onto plain letters (the Kelvin sign becomes k), so a look-alike address could match the list. */
export function plainEmail(value) {
  if (typeof value !== 'string' || value.length > 254) return null;
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+$/.test(value)) return null;
  return value.toLowerCase();
}

const keysByTeam = new Map();

async function accessLockOpen(req, deps) {
  const team = String(deps.env.ACCESS_TEAM_DOMAIN ?? '').trim();
  const aud = String(deps.env.ACCESS_AUD ?? '').trim();
  if (!team && !aud) return true;
  const token = req.headers.get('cf-access-jwt-assertion');
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !aud || !token) return false;
  const keys = deps.accessKeys
    ? jwksKeys(deps.accessKeys, 'RS256')
    : (keysByTeam.get(team) ?? keysByTeam.set(team, jwksKeys(jwksFromUrl(`${team}/cdn-cgi/access/certs`), 'RS256')).get(team));
  try {
    await verifyJwt(token, { keys, alg: 'RS256', issuer: team, audience: aud, now: Math.floor(deps.now().getTime() / 1000) });
    return true;
  } catch {
    return false;
  }
}

/* { email } for a reviewer; { login: true } when the team session is missing or expired; { forbidden: true }
   otherwise. */
export async function teamMemberOf(req, deps) {
  const reviewers = readReviewers(deps.env);
  if (reviewers.size === 0 || !(await accessLockOpen(req, deps))) return { forbidden: true };
  const session = await readTeamSession(req, deps.env, Math.floor(deps.now().getTime() / 1000));
  if (!session) return { login: true };
  const email = plainEmail(session.email);
  if (!session.emailVerified || !email || !reviewers.has(email)) return { forbidden: true };
  return { email };
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const NO_STORE = { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' };
export const plain = (status, text) => new Response(text, { status, headers: NO_STORE });

/* The checks every team route runs, in order: the member, the rate limit (30 per 60 s per reviewer). */
export async function teamGate(req, deps) {
  const who = await teamMemberOf(req, deps);
  if (who.login) return { response: new Response(null, { status: 302, headers: { location: '/api/team/login', 'cache-control': 'no-store' } }) };
  if (who.forbidden) return { response: plain(403, 'Forbidden') };
  if (!(await deps.readLimit(req, `team:${who.email}`))) return { response: plain(429, 'Too many requests') };
  return { member: who.email };
}
