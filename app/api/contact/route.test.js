import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { POST, escapeHtml, parseSender } from './route.js';

describe('escapeHtml', () => {
  it('escapes HTML-significant characters', () => {
    expect(escapeHtml('<script>"&"</script>')).toBe(
      '&lt;script&gt;&quot;&amp;&quot;&lt;/script&gt;'
    );
  });

  it('leaves plain text untouched', () => {
    expect(escapeHtml('hello there')).toBe('hello there');
  });
});

describe('parseSender', () => {
  it('parses the "Name <address>" form', () => {
    expect(parseSender('Efolusi <hi@efolusi.com>')).toEqual({
      name: 'Efolusi',
      email: 'hi@efolusi.com'
    });
  });

  it('strips surrounding quotes from the name', () => {
    expect(parseSender('"Efolusi Studio" <hi@efolusi.com>')).toEqual({
      name: 'Efolusi Studio',
      email: 'hi@efolusi.com'
    });
  });

  it('falls back to a default name for a bare address', () => {
    expect(parseSender('hi@efolusi.com')).toEqual({
      name: 'Efolusi website',
      email: 'hi@efolusi.com'
    });
  });
});

/* The Turnstile gate sits after the same-origin and rate-limit checks and before the body is read.
   Cloudflare's documented test secrets: 1x... always passes, 2x... always fails, 3x... token already spent. */
const SECRET_PASS = '1x0000000000000000000000000000000AA';
const SECRET_FAIL = '2x0000000000000000000000000000000AA';
const SECRET_SPENT = '3x0000000000000000000000000000000AA';
const SITE_KEY = '1x00000000000000000000AA';
const TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
const BREVO = 'https://api.brevo.com/v3/smtp/email';
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

describe('POST /api/contact behind the Turnstile gate', () => {
  let brevoCalls;
  let siteverifyCalls;
  let siteverifyDown;

  beforeEach(() => {
    brevoCalls = [];
    siteverifyCalls = [];
    siteverifyDown = false;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT', 'true');
    vi.stubEnv('BREVO_API_KEY', 'test-brevo-key');
    vi.stubEnv('EMAIL_TO', 'inbox@example.com');
    vi.stubEnv('EMAIL_FROM', 'Efolusi <hi@example.com>');
    vi.stubEnv('EFOLUSI_EXTERNAL_ORIGIN', 'https://efolusi.com');
    vi.stubEnv('TURNSTILE_SITE_KEY', SITE_KEY);
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    vi.stubGlobal('fetch', async (url, init) => {
      if (url === BREVO) {
        brevoCalls.push(init);
        return new Response('{}', { status: 201 });
      }
      if (url === SITEVERIFY) {
        siteverifyCalls.push(init);
        if (siteverifyDown) throw new TypeError('network down');
        const secret = new URLSearchParams(init.body).get('secret');
        const body =
          secret === SECRET_PASS
            ? { success: true, 'error-codes': [], hostname: 'efolusi.com', action: 'contact' }
            : { success: false, 'error-codes': [secret === SECRET_SPENT ? 'timeout-or-duplicate' : 'invalid-input-response'] };
        return Response.json(body);
      }
      throw new Error(`unexpected fetch ${url}`);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const send = (headers = {}, payload = { name: 'Ada', email: 'ada@example.com', message: 'Hello there' }) => {
    const request = new Request('https://efolusi.com/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(payload)
    });
    return { request, response: POST(request) };
  };

  it('runs as before when the gate is off (no secret): no token, no siteverify call, the message is sent', async () => {
    const { response } = send();
    expect((await response).status).toBe(200);
    expect(brevoCalls).toHaveLength(1);
    expect(siteverifyCalls).toHaveLength(0);
  });

  it('sends the message when the gate is on and the token is good', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
    const { response } = send({ 'x-turnstile-token': TOKEN });
    expect((await response).status).toBe(200);
    expect(siteverifyCalls).toHaveLength(1);
    expect(brevoCalls).toHaveLength(1);
  });

  it('refuses a request with no token and never calls Brevo or reads the body', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
    const { request, response } = send();
    const res = await response;
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('turnstile_failed');
    expect(brevoCalls).toHaveLength(0);
    expect(siteverifyCalls).toHaveLength(0);
    expect(request.bodyUsed).toBe(false);
  });

  it('refuses a rejected token and never calls Brevo', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_FAIL);
    const res = await send({ 'x-turnstile-token': TOKEN }).response;
    expect(res.status).toBe(403);
    expect(brevoCalls).toHaveLength(0);
  });

  it('refuses a replayed token and never calls Brevo', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_SPENT);
    const res = await send({ 'x-turnstile-token': TOKEN }).response;
    expect(res.status).toBe(403);
    expect(brevoCalls).toHaveLength(0);
  });

  it('answers 503 and never calls Brevo when siteverify is down', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
    siteverifyDown = true;
    const res = await send({ 'x-turnstile-token': TOKEN }).response;
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe('turnstile_unavailable');
    expect(brevoCalls).toHaveLength(0);
  });

  it('refuses a honeypot submission without a token too: the gate runs before the body is read', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
    const res = await send({}, { name: 'Bot', email: 'bot@example.com', message: 'spam', company: 'Acme' }).response;
    expect(res.status).toBe(403);
    expect(brevoCalls).toHaveLength(0);
  });

  it('still answers a cross-origin request with 403 Forbidden before the gate asks siteverify', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
    const res = await send({ origin: 'https://evil.example', 'x-turnstile-token': TOKEN }).response;
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, error: 'Forbidden' });
    expect(siteverifyCalls).toHaveLength(0);
    expect(brevoCalls).toHaveLength(0);
  });

  it('still answers 429 before the gate asks siteverify when the rate limit says no', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
    vi.stubEnv('ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT', 'false');
    const res = await send({ 'x-turnstile-token': TOKEN }).response;
    expect(res.status).toBe(429);
    expect(siteverifyCalls).toHaveLength(0);
  });

  it('never prints the token or the secret', async () => {
    const spies = ['log', 'info', 'warn', 'error'].map((name) => vi.spyOn(console, name).mockImplementation(() => {}));
    for (const secret of [SECRET_PASS, SECRET_FAIL, SECRET_SPENT]) {
      vi.stubEnv('TURNSTILE_SECRET_KEY', secret);
      await send({ 'x-turnstile-token': TOKEN }).response;
    }
    siteverifyDown = true;
    await send({ 'x-turnstile-token': TOKEN }).response;
    const printed = spies.flatMap((spy) => spy.mock.calls.flat().map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg))));
    for (const line of printed) {
      expect(line).not.toContain(TOKEN);
      expect(line).not.toContain(SECRET_PASS);
      expect(line).not.toContain(SECRET_FAIL);
      expect(line).not.toContain(SECRET_SPENT);
    }
  });
});
