import { vi, describe, expect, it } from 'vitest';
import { handleMe } from '../me/route.js';
import { handleMine } from '../applications/route.js';

// These tests run the routes with the flow on, which needs the build flag on too (api/careers/_lib/switch.js).
vi.mock('../../../lib/careers.mjs', async (orig) => {
  const real = await orig();
  return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS };
});

const ORIGIN = 'https://efolusi.com';
const SESSION = { sub: 'user-a', name: 'Ana', email: 'ana@example.com', emailVerified: true };
const NOW = new Date('2026-12-26T00:00:00Z');

function setup(over = {}) {
  const rows = [
    { id: 'a1', sub: 'user-a', role_slug: 'go-engineer', state: 'received', created_at: '2026-12-20T00:00:00.000Z', cv_object: 'cv-a1', delete_after: '2027-06-20T00:00:00.000Z' },
    { id: 'b1', sub: 'user-b', role_slug: 'go-engineer', state: 'received', created_at: '2026-12-21T00:00:00.000Z', cv_object: 'cv-b1', delete_after: '2027-06-21T00:00:00.000Z' }
  ];
  const deleted = [];
  const store = {
    async listFor(sub) { return rows.filter((r) => r.sub === sub).map(({ id, role_slug, state, created_at }) => ({ id, role_slug, state, created_at })); },
    async withdraw(id, sub, deleteAfter) {
      const r = rows.find((x) => x.id === id && x.sub === sub && x.state === 'received');
      if (!r) return null;
      r.state = 'withdrawn';
      r.delete_after = deleteAfter;
      return r.cv_object;
    },
    async remove(id, sub) {
      const i = rows.findIndex((x) => x.id === id && x.sub === sub);
      if (i < 0) return null;
      return rows.splice(i, 1)[0].cv_object;
    }
  };
  const env = { CAREERS_APPLY_ENABLED: 'true', CAREERS_CV: { async delete(key) { deleted.push(key); } } };
  return { rows, deleted, deps: { env, store, getSession: async () => SESSION, rateLimit: async () => true, readLimit: async () => true, now: () => NOW, ...over } };
}
const post = (body, origin = ORIGIN) => new Request(`${ORIGIN}/api/careers/applications`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', origin } });

describe('GET /api/careers/me', () => {
  it('says signed out without a session', async () => {
    const s = setup({ getSession: async () => null });
    const res = await handleMe(new Request(`${ORIGIN}/api/careers/me`), s.deps);
    expect(await res.json()).toEqual({ ok: true, signedIn: false });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
  it("returns the person and only their own applications", async () => {
    const s = setup();
    const body = await (await handleMe(new Request(`${ORIGIN}/api/careers/me`), s.deps)).json();
    expect(body).toEqual({ ok: true, signedIn: true, name: 'Ana', email: 'ana@example.com', emailVerified: true,
      applications: [{ id: 'a1', role: 'go-engineer', state: 'received', createdAt: '2026-12-20T00:00:00.000Z' }] });
  });
  it('answers 404 with the switch off', async () => {
    const s = setup();
    s.deps.env.CAREERS_APPLY_ENABLED = 'false';
    expect((await handleMe(new Request(`${ORIGIN}/api/careers/me`), s.deps)).status).toBe(404);
  });
});

describe('POST /api/careers/applications', () => {
  it('withdraws: state withdrawn, CV deleted at once, row kept 30 days', async () => {
    const s = setup();
    expect((await handleMine(post({ action: 'withdraw', id: 'a1' }), s.deps)).status).toBe(200);
    expect(s.rows[0]).toMatchObject({ state: 'withdrawn', delete_after: '2027-01-25T00:00:00.000Z' });
    expect(s.deleted).toEqual(['cv/cv-a1']);
  });
  it('deletes: row and CV removed at once', async () => {
    const s = setup();
    expect((await handleMine(post({ action: 'delete', id: 'a1' }), s.deps)).status).toBe(200);
    expect(s.rows.map((r) => r.id)).toEqual(['b1']);
    expect(s.deleted).toEqual(['cv/cv-a1']);
  });
  it("answers 404 for another account's application, and changes nothing", async () => {
    const s = setup();
    for (const action of ['withdraw', 'delete']) {
      expect((await handleMine(post({ action, id: 'b1' }), s.deps)).status).toBe(404);
    }
    expect(s.rows[1].state).toBe('received');
    expect(s.deleted).toEqual([]);
  });
  it('refuses an unknown action, no session, and a cross-origin post', async () => {
    const s = setup();
    expect((await handleMine(post({ action: 'approve', id: 'a1' }), s.deps)).status).toBe(400);
    expect((await handleMine(post({ action: 'delete', id: 'a1' }), setup({ getSession: async () => null }).deps)).status).toBe(401);
    expect((await handleMine(post({ action: 'delete', id: 'a1' }, 'https://evil.example'), s.deps)).status).toBe(403);
    expect(s.rows).toHaveLength(2);
  });
  it('lets a person with an unverified email still withdraw or delete their data', async () => {
    const s = setup({ getSession: async () => ({ ...SESSION, emailVerified: false }) });
    expect((await handleMine(post({ action: 'delete', id: 'a1' }), s.deps)).status).toBe(200);
  });
});
