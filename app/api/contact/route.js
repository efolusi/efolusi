import { isSameOrigin, passesRateLimit, tooLong, validateEmail } from '../_lib/guard.js';
import { turnstileGate } from '../_lib/turnstile.js';

export function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Accepts both a bare address and the nodemailer-era "Name <address>" form. */
export function parseSender(raw) {
  const match = raw.match(/^(.*)<([^>]+)>\s*$/);
  if (match) {
    const name = match[1].trim().replace(/^"|"$/g, '').trim();
    return { name: name || 'Efolusi website', email: match[2].trim() };
  }
  return { name: 'Efolusi website', email: raw };
}

/* Only a short plain code from the mail service reaches a log line, never its message (it can hold an address). */
function safeCode(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : 'no code';
}

/* How long the mail service may take to answer, the same as for the newsletter (_lib/newsletter.js). */
const TIMEOUT_MS = 8000;

/* The code of a fault a second try will not heal: a missing setting, or a refusal of the request itself. The form then
   gives the mailbox instead of "try again". A busy or failing mail service (408, 429, 5xx) and a missing answer may
   pass, so they carry no code. */
const CLOSED = 'contact_closed';
const lasting = (status) => status >= 400 && status < 500 && status !== 408 && status !== 429;

/* A failed send is logged as one of four kinds, so the log says what to fix without holding personal data:
   not configured (names of the missing settings), refused by the mail service (its status and code), no answer in
   time, or an exception (its name only; the message could hold request details). */
export async function POST(req) {
  try {
    if (!isSameOrigin(req)) {
      return new Response(JSON.stringify({ ok: false, error: 'Forbidden' }), { status: 403 });
    }

    if (!(await passesRateLimit(req, 'CONTACT_RATE_LIMIT'))) {
      return new Response(JSON.stringify({ ok: false, error: 'Too many requests. Please try again in a minute.' }), { status: 429 });
    }

    const refused = await turnstileGate(req, 'contact');
    if (refused) return refused;

    // The form sends a JSON object. Anything else is a wrong request, not a fault of the site, so it is not logged.
    const body = await req.json().catch(() => null);
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid request' }), { status: 400 });
    }

    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const message = String(body.message || '').trim();
    const honeypot = String(body.company || '').trim();

    // Bots fill the hidden field; pretend success and drop the message.
    if (honeypot) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    if (!name || !email || !message) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing fields' }), { status: 400 });
    }

    if (tooLong(name, 200) || tooLong(email, 320) || tooLong(message, 5000)) {
      return new Response(JSON.stringify({ ok: false, error: 'Message too long' }), { status: 400 });
    }

    if (!validateEmail(email)) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid email' }), { status: 400 });
    }

    const apiKey = String(process.env.BREVO_API_KEY || '').trim();
    const to = String(process.env.EMAIL_TO || '').trim();
    const from = String(process.env.EMAIL_FROM || '').trim();

    const missing = [['BREVO_API_KEY', apiKey], ['EMAIL_TO', to], ['EMAIL_FROM', from]].filter(([, value]) => !value).map(([name]) => name);
    if (missing.length > 0) {
      console.error(`Contact not sent: not configured, missing ${missing.join(', ')}`);
      return new Response(JSON.stringify({ ok: false, error: 'Contact form not configured', code: CLOSED }), { status: 500 });
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json'
      },
      body: JSON.stringify({
        sender: parseSender(from),
        to: [{ email: to }],
        replyTo: { email, name },
        subject: `Contact form: ${name}`,
        textContent: `${message}\n\nFrom: ${name} <${email}>`,
        htmlContent: `<p>${escapeHtml(message).replace(/\n/g, '<br/>')}</p><p>From: ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>`
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      console.error(`Contact not sent: the mail service refused, status ${response.status}, code ${safeCode(data?.code)}`);
      return new Response(JSON.stringify({ ok: false, error: 'Send failed', ...(lasting(response.status) ? { code: CLOSED } : {}) }), { status: 502 });
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    if (err instanceof Error && err.name === 'TimeoutError') {
      console.error('Contact not sent: the mail service did not answer in time');
      return new Response(JSON.stringify({ ok: false, error: 'Send failed' }), { status: 502 });
    }
    console.error(`Contact not sent: exception ${err instanceof Error ? err.name : 'error'}`);
    return new Response(JSON.stringify({ ok: false, error: 'Send failed' }), { status: 500 });
  }
}
