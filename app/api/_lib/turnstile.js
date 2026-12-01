/* Cloudflare Turnstile, checked on the server.

   The gate is ON when TURNSTILE_SECRET_KEY is set (not blank) and OFF when it is not, so the
   check can be rolled out by setting one Worker secret. The home page reads the site key on the
   server (publicSiteKey) and shows the widget only when it gets one, which is only while the gate
   is ON: the widget is never shown without the server check behind it. A gate that is ON but cannot work
   (no site key, no expected origin) refuses every request. The secret and the token never
   reach a log or a response. */

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_TOKEN_LENGTH = 2048;

export const TURNSTILE_TOKEN_HEADER = 'x-turnstile-token';

const FAILED = { ok: false, code: 'turnstile_failed' };
const UNAVAILABLE = { ok: false, code: 'turnstile_unavailable' };

/* Error codes that say the server is set up wrongly or Cloudflare had a fault: no visitor can fix them. */
const SERVER_SIDE_CODES = new Set(['internal-error', 'invalid-input-secret', 'missing-input-secret']);

/* Only short, plain codes reach a log line, whatever the answer carried. */
function safeCodes(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((code) => typeof code === 'string' && /^[a-z0-9-]{1,64}$/.test(code)).slice(0, 10);
}

/* A token for one form action and one site hostname, checked once with Cloudflare.
   Resolves `{ ok: true }` or `{ ok: false, code }`; it never throws. */
export async function verifyTurnstile({ secret, token, action, hostnames, remoteIp, fetchImpl = fetch, timeoutMs = 5000 }) {
  if (typeof token !== 'string' || token.length < 1 || token.length > MAX_TOKEN_LENGTH) return FAILED;
  if (typeof secret !== 'string' || secret === '') return UNAVAILABLE;

  const form = new URLSearchParams({ secret, response: token });
  if (remoteIp) form.set('remoteip', remoteIp);

  let result;
  try {
    const response = await fetchImpl(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!response.ok) {
      console.error(`Turnstile siteverify answered status ${response.status}`);
      return UNAVAILABLE;
    }
    result = await response.json();
  } catch (error) {
    // The error name only (TimeoutError, TypeError, SyntaxError): its message could hold request details.
    console.error(`Turnstile siteverify unavailable: ${error instanceof Error ? error.name : 'error'}`);
    return UNAVAILABLE;
  }

  if (result === null || typeof result !== 'object') return UNAVAILABLE;

  if (result.success !== true) {
    const codes = safeCodes(result['error-codes']);
    console.error(`Turnstile token refused: ${codes.join(', ') || 'no error code'}`);
    return codes.some((code) => SERVER_SIDE_CODES.has(code)) ? UNAVAILABLE : FAILED;
  }

  if (result.action !== action) {
    console.error('Turnstile token refused: wrong action');
    return FAILED;
  }

  const hostname = typeof result.hostname === 'string' ? result.hostname.toLowerCase() : '';
  if (!hostname || !hostnames.some((expected) => expected.toLowerCase() === hostname)) {
    console.error('Turnstile token refused: wrong hostname');
    return FAILED;
  }

  return { ok: true };
}

function setting(env, name) {
  return String(env[name] ?? '').trim();
}

/* The hostname of EFOLUSI_EXTERNAL_ORIGIN, or '' when it is unset or not an address. */
function expectedHostname(env) {
  const origin = setting(env, 'EFOLUSI_EXTERNAL_ORIGIN');
  if (!origin) return '';
  try {
    return new URL(origin).hostname;
  } catch {
    return '';
  }
}

/* What the environment says about the gate. `problem` names a missing setting (never a value)
   while the gate is ON: the gate then refuses every request. */
function readConfig(env) {
  const secret = setting(env, 'TURNSTILE_SECRET_KEY');
  if (!secret) return { enabled: false };

  const siteKey = setting(env, 'TURNSTILE_SITE_KEY');
  const hostname = expectedHostname(env);
  let problem = null;
  if (!siteKey) problem = 'TURNSTILE_SITE_KEY is empty while TURNSTILE_SECRET_KEY is set';
  else if (!hostname) problem = 'EFOLUSI_EXTERNAL_ORIGIN is empty or not an address while TURNSTILE_SECRET_KEY is set';
  if (problem) console.error(`Turnstile configuration problem, every request is refused: ${problem}`);
  return { enabled: true, secret, siteKey, hostname, problem };
}

/* The site key the page may show a widget for, or null: only while the gate is ON and can work. */
export function publicSiteKey(env = process.env) {
  const config = readConfig(env);
  return config.enabled && !config.problem ? config.siteKey : null;
}

function refusal(result) {
  const failed = result.code === 'turnstile_failed';
  return Response.json(
    {
      ok: false,
      error: failed
        ? 'The security check did not pass. Please try again.'
        : 'The security check is not available right now. Please try again in a moment.',
      code: result.code
    },
    { status: failed ? 403 : 503, headers: { 'Cache-Control': 'no-store' } }
  );
}

/* Runs before a handler reads its body. Resolves null to continue, or the Response to send. */
export async function turnstileGate(req, action, { env = process.env, fetchImpl } = {}) {
  const config = readConfig(env);
  if (!config.enabled) return null;
  if (config.problem) return refusal(UNAVAILABLE);

  const token = req.headers.get(TURNSTILE_TOKEN_HEADER)?.trim();
  const result = await verifyTurnstile({
    secret: config.secret,
    token: token === '' ? undefined : token,
    action,
    hostnames: [config.hostname],
    remoteIp: req.headers.get('cf-connecting-ip')?.trim() || undefined,
    ...(fetchImpl ? { fetchImpl } : {})
  });
  return result.ok ? null : refusal(result);
}
