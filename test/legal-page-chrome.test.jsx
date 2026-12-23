import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getDictionary, locales } from '../app/dictionaries/config.js';
import { LOCALES } from '../app/dictionaries/site.mjs';
import LegalDocument from '../app/components/LegalDocument.jsx';

vi.mock('next/navigation', () => ({ usePathname: () => globalThis.__pathname }));
// SitePage reads the request headers (the nonce); outside a request it is the header, <main id="main"> and footer.
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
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
      expect(html).toContain('<header class="nav site-header">');
      expect(html).toContain('<footer class="closing site-footer">');
      expect(html).toContain(`<h1 class="t-display enter">${getDictionary(lang)[kind].title}</h1>`);
    });

    it('has the theme buttons, in the page language', () => {
      expect(html).toContain(`aria-label="${LOCALES[lang].theme}"`);
    });

    it('has the language switch to the same page, with hreflang and lang', () => {
      const link = html.match(/<a[^>]*class="icon-btn lang hide-s"[^>]*>/)?.[0];
      expect(link).toBeDefined();
      expect(link).toContain(`href="/${other}/${kind}"`);
      // React writes the attribute as hrefLang; HTML attribute names are case-insensitive.
      expect(link).toMatch(new RegExp(`hreflang="${other}"`, 'i'));
      expect(link).toContain(`lang="${other}"`);
    });

    it('puts the page body in the skip link target', () => {
      expect(html).toContain('<a class="skip" href="#main">');
      expect(html).toContain('<main id="main">');
    });

    it('lists every section in both "On this page" lists, numbered, and the six other documents at the end', () => {
      const doc = getDictionary(lang)[kind];
      for (const s of doc.sections) expect(html.split(`href="#${s.id}" data-sec="${s.id}"`).length - 1, s.id).toBe(2);
      expect(html).toContain(`<nav aria-label="${doc.contentsHead}">`);
      const others = ['privacy', 'terms', 'dpa', 'sla', 'aup', 'cookie', 'trust'].filter((k) => k !== kind);
      const at = html.indexOf('class="legal-list sec-body"');
      const list = html.slice(at, html.indexOf('</section>', at));
      for (const k of others) expect(list).toContain(`href="/${lang}/${k}"`);
      expect(list).not.toContain(`href="/${lang}/${kind}"`);
    });

    it('links the legal column of the footer to the terms and the privacy notice only; the security page links the Efolusi Pay drafts', () => {
      const footer = html.slice(html.indexOf('<footer'));
      const at = footer.indexOf(`<b>${LOCALES[lang].footer.cols[3][0]}</b>`);
      const column = footer.slice(at, footer.indexOf('</div>', at));
      expect([...column.matchAll(/href="([^"]+)"/g)].map((m) => m[1])).toEqual([`/${lang}/privacy`, `/${lang}/terms`]);
      for (const page of ['dpa', 'sla', 'aup', 'cookie', 'trust']) expect(footer).not.toContain(`href="/${lang}/${page}"`);
      expect(LOCALES[lang].security.pay.map(([, , , href]) => href)).toEqual(
        ['trust', 'dpa', 'sla', 'aup', 'cookie'].map((page) => `https://efolusi.com/${lang}/${page}`)
      );
    });
  });
});

describe('the security page names the Efolusi Pay documents and Web Analytics as the legal pages do', () => {
  it.each(locales)('%s: each Pay card and legal row carries the title of its document, one name per document', (lang) => {
    const d = getDictionary(lang);
    const titles = { trust: d.trust.title, dpa: d.dpa.title, sla: d.sla.title, aup: d.aup.title, cookie: d.cookie.title };
    const named = [...LOCALES[lang].security.pay.map(([, label, , href]) => [label, href]), ...LOCALES[lang].security.legal.map(([label, , href]) => [label, href])];
    for (const [label, href] of named) {
      const page = href.split('/').pop();
      if (page in titles && page !== 'trust') expect(titles[page].toLowerCase(), `${label} ${href}`).toContain(label.toLowerCase());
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

describe('the language link (EF38)', () => {
  it.each(locales)('names its language to browsers and assistive technology (%s)', (lang) => {
    const html = render(lang, 'terms');
    const other = LOCALES[lang].other;
    expect(html).toMatch(new RegExp(`<a class="icon-btn lang hide-s" href="/${other}/terms" hreflang="${other}" lang="${other}" aria-label="${LOCALES[lang].otherName}">`, 'i'));
  });
});
