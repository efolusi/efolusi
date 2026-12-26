// Before `opennextjs-cloudflare deploy`: refuse a build whose release versions came from a capture fixture
// (RELEASE_FIXTURE), which is for local pictures only. next.config.mjs records the fixture in the build output
// (EFOLUSI_RELEASE_FIXTURE, '' when GitHub was asked), so the answer belongs to the files that would go out. A build
// that does not say is refused too. `pnpm run deploy` and deploy.yml run it; a deploy by hand does not.
// Usage: node scripts/deploy-guard.mjs [.open-next folder]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RECORD = join('server-functions', 'default', '.next', 'required-server-files.json');

/** Why the build in `openNextDir` must not deploy, or null. */
export function deployProblem(openNextDir) {
  const file = join(openNextDir, RECORD);
  let fixture;
  try {
    fixture = JSON.parse(readFileSync(file, 'utf8')).config.env.EFOLUSI_RELEASE_FIXTURE;
  } catch (error) {
    return `${file} cannot be read (${error.code ?? error.name}): build again with opennextjs-cloudflare build`;
  }
  if (fixture === '') return null;
  if (fixture === undefined) return `${file} does not say where its release versions came from: build again`;
  return `this build has its release versions from the fixture ${fixture}, for local pictures only: build again without RELEASE_FIXTURE`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problem = deployProblem(process.argv[2] ?? '.open-next');
  if (problem) {
    console.error(`Deploy refused: ${problem}.`);
    process.exitCode = 1;
  }
}
