import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { answerProblem, checkForms, expectedAnswers, shownOnPage } from '../scripts/check-forms.mjs';
import { answers, wranglerVars } from '../scripts/page-settings.mjs';
import { rollbackTarget } from '../scripts/rollback-target.mjs';
import { pageSettings } from '../app/lib/page-settings.mjs';
import { pagesToCheck } from '../scripts/check-csp.mjs';
import { deployProblem } from '../scripts/deploy-guard.mjs';

/* The deploy (deploy.yml): the public page settings before the build, the CSP of the build checked before any traffic
   moves, and a rollback to the version that served before when a check after the deploy fails. */
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const SECRET = 'a-secret-value-that-must-not-leave';
const ON = { TURNSTILE_SECRET_KEY: SECRET, TURNSTILE_SITE_KEY: '0x4AAAAAAGa-rHmI08l-qnA7', EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com' };
const NEWS = {
  BREVO_API_KEY: SECRET,
  BREVO_NEWSLETTER_LIST_ID: '7',
  BREVO_NEWSLETTER_TEMPLATE_ID_ID: '8',
  BREVO_NEWSLETTER_TEMPLATE_ID_EN: '9',
  BREVO_NEWSLETTER_REDIRECT_URL: 'https://efolusi.com/newsletter/confirmed',
  EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com'
};

describe('scripts/page-settings.mjs: the public answers the prerendered pages show', () => {
  it('reads the vars of the real wrangler.jsonc, comments and all', () => {
    const vars = wranglerVars(read('wrangler.jsonc'));
    expect(vars.EFOLUSI_EXTERNAL_ORIGIN).toBe('https://efolusi.com');
    expect(vars.TURNSTILE_SITE_KEY).toMatch(/^0x[0-9A-Za-z_-]+$/);
  });

  it('keeps // inside a string and drops comments outside one', () => {
    expect(wranglerVars('{ // a\n "vars": { "A": "https://x//y", /* b */ "B": "c" }, }')).toEqual({ A: 'https://x//y', B: 'c' });
  });

  it('answers as the routes do: the site key only while the check is on, the newsletter only with all its settings', () => {
    expect(answers({})).toEqual({ EFOLUSI_TURNSTILE_SITE_KEY: '', EFOLUSI_NEWSLETTER_OPEN: 'false' });
    expect(answers({ TURNSTILE_SITE_KEY: ON.TURNSTILE_SITE_KEY, EFOLUSI_EXTERNAL_ORIGIN: ON.EFOLUSI_EXTERNAL_ORIGIN })).toEqual({ EFOLUSI_TURNSTILE_SITE_KEY: '', EFOLUSI_NEWSLETTER_OPEN: 'false' });
    expect(answers(ON)).toEqual({ EFOLUSI_TURNSTILE_SITE_KEY: ON.TURNSTILE_SITE_KEY, EFOLUSI_NEWSLETTER_OPEN: 'false' });
    expect(answers({ ...ON, ...NEWS })).toEqual({ EFOLUSI_TURNSTILE_SITE_KEY: ON.TURNSTILE_SITE_KEY, EFOLUSI_NEWSLETTER_OPEN: 'true' });
    expect(answers({ ...NEWS, BREVO_NEWSLETTER_LIST_ID: '' }).EFOLUSI_NEWSLETTER_OPEN).toBe('false');
  });

  it('never prints a secret: only the two answers leave', () => {
    const out = JSON.stringify(answers({ ...ON, ...NEWS }));
    expect(out).not.toContain(SECRET);
    expect(Object.keys(answers({ ...ON, ...NEWS }))).toEqual(['EFOLUSI_TURNSTILE_SITE_KEY', 'EFOLUSI_NEWSLETTER_OPEN']);
  });

  it('stops the build on a value that is not a site key or a yes/no, so nothing else reaches $GITHUB_ENV or a page', () => {
    expect(() => pageSettings({ EFOLUSI_TURNSTILE_SITE_KEY: 'key\nNODE_OPTIONS=--require=x' })).toThrow(/site key/);
    expect(() => pageSettings({ EFOLUSI_TURNSTILE_SITE_KEY: '<script>' })).toThrow(/site key/);
    expect(() => pageSettings({ EFOLUSI_NEWSLETTER_OPEN: 'yes' })).toThrow(/true or false/);
    expect(pageSettings({})).toEqual({ EFOLUSI_TURNSTILE_SITE_KEY: '', EFOLUSI_NEWSLETTER_OPEN: 'false' });
  });
});

describe('scripts/check-forms.mjs: the live contact page and its form routes agree', () => {
  const page = ({ widget, newsletter }) =>
    `<form class="contact">${widget ? '<div class="turnstile" role="group">' : ''}</form>` +
    (newsletter ? '<form class="news" noValidate=""><input name="email"/></form>' : '<form class="news"><input disabled/></form>');

  it('reads what the page shows', () => {
    expect(shownOnPage(page({ widget: true, newsletter: false }))).toEqual({ widget: true, newsletter: false });
    expect(shownOnPage(page({ widget: false, newsletter: true }))).toEqual({ widget: false, newsletter: true });
  });

  it('expects the check to refuse an empty request exactly when the page shows the widget', () => {
    expect(expectedAnswers({ widget: true, newsletter: true })).toEqual({ contact: { status: 403, code: 'turnstile_failed' }, newsletter: { status: 403, code: 'turnstile_failed' } });
    expect(expectedAnswers({ widget: false, newsletter: false })).toEqual({ contact: { status: 400 }, newsletter: { status: 503, code: 'newsletter_closed' } });
  });

  /** A site whose page shows `shown` and whose routes answer as the Worker settings `routes` say. */
  function site(shown, routes) {
    const calls = [];
    const fetchImpl = async (url, init = {}) => {
      calls.push([url, init.method ?? 'GET', init.body]);
      if (url.endsWith('/en/contact')) return new Response(page(shown), { status: 200 });
      const route = url.endsWith('/api/contact') ? 'contact' : 'newsletter';
      if (route === 'newsletter' && !routes.newsletter) return Response.json({ code: 'newsletter_closed' }, { status: 503 });
      if (routes.gate) return Response.json({ code: 'turnstile_failed' }, { status: 403 });
      return Response.json({ error: 'Missing fields' }, { status: 400 });
    };
    return { fetchImpl, calls };
  }

  it('passes when the page and the routes come from the same settings', async () => {
    for (const widget of [true, false]) for (const newsletter of [true, false]) {
      const { fetchImpl } = site({ widget, newsletter }, { gate: widget, newsletter });
      expect(await checkForms({ origin: 'https://efolusi.com', fetchImpl }), `${widget} ${newsletter}`).toEqual([]);
    }
  });

  it('fails when a secret left on the Worker switches the check on behind a page without the widget', async () => {
    const { fetchImpl } = site({ widget: false, newsletter: false }, { gate: true, newsletter: false });
    expect(await checkForms({ origin: 'https://efolusi.com', fetchImpl })).toEqual(['contact: status 403, expected 400 for what the contact page shows']);
  });

  it('fails when the page shows the newsletter form but the route is closed, and the reverse', async () => {
    const closed = site({ widget: false, newsletter: true }, { gate: false, newsletter: false });
    expect(await checkForms({ origin: 'https://efolusi.com', fetchImpl: closed.fetchImpl })).toEqual(['newsletter: status 503, expected 400 for what the contact page shows']);
    const open = site({ widget: false, newsletter: false }, { gate: false, newsletter: true });
    expect(await checkForms({ origin: 'https://efolusi.com', fetchImpl: open.fetchImpl })).toHaveLength(1);
  });

  it('sends each route one empty JSON object and nothing else', async () => {
    const { fetchImpl, calls } = site({ widget: true, newsletter: true }, { gate: true, newsletter: true });
    await checkForms({ origin: 'https://efolusi.com', fetchImpl });
    expect(calls).toEqual([
      ['https://efolusi.com/en/contact', 'GET', undefined],
      ['https://efolusi.com/api/contact', 'POST', '{}'],
      ['https://efolusi.com/api/newsletter', 'POST', '{}']
    ]);
  });

  it('asks a rate-limited route once more after a minute, then judges that answer', async () => {
    let first = true;
    const inner = site({ widget: false, newsletter: false }, { gate: false, newsletter: false }).fetchImpl;
    const fetchImpl = async (url, init) => {
      if (url.endsWith('/api/contact') && first) {
        first = false;
        return Response.json({}, { status: 429 });
      }
      return inner(url, init);
    };
    const waits = [];
    expect(await checkForms({ origin: 'https://efolusi.com', fetchImpl, sleep: async (ms) => waits.push(ms) })).toEqual([]);
    expect(waits).toEqual([61_000]);
  });

  it('names a wrong code', () => {
    expect(answerProblem('contact', { status: 403, code: 'turnstile_failed' }, 403, { code: 'turnstile_unavailable' })).toBe('contact: code turnstile_unavailable, expected turnstile_failed');
  });
});

describe('scripts/rollback-target.mjs: the version to go back to', () => {
  const id = '2b2c6a3e-1f0d-4f6e-9a4b-3c5d7e8f9a0b';

  it('takes the one version that serves all traffic', () => {
    expect(rollbackTarget({ id: 'x', versions: [{ version_id: id, percentage: 100 }] })).toBe(id);
  });

  it('refuses a split rollout, no deployment, and an id that is not a version id', () => {
    expect(() => rollbackTarget({ versions: [{ version_id: id, percentage: 50 }, { version_id: id, percentage: 50 }] })).toThrow(/no single/);
    expect(() => rollbackTarget(null)).toThrow(/no single/);
    expect(() => rollbackTarget({ versions: [{ version_id: `${id}; rm -rf /`, percentage: 100 }] })).toThrow(/no single/);
  });
});

describe('scripts/check-csp.mjs: what it asks of a running site', () => {
  it('reads all 34 pages with status 200, the two 404 pages with 404, and the unknown URLs with 404', () => {
    const pages = pagesToCheck(new URL('../app', import.meta.url).pathname);
    expect(pages.filter(([, status]) => status === 200)).toHaveLength(32);
    expect(pages.filter(([path, status]) => path.endsWith('/not-found') && status === 404)).toHaveLength(2);
    for (const path of ['/en.rsc', '/id.rsc', '/en/about.rsc', '/csp-check-unknown', '/en/csp-check-unknown', '/id/csp-check-unknown']) expect(pages).toContainEqual([path, 404]);
  });
});

describe('deploy.yml: settings before the build, a check before traffic moves, a rollback after a failed check', () => {
  const deploy = read('.github/workflows/deploy.yml');
  const steps = deploy.split(/\n(?= {6}- )/);
  const at = (pattern) => steps.findIndex((step) => pattern.test(step));

  it('works out the page settings with the secrets in that step only, then builds with no secret but the run\'s own token', () => {
    const settings = at(/run: node scripts\/page-settings\.mjs >> "\$GITHUB_ENV"/);
    const build = at(/run: pnpm exec opennextjs-cloudflare build/);
    expect(settings).toBeGreaterThan(at(/run: pnpm test/));
    expect(build).toBe(settings + 1);
    expect(steps[settings]).toContain('TURNSTILE_SECRET_KEY: ${{ secrets.TURNSTILE_SECRET_KEY }}');
    // The build gets exactly two values: this run's GITHUB_TOKEN for the release lookup, and the flag that stops the
    // build when a lookup fails. No secret of the production environment.
    expect(steps[build]).not.toMatch(/secrets\./);
    const env = steps[build].match(/\n {8}env:\n((?: {10}.*\n)+)/)[1].trim().split(/\n\s*/);
    expect(env).toEqual(['GITHUB_TOKEN: ${{ github.token }}', "RELEASE_LOOKUP_REQUIRED: '1'"]);
  });

  it('the package deploy script requires the release lookup too', () => {
    expect(JSON.parse(read('package.json')).scripts.deploy).toMatch(/^RELEASE_LOOKUP_REQUIRED=1 opennextjs-cloudflare build /);
  });

  it('checks the CSP and every status of the built Worker on the runner before the deploy', () => {
    const fill = at(/run: node scripts\/csp-hashes\.mjs/);
    const local = at(/node scripts\/check-csp\.mjs http:\/\/127\.0\.0\.1:8787/);
    expect(local).toBe(fill + 1);
    expect(steps[local]).not.toMatch(/secrets\./);
    expect(local).toBeLessThan(at(/opennextjs-cloudflare deploy/));
  });

  it('notes the serving version before the deploy and rolls back to it when a check after the deploy fails', () => {
    const before = at(/id: before/);
    const deployStep = at(/id: deploy\n/);
    const rollback = at(/wrangler rollback/);
    expect(before).toBeGreaterThan(-1);
    expect(before).toBeLessThan(deployStep);
    for (const check of [/live-check\.mjs/, /check-csp\.mjs https:\/\/efolusi\.com/, /check-forms\.mjs https:\/\/efolusi\.com/]) {
      expect(at(check)).toBeGreaterThan(deployStep);
      expect(at(check)).toBeLessThan(rollback);
    }
    // Also when the deploy step itself failed: it may have moved traffic before it failed. And when the run is cancelled
    // once the deploy step has started: a release no check has passed goes back too. A deploy step that never ran
    // (skipped, or no outcome at all) leaves the serving version alone.
    expect(steps[rollback]).toContain("if: (failure() || cancelled()) && steps.before.outcome == 'success' && contains(fromJSON('[\"success\", \"failure\", \"cancelled\"]'), steps.deploy.outcome)");
    expect(steps[rollback]).toContain('timeout-minutes: 5');
    expect(steps[rollback]).toContain('PREVIOUS_VERSION: ${{ steps.before.outputs.version }}');
    expect(steps[rollback]).toContain('wrangler rollback "$PREVIOUS_VERSION"');
  });

  it('keeps the permissions read-only and adds no action and no secret', () => {
    expect(deploy).toMatch(/\npermissions:\n {2}contents: read\n/);
    expect(deploy.match(/uses: /g)).toHaveLength(2);
    const secrets = new Set([...deploy.matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]));
    expect([...secrets].sort()).toEqual([
      'BREVO_API_KEY', 'BREVO_NEWSLETTER_LIST_ID', 'BREVO_NEWSLETTER_REDIRECT_URL', 'BREVO_NEWSLETTER_TEMPLATE_ID_EN',
      'BREVO_NEWSLETTER_TEMPLATE_ID_ID', 'CLOUDFLARE_API_TOKEN', 'EMAIL_FROM', 'EMAIL_TO', 'TURNSTILE_SECRET_KEY'
    ]);
  });
});

describe('wrangler.jsonc: the Cloudflare account', () => {
  /* The login sees more than one account, and wrangler cannot ask which one when its input is piped (a secret on
     stdin). wrangler takes this value before CLOUDFLARE_ACCOUNT_ID, so deploy.yml's variable must name the same one. */
  it('names the account at the top level', () => {
    expect(read('wrangler.jsonc')).toMatch(/\n {2}"account_id": "cdb162e82ea2e0bdacc7b92103c82495",\n/);
  });
});

describe('the test step: the same in ci.yml and deploy.yml, and capped', () => {
  /* The deploy job of v0.7.1 hung in `pnpm test` for 41 minutes while CI on the same commit passed. CI runs the step the
     deploy runs, on the same checkout (full history, which the sitemap dates read), and the cap fails the step in
     minutes instead of holding a release. */
  const step = (path) => {
    const steps = read(path).split(/\n(?= {6}- )/);
    const found = steps.find((s) => /^ {6}- run: pnpm test$/m.test(s));
    return found?.split('\n').filter((line) => !/^\s*#/.test(line)).join('\n');
  };
  const checkout = (path) => read(path).split(/\n(?= {6}- )/).find((s) => s.includes('uses: actions/checkout@'));

  it('runs the same command with the same cap and no extra environment', () => {
    const deploy = step('.github/workflows/deploy.yml');
    expect(deploy).toMatch(/^ {8}timeout-minutes: 10$/m);
    expect(deploy).not.toMatch(/env:|secrets\./);
    expect(step('.github/workflows/ci.yml')).toBe(deploy);
  });

  it('checks out the full history in both', () => {
    for (const path of ['.github/workflows/ci.yml', '.github/workflows/deploy.yml']) expect(checkout(path), path).toContain('fetch-depth: 0');
  });
});

describe('scripts/deploy-guard.mjs: a build made from a release fixture never deploys', () => {
  const root = new URL('..', import.meta.url).pathname;
  /* A build folder as OpenNext leaves it, holding `env` as next.config recorded it. */
  const built = (env) => {
    const dir = mkdtempSync(join(tmpdir(), 'deploy-guard-'));
    mkdirSync(join(dir, 'server-functions/default/.next'), { recursive: true });
    writeFileSync(join(dir, 'server-functions/default/.next/required-server-files.json'), JSON.stringify({ config: { env } }));
    return dir;
  };
  const guard = (dir) => spawnSync(process.execPath, ['scripts/deploy-guard.mjs', dir], { cwd: root, encoding: 'utf8' });

  it.each([
    ['a fixture build', { EFOLUSI_RELEASE_FIXTURE: 'test/fixtures/releases.json' }, 'from the fixture test/fixtures/releases.json'],
    ['a build that does not say', {}, 'does not say']
  ])('refuses %s', (_, env, reason) => {
    const dir = built(env);
    const run = guard(dir);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('Deploy refused: ');
    expect(run.stderr).toContain(reason);
    rmSync(dir, { recursive: true, force: true });
  });

  it('refuses when there is no build', () => {
    expect(deployProblem(join(tmpdir(), 'no-such-build'))).toContain('cannot be read (ENOENT)');
  });

  it('lets a build that asked GitHub through', () => {
    const dir = built({ EFOLUSI_RELEASE_FIXTURE: '' });
    expect(guard(dir).status).toBe(0);
    rmSync(dir, { recursive: true, force: true });
  });

  it.each([['test/fixtures/releases.json'], ['']])('next.config records the fixture "%s" for the build output', (fixture) => {
    const run = spawnSync(process.execPath, ['--import', 'data:text/javascript,globalThis.fetch=async()=>({ok:true,json:async()=>[]})', '-e', "const c = await import('./next.config.mjs'); process.stdout.write(c.default.env.EFOLUSI_RELEASE_FIXTURE)"], {
      cwd: root,
      encoding: 'utf8',
      env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', GITHUB_SHA: 'a'.repeat(40), ...(fixture ? { RELEASE_FIXTURE: fixture } : {}) }
    });
    expect(run.status).toBe(0);
    expect(run.stdout).toBe(fixture);
  });

  it('runs right before the deploy, in the package script and in the workflow', () => {
    expect(JSON.parse(read('package.json')).scripts.deploy).toContain('&& node scripts/deploy-guard.mjs && opennextjs-cloudflare deploy');
    const steps = read('.github/workflows/deploy.yml').split(/\n(?= {6}- )/);
    const deploy = steps.findIndex((step) => /opennextjs-cloudflare deploy --/.test(step));
    expect(steps[deploy - 1]).toMatch(/- run: node scripts\/deploy-guard\.mjs\s*$/);
  });
});
