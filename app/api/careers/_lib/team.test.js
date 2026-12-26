import { vi, describe, expect, it } from 'vitest';
import { handleTeamPage } from '../../team/careers/route.js';
import { handleTeamCv } from '../../team/careers/cv/route.js';
import { handleTeamLogin } from '../../team/login/route.js';
import { handleCallback } from '../../auth/callback/route.js';
import { readReviewers } from './team.js';
import { FLOW_COOKIE, ISSUER, TEAM_COOKIE, TEAM_SECONDS } from './auth.js';
import { seal, sealKey, unseal } from './seal.js';

// These tests run the routes with the flow on, which needs the build flag on too (api/careers/_lib/switch.js).
vi.mock('../../../lib/careers.mjs', async (orig) => {
  const real = await orig();
  return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS };
});

/* The review area (plan step 9, as decided 2026-12-26: Efolusi ID, not Cloudflare Access). A reviewer signs in again
   on entry (prompt=login, auth_time checked), gets a 30-minute team session of its own, and must have a verified
   email on the CAREERS_REVIEWERS list. Access stays an optional second lock, off until both its settings exist. */

const NOW = Math.floor(Date.now() / 1000);
const b64u = (b) => Buffer.from(b).toString('base64url');
const SECRET = Buffer.alloc(32, 9).toString('base64');
const TEAM = 'https://efolusi.cloudflareaccess.com';
const AUD = 'aud-tag-0123';
const BASE_ENV = {
  CAREERS_APPLY_ENABLED: 'true',
  EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com',
  EFOLUSI_ID_CLIENT_ID: 'efolusi-site',
  EFOLUSI_ID_CLIENT_SECRET: 'client-secret-value-0123456789abcdef',
  CAREERS_SESSION_SECRET: SECRET,
  CAREERS_REVIEWERS: 'owner@example.com'
};

const APP = { id: 'a1', sub: 'user-a', name: 'Ana <b>', email: 'ana@example.com', role_slug: 'go-engineer', phone: '+62 1', link: 'https://example.com/me',
  answer: '<script>alert(1)</script> I like Go.', cv_object: 'cv-a1', cv_size: 9, state: 'received', created_at: '2026-12-20T00:00:00.000Z' };

async function teamCookie(over = {}) {
  const value = await seal({ sub: 'owner-sub', email: 'owner@example.com', emailVerified: true, exp: NOW + TEAM_SECONDS, ...over }, await sealKey(SECRET, 'team'));
  return `${TEAM_COOKIE}=${value}`;
}
async function rsa(kid = 'r1') {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  return { pair, jwk: { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid }, kid };
}
async function accessJwt(k, over = {}) {
  const head = b64u(JSON.stringify({ alg: 'RS256', kid: k.kid }));
  const body = b64u(JSON.stringify({ iss: TEAM, aud: [AUD], email: 'owner@example.com', exp: NOW + 300, iat: NOW, ...over }));
  const sig = await crypto.subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, k.pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64u(new Uint8Array(sig))}`;
}
function setup(over = {}) {
  const log = [];
  const limits = [];
  const apps = [APP, { ...APP, id: 'w1', state: 'withdrawn' }];
  const deps = {
    env: { ...BASE_ENV, CAREERS_CV: { async get(key) { return key === 'cv/cv-a1' ? { body: new Blob(['%PDF-1.7 x']).stream(), size: 10 } : null; } } },
    store: {
      async teamList() { return apps; },
      async teamGet(id) { return apps.find((a) => a.id === id) ?? null; },
      async logAccess(entry) { log.push(entry); }
    },
    readLimit: async (r, key) => { limits.push(key); return true; },
    now: () => new Date(NOW * 1000),
    ...over
  };
  return { log, limits, deps };
}
const req = (path, headers = {}) => new Request(`https://efolusi.com${path}`, { headers });

describe('plainEmail', () => {
  it('lower-cases a plain ASCII address and refuses anything else', async () => {
    const { plainEmail } = await import('./team.js');
    expect(plainEmail('Owner@Example.com')).toBe('owner@example.com');
    for (const bad of ['owner@exampl\u212A.com', 'own\u0130r@example.com', 'owner@example.com ', 'a b@x.com', '', 42, null, `${'a'.repeat(250)}@x.com`]) {
      expect(plainEmail(bad)).toBeNull();
    }
  });
});

describe('readReviewers', () => {
  it('reads a comma or newline list, lower case, and nothing from a blank value', () => {
    expect(readReviewers({ CAREERS_REVIEWERS: ' A@x.com,\nb@y.com ,' })).toEqual(new Set(['a@x.com', 'b@y.com']));
    expect(readReviewers({})).toEqual(new Set());
  });
});

describe('/api/team/careers: the team session and the reviewer list', () => {
  it('lists applications for a signed-in reviewer: no-store, nonce CSP, rate limited by reviewer, no log for the list', async () => {
    const s = setup();
    const res = await handleTeamPage(req('/api/team/careers', { cookie: await teamCookie() }), s.deps);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Go engineer, command lines');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-security-policy')).toMatch(/default-src 'none'/);
    expect(s.limits).toEqual(['team:owner@example.com']);
    expect(s.log).toEqual([]);
  });

  it('sends a person without a team session to sign in again', async () => {
    const s = setup();
    const res = await handleTeamPage(req('/api/team/careers?id=a1'), s.deps);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/api/team/login');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(s.log).toEqual([]);
  });

  it('does not take the applicant session, an expired team session, or one sealed for another purpose', async () => {
    for (const cookie of [
      `__Host-efolusi_session=${await seal({ sub: 'owner-sub', email: 'owner@example.com', emailVerified: true, exp: NOW + 600 }, await sealKey(SECRET, 'session'))}`,
      await teamCookie({ exp: NOW - 1 }),
      `${TEAM_COOKIE}=${await seal({ sub: 'owner-sub', email: 'owner@example.com', emailVerified: true, exp: NOW + 600 }, await sealKey(SECRET, 'session'))}`
    ]) {
      const s = setup();
      expect((await handleTeamPage(req('/api/team/careers', { cookie }), s.deps)).status).toBe(302);
    }
  });

  it('refuses a session whose email is not on the list, or is not verified, and refuses everyone while the list is empty', async () => {
    for (const [cookie, env] of [
      [await teamCookie({ email: '\u212Aim@example.com' }), { CAREERS_REVIEWERS: 'kim@example.com' }],
      [await teamCookie({ email: 'mallory@example.com' }), {}],
      [await teamCookie({ emailVerified: false }), {}],
      [await teamCookie(), { CAREERS_REVIEWERS: '' }],
      [await teamCookie(), { CAREERS_REVIEWERS: undefined }]
    ]) {
      const s = setup();
      Object.assign(s.deps.env, env);
      const res = await handleTeamPage(req('/api/team/careers?id=a1', { cookie }), s.deps);
      expect(res.status).toBe(403);
      expect(await res.text()).not.toContain('Ana');
      expect(s.log).toEqual([]);
    }
  });

  it('answers 429 when the rate limit says no, before reading anything', async () => {
    let reads = 0;
    const s = setup({ readLimit: async () => false });
    s.deps.store.teamList = async () => { reads += 1; return []; };
    expect((await handleTeamPage(req('/api/team/careers', { cookie: await teamCookie() }), s.deps)).status).toBe(429);
    expect(reads).toBe(0);
  });

  it('shows one application with every value escaped, and logs the view', async () => {
    const s = setup();
    const html = await (await handleTeamPage(req('/api/team/careers?id=a1', { cookie: await teamCookie() }), s.deps)).text();
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('href="/api/team/careers/cv?id=a1"');
    expect(s.log).toEqual([{ member: 'owner@example.com', applicationId: 'a1', action: 'view', at: new Date(NOW * 1000).toISOString() }]);
  });

  it('runs no CV filter on the server: the page never reads the CV', async () => {
    const s = setup();
    let reads = 0;
    s.deps.env.CAREERS_CV.get = async () => { reads += 1; return null; };
    expect((await handleTeamPage(req('/api/team/careers?id=a1', { cookie: await teamCookie() }), s.deps)).status).toBe(200);
    expect(reads).toBe(0);
  });

  it('answers 404 for an unknown id, 404 with the switch off, and 503 without the bindings', async () => {
    const s = setup();
    const cookie = await teamCookie();
    expect((await handleTeamPage(req('/api/team/careers?id=zz', { cookie }), s.deps)).status).toBe(404);
    expect((await handleTeamPage(req('/api/team/careers', { cookie }), { ...s.deps, store: null })).status).toBe(503);
    s.deps.env.CAREERS_APPLY_ENABLED = 'false';
    expect((await handleTeamPage(req('/api/team/careers', { cookie }), s.deps)).status).toBe(404);
  });
});

describe('the review page looks like the site', () => {
  it('carries the Meridian tokens and its own rules in one style block under the nonce, and nothing inline', async () => {
    const s = setup();
    const res = await handleTeamPage(req('/api/team/careers', { cookie: await teamCookie() }), s.deps);
    const html = await res.text();
    const nonce = res.headers.get('content-security-policy').match(/style-src 'nonce-([^']+)'/)[1];
    const styles = [...html.matchAll(/<style([^>]*)>/g)];
    expect(styles).toHaveLength(1);
    expect(styles[0][1]).toBe(` nonce="${nonce}"`);
    expect(html).toContain('--surface-page');
    expect(html).toContain('--font-sans');
    expect(html).not.toMatch(/ style="/);
  });

  it('lists each application by its role title and a readable date, in a table', async () => {
    const s = setup();
    const html = await (await handleTeamPage(req('/api/team/careers', { cookie: await teamCookie() }), s.deps)).text();
    expect(html).toContain('<table');
    expect(html).toContain('>Go engineer, command lines</a>');
    // at phone width each row stacks as a small card, its cells labelled
    expect(html).toContain('<td data-label="Sent">');
    expect(html).toContain('<td data-label="State">');
    const { TEAM_CSS } = await import('../../../lib/team-css.generated.js');
    expect(TEAM_CSS).toMatch(/@media \(max-width:599px\)\{[^}]*thead\{/);
    expect(TEAM_CSS).toContain('td::before{content:attr(data-label)');
    expect(html).toContain('20 December 2026');
    expect(html).not.toContain('>go-engineer<');
  });

  it('shows one application with its role title, a readable date, the download button and the first-filter button', async () => {
    const s = setup();
    const html = await (await handleTeamPage(req('/api/team/careers?id=a1', { cookie: await teamCookie() }), s.deps)).text();
    expect(html).toContain('<h1>Go engineer, command lines</h1>');
    expect(html).toContain('20 December 2026');
    expect(html).toMatch(/<a class="btn btn-primary" href="\/api\/team\/careers\/cv\?id=a1"[^>]*>/);
    expect(html).toMatch(/<button class="btn btn-secondary" id="scan" type="button"/);
    // the state in words, and the first filter explained in one line
    expect(html).toContain('Received: the applicant is waiting for an answer.');
    expect(html).toContain('The first filter searches the PDF for markers of active content (JavaScript, launch actions, embedded files). A warning only: it cannot see inside compressed parts.');
  });

  it('keeps an unknown role slug as text, escaped', async () => {
    const s = setup();
    s.deps.store.teamGet = async () => ({ ...APP, role_slug: 'old-<role>' });
    const html = await (await handleTeamPage(req('/api/team/careers?id=a1', { cookie: await teamCookie() }), s.deps)).text();
    expect(html).toContain('<h1>old-&lt;role&gt;</h1>');
  });

  it('the generated stylesheet is the one the build script writes from the installed Meridian tokens', async () => {
    const { teamCss } = await import('../../../../scripts/build-team-css.mjs');
    const { TEAM_CSS } = await import('../../../lib/team-css.generated.js');
    expect(TEAM_CSS).toBe(teamCss());
  });
});

describe('Cloudflare Access: an optional second lock', () => {
  it('is off while its settings are not set: the team session alone lets the reviewer in', async () => {
    const s = setup();
    expect((await handleTeamPage(req('/api/team/careers', { cookie: await teamCookie() }), s.deps)).status).toBe(200);
  });
  it('with both settings set, both locks apply: no JWT or a wrong one is refused, a valid one passes', async () => {
    const k = await rsa();
    const s = setup({ accessKeys: async () => ({ keys: [k.jwk] }) });
    Object.assign(s.deps.env, { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD });
    const cookie = await teamCookie();
    expect((await handleTeamPage(req('/api/team/careers', { cookie }), s.deps)).status).toBe(403);
    expect((await handleTeamPage(req('/api/team/careers', { cookie, 'cf-access-jwt-assertion': await accessJwt(k, { aud: ['other'] }) }), s.deps)).status).toBe(403);
    expect((await handleTeamPage(req('/api/team/careers', { cookie, 'cf-access-jwt-assertion': await accessJwt(k) }), s.deps)).status).toBe(200);
    // a valid Access token alone, without the team session, is not enough
    expect((await handleTeamPage(req('/api/team/careers', { 'cf-access-jwt-assertion': await accessJwt(k) }), s.deps)).status).toBe(302);
  });
  it('with only one of its settings set, refuses everyone', async () => {
    for (const env of [{ ACCESS_TEAM_DOMAIN: TEAM }, { ACCESS_AUD: AUD }]) {
      const s = setup();
      Object.assign(s.deps.env, env);
      expect((await handleTeamPage(req('/api/team/careers', { cookie: await teamCookie() }), s.deps)).status).toBe(403);
    }
  });
});

describe('/api/team/careers/cv', () => {
  it('downloads as an attachment only, with nosniff, no-store and a sandbox CSP, and logs the download', async () => {
    const s = setup();
    const res = await handleTeamCv(req('/api/team/careers/cv?id=a1', { cookie: await teamCookie() }), s.deps);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="cv-a1.pdf"');
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-security-policy')).toBe('sandbox');
    expect(await res.text()).toBe('%PDF-1.7 x');
    expect(s.log.map((e) => e.action)).toEqual(['download']);
  });
  it('answers 410 for a withdrawn application, and reads no CV without a team session', async () => {
    const s = setup();
    expect((await handleTeamCv(req('/api/team/careers/cv?id=w1', { cookie: await teamCookie() }), s.deps)).status).toBe(410);
    let reads = 0;
    s.deps.env.CAREERS_CV.get = async () => { reads += 1; return null; };
    expect((await handleTeamCv(req('/api/team/careers/cv?id=a1'), s.deps)).status).toBe(302);
    expect(reads).toBe(0);
  });
});

describe('GET /api/team/login: sign in again on entry', () => {
  it('starts a sign-in with prompt=login and a flow marked for the team area', async () => {
    const res = await handleTeamLogin(req('/api/team/login'), { env: BASE_ENV, now: () => new Date(NOW * 1000) });
    expect(res.status).toBe(302);
    const to = new URL(res.headers.get('location'));
    expect(`${to.origin}${to.pathname}`).toBe(`${ISSUER}/api/auth/oauth2/authorize`);
    expect(to.searchParams.get('prompt')).toBe('login');
    expect(to.searchParams.get('code_challenge_method')).toBe('S256');
    const flow = res.headers.getSetCookie().find((c) => c.startsWith(`${FLOW_COOKIE}=`));
    const opened = await unseal(decodeURIComponent(flow.split(';')[0].slice(FLOW_COOKIE.length + 1)), await sealKey(SECRET, 'flow'));
    expect(opened).toMatchObject({ purpose: 'team', startedAt: NOW, returnTo: '/api/team/careers' });
  });
  it('refuses everyone while the reviewer list is empty, and answers 404 with the switch off', async () => {
    expect((await handleTeamLogin(req('/api/team/login'), { env: { ...BASE_ENV, CAREERS_REVIEWERS: '' } })).status).toBe(403);
    expect((await handleTeamLogin(req('/api/team/login'), { env: { ...BASE_ENV, CAREERS_APPLY_ENABLED: 'false' } })).status).toBe(404);
  });
});

describe('the callback for a team sign-in', () => {
  async function edKeys() {
    const pair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
    return { pair, jwk: { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' } };
  }
  async function idToken(k, claims) {
    const head = b64u(JSON.stringify({ alg: 'EdDSA', kid: 'k1' }));
    const body = b64u(JSON.stringify(claims));
    const sig = await crypto.subtle.sign({ name: 'Ed25519' }, k.pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
    return `${head}.${body}.${b64u(new Uint8Array(sig))}`;
  }
  async function run(over = {}, env = BASE_ENV) {
    const k = await edKeys();
    const login = await handleTeamLogin(req('/api/team/login'), { env, now: () => new Date(NOW * 1000) });
    const state = new URL(login.headers.get('location')).searchParams.get('state');
    const flowLine = login.headers.getSetCookie().find((c) => c.startsWith(`${FLOW_COOKIE}=`)).split(';')[0];
    const opened = await unseal(decodeURIComponent(flowLine.slice(FLOW_COOKIE.length + 1)), await sealKey(SECRET, 'flow'));
    const claims = { iss: ISSUER, aud: 'efolusi-site', sub: 'owner-sub', exp: NOW + 300, iat: NOW, nonce: opened.nonce, email: 'owner@example.com', email_verified: true, auth_time: NOW + 2, ...over };
    const fetchImpl = async () => new Response(JSON.stringify({ id_token: await idToken(k, claims) }), { status: 200 });
    const res = await handleCallback(new Request(`https://efolusi.com/api/auth/callback?code=c&state=${state}`, { headers: { cookie: flowLine } }), { env, fetchImpl, jwks: async () => ({ keys: [k.jwk] }), now: () => NOW + 5 });
    return res;
  }
  const teamSet = (res) => res.headers.getSetCookie().find((c) => c.startsWith(`${TEAM_COOKIE}=`) && !/Max-Age=0/.test(c));

  it('sets the 30-minute team cookie (HttpOnly, Secure, SameSite=Strict) and moves on with a same-site step', async () => {
    const res = await run();
    expect(res.status).toBe(200);
    const line = teamSet(res);
    expect(line).toMatch(/HttpOnly/);
    expect(line).toMatch(/Secure/);
    expect(line).toMatch(/SameSite=Strict/);
    expect(line).toMatch(/Max-Age=1800/);
    expect(line).toMatch(/Path=\//);
    expect(res.headers.getSetCookie().some((c) => c.startsWith('__Host-efolusi_session='))).toBe(false);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.text()).toContain('url=/api/team/careers');
  });
  it('refuses an ID token whose sign-in is older than the request, or that has no auth_time', async () => {
    for (const over of [{ auth_time: NOW - 10 }, { auth_time: undefined }, { auth_time: String(NOW + 2) }]) {
      const res = await run(over);
      expect(res.status).toBe(400);
      expect(teamSet(res)).toBeUndefined();
    }
  });
  it('refuses an email off the list or not verified, and sets no cookie', async () => {
    for (const over of [{ email: 'mallory@example.com' }, { email_verified: false }]) {
      const res = await run(over);
      expect(res.status).toBe(403);
      expect(teamSet(res)).toBeUndefined();
    }
  });
  it('refuses an email that is not plain ASCII, even when lower-casing would put it on the list (Kelvin sign to k)', async () => {
    const env = { ...BASE_ENV, CAREERS_REVIEWERS: 'kim@example.com' };
    expect('\u212Aim@example.com'.toLowerCase()).toBe('kim@example.com');
    const res = await run({ email: '\u212Aim@example.com' }, env);
    expect(res.status).toBe(403);
    expect(teamSet(res)).toBeUndefined();
    expect(teamSet(await run({ email: 'Kim@Example.com' }, env))).toBeDefined();
  });
});
