import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { rowIds } from './row-ids.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { version } = JSON.parse(read('package.json'));
const changelog = read('CHANGELOG.md');
const headings = [...changelog.matchAll(/^## (.*)$/gm)].map(([, heading]) => heading);
const parse = (heading) => heading.match(/^v(\d+)\.(\d+)\.(\d+) - (\d{4}-\d{2}-\d{2})$/);

/* The CHANGELOG is in the sibling format (Meridian, Glamor): "## vX.Y.Z - YYYY-MM-DD", newest first, and every
   version of package.json has its entry. It starts at v0.0.23 and ends at v0.5.0: from then on the GitHub release notes
   are the changelog, and no entry is added per release. */
describe('CHANGELOG.md is in step with package.json', () => {
  it('starts with the title "# Changelog"', () => {
    expect(changelog.startsWith('# Changelog\n')).toBe(true);
  });

  it.each(headings)('heading "%s" is "## vX.Y.Z - YYYY-MM-DD"', (heading) => {
    expect(heading).toMatch(/^v\d+\.\d+\.\d+ - \d{4}-\d{2}-\d{2}$/);
  });

  it('the newest entry is the version in package.json', () => {
    expect(headings[0]?.split(' - ')[0]).toBe(`v${version}`);
  });

  it('versions run newest first, with no repeat', () => {
    const numbers = headings.map((heading) => parse(heading).slice(1, 4).map(Number));
    for (let i = 1; i < numbers.length; i += 1) {
      const [a, b] = [numbers[i - 1], numbers[i]];
      expect(a[0] * 1e12 + a[1] * 1e6 + a[2], `${headings[i - 1]} before ${headings[i]}`).toBeGreaterThan(b[0] * 1e12 + b[1] * 1e6 + b[2]);
    }
  });

  it('each entry names its semver level and has at least one change line', () => {
    for (const entry of changelog.split(/^## /m).slice(1)) {
      expect(entry, entry.split('\n')[0]).toMatch(/^Semver level: (PATCH|MINOR|MAJOR)\.$/m);
      expect(entry, entry.split('\n')[0]).toMatch(/^- \*\*.+\*\*/m);
    }
  });

  it('has no em dash or en dash', () => {
    expect(changelog).not.toMatch(/[–—]/);
  });
});

/* From v0.0.27 an entry is also the body of its GitHub release, in the release-notes shape of the other web fronts:
   a bold headline, one paragraph, the semver line, then New and/or Fixes, Checks and Rollback naming the release
   before it. Versions are compared whole, so a minor or major release counts like a patch. No entry, old or new,
   names a private row id (letters then digits, as in the planning lists): the repository is public. */
const rank = ([major, minor, patch]) => major * 1e12 + minor * 1e6 + patch;
const releaseEntries = (text) =>
  text.split(/^## /m).slice(1).map((body) => {
    const [, ...parts] = parse(body.split('\n')[0]);
    const numbers = parts.slice(0, 3).map(Number);
    return { body, version: numbers.join('.'), rank: rank(numbers) };
  });

describe('CHANGELOG.md entries from v0.0.27 are release notes', () => {
  const entries = releaseEntries(changelog);
  const recent = entries.map((entry, i) => ({ ...entry, previous: entries[i + 1]?.version })).filter(({ rank: r }) => r >= rank([0, 0, 27]));

  it('has every release from v0.0.23 to v0.0.34, the last ones tagged before entries were written again', () => {
    const versions = entries.map(({ version: v }) => v);
    for (let patch = 23; patch <= 34; patch += 1) expect(versions).toContain(`0.0.${patch}`);
    expect(entries[0].rank).toBeGreaterThanOrEqual(rank([0, 0, 34]));
  });

  it('compares whole versions: a minor release after v0.0.34 is the newest, not patch 0', () => {
    const sample = releaseEntries('## v0.1.0 - 2026-12-20\n\ntext\n\n## v0.0.34 - 2026-12-08\n\ntext\n');
    expect(sample.map(({ version: v }) => v)).toEqual(['0.1.0', '0.0.34']);
    expect(sample[0].rank).toBeGreaterThan(sample[1].rank);
    expect(sample[0].rank).toBeGreaterThanOrEqual(rank([0, 0, 27]));
  });

  it('names no private row id in any entry, the oldest included', () => {
    // One capital is enough here: the changelog is prose, with no drawing path data.
    expect(rowIds(changelog, 1)).toEqual([]);
  });

  it('the private-id check knows any prefix of letters', () => {
    // Put together here, so that the check over the source files does not read the samples as ids.
    for (const id of [['AB', 121], ['QX', 417], ['ZZ', 285], ['KOM', 7], ['Q', 41]].map((parts) => parts.join(''))) expect(rowIds(id, 1)).toEqual([id]);
    for (const text of ['v0.0.34', 'RFC 9116', 'a 200 answer', 'Meridian 2.12.0', 'UTF8', 'ES2022']) expect(rowIds(text, 1)).toEqual([]);
  });

  it.each(recent.map(({ body, version: v, previous }) => [`v${v}`, body, previous]))('%s: headline, paragraph, New or Fixes, then Checks and Rollback to the release before', (_, body, previous) => {
    expect(body).toMatch(/^v[\d.]+ - [\d-]+\n\n\*\*[^*\n]+\*\*\n\n[^#\n-][^\n]+\n/);
    const sections = [...body.matchAll(/^### (.+)$/gm)].map(([, name]) => name);
    expect(sections.some((name) => /New|Fixes/.test(name))).toBe(true);
    expect(sections.slice(-2)).toEqual(['Checks', 'Rollback']);
    expect(body.slice(body.indexOf('### Rollback'))).toContain(`v${previous}`);
  });
});
