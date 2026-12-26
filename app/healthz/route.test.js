import { afterEach, describe, expect, it, vi } from 'vitest';

const SHA = '0123456789abcdef0123456789abcdef01234567';

// The sha is read when the module loads, as the build inlines it, so each load comes after the stub.
async function load() {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_RELEASE_SHA', SHA);
  return import('./route.js');
}

afterEach(() => vi.unstubAllEnvs());

describe('GET /healthz', () => {
  it('answers JSON that says the site is up and which release it is', async () => {
    const res = (await load()).GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^application\/json/);
    expect(await res.json()).toEqual({ ok: true, release: SHA });
  });

  it('is never cached and never indexed, and is rendered on each request', async () => {
    const { GET, dynamic } = await load();
    const res = GET();
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
    expect(dynamic).toBe('force-dynamic');
  });
});
