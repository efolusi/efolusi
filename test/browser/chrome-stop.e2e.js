import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import { browserHolder, processesNaming } from './chrome-child.js';
import { Chrome } from './chrome.js';

// No browser may outlive the test run that started it, nor leave its profile in the temp folder.
const gone = (profile) =>
  vi.waitFor(
    () => {
      expect(processesNaming(profile)).toEqual([]);
      expect(existsSync(profile)).toBe(false);
    },
    { timeout: 10_000, interval: 200 }
  );

describe('the browser of a test run', () => {
  it('is gone, with its watcher and profile, after stop()', async () => {
    const chrome = await Chrome.start();
    expect(processesNaming(chrome.profile).length).toBeGreaterThan(1);
    await chrome.stop();
    await gone(chrome.profile);
  });

  it('is gone within seconds when the test process is killed with SIGKILL', async () => {
    const { child, said } = browserHolder();
    try {
      const { profile } = await said;
      expect(existsSync(profile)).toBe(true);
      expect(processesNaming(profile).length).toBeGreaterThan(1);
      child.kill('SIGKILL');
      await gone(profile);
    } finally {
      child.kill('SIGKILL');
    }
  });

  it('leaves no process and no profile when it never opens its debugging port', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'efolusi-site-no-port-'));
    const temp = mkdtempSync(join(folder, 'temp-'));
    const stand = join(folder, 'no-port');
    // a browser that runs and never answers; it writes its PID, then becomes the sleep
    writeFileSync(stand, '#!/bin/sh\necho $$ > "$STAND_PID"\nexec sleep 300\n');
    chmodSync(stand, 0o755);
    let holder;
    try {
      const { child, said } = browserHolder({ CHROME_PATH: stand, STAND_PID: join(folder, 'pid'), TMPDIR: temp });
      holder = child;
      expect(await said).toEqual({ failed: 'Chrome did not open its debugging port' });
      const pid = Number(readFileSync(join(folder, 'pid'), 'utf8'));
      expect(pid).toBeGreaterThan(0);
      expect(() => process.kill(pid, 0)).toThrow(/ESRCH/);
      expect(readdirSync(temp)).toEqual([]);
    } finally {
      holder?.kill('SIGKILL');
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
