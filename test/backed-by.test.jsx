import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

/* "Backed by God" (owner, 2026-12-26): BACKED_BY_PLACEMENT=hero|footer|both chooses where it shows; unset shows none.
   The line is exactly the words, in English on both languages: in the hero the fourth fact with Meridian's sun icon,
   in the footer a muted line.
   Render plan: /en and /id at 1440 and 390 px, light and dark, once per placement (hero, footer, both). */

vi.mock('next/navigation', () => ({ usePathname: () => '/en' }));
vi.mock('../app/components/SitePage.jsx', async () => {
  const { default: SiteFooter } = await import('../app/components/SiteFooter.jsx');
  return { default: ({ lang, children }) => <><main id="main">{children}</main><SiteFooter lang={lang} /></> };
});
const { default: Home } = await import('../app/[lang]/page.js');

const render = async (lang, placement) => {
  if (placement === undefined) delete process.env.BACKED_BY_PLACEMENT;
  else process.env.BACKED_BY_PLACEMENT = placement;
  const html = renderToStaticMarkup(await Home({ params: Promise.resolve({ lang }) }));
  const hero = html.slice(html.indexOf('class="hero-fact'), html.indexOf('class="hero-art'));
  const foot = html.slice(html.indexOf('<footer'));
  return { html, hero, foot };
};
const HERO_FACT = /<span lang="en"><svg class="i" width="16" height="16"[^>]*>[\s\S]*?<\/svg>Backed by God<\/span>/;
const FOOT = '<p class="t-small backed" lang="en">Backed by God</p>';

afterEach(() => {
  delete process.env.BACKED_BY_PLACEMENT;
});

describe.each(['en', 'id'])('Backed by God (%s)', (lang) => {
  it('unset: shows nowhere', async () => {
    const { html } = await render(lang, undefined);
    expect(html).not.toContain('Backed by');
  });

  it('hero: a sibling of the other facts, the same markup: a span holding a 16 px icon and its text, no class of its own', async () => {
    const { hero } = await render(lang, 'hero');
    const facts = [...hero.matchAll(/<span( lang="en")?><svg class="i" width="16" height="16"[^>]*>[\s\S]*?<\/svg>([^<]+)<\/span>/g)].map((m) => m[2]);
    expect(facts).toHaveLength(4);
    expect(facts[3]).toBe('Backed by God');
  });

  it('hero: its icon is Meridian\'s sun', async () => {
    const { renderToStaticMarkup: r } = await import('react-dom/server');
    const { Icon } = await import('../app/components/SiteParts.jsx');
    const sun = r(<Icon name="sun" size={16} />);
    expect((await render(lang, 'hero')).hero).toContain(`${sun}Backed by God`);
  });

  it('hero: last in the hero fact row, after "Made in Indonesia", and not in the footer', async () => {
    const { hero, foot, html } = await render(lang, 'hero');
    expect(hero).toMatch(HERO_FACT);
    expect(hero.search(HERO_FACT)).toBeGreaterThan(hero.indexOf(lang === 'en' ? 'Made in Indonesia' : 'Dibuat di Indonesia'));
    expect(foot).not.toContain('Backed by');
    expect(html.match(/Backed by God/g)).toHaveLength(1);
  });

  it('footer: right under the company line, and not in the hero', async () => {
    const { hero, foot } = await render(lang, 'footer');
    expect(foot).toMatch(new RegExp(`<p class="t-small foot-tag">[^<]*</p>${FOOT}`));
    expect(hero).not.toContain('Backed by');
  });

  it('both: once in the hero and once in the footer', async () => {
    const { hero, foot, html } = await render(lang, 'both');
    expect(hero).toMatch(HERO_FACT);
    expect(foot).toContain(FOOT);
    expect(html.match(/Backed by God/g)).toHaveLength(2);
  });

  it('hero: the four facts in reading order, so two columns pair products with command lines, Indonesia with God', async () => {
    const { hero } = await render(lang, 'hero');
    const facts = [...hero.matchAll(/<\/svg>([^<]+)<\/span>/g)].map((m) => m[1]);
    expect(facts).toEqual(lang === 'en'
      ? ['13 products', 'Open-source command lines', 'Made in Indonesia', 'Backed by God']
      : ['13 produk', 'Command line open source', 'Dibuat di Indonesia', 'Backed by God']);
  });

  it('an unknown value shows nowhere', async () => {
    expect((await render(lang, 'everywhere')).html).not.toContain('Backed by');
  });
});

describe('its look', async () => {
  const { readFileSync } = await import('node:fs');
  const site = readFileSync('app/site.css', 'utf8');
  const rules = (selector) => [...site.matchAll(new RegExp(`${selector.replace(/\./g, '\\.')}\\{([^}]*)\\}`, 'g'))].map((m) => m[1]);

  it('hero: two columns at every width, spaced by the spacing tokens', () => {
    expect(rules('.hero-fact')).toEqual(['margin-top:var(--space-8);display:grid;grid-template-columns:repeat(2,minmax(0,max-content));gap:var(--space-2) var(--space-6)']);
  });

  it('hero: a long label wraps in its cell, and the icon keeps its size on the first line', () => {
    const [span] = rules('.hero-fact span');
    expect(span).toContain('display:flex;align-items:flex-start;');
    expect(span).not.toContain('nowrap');
    expect(rules('.hero-fact svg')[0]).toContain('flex:none;width:16px;height:16px;margin-top:calc((1lh - 16px)/2);');
  });

  it('in the hero takes the facts\' own look; in the footer it is muted', () => {
    expect(site).not.toContain('.hero-fact .backed');
    expect(readFileSync('app/chrome.css', 'utf8')).toContain('.foot-brand .backed{margin-top:-8px;color:var(--text-muted)}');
  });
});
