import { CV_MAX_BYTES, checkedPdfStream, parseCvLength } from '../_lib/cv-upload.js';
import { gate, json, refuse, serverError } from '../_lib/respond.js';

const STATUS = { length_required: 411, wrong_type: 415, too_large: 413, length_mismatch: 400 };

/* POST /api/careers/cv: the CV alone, as the raw body. Stored under a random key, tagged with the uploader's
   subject; /api/careers/apply accepts the key only from that subject. */
export async function handleCvUpload(req, deps) {
  const { response, session } = await gate(req, deps);
  if (response) return response;

  const length = parseCvLength(req.headers.get('content-length'), CV_MAX_BYTES);
  if (!length.ok) return refuse(length.code, STATUS[length.code]);
  if (!req.body) return refuse('wrong_type', 415);

  const id = crypto.randomUUID();
  const key = `cv/${id}`;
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
