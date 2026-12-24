import { userInfo } from 'node:os';
import { describe, expect, it } from 'vitest';

import { chromeLaunch } from './browser/chrome.js';

/* A scripted Chrome on macOS can show a "Keychain Not Found" window on the screen. The browser tests start it with a
   mock keychain and plain password storage, the real home folder, and only the profile in the run's own folder. */
describe('the headless Chrome of the browser tests', () => {
  it('uses a mock keychain, plain password storage and the given profile folder, headless', () => {
    const { args } = chromeLaunch('/tmp/run-profile');
    expect(args).toEqual(expect.arrayContaining(['--headless=new', '--use-mock-keychain', '--password-store=basic', '--user-data-dir=/tmp/run-profile']));
    expect(args.filter((a) => a.startsWith('--user-data-dir='))).toHaveLength(1);
  });

  it('keeps the real home folder, also when HOME was changed', () => {
    const { env } = chromeLaunch('/tmp/run-profile', { HOME: '/tmp/elsewhere', PATH: '/usr/bin' });
    expect(env.HOME).toBe(userInfo().homedir);
    expect(env.HOME).not.toBe('/tmp/elsewhere');
    expect(env.PATH).toBe('/usr/bin');
  });
});
