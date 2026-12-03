import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route.js';

/* The route order: same origin, rate limit, open or closed, security check, body, Brevo.
   Brevo and Cloudflare are fakes; nothing here calls a real service. */
const BREVO_DOI = 'https://api.brevo.com/v3/contacts/doubleOptinConfirmation';
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const SECRET_PASS = '1x0000000000000000000000000000000AA';
const SECRET_FAIL = '2x0000000000000000000000000000000AA';
const SITE_KEY = '1x00000000000000000000AA';
const TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
const ADDRESS = 'target@example.com';

describe('POST /api/newsletter', () => {
  let brevo;
  let siteverify;
  let brevoAnswer;
  let errors;

  beforeEach(() => {
    brevo = [];
    siteverify = [];
    brevoAnswer = () => new Response('{}', { status: 201 });
    errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT', 'true');
    vi.stubEnv('BREVO_API_KEY', 'test-brevo-key');
    vi.stubEnv('BREVO_NEWSLETTER_LIST_ID', '7');
    vi.stubEnv('BREVO_NEWSLETTER_TEMPLATE_ID_ID', '21');
    vi.stubEnv('BREVO_NEWSLETTER_TEMPLATE_ID_EN', '12');
    vi.stubEnv('BREVO_NEWSLETTER_REDIRECT_URL', 'https://efolusi.com/newsletter/confirmed');
    vi.stubEnv('EFOLUSI_EXTERNAL_ORIGIN', 'https://efolusi.com');
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    vi.stubEnv('TURNSTILE_SITE_KEY', SITE_KEY);
    vi.stubGlobal('fetch', async (url, init) => {
      if (url === BREVO_DOI) {
        brevo.push(init);
        return brevoAnswer();
      }
      if (url === SITEVERIFY) {
        siteverify.push(init);
        const secret = new URLSearchParams(init.body).get('secret');
        return Response.json(
          secret === SECRET_PASS
            ? { success: true, hostname: 'efolusi.com', action: 'newsletter', 'error-codes': [] }
            : { success: false, 'error-codes': ['invalid-input-response'] }
        );
      }
      throw new Error(`unexpected fetch ${url}`);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const send = (payload = { email: ADDRESS }, headers = {}) => {
    const request = new Request('https://efolusi.com/api/newsletter', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: typeof payload === 'string' ? payload : JSON.stringify(payload)
    });
    return { request, response: POST(request) };
  };
  const printed = () => errors.mock.calls.flat().map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg))).join('\n');

  it('asks Brevo for the confirmation mail for a new address and answers ok', async () => {
    const res = await send().response;
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(brevo).toHaveLength(1);
    expect(JSON.parse(brevo[0].body)).toEqual({
      email: ADDRESS,
      includeListIds: [7],
      templateId: 12,
      redirectionUrl: 'https://efolusi.com/en/newsletter/confirmed'
    });
  });

  describe('the language of the page the person subscribed from', () => {
    it('sends the Indonesian template and the Indonesian confirmed page for id', async () => {
      const res = await send({ email: ADDRESS, lang: 'id' }).response;
      expect(res.status).toBe(200);
      expect(JSON.parse(brevo[0].body)).toMatchObject({ templateId: 21, redirectionUrl: 'https://efolusi.com/id/newsletter/confirmed' });
    });

    it('sends the English template and the English confirmed page for en', async () => {
      await send({ email: ADDRESS, lang: 'en' }).response;
      expect(JSON.parse(brevo[0].body)).toMatchObject({ templateId: 12, redirectionUrl: 'https://efolusi.com/en/newsletter/confirmed' });
    });

    it.each([['fr'], ['ID'], [''], [21], [{ id: 1 }], [['id']], [null], ['constructor']])(
      'falls back to the default language (English) for the made-up language %j',
      async (lang) => {
        const res = await send({ email: ADDRESS, lang }).response;
        expect(res.status).toBe(200);
        expect(JSON.parse(brevo[0].body)).toMatchObject({ templateId: 12, redirectionUrl: 'https://efolusi.com/en/newsletter/confirmed' });
      }
    );

    it('falls back to the default language when the body names no language', async () => {
      await send({ email: ADDRESS }).response;
      expect(JSON.parse(brevo[0].body).templateId).toBe(12);
    });

    it('never takes a template id or an address from the request', async () => {
      await send({ email: ADDRESS, lang: 'id', templateId: 999, template: 999, redirectionUrl: 'https://evil.example/x', redirect: 'https://evil.example/x', includeListIds: [999] }).response;
      expect(JSON.parse(brevo[0].body)).toEqual({
        email: ADDRESS,
        includeListIds: [7],
        templateId: 21,
        redirectionUrl: 'https://efolusi.com/id/newsletter/confirmed'
      });
    });
  });

  it('answers a known address with the same status and body as a new one', async () => {
    const fresh = await send().response;
    const freshBody = await fresh.text();
    brevoAnswer = () => Response.json({ code: 'duplicate_parameter', message: 'Contact already exist' }, { status: 400 });
    const known = await send().response;
    expect(known.status).toBe(fresh.status);
    expect(await known.text()).toBe(freshBody);
    expect(Object.fromEntries(known.headers)).toEqual(Object.fromEntries(fresh.headers));
    expect(errors).not.toHaveBeenCalled();
  });

  it('answers 502 "Subscribe failed" and logs the status and code when Brevo refuses', async () => {
    brevoAnswer = () => Response.json({ code: 'invalid_parameter', message: `Invalid email ${ADDRESS}` }, { status: 400 });
    const res = await send().response;
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false, error: 'Subscribe failed' });
    expect(printed()).toContain('the mail service refused, status 400, code invalid_parameter');
    expect(printed()).not.toContain(ADDRESS);
  });

  it('answers 502 and logs a timeout when Brevo does not answer in time', async () => {
    brevoAnswer = () => {
      throw new DOMException('The operation timed out.', 'TimeoutError');
    };
    const res = await send().response;
    expect(res.status).toBe(502);
    expect(printed()).toContain('did not answer in time');
  });

  it('answers 502 and logs the exception name when the request to Brevo throws', async () => {
    brevoAnswer = () => {
      throw new TypeError(`fetch failed ${ADDRESS}`);
    };
    const res = await send().response;
    expect(res.status).toBe(502);
    expect(printed()).toContain('exception TypeError');
    expect(printed()).not.toContain(ADDRESS);
  });

  describe('while a setting is missing', () => {
    it.each(['BREVO_NEWSLETTER_LIST_ID', 'BREVO_NEWSLETTER_TEMPLATE_ID_ID', 'BREVO_NEWSLETTER_TEMPLATE_ID_EN', 'BREVO_NEWSLETTER_REDIRECT_URL', 'BREVO_API_KEY'])(
      'answers 503 newsletter_closed without calling anything or reading the body (%s)',
      async (name) => {
        vi.stubEnv(name, '');
        const { request, response } = send();
        const res = await response;
        expect(res.status).toBe(503);
        expect((await res.json()).code).toBe('newsletter_closed');
        expect(brevo).toHaveLength(0);
        expect(siteverify).toHaveLength(0);
        expect(request.bodyUsed).toBe(false);
        expect(printed()).toContain(name);
      }
    );

    it('stays closed for an English subscription when only the Indonesian template is missing, and the other way round', async () => {
      vi.stubEnv('BREVO_NEWSLETTER_TEMPLATE_ID_ID', '');
      expect((await send({ email: ADDRESS, lang: 'en' }).response).status).toBe(503);
      expect(brevo).toHaveLength(0);
      vi.stubEnv('BREVO_NEWSLETTER_TEMPLATE_ID_ID', '21');
      vi.stubEnv('BREVO_NEWSLETTER_TEMPLATE_ID_EN', '');
      expect((await send({ email: ADDRESS, lang: 'id' }).response).status).toBe(503);
      expect(brevo).toHaveLength(0);
    });

    it('is closed for a redirect address on another host', async () => {
      vi.stubEnv('BREVO_NEWSLETTER_REDIRECT_URL', 'https://evil.example/newsletter/confirmed');
      expect((await send().response).status).toBe(503);
      expect(brevo).toHaveLength(0);
    });
  });

  describe('input', () => {
    it.each([['no email', {}], ['a blank email', { email: '   ' }]])('answers 400 Missing email for %s', async (_name, payload) => {
      const res = await send(payload).response;
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe('Missing email');
      expect(brevo).toHaveLength(0);
    });

    it.each(['not-an-address', 'a@b', 'two words@example.com', `${'a'.repeat(320)}@example.com`])('answers 400 Invalid email for %s', async (email) => {
      const res = await send({ email }).response;
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe('Invalid email');
      expect(brevo).toHaveLength(0);
    });

    it('answers 400 for a body that is not JSON', async () => {
      const res = await send('{not json').response;
      expect(res.status).toBe(400);
      expect(brevo).toHaveLength(0);
    });

    it('sends nothing for an email that is not text', async () => {
      const res = await send({ email: { $ne: 1 } }).response;
      expect(res.status).toBe(400);
      expect(brevo).toHaveLength(0);
    });
  });

  describe('the guards in front', () => {
    it('answers a cross-origin request with 403 Forbidden before anything else', async () => {
      const res = await send({ email: ADDRESS }, { origin: 'https://evil.example' }).response;
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ ok: false, error: 'Forbidden' });
      expect(brevo).toHaveLength(0);
    });

    it('answers 429 when the rate limit says no, before the open or closed check', async () => {
      vi.stubEnv('ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT', 'false');
      const res = await send().response;
      expect(res.status).toBe(429);
      expect(brevo).toHaveLength(0);
    });
  });

  describe('behind the Turnstile gate', () => {
    it('refuses a request with no token with 403 and reads no body', async () => {
      vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
      const { request, response } = send();
      const res = await response;
      expect(res.status).toBe(403);
      expect((await res.json()).code).toBe('turnstile_failed');
      expect(request.bodyUsed).toBe(false);
      expect(brevo).toHaveLength(0);
    });

    it('refuses a rejected token with 403', async () => {
      vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_FAIL);
      expect((await send(undefined, { 'x-turnstile-token': TOKEN }).response).status).toBe(403);
      expect(brevo).toHaveLength(0);
    });

    it('lets a good token through to Brevo', async () => {
      vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
      const res = await send(undefined, { 'x-turnstile-token': TOKEN }).response;
      expect(res.status).toBe(200);
      expect(siteverify).toHaveLength(1);
      expect(brevo).toHaveLength(1);
    });
  });

  it('never prints the address, the key or the token in a log line', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
    brevoAnswer = () => Response.json({ code: 'invalid_parameter', message: ADDRESS }, { status: 400 });
    await send(undefined, { 'x-turnstile-token': TOKEN }).response;
    brevoAnswer = () => {
      throw new TypeError(ADDRESS);
    };
    await send(undefined, { 'x-turnstile-token': TOKEN }).response;
    const text = printed();
    for (const secret of [ADDRESS, 'test-brevo-key', TOKEN, SECRET_PASS]) expect(text).not.toContain(secret);
  });
});
