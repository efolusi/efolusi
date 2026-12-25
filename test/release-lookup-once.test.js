import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/* One build asks GitHub once per repository. Next evaluates next.config.mjs in several processes of one build; with
   eleven repositories and four evaluations a build spent 44 of the 60 calls an hour GitHub allows without a token, so
   a second build in the same hour showed every product as "Coming soon". Here the config runs in a child process as
   Next runs it, with fetch replaced by a counter; a second child gets the first one's environment. */
const root = new URL('..', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'release-lookup-'));
const stub = join(dir, 'stub.mjs');
writeFileSync(stub, `globalThis.__calls = 0;
globalThis.fetch = async (url) => { globalThis.__calls += 1; return { ok: true, status: 200, json: async () => [{ tag_name: 'v1.2.3' }] }; };
process.on('exit', () => process.stdout.write(JSON.stringify({ calls: globalThis.__calls, read: process.env.EFOLUSI_RELEASES_READ ?? null })));`);

function evaluate(env) {
  const out = execFileSync(process.execPath, ['--import', stub, '-e', "await import('./next.config.mjs')"], {
    cwd: root,
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', GITHUB_SHA: 'a'.repeat(40), ...env }
  });
  return JSON.parse(out.trim().split('\n').pop());
}

describe('the release lookup runs once per build', () => {
  it('the first evaluation asks once per repository and hands the answer on through the environment', () => {
    const first = evaluate({});
    expect(first.calls).toBe(11);
    expect(JSON.parse(first.read).komando).toBe('v1.2.3');
  });

  it('a later evaluation of the same build asks nothing and uses that answer', () => {
    const read = JSON.stringify({ komando: 'v9.9.9' });
    expect(evaluate({ EFOLUSI_RELEASES_READ: read })).toEqual({ calls: 0, read });
  });
});

/* The build as the deploy runs it: GITHUB_TOKEN set, RELEASE_LOOKUP_REQUIRED=1. Here every lookup is refused with a
   rate-limit answer; the config must stop with the status in its error and the token nowhere in its output. */
const failing = join(dir, 'failing.mjs');
writeFileSync(failing, `globalThis.fetch = async (url, init) => {
  if (!init.headers.Authorization) throw new Error('no Authorization header');
  return { ok: false, status: 403, headers: new Headers({ 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1798300000' }), json: async () => ({}) };
};`);
const TOKEN = 'ghs_TESTTOKENMARKER0123456789';

function build(env) {
  const run = spawnSync(process.execPath, ['--import', failing, '-e', "await import('./next.config.mjs')"], {
    cwd: root,
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'production', GITHUB_SHA: 'a'.repeat(40), GITHUB_TOKEN: TOKEN, ...env }
  });
  return { code: run.status, out: `${run.stdout}${run.stderr}` };
}

describe('a failed release lookup in a deploy build', () => {
  it('stops the build, names each repo with its status and rate-limit headers, and never prints the token', () => {
    const { code, out } = build({ RELEASE_LOOKUP_REQUIRED: '1' });
    expect(code).not.toBe(0);
    expect(out).toContain('Release lookup failed for');
    expect(out).toContain('komando (HTTP 403, x-ratelimit-remaining 0, x-ratelimit-reset 1798300000)');
    expect(out).not.toContain(TOKEN);
  });

  it('only warns in any other build, and the warning has no token either', () => {
    const { code, out } = build({});
    expect(code).toBe(0);
    expect(out).toContain('WARNING: release lookup failed for');
    expect(out).not.toContain(TOKEN);
  });
});
