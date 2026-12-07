import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { version } = JSON.parse(read('package.json'));
const changelog = read('CHANGELOG.md');
const headings = [...changelog.matchAll(/^## (.*)$/gm)].map(([, heading]) => heading);
const parse = (heading) => heading.match(/^v(\d+)\.(\d+)\.(\d+) - (\d{4}-\d{2}-\d{2})$/);

/* EF74: the CHANGELOG is in the sibling format (Meridian, Glamor): "## vX.Y.Z - YYYY-MM-DD", newest first, and every
   version of package.json has its entry, so a release cannot go out without its line. It starts at v0.0.23. */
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
   a bold headline, one paragraph, the semver line, then New and/or Fixes, Checks and Rollback. Every patch from
   v0.0.23 on has its entry, and an entry names no gaps row (the repository is public). */
describe('CHANGELOG.md entries from v0.0.27 are release notes', () => {
  const entries = changelog.split(/^## /m).slice(1).map((text) => ({ text, patch: Number(parse(text.split('\n')[0])[3]) }));
  const recent = entries.filter(({ patch }) => patch >= 27);

  it('reaches v0.0.34, the last tag deployed before entries were written again', () => {
    expect(entries[0].patch).toBeGreaterThanOrEqual(34);
  });

  it('lists every patch from v0.0.23 to the newest once', () => {
    const patches = entries.map(({ patch }) => patch);
    expect(patches).toEqual(Array.from({ length: patches[0] - 22 }, (_, i) => patches[0] - i));
  });

  it.each(recent.map(({ text, patch }) => [`v0.0.${patch}`, text, patch]))('%s: headline, paragraph, New or Fixes, then Checks and Rollback', (_, text, patch) => {
    expect(text).toMatch(/^v[\d.]+ - [\d-]+\n\n\*\*[^*\n]+\*\*\n\n[^#\n-][^\n]+\n/);
    const sections = [...text.matchAll(/^### (.+)$/gm)].map(([, name]) => name);
    expect(sections.some((name) => /New|Fixes/.test(name))).toBe(true);
    expect(sections.slice(-2)).toEqual(['Checks', 'Rollback']);
    expect(text.slice(text.indexOf('### Rollback'))).toContain(`v0.0.${patch - 1}`);
    expect(text).not.toMatch(/\b(?:EF|SO|PY|MD)\d+\b/);
  });
});
