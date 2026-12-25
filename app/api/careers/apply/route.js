import { applyDecision, parseApplication } from '../_lib/application.js';
import { gate, json, refuse, serverError } from '../_lib/respond.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const RETENTION_MONTHS = 6;

function deleteAfter(created) {
  const d = new Date(created);
  d.setUTCMonth(d.getUTCMonth() + RETENTION_MONTHS);
  return d.toISOString();
}

/* POST /api/careers/apply: the form fields and the key of a CV this account uploaded. Turnstile was checked on
   the upload, which the application must claim, so it is not asked twice. */
export async function handleApply(req, deps) {
  const { response, session } = await gate(req, deps);
  if (response) return response;

  let body;
  try {
    body = await req.json();
  } catch {
    return refuse('bad_request', 400);
  }
  const parsed = parseApplication(body);
  if (!parsed.ok) return refuse(parsed.code, 400);
  const fields = parsed.value;
  if (typeof body.cv !== 'string' || !UUID.test(body.cv)) return refuse('cv_missing', 400);

  try {
    const received = deps.isOpenRole(fields.role) ? await deps.store.findReceived(session.sub, fields.role) : null;
    const decision = applyDecision({ roleOpen: deps.isOpenRole(fields.role), received });
    if (!decision.ok) return refuse(decision.code, 409, decision.appliedAt ? { appliedAt: decision.appliedAt } : {});

    // The CV is checked before anything is written; the claim and the row are then one transaction.
    const cv = await deps.env.CAREERS_CV.head(`cv/${body.cv}`);
    if (!cv || cv.customMetadata?.sub !== session.sub) return refuse('cv_missing', 400);

    const created = deps.now().toISOString();
    const result = await deps.store.applyWithClaim({
      id: crypto.randomUUID(),
      sub: session.sub,
      name: session.name,
      email: session.email,
      role_slug: fields.role,
      phone: fields.phone,
      link: fields.link,
      answer: fields.answer,
      cv_object: body.cv,
      cv_size: cv.size,
      created_at: created,
      delete_after: deleteAfter(created)
    });
    if (result === 'cv_missing') return refuse('cv_missing', 400);
    if (result === 'already_applied') {
      const first = await deps.store.findReceived(session.sub, fields.role);
      return refuse('already_applied', 409, first?.created_at ? { appliedAt: first.created_at } : {});
    }
    try {
      await deps.sendConfirmation({ to: session.email, role: fields.role, date: created, lang: fields.lang });
    } catch (error) {
      console.error(JSON.stringify({ event: 'careers_mail_failed', name: error instanceof Error ? error.name : 'error' }));
    }
    return json({ ok: true }, 201);
  } catch (error) {
    return serverError('apply', error);
  }
}

export async function POST(req) {
  const { productionDeps } = await import('../_lib/deps.js');
  return handleApply(req, productionDeps());
}
