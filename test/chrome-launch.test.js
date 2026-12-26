import { readdirSync, readFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { describe, expect, it } from 'vitest';

import { chromeLaunch } from './browser/chrome.js';

const FOLDER = 'test/browser';
const browserTests = readdirSync(FOLDER).filter((name) => name.endsWith('.e2e.js'));

/* A scripted Chrome on macOS can show a "Keychain Not Found" window on the screen. The browser tests start it with a
   mock keychain and plain password storage, the real home folder, and only the profile in the run's own folder. */
describe('the headless Chrome of the browser tests', () => {
  it('uses a mock keychain, plain password storage and the given profile folder, headless', () => {
    const { args } = chromeLaunch('/tmp/run-profile');
    expect(args).toEqual(expect.arrayContaining(['--headless=new', '--use-mock-keychain', '--password-store=basic', '--user-data-dir=/tmp/run-profile']));
    expect(args.filter((a) => a.startsWith('--user-data-dir='))).toHaveLength(1);
  });

  it('hides scrollbars by a launch flag, so no page gets test CSS for it', () => {
    expect(chromeLaunch('/tmp/run-profile').args).toContain('--hide-scrollbars');
  });

  it('keeps the real home folder, also when HOME was changed', () => {
    const { env } = chromeLaunch('/tmp/run-profile', { HOME: '/tmp/elsewhere', PATH: '/usr/bin' });
    expect(env.HOME).toBe(userInfo().homedir);
    expect(env.HOME).not.toBe('/tmp/elsewhere');
    expect(env.PATH).toBe('/usr/bin');
  });
});

/* One launch helper for every browser test, in a pull request and on main: a test that starts its own browser, or adds
   flags of its own, would draw the page differently from the rest. */
describe('every browser test', () => {
  it('is found', () => {
    expect(browserTests.length).toBeGreaterThan(0);
  });

  it.each(browserTests)('%s starts Chrome through chrome.js, with no flags of its own', (name) => {
    const source = readFileSync(`${FOLDER}/${name}`, 'utf8');
    expect(source).toMatch(/^import \{[^}]*\bChrome\b[^}]*\} from '\.\/chrome\.js';$/m);
    const starts = source.match(/Chrome\.start\([^)]*\)/g) ?? [];
    expect(starts.length).toBeGreaterThan(0);
    expect(starts.filter((call) => call !== 'Chrome.start()')).toEqual([]);
    expect(source).not.toMatch(/child_process|puppeteer|playwright/);
  });
});
