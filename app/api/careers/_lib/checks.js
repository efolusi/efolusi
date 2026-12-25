import { turnstileGate } from '../../_lib/turnstile.js';
import { refuse } from './respond.js';

/* Turnstile for the careers upload. The shared gate is off while TURNSTILE_SECRET_KEY is unset; for careers that
   would leave the upload open to scripts, so while the flow is on a missing secret refuses every upload. */
export async function careersTurnstile(req, env, gate = turnstileGate) {
  if (!String(env?.TURNSTILE_SECRET_KEY ?? '').trim()) {
    console.error(JSON.stringify({ event: 'careers_turnstile_missing', setting: 'TURNSTILE_SECRET_KEY' }));
    return refuse('turnstile_unavailable', 503);
  }
  return gate(req, 'careers', { env });
}
