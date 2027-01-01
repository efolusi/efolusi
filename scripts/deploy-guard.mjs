// Before `opennextjs-cloudflare deploy`: refuse a build whose release versions came from a capture fixture
// (RELEASE_FIXTURE), which is for local pictures only. next.config.mjs records the fixture in the build output
// (EFOLUSI_RELEASE_FIXTURE, '' when GitHub was asked), so the answer belongs to the files that would go out. A build
// that does not say is refused too. `pnpm run deploy` and deploy.yml run it; a deploy by hand does not.
// It also reads the Worker secrets file deploy.yml writes just before ($RUNNER_TEMP/worker-secrets.json) and refuses a
// contact mailbox or sender that is not an address: the mail service refuses every message then. It names the setting,
// never its value. Without that file (a deploy by hand sends no secrets) there is nothing to check.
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

// An address may hold "=" before the @, but here it is refused on purpose: it is a pasted settings line (EMAIL_TO=...).
const ADDRESS = /^[^\s@<>()[\]"',;:=]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

/** Why the secrets in `file` must not go out, or null. EMAIL_TO is a bare address; EMAIL_FROM may be "Name <address>". */
export function mailProblem(file) {
  let secrets;
  try {
    secrets = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    // Only the kind of the fault: a parser's message can quote the file.
    return error.code === 'ENOENT' ? null : `the Worker secrets file cannot be read (${error.code ?? error.name})`;
  }
  const to = String(secrets?.EMAIL_TO ?? '').trim();
  const from = String(secrets?.EMAIL_FROM ?? '').trim();
  const wrong = [];
  if (!ADDRESS.test(to)) wrong.push('EMAIL_TO');
  if (!ADDRESS.test(/^[^<>]*<([^<>]+)>$/.exec(from)?.[1].trim() ?? from)) wrong.push('EMAIL_FROM');
  return wrong.length ? `${wrong.join(' and ')} must hold an email address` : null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const secrets = process.env.RUNNER_TEMP ? join(process.env.RUNNER_TEMP, 'worker-secrets.json') : null;
  const problem = deployProblem(process.argv[2] ?? '.open-next') ?? (secrets ? mailProblem(secrets) : null);
  if (problem) {
    console.error(`Deploy refused: ${problem}.`);
    process.exitCode = 1;
  }
}
