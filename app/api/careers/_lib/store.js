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
    }
  };
}
