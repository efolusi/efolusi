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
    }
  };
}
