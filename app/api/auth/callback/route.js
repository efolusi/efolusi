import { FLOW_COOKIE, ISSUER, JWKS_URL, SESSION_COOKIE, SESSION_SECONDS, TEAM_COOKIE, TEAM_SECONDS, TOKEN_URL, cookie, readAuthConfig, readCookie } from '../../careers/_lib/auth.js';
import { readReviewers } from '../../careers/_lib/team.js';
import { jwksFromUrl, jwksKeys, verifyJwt } from '../../careers/_lib/jwt.js';
import { seal, sealKey, unseal } from '../../careers/_lib/seal.js';
import { careersApplyEnabled } from '../../careers/_lib/switch.js';

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function done(status, location, setCookies) {
  if (status === 403) {
    const h = new Headers({ 'cache-control': 'no-store' });
    for (const c of setCookies) h.append('set-cookie', c);
    return new Response('Forbidden', { status, headers: h });
  }
  const headers = new Headers({ 'cache-control': 'no-store' });
  if (location) headers.set('location', location);
  for (const c of setCookies) headers.append('set-cookie', c);
  return new Response(status === 302 ? null : 'Sign-in failed. Please start again.', { status, headers });
}

let keysForIsolate = null;

/* A sign-in for the review area: the ID token must come from a sign-in made for this request (auth_time, in
   seconds, not older than the flow's start, with 5 s for clock skew), with a verified email on the reviewer list.
   It sets only the 30-minute team cookie (SameSite=Strict), then moves on with a same-site step, because a Strict
   cookie is not sent on the cross-site redirect chain that brought the browser here. */
async function teamSignedIn(claims, flow, config, env, now, clearFlow) {
  if (typeof claims.auth_time !== 'number' || typeof flow.startedAt !== 'number' || claims.auth_time < flow.startedAt - 5) {
    return done(400, null, [clearFlow]);
  }
  const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : '';
  if (claims.email_verified !== true || !readReviewers(env).has(email)) return done(403, null, [clearFlow]);
  const team = await seal({ sub: claims.sub, email, emailVerified: true, exp: now() + TEAM_SECONDS }, await sealKey(config.sessionSecret, 'team'));
  const headers = new Headers({
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'content-security-policy': "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    'referrer-policy': 'no-referrer'
  });
  headers.append('set-cookie', clearFlow);
  headers.append('set-cookie', cookie(TEAM_COOKIE, team, TEAM_SECONDS, 'Strict'));
  const to = '/api/team/careers';
  return new Response(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${to}"><title>Signed in</title><a href="${to}">Continue</a>`, { status: 200, headers });
}

/* GET /api/auth/callback: checks state, swaps the code (client_secret_basic, PKCE), verifies the ID token (EdDSA,
   pinned iss, aud = our client, nonce) and sets the session cookie. No token reaches the browser. */
export async function handleCallback(req, { env, fetchImpl = fetch, jwks, now = () => Math.floor(Date.now() / 1000) }) {
  if (!careersApplyEnabled(env)) return new Response('Not Found', { status: 404 });
  const config = readAuthConfig(env);
  if (!config) return new Response('Sign-in is not available', { status: 503 });
  const clearFlow = cookie(FLOW_COOKIE, '', 0);
  const q = new URL(req.url).searchParams;

  const raw = readCookie(req, FLOW_COOKIE);
  const flow = raw ? await unseal(decodeURIComponent(raw), await sealKey(config.sessionSecret, 'flow')) : null;
  if (!flow || typeof flow.exp !== 'number' || flow.exp < now() || !timingSafeEqual(q.get('state') ?? '', flow.state)) {
    return done(400, null, [clearFlow]);
  }
  const back = `${config.origin}${flow.returnTo}`;
  if (q.get('error') || !q.get('code')) return flow.purpose === 'team' ? done(400, null, [clearFlow]) : done(302, `${back}?signin=failed`, [clearFlow]);

  try {
    const res = await fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: {
        authorization: `Basic ${btoa(`${encodeURIComponent(config.clientId)}:${encodeURIComponent(config.clientSecret)}`)}`,
        'content-type': 'application/x-www-form-urlencoded',
        accept: 'application/json'
      },
      body: new URLSearchParams({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: config.redirectUri, code_verifier: flow.verifier }).toString(),
      signal: AbortSignal.timeout(8000)
    });
    // sso answers invalid_grant for an unverified email; the page then says how to verify.
    if (!res.ok) return flow.purpose === 'team' ? done(400, null, [clearFlow]) : done(302, `${back}?signin=failed`, [clearFlow]);
    const { id_token: idToken } = await res.json();
    const keys = jwks ? jwksKeys(jwks, 'EdDSA') : (keysForIsolate ??= jwksKeys(jwksFromUrl(JWKS_URL, fetchImpl), 'EdDSA'));
    const claims = await verifyJwt(idToken, { keys, alg: 'EdDSA', issuer: ISSUER, audience: config.clientId, now: now() });
    if (!timingSafeEqual(claims.nonce ?? '', flow.nonce) || typeof claims.sub !== 'string') return done(400, null, [clearFlow]);
    if (flow.purpose === 'team') return teamSignedIn(claims, flow, config, env, now, clearFlow);
    const session = await seal(
      { sub: claims.sub, name: String(claims.name ?? ''), email: String(claims.email ?? ''), emailVerified: claims.email_verified === true, exp: now() + SESSION_SECONDS },
      await sealKey(config.sessionSecret, 'session')
    );
    return done(302, back, [clearFlow, cookie(SESSION_COOKIE, session, SESSION_SECONDS)]);
  } catch (error) {
    console.error(JSON.stringify({ event: 'careers_signin_failed', name: error instanceof Error ? error.name : 'error', reason: error instanceof Error && error.message.startsWith('jwt:') ? error.message : undefined }));
    return done(400, null, [clearFlow]);
  }
}

export async function GET(req) {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  return handleCallback(req, { env: getCloudflareContext().env });
}
