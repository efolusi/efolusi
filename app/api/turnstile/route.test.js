import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route.js';

const SECRET = '1x0000000000000000000000000000000AA';
const SITE_KEY = '1x00000000000000000000AA';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function configure({ secret, siteKey, origin = 'https://efolusi.com' }) {
  vi.stubEnv('TURNSTILE_SECRET_KEY', secret ?? '');
  vi.stubEnv('TURNSTILE_SITE_KEY', siteKey ?? '');
  vi.stubEnv('EFOLUSI_EXTERNAL_ORIGIN', origin);
}

describe('GET /api/turnstile', () => {
  it('answers the site key when the gate is on and the site key is set', async () => {
    configure({ secret: SECRET, siteKey: SITE_KEY });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ siteKey: SITE_KEY });
  });

  it('answers null when the gate is off, even with a site key set (no widget without a server check)', async () => {
    configure({ siteKey: SITE_KEY });
    expect(await (await GET()).json()).toEqual({ siteKey: null });
  });

  it('answers null when the secret is set without a site key', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    configure({ secret: SECRET });
    expect(await (await GET()).json()).toEqual({ siteKey: null });
  });

  it('never carries the secret', async () => {
    configure({ secret: SECRET, siteKey: SITE_KEY });
    expect(await (await GET()).text()).not.toContain(SECRET);
  });

  it('is never cached', async () => {
    configure({ secret: SECRET, siteKey: SITE_KEY });
    expect((await GET()).headers.get('cache-control')).toBe('no-store');
    configure({});
    expect((await GET()).headers.get('cache-control')).toBe('no-store');
  });
});
