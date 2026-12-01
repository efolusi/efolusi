import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { publicSiteKey, turnstileGate, verifyTurnstile } from './turnstile.js';

/* Cloudflare's documented test keys. None of these is a real secret.
   https://developers.cloudflare.com/turnstile/troubleshooting/testing/ */
const SECRET_PASS = '1x0000000000000000000000000000000AA';
const SECRET_FAIL = '2x0000000000000000000000000000000AA';
const SECRET_SPENT = '3x0000000000000000000000000000000AA';
const SITE_KEY_PASS = '1x00000000000000000000AA';

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';

/* A fake siteverify that answers the way Cloudflare does for each test secret. It records every call.
   Its pass answer (the action and hostname of the request) stands for the pass of a real widget on this
   site. It is NOT the literal answer to the documented test keys: Cloudflare's test secrets answer
   hostname "example.com" and no action, so with them our action and hostname checks refuse. */
function fakeSiteverify({ action = 'contact', hostname = 'efolusi.com' } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init, params: new URLSearchParams(init.body) });
    const secret = new URLSearchParams(init.body).get('secret');
    let body;
    if (secret === SECRET_PASS) body = { success: true, 'error-codes': [], challenge_ts: '2026-12-01T10:00:00Z', hostname, action };
    else if (secret === SECRET_SPENT) body = { success: false, 'error-codes': ['timeout-or-duplicate'] };
    else body = { success: false, 'error-codes': ['invalid-input-response'] };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return { fetchImpl, calls };
}

const verify = (overrides = {}) =>
  verifyTurnstile({ secret: SECRET_PASS, token: TOKEN, action: 'contact', hostnames: ['efolusi.com'], ...overrides });

let consoleSpies = [];
function spyOnConsole() {
  consoleSpies = ['log', 'info', 'warn', 'error', 'debug'].map((name) => vi.spyOn(console, name).mockImplementation(() => {}));
  return () => consoleSpies.flatMap((spy) => spy.mock.calls.flat().map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg))));
}

// The helper logs its refusals; keep the test output clean. Tests that read the log spy again.
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('verifyTurnstile', () => {
  it('passes a valid token for the expected action and hostname', async () => {
    const { fetchImpl } = fakeSiteverify();
    expect(await verify({ fetchImpl })).toEqual({ ok: true });
  });

  it('posts secret, response and remoteip as a form to the siteverify address', async () => {
    const { fetchImpl, calls } = fakeSiteverify();
    await verify({ fetchImpl, remoteIp: '192.0.2.9' });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(SITEVERIFY);
    expect(calls[0].init.method).toBe('POST');
    expect(new Headers(calls[0].init.headers).get('content-type')).toBe('application/x-www-form-urlencoded');
    expect(Object.fromEntries(calls[0].params)).toEqual({ secret: SECRET_PASS, response: TOKEN, remoteip: '192.0.2.9' });
    expect(calls[0].init.signal).toBeInstanceOf(AbortSignal);
  });

  it('leaves remoteip out when the caller address is unknown', async () => {
    const { fetchImpl, calls } = fakeSiteverify();
    await verify({ fetchImpl });
    expect(calls[0].params.has('remoteip')).toBe(false);
  });

  it('refuses a token Cloudflare rejects', async () => {
    const { fetchImpl } = fakeSiteverify();
    expect(await verify({ fetchImpl, secret: SECRET_FAIL })).toEqual({ ok: false, code: 'turnstile_failed' });
  });

  it('refuses a replayed token (success false, timeout-or-duplicate)', async () => {
    const { fetchImpl } = fakeSiteverify();
    expect(await verify({ fetchImpl, secret: SECRET_SPENT })).toEqual({ ok: false, code: 'turnstile_failed' });
  });

  it('refuses a token minted for another action', async () => {
    const { fetchImpl } = fakeSiteverify({ action: 'newsletter' });
    expect(await verify({ fetchImpl, action: 'contact' })).toEqual({ ok: false, code: 'turnstile_failed' });
  });

  it('refuses a token that carries no action', async () => {
    const fetchImpl = async () => Response.json({ success: true, hostname: 'efolusi.com' });
    expect(await verify({ fetchImpl })).toEqual({ ok: false, code: 'turnstile_failed' });
  });

  it('refuses a token solved on another hostname', async () => {
    const { fetchImpl } = fakeSiteverify({ hostname: 'evil.example' });
    expect(await verify({ fetchImpl })).toEqual({ ok: false, code: 'turnstile_failed' });
  });

  it('compares the hostname without regard to case', async () => {
    const { fetchImpl } = fakeSiteverify({ hostname: 'EFOLUSI.com' });
    expect(await verify({ fetchImpl })).toEqual({ ok: true });
  });

  it('refuses when the list of expected hostnames is empty', async () => {
    const { fetchImpl } = fakeSiteverify();
    expect(await verify({ fetchImpl, hostnames: [] })).toEqual({ ok: false, code: 'turnstile_failed' });
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an empty string', ''],
    ['a number', 12345],
    ['an object', { token: TOKEN }],
    ['an array', [TOKEN]],
    ['2049 characters', 'x'.repeat(2049)]
  ])('refuses %s as a token and makes no network call', async (_label, token) => {
    const fetchImpl = vi.fn();
    expect(await verify({ fetchImpl, token })).toEqual({ ok: false, code: 'turnstile_failed' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('accepts a token of exactly 2048 characters', async () => {
    const { fetchImpl, calls } = fakeSiteverify();
    expect(await verify({ fetchImpl, token: 'x'.repeat(2048) })).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
  });

  it('answers unavailable, without a call, when there is no secret', async () => {
    const fetchImpl = vi.fn();
    expect(await verify({ fetchImpl, secret: '' })).toEqual({ ok: false, code: 'turnstile_unavailable' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('answers unavailable when the network call throws', async () => {
    const fetchImpl = async () => {
      throw new TypeError('network down');
    };
    expect(await verify({ fetchImpl })).toEqual({ ok: false, code: 'turnstile_unavailable' });
  });

  it('answers unavailable when siteverify does not answer in time', async () => {
    const fetchImpl = (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(init.signal.reason));
      });
    expect(await verify({ fetchImpl, timeoutMs: 20 })).toEqual({ ok: false, code: 'turnstile_unavailable' });
  });

  it('answers unavailable on a non-OK status', async () => {
    // The body would pass if the status were not looked at, so only the status check can refuse it.
    const fetchImpl = async () =>
      new Response(JSON.stringify({ success: true, action: 'contact', hostname: 'efolusi.com' }), { status: 502 });
    expect(await verify({ fetchImpl })).toEqual({ ok: false, code: 'turnstile_unavailable' });
  });

  it('answers unavailable when the answer is not JSON', async () => {
    const fetchImpl = async () => new Response('<html>oops</html>', { status: 200 });
    expect(await verify({ fetchImpl })).toEqual({ ok: false, code: 'turnstile_unavailable' });
  });

  it.each(['internal-error', 'invalid-input-secret', 'missing-input-secret'])(
    'answers unavailable for the server-side error code %s, which no visitor can fix',
    async (code) => {
      const fetchImpl = async () => Response.json({ success: false, 'error-codes': [code] });
      expect(await verify({ fetchImpl })).toEqual({ ok: false, code: 'turnstile_unavailable' });
    }
  );

  it('refuses an answer that says success without the boolean true', async () => {
    for (const success of ['true', 1, 'yes', undefined]) {
      const fetchImpl = async () => Response.json({ success, action: 'contact', hostname: 'efolusi.com' });
      expect(await verify({ fetchImpl }), String(success)).toEqual({ ok: false, code: 'turnstile_failed' });
    }
  });

  it('never prints the token or the secret, only error codes', async () => {
    const printed = spyOnConsole();
    for (const secret of [SECRET_PASS, SECRET_FAIL, SECRET_SPENT]) {
      await verify({ secret, token: TOKEN, fetchImpl: fakeSiteverify().fetchImpl });
    }
    await verify({
      fetchImpl: async () => {
        throw new Error(`boom ${TOKEN} ${SECRET_PASS}`);
      }
    });
    await verify({ fetchImpl: async () => new Response('not json', { status: 200 }) });
    await verify({ fetchImpl: async () => new Response('no', { status: 500 }) });
    const lines = printed();
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line).not.toContain(TOKEN);
      expect(line).not.toContain(SECRET_PASS);
      expect(line).not.toContain(SECRET_FAIL);
      expect(line).not.toContain(SECRET_SPENT);
    }
    expect(lines.join('\n')).toContain('timeout-or-duplicate');
  });
});

/* The gate reads the environment and the request. */
function gateReq({ headers = {}, url = 'https://efolusi.com/api/contact' } = {}) {
  return { url, headers: new Headers(headers), json: vi.fn() };
}

const ENV_ON = {
  TURNSTILE_SECRET_KEY: SECRET_PASS,
  TURNSTILE_SITE_KEY: SITE_KEY_PASS,
  EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com'
};

describe('turnstileGate: the roll-out switch', () => {
  it.each([
    ['unset', {}],
    ['empty', { TURNSTILE_SECRET_KEY: '' }],
    ['blank', { TURNSTILE_SECRET_KEY: '   ' }]
  ])('is off when the secret is %s: it continues without a token and without a call', async (_label, extra) => {
    const fetchImpl = vi.fn();
    const response = await turnstileGate(gateReq(), 'contact', {
      env: { TURNSTILE_SITE_KEY: SITE_KEY_PASS, EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com', ...extra },
      fetchImpl
    });
    expect(response).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('is off when nothing at all is configured', async () => {
    expect(await turnstileGate(gateReq(), 'contact', { env: {}, fetchImpl: vi.fn() })).toBeNull();
  });

  it('is on when the secret is set: a request with no token is refused with 403 and no call', async () => {
    const fetchImpl = vi.fn();
    const response = await turnstileGate(gateReq(), 'contact', { env: ENV_ON, fetchImpl });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      ok: false,
      error: expect.any(String),
      code: 'turnstile_failed'
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('is on when the secret is set: a good token continues', async () => {
    const { fetchImpl, calls } = fakeSiteverify({ action: 'contact' });
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN, 'cf-connecting-ip': '198.51.100.4' } }), 'contact', {
      env: ENV_ON,
      fetchImpl
    });
    expect(response).toBeNull();
    expect(calls).toHaveLength(1);
    expect(Object.fromEntries(calls[0].params)).toEqual({ secret: SECRET_PASS, response: TOKEN, remoteip: '198.51.100.4' });
  });

  it('trims the token header and the secret', async () => {
    const { fetchImpl, calls } = fakeSiteverify({ action: 'contact' });
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN } }), 'contact', {
      env: { ...ENV_ON, TURNSTILE_SECRET_KEY: `  ${SECRET_PASS}  ` },
      fetchImpl
    });
    expect(response).toBeNull();
    expect(calls[0].params.get('secret')).toBe(SECRET_PASS);
  });

  it('refuses a token Cloudflare rejects with 403', async () => {
    const { fetchImpl } = fakeSiteverify();
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN } }), 'contact', {
      env: { ...ENV_ON, TURNSTILE_SECRET_KEY: SECRET_FAIL },
      fetchImpl
    });
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe('turnstile_failed');
  });

  it('refuses a replayed token with 403', async () => {
    const { fetchImpl } = fakeSiteverify();
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN } }), 'contact', {
      env: { ...ENV_ON, TURNSTILE_SECRET_KEY: SECRET_SPENT },
      fetchImpl
    });
    expect(response.status).toBe(403);
  });

  it('checks the action name it is given: a contact token does not open the newsletter', async () => {
    const { fetchImpl } = fakeSiteverify({ action: 'contact' });
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN } }), 'newsletter', { env: ENV_ON, fetchImpl });
    expect(response.status).toBe(403);
  });

  it('expects the hostname of EFOLUSI_EXTERNAL_ORIGIN, not the one in the request URL', async () => {
    const wrong = fakeSiteverify({ hostname: 'attacker.example' });
    const response = await turnstileGate(
      gateReq({ headers: { 'x-turnstile-token': TOKEN }, url: 'https://attacker.example/api/contact' }),
      'contact',
      { env: ENV_ON, fetchImpl: wrong.fetchImpl }
    );
    expect(response.status).toBe(403);
  });

  it('refuses with 503 when siteverify is down', async () => {
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN } }), 'contact', {
      env: ENV_ON,
      fetchImpl: async () => {
        throw new TypeError('network down');
      }
    });
    expect(response.status).toBe(503);
    expect((await response.json()).code).toBe('turnstile_unavailable');
  });

  it('fails closed when the secret is set without a site key: every request is refused, with a plain config line', async () => {
    const printed = spyOnConsole();
    const { fetchImpl } = fakeSiteverify({ action: 'contact' });
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN } }), 'contact', {
      env: { ...ENV_ON, TURNSTILE_SITE_KEY: '  ' },
      fetchImpl
    });
    expect(response.status).toBe(503);
    expect((await response.json()).code).toBe('turnstile_unavailable');
    const lines = printed();
    expect(lines.join('\n')).toContain('TURNSTILE_SITE_KEY');
    expect(lines.join('\n')).not.toContain(SECRET_PASS);
    expect(lines.join('\n')).not.toContain(SITE_KEY_PASS);
  });

  it.each([
    ['unset', undefined],
    ['blank', ' '],
    ['not a URL', 'efolusi.com']
  ])('fails closed when EFOLUSI_EXTERNAL_ORIGIN is %s while the gate is on', async (_label, origin) => {
    const printed = spyOnConsole();
    const { fetchImpl } = fakeSiteverify({ action: 'contact' });
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN } }), 'contact', {
      env: { ...ENV_ON, EFOLUSI_EXTERNAL_ORIGIN: origin },
      fetchImpl
    });
    expect(response.status).toBe(503);
    expect(printed().join('\n')).toContain('EFOLUSI_EXTERNAL_ORIGIN');
  });

  it('reads process.env when no environment is passed', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', SECRET_PASS);
    vi.stubEnv('TURNSTILE_SITE_KEY', SITE_KEY_PASS);
    vi.stubEnv('EFOLUSI_EXTERNAL_ORIGIN', 'https://efolusi.com');
    const response = await turnstileGate(gateReq(), 'contact', { fetchImpl: vi.fn() });
    expect(response.status).toBe(403);
  });

  it('never prints the token or the secret, in any outcome', async () => {
    const printed = spyOnConsole();
    const headers = { 'x-turnstile-token': TOKEN };
    for (const secret of [SECRET_PASS, SECRET_FAIL, SECRET_SPENT]) {
      await turnstileGate(gateReq({ headers }), 'contact', { env: { ...ENV_ON, TURNSTILE_SECRET_KEY: secret }, fetchImpl: fakeSiteverify().fetchImpl });
    }
    await turnstileGate(gateReq({ headers }), 'contact', {
      env: ENV_ON,
      fetchImpl: async () => {
        throw new Error(`boom ${TOKEN}`);
      }
    });
    await turnstileGate(gateReq({ headers }), 'contact', { env: { ...ENV_ON, TURNSTILE_SITE_KEY: '' }, fetchImpl: vi.fn() });
    for (const line of printed()) {
      expect(line).not.toContain(TOKEN);
      expect(line).not.toContain(SECRET_PASS);
      expect(line).not.toContain(SECRET_FAIL);
      expect(line).not.toContain(SECRET_SPENT);
    }
  });

  it('puts no secret, no token and no site key in the refusal body', async () => {
    const response = await turnstileGate(gateReq({ headers: { 'x-turnstile-token': TOKEN } }), 'contact', {
      env: { ...ENV_ON, TURNSTILE_SECRET_KEY: SECRET_FAIL },
      fetchImpl: fakeSiteverify().fetchImpl
    });
    const text = await response.text();
    expect(text).not.toContain(TOKEN);
    expect(text).not.toContain(SECRET_FAIL);
    expect(text).not.toContain(SITE_KEY_PASS);
  });
});

describe('publicSiteKey: what GET /api/turnstile may say', () => {
  it('is the site key when the gate is on and the site key is set', () => {
    expect(publicSiteKey(ENV_ON)).toBe(SITE_KEY_PASS);
  });

  it('is null when the gate is off, even with a site key set', () => {
    expect(publicSiteKey({ TURNSTILE_SITE_KEY: SITE_KEY_PASS, EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com' })).toBeNull();
    expect(publicSiteKey({ ...ENV_ON, TURNSTILE_SECRET_KEY: ' ' })).toBeNull();
  });

  it('is null, with a config line, when the secret is set without a site key', () => {
    const printed = spyOnConsole();
    expect(publicSiteKey({ ...ENV_ON, TURNSTILE_SITE_KEY: '' })).toBeNull();
    expect(printed().join('\n')).toContain('TURNSTILE_SITE_KEY');
  });

  it('is null when the expected origin is missing, so no widget shows that the server would refuse', () => {
    const printed = spyOnConsole();
    expect(publicSiteKey({ ...ENV_ON, EFOLUSI_EXTERNAL_ORIGIN: undefined })).toBeNull();
    expect(printed().join('\n')).toContain('EFOLUSI_EXTERNAL_ORIGIN');
  });
});
