import { describe, expect, it } from 'vitest';

import { getDictionary, locales } from '../app/dictionaries/config.js';

/* The home page and the portfolio page are built from the `home` dictionary; the portfolio page also takes its lede
   as its meta description. No product signs in with the Efolusi account or bills through Efolusi Pay today: the
   command lines run on the user's machine with no account, and the Efolusi Pay terms are a draft not in effect. So these
   pages may not say that products share an account or billing. The account and Pay are described only on the legal
   pages and in llms.txt, in the words of the terms. */

const CLAIM = /billing|tagihan|Efolusi Pay|Efolusi account|akun Efolusi/i;

const strings = (value) =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

describe('home and portfolio text claim no shared account or billing', () => {
  it.each(locales)('%s: no string of the home dictionary names billing, Efolusi Pay or the Efolusi account', (lang) => {
    const home = getDictionary(lang).home;
    const all = strings(home);
    // The portfolio lede is among the strings read, so the check covers the sentence that made the claim.
    expect(all).toContain(home.portfolio.lede);
    expect(all.filter((text) => CLAIM.test(text))).toEqual([]);
  });
});
