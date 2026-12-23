// Before the build: the two public answers the prerendered contact and privacy pages show (app/lib/page-settings.mjs),
// worked out with the functions the routes read at request time, over the settings the Worker gets: the vars of
// wrangler.jsonc and the secrets of the deploy. It prints only the two answers, as NAME=value lines for $GITHUB_ENV,
// so the build step gets no secret.
// Usage (deploy.yml, the secrets in this step's env only): node scripts/page-settings.mjs >> "$GITHUB_ENV"
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { newsletterOpen } from '../app/api/_lib/newsletter.js';
import { publicSiteKey } from '../app/api/_lib/turnstile.js';
import { NEWSLETTER_OPEN, pageSettings, SITE_KEY } from '../app/lib/page-settings.mjs';

/** The `vars` of a wrangler.jsonc text: comments are dropped outside strings, then the text is JSON. */
export function wranglerVars(text) {
  let json = '';
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '"') {
      const end = /"(?:[^"\\]|\\.)*"/y;
      end.lastIndex = i;
      const string = end.exec(text);
      if (!string) throw new Error('wrangler.jsonc: a string does not end');
      json += string[0];
      i += string[0].length - 1;
    } else if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
      json += '\n';
    } else if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 1;
      if (i === 0) throw new Error('wrangler.jsonc: a comment does not end');
    } else json += c;
  }
  return JSON.parse(json.replace(/,(\s*[}\]])/g, '$1')).vars ?? {};
}

/** The two answers for the settings in `env`, as the routes would give them. */
export function answers(env) {
  return pageSettings({ [SITE_KEY]: publicSiteKey(env) ?? '', [NEWSLETTER_OPEN]: String(newsletterOpen(env)) });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const vars = wranglerVars(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  // The Worker reads its vars and its secrets; a secret never shares a name with a var.
  const result = answers({ ...vars, ...process.env });
  for (const [name, value] of Object.entries(result)) console.log(`${name}=${value}`);
}
