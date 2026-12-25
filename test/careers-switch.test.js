import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wranglerVars } from '../scripts/page-settings.mjs';

const wrangler = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
const plain = wrangler.replace(/^\s*\/\/.*$/gm, '');

/* The careers application flow ships switched off: visitors see no change until the owner turns it on. */
describe('careers apply: the off switch in wrangler.jsonc', () => {
  it('sets CAREERS_APPLY_ENABLED to "false"', () => {
    expect(wranglerVars(wrangler).CAREERS_APPLY_ENABLED).toBe('false');
  });

  it('binds no R2 bucket or D1 database yet: without ids a deploy would create them in the account', () => {
    expect(plain).not.toMatch(/"r2_buckets"|"d1_databases"/);
  });

  it('limits careers requests to 3 per 60 s per key, and turns traces on', () => {
    expect(JSON.parse(plain).ratelimits).toContainEqual({ name: 'CAREERS_RATE_LIMIT', namespace_id: '1003', simple: { limit: 3, period: 60 } });
    expect(JSON.parse(plain).ratelimits).toContainEqual({ name: 'CAREERS_READ_RATE_LIMIT', namespace_id: '1004', simple: { limit: 30, period: 60 } });
    expect(JSON.parse(plain).observability).toEqual({ enabled: true, traces: { enabled: true } });
  });
});

describe('careers retention cron', () => {
  it('runs every 10 minutes, and worker.js hands it to the careers scheduled handler', () => {
    expect(JSON.parse(plain).triggers).toEqual({ crons: ['*/10 * * * *'] });
    const worker = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
    expect(worker).toMatch(/scheduled\(controller, env, ctx\) \{\s*ctx\.waitUntil\(careersScheduled\(env, new Date\(controller\.scheduledTime\)\)\);/);
  });
});
