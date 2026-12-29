import { describe, expect, it } from 'vitest';

import { composeLegal } from './legal-compose.js';

const base = {
  updated: '2026-12-10',
  metaLine: (updated) => `Entity · Version 1 · Updated ${updated}`,
  contentsHead: 'Contents',
  intro: ['Read the [notice]({privacy}) and the [terms]({terms}).'],
  before: [
    { id: 'scope', head: 'Scope', blocks: ['This page covers:'] },
    { id: 'use', head: 'Use', blocks: ['Be fair.'] }
  ],
  after: [{ id: 'contact', head: 'Contact', blocks: ['Write to us.'] }]
};

const part = {
  links: { terms: '/{lang}/terms', privacy: '/{lang}/privacy' },
  updated: '2026-12-01',
  meta: { title: 'Terms · Site', description: 'd' },
  title: 'Site terms',
  scope: [{ ul: ['**The site**'] }],
  sections: [{ id: 'site', head: 'The site', blocks: ['Own rule, see [terms]({terms}#use).'] }]
};

describe('composeLegal', () => {
  it('puts the part sections between the base sections every product shares and the closing ones', () => {
    expect(composeLegal(base, part).sections.map((s) => s.id)).toEqual(['scope', 'use', 'site', 'contact']);
  });

  it('adds the part scope to the end of the base scope section', () => {
    const scope = composeLegal(base, part).sections[0];
    expect(scope.blocks).toEqual(['This page covers:', { ul: ['**The site**'] }]);
  });

  it('fills the links to the sibling document from the part, and leaves {lang} for the page', () => {
    const doc = composeLegal(base, part);
    expect(doc.intro[0]).toBe('Read the [notice](/{lang}/privacy) and the [terms](/{lang}/terms).');
    expect(doc.sections[2].blocks[0]).toBe('Own rule, see [terms](/{lang}/terms#use).');
  });

  it('takes the page title and meta from the part and the version line and contents label from the base', () => {
    const doc = composeLegal(base, part);
    expect(doc.title).toBe('Site terms');
    expect(doc.meta).toEqual(part.meta);
    expect(doc.metaLine).toBe('Entity · Version 1 · Updated 2026-12-10');
    expect(doc.contentsHead).toBe('Contents');
  });

  it.each([
    ['the base changed last', '2026-12-01', '2026-12-10'],
    ['the part changed last', '2026-12-22', '2026-12-22'],
    ['the part changed last, in a later year', '2027-01-03', '2027-01-03'],
    ['both changed the same day', '2026-12-10', '2026-12-10']
  ])('shows the later of the two dates when %s, and always the base version', (_, partDay, shown) => {
    const doc = composeLegal(base, { ...part, updated: partDay });
    expect(doc.updated).toBe(shown);
    expect(doc.metaLine).toBe(`Entity · Version 1 · Updated ${shown}`);
  });

  it.each([undefined, '', '23 December 2026', '2026-12-5', '2026-13-01', '2026-12-32'])('refuses a part whose updated date is %j', (day) => {
    expect(() => composeLegal(base, { ...part, updated: day })).toThrow(/updated date/);
  });

  it('carries other keys of the part, such as the newsletter texts, and keeps no links, scope, before or after', () => {
    const doc = composeLegal(base, { ...part, newsletter: { open: {}, closed: {} } });
    expect(doc.newsletter).toEqual({ open: {}, closed: {} });
    for (const key of ['links', 'scope', 'before', 'after']) expect(key in doc).toBe(false);
    expect(doc.updated).toBe('2026-12-10');
  });

  it('does not change the base or the part', () => {
    const copies = [JSON.stringify(base), JSON.stringify(part)];
    composeLegal(base, { ...part, updated: '2026-12-22' });
    expect([JSON.stringify(base), JSON.stringify(part)]).toEqual(copies);
  });

  it('refuses a part section whose id the base already uses, so no link lands on the wrong place', () => {
    expect(() => composeLegal(base, { ...part, sections: [{ id: 'use', head: 'Again', blocks: [] }] })).toThrow(/use/);
  });

  it.each(['scope', 'sections'])('names the missing %s of a part instead of failing on it later', (key) => {
    const { [key]: _left, ...rest } = part;
    expect(() => composeLegal(base, rest)).toThrow(new RegExp(`part has no ${key}`));
  });

  it('refuses a link token the part gives no address for', () => {
    expect(() => composeLegal(base, { ...part, links: { terms: '/terms' } })).toThrow(/privacy/);
  });

  describe('optional blocks of the base', () => {
    const withOptional = {
      ...base,
      optional: { example: ', for example a newsletter', account: 'Accounts are asked again.' },
      before: [...base.before, { id: 'bases', head: 'Bases', blocks: ['Consent, where you agreed{?example}.', '{?account}', 'Last.'] }]
    };
    const bases = (doc) => doc.sections.find((s) => s.id === 'bases').blocks;

    it('puts the text of each block the part lists in its place', () => {
      expect(bases(composeLegal(withOptional, { ...part, uses: ['example', 'account'] }))).toEqual(['Consent, where you agreed, for example a newsletter.', 'Accounts are asked again.', 'Last.']);
    });

    it('leaves out a block the part does not list, and drops a paragraph that was only that block', () => {
      expect(bases(composeLegal(withOptional, part))).toEqual(['Consent, where you agreed.', 'Last.']);
      expect(bases(composeLegal(withOptional, { ...part, uses: ['example'] }))).toEqual(['Consent, where you agreed, for example a newsletter.', 'Last.']);
    });

    it('refuses a block name the base does not have, and names the ones it has', () => {
      expect(() => composeLegal(withOptional, { ...part, uses: ['newsleter'] })).toThrow(/newsleter.*example, account/);
    });

    it('refuses uses that is not a list', () => {
      expect(() => composeLegal(withOptional, { ...part, uses: 'example' })).toThrow(/not a list/);
    });

    it('refuses a base that marks a block it does not hold', () => {
      expect(() => composeLegal({ ...withOptional, optional: {} }, part)).toThrow(/\{\?example\}/);
    });

    it('keeps no optional or uses key on the page', () => {
      const doc = composeLegal(withOptional, { ...part, uses: ['example'] });
      expect('optional' in doc || 'uses' in doc).toBe(false);
    });
  });
});
