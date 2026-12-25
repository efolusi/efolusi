import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { d1Store } from '../app/api/careers/_lib/store.js';
import { runRetention } from '../app/api/careers/_lib/retention.js';

const SQL = readFileSync(new URL('../migrations/careers/0001_applications.sql', import.meta.url), 'utf8');

/* A small D1 shape over node:sqlite (D1 is SQLite), so the store's real SQL runs against the real migration.
   batch() is one transaction, as in D1: a failing statement rolls the whole batch back. */
export function d1(db) {
  const prepare = (sql) => {
    // D1 numbers its parameters (?1, ?2); node:sqlite takes them in order, so the values are reordered to match.
    const order = [...sql.matchAll(/\?(\d+)/g)].map((m) => Number(m[1]) - 1);
    const stmt = db.prepare(sql.replace(/\?(\d+)/g, '?'));
    let args = [];
    return {
      bind(...values) { args = order.map((i) => values[i]); return this; },
      async first() { return stmt.get(...args) ?? null; },
      async run() { const r = stmt.run(...args); return { meta: { changes: Number(r.changes) } }; },
      async all() { return { results: stmt.all(...args) }; },
      exec() { const r = stmt.run(...args); return { meta: { changes: Number(r.changes) } }; }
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
function fresh() {
  const db = new DatabaseSync(':memory:');
  db.exec(SQL);
  return { db, store: d1Store(d1(db)) };
}
function row(over) {
  return { id: crypto.randomUUID(), sub: 'user-a', name: 'Ana', email: 'ana@example.com', role_slug: 'backend-engineer', phone: null, link: null,
    answer: 'I build Go services and like this team.', cv_object: crypto.randomUUID(), cv_size: 2048,
    created_at: '2026-12-26T00:00:00.000Z', delete_after: '2027-06-26T00:00:00.000Z', ...over };
}
/* An uploaded CV of `sub`, then an application for it. */
async function apply(store, over = {}) {
  const r = row(over);
  await store.recordUpload(r.cv_object, r.sub, '2026-12-26T00:00:00.000Z');
  return { r, result: await store.applyWithClaim(r) };
}
const claimed = (db, cv) => db.prepare('SELECT claimed FROM uploads WHERE cv_object = ?').get(cv)?.claimed;
const count = (db, table) => Number(db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n);

describe('careers D1 migration and store', () => {
  it('writes the application and claims its upload together, and finds it as received', async () => {
    const { db, store } = fresh();
    const { r, result } = await apply(store);
    expect(result).toBe('ok');
    expect(claimed(db, r.cv_object)).toBe(1);
    expect(await store.findReceived('user-a', 'backend-engineer')).toEqual({ created_at: '2026-12-26T00:00:00.000Z' });
    expect(await store.findReceived('user-b', 'backend-engineer')).toBeNull();
  });

  it("refuses another account's upload: no row, the upload stays unclaimed", async () => {
    const { db, store } = fresh();
    await store.recordUpload('cv-b', 'user-b', '2026-12-26T00:00:00.000Z');
    expect(await store.applyWithClaim(row({ cv_object: 'cv-b' }))).toBe('cv_missing');
    expect(count(db, 'applications')).toBe(0);
    expect(claimed(db, 'cv-b')).toBe(0);
  });

  it('uses one upload for one application only', async () => {
    const { store } = fresh();
    const { r } = await apply(store);
    await store.withdraw(r.id, 'user-a', '2027-01-25T00:00:00.000Z');
    expect(await store.applyWithClaim(row({ cv_object: r.cv_object }))).toBe('cv_missing');
  });

  it('two applies for one role (a race): the second is already_applied, and its upload stays unclaimed for the sweep', async () => {
    const { db, store } = fresh();
    await apply(store);
    const { r, result } = await apply(store);
    expect(result).toBe('already_applied');
    expect(count(db, 'applications')).toBe(1);
    expect(claimed(db, r.cv_object)).toBe(0);
  });

  it('a write that fails after the claim rolls the claim back', async () => {
    const { db, store } = fresh();
    const r = row({ name: null });
    await store.recordUpload(r.cv_object, r.sub, '2026-12-26T00:00:00.000Z');
    await expect(store.applyWithClaim(r)).rejects.toThrow(/NOT NULL/);
    expect(count(db, 'applications')).toBe(0);
    expect(claimed(db, r.cv_object)).toBe(0);
  });

  it('counts uploads per account since a time', async () => {
    const { store } = fresh();
    await store.recordUpload('cv1', 'user-a', '2026-12-26T00:00:00.000Z');
    await store.recordUpload('cv2', 'user-a', '2026-12-24T00:00:00.000Z');
    expect(await store.uploadsSince('user-a', '2026-12-25T00:00:00.000Z')).toBe(1);
  });

  it('allows a new received row once the earlier one is withdrawn', async () => {
    const { store } = fresh();
    const { r } = await apply(store);
    await store.withdraw(r.id, 'user-a', '2027-01-25T00:00:00.000Z');
    expect((await apply(store)).result).toBe('ok');
  });
});

describe('careers store: My applications', () => {
  it('lists, withdraws and removes only the rows of the given account', async () => {
    const { store } = fresh();
    await apply(store, { id: 'a1', cv_object: 'cv-a1' });
    await apply(store, { id: 'b1', sub: 'user-b', cv_object: 'cv-b1' });
    expect((await store.listFor('user-a')).map((r) => r.id)).toEqual(['a1']);
    expect(await store.withdraw('b1', 'user-a', '2027-01-25T00:00:00.000Z')).toBeNull();
    expect(await store.withdraw('a1', 'user-a', '2027-01-25T00:00:00.000Z')).toBe('cv-a1');
    expect(await store.withdraw('a1', 'user-a', '2027-01-25T00:00:00.000Z')).toBeNull();
    expect(await store.listFor('user-a')).toEqual([{ id: 'a1', role_slug: 'backend-engineer', state: 'withdrawn', created_at: '2026-12-26T00:00:00.000Z' }]);
    expect(await store.remove('b1', 'user-a')).toBeNull();
    expect(await store.remove('a1', 'user-a')).toBe('cv-a1');
    expect(await store.listFor('user-a')).toEqual([]);
  });
});

describe('the sweep never drops an upload record while its CV may still be in R2', () => {
  const bucket = () => ({ deleted: [], async delete(k) { this.deleted.push(k); } });

  it('a claimed upload with no application (claimed by an older build, or left by a crash) has its CV deleted first', async () => {
    const { db, store } = fresh();
    await store.recordUpload('lost', 'user-a', '2026-12-24T00:00:00.000Z');
    db.exec("UPDATE uploads SET claimed = 1 WHERE cv_object = 'lost'");
    const b = bucket();
    await runRetention({ store, bucket: b, now: new Date('2026-12-26T12:00:00Z') });
    expect(b.deleted).toEqual(['cv/lost']);
    expect(count(db, 'uploads')).toBe(0);
  });

  it('a claimed upload whose application exists: the record goes, the CV stays with the application', async () => {
    const { db, store } = fresh();
    const { r } = await apply(store, { created_at: '2026-12-24T00:00:00.000Z' });
    db.exec("UPDATE uploads SET created_at = '2026-12-24T00:00:00.000Z'");
    const b = bucket();
    await runRetention({ store, bucket: b, now: new Date('2026-12-26T12:00:00Z') });
    expect(b.deleted).toEqual([]);
    expect(count(db, 'uploads')).toBe(0);
    expect(count(db, 'applications')).toBe(1);
    expect(r.cv_object).toBeTruthy();
  });

  it('the upload left by a lost race is deleted from R2 by the sweep after an hour', async () => {
    const { db, store } = fresh();
    await apply(store);
    const { r } = await apply(store);
    db.exec(`UPDATE uploads SET created_at = '2026-12-26T10:00:00.000Z' WHERE cv_object = '${r.cv_object}'`);
    const b = bucket();
    await runRetention({ store, bucket: b, now: new Date('2026-12-26T12:00:00Z') });
    expect(b.deleted).toEqual([`cv/${r.cv_object}`]);
  });
});
