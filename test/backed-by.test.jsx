import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

/* "Backed by God": the home hero's fourth fact with Meridian's sun icon, and a muted line under the company line in
   the footer. The words are in English on both languages. */

vi.mock('next/navigation', () => ({ usePathname: () => '/en' }));
vi.mock('../app/components/SitePage.jsx', async () => {
  const { default: SiteFooter } = await import('../app/components/SiteFooter.jsx');
  return { default: ({ lang, children }) => <><main id="main">{children}</main><SiteFooter lang={lang} /></> };
});
const { default: Home } = await import('../app/[lang]/page.js');
const { Icon } = await import('../app/components/SiteParts.jsx');

const render = async (lang) => {
  const html = renderToStaticMarkup(await Home({ params: Promise.resolve({ lang }) }));
  const hero = html.slice(html.indexOf('class="hero-fact'), html.indexOf('class="hero-art'));
  const foot = html.slice(html.indexOf('<footer'));
  return { html, hero, foot };
};

describe.each(['en', 'id'])('Backed by God (%s)', (lang) => {
  it('hero: the fourth fact, so two columns pair products with command lines, Indonesia with God', async () => {
    const { hero } = await render(lang);
    const facts = [...hero.matchAll(/<\/svg>([^<]+)<\/span>/g)].map((m) => m[1]);
    expect(facts).toEqual(lang === 'en'
      ? ['13 products', 'Open-source command lines', 'Made in Indonesia', 'Backed by God']
      : ['13 produk', 'Command line open source', 'Dibuat di Indonesia', 'Backed by God']);
  });

  it('hero: a span holding the 16 px sun and its text, marked English, no class of its own', async () => {
    const sun = renderToStaticMarkup(<Icon name="sun" size={16} />);
    expect((await render(lang)).hero).toContain(`<span lang="en">${sun}Backed by God</span>`);
  });

  it('footer: right under the company line', async () => {
    const { foot } = await render(lang);
    expect(foot).toMatch(/<p class="t-small foot-tag">[^<]*<\/p><p class="t-small backed" lang="en">Backed by God<\/p>/);
  });

  it('shows in those two places only', async () => {
    expect((await render(lang)).html.match(/Backed by God/g)).toHaveLength(2);
  });
});

describe('its look', () => {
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

  it('footer: the line is muted', () => {
    expect(readFileSync('app/chrome.css', 'utf8')).toContain('.foot-brand .backed{margin-top:-8px;color:var(--text-muted)}');
  });
});
