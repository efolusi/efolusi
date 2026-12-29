/*
 * One legal page from the base text and the part of one product site (docs/legal-base.md).
 *
 * The base (app/dictionaries/legal-base-*.js) holds, per document, `before` and `after`: the sections every
 * product shares. A part holds `links` ({ terms, privacy }: where this site serves the two documents), `scope`
 * (blocks added to the end of the base section "scope"), `sections` (placed between `before` and `after`),
 * `updated` (the day the part last changed, YYYY-MM-DD), `uses` (the optional blocks of the base this page
 * takes, see below; may be left out) and the page's own `meta` and `title`. Any other key of the part (for example
 * `newsletter`) is kept.
 *
 * Optional blocks: a base document holds `optional`, sentences that are true only where a product has a feature
 * (accounts, a newsletter, trading). A base string marks the place of each with {?name}. A name the part lists in
 * `uses` puts its text there; any other name leaves nothing, and a paragraph that was only that mark is dropped.
 *
 * The page's date is the later of the base's `updated` and the part's; the version in the meta line stays the
 * base's (docs/legal-base.md, "Version").
 *
 * In every string, {terms} and {privacy} become the part's links; {lang} is left for the page (legal-inline.js).
 */

const LINK = /\{(terms|privacy)\}/g;
const OPTIONAL = /\{\?(\w+)\}/g;
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

function fill(value, links) {
  if (typeof value === 'string') {
    return value.replace(LINK, (_, key) => {
      if (typeof links[key] !== 'string') throw new Error(`The part gives no link for {${key}}`);
      return links[key];
    });
  }
  if (Array.isArray(value)) return value.map((item) => fill(item, links));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fill(item, links)]));
  return value;
}

function pick(value, optional, uses) {
  if (typeof value === 'string') {
    return value.replace(OPTIONAL, (_, name) => {
      if (typeof optional[name] !== 'string') throw new Error(`The base marks {?${name}} but has no optional block of that name`);
      return uses.has(name) ? optional[name] : '';
    });
  }
  if (Array.isArray(value)) return value.map((item) => pick(item, optional, uses)).filter((item) => item !== '');
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, pick(item, optional, uses)]));
  return value;
}

export function composeLegal(base, part) {
  const { links, scope, sections, updated: partUpdated, uses = [], ...own } = part;
  for (const [key, value] of [['scope', scope], ['sections', sections]]) {
    if (!Array.isArray(value)) throw new Error(`The part has no ${key}: give a list, empty if the page adds none`);
  }
  if (typeof partUpdated !== 'string' || !DAY.test(partUpdated)) {
    throw new Error('The part has no updated date: give the day the part last changed as YYYY-MM-DD');
  }
  const optional = base.optional ?? {};
  if (!Array.isArray(uses)) throw new Error('The part gives uses that is not a list: list the names of the optional blocks it takes');
  for (const name of uses) {
    if (typeof optional[name] !== 'string') throw new Error(`The base has no optional block "${name}": use one of ${Object.keys(optional).join(', ') || 'none'}`);
  }
  // ISO dates of one form sort as text.
  const updated = partUpdated > base.updated ? partUpdated : base.updated;
  const chosen = new Set(uses);
  const before = pick(base.before, optional, chosen).map((section) => (section.id === 'scope' ? { ...section, blocks: [...section.blocks, ...scope] } : section));
  const all = [...before, ...sections, ...pick(base.after, optional, chosen)];
  const seen = new Set();
  for (const { id } of all) {
    if (seen.has(id)) throw new Error(`Two sections use the id "${id}"`);
    seen.add(id);
  }
  return fill({ metaLine: base.metaLine(updated), updated, contentsHead: base.contentsHead, intro: pick(base.intro, optional, chosen), ...own, sections: all }, links ?? {});
}
