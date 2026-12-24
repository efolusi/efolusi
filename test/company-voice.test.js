import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { LOCALES } from '../app/dictionaries/site.mjs';
import { getDictionary, locales } from '../app/dictionaries/config.js';
import { GET as llms } from '../app/llms.txt/route.js';

/* The site speaks as an established company: it says what Efolusi builds and runs, never how small it is or how it
   is funded. Words that describe the company's size or money fail here wherever they stand: page copy, titles,
   descriptions and share text (all in the dictionaries), and llms.txt. The one allowed use is a word that describes
   the customer, such as the content line "for creators and small teams". */
const SIZE_WORDS = /\b(small|tiny|solo|self-funded|self funded|bootstrapped|just us|side project|kecil|didanai sendiri|dibiayai sendiri|tim kecil)\b/i;

/* Strings that use one of the words for the customer, not for Efolusi. */
const ABOUT_THE_CUSTOMER = new Set([
  'For creators and small teams who post every week.',
  'Untuk kreator dan tim kecil yang mengunggah setiap pekan.'
]);

/** Every string in a dictionary, with the path it sits at. */
function strings(value, path, out = []) {
  if (typeof value === 'string') out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((item, i) => strings(item, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) strings(item, `${path}.${key}`, out);
  return out;
}

describe('the site never describes the company as small or self-funded', () => {
  const texts = [
    ...locales.flatMap((lang) => strings(LOCALES[lang], `site.${lang}`)),
    ...locales.flatMap((lang) => strings(getDictionary(lang), `dictionary.${lang}`))
  ];

  it('reads the copy it guards', () => {
    expect(texts.length).toBeGreaterThan(500);
    expect(texts.some(([, text]) => ABOUT_THE_CUSTOMER.has(text))).toBe(true);
  });

  it('in the page copy, titles and descriptions of both languages', () => {
    const found = texts.filter(([, text]) => SIZE_WORDS.test(text) && !ABOUT_THE_CUSTOMER.has(text)).map(([path, text]) => `${path}: ${text}`);
    expect(found).toEqual([]);
  });

  it('in llms.txt', async () => {
    const body = await llms().text();
    const found = body.split('\n').filter((line) => SIZE_WORDS.test(line));
    expect(found).toEqual([]);
  });

  it('allows a size word only where it describes the customer', () => {
    for (const text of ABOUT_THE_CUSTOMER) expect(SIZE_WORDS.test(text)).toBe(true);
    expect(SIZE_WORDS.test('Every product is built by a small team running the whole stack.')).toBe(true);
    expect(SIZE_WORDS.test('Gabungkan, ubah, dan kecilkan PDF dan gambar.')).toBe(false);
  });
});

describe('the repository documents speak as the company and point at the one product list', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

  it('VISION.md calls Efolusi a company, not a studio (Studio is one of its products)', () => {
    expect(read('VISION.md')).not.toMatch(/\bstudio\b/);
  });

  it('README names PRODUCTS in app/dictionaries/site.mjs as the product list, not a file that does not exist', () => {
    const readme = read('README.md');
    expect(readme).toContain('The one product list is `PRODUCTS` in `app/dictionaries/site.mjs`');
    expect(readme).not.toMatch(/FACTS\.md|v0\.0\.N/);
  });

  it('CONTRIBUTING uses pnpm, as the README and CI do', () => {
    expect(read('CONTRIBUTING.md')).not.toMatch(/\bnpm (install|run)\b/);
  });
});

/* The legal text says who publishes the open-source command lines: their author, in person. The company builds and runs
   the products, so no copy of the site says "we publish the command lines" (EN) or "kami terbitkan / menerbitkan command
   line-nya" (ID). The about lead and the first contact answer say it the way the legal text does. */
describe('the site says the command lines are published by their author, as the legal text does', () => {
  const texts = [
    ...locales.flatMap((lang) => strings(LOCALES[lang], `site.${lang}`)),
    ...locales.flatMap((lang) => strings(getDictionary(lang), `dictionary.${lang}`))
  ];
  const WE_PUBLISH = /\bwe publish\b[^.]*\bcommand lines?\b|\bpublish(es)? the command lines\b|\bcommand line-nya kami terbitkan\b|\bmenerbitkan command line/i;

  it('no copy says the company publishes them', () => {
    expect(texts.filter(([, text]) => WE_PUBLISH.test(text)).map(([path, text]) => `${path}: ${text}`)).toEqual([]);
  });

  it.each([
    ['en', 'published by their author in person'],
    ['id', 'diterbitkan oleh pembuatnya secara pribadi']
  ])('the about lead and the first contact answer (%s) name the author as the publisher', (lang, phrase) => {
    expect(LOCALES[lang].about.lead).toContain(phrase);
    expect(LOCALES[lang].contact.faq[0][1]).toContain(phrase);
  });
});
