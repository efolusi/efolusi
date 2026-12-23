// Before a deploy: the Worker version that serves all traffic now, read from `wrangler deployments status --json`. The
// deploy job rolls back to it when a check after the deploy fails. It prints `version=<id>` for $GITHUB_OUTPUT and
// fails when no single version serves all traffic (a split rollout), since then there is no one version to go back to.
// Usage: node scripts/rollback-target.mjs <deployment.json>
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const VERSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The id of the version at 100% in a deployment, or throws. */
export function rollbackTarget(deployment) {
  const versions = Array.isArray(deployment?.versions) ? deployment.versions : [];
  const all = versions.filter((v) => v?.percentage === 100);
  if (all.length !== 1 || !VERSION_ID.test(all[0].version_id)) throw new Error('no single Worker version serves all traffic now');
  return all[0].version_id;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(`version=${rollbackTarget(JSON.parse(readFileSync(process.argv[2], 'utf8')))}`);
  } catch (error) {
    console.error(`rollback-target: ${error.message}`);
    process.exit(1);
  }
}
