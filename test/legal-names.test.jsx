import { readdirSync, readFileSync, statSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { getDictionary, locales } from '../app/dictionaries/config.js';
import LegalDocument from '../app/components/LegalDocument.jsx';
import { GET as llms } from '../app/llms.txt/route.js';

vi.mock('next/navigation', () => ({ usePathname: () => globalThis.__pathname }));
// SitePage reads the request headers (the nonce); outside a request it is the header, <main id="main"> and footer.
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('../app/components/SitePage.jsx', async () => {
  const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');
  const { default: SiteFooter } = await import('../app/components/SiteFooter.jsx');
  return { default: ({ lang, children }) => <><SiteHeader lang={lang} /><main id="main">{children}</main><SiteFooter lang={lang} /></> };
});
// social-icons.js holds JSX in a .js file, which Vitest does not transform; the icons are not under test.
vi.mock('../app/lib/social-icons.js', () => ({ SocialIcon: () => null }));

/* Owner, 2026-12-02 (EF100): the legal pages name only products that exist ("ya hapus" for Relay, Loop, Runa and
   Sanctum), the payment service is "Efolusi Pay" ("efolusi pay"), and the legal name has no dot ("sesuai eyd itu
   tidak pake titik PT Efolusi Dunia Teknologi"). ZOYYA, the old product archived as zoyya-legacy on 2026-11-25, left the
   same way (the chief's decision under the owner's ask rule, 2026-12-02). The name came back for a new product, the
   host firewall of the security and operations line (portfolio of 2026-12-19), so zoyya is no longer on the list. */

const KINDS = ['terms', 'privacy', 'dpa', 'sla', 'aup', 'cookie', 'trust'];
/* The product use. "relay" and "loop" in lower case are plain words, so those two match only as Relay or RELAY, Loop or LOOP.
   "runa" and "sanctum" are no ordinary words, so they match in any case. */
const RETIRED_CASED = /\b(Relay|RELAY|Loop|LOOP)\b/g;
const RETIRED_ANY_CASE = /\b(runa|sanctum)\b/gi;
const retired = (value) => [...(value.match(RETIRED_CASED) ?? []), ...(value.match(RETIRED_ANY_CASE) ?? [])];
const DOTTED = /\bPT\./g;
/* "Pay" as the name of the service without "Efolusi" in front. "Payments" and "Pembayaran" are other words. */
const BARE_PAY = /(?<!Efolusi )\bPay\b/g;
const HAS_BARE_PAY = /(?<!Efolusi )\bPay\b/;

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const walk = (dir) =>
  readdirSync(new URL(`../${dir}/`, import.meta.url)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(new URL(`../${rel}`, import.meta.url)).isDirectory() ? walk(rel) : [rel];
  });
/* Every string inside a dictionary value. */
const strings = (value) =>
  typeof value === 'string'
    ? [value]
    : Array.isArray(value)
      ? value.flatMap(strings)
      : value && typeof value === 'object'
        ? Object.values(value).flatMap(strings)
        : [];
const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").trim();
/* Labels a visitor reads as a name: link texts and headings. */
const labels = (html) => [...html.matchAll(/<(a|h1|h2|h3)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => text(m[2])).filter(Boolean);

function page(lang, kind) {
  globalThis.__pathname = `/${lang}/${kind}`;
  const dict = getDictionary(lang);
  return renderToStaticMarkup(<LegalDocument name={kind} doc={dict[kind]} lang={lang} />);
}

describe.each(locales)('legal pages name only what exists (%s)', (lang) => {
  describe.each(KINDS)('/%s', (kind) => {
    const html = page(lang, kind);
    const title = getDictionary(lang)[kind].meta.title;

    it('names no retired product: Relay, Loop, Runa, Sanctum, ZOYYA', () => {
      expect(retired(text(html))).toEqual([]);
      expect(retired(title)).toEqual([]);
    });

    it('writes the legal name without a dot', () => {
      expect(html.match(DOTTED) ?? []).toEqual([]);
    });

    it('names the payment service "Efolusi Pay" in the tab title, headings and link texts', () => {
      const bare = [title, ...labels(html)].filter((label) => HAS_BARE_PAY.test(label));
      expect(bare).toEqual([]);
    });

    it('says "Efolusi" once in the tab title', () => {
      expect(title.match(/Efolusi/g)?.length ?? 0).toBeLessThanOrEqual(1);
    });
  });
});

describe('the rest of what a visitor or a crawler reads', () => {
  it('llms.txt names no retired product, no dotted legal name and no bare Pay', async () => {
    const body = await llms().text();
    expect(retired(body)).toEqual([]);
    expect(body.match(DOTTED) ?? []).toEqual([]);
    expect(body.match(BARE_PAY) ?? []).toEqual([]);
  });

  it.each(locales)('no text of any page names a retired product or the dotted legal name (%s)', (lang) => {
    /* Every string the pages are built from: home, portfolio, about, careers, token, brand, 404, the legal documents. */
    const all = JSON.stringify(getDictionary(lang));
    expect(retired(all)).toEqual([]);
    expect(all.match(DOTTED) ?? []).toEqual([]);
  });

  it.each(locales)('no text outside the legal documents names the payment service a bare "Pay" (%s)', (lang) => {
    /* Home, portfolio (its lede), about, careers, token, brand, 404, header and footer: every sentence, not only labels. */
    const dict = getDictionary(lang);
    const outside = Object.fromEntries(Object.entries(dict).filter(([key]) => !KINDS.includes(key)));
    expect(strings(outside).filter((value) => HAS_BARE_PAY.test(value))).toEqual([]);
  });

  it.each(locales)('the platform sentences of the terms and the privacy notice say "Efolusi Pay" (%s)', (lang) => {
    /* The Efolusi Pay text (the #pay sections and the blocks from a pay-* sub-heading on) is the owner's and defines
       "Pay" after naming "Efolusi Pay" in full; every other sentence names the service in full. */
    const dict = getDictionary(lang);
    const platform = ['terms', 'privacy'].flatMap((kind) =>
      dict[kind].sections
        .filter((section) => section.id !== 'pay')
        .flatMap((section) => {
          const end = section.blocks.findIndex((block) => block && block.h3 && String(block.id).startsWith('pay-'));
          return [section.head, ...strings(end === -1 ? section.blocks : section.blocks.slice(0, end))];
        })
    );
    expect(platform.filter((value) => HAS_BARE_PAY.test(value))).toEqual([]);
  });

  it('no source file under app/ writes a bare "Pay", a retired product or the dotted legal name', () => {
    /* Pages also hold text outside the dictionaries (the portfolio heading is written in its page.js). The legal
       dictionaries are read above, with the owner's Efolusi Pay text left out. */
    const found = [];
    for (const file of walk('app')) {
      if (!/\.(jsx?|mjs|ts)$/.test(file) || /\.test\.[jm]?jsx?$/.test(file) || /dictionaries\/legal-(en|id)\.js$/.test(file)) continue;
      const source = read(file);
      for (const hit of [...(source.match(BARE_PAY) ?? []), ...retired(source), ...(source.match(DOTTED) ?? [])]) found.push(`${file}: ${hit}`);
    }
    expect(found).toEqual([]);
  });

  it.each(['LICENSE', 'CONTRIBUTING.md', 'VISION.md', 'README.md', 'SECURITY.md', 'package.json', 'app/[lang]/layout.js'])(
    '%s writes the legal name without a dot',
    (path) => {
      expect(read(path).match(DOTTED) ?? []).toEqual([]);
    }
  );
});
