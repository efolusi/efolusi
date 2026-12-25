import { afterEach, describe, expect, it, vi } from 'vitest';
import { careersTurnstile } from './checks.js';
import { handleMe } from '../me/route.js';

// These tests run the routes with the flow on, which needs the build flag on too (api/careers/_lib/switch.js).
vi.mock('../../../lib/careers.mjs', async (orig) => {
  const real = await orig();
  return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS };
});

afterEach(() => vi.restoreAllMocks());
const req = () => new Request('https://efolusi.com/api/careers/cv', { method: 'POST' });

describe('careersTurnstile: required while the flow is on', () => {
  it('refuses with 503 and logs when TURNSTILE_SECRET_KEY is missing, without calling the check', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    let called = 0;
    const res = await careersTurnstile(req(), { TURNSTILE_SECRET_KEY: ' ' }, async () => { called += 1; return null; });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: 'turnstile_unavailable' });
    expect(called).toBe(0);
    expect(log.mock.calls.join(' ')).toContain('TURNSTILE_SECRET_KEY');
  });
  it('runs the shared check, for the action careers, when the secret is set', async () => {
    const seen = [];
    const refused = new Response('{}', { status: 403 });
    expect(await careersTurnstile(req(), { TURNSTILE_SECRET_KEY: 'x' }, async (r, action) => { seen.push(action); return refused; })).toBe(refused);
    expect(await careersTurnstile(req(), { TURNSTILE_SECRET_KEY: 'x' }, async () => null)).toBeNull();
    expect(seen).toEqual(['careers']);
  });
});

describe('GET /api/careers/me: a light rate limit', () => {
  const deps = (over) => ({ env: { CAREERS_APPLY_ENABLED: 'true', CAREERS_CV: {} }, getSession: async () => null, readLimit: async () => true, store: { listFor: async () => [] }, ...over });
  it('answers 429 when the read limit says no, before reading the store', async () => {
    let reads = 0;
    const res = await handleMe(new Request('https://efolusi.com/api/careers/me'), deps({ readLimit: async () => false, getSession: async () => ({ sub: 'a' }), store: { listFor: async () => { reads += 1; return []; } } }));
    expect(res.status).toBe(429);
    expect(reads).toBe(0);
  });
  it('keys the limit by account when signed in, by address when not', async () => {
    const keys = [];
    const readLimit = async (r, key) => { keys.push(key); return true; };
    await handleMe(new Request('https://efolusi.com/api/careers/me', { headers: { 'cf-connecting-ip': '1.2.3.4' } }), deps({ readLimit }));
    await handleMe(new Request('https://efolusi.com/api/careers/me'), deps({ readLimit, getSession: async () => ({ sub: 'user-a', emailVerified: true }) }));
    expect(keys).toEqual(['ip:1.2.3.4', 'sub:user-a']);
  });
});
