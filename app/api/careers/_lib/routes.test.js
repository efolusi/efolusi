import { describe, expect, it } from 'vitest';
import { handleCvUpload } from '../cv/route.js';
import { handleApply } from '../apply/route.js';

const ORIGIN = 'https://efolusi.com';
const SESSION = { sub: 'user-a', name: 'Ana', email: 'ana@example.com', emailVerified: true };

/* An in-memory R2 bucket and D1 database that record every call, so a test can assert that nothing was written. */
function fakeBucket() {
  const objects = new Map();
  const calls = [];
  return {
    objects, calls,
    async put(key, body, opts) {
      calls.push(['put', key]);
      const chunks = [];
      for await (const c of body) chunks.push(...c);
      objects.set(key, { size: chunks.length, customMetadata: opts?.customMetadata ?? {} });
      return { key };
    },
    async head(key) { calls.push(['head', key]); return objects.get(key) ?? null; },
    async delete(key) { calls.push(['delete', key]); objects.delete(key); }
  };
}
function fakeStore() {
  const rows = [];
  const calls = [];
  return {
    rows, calls,
    async findReceived(sub, role) { calls.push('findReceived'); return rows.find((r) => r.sub === sub && r.role_slug === role && r.state === 'received') ?? null; },
    async insert(row) { calls.push('insert'); rows.push({ ...row, state: 'received' }); }
  };
}
function deps(over = {}) {
  const env = { CAREERS_APPLY_ENABLED: 'true', CAREERS_CV: fakeBucket() };
  return {
    env,
    store: fakeStore(),
    getSession: async () => SESSION,
    rateLimit: async () => true,
    turnstile: async () => null,
    isOpenRole: (slug) => slug === 'backend-engineer',
    sendConfirmation: async () => {},
    fixedLength: (n) => new TransformStream(),
    now: () => new Date('2026-12-26T00:00:00Z'),
    ...over
  };
}
function pdfRequest(body, headers = {}) {
  const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body;
  return new Request(`${ORIGIN}/api/careers/cv`, {
    method: 'POST', body: bytes,
    headers: { 'content-type': 'application/pdf', 'content-length': String(bytes.length), origin: ORIGIN, ...headers }
  });
}
function applyRequest(fields, headers = {}) {
  return new Request(`${ORIGIN}/api/careers/apply`, {
    method: 'POST', body: JSON.stringify(fields),
    headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers }
  });
}
const FIELDS = { role: 'backend-engineer', answer: 'I build Go services and like this team.', phone: '', link: '' };

describe('switch off: nothing changes for visitors', () => {
  for (const value of [undefined, 'false', '']) {
    it(`CAREERS_APPLY_ENABLED=${value}: both routes answer 404 and touch no binding, session or mail`, async () => {
      const d = deps();
      d.env.CAREERS_APPLY_ENABLED = value;
      let touched = 0;
      d.getSession = async () => { touched += 1; return SESSION; };
      d.sendConfirmation = async () => { touched += 1; };
      const a = await handleCvUpload(pdfRequest('%PDF-1.7 x'), d);
      const b = await handleApply(applyRequest(FIELDS), d);
      expect([a.status, b.status]).toEqual([404, 404]);
      expect(touched).toBe(0);
      expect(d.env.CAREERS_CV.calls).toEqual([]);
      expect(d.store.calls).toEqual([]);
    });
  }
});

describe('POST /api/careers/cv', () => {
  it('stores a PDF under a random key tagged with the uploader and returns the key', async () => {
    const d = deps();
    const res = await handleCvUpload(pdfRequest('%PDF-1.7 hello'), d);
    expect(res.status).toBe(201);
    const { cv } = await res.json();
    expect(cv).toMatch(/^[0-9a-f-]{36}$/);
    expect(d.env.CAREERS_CV.objects.get(`cv/${cv}`)).toEqual({ size: 14, customMetadata: { sub: 'user-a' } });
  });
  it('refuses without a session, and writes nothing', async () => {
    const d = deps({ getSession: async () => null });
    expect((await handleCvUpload(pdfRequest('%PDF-1.7 x'), d)).status).toBe(401);
    expect(d.env.CAREERS_CV.calls).toEqual([]);
  });
  it('refuses an unverified email', async () => {
    const d = deps({ getSession: async () => ({ ...SESSION, emailVerified: false }) });
    const res = await handleCvUpload(pdfRequest('%PDF-1.7 x'), d);
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('email_unverified');
  });
  it('refuses a cross-origin post', async () => {
    const d = deps();
    expect((await handleCvUpload(pdfRequest('%PDF-1.7 x', { origin: 'https://evil.example' }), d)).status).toBe(403);
    expect(d.env.CAREERS_CV.calls).toEqual([]);
  });
  it('refuses a body that is not a PDF by its bytes, whatever the content type, and keeps nothing', async () => {
    const d = deps();
    const res = await handleCvUpload(pdfRequest('<html>not a pdf</html>'), d);
    expect(res.status).toBe(415);
    expect((await res.json()).error).toBe('wrong_type');
    expect(d.env.CAREERS_CV.objects.size).toBe(0);
  });
  it('refuses a declared length over 5 MB before reading the body', async () => {
    const d = deps();
    const res = await handleCvUpload(pdfRequest('%PDF-1.7 x', { 'content-length': String(5 * 1024 * 1024 + 1) }), d);
    expect(res.status).toBe(413);
    expect(d.env.CAREERS_CV.calls).toEqual([]);
  });
  it('refuses when the rate limit says no', async () => {
    const d = deps({ rateLimit: async () => false });
    expect((await handleCvUpload(pdfRequest('%PDF-1.7 x'), d)).status).toBe(429);
    expect(d.env.CAREERS_CV.calls).toEqual([]);
  });
});

describe('POST /api/careers/apply', () => {
  async function uploaded(d, sub = 'user-a') {
    d.env.CAREERS_CV.objects.set('cv/11111111-1111-4111-8111-111111111111', { size: 2048, customMetadata: { sub } });
    return '11111111-1111-4111-8111-111111111111';
  }
  it('stores the application with name and email from the session, and sends the confirmation', async () => {
    const d = deps();
    const mails = [];
    d.sendConfirmation = async (m) => { mails.push(m); };
    const cv = await uploaded(d);
    const res = await handleApply(applyRequest({ ...FIELDS, cv, name: 'Mallory', email: 'm@evil.example' }), d);
    expect(res.status).toBe(201);
    expect(d.store.rows).toHaveLength(1);
    expect(d.store.rows[0]).toMatchObject({
      sub: 'user-a', name: 'Ana', email: 'ana@example.com', role_slug: 'backend-engineer',
      cv_object: cv, cv_size: 2048, state: 'received',
      created_at: '2026-12-26T00:00:00.000Z', delete_after: '2027-06-26T00:00:00.000Z'
    });
    expect(mails).toEqual([{ to: 'ana@example.com', role: 'backend-engineer', date: '2026-12-26T00:00:00.000Z' }]);
  });
  it("refuses another account's CV and stores nothing", async () => {
    const d = deps();
    const cv = await uploaded(d, 'user-b');
    const res = await handleApply(applyRequest({ ...FIELDS, cv }), d);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('cv_missing');
    expect(d.store.rows).toEqual([]);
  });
  it('refuses a CV key that is not a UUID, without a bucket read', async () => {
    const d = deps();
    const res = await handleApply(applyRequest({ ...FIELDS, cv: '../other/key' }), d);
    expect(res.status).toBe(400);
    expect(d.env.CAREERS_CV.calls).toEqual([]);
  });
  it('refuses a closed role, and stores nothing', async () => {
    const d = deps();
    const cv = await uploaded(d);
    const res = await handleApply(applyRequest({ ...FIELDS, role: 'closed-role', cv }), d);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('role_closed');
    expect(d.store.rows).toEqual([]);
  });
  it('refuses a second application while the first is received', async () => {
    const d = deps();
    const cv = await uploaded(d);
    d.store.rows.push({ sub: 'user-a', role_slug: 'backend-engineer', state: 'received', created_at: '2026-12-20T00:00:00.000Z' });
    const res = await handleApply(applyRequest({ ...FIELDS, cv }), d);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ ok: false, error: 'already_applied', appliedAt: '2026-12-20T00:00:00.000Z' });
    expect(d.store.rows).toHaveLength(1);
  });
  it('allows a new application after the earlier one was withdrawn', async () => {
    const d = deps();
    const cv = await uploaded(d);
    d.store.rows.push({ sub: 'user-a', role_slug: 'backend-engineer', state: 'withdrawn', created_at: '2026-12-20T00:00:00.000Z' });
    expect((await handleApply(applyRequest({ ...FIELDS, cv }), d)).status).toBe(201);
  });
  it('refuses without a session, an unverified email, or a failed Turnstile check', async () => {
    expect((await handleApply(applyRequest(FIELDS), deps({ getSession: async () => null }))).status).toBe(401);
    expect((await handleApply(applyRequest(FIELDS), deps({ getSession: async () => ({ ...SESSION, emailVerified: false }) }))).status).toBe(403);
    const refused = new Response('{}', { status: 403 });
    const d = deps({ turnstile: async () => refused });
    expect(await handleApply(applyRequest(FIELDS), d)).toBe(refused);
    expect(d.store.calls).toEqual([]);
  });
  it('answers a generic error with a reference when the store fails, without the error text', async () => {
    const d = deps();
    const cv = await uploaded(d);
    d.store.insert = async () => { throw new Error('D1_ERROR: secret detail'); };
    const res = await handleApply(applyRequest({ ...FIELDS, cv }), d);
    expect(res.status).toBe(500);
    const body = await res.text();
    expect(body).not.toContain('secret detail');
    expect(JSON.parse(body)).toMatchObject({ ok: false, error: 'server_error', reference: expect.stringMatching(/^[0-9a-f-]{36}$/) });
  });
});
