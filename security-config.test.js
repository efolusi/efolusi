import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FULL_ACTION_SHA = /^[^@\s]+@[0-9a-f]{40}$/;
const POSIX_ABSOLUTE_PATH = /(?:^|[\s"'=;|&()])\/(?!\/)[^\s"';|&()]*/;
const CREDENTIAL_LITERAL = /(?:postgres(?:ql)?|redis|https?):\/\/[^/\s:@]+:[^@\s/]+@|"(?:password|secret|token|api[_-]?key|database_url)"\s*:\s*"(?!\$)[^"]+"|(?:PASSWORD|SECRET|TOKEN|API_KEY|DATABASE_URL)=(?!\$)[^"'\s]+/i;

function permissionMaps(workflow) {
  const lines = workflow.split(/\r?\n/);
  const maps = [];

  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^(\s*)permissions:\s*(.*)$/);
    if (!match) continue;
    const indent = match[1].length;
    const inline = match[2].replace(/\s+#.*$/, '').trim();
    const entries = [];

    if (inline) {
      if (!/^\{.*\}$/.test(inline)) throw new Error('permissions must be a mapping');
      for (const entry of inline.slice(1, -1).split(',')) {
        const pair = entry.trim().match(/^([a-z-]+):\s*([a-z-]+)$/);
        if (!pair) throw new Error('invalid inline permission');
        entries.push([pair[1], pair[2]]);
      }
    } else {
      while (index + 1 < lines.length) {
        const next = lines[index + 1];
        if (!next.trim() || /^\s*#/.test(next)) {
          index += 1;
          continue;
        }
        const nextIndent = next.match(/^\s*/)[0].length;
        if (nextIndent <= indent) break;
        const pair = next.trim().replace(/\s+#.*$/, '').match(/^([a-z-]+):\s*([a-z-]+)$/);
        if (!pair) throw new Error('invalid block permission');
        entries.push([pair[1], pair[2]]);
        index += 1;
      }
    }
    maps.push(Object.fromEntries(entries));
  }
  return maps;
}

function validateWorkflow(workflow, { allowActionsRead = false } = {}) {
  const uses = [...workflow.matchAll(/^\s*(?:-\s*)?uses:\s*([^\s#]+)/gm)].map((match) => match[1]);
  if (uses.length === 0 || !uses.every((value) => FULL_ACTION_SHA.test(value))) {
    throw new Error('every step-level and job-level action must use a lowercase 40-hex SHA');
  }

  const maps = permissionMaps(workflow);
  if (maps.length === 0) throw new Error('explicit permissions required');
  for (const permissions of maps) {
    const entries = Object.entries(permissions).sort(([left], [right]) => left.localeCompare(right));
    const allowed = allowActionsRead
      ? [["actions", "read"], ["contents", "read"]]
      : [["contents", "read"]];
    if (JSON.stringify(entries) !== JSON.stringify(allowed)) {
      throw new Error('permissions exceed the exact least-privilege allowlist');
    }
  }
}

function validateLauncher(launcher) {
  function inspect(value, key = '') {
    if (typeof value === 'string') {
      if (POSIX_ABSOLUTE_PATH.test(value)) throw new Error('absolute POSIX path');
      if (CREDENTIAL_LITERAL.test(value)) throw new Error('credential literal');
      if (/^(?:password|secret|token|api[_-]?key|database_url)$/i.test(key)
          && value !== '' && !/^\$\{?[A-Z_][A-Z0-9_]*\}?$/.test(value)) {
        throw new Error('credential literal');
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) inspect(item, key);
      return;
    }
    if (value && typeof value === 'object') {
      for (const [childKey, childValue] of Object.entries(value)) inspect(childValue, childKey);
    }
  }
  inspect(launcher);
}

describe('tracked development launcher boundary', () => {
  it('contains only an env-indirected example and ignores the local launcher', () => {
    const example = readFileSync('.claude/launch.example.json', 'utf8');
    const parsed = JSON.parse(example);
    const serialized = JSON.stringify(parsed);
    expect(() => validateLauncher(parsed)).not.toThrow();
    expect(serialized).toContain('$SSO_REPO_DIR');
    expect(serialized).toContain('$SSO_ENV_FILE');
    const ignoredPaths = readFileSync('.gitignore', 'utf8').split(/\r?\n/);
    expect(ignoredPaths).toContain('.claude/launch.json');
    expect(ignoredPaths).toContain('.env');
    expect(existsSync('.claude/launch.json')).toBe(false);
  });

  it('rejects general absolute paths and credential literals', () => {
    const launcher = (runtimeArgs) => ({ configurations: [{ runtimeExecutable: 'sh', runtimeArgs }] });
    expect(() => validateLauncher(launcher(['/Users/attacker/repo/start']))).toThrow('absolute POSIX path');
    expect(() => validateLauncher(launcher(['/srv/private-service/start']))).toThrow('absolute POSIX path');
    expect(() => validateLauncher(launcher(['/data/private-service/start']))).toThrow('absolute POSIX path');
    expect(() => validateLauncher(launcher(['PASSWORD=dev-secret']))).toThrow('credential literal');
    expect(() => validateLauncher(launcher(['https://example.test/private-service']))).not.toThrow();
    expect(() => validateLauncher({ configurations: [{ cwd: '/srv/private-service' }] })).toThrow('absolute POSIX path');
    expect(() => validateLauncher({ configurations: [{ env: { CONFIG_PATH: '/data/private.env' } }] })).toThrow('absolute POSIX path');
    expect(() => validateLauncher({ configurations: [{ env: { DATABASE_URL: 'postgres://user:pass@example.test/db' } }] })).toThrow('credential literal');
    expect(() => validateLauncher({ configurations: [{ env: { PUBLIC_URL: 'https://example.test/private-service' } }] })).not.toThrow();
  });
});

describe('CI action provenance', () => {
  it('uses least privilege and only full-SHA action references in every workflow', () => {
    const workflowFiles = readdirSync('.github/workflows')
      .filter((file) => /\.ya?ml$/.test(file))
      .sort();
    expect(workflowFiles.length).toBeGreaterThan(0);

    for (const file of workflowFiles) {
      const workflow = readFileSync(`.github/workflows/${file}`, 'utf8');
      expect(() => validateWorkflow(workflow, { allowActionsRead: file === 'foundation-release.yml' }), file).not.toThrow();
    }

    const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
    expect(ci).toMatch(/push:\s*\n\s+branches: \[main\]/);
    expect(ci).toMatch(/pull_request:\s*\n\s+branches: \[main\]/);
  });

  it('rejects job-level mutable actions and write permissions', () => {
    const hostile = `permissions: {contents: read}\n+jobs:\n+  bypass:\n+    permissions: {contents: read, id-token: write}\n+    uses: owner/action@v1\n`;
    expect(() => validateWorkflow(hostile)).toThrow();
  });
});

describe('the Worker secrets the deploy uploads', () => {
  const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
  const script = deploy.match(/node -e '\n([\s\S]*?)\n\s*' "\$RUNNER_TEMP\/worker-secrets\.json"/)?.[1];

  /* Runs the step's own script with the given secrets; returns the file it writes, or null when it stops the deploy. */
  function secretsFile(env) {
    const dir = mkdtempSync(join(tmpdir(), 'ef94-'));
    const out = join(dir, 'worker-secrets.json');
    try {
      execFileSync(process.execPath, ['-e', script, out], { env: { PATH: process.env.PATH, ...env }, stdio: 'pipe' });
      return JSON.parse(readFileSync(out, 'utf8'));
    } catch {
      return null;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  const required = { BREVO_API_KEY: 'test-brevo', EMAIL_FROM: 'from@example.test', EMAIL_TO: 'to@example.test' };

  it('finds the script in the workflow', () => {
    expect(script).toBeTruthy();
  });

  it('still stops the deploy when a mail secret is missing', () => {
    expect(secretsFile({ EMAIL_FROM: 'from@example.test', EMAIL_TO: 'to@example.test' })).toBeNull();
  });

  it('writes no Turnstile secret into the secrets file while it is not set (EF94)', () => {
    expect(secretsFile(required)).toEqual(required);
    expect(secretsFile({ ...required, TURNSTILE_SECRET_KEY: '' })).toEqual(required);
  });

  it('writes the Turnstile secret into the secrets file once it is set (EF94)', () => {
    const testSecret = '1x0000000000000000000000000000000AA';
    expect(secretsFile({ ...required, TURNSTILE_SECRET_KEY: testSecret })).toEqual({ ...required, TURNSTILE_SECRET_KEY: testSecret });
    expect(deploy).toContain('TURNSTILE_SECRET_KEY: ${{ secrets.TURNSTILE_SECRET_KEY }}');
  });

  it('writes the four newsletter secrets only when they are set, and a missing one never stops the deploy (EF79, EF118)', () => {
    const newsletter = {
      BREVO_NEWSLETTER_LIST_ID: '7',
      BREVO_NEWSLETTER_TEMPLATE_ID_ID: '21',
      BREVO_NEWSLETTER_TEMPLATE_ID_EN: '12',
      BREVO_NEWSLETTER_REDIRECT_URL: 'https://efolusi.com/newsletter/confirmed'
    };
    const blank = Object.fromEntries(Object.keys(newsletter).map((name) => [name, '']));
    expect(secretsFile({ ...required, ...blank })).toEqual(required);
    expect(secretsFile({ ...required, ...newsletter })).toEqual({ ...required, ...newsletter });
    expect(secretsFile({ ...required, BREVO_NEWSLETTER_LIST_ID: '7' })).toEqual({ ...required, BREVO_NEWSLETTER_LIST_ID: '7' });
    expect(secretsFile({ ...required, BREVO_NEWSLETTER_TEMPLATE_ID: '12' })).toEqual(required);
    expect(deploy).not.toMatch(/BREVO_NEWSLETTER_TEMPLATE_ID(?!_)/);
    for (const name of Object.keys(newsletter)) expect(deploy).toContain(`${name}: \${{ secrets.${name} }}`);
  });
});
