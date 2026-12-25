import { getCloudflareContext } from '@opennextjs/cloudflare';
import { OPENINGS } from '../../../lib/careers.mjs';
import { careersTurnstile } from './checks.js';
import { parseSender } from '../../contact/route.js';
import { readSession } from './auth.js';
import { d1Store } from './store.js';

/* The production wiring of the careers routes. */
/* A role takes applications while it is listed in app/lib/careers.mjs. */
export const isOpenRole = (slug) => OPENINGS.some((o) => o.slug === slug);

export function productionDeps() {
  const { env } = getCloudflareContext();
  return {
    env,
    store: env.CAREERS_DB ? d1Store(env.CAREERS_DB) : null,
    getSession: (req) => readSession(req, env),
    isOpenRole,
    // Counted per account; a missing binding refuses.
    rateLimit: async (req, sub) => {
      const limiter = env.CAREERS_RATE_LIMIT;
      if (!limiter || typeof limiter.limit !== 'function') return false;
      const byAccount = await limiter.limit({ key: `sub:${sub}` });
      const byIp = await limiter.limit({ key: `ip:${req.headers.get('cf-connecting-ip') || 'unknown'}` });
      return byAccount.success === true && byIp.success === true;
    },
    // /api/careers/me: 30 per 60 s, a separate binding so page loads do not use up the upload brake.
    readLimit: async (req, key) => {
      const limiter = env.CAREERS_READ_RATE_LIMIT;
      if (!limiter || typeof limiter.limit !== 'function') return false;
      return (await limiter.limit({ key })).success === true;
    },
    turnstile: (req) => careersTurnstile(req, process.env),
    // eslint-disable-next-line no-undef -- a Workers runtime class
    fixedLength: (length) => new FixedLengthStream(length),
    now: () => new Date(),
    sendConfirmation: (mail) => sendConfirmation(mail, process.env)
  };
}

/* The applicant's confirmation: role, date and a link to My applications. No CV and no answer text. A failed
   send is logged by status only and does not undo the application. */
export async function sendConfirmation({ to, role, date }, env, fetchImpl = fetch) {
  const apiKey = String(env.BREVO_API_KEY || '').trim();
  const from = String(env.EMAIL_FROM || '').trim();
  if (!apiKey || !from) {
    console.error('Careers confirmation not sent: not configured');
    return;
  }
  const day = date.slice(0, 10);
  const response = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: parseSender(from),
      to: [{ email: to }],
      subject: 'We received your application',
      textContent: `We received your application for the role "${role}" on ${day}.\n\nSee its state, withdraw or delete it: https://efolusi.com/careers/applications`
    })
  });
  if (!response.ok) console.error(`Careers confirmation not sent: status ${response.status}`);
}
