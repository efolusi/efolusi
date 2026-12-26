import { afterEach, describe, expect, it, vi } from 'vitest';

// These tests run the routes with the flow on, which needs the build flag on too (api/careers/_lib/switch.js).
vi.mock('../app/lib/careers.mjs', async (orig) => {
  const real = await orig();
  return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS };
});

/* Unbound R2 and D1 and missing secrets break nothing: every careers route module, loaded the way the Worker loads
   it, answers 404 with the switch off and a clean refusal (never a crash or a 500) with the switch on, and the cron
   and the webhook do nothing. */

let env = {};
vi.mock('@opennextjs/cloudflare', () => ({ getCloudflareContext: () => ({ env, ctx: {}, cf: {} }) }));
afterEach(() => { vi.restoreAllMocks(); });

const ROUTES = [
  ['auth/login', 'GET', '/api/auth/login?lang=en&role=go-engineer'],
  ['auth/callback', 'GET', '/api/auth/callback?code=c&state=s'],
  ['auth/logout', 'POST', '/api/auth/logout'],
  ['careers/cv', 'POST', '/api/careers/cv'],
  ['careers/apply', 'POST', '/api/careers/apply'],
  ['careers/me', 'GET', '/api/careers/me'],
  ['careers/applications', 'POST', '/api/careers/applications'],
  ['careers/webhook', 'POST', '/api/careers/webhook'],
  ['team/login', 'GET', '/api/team/login'],
  ['team/careers', 'GET', '/api/team/careers'],
  ['team/careers/cv', 'GET', '/api/team/careers/cv?id=a1']
];
const MODULES = {
  'auth/login': () => import('../app/api/auth/login/route.js'),
  'auth/callback': () => import('../app/api/auth/callback/route.js'),
  'auth/logout': () => import('../app/api/auth/logout/route.js'),
  'careers/cv': () => import('../app/api/careers/cv/route.js'),
  'careers/apply': () => import('../app/api/careers/apply/route.js'),
  'careers/me': () => import('../app/api/careers/me/route.js'),
  'careers/applications': () => import('../app/api/careers/applications/route.js'),
  'careers/webhook': () => import('../app/api/careers/webhook/route.js'),
  'team/login': () => import('../app/api/team/login/route.js'),
  'team/careers': () => import('../app/api/team/careers/route.js'),
  'team/careers/cv': () => import('../app/api/team/careers/cv/route.js')
};
const request = (method, path) => new Request(`https://efolusi.com${path}`, {
  method,
  headers: { origin: 'https://efolusi.com', 'content-type': method === 'POST' ? 'application/json' : 'text/plain', 'content-length': '2' },
  ...(method === 'POST' ? { body: '{}' } : {})
});

describe('careers routes with nothing bound', () => {
  it.each(ROUTES)('%s: 404 with the runtime switch off (the webhook: 503, so a sender retries)', async (route, method, path) => {
    env = {};
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const mod = await MODULES[route]();
    const res = await mod[method](request(method, path));
    expect(res.status).toBe(route === 'careers/webhook' ? 503 : 404);
  });

  it.each(ROUTES)('%s: a clean refusal with the switch on but no bindings or secrets', async (route, method, path) => {
    env = { CAREERS_APPLY_ENABLED: 'true' };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const mod = await MODULES[route]();
    const res = await mod[method](request(method, path));
    // logout only clears a cookie, so it answers 204
    expect(route === 'auth/logout' ? [204] : [401, 403, 503]).toContain(res.status);
  });

  it('the cron does nothing without the bindings', async () => {
    const { careersScheduled } = await import('../app/api/careers/_lib/scheduled.js');
    expect(await careersScheduled({}, new Date())).toBeNull();
    expect(await careersScheduled({ CAREERS_APPLY_ENABLED: 'true', CAREERS_CV: {} }, new Date())).toBeNull();
  });
});
