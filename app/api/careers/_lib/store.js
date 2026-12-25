/* The D1 store of applications (migrations/careers/0001_applications.sql). Bound values only. */
export function d1Store(db) {
  return {
    findReceived(sub, role) {
      return db
        .prepare("SELECT created_at FROM applications WHERE sub = ?1 AND role_slug = ?2 AND state = 'received'")
        .bind(sub, role)
        .first();
    },
    async insert(row) {
      await db
        .prepare(
          `INSERT INTO applications (id, sub, name, email, role_slug, phone, link, answer, cv_object, cv_size, state, created_at, delete_after)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 'received', ?11, ?12)`
        )
        .bind(row.id, row.sub, row.name, row.email, row.role_slug, row.phone, row.link, row.answer, row.cv_object, row.cv_size, row.created_at, row.delete_after)
        .run();
    },
    async recordUpload(cvObject, sub, createdAt) {
      await db.prepare('INSERT INTO uploads (cv_object, sub, created_at) VALUES (?1, ?2, ?3)').bind(cvObject, sub, createdAt).run();
    },
    async uploadsSince(sub, since) {
      const row = await db.prepare('SELECT count(*) AS n FROM uploads WHERE sub = ?1 AND created_at >= ?2').bind(sub, since).first();
      return Number(row?.n ?? 0);
    },
    /* True once, for the account that uploaded it. */
    async claimUpload(cvObject, sub) {
      const r = await db.prepare('UPDATE uploads SET claimed = 1 WHERE cv_object = ?1 AND sub = ?2 AND claimed = 0').bind(cvObject, sub).run();
      return r.meta.changes === 1;
    },
    async listFor(sub) {
      const { results } = await db
        .prepare('SELECT id, role_slug, state, created_at FROM applications WHERE sub = ?1 ORDER BY created_at DESC')
        .bind(sub)
        .all();
      return results;
    },
    /* The CV key of the application withdrawn, or null when this account has no received application by that id. */
    async withdraw(id, sub, deleteAfter) {
      const row = await db
        .prepare("UPDATE applications SET state = 'withdrawn', delete_after = ?3 WHERE id = ?1 AND sub = ?2 AND state = 'received' RETURNING cv_object")
        .bind(id, sub, deleteAfter)
        .first();
      return row?.cv_object ?? null;
    },
    async remove(id, sub) {
      const row = await db.prepare('DELETE FROM applications WHERE id = ?1 AND sub = ?2 RETURNING cv_object').bind(id, sub).first();
      return row?.cv_object ?? null;
    },
    async teamList() {
      const { results } = await db.prepare('SELECT id, role_slug, state, created_at FROM applications ORDER BY created_at DESC LIMIT 500').all();
      return results;
    },
    teamGet(id) {
      return db.prepare('SELECT * FROM applications WHERE id = ?1').bind(id).first();
    },
    async logAccess({ member, applicationId, action, at }) {
      await db.prepare('INSERT INTO careers_access (id, member, application_id, action, at) VALUES (?1, ?2, ?3, ?4, ?5)')
        .bind(crypto.randomUUID(), member, applicationId, action, at).run();
    },
    async expiredApplications(nowIso, limit) {
      const { results } = await db.prepare('SELECT id, cv_object, state FROM applications WHERE delete_after <= ?1 LIMIT ?2').bind(nowIso, limit).all();
      return results;
    },
    async deleteApplication(id) {
      await db.prepare('DELETE FROM applications WHERE id = ?1').bind(id).run();
    },
    async unclaimedBefore(iso, limit) {
      const { results } = await db.prepare('SELECT cv_object FROM uploads WHERE claimed = 0 AND created_at < ?1 LIMIT ?2').bind(iso, limit).all();
      return results.map((r) => r.cv_object);
    },
    async dropUpload(cvObject) {
      await db.prepare('DELETE FROM uploads WHERE cv_object = ?1').bind(cvObject).run();
    },
    /* Records the daily limit no longer needs, the access log after 6 months, handled events after 30 days. */
    async dropOld({ claimedBefore, accessBefore, eventsBefore }) {
      await db.batch([
        db.prepare('DELETE FROM uploads WHERE claimed = 1 AND created_at < ?1').bind(claimedBefore),
        db.prepare('DELETE FROM careers_access WHERE at < ?1').bind(accessBefore),
        db.prepare('DELETE FROM webhook_events WHERE received_at < ?1').bind(eventsBefore)
      ]);
    },
    async seenEvent(eventId) {
      return Boolean(await db.prepare('SELECT 1 AS x FROM webhook_events WHERE event_id = ?1').bind(eventId).first());
    },
    /* Every CV key of an account: its applications and its uploads. */
    async cvObjectsOf(sub) {
      const { results } = await db
        .prepare("SELECT cv_object FROM applications WHERE sub = ?1 AND state = 'received' UNION SELECT cv_object FROM uploads WHERE sub = ?1")
        .bind(sub)
        .all();
      return results.map((r) => r.cv_object);
    },
    /* Deletes the account's rows and records the event, in one transaction. */
    async eraseAccount(sub, eventId, at) {
      await db.batch([
        db.prepare('DELETE FROM applications WHERE sub = ?1').bind(sub),
        db.prepare('DELETE FROM uploads WHERE sub = ?1').bind(sub),
        db.prepare('INSERT INTO webhook_events (event_id, received_at) VALUES (?1, ?2)').bind(eventId, at)
      ]);
    }
  };
}
