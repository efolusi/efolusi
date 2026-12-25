import { careersApplyEnabled } from './switch.js';

export function json(body, status) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export function refuse(error, status, extra = {}) {
  return json({ ok: false, error, ...extra }, status);
}

/* The client gets a reference only; the log gets the reference and the error name, never its message. */
export function serverError(where, error) {
  const reference = crypto.randomUUID();
  console.error(JSON.stringify({ event: 'careers_error', where, reference, name: error instanceof Error ? error.name : 'error' }));
  return refuse('server_error', 500, { reference });
}

/* The R2 bucket and the D1 database are bound. Without them a route refuses with 503 instead of failing later. */
export function configured(deps) {
  return Boolean(deps.store && deps.env?.CAREERS_CV);
}

export function notFound() {
  return new Response('Not Found', { status: 404 });
}

/* Checks shared by the careers routes, in order: switch, origin, session, verified email (not needed to withdraw
   or delete), rate limit. */
export async function gate(req, deps, { needVerified = true } = {}) {
  if (!careersApplyEnabled(deps.env)) return { response: notFound() };
  if (!configured(deps)) return { response: refuse('not_configured', 503) };
  const origin = req.headers.get('origin');
  if (origin) {
    let same = false;
    try { same = new URL(origin).host === new URL(req.url).host; } catch { same = false; }
    if (!same) return { response: refuse('forbidden', 403) };
  }
  const session = await deps.getSession(req);
  if (!session?.sub) return { response: refuse('sign_in_required', 401) };
  if (needVerified && session.emailVerified !== true) return { response: refuse('email_unverified', 403) };
  if (!(await deps.rateLimit(req, session.sub))) return { response: refuse('too_many_requests', 429) };
  return { session };
}
