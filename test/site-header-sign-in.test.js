import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { locales } from '../app/dictionaries/config.js';

vi.mock('next/navigation', () => ({ usePathname: () => '/en' }));

const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');

/* A signed-in visitor who follows `next=` is sent straight back to the page they
   came from, so the button looks dead. Without it they land on /account. */
/* The server render cannot show the bug: the old code added next= in an effect,
   after the first render. So the source is checked as well. */
describe('the header Sign in links carry no next parameter', () => {
  const source = readFileSync(new URL('../app/components/SiteHeader.jsx', import.meta.url), 'utf8');

  it('the source builds no next, returnTo or window.location', () => {
    expect(source).not.toMatch(/next=/);
    expect(source).not.toMatch(/returnTo/);
    expect(source).not.toMatch(/window\.location/);
  });

  for (const lang of locales) {
    const html = renderToStaticMarkup(createElement(SiteHeader, { lang }));
    const mine = [...html.matchAll(/<a\b[^>]*href="(https:\/\/my\.[^"]*)"[^>]*>/g)].map((m) => m[1]);

    it(`${lang}: the header button and the menu button both go to my sign-in with the language only`, () => {
      expect(mine).toEqual([`https://my.efolusi.com/sign-in?lang=${lang}`, `https://my.efolusi.com/sign-in?lang=${lang}`]);
    });

    it(`${lang}: no link in the header sends next=`, () => {
      expect(html).not.toMatch(/[?&]next=/);
    });
  }
});
