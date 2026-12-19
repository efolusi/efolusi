import { describe, expect, it } from 'vitest';

import { composeLegal } from './legal-compose.js';

const base = {
  metaLine: 'Entity · Version 1',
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
    expect(doc.metaLine).toBe('Entity · Version 1');
    expect(doc.contentsHead).toBe('Contents');
  });

  it('carries other keys of the part, such as the newsletter texts, and keeps no links, scope, before or after', () => {
    const doc = composeLegal(base, { ...part, newsletter: { open: {}, closed: {} } });
    expect(doc.newsletter).toEqual({ open: {}, closed: {} });
    for (const key of ['links', 'scope', 'before', 'after']) expect(key in doc).toBe(false);
  });

  it('does not change the base or the part', () => {
    const copies = [JSON.stringify(base), JSON.stringify(part)];
    composeLegal(base, part);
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
});
