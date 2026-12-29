import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { getDictionary, locales } from '../app/dictionaries/config.js';
import { parseInline } from '../app/lib/legal-inline.js';
import { withNewsletter } from '../app/lib/legal-newsletter.js';

vi.mock('next/navigation', () => ({ usePathname: () => '/en/terms' }));
// SitePage is drawn as its header, <main id="main"> and footer; its stylesheet and entrance script are not under test.
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => <main id="main">{children}</main> }));
const { default: LegalDocument, LEGAL } = await import('../app/components/LegalDocument.jsx');

/* The legal text is the lawyers' text: a page redesign moves it into a new layout and changes no word of it.
   1. The dictionaries are the ones of main at 196d708 (v0.0.38), apart from terms, privacy and trust, changed on
      purpose on 2026-12-23 (date line, Indonesian corrections, Web Analytics paragraph, Efolusi Pay sub-processors),
      on 2026-12-24 (two internal notes out, the Komando apps sentence, the links to the four draft documents as plain words),
      and on 2026-12-25 for the legal version of that day (the Google Analytics paragraph, the Indonesian word swaps,
      the new version and date; the trust page date moves with its Indonesian swaps), and again on 2026-12-25 with no new
      version (product names with a capital: "Komando command", "Komando's docs"; the footer's sentence on the Efolusi
      name and the owl moved into the terms, section licences), and once more on 2026-12-26 with no new version
      (a name change only: "the Efolusi account" is now "Efolusi ID" in terms and privacy, approved 2026-12-26),
      and on 2026-12-28 with two new parts in terms and privacy (Zoyya, then Serv, each approved 2026-12-28),
      and on 2026-12-29 with no new wording (the Cuwan terms and privacy links carry the page language).
      A change that edits legal text on purpose updates the fingerprint of that document here and says so in its
      description; any other change leaves them alone.
   2. Every string of every document (title, meta line, contents heading, intro, headings, paragraphs, lists, tables)
      is on the rendered page word for word, and every section and subsection keeps its anchor. */
const LOCKED = {
  'en/terms': '9156ed681e2c4d6c', 'en/privacy': 'd195dd069c04b2f1', 'en/dpa': '429895d4d87d50f4', 'en/sla': '92cff6dcad1d20fb',
  'en/aup': '0918a1478fa8207c', 'en/cookie': '598808030d6dc53f', 'en/trust': '72e01bd8e162c168',
  'id/terms': '8f9193ab460916c9', 'id/privacy': 'da503043d828ce5d', 'id/dpa': '92a1af8989b7f363', 'id/sla': '52ff61263b5524bc',
  'id/aup': '84fe0a32a3e016e7', 'id/cookie': 'cfaa21c9167a4061', 'id/trust': '6d44cba76455e166'
};
const fingerprint = (doc) => createHash('sha256').update(JSON.stringify(doc)).digest('hex').slice(0, 16);

const unescape = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const pageText = (html) => unescape(html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<br\/?>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ');
const strings = (doc) => {
  const out = [doc.title, ...doc.metaLine.split(' · '), doc.contentsHead];
  const walk = (v, key) => {
    if (key === 'id' || key === 'meta') return;
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach((x) => walk(x));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
  };
  walk(doc.intro);
  walk(doc.sections);
  return out;
};
const plain = (s, lang) => parseInline(s, lang).map((p) => p.text).join('').replace(/\s+/g, ' ');

describe('the legal dictionaries are the ones of main', () => {
  it.each(locales.flatMap((lang) => LEGAL.map((kind) => `${lang}/${kind}`)))('%s', (key) => {
    const [lang, kind] = key.split('/');
    expect(fingerprint(getDictionary(lang)[kind])).toBe(LOCKED[key]);
  });
});

describe.each(locales)('every legal page shows its text word for word (%s)', (lang) => {
  const docs = LEGAL.flatMap((kind) => (kind === 'privacy'
    ? [['privacy (newsletter open)', withNewsletter(getDictionary(lang).privacy, true)], ['privacy (newsletter closed)', withNewsletter(getDictionary(lang).privacy, false)]]
    : [[kind, getDictionary(lang)[kind]]]));

  it.each(docs)('%s', (label, doc) => {
    const html = renderToStaticMarkup(<LegalDocument name={label.split(' ')[0]} doc={doc} lang={lang} />);
    const text = pageText(html);
    const missing = strings(doc).map((s) => plain(s, lang)).filter((s) => !text.includes(s));
    expect(missing).toEqual([]);
    for (const s of doc.sections) {
      expect(html, s.id).toContain(`<section id="${s.id}"`);
      expect(html, s.id).toContain(`href="#${s.id}"`);
      for (const b of s.blocks.filter((x) => x?.h3)) {
        expect(html, b.id).toContain(`id="${b.id}"`);
        expect(html, b.id).toContain(`href="#${b.id}"`);
      }
    }
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
});

describe('the anchors other sites link to', () => {
  it.each(locales)('/%s/terms#pay and /%s/privacy#pay with its #pay-* parts are on the pages', (lang) => {
    const terms = renderToStaticMarkup(<LegalDocument name="terms" doc={getDictionary(lang).terms} lang={lang} />);
    const privacy = renderToStaticMarkup(<LegalDocument name="privacy" doc={withNewsletter(getDictionary(lang).privacy, true)} lang={lang} />);
    expect(terms).toContain('<section id="pay"');
    expect(privacy).toContain('<section id="pay"');
    expect(terms).toContain('id="pay-refunds"');
  });
});
