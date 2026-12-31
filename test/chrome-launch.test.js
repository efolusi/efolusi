import { readdirSync, readFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

import { chromeLaunch } from './browser/chrome.js';

const FOLDER = 'test/browser';
// Subfolders too, as vitest.browser.config.mjs reads them.
const browserFiles = readdirSync(FOLDER, { recursive: true }).map((name) => name.split(sep).join('/')).filter((name) => /\.[cm]?[jt]sx?$/.test(name));
const browserTests = browserFiles.filter((name) => name.endsWith('.e2e.js'));
const OTHER_LAUNCHER = /(?:\bfrom|\bimport|\brequire)\s*\(?\s*['"](?:puppeteer|puppeteer-core|playwright|playwright-core|@playwright\/test|chrome-launcher)(?:\/[^'"]*)?['"]/;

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
    const helper = relative(dirname(join(FOLDER, name)), join(FOLDER, 'chrome.js')).split(sep).join('/');
    const from = /^import \{[^}]*\bChrome\b[^}]*\} from '([^']+)';$/m.exec(source)?.[1];
    expect(from).toBe(helper.startsWith('.') ? helper : `./${helper}`);
    const starts = source.match(/Chrome\.start\([^)]*\)/g) ?? [];
    expect(starts.length).toBeGreaterThan(0);
    expect(starts.filter((call) => call !== 'Chrome.start()')).toEqual([]);
  });

  // chrome.js starts the browser; chrome-child.js starts a second Node process that holds one (chrome-stop.e2e.js)
  it.each(browserFiles.filter((name) => !['chrome.js', 'chrome-child.js'].includes(name)))('%s starts no process of its own', (name) => {
    expect(readFileSync(`${FOLDER}/${name}`, 'utf8')).not.toMatch(/child_process/);
  });

  it.each(browserFiles.filter((name) => name !== 'chrome.js'))('%s imports no other browser launcher', (name) => {
    expect(readFileSync(`${FOLDER}/${name}`, 'utf8')).not.toMatch(OTHER_LAUNCHER);
  });
});
