import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { d1Store } from './store.js';
import { runRetention } from './retention.js';
import { careersScheduled } from './scheduled.js';
import { handleWebhook } from '../webhook/route.js';

const SQL = readFileSync(new URL('../../../../migrations/careers/0001_applications.sql', import.meta.url), 'utf8');
const NOW = new Date('2026-12-26T12:00:00Z');

function d1(db) {
  const prepare = (sql) => {
    const order = [...sql.matchAll(/\?(\d+)/g)].map((m) => Number(m[1]) - 1);
    const stmt = db.prepare(sql.replace(/\?(\d+)/g, '?'));
    let args = [];
    return {
      bind(...v) { args = order.map((i) => v[i]); return this; },
      async first() { return stmt.get(...args) ?? null; },
      async run() { const r = stmt.run(...args); return { meta: { changes: Number(r.changes) } }; },
      async all() { return { results: stmt.all(...args) }; },
      exec() { return stmt.run(...args); }
    };
  };
  return {
    prepare,
    async batch(statements) {
      db.exec('BEGIN');
      try { const out = statements.map((s) => s.exec()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
    }
  };
}
function bucket() {
  const keys = new Set();
  return { keys, deleted: [], async delete(k) { this.deleted.push(k); keys.delete(k); } };
}
function fresh() {
  const db = new DatabaseSync(':memory:');
  db.exec(SQL);
  return { db, store: d1Store(d1(db)), CAREERS_DB: d1(db) };
}
function app(db, over) {
  const r = { id: crypto.randomUUID(), sub: 'user-a', name: 'Ana', email: 'a@x.com', role_slug: `role-${crypto.randomUUID().slice(0, 8)}`, phone: null, link: null, answer: 'x'.repeat(20),
    cv_object: crypto.randomUUID(), cv_size: 1, state: 'received', created_at: '2026-12-01T00:00:00.000Z', delete_after: '2027-06-01T00:00:00.000Z', ...over };
  db.prepare('INSERT INTO applications VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(r.id, r.sub, r.name, r.email, r.role_slug, r.phone, r.link, r.answer, r.cv_object, r.cv_size, r.state, r.created_at, r.delete_after);
  return r;
}
const count = (db, table) => db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;

describe('runRetention', () => {
  it('deletes applications past delete_after with their CV, and keeps the rest', async () => {
    const { db, store } = fresh();
    const old = app(db, { delete_after: '2026-12-26T11:59:59.000Z' });
    const keep = app(db, {});
    const b = bucket();
    const done = await runRetention({ store, bucket: b, now: NOW });
    expect(done.expired).toBe(1);
    expect(b.deleted).toEqual([`cv/${old.cv_object}`]);
    expect(db.prepare('SELECT id FROM applications').all().map((r) => r.id)).toEqual([keep.id]);
  });
  it('deletes an upload no application claimed after one hour, not before', async () => {
    const { db, store } = fresh();
    await store.recordUpload('orphan', 'user-a', '2026-12-26T10:59:00.000Z');
    await store.recordUpload('young', 'user-a', '2026-12-26T11:30:00.000Z');
    await store.recordUpload('claimed', 'user-a', '2026-12-26T10:00:00.000Z');
    db.exec("UPDATE uploads SET claimed = 1 WHERE cv_object = 'claimed'");
    const b = bucket();
    const done = await runRetention({ store, bucket: b, now: NOW });
    expect(done.orphans).toBe(1);
    expect(b.deleted).toEqual(['cv/orphan']);
    expect(db.prepare('SELECT cv_object FROM uploads ORDER BY cv_object').all().map((r) => r.cv_object)).toEqual(['claimed', 'young']);
  });
  it('drops upload records and access log entries once they are no longer needed', async () => {
    const { db, store } = fresh();
    await store.recordUpload('c-old', 'user-a', '2026-12-25T11:00:00.000Z');
    db.exec("UPDATE uploads SET claimed = 1 WHERE cv_object = 'c-old'");
    db.prepare("INSERT INTO careers_access VALUES ('l1','m','a','view','2026-06-25T00:00:00.000Z')").run();
    db.prepare("INSERT INTO careers_access VALUES ('l2','m','a','view','2026-12-01T00:00:00.000Z')").run();
    await runRetention({ store, bucket: bucket(), now: NOW });
    expect(count(db, 'uploads')).toBe(0);
    expect(db.prepare('SELECT id FROM careers_access').all().map((r) => r.id)).toEqual(['l2']);
  });
  it('works in batches: one run deletes at most the batch size', async () => {
    const { db, store } = fresh();
    for (let i = 0; i < 5; i += 1) app(db, { delete_after: '2026-01-01T00:00:00.000Z' });
    expect((await runRetention({ store, bucket: bucket(), now: NOW, batch: 2 })).expired).toBe(2);
    expect(count(db, 'applications')).toBe(3);
  });
});

describe('careersScheduled', () => {
  it('does nothing while R2 or D1 is not bound', async () => {
    expect(await careersScheduled({}, NOW)).toBeNull();
    expect(await careersScheduled({ CAREERS_DB: {} }, NOW)).toBeNull();
  });
});

const SECRET = 'webhook-secret-0123456789abcdef0123456789';
function hook(body, { secret = SECRET, sig } = {}) {
  const raw = JSON.stringify(body);
  const header = sig ?? `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;
  return new Request('https://efolusi.com/api/careers/webhook', { method: 'POST', body: raw, headers: { 'content-type': 'application/json', 'x-efolusi-signature': header } });
}
const event = (over = {}) => ({ type: 'user.deleted', eventId: '22222222-2222-4222-8222-222222222222', userId: 'user-a', email: 'a@x.com', timestamp: Math.floor(NOW / 1000), ...over });

describe('POST /api/careers/webhook (user.deleted)', () => {
  function setup() {
    const f = fresh();
    const b = bucket();
    const a = app(f.db, {});
    const w = app(f.db, { state: 'withdrawn' });
    const other = app(f.db, { sub: 'user-b' });
    const deps = { env: { CAREERS_WEBHOOK_SECRET: SECRET, CAREERS_DB: f.CAREERS_DB, CAREERS_CV: b }, store: f.store, now: () => NOW };
    return { ...f, b, a, w, other, deps };
  }
  it('deletes every application, CV and upload of that account, and answers 200 (a withdrawn CV is already gone)', async () => {
    const s = setup();
    await s.store.recordUpload('pending', 'user-a', '2026-12-26T11:50:00.000Z');
    const res = await handleWebhook(hook(event()), s.deps);
    expect(res.status).toBe(200);
    expect(s.db.prepare('SELECT sub FROM applications').all()).toEqual([{ sub: 'user-b' }]);
    expect(s.b.deleted.sort()).toEqual([`cv/${s.a.cv_object}`, 'cv/pending'].sort());
    expect(count(s.db, 'uploads')).toBe(0);
  });
  it('is idempotent on eventId: a retry answers 200 and does nothing more', async () => {
    const s = setup();
    await handleWebhook(hook(event()), s.deps);
    const before = s.b.deleted.length;
    expect((await handleWebhook(hook(event()), s.deps)).status).toBe(200);
    expect(s.b.deleted.length).toBe(before);
  });
  for (const [name, req] of [
    ['a missing signature', () => hook(event(), { sig: '' })],
    ['a wrong signature', () => hook(event(), { secret: 'another-secret-0123456789abcdef0123456' })],
    ['a signature over another body', () => { const r = hook(event()); return new Request(r.url, { method: 'POST', body: JSON.stringify(event({ userId: 'user-b' })), headers: r.headers }); }],
    ['an old timestamp', () => hook(event({ timestamp: Math.floor(NOW / 1000) - 301 }))],
    ['another event type', () => hook(event({ type: 'user.updated' }))]
  ]) {
    it(`refuses ${name}, and deletes nothing`, async () => {
      const s = setup();
      const res = await handleWebhook(req(), s.deps);
      expect([400, 401]).toContain(res.status);
      expect(count(s.db, 'applications')).toBe(3);
      expect(s.b.deleted).toEqual([]);
    });
  }
  it('answers 503 without its secret or bindings, so sso retries later', async () => {
    const s = setup();
    expect((await handleWebhook(hook(event()), { ...s.deps, env: { ...s.deps.env, CAREERS_WEBHOOK_SECRET: '' } })).status).toBe(503);
    expect((await handleWebhook(hook(event()), { ...s.deps, env: { CAREERS_WEBHOOK_SECRET: SECRET } })).status).toBe(503);
  });
  it('refuses a body over 4 KB without a Content-Length, reading no more than the cap', async () => {
    const s = setup();
    let pulled = 0;
    const body = new ReadableStream({
      pull(c) { pulled += 1024; if (pulled > 64 * 1024) c.close(); else c.enqueue(new Uint8Array(1024)); }
    });
    const req = new Request('https://efolusi.com/api/careers/webhook', { method: 'POST', body, duplex: 'half', headers: { 'x-efolusi-signature': 'sha256=00' } });
    expect(req.headers.get('content-length')).toBeNull();
    expect((await handleWebhook(req, s.deps)).status).toBe(413);
    expect(pulled).toBeLessThanOrEqual(8 * 1024);
  });
  it('refuses a body over 4 KB before checking anything', async () => {
    const s = setup();
    expect((await handleWebhook(hook(event({ email: 'x'.repeat(5000) })), s.deps)).status).toBe(413);
  });
});
