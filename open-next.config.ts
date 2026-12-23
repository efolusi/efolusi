import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// Every page, the 404 of each language among them, is prerendered at build time and served from this cache without a
// render (middleware.ts gives each its CSP by hash). Nothing revalidates, so the read-only static-assets cache is
// enough.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true
});
