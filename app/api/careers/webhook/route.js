import { d1Store } from '../_lib/store.js';

const MAX_BODY = 4096;
const TOLERANCE_SECONDS = 300;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const answer = (status) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

function hexBytes(hex) {
  if (!/^[0-9a-f]{64}$/.test(hex)) return null;
  return Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16));
}

/* The body as bytes, or null once it passes `max`: read chunk by chunk, so a body without a Content-Length is
   never held in full. */
async function readCapped(body, max) {
  if (!body) return new Uint8Array(0);
  const reader = body.getReader();
  const out = new Uint8Array(max);
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out.slice(0, size);
    if (size + value.length > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    out.set(value, size);
    size += value.length;
  }
}

/* POST /api/careers/webhook: Efolusi ID's signed user.deleted (sso CONSUMER-CONTRACT section 4). The signature is
   checked on the raw body (HMAC-SHA256, constant time through WebCrypto verify), then the timestamp window, then
   the event id. Every application, CV and upload of that account is deleted; 2xx only when that is done. It does
   not depend on the switch: deletion must work whenever data exists. */
export async function handleWebhook(req, deps) {
  const { env } = deps;
  const secret = String(env.CAREERS_WEBHOOK_SECRET ?? '');
  if (secret.length < 32 || !env.CAREERS_DB || !env.CAREERS_CV) return answer(503);
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return answer(413);
  const raw = await readCapped(req.body, MAX_BODY);
  if (!raw) return answer(413);

  const header = req.headers.get('x-efolusi-signature') ?? '';
  const sig = header.startsWith('sha256=') ? hexBytes(header.slice(7)) : null;
  if (!sig) return answer(401);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  if (!(await crypto.subtle.verify('HMAC', key, sig, raw))) return answer(401);

  let event;
  try { event = JSON.parse(new TextDecoder().decode(raw)); } catch { return answer(400); }
  const now = deps.now();
  if (event?.type !== 'user.deleted' || typeof event.eventId !== 'string' || !UUID.test(event.eventId)
    || typeof event.userId !== 'string' || !event.userId || event.userId.length > 64
    || typeof event.timestamp !== 'number' || Math.abs(now.getTime() / 1000 - event.timestamp) > TOLERANCE_SECONDS) {
    return answer(400);
  }

  const store = deps.store ?? d1Store(env.CAREERS_DB);
  try {
    if (await store.seenEvent(event.eventId)) return answer(200);
    for (const cv of await store.cvObjectsOf(event.userId)) await env.CAREERS_CV.delete(`cv/${cv}`);
    await store.eraseAccount(event.userId, event.eventId, now.toISOString());
    return answer(200);
  } catch (error) {
    console.error(JSON.stringify({ event: 'careers_webhook_failed', name: error instanceof Error ? error.name : 'error' }));
    return answer(500);
  }
}

export async function POST(req) {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  return handleWebhook(req, { env: getCloudflareContext().env, now: () => new Date() });
}
