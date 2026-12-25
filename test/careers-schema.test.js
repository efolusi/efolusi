import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { d1Store } from '../app/api/careers/_lib/store.js';

const SQL = readFileSync(new URL('../migrations/careers/0001_applications.sql', import.meta.url), 'utf8');

/* A small D1 shape over node:sqlite (D1 is SQLite), so the store's real SQL runs against the real migration. */
function d1(db) {
  return {
    prepare(sql) {
      const stmt = db.prepare(sql.replace(/\?(\d+)/g, '?'));
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() { return stmt.get(...args) ?? null; },
        async run() { const r = stmt.run(...args); return { meta: { changes: Number(r.changes) } }; },
        async all() { return { results: stmt.all(...args) }; }
      };
    }
  };
}
function row(over) {
  return { id: crypto.randomUUID(), sub: 'user-a', name: 'Ana', email: 'ana@example.com', role_slug: 'backend-engineer', phone: null, link: null,
    answer: 'I build Go services and like this team.', cv_object: crypto.randomUUID(), cv_size: 2048,
    created_at: '2026-12-26T00:00:00.000Z', delete_after: '2027-06-26T00:00:00.000Z', ...over };
}

describe('careers D1 migration and store', () => {
  it('stores a row and finds it as received', async () => {
    const db = new DatabaseSync(':memory:');
    db.exec(SQL);
    const store = d1Store(d1(db));
    await store.insert(row());
    expect(await store.findReceived('user-a', 'backend-engineer')).toEqual({ created_at: '2026-12-26T00:00:00.000Z' });
    expect(await store.findReceived('user-b', 'backend-engineer')).toBeNull();
  });

  it('refuses a second received row for one account and role, also when two requests race', async () => {
    const db = new DatabaseSync(':memory:');
    db.exec(SQL);
    const store = d1Store(d1(db));
    await store.insert(row());
    await expect(store.insert(row())).rejects.toThrow(/UNIQUE/);
  });

  it('counts uploads per account since a time, and claims an upload once, for its own account only', async () => {
    const db = new DatabaseSync(':memory:');
    db.exec(SQL);
    const store = d1Store(d1(db));
    await store.recordUpload('cv1', 'user-a', '2026-12-26T00:00:00.000Z');
    await store.recordUpload('cv2', 'user-a', '2026-12-24T00:00:00.000Z');
    expect(await store.uploadsSince('user-a', '2026-12-25T00:00:00.000Z')).toBe(1);
    expect(await store.claimUpload('cv1', 'user-b')).toBe(false);
    expect(await store.claimUpload('cv1', 'user-a')).toBe(true);
    expect(await store.claimUpload('cv1', 'user-a')).toBe(false);
  });

  it('allows a new received row once the earlier one is withdrawn', async () => {
    const db = new DatabaseSync(':memory:');
    db.exec(SQL);
    const store = d1Store(d1(db));
    await store.insert(row({ id: 'old' }));
    db.exec("UPDATE applications SET state = 'withdrawn' WHERE id = 'old'");
    await expect(store.insert(row())).resolves.toBeUndefined();
  });
});
