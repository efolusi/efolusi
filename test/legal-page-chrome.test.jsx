import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getDictionary, locales } from '../app/dictionaries/config.js';
import { LOCALES } from '../app/dictionaries/site.mjs';
import LegalDocument from '../app/components/LegalDocument.jsx';

vi.mock('next/navigation', () => ({ usePathname: () => globalThis.__pathname }));
// SitePage is drawn as its header, <main id="main"> and footer; its stylesheet and entrance script are not under test.
vi.mock('../app/components/SitePage.jsx', async () => {
  const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');
  const { default: SiteFooter } = await import('../app/components/SiteFooter.jsx');
  return { default: ({ lang, children }) => <><SiteHeader lang={lang} /><main id="main">{children}</main><SiteFooter lang={lang} /></> };
});

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function render(lang, kind) {
  globalThis.__pathname = `/${lang}/${kind}`;
  const dict = getDictionary(lang);
  return renderToStaticMarkup(<LegalDocument name={kind} doc={dict[kind]} lang={lang} />);
}

afterEach(() => vi.useRealTimers());

describe.each(locales)('legal pages carry the site chrome (%s)', (lang) => {
  describe.each(['privacy', 'terms', 'dpa', 'sla', 'aup', 'cookie', 'trust'])('/%s', (kind) => {
    const html = render(lang, kind);
    const other = lang === 'en' ? 'id' : 'en';

    it('renders the site header, the footer and the page body', () => {
      expect(html).toMatch(/<header[^>]*data-slot="site-header"[^>]*class="ef-site-header site-header"/);
      expect(html).toContain('<footer class="closing site-footer">');
      expect(html).toContain(`<h1 class="t-display enter">${getDictionary(lang)[kind].title}</h1>`);
    });

    it('has the theme buttons, in the page language', () => {
      const names = lang === 'id' ? ['Ganti ke tema gelap', 'Ganti ke tema terang'] : ['Switch to dark theme', 'Switch to light theme'];
      for (const name of names) expect(html).toContain(`>${name}</span>`);
    });

    it('has the language switch to the same page, with hreflang and lang', () => {
      const link = html.match(/<a[^>]*data-slot="header-language"[^>]*>/)?.[0];
      expect(link).toBeDefined();
      expect(link).toContain(`href="/${other}/${kind}"`);
      // React writes the attribute as hrefLang; HTML attribute names are case-insensitive.
      expect(link).toMatch(new RegExp(`hreflang="${other}"`, 'i'));
      expect(link).toContain(`lang="${other}"`);
    });

    it('puts the page body in the skip link target', () => {
      expect(html).toMatch(/<a\b(?=[^>]*class="ef-skip[ "])(?=[^>]*href="#main")[^>]*>/);
      expect(html).toContain('<main id="main">');
    });

    it('lists every section in both "On this page" lists, numbered, and the other documents in effect at the end', () => {
      const doc = getDictionary(lang)[kind];
      for (const s of doc.sections) expect(html.split(`href="#${s.id}" data-sec="${s.id}"`).length - 1, s.id).toBe(2);
      expect(html).toContain(`<nav aria-label="${doc.contentsHead}">`);
      const others = ['privacy', 'terms', 'trust'].filter((k) => k !== kind);
      const at = html.indexOf('class="legal-list sec-body"');
      const list = html.slice(at, html.indexOf('</section>', at));
      expect([...list.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).sort()).toEqual(others.map((k) => `/${lang}/${k}`).sort());
    });

    it('links the legal column of the footer to the terms and the privacy notice only; the security page links the trust page, and names the Efolusi Pay drafts without a link', () => {
      const footer = html.slice(html.indexOf('<footer'));
      const at = footer.indexOf(`<b>${LOCALES[lang].footer.cols[3][0]}</b>`);
      const column = footer.slice(at, footer.indexOf('</div>', at));
      expect([...column.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual([`/${lang}/privacy`, `/${lang}/terms`]);
      for (const page of ['dpa', 'sla', 'aup', 'cookie', 'trust']) expect(footer).not.toContain(`href="/${lang}/${page}"`);
      expect(LOCALES[lang].security.pay.map(([, , , href]) => href)).toEqual([`https://efolusi.com/${lang}/trust`, null, null, null, null]);
    });
  });
});

describe('the security page names the Efolusi Pay documents and Web Analytics as the legal pages do', () => {
  it.each(locales)('%s: each Pay card and legal row carries the title of its document, one name per document', (lang) => {
    const d = getDictionary(lang);
    const titles = { trust: d.trust.title, dpa: d.dpa.title, sla: d.sla.title, aup: d.aup.title, cookie: d.cookie.title };
    // The Pay cards stand in this order; the drafts among them carry no address (app/lib/legal-drafts.js).
    const cards = ['trust', 'dpa', 'sla', 'aup', 'cookie'];
    const named = [...LOCALES[lang].security.pay.map(([, label], i) => [label, cards[i]]), ...LOCALES[lang].security.legal.map(([label, , href]) => [label, href.split('/').pop()])];
    for (const [label, page] of named) {
      if (page in titles && page !== 'trust') expect(titles[page].toLowerCase(), `${label} ${page}`).toContain(label.toLowerCase());
    }
  });

  it.each(locales)('%s: claims no "no personal data" for Web Analytics, which the privacy notice says records country, browser and device', (lang) => {
    const text = JSON.stringify(LOCALES[lang].security);
    expect(text).not.toMatch(/no personal data|tanpa data pribadi/);
    expect(text).toMatch(lang === 'en' ? /no tracking of you from one site to another/ : /tanpa pelacakan Anda dari satu situs ke situs lain/);
  });
});

describe('the footer year is computed', () => {
  it.each(locales)('%s copy types no year', (lang) => {
    expect(LOCALES[lang].footer.holders).not.toMatch(/\d{4}/);
    expect(LOCALES[lang].footer.holders).toContain('© {year} PT Efolusi Dunia Teknologi.');
  });

  it.each([
    ['en', 2031, '© 2031 PT Efolusi Dunia Teknologi.'],
    ['id', 2040, '© 2040 PT Efolusi Dunia Teknologi.']
  ])('%s footer shows the current year (%i)', (lang, year, expected) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(Date.UTC(year, 5, 15)));
    expect(render(lang, 'privacy')).toContain(expected);
  });
});

describe('legal titles are sentence case', () => {
  const sentenceCase = (title) => {
    // Names (Efolusi, Pay) and acronyms such as (DPA) keep their capitals.
    const words = title
      .split(' · ')[0]
      .split(' ')
      .filter((w) => w !== 'Efolusi' && w !== 'Pay' && !/^\(?[A-Z]{2,}\)?$/.test(w));
    // Only the first word of the title may start with a capital.
    return words.slice(1).every((w) => w === w.toLowerCase());
  };

  it.each(locales)('%s page title, tab title and heading', (lang) => {
    const d = getDictionary(lang);
    for (const kind of ['privacy', 'terms', 'dpa', 'sla', 'aup', 'cookie', 'trust']) {
      expect(sentenceCase(d[kind].title), d[kind].title).toBe(true);
      expect(sentenceCase(d[kind].meta.title), d[kind].meta.title).toBe(true);
    }
  });

  it.each(locales)('%s footer names the terms and the privacy notice as their tab titles do', (lang) => {
    const d = getDictionary(lang);
    const legalColumn = Object.fromEntries(LOCALES[lang].footer.cols[3][1].map(([label, href]) => [href.split('/').pop(), label]));
    expect(legalColumn.terms).toBe(d.terms.meta.title.split(' · ')[0]);
    expect(legalColumn.privacy).toBe(d.privacy.meta.title.split(' · ')[0]);
  });

  it('llms.txt names the same titles', () => {
    const llms = read('app/llms.txt/route.js');
    expect(llms).not.toMatch(/Platform Terms|Platform Privacy Notice|platform terms|platform privacy|#refunds/);
    expect(llms).toMatch(/Efolusi terms of service/);
    expect(llms).toMatch(/Efolusi privacy notice/);
  });
});

describe('the language link', () => {
  it.each(locales)('names its language to browsers and assistive technology (%s)', (lang) => {
    const html = render(lang, 'terms');
    const other = LOCALES[lang].other;
    const link = html.match(/<a[^>]*data-slot="header-language"[^>]*>/)?.[0];
    expect(link).toBeDefined();
    expect(link).toContain(`href="/${other}/terms"`);
    expect(link).toMatch(new RegExp(`hreflang="${other}"`, 'i'));
    expect(link).toContain(`lang="${other}"`);
    expect(link).toContain(`aria-label="${LOCALES[lang].otherName} (${other.toUpperCase()})"`);
  });
});

describe.each(locales)('the sub-processor table of /%s/trust on a phone', (lang) => {
  /* Seen 2026-12-23: at 390 px the table was 520 px wide in a 356 px region, and its third column ("Region") was off
     screen with no cue. Under 560 px each row is now a block with a labelled line per column. */
  const html = render(lang, 'trust');
  const { head, rows } = getDictionary(lang).trust.sections.find((s) => s.id === 'sub-processors').blocks.find((b) => b?.table).table;

  it('gives every cell after the first the label of its column, hidden from screen readers, which read the headers', () => {
    const cells = [...html.matchAll(/<td role="cell"><span class="cell-label" aria-hidden="true">([^<]*)<\/span><span>([^<]*)<\/span><\/td>/g)];
    expect(cells.map((m) => m[1])).toEqual(rows.flatMap(() => head.slice(1)));
    expect(cells.map((m) => m[2].replace(/&amp;/g, '&'))).toEqual(rows.flatMap((row) => row.slice(1)));
  });

  it('keeps its table roles when the rows become blocks', () => {
    expect(html).toContain('<table class="table" role="table">');
    expect(html.match(/<tr role="row">/g)).toHaveLength(rows.length + 1);
    expect(html.match(/role="columnheader"/g)).toHaveLength(head.length);
    expect(html.match(/role="rowheader"/g)).toHaveLength(rows.length);
  });

  it('shows each row as a block under 560 px, with the labels and without the 520 px minimum width', () => {
    const css = read('app/rest.css');
    const phone = css.slice(css.indexOf('@media (max-width:560px){'));
    expect(css).toMatch(/\.legal-table \.cell-label\{display:none\}/);
    expect(phone).toMatch(/\.legal-table \.table\{min-width:0\}/);
    expect(phone).toMatch(/\.legal-table tbody,\.legal-table tr,\.legal-table tbody th,\.legal-table td\{display:block\}/);
    expect(phone).toMatch(/\.legal-table \.cell-label\{display:block;/);
  });
});

describe('a page heading on a narrow phone', () => {
  // "Pemberitahuan", in the Indonesian privacy title, is about 305 px wide at the phone size of a heading (44 px), and
  // the column of a phone under 340 px is under that. jsdom lays nothing out, so this reads the rules;
  // test/browser/sideways.e2e.js measures the pages.
  const site = read('app/site.css');

  it('steps the display size down under 340 px, by one rule', () => {
    expect(site).toContain('--display-phone:var(--text-5xl)');
    expect(site.match(/@media \(max-width:339px\)\{:root\{--display-phone:var\(--text-4xl\)\}\}/g)).toHaveLength(1);
    // Every phone rule of a heading's size takes the token, so no page keeps the larger size.
    const phone = [site, read('app/rest.css')].flatMap((css) => css.slice(css.indexOf('@media (max-width:760px){')).match(/^\s*[^{}\n]*\.t-(display|hero)\{[^}]*\}/gm));
    expect(phone).toHaveLength(4);
    for (const rule of phone) expect(rule).toContain('font-size:var(--display-phone)');
  });

  it('breaks a word that is still wider than its column, as a last guard', () => {
    const rules = site.match(/^\.t-display\{[^}]*\}/gm);
    expect(rules).toHaveLength(1);
    expect(rules[0]).toContain('overflow-wrap:break-word');
  });
});
