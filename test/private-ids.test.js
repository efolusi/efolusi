import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { rowIds } from './row-ids.js';

/* No row id in the source files (test/row-ids.js): a comment says the reason in its own words. An id of two or more
   capitals is looked for in the whole text, an id of one capital in comments only, because drawing path data has the
   same shape. CHANGELOG.md has its own check.
   Not seen: an id of one capital outside a comment (a test name, a string), an id written in lower case or with a
   hyphen, one that reads like an ordinary name in the list of exceptions, and a comment that starts right after a quote
   or a colon. */
const ROOTS = ['app', 'test', 'scripts'];

// A block comment, or a line comment at the start of a line or after a space or punctuation (not the // of an address).
const comments = (text) => text.match(/\/\*[\s\S]*?\*\/|(?<![^\s;{}(),])\/\/[^\n]*/g) ?? [];

const idsIn = (text) => [...new Set([...rowIds(text, 2), ...comments(text).flatMap((comment) => rowIds(comment, 1))])];

const files = (dir) =>
  readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]
  );

describe('no private row id in the source files', () => {
  // The samples are put together here, so that this file holds nothing the check would report.
  const long = ['QX', 417].join('');
  const short = ['Q', 41].join('');

  it('tells a row id from a colour, a container id and an ordinary name', () => {
    expect(idsIn(`/* see ${long}. */ color:#FCFBF9; 'GTM-ABCD12' SHA256 UTF8 ES2022 v0.0.34 RFC 9116 // UTF8, H1`)).toEqual([long]);
  });

  it('finds an id of one capital in a block or line comment, and leaves path data alone', () => {
    for (const comment of [`/* see ${short} */`, `x(); // see ${short}`, `{/* ${short}\n */}`]) expect(idsIn(comment)).toEqual([short]);
    expect(idsIn(`const d = '${short} 7'; fetch('https://example.com/${short}');`)).toEqual([]);
  });

  it.each(ROOTS)('%s/ names none', (root) => {
    const found = files(root).flatMap((file) => idsIn(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')).map((id) => `${file}: ${id}`));
    expect(found).toEqual([]);
  });
});
