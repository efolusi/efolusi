import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const limits = vi.hoisted(() => ({ env: {} }));
vi.mock('@opennextjs/cloudflare', () => ({ getCloudflareContext: () => ({ env: limits.env }) }));

const { POST } = await import('../app/api/contact/route.js');

/* Which messages the contact route takes, and what it hands to the mail service for one it takes. */
const MESSAGE = { name: 'Ada', email: 'ada@example.com', message: 'Hello there' };
let calls;
let asked;
let allowed;

beforeEach(() => {
  calls = [];
  asked = [];
  allowed = true;
  limits.env = {
    CONTACT_RATE_LIMIT: {
      limit: async (options) => {
        asked.push(options);
        return { success: allowed };
      }
    }
  };
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubEnv('BREVO_API_KEY', 'test-brevo-key');
  vi.stubEnv('EMAIL_TO', 'inbox@example.com');
  vi.stubEnv('EMAIL_FROM', 'Efolusi <hi@example.com>');
  vi.stubEnv('TURNSTILE_SECRET_KEY', '');
  vi.stubGlobal('fetch', async (url, init) => {
    calls.push({ url, ...init });
    return new Response('{}', { status: 201 });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const post = (body) =>
  POST(
    new Request('https://efolusi.com/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7' },
      body
    })
  );
const send = (more = {}) => post(JSON.stringify({ ...MESSAGE, ...more }));
/** The mail handed to the mail service for a message that was taken. */
const mailOf = async (more) => {
  expect((await send(more)).status).toBe(200);
  expect(calls).toHaveLength(1);
  return JSON.parse(calls[0].body);
};
const refused = async (more, error) => {
  const res = await send(more);
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ ok: false, error });
  expect(calls).toEqual([]);
};
const addressOf = (length) => `${'a'.repeat(length - '@example.com'.length)}@example.com`;

describe('the messages the contact form takes', () => {
  it('counts each visitor address against the limit of the contact form', async () => {
    expect((await send()).status).toBe(200);
    expect(asked).toEqual([{ key: '203.0.113.7' }]);
  });

  it('answers 429 over that limit and sends nothing', async () => {
    allowed = false;
    expect((await send()).status).toBe(429);
    expect(calls).toEqual([]);
  });

  it.each([
    ['is not JSON', 'name=Ada'],
    ['is cut off', '{"name":"Ada"'],
    ['is empty', ''],
    ['is null', 'null'],
    ['is a list', '[{"name":"Ada"}]'],
    ['is a text', '"Hello there"'],
    ['is a number', '7']
  ])('answers 400 and logs nothing when the body %s', async (_, body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, error: 'Invalid request' });
    expect(console.error).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
  });

  it.each(['name', 'email', 'message'])('asks for the %s when it is empty', (field) => refused({ [field]: '' }, 'Missing fields'));

  it.each(['name', 'email', 'message'])('asks for the %s when it holds only blanks', (field) => refused({ [field]: '  ' }, 'Missing fields'));

  it.each([
    ['name', 'a'.repeat(200)],
    ['email', addressOf(320)],
    ['message', 'a'.repeat(5000)]
  ])('takes the longest %s', async (field, value) => {
    expect((await send({ [field]: value })).status).toBe(200);
  });

  it.each([
    ['name', 'a'.repeat(201)],
    ['email', addressOf(321)],
    ['message', 'a'.repeat(5001)]
  ])('refuses a %s one character longer', (field, value) => refused({ [field]: value }, 'Message too long'));

  it('refuses an email that is not an address', () => refused({ email: 'ada.example.com' }, 'Invalid email'));

  it('answers a filled hidden field like a sent message, and sends nothing', async () => {
    const res = await send({ company: 'Acme' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(calls).toEqual([]);
  });
});

describe('the mail the contact form sends', () => {
  it('goes to the mail service as a JSON POST with the API key in its header', async () => {
    await mailOf();
    expect(calls[0].url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(calls[0].method).toBe('POST');
    expect(calls[0].headers).toEqual({ 'api-key': 'test-brevo-key', 'content-type': 'application/json', accept: 'application/json' });
  });

  it('comes from the sender of the site', async () => {
    expect((await mailOf()).sender).toEqual({ name: 'Efolusi', email: 'hi@example.com' });
  });

  it('goes to the mailbox of the site and nowhere else', async () => {
    const mail = await mailOf();
    expect(mail.to).toEqual([{ email: 'inbox@example.com' }]);
    expect(mail).not.toHaveProperty('cc');
    expect(mail).not.toHaveProperty('bcc');
  });

  it('gives the visitor as the reply address, without blanks around it', async () => {
    expect((await mailOf({ email: ' ada@example.com ' })).replyTo).toEqual({ email: 'ada@example.com', name: 'Ada' });
  });

  it.each([
    ['name', 'Ada <b>', '<p>Hello there</p><p>From: Ada &lt;b&gt; &lt;ada@example.com&gt;</p>'],
    ['email', 'ada<b>@example.com', '<p>Hello there</p><p>From: Ada &lt;ada&lt;b&gt;@example.com&gt;</p>'],
    ['message', 'a <b> & "c"', '<p>a &lt;b&gt; &amp; &quot;c&quot;</p><p>From: Ada &lt;ada@example.com&gt;</p>']
  ])('shows the %s in the HTML part as it was typed', async (field, value, html) => {
    expect((await mailOf({ [field]: value })).htmlContent).toBe(html);
  });
});
