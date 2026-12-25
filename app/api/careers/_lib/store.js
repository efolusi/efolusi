/* The D1 store of applications (migrations/careers/0001_applications.sql). Bound values only. */
export function d1Store(db) {
  return {
    findReceived(sub, role) {
      return db
        .prepare("SELECT created_at FROM applications WHERE sub = ?1 AND role_slug = ?2 AND state = 'received'")
        .bind(sub, role)
        .first();
    },
    /* Writes the application and claims its upload in one D1 batch (one transaction): the row is written only
       while this account's upload is unclaimed, and the claim only once the row exists. A failure anywhere rolls
       both back, so the upload stays unclaimed and the 1-hour sweep deletes its CV. Answers 'ok', 'cv_missing'
       (no unclaimed upload of this account) or 'already_applied' (the one-received-per-role index refused it,
       as when two applies race). */
    async applyWithClaim(row) {
      let results;
      try {
        results = await db.batch([
          db.prepare(
            `INSERT INTO applications (id, sub, name, email, role_slug, phone, link, answer, cv_object, cv_size, state, created_at, delete_after)
             SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 'received', ?11, ?12
             WHERE EXISTS (SELECT 1 FROM uploads WHERE cv_object = ?9 AND sub = ?2 AND claimed = 0)`
          ).bind(row.id, row.sub, row.name, row.email, row.role_slug, row.phone, row.link, row.answer, row.cv_object, row.cv_size, row.created_at, row.delete_after),
          db.prepare('UPDATE uploads SET claimed = 1 WHERE cv_object = ?1 AND sub = ?2 AND claimed = 0 AND EXISTS (SELECT 1 FROM applications WHERE id = ?3)')
            .bind(row.cv_object, row.sub, row.id)
        ]);
      } catch (error) {
        const text = String(error?.message ?? '');
        if (/UNIQUE/.test(text) && /role_slug|applications_one_received/.test(text)) return 'already_applied';
        if (/UNIQUE/.test(text) && /cv_object/.test(text)) return 'cv_missing';
        throw error;
      }
      return results[0].meta.changes === 1 ? 'ok' : 'cv_missing';
    },
    async recordUpload(cvObject, sub, createdAt) {
      await db.prepare('INSERT INTO uploads (cv_object, sub, created_at) VALUES (?1, ?2, ?3)').bind(cvObject, sub, createdAt).run();
    },
    async uploadsSince(sub, since) {
      const row = await db.prepare('SELECT count(*) AS n FROM uploads WHERE sub = ?1 AND created_at >= ?2').bind(sub, since).first();
      return Number(row?.n ?? 0);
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
    /* Claimed uploads older than `before` that no application holds: their CV must leave R2 before the record goes. */
    async claimedWithoutApplication(before, limit) {
      const { results } = await db
        .prepare('SELECT cv_object FROM uploads u WHERE claimed = 1 AND created_at < ?1 AND NOT EXISTS (SELECT 1 FROM applications a WHERE a.cv_object = u.cv_object) LIMIT ?2')
        .bind(before, limit)
        .all();
      return results.map((r) => r.cv_object);
    },
    /* Records the daily limit no longer needs (only those an application holds), the access log after 6 months,
       handled events after 30 days. */
    async dropOld({ claimedBefore, accessBefore, eventsBefore }) {
      await db.batch([
        db.prepare('DELETE FROM uploads WHERE claimed = 1 AND created_at < ?1 AND EXISTS (SELECT 1 FROM applications a WHERE a.cv_object = uploads.cv_object)').bind(claimedBefore),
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
