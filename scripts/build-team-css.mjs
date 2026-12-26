// Writes app/lib/team-css.generated.js: the stylesheet of the review pages (/api/team/careers), the installed
// Meridian tokens (colours with dark mode, type, spacing, motion) followed by app/api/team/careers/team.css. The pages
// are answered by a Worker route, not built by Next, so they carry it in one style block under their nonce. Run
// `node scripts/build-team-css.mjs` after a Meridian upgrade or a change to team.css; test/careers team tests check
// that the generated file matches. Never edit the generated file by hand.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TOKENS = ['colors', 'typography', 'spacing', 'effects'];

export function teamCss() {
  const read = (url) => readFileSync(url, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').trim();
  const tokens = TOKENS.map((name) => read(new URL(`../node_modules/@efolusi/meridian/tokens/${name}.css`, import.meta.url)));
  return [...tokens, read(new URL('../app/api/team/careers/team.css', import.meta.url))].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const css = teamCss();
  writeFileSync(new URL('../app/lib/team-css.generated.js', import.meta.url), `// Written by scripts/build-team-css.mjs. Do not edit.\nexport const TEAM_CSS = ${JSON.stringify(css)};\n`);
  console.log(`team-css.generated.js: ${css.length} bytes`);
}
