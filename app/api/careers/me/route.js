import { careersApplyEnabled } from '../_lib/switch.js';
import { json, notFound, serverError } from '../_lib/respond.js';

/* GET /api/careers/me: who is signed in and their own applications, for the apply page and My applications. */
export async function handleMe(req, deps) {
  if (!careersApplyEnabled(deps.env)) return notFound();
  const session = await deps.getSession(req);
  if (!session?.sub) return json({ ok: true, signedIn: false }, 200);
  try {
    const rows = await deps.store.listFor(session.sub);
    return json({
      ok: true, signedIn: true, name: session.name, email: session.email, emailVerified: session.emailVerified,
      applications: rows.map((r) => ({ id: r.id, role: r.role_slug, state: r.state, createdAt: r.created_at }))
    }, 200);
  } catch (error) {
    return serverError('me', error);
  }
}

export async function GET(req) {
  const { productionDeps } = await import('../_lib/deps.js');
  return handleMe(req, productionDeps());
}
