import { gate, json, refuse, serverError } from '../_lib/respond.js';

const KEPT_AFTER_WITHDRAW_DAYS = 30;

/* POST /api/careers/applications {action, id}: the person's own application only (by session sub).
   withdraw: state withdrawn, the CV deleted at once, the row kept 30 days so the team sees it.
   delete: the row and the CV removed at once. */
export async function handleMine(req, deps) {
  const { response, session } = await gate(req, deps, { needVerified: false });
  if (response) return response;
  let body;
  try { body = await req.json(); } catch { return refuse('bad_request', 400); }
  const id = typeof body?.id === 'string' && body.id.length <= 64 ? body.id : null;
  if (!id || (body.action !== 'withdraw' && body.action !== 'delete')) return refuse('bad_request', 400);
  try {
    let cv;
    if (body.action === 'withdraw') {
      const until = new Date(deps.now().getTime() + KEPT_AFTER_WITHDRAW_DAYS * 24 * 60 * 60 * 1000).toISOString();
      cv = await deps.store.withdraw(id, session.sub, until);
    } else {
      cv = await deps.store.remove(id, session.sub);
    }
    if (!cv) return refuse('not_found', 404);
    await deps.env.CAREERS_CV.delete(`cv/${cv}`);
    return json({ ok: true }, 200);
  } catch (error) {
    return serverError('applications', error);
  }
}

export async function POST(req) {
  const { productionDeps } = await import('../_lib/deps.js');
  return handleMine(req, productionDeps());
}
