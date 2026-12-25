import { vi, describe, expect, it } from 'vitest';
import { handleCvUpload } from '../cv/route.js';
import { handleApply } from '../apply/route.js';

// These tests run the routes with the flow on, which needs the build flag on too (api/careers/_lib/switch.js).
vi.mock('../../../lib/careers.mjs', async (orig) => {
  const real = await orig();
  return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS };
});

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
    uploads: [],
    async recordUpload(cv, sub, at) { calls.push('recordUpload'); this.uploads.push({ cv, sub, at, claimed: false }); },
    async uploadsSince(sub, since) { calls.push('uploadsSince'); return this.uploads.filter((u) => u.sub === sub && u.at >= since).length; },
    /* The real one is one D1 batch (test/careers-schema.test.js); this keeps its three answers. */
    async applyWithClaim(row) {
      calls.push('applyWithClaim');
      const u = this.uploads.find((x) => x.cv === row.cv_object && x.sub === row.sub && !x.claimed);
      if (!u) return 'cv_missing';
      if (rows.some((r) => r.sub === row.sub && r.role_slug === row.role_slug && r.state === 'received')) return 'already_applied';
      u.claimed = true;
      rows.push({ ...row, state: 'received' });
      return 'ok';
    }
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
  it('checks Turnstile after the session and before the body, and writes nothing when it refuses', async () => {
    const order = [];
    const refused = new Response('{}', { status: 403 });
    const d = deps({ getSession: async () => { order.push('session'); return SESSION; }, turnstile: async () => { order.push('turnstile'); return refused; } });
    expect(await handleCvUpload(pdfRequest('%PDF-1.7 x'), d)).toBe(refused);
    expect(order).toEqual(['session', 'turnstile']);
    expect(d.env.CAREERS_CV.calls).toEqual([]);
    expect(d.store.calls).toEqual([]);
  });
  it('refuses the 11th upload of an account within 24 hours, before the body is read', async () => {
    const d = deps();
    for (let i = 0; i < 10; i += 1) d.store.uploads.push({ cv: `c${i}`, sub: 'user-a', at: '2026-12-25T12:00:00.000Z', claimed: false });
    d.store.uploads.push({ cv: 'old', sub: 'user-a', at: '2026-12-24T23:59:59.000Z', claimed: false });
    const res = await handleCvUpload(pdfRequest('%PDF-1.7 x'), d);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe('daily_limit');
    expect(d.env.CAREERS_CV.calls).toEqual([]);
  });
  it('records the upload for the account, so an unclaimed one can be deleted after an hour', async () => {
    const d = deps();
    const { cv } = await (await handleCvUpload(pdfRequest('%PDF-1.7 hello'), d)).json();
    expect(d.store.uploads).toEqual([{ cv, sub: 'user-a', at: '2026-12-26T00:00:00.000Z', claimed: false }]);
  });
});

describe('POST /api/careers/apply', () => {
  async function uploaded(d, sub = 'user-a') {
    const cv = '11111111-1111-4111-8111-111111111111';
    d.env.CAREERS_CV.objects.set(`cv/${cv}`, { size: 2048, customMetadata: { sub } });
    d.store.uploads.push({ cv, sub, at: '2026-12-26T00:00:00.000Z', claimed: false });
    return cv;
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
    expect(mails).toEqual([{ to: 'ana@example.com', role: 'backend-engineer', date: '2026-12-26T00:00:00.000Z', lang: 'en' }]);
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
  it('refuses without a session or with an unverified email', async () => {
    expect((await handleApply(applyRequest(FIELDS), deps({ getSession: async () => null }))).status).toBe(401);
    expect((await handleApply(applyRequest(FIELDS), deps({ getSession: async () => ({ ...SESSION, emailVerified: false }) }))).status).toBe(403);
  });
  it('a parallel apply that loses the race answers 409 already_applied, not 500', async () => {
    const d = deps();
    const cv = await uploaded(d);
    let first = true;
    const real = d.store.findReceived.bind(d.store);
    // Both requests pass the first check before either writes.
    d.store.findReceived = async (...a) => (first ? ((first = false), null) : real(...a));
    d.store.rows.push({ sub: 'user-a', role_slug: 'backend-engineer', state: 'received', created_at: '2026-12-25T00:00:00.000Z' });
    const res = await handleApply(applyRequest({ ...FIELDS, cv }), d);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ ok: false, error: 'already_applied', appliedAt: '2026-12-25T00:00:00.000Z' });
    expect(d.store.uploads[0].claimed).toBe(false);
  });
  it('checks the CV in R2 before anything is written or claimed', async () => {
    const d = deps();
    const cv = await uploaded(d);
    d.env.CAREERS_CV.objects.delete(`cv/${cv}`);
    expect((await handleApply(applyRequest({ ...FIELDS, cv }), d)).status).toBe(400);
    expect(d.store.calls).not.toContain('applyWithClaim');
    expect(d.store.uploads[0].claimed).toBe(false);
  });
  it('uses one upload for one application only', async () => {
    const d = deps();
    const cv = await uploaded(d);
    expect((await handleApply(applyRequest({ ...FIELDS, cv }), d)).status).toBe(201);
    d.store.rows[0].state = 'withdrawn';
    const again = await handleApply(applyRequest({ ...FIELDS, cv }), d);
    expect(again.status).toBe(400);
    expect((await again.json()).error).toBe('cv_missing');
  });
  it('answers a generic error with a reference when the store fails, without the error text', async () => {
    const d = deps();
    const cv = await uploaded(d);
    d.store.applyWithClaim = async () => { throw new Error('D1_ERROR: secret detail'); };
    const res = await handleApply(applyRequest({ ...FIELDS, cv }), d);
    expect(res.status).toBe(500);
    const body = await res.text();
    expect(body).not.toContain('secret detail');
    expect(JSON.parse(body)).toMatchObject({ ok: false, error: 'server_error', reference: expect.stringMatching(/^[0-9a-f-]{36}$/) });
  });
});
