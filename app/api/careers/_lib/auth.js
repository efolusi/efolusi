import { OPENINGS } from '../../../lib/careers.mjs';
import { sealKey, unseal } from './seal.js';

/* The Efolusi ID client of efolusi.com (plan step 5). The issuer is pinned here, not read from settings. */
export const ISSUER = 'https://my-api.efolusi.com';
export const AUTHORIZE_URL = `${ISSUER}/api/auth/oauth2/authorize`;
export const TOKEN_URL = `${ISSUER}/api/auth/oauth2/token`;
export const JWKS_URL = `${ISSUER}/api/auth/jwks`;
export const SESSION_COOKIE = '__Host-efolusi_session';
export const FLOW_COOKIE = '__Host-efolusi_oidc';
export const SESSION_SECONDS = 2 * 60 * 60;
export const FLOW_SECONDS = 10 * 60;
/* The review area has its own session: 30 minutes, SameSite=Strict, sealed under its own purpose. (__Host- needs
   Path=/, so the cookie cannot be limited to /api/team; it is read only there.) */
export const TEAM_COOKIE = '__Host-efolusi_team';
export const TEAM_SECONDS = 30 * 60;

/* The client settings, or null when one is missing or too weak: then sign-in answers 503, never runs half set up. */
export function readAuthConfig(env) {
  const clientId = String(env?.EFOLUSI_ID_CLIENT_ID ?? '').trim();
  const clientSecret = String(env?.EFOLUSI_ID_CLIENT_SECRET ?? '').trim();
  const sessionSecret = String(env?.CAREERS_SESSION_SECRET ?? '').trim();
  const origin = String(env?.EFOLUSI_EXTERNAL_ORIGIN ?? '').trim();
  if (!clientId || clientSecret.length < 32 || !/^https:\/\/[a-z0-9.-]+$/.test(origin)) return null;
  let bytes = 0;
  try { bytes = atob(sessionSecret).length; } catch { bytes = 0; }
  if (bytes < 32) return null;
  return { clientId, clientSecret, sessionSecret, origin, redirectUri: `${origin}/api/auth/callback` };
}

/* The only places a sign-in may return to. Anything else is refused, so there is no open redirect. */
export function returnPath({ lang, role, next } = {}) {
  if (lang !== 'en' && lang !== 'id') return null;
  if (next === 'applications' && role === undefined) return `/${lang}/careers/applications`;
  if (next === undefined && OPENINGS.some((o) => o.slug === role)) return `/${lang}/careers/${role}/apply`;
  return null;
}

export function readCookie(req, name) {
  const header = req.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return null;
}

export function cookie(name, value, maxAge, sameSite = 'Lax') {
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=${sameSite}`;
}

/* The reviewer from the team session cookie, or null. */
export async function readTeamSession(req, env, now = Math.floor(Date.now() / 1000)) {
  const config = readAuthConfig(env);
  const value = readCookie(req, TEAM_COOKIE);
  if (!config || !value) return null;
  const s = await unseal(value, await sealKey(config.sessionSecret, 'team'));
  if (!s || typeof s.sub !== 'string' || typeof s.email !== 'string' || typeof s.exp !== 'number' || s.exp < now) return null;
  return { sub: s.sub, email: s.email.toLowerCase(), emailVerified: s.emailVerified === true };
}

/* The signed-in person from the session cookie, or null. */
export async function readSession(req, env, now = Math.floor(Date.now() / 1000)) {
  const config = readAuthConfig(env);
  const value = readCookie(req, SESSION_COOKIE);
  if (!config || !value) return null;
  const s = await unseal(value, await sealKey(config.sessionSecret, 'session'));
  if (!s || typeof s.sub !== 'string' || typeof s.exp !== 'number' || s.exp < now) return null;
  return { sub: s.sub, name: s.name, email: s.email, emailVerified: s.emailVerified === true };
}

export function sameOrigin(req) {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === new URL(req.url).host; } catch { return false; }
}
