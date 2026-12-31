import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* This repository is public, and the row ids of the maintainers' planning lists (two or more capital letters, then a
   number) mean nothing to its readers: a comment says the reason in its own words. CHANGELOG.md has its own check. */
const ROOTS = ['app', 'test', 'scripts'];
// Names of the same shape that are no row id: a hash algorithm, and the two prefixes of Google's cookie values.
const NOT_IDS = new Set(['SHA256', 'GA1', 'GS1']);

// Colours and Google's container and measurement ids are taken out first: they too are capitals and digits.
const rowIds = (text) =>
  (text.replace(/#[0-9A-Fa-f]{3,8}\b|\bG(TM)?-[A-Z0-9]+/g, ' ').match(/\b[A-Z]{2,}\d+\b/g) ?? []).filter((word) => !NOT_IDS.has(word));

const files = (dir) =>
  readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]
  );

describe('no private row id in the source files', () => {
  it('tells a row id from a colour, a container id and a hash name', () => {
    // Put together here, so that this file holds no sample the check would report.
    const id = ['QX', 417].join('');
    expect(rowIds(`/* see ${id}. */ color:#FCFBF9; 'GTM-ABCD12' SHA256 v0.0.34 RFC 9116`)).toEqual([id]);
  });

  it.each(ROOTS)('%s/ names none', (root) => {
    const found = files(root).flatMap((file) =>
      readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
        .split('\n')
        .flatMap((line, i) => rowIds(line).map((id) => `${file}:${i + 1}: ${id}`))
    );
    expect(found).toEqual([]);
  });
});
