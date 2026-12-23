import { defineConfig } from 'vitest/config';

// The tests that read a rendered page in headless Chrome (test/browser/). They need the built site running and
// SITE_URL pointing at it (pnpm build, then pnpm start), so they are apart from `pnpm test`.
export default defineConfig({
  test: { include: ['test/browser/**/*.e2e.js'], environment: 'node', testTimeout: 600_000, hookTimeout: 60_000, fileParallelism: false }
});
