import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route.js';

describe('newsletter fail-closed ownership boundary', () => {
  const originalBypass = process.env.ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT;
  afterEach(() => {
    if (originalBypass === undefined) delete process.env.ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT;
    else process.env.ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT = originalBypass;
    vi.restoreAllMocks();
  });

  it('returns 503 without reading or forwarding form data when DOI is unconfigured', async () => {
    process.env.ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT = 'true';
    const provider = vi.fn(); vi.stubGlobal('fetch', provider);
    const json = vi.fn(async () => ({ email: 'target@example.com' }));
    const response = await POST({ url: 'https://efolusi.example/api/newsletter', headers: new Headers(), json });
    expect(response.status).toBe(503);
    expect(json).not.toHaveBeenCalled();
    expect(provider).not.toHaveBeenCalled();
  });

  it('still rejects cross-origin requests before the disabled mutation boundary', async () => {
    process.env.ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT = 'true';
    const response = await POST({ url: 'https://efolusi.example/api/newsletter', headers: new Headers({ origin: 'https://evil.example' }) });
    expect(response.status).toBe(403);
  });

  describe('behind the Turnstile gate', () => {
    const SECRET_PASS = '1x0000000000000000000000000000000AA';
    const SECRET_FAIL = '2x0000000000000000000000000000000AA';
    const SITE_KEY = '1x00000000000000000000AA';
    const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
    const TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';

    afterEach(() => {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    });

    function stubGate(secret) {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      process.env.ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT = 'true';
      vi.stubEnv('TURNSTILE_SECRET_KEY', secret);
      vi.stubEnv('TURNSTILE_SITE_KEY', SITE_KEY);
      vi.stubEnv('EFOLUSI_EXTERNAL_ORIGIN', 'https://efolusi.com');
      const calls = [];
      vi.stubGlobal('fetch', async (url, init) => {
        calls.push(url);
        if (url !== SITEVERIFY) throw new Error(`unexpected fetch ${url}`);
        const given = new URLSearchParams(init.body).get('secret');
        return Response.json(
          given === SECRET_PASS
            ? { success: true, hostname: 'efolusi.com', action: 'newsletter', 'error-codes': [] }
            : { success: false, 'error-codes': ['invalid-input-response'] }
        );
      });
      return calls;
    }

    const post = (headers = {}) => {
      const json = vi.fn(async () => ({ email: 'target@example.com' }));
      return { json, response: POST({ url: 'https://efolusi.com/api/newsletter', headers: new Headers(headers), json }) };
    };

    it('refuses a request with no token with 403, before the 503, and reads no body', async () => {
      const calls = stubGate(SECRET_PASS);
      const { json, response } = post();
      const res = await response;
      expect(res.status).toBe(403);
      expect((await res.json()).code).toBe('turnstile_failed');
      expect(json).not.toHaveBeenCalled();
      expect(calls).toHaveLength(0);
    });

    it('refuses a rejected token with 403', async () => {
      stubGate(SECRET_FAIL);
      expect((await post({ 'x-turnstile-token': TOKEN }).response).status).toBe(403);
    });

    it('lets a good token through to the disabled-subscription answer (503) and still reads no body', async () => {
      const calls = stubGate(SECRET_PASS);
      const { json, response } = post({ 'x-turnstile-token': TOKEN });
      const res = await response;
      expect(res.status).toBe(503);
      expect((await res.json()).code).toBeUndefined();
      expect(calls).toEqual([SITEVERIFY]);
      expect(json).not.toHaveBeenCalled();
    });

    it('answers a cross-origin request with 403 Forbidden before the gate asks siteverify', async () => {
      const calls = stubGate(SECRET_PASS);
      const res = await POST({ url: 'https://efolusi.com/api/newsletter', headers: new Headers({ origin: 'https://evil.example', 'x-turnstile-token': TOKEN }) });
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ ok: false, error: 'Forbidden' });
      expect(calls).toHaveLength(0);
    });
  });
});
