import { vi, describe, expect, it } from 'vitest';
import { verifyJwt, jwksKeys } from './jwt.js';
import { sealKey, seal, unseal } from './seal.js';
import { readAuthConfig, returnPath, readSession, SESSION_COOKIE, FLOW_COOKIE, ISSUER } from './auth.js';
import { handleLogin } from '../../auth/login/route.js';
import { handleCallback } from '../../auth/callback/route.js';
import { handleLogout } from '../../auth/logout/route.js';

// These tests run the routes with the flow on, which needs the build flag on too (api/careers/_lib/switch.js).
vi.mock('../../../lib/careers.mjs', async (orig) => {
  const real = await orig();
  return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS };
});

const b64u = (bytes) => Buffer.from(bytes).toString('base64url');
const SECRET = Buffer.alloc(32, 7).toString('base64');
const ENV = {
  CAREERS_APPLY_ENABLED: 'true',
  EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com',
  EFOLUSI_ID_CLIENT_ID: 'efolusi-site',
  EFOLUSI_ID_CLIENT_SECRET: 'client-secret-value-0123456789abcdef',
  CAREERS_SESSION_SECRET: SECRET
};
// Real time: the login route stamps the flow cookie with the clock, and the callback checks it.
const NOW = Math.floor(Date.now() / 1000);

async function edKeys(kid = 'k1') {
  const pair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid, alg: 'EdDSA', use: 'sig' };
  return { pair, jwk, kid };
}
async function sign(pair, kid, claims, alg = 'EdDSA') {
  const head = b64u(Buffer.from(JSON.stringify({ alg, kid, typ: 'JWT' })));
  const body = b64u(Buffer.from(JSON.stringify(claims)));
  const sig = await crypto.subtle.sign({ name: 'Ed25519' }, pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64u(new Uint8Array(sig))}`;
}
const claims = (over = {}) => ({ iss: ISSUER, aud: 'efolusi-site', sub: 'user-a', exp: NOW + 300, iat: NOW, nonce: 'n1', email: 'ana@example.com', email_verified: true, name: 'Ana', ...over });

describe('verifyJwt (EdDSA)', () => {
  it('accepts a valid token and returns its claims', async () => {
    const k = await edKeys();
    const keys = jwksKeys(async () => ({ keys: [k.jwk] }), 'EdDSA');
    const got = await verifyJwt(await sign(k.pair, k.kid, claims()), { keys, alg: 'EdDSA', issuer: ISSUER, audience: 'efolusi-site', now: NOW });
    expect(got.sub).toBe('user-a');
  });
  for (const [name, over, message] of [
    ['another audience', { aud: 'pay' }, 'aud'],
    ['another issuer', { iss: 'https://evil.example' }, 'iss'],
    ['an expired token', { exp: NOW - 120 }, 'exp']
  ]) {
    it(`refuses ${name}`, async () => {
      const k = await edKeys();
      const keys = jwksKeys(async () => ({ keys: [k.jwk] }), 'EdDSA');
      await expect(verifyJwt(await sign(k.pair, k.kid, claims(over)), { keys, alg: 'EdDSA', issuer: ISSUER, audience: 'efolusi-site', now: NOW })).rejects.toThrow(message);
    });
  }
  it('refuses a token signed by another key, and a token that names another algorithm', async () => {
    const k = await edKeys();
    const other = await edKeys();
    const keys = jwksKeys(async () => ({ keys: [k.jwk] }), 'EdDSA');
    const opts = { keys, alg: 'EdDSA', issuer: ISSUER, audience: 'efolusi-site', now: NOW };
    await expect(verifyJwt(await sign(other.pair, 'k1', claims()), opts)).rejects.toThrow('signature');
    await expect(verifyJwt(await sign(k.pair, 'k1', claims(), 'none'), opts)).rejects.toThrow('alg');
  });
  it('refetches the key set on an unknown kid, at most once a minute', async () => {
    const k = await edKeys('new');
    let fetches = 0;
    let clock = 1_000_000;
    const keys = jwksKeys(async () => { fetches += 1; return { keys: fetches === 1 ? [] : [k.jwk] }; }, 'EdDSA', { clock: () => clock });
    const opts = { keys, alg: 'EdDSA', issuer: ISSUER, audience: 'efolusi-site', now: NOW };
    await expect(verifyJwt(await sign(k.pair, 'new', claims()), opts)).rejects.toThrow('kid');
    expect(fetches).toBe(1);
    clock += 30_000;
    await expect(verifyJwt(await sign(k.pair, 'new', claims()), opts)).rejects.toThrow('kid');
    expect(fetches).toBe(1);
    clock += 31_000;
    expect((await verifyJwt(await sign(k.pair, 'new', claims()), opts)).sub).toBe('user-a');
    expect(fetches).toBe(2);
    await expect(verifyJwt(await sign(k.pair, 'random', claims()), opts)).rejects.toThrow('kid');
    await expect(verifyJwt(await sign(k.pair, 'random2', claims()), opts)).rejects.toThrow('kid');
    expect(fetches).toBe(2);
  });
  it('drops the key set after 5 minutes, so a key the issuer removed stops working', async () => {
    const k = await edKeys('k1');
    let published = [k.jwk];
    let fetches = 0;
    let clock = 1_000_000;
    const keys = jwksKeys(async () => { fetches += 1; return { keys: published }; }, 'EdDSA', { clock: () => clock });
    const opts = { keys, alg: 'EdDSA', issuer: ISSUER, audience: 'efolusi-site', now: NOW };
    expect((await verifyJwt(await sign(k.pair, 'k1', claims()), opts)).sub).toBe('user-a');
    published = [];
    clock += 299_000;
    expect((await verifyJwt(await sign(k.pair, 'k1', claims()), opts)).sub).toBe('user-a');
    expect(fetches).toBe(1);
    clock += 2_000;
    await expect(verifyJwt(await sign(k.pair, 'k1', claims()), opts)).rejects.toThrow('kid');
    expect(fetches).toBe(2);
  });
});

describe('seal', () => {
  it('opens what it sealed, and refuses a changed value or another purpose', async () => {
    const a = await sealKey(SECRET, 'session');
    const b = await sealKey(SECRET, 'flow');
    const box = await seal({ x: 1 }, a);
    expect(await unseal(box, a)).toEqual({ x: 1 });
    expect(await unseal(box, b)).toBeNull();
    expect(await unseal(`${box.slice(0, -2)}AA`, a)).toBeNull();
    expect(await unseal('junk', a)).toBeNull();
  });
});

describe('readAuthConfig', () => {
  it('needs the client id, the client secret and a session secret of at least 32 bytes', () => {
    expect(readAuthConfig(ENV)).toMatchObject({ clientId: 'efolusi-site', redirectUri: 'https://efolusi.com/api/auth/callback' });
    expect(readAuthConfig({ ...ENV, EFOLUSI_ID_CLIENT_SECRET: '' })).toBeNull();
    expect(readAuthConfig({ ...ENV, CAREERS_SESSION_SECRET: Buffer.alloc(16).toString('base64') })).toBeNull();
    expect(readAuthConfig({ ...ENV, EFOLUSI_EXTERNAL_ORIGIN: undefined })).toBeNull();
  });
});

describe('returnPath: the exact allowlist', () => {
  it('allows the apply page of an open role and My applications, in en or id', () => {
    expect(returnPath({ lang: 'en', role: 'go-engineer' })).toBe('/en/careers/go-engineer/apply');
    expect(returnPath({ lang: 'id', next: 'applications' })).toBe('/id/careers/applications');
  });
  it('refuses anything else', () => {
    for (const q of [{ lang: 'en', role: 'nope' }, { lang: 'en', role: '../admin' }, { lang: 'xx', role: 'go-engineer' },
      { lang: 'en', next: '//evil.example' }, { lang: 'en', next: 'https://evil.example' }, {}]) {
      expect(returnPath(q)).toBeNull();
    }
  });
});

function cookieOf(res, name) {
  const all = res.headers.getSetCookie();
  const line = all.find((c) => c.startsWith(`${name}=`));
  return line ? { line, value: line.slice(name.length + 1).split(';')[0] } : null;
}

describe('GET /api/auth/login', () => {
  it('redirects to the authorize endpoint with PKCE S256, state and nonce, and sets a sealed flow cookie', async () => {
    const res = await handleLogin(new Request('https://efolusi.com/api/auth/login?role=go-engineer&lang=en'), { env: ENV });
    expect(res.status).toBe(302);
    const to = new URL(res.headers.get('location'));
    expect(`${to.origin}${to.pathname}`).toBe(`${ISSUER}/api/auth/oauth2/authorize`);
    const p = Object.fromEntries(to.searchParams);
    expect(p).toMatchObject({ response_type: 'code', client_id: 'efolusi-site', redirect_uri: 'https://efolusi.com/api/auth/callback', scope: 'openid email profile', code_challenge_method: 'S256' });
    expect(p.state).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(p.nonce).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(p.code_challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const flow = cookieOf(res, FLOW_COOKIE);
    expect(flow.line).toMatch(/HttpOnly/);
    expect(flow.line).toMatch(/Secure/);
    expect(flow.line).toMatch(/SameSite=Lax/);
    expect(flow.line).toMatch(/Path=\//);
    expect(flow.value).not.toContain(p.state);
    const opened = await unseal(decodeURIComponent(flow.value), await sealKey(SECRET, 'flow'));
    expect(opened).toMatchObject({ state: p.state, nonce: p.nonce, returnTo: '/en/careers/go-engineer/apply' });
    const challenge = b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(opened.verifier))));
    expect(challenge).toBe(p.code_challenge);
  });
  it('refuses a return path off the allowlist, and never redirects there', async () => {
    const res = await handleLogin(new Request('https://efolusi.com/api/auth/login?next=//evil.example&lang=en'), { env: ENV });
    expect(res.status).toBe(400);
    expect(res.headers.get('location')).toBeNull();
  });
  it('answers 503 without its secrets, and 404 with the switch off', async () => {
    expect((await handleLogin(new Request('https://efolusi.com/api/auth/login?role=go-engineer&lang=en'), { env: { ...ENV, CAREERS_SESSION_SECRET: '' } })).status).toBe(503);
    expect((await handleLogin(new Request('https://efolusi.com/api/auth/login?role=go-engineer&lang=en'), { env: { ...ENV, CAREERS_APPLY_ENABLED: 'false' } })).status).toBe(404);
  });
});

describe('GET /api/auth/callback', () => {
  async function started() {
    const res = await handleLogin(new Request('https://efolusi.com/api/auth/login?role=go-engineer&lang=en'), { env: ENV });
    const p = Object.fromEntries(new URL(res.headers.get('location')).searchParams);
    const flow = cookieOf(res, FLOW_COOKIE).value;
    const opened = await unseal(decodeURIComponent(flow), await sealKey(SECRET, 'flow'));
    return { p, flow, opened };
  }
  async function setup(idOver = {}) {
    const k = await edKeys();
    const s = await started();
    const tokenCalls = [];
    const fetchImpl = async (url, init) => {
      tokenCalls.push({ url, init });
      return new Response(JSON.stringify({ id_token: await sign(k.pair, k.kid, claims({ nonce: s.opened.nonce, ...idOver })), access_token: 'x' }), { status: 200 });
    };
    const deps = { env: ENV, fetchImpl, jwks: async () => ({ keys: [k.jwk] }), now: () => NOW };
    return { ...s, deps, tokenCalls };
  }
  const cb = (state, flow, code = 'c1') => new Request(`https://efolusi.com/api/auth/callback?code=${code}&state=${state}`, { headers: { cookie: `${FLOW_COOKIE}=${flow}` } });

  it('swaps the code with client_secret_basic and the verifier, sets the session cookie and goes to the return path', async () => {
    const s = await setup();
    const res = await handleCallback(cb(s.p.state, s.flow), s.deps);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://efolusi.com/en/careers/go-engineer/apply');
    const call = s.tokenCalls[0];
    expect(call.url).toBe(`${ISSUER}/api/auth/oauth2/token`);
    expect(call.init.headers.authorization).toBe(`Basic ${btoa('efolusi-site:client-secret-value-0123456789abcdef')}`);
    const body = new URLSearchParams(call.init.body);
    expect(Object.fromEntries(body)).toEqual({ grant_type: 'authorization_code', code: 'c1', redirect_uri: 'https://efolusi.com/api/auth/callback', code_verifier: s.opened.verifier });
    const session = cookieOf(res, SESSION_COOKIE);
    expect(session.line).toMatch(/HttpOnly/);
    expect(session.line).toMatch(/Secure/);
    expect(session.line).toMatch(/SameSite=Lax/);
    expect(session.line).toMatch(/Max-Age=7200/);
    expect(cookieOf(res, FLOW_COOKIE).line).toMatch(/Max-Age=0/);
    const req = new Request('https://efolusi.com/', { headers: { cookie: `${SESSION_COOKIE}=${session.value}` } });
    expect(await readSession(req, ENV, NOW + 60)).toEqual({ sub: 'user-a', name: 'Ana', email: 'ana@example.com', emailVerified: true });
    expect(await readSession(req, ENV, NOW + 7201)).toBeNull();
  });
  it('refuses a state that does not match, and swaps no code', async () => {
    const s = await setup();
    const res = await handleCallback(cb('wrong-state', s.flow), s.deps);
    expect(res.status).toBe(400);
    expect(s.tokenCalls).toEqual([]);
    expect(cookieOf(res, SESSION_COOKIE)).toBeNull();
  });
  it('refuses without the flow cookie', async () => {
    const s = await setup();
    const res = await handleCallback(new Request(`https://efolusi.com/api/auth/callback?code=c&state=${s.p.state}`), s.deps);
    expect(res.status).toBe(400);
    expect(s.tokenCalls).toEqual([]);
  });
  it('refuses an ID token with another nonce, or for another client', async () => {
    for (const over of [{ nonce: 'other' }, { aud: 'pay' }]) {
      const s = await setup(over);
      const res = await handleCallback(cb(s.p.state, s.flow), s.deps);
      expect(res.status).toBe(400);
      expect(cookieOf(res, SESSION_COOKIE)).toBeNull();
    }
  });
  it('keeps email_verified false in the session, so the form refuses it', async () => {
    const s = await setup({ email_verified: false });
    const res = await handleCallback(cb(s.p.state, s.flow), s.deps);
    const value = cookieOf(res, SESSION_COOKIE).value;
    const req = new Request('https://efolusi.com/', { headers: { cookie: `${SESSION_COOKIE}=${value}` } });
    expect((await readSession(req, ENV, NOW)).emailVerified).toBe(false);
  });
  it('goes back to the return path with signin=failed when my.efolusi.com sends an error', async () => {
    const s = await setup();
    const res = await handleCallback(new Request(`https://efolusi.com/api/auth/callback?error=access_denied&state=${s.p.state}`, { headers: { cookie: `${FLOW_COOKIE}=${s.flow}` } }), s.deps);
    expect(res.headers.get('location')).toBe('https://efolusi.com/en/careers/go-engineer/apply?signin=failed');
    expect(s.tokenCalls).toEqual([]);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the session cookie; refuses a cross-origin post', async () => {
    const ok = await handleLogout(new Request('https://efolusi.com/api/auth/logout', { method: 'POST', headers: { origin: 'https://efolusi.com' } }), { env: ENV });
    expect(ok.status).toBe(204);
    expect(cookieOf(ok, SESSION_COOKIE).line).toMatch(/Max-Age=0/);
    expect(cookieOf(ok, '__Host-efolusi_team').line).toMatch(/Max-Age=0/);
    const bad = await handleLogout(new Request('https://efolusi.com/api/auth/logout', { method: 'POST', headers: { origin: 'https://evil.example' } }), { env: ENV });
    expect(bad.status).toBe(403);
  });
});
