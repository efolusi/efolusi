import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from '../app/api/contact/route.js';

/* What the contact route does when the message cannot be sent: it waits for the mail service at most 8 seconds,
   and marks a fault that a second try will not heal. */
const VISITOR = 'ada@example.com';
let errors;
let calls;
let answer;

beforeEach(() => {
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  calls = [];
  answer = () => new Response('{}', { status: 201 });
  vi.stubEnv('ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT', 'true');
  vi.stubEnv('BREVO_API_KEY', 'test-brevo-key');
  vi.stubEnv('EMAIL_TO', 'inbox@example.com');
  vi.stubEnv('EMAIL_FROM', 'Efolusi <hi@example.com>');
  vi.stubEnv('TURNSTILE_SECRET_KEY', '');
  vi.stubGlobal('fetch', async (url, init) => {
    calls.push(init);
    return answer(init);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const send = () =>
  POST(
    new Request('https://efolusi.com/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: VISITOR, message: 'Hello there' })
    })
  );
const printed = () => errors.mock.calls.flat().join('\n');

describe('a mail service that does not answer', () => {
  it('is given up after 8 seconds, answered as a failed send and logged as its own kind', async () => {
    // A signal that fires at once stands in for the 8 seconds; the request ends only because the route passes it on.
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => AbortSignal.abort(new DOMException('timed out', 'TimeoutError')));
    answer = (init) => new Promise((resolve, reject) => {
      if (init.signal?.aborted) reject(init.signal.reason);
    });
    const res = await send();
    expect(timeout).toHaveBeenCalledWith(8000);
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false, error: 'Send failed' });
    expect(printed()).toBe('Contact not sent: the mail service did not answer in time');
  });

  it('asks the mail service once: no second try could send the message twice', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => AbortSignal.abort(new DOMException('timed out', 'TimeoutError')));
    answer = (init) => Promise.reject(init.signal.reason);
    await send();
    expect(calls).toHaveLength(1);
  });
});

describe('a fault that a second try will not heal', () => {
  it.each([400, 401, 402, 403])('a refusal with status %i carries the code contact_closed', async (status) => {
    answer = () => Response.json({ code: 'invalid_parameter' }, { status });
    const res = await send();
    expect(res.status).toBe(502);
    expect((await res.json()).code).toBe('contact_closed');
  });

  it.each(['BREVO_API_KEY', 'EMAIL_TO', 'EMAIL_FROM'])('so does a missing %s, and nothing is sent', async (name) => {
    vi.stubEnv(name, '');
    const res = await send();
    expect(res.status).toBe(500);
    expect((await res.json()).code).toBe('contact_closed');
    expect(calls).toEqual([]);
  });

  it.each(['BREVO_API_KEY', 'EMAIL_TO', 'EMAIL_FROM'])('a %s of blanks counts as missing', async (name) => {
    vi.stubEnv(name, '  ');
    const res = await send();
    expect(res.status).toBe(500);
    expect(printed()).toBe(`Contact not sent: not configured, missing ${name}`);
    expect(calls).toEqual([]);
  });

  it('an answer below 400 that is no success carries no code', async () => {
    answer = () => new Response(null, { status: 304 });
    const res = await send();
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false, error: 'Send failed' });
  });

  it.each([408, 429, 500, 503])('status %i may pass, so it carries no code', async (status) => {
    answer = () => Response.json({}, { status });
    expect(await (await send()).json()).toEqual({ ok: false, error: 'Send failed' });
  });
});

describe('the code of the mail service in the log', () => {
  it.each([
    ['holds more than a plain code', `invalid ${VISITOR}`],
    ['is longer than 64 characters', 'a'.repeat(65)]
  ])('is left out when it %s', async (_, code) => {
    answer = () => Response.json({ code }, { status: 400 });
    await send();
    expect(printed()).toBe('Contact not sent: the mail service refused, status 400, code no code');
  });
});
