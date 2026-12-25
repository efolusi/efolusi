import { CV_MAX_BYTES, checkedPdfStream, parseCvLength } from '../_lib/cv-upload.js';
import { gate, json, refuse, serverError } from '../_lib/respond.js';

const STATUS = { length_required: 411, wrong_type: 415, too_large: 413, length_mismatch: 400 };

export const DAILY_UPLOADS = 10;

/* POST /api/careers/cv: the CV alone, as the raw body. Accepted only after the session, the verified email, the
   rate limit and Turnstile, and while the account has made fewer than 10 uploads in 24 hours (so one account cannot
   fill the bucket). Stored under a random key and recorded for the account; /api/careers/apply claims it once. */
export async function handleCvUpload(req, deps) {
  const { response, session } = await gate(req, deps);
  if (response) return response;
  const refused = await deps.turnstile(req);
  if (refused) return refused;

  const now = deps.now();
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  if ((await deps.store.uploadsSince(session.sub, since)) >= DAILY_UPLOADS) return refuse('daily_limit', 429);

  const length = parseCvLength(req.headers.get('content-length'), CV_MAX_BYTES);
  if (!length.ok) return refuse(length.code, STATUS[length.code]);
  if (!req.body) return refuse('wrong_type', 415);

  const id = crypto.randomUUID();
  const key = `cv/${id}`;
  await deps.store.recordUpload(id, session.sub, now.toISOString());
  const sized = deps.fixedLength(length.length);
  const piped = checkedPdfStream(req.body, length.length).pipeTo(sized.writable).catch((error) => error);
  try {
    await deps.env.CAREERS_CV.put(key, sized.readable, {
      httpMetadata: { contentType: 'application/pdf' },
      customMetadata: { sub: session.sub }
    });
  } catch (error) {
    const cause = await piped;
    await deps.env.CAREERS_CV.delete(key).catch(() => {});
    if (cause instanceof Error && STATUS[cause.message]) return refuse(cause.message, STATUS[cause.message]);
    return serverError('cv_upload', error);
  }
  const cause = await piped;
  if (cause instanceof Error) {
    await deps.env.CAREERS_CV.delete(key).catch(() => {});
    return STATUS[cause.message] ? refuse(cause.message, STATUS[cause.message]) : serverError('cv_upload', cause);
  }
  return json({ ok: true, cv: id }, 201);
}

export async function POST(req) {
  const { productionDeps } = await import('../_lib/deps.js');
  return handleCvUpload(req, productionDeps());
}
