import { defineConfig } from 'vitest/config';

// The tests that read a rendered page in headless Chrome (test/browser/). They need the OpenNext Worker preview running and
// SITE_URL pointing at it (pnpm preview), so they are apart from `pnpm test`.
export default defineConfig({
  test: { include: ['test/browser/**/*.e2e.js'], environment: 'node', testTimeout: 600_000, hookTimeout: 60_000, fileParallelism: false }
});
