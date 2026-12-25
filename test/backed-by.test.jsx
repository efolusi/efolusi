import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

/* "Backed by God" (owner, 2026-12-26): BACKED_BY_PLACEMENT=hero|footer|both chooses where it shows; unset shows none.
   The line is exactly the words, in English on both languages, muted, with no icon or mark beside it.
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
const HERO = '<span class="backed" lang="en">Backed by God</span>';
const FOOT = '<p class="t-small backed" lang="en">Backed by God</p>';

afterEach(() => {
  delete process.env.BACKED_BY_PLACEMENT;
});

describe.each(['en', 'id'])('Backed by God (%s)', (lang) => {
  it('unset: shows nowhere', async () => {
    const { html } = await render(lang, undefined);
    expect(html).not.toContain('Backed by');
  });

  it('hero: last in the hero fact row, after "Made in Indonesia", and not in the footer', async () => {
    const { hero, foot, html } = await render(lang, 'hero');
    expect(hero).toContain(HERO);
    expect(hero.indexOf(HERO)).toBeGreaterThan(hero.indexOf(lang === 'en' ? 'Made in Indonesia' : 'Dibuat di Indonesia'));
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
    expect(hero).toContain(HERO);
    expect(foot).toContain(FOOT);
    expect(html.match(/Backed by God/g)).toHaveLength(2);
  });

  it('an unknown value shows nowhere', async () => {
    expect((await render(lang, 'everywhere')).html).not.toContain('Backed by');
  });
});

describe('its look', async () => {
  const { readFileSync } = await import('node:fs');
  it('is muted and carries no icon or mark', () => {
    expect(readFileSync('app/site.css', 'utf8')).toContain('.hero-fact .backed{color:var(--text-muted)}');
    expect(readFileSync('app/chrome.css', 'utf8')).toContain('.foot-brand .backed{margin-top:-8px;color:var(--text-muted)}');
  });
});
