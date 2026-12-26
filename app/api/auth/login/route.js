import { AUTHORIZE_URL, FLOW_COOKIE, FLOW_SECONDS, cookie, readAuthConfig, returnPath } from '../../careers/_lib/auth.js';
import { bytesB64url } from '../../careers/_lib/jwt.js';
import { seal, sealKey } from '../../careers/_lib/seal.js';
import { careersApplyEnabled } from '../../careers/_lib/switch.js';

const random = () => bytesB64url(crypto.getRandomValues(new Uint8Array(32)));

/* GET /api/auth/login?lang=en&role=<slug> (or next=applications): starts the sign-in with Efolusi ID. */
export async function handleLogin(req, { env }) {
  if (!careersApplyEnabled(env)) return new Response('Not Found', { status: 404 });
  const config = readAuthConfig(env);
  if (!config) return new Response('Sign-in is not available', { status: 503 });
  const q = new URL(req.url).searchParams;
  const returnTo = returnPath({ lang: q.get('lang') ?? undefined, role: q.get('role') ?? undefined, next: q.get('next') ?? undefined });
  if (!returnTo) return new Response('Bad request', { status: 400 });

  return startSignIn(config, { returnTo });
}

/* The redirect to Efolusi ID's authorize endpoint, with PKCE S256, state and nonce sealed in the flow cookie.
   `flow` adds fields to the sealed flow (returnTo, purpose, startedAt); `authorize` adds query parameters. */
export async function startSignIn(config, flowFields, authorize = {}, now = Math.floor(Date.now() / 1000)) {
  const state = random();
  const nonce = random();
  const verifier = random();
  const challenge = bytesB64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  const flow = await seal({ state, nonce, verifier, ...flowFields, exp: now + FLOW_SECONDS }, await sealKey(config.sessionSecret, 'flow'));

  const to = new URL(AUTHORIZE_URL);
  to.search = new URLSearchParams({
    response_type: 'code', client_id: config.clientId, redirect_uri: config.redirectUri, scope: 'openid email profile',
    state, nonce, code_challenge: challenge, code_challenge_method: 'S256', ...authorize
  }).toString();
  const headers = new Headers({ location: to.href, 'cache-control': 'no-store' });
  headers.append('set-cookie', cookie(FLOW_COOKIE, flow, FLOW_SECONDS));
  return new Response(null, { status: 302, headers });
}

export async function GET(req) {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  return handleLogin(req, { env: getCloudflareContext().env });
}
