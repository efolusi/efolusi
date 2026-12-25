import { vi, describe, expect, it } from 'vitest';
import { handleTeamPage } from '../../team/careers/route.js';
import { handleTeamCv } from '../../team/careers/cv/route.js';
import { readReviewers } from './team.js';

// These tests run the routes with the flow on, which needs the build flag on too (api/careers/_lib/switch.js).
vi.mock('../../../lib/careers.mjs', async (orig) => {
  const real = await orig();
  return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS };
});

const TEAM = 'https://efolusi.cloudflareaccess.com';
const AUD = 'aud-tag-0123';
const NOW = Math.floor(Date.now() / 1000);
const b64u = (b) => Buffer.from(b).toString('base64url');

async function rsa(kid = 'r1') {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  return { pair, jwk: { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid }, kid };
}
async function token(k, over = {}) {
  const head = b64u(JSON.stringify({ alg: 'RS256', kid: k.kid }));
  const body = b64u(JSON.stringify({ iss: TEAM, aud: [AUD], email: 'Owner@Example.com', exp: NOW + 300, iat: NOW, ...over }));
  const sig = await crypto.subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, k.pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64u(new Uint8Array(sig))}`;
}

const APP = { id: 'a1', sub: 'user-a', name: 'Ana <b>', email: 'ana@example.com', role_slug: 'go-engineer', phone: '+62 1', link: 'https://example.com/me',
  answer: '<script>alert(1)</script> I like Go.', cv_object: 'cv-a1', cv_size: 9, state: 'received', created_at: '2026-12-20T00:00:00.000Z' };

async function setup(over = {}) {
  const k = await rsa();
  const log = [];
  const apps = [APP, { ...APP, id: 'w1', state: 'withdrawn' }];
  const deps = {
    env: { CAREERS_APPLY_ENABLED: 'true', ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, CAREERS_REVIEWERS: 'owner@example.com, other@example.com',
      CAREERS_CV: { async get(key) { return key === 'cv/cv-a1' ? { body: new Blob(['%PDF-1.7 x']).stream(), size: 10 } : null; } } },
    store: {
      async teamList() { return apps; },
      async teamGet(id) { return apps.find((a) => a.id === id) ?? null; },
      async logAccess(entry) { log.push(entry); }
    },
    accessKeys: async () => ({ keys: [k.jwk] }),
    now: () => new Date(NOW * 1000),
    ...over
  };
  return { k, log, deps };
}
const req = (path, jwt) => new Request(`https://efolusi.com${path}`, { headers: jwt ? { 'cf-access-jwt-assertion': jwt } : {} });

describe('readReviewers', () => {
  it('reads a comma or newline list, lower case, and nothing from a blank value', () => {
    expect(readReviewers({ CAREERS_REVIEWERS: ' A@x.com,\nb@y.com ,' })).toEqual(new Set(['a@x.com', 'b@y.com']));
    expect(readReviewers({})).toEqual(new Set());
  });
});

describe('/api/team/careers: Access JWT and the reviewer list, both required', () => {
  it('lists applications for a reviewer, and logs nothing for the list', async () => {
    const s = await setup();
    const res = await handleTeamPage(req('/api/team/careers', await token(s.k)), s.deps);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('go-engineer');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-security-policy')).toMatch(/default-src 'none'/);
    expect(s.log).toEqual([]);
  });
  for (const [name, mk] of [
    ['no token', async () => null],
    ['another audience', async (s) => token(s.k, { aud: ['other'] })],
    ['another issuer', async (s) => token(s.k, { iss: 'https://evil.cloudflareaccess.com' })],
    ['an email off the list', async (s) => token(s.k, { email: 'mallory@example.com' })],
    ['an expired token', async (s) => token(s.k, { exp: NOW - 600 })]
  ]) {
    it(`refuses ${name} with 403, and logs nothing`, async () => {
      const s = await setup();
      const res = await handleTeamPage(req('/api/team/careers?id=a1', await mk(s)), s.deps);
      expect(res.status).toBe(403);
      expect(await res.text()).not.toContain('Ana');
      expect(s.log).toEqual([]);
    });
  }
  it('refuses everyone while the reviewer list or the Access settings are not set', async () => {
    for (const env of [{ CAREERS_REVIEWERS: '' }, { ACCESS_AUD: '' }, { ACCESS_TEAM_DOMAIN: '' }]) {
      const s = await setup();
      Object.assign(s.deps.env, env);
      expect((await handleTeamPage(req('/api/team/careers', await token(s.k)), s.deps)).status).toBe(403);
    }
  });
  it('shows one application with every value escaped, and logs the view', async () => {
    const s = await setup();
    const res = await handleTeamPage(req('/api/team/careers?id=a1', await token(s.k)), s.deps);
    const html = await res.text();
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Ana &lt;b&gt;');
    expect(html).toContain('href="/api/team/careers/cv?id=a1"');
    expect(s.log).toEqual([{ member: 'owner@example.com', applicationId: 'a1', action: 'view', at: new Date(NOW * 1000).toISOString() }]);
  });
  it('runs no CV filter on the server: the page never reads the CV', async () => {
    const s = await setup();
    let reads = 0;
    s.deps.env.CAREERS_CV.get = async () => { reads += 1; return null; };
    expect((await handleTeamPage(req('/api/team/careers?id=a1', await token(s.k)), s.deps)).status).toBe(200);
    expect(reads).toBe(0);
  });
  it('answers 404 for an unknown id, and 404 for everything with the switch off', async () => {
    const s = await setup();
    expect((await handleTeamPage(req('/api/team/careers?id=zz', await token(s.k)), s.deps)).status).toBe(404);
    s.deps.env.CAREERS_APPLY_ENABLED = 'false';
    expect((await handleTeamPage(req('/api/team/careers', await token(s.k)), s.deps)).status).toBe(404);
  });
});

describe('/api/team/careers/cv', () => {
  it('downloads as an attachment only, with nosniff, no-store and a sandbox CSP, and logs the download', async () => {
    const s = await setup();
    const res = await handleTeamCv(req('/api/team/careers/cv?id=a1', await token(s.k)), s.deps);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="cv-a1.pdf"');
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-security-policy')).toBe('sandbox');
    expect(await res.text()).toBe('%PDF-1.7 x');
    expect(s.log.map((e) => e.action)).toEqual(['download']);
  });
  it('answers 410 for a withdrawn application, whose CV is gone', async () => {
    const s = await setup();
    expect((await handleTeamCv(req('/api/team/careers/cv?id=w1', await token(s.k)), s.deps)).status).toBe(410);
  });
  it('refuses without a valid Access token, and reads no CV', async () => {
    const s = await setup();
    let reads = 0;
    s.deps.env.CAREERS_CV.get = async () => { reads += 1; return null; };
    expect((await handleTeamCv(req('/api/team/careers/cv?id=a1', null), s.deps)).status).toBe(403);
    expect(reads).toBe(0);
  });
});

describe('/api/team/careers without the bindings', () => {
  it('answers 503 to a reviewer instead of failing', async () => {
    const s = await setup();
    const t = await token(s.k);
    expect((await handleTeamPage(req('/api/team/careers', t), { ...s.deps, store: null })).status).toBe(503);
    expect((await handleTeamCv(req('/api/team/careers/cv?id=a1', t), { ...s.deps, env: { ...s.deps.env, CAREERS_CV: undefined } })).status).toBe(503);
  });
});
