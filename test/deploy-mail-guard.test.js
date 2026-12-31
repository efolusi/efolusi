import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { mailProblem } from '../scripts/deploy-guard.mjs';

/* A deploy stops when the contact mailbox or sender is not an address, before any traffic moves. */
let dir;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mail-guard-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const secrets = (values) => {
  const file = join(dir, 'worker-secrets.json');
  writeFileSync(file, typeof values === 'string' ? values : JSON.stringify(values));
  return file;
};
const GOOD = { EMAIL_TO: 'inbox@example.com', EMAIL_FROM: 'Efolusi <hi@example.com>' };

describe('the contact addresses in the Worker secrets', () => {
  it.each([
    ['a bare address and a named sender', {}],
    ['a bare sender', { EMAIL_FROM: 'hi@mail.example.co.id' }],
    ['spaces around a value, which the route cuts off', { EMAIL_TO: ' inbox@example.com\n' }],
    ['spaces around the sender', { EMAIL_FROM: ' Efolusi <hi@example.com>\n' }],
    ['spaces inside the brackets of the sender', { EMAIL_FROM: 'Efolusi < hi@example.com >' }]
  ])('pass: %s', (_, more) => {
    expect(mailProblem(secrets({ ...GOOD, ...more }))).toBeNull();
  });

  it.each(['', 'inbox', 'inbox@example', 'a@example.com, b@example.com', 'Inbox <inbox@example.com>', '"inbox@example.com"', 'EMAIL_TO=inbox@example.com x'])('refuse the mailbox "%s"', (value) => {
    expect(mailProblem(secrets({ ...GOOD, EMAIL_TO: value }))).toBe('EMAIL_TO must hold an email address');
  });

  it.each(['my inbox@example.com', 'in<box>@example.com', 'in[box]@example.com', '"inbox"@example.com', 'mailto:inbox@example.com'])('refuse the mailbox "%s" for the part before the @', (value) => {
    expect(mailProblem(secrets({ ...GOOD, EMAIL_TO: value }))).toBe('EMAIL_TO must hold an email address');
  });

  it.each(['inbox@my example.com', 'inbox@example.c', 'inbox@192.0.2.12'])('refuse the mailbox "%s" for its domain', (value) => {
    expect(mailProblem(secrets({ ...GOOD, EMAIL_TO: value }))).toBe('EMAIL_TO must hold an email address');
  });

  it.each([
    ['EMAIL_TO', 'EMAIL_TO=inbox@example.com'],
    ['EMAIL_FROM', 'EMAIL_FROM=hi@example.com'],
    ['EMAIL_FROM', 'Efolusi <EMAIL_FROM=hi@example.com>']
  ])('refuse a settings line pasted into %s: "%s"', (name, value) => {
    expect(mailProblem(secrets({ ...GOOD, [name]: value }))).toBe(`${name} must hold an email address`);
  });

  it.each(['Efolusi <old@example.com> <hi@example.com>', 'Efolusi <hi@example.com> x'])('refuse the sender "%s": one name, then one address', (value) => {
    expect(mailProblem(secrets({ ...GOOD, EMAIL_FROM: value }))).toBe('EMAIL_FROM must hold an email address');
  });

  it.each(['', 'Efolusi', 'Efolusi <hi>', 'Efolusi <hi@example.com'])('refuse the sender "%s"', (value) => {
    expect(mailProblem(secrets({ ...GOOD, EMAIL_FROM: value }))).toBe('EMAIL_FROM must hold an email address');
  });

  it('a file that is not JSON is refused without quoting it', () => {
    expect(mailProblem(secrets('private-value'))).toBe('the Worker secrets file cannot be read (SyntaxError)');
  });

  it('no file, as in a deploy by hand: nothing to check', () => {
    expect(mailProblem(join(dir, 'none.json'))).toBeNull();
  });
});

describe('the guard as the deploy runs it', () => {
  const guard = (values) => {
    mkdirSync(join(dir, 'server-functions/default/.next'), { recursive: true });
    writeFileSync(join(dir, 'server-functions/default/.next/required-server-files.json'), JSON.stringify({ config: { env: { EFOLUSI_RELEASE_FIXTURE: '' } } }));
    secrets(values);
    return spawnSync(process.execPath, ['scripts/deploy-guard.mjs', dir], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8', env: { PATH: process.env.PATH, RUNNER_TEMP: dir } });
  };

  it('stops on a wrong mailbox and prints the name of the setting, never its value', () => {
    const run = guard({ ...GOOD, EMAIL_TO: 'private-value' });
    expect(run.status).toBe(1);
    expect(run.stderr).toBe('Deploy refused: EMAIL_TO must hold an email address.\n');
    expect(run.stdout).toBe('');
  });

  it('lets good addresses through', () => {
    expect(guard(GOOD).status).toBe(0);
  });

  /* The script run from `dir`, on a good build in `folder` under it. */
  const runFrom = (folder, args) => {
    mkdirSync(join(dir, folder, 'server-functions/default/.next'), { recursive: true });
    writeFileSync(join(dir, folder, 'server-functions/default/.next/required-server-files.json'), JSON.stringify({ config: { env: { EFOLUSI_RELEASE_FIXTURE: '' } } }));
    return spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/deploy-guard.mjs', import.meta.url)), ...args], { cwd: dir, encoding: 'utf8', env: { PATH: process.env.PATH } });
  };

  it('lets a good build through by hand, where no RUNNER_TEMP is set', () => {
    expect(runFrom('build', ['build'])).toMatchObject({ status: 0, stderr: '' });
  });

  it('reads the build in .open-next when no folder is named', () => {
    expect(runFrom('.open-next', [])).toMatchObject({ status: 0, stderr: '' });
  });
});
