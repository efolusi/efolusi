/* The CV arrives as the raw request body (application/pdf) and is piped to R2 without being held in memory:
   buffering, a full byte scan and our own encryption cost more than the 10 ms CPU of Workers Free (measured
   2026-12-26). The stream only checks the first bytes and counts the rest; R2 encrypts at rest. */
export const CV_MAX_BYTES = 5 * 1024 * 1024;
const MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

export function parseCvLength(header, max = CV_MAX_BYTES) {
  if (typeof header !== 'string' || !/^[0-9]{1,10}$/.test(header)) return { ok: false, code: 'length_required' };
  const length = Number(header);
  if (length <= MAGIC.length) return { ok: false, code: 'wrong_type' };
  if (length > max) return { ok: false, code: 'too_large' };
  return { ok: true, length };
}

/* Passes the body through unchanged. It errors with `wrong_type` when the first five bytes are not %PDF-,
   and with `length_mismatch` when the body is longer or shorter than the declared length. */
export function checkedPdfStream(body, length) {
  let seen = 0;
  const check = new TransformStream({
    transform(chunk, controller) {
      for (let i = 0; i < chunk.length && seen + i < MAGIC.length; i += 1) {
        if (chunk[i] !== MAGIC[seen + i]) throw new Error('wrong_type');
      }
      seen += chunk.length;
      if (seen > length) throw new Error('length_mismatch');
      controller.enqueue(chunk);
    },
    flush() {
      if (seen !== length) throw new Error('length_mismatch');
    }
  });
  return body.pipeThrough(check);
}
