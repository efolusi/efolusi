import { getCloudflareContext } from '@opennextjs/cloudflare';
import { turnstileGate } from '../../_lib/turnstile.js';
import { parseSender } from '../../contact/route.js';
import { d1Store } from './store.js';

/* The production wiring of the careers routes. Two parts wait for later steps of the plan and refuse until then:
   the Efolusi ID session (step 5: no session, so every request is 401) and the list of open roles (step 1: none
   on main, so every role is closed). */
export function productionDeps() {
  const { env } = getCloudflareContext();
  return {
    env,
    store: env.CAREERS_DB ? d1Store(env.CAREERS_DB) : null,
    getSession: async () => null,
    isOpenRole: () => false,
    // Counted per account; a missing binding refuses.
    rateLimit: async (req, sub) => {
      const limiter = env.CAREERS_RATE_LIMIT;
      if (!limiter || typeof limiter.limit !== 'function') return false;
      const byAccount = await limiter.limit({ key: `sub:${sub}` });
      const byIp = await limiter.limit({ key: `ip:${req.headers.get('cf-connecting-ip') || 'unknown'}` });
      return byAccount.success === true && byIp.success === true;
    },
    turnstile: (req) => turnstileGate(req, 'careers', { env: process.env }),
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
