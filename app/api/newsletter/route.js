import { isSameOrigin, passesRateLimit, tooLong, validateEmail } from '../_lib/guard.js';
import { readNewsletterConfig, requestDoubleOptIn } from '../_lib/newsletter.js';
import { turnstileGate } from '../_lib/turnstile.js';

const NO_STORE = { 'Cache-Control': 'no-store' };

/* Newsletter signup with double opt-in: the person gets a mail from Brevo and is on the list only after the
   link in it is opened. The answer is the same for a new address and one that is already a contact, so the
   route tells nobody who is subscribed. Order: same origin, rate limit, open or closed, security check, body.
   The body carries the language of the page the form was shown in (`id` or `en`); it picks the Indonesian or the
   English confirmation mail and confirmed page, and anything else means the default language (EF118).
   Closed (a setting is missing) answers 503 with the code `newsletter_closed` and reads no body: the home page
   shows no form in that state. Log lines name a kind and a status or a setting name, never an address. */
export async function POST(req) {
  if (!isSameOrigin(req)) {
    return Response.json({ ok: false, error: 'Forbidden' }, { status: 403 });
  }
  if (!(await passesRateLimit(req, 'NEWSLETTER_RATE_LIMIT'))) {
    return Response.json({ ok: false, error: 'Too many requests. Please try again in a minute.' }, { status: 429 });
  }

  const config = readNewsletterConfig();
  if (!config.open) {
    console.error(`Newsletter closed, not configured: ${config.missing.join(', ')}`);
    return Response.json(
      { ok: false, error: 'The newsletter is not open yet', code: 'newsletter_closed' },
      { status: 503, headers: NO_STORE }
    );
  }

  const refused = await turnstileGate(req, 'newsletter');
  if (refused) return refused;

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'Invalid request' }, { status: 400 });
  }
  const email = String(body?.email ?? '').trim();
  if (!email) {
    return Response.json({ ok: false, error: 'Missing email' }, { status: 400 });
  }
  if (tooLong(email, 320) || !validateEmail(email)) {
    return Response.json({ ok: false, error: 'Invalid email' }, { status: 400 });
  }

  const result = await requestDoubleOptIn({ email, config, lang: body?.lang });
  if (!result.ok) {
    if (result.kind === 'refused') {
      console.error(`Newsletter not sent: the mail service refused, status ${result.status}, code ${result.code}`);
    } else if (result.kind === 'timeout') {
      console.error('Newsletter not sent: the mail service did not answer in time');
    } else {
      console.error(`Newsletter not sent: exception ${result.name}`);
    }
    return Response.json({ ok: false, error: 'Subscribe failed' }, { status: 502 });
  }

  // 'sent' and 'known' look the same from outside.
  return Response.json({ ok: true }, { headers: NO_STORE });
}
