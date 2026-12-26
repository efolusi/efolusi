import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { locales } from '../app/dictionaries/config.js';
import { LOCALES, STATUS } from '../app/dictionaries/site.mjs';

vi.mock('next/navigation', () => ({ usePathname: () => '/en' }));
const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');
const { default: SiteFooter } = await import('../app/components/SiteFooter.jsx');

const read = (relativePath) => readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), 'utf8');
const chrome = read('../app/chrome.css');
const site = read('../app/site.css');

/* Every page outside the five of 2026-12-22 sits in the same frame: SitePage, whose <main id="main"> the skip link
   reaches. */
const framedPages = [
  '../app/components/NotFoundView.jsx',
  '../app/components/LegalDocument.jsx',
  '../app/[lang]/brand/page.js',
  '../app/[lang]/careers/page.js',
  '../app/[lang]/token/page.js',
  '../app/[lang]/newsletter/confirmed/page.js'
];

describe('skip link', () => {
  it.each(locales)('has a %s label', (lang) => {
    expect(LOCALES[lang].skip).toMatch(/\S/);
  });

  it.each(locales)('is the first link of the header (%s) and points at #main by default', (lang) => {
    const html = renderToStaticMarkup(<SiteHeader lang={lang} />);
    expect(html.match(/<a\b[^>]*>/)[0]).toBe('<a class="skip" href="#main">');
  });

  it('the redesigned pages put their content in <main id="main">', () => {
    expect(read('../app/components/SitePage.jsx')).toContain('<main id="main">{children}</main>');
  });

  it.each(framedPages)('%s renders inside SitePage, with no <main> or skip target of its own', (path) => {
    const source = read(path);
    expect(source).toContain('<SitePage lang={lang}>');
    expect(source).not.toMatch(/<main\b|skipTo=/);
  });
});

describe('footer status link', () => {
  it.each(locales)('points at the public uptime page (%s)', (lang) => {
    expect(STATUS).toBe('https://stats.uptimerobot.com/SrVLCmD6V7');
    const html = renderToStaticMarkup(<SiteFooter lang={lang} />);
    expect(html).toContain(`<a class="link t-small nowrap" href="${STATUS}" rel="noopener">${lang === 'id' ? 'Status layanan' : 'Service status'}</a>`);
  });
});

describe('theme control (Meridian contract)', () => {
  it('runs Meridian\'s pre-paint script on every page and the 404', () => {
    for (const file of ['../app/[lang]/layout.js', '../app/global-not-found.js']) {
      expect(read(file)).toContain("import { themeInitScript } from '@efolusi/meridian/theme';");
    }
    // Every page and both 404s are prerendered: the script carries no nonce, the CSP names it by hash
    // (app/_lib/script-hashes.js).
    for (const file of ['../app/[lang]/layout.js', '../app/global-not-found.js']) {
      expect(read(file)).toContain('<script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeInitScript() }} />');
      expect(read(file)).not.toContain('nonce={');
    }
  });

  it('the header buttons swap the theme with Meridian\'s own functions, so the stored choice is the one the script reads', () => {
    const button = read('../app/components/ThemeButton.jsx');
    expect(button).toContain("from '@efolusi/meridian/theme';");
    for (const fn of ['swapTheme(', 'writeThemePreference(next)', 'applyTheme(next)']) expect(button).toContain(fn);
  });

  it('keeps no site-made theme storage or second theme script', () => {
    for (const file of ['../app/components/ThemeToggle.jsx', '../app/components/ThemeInit.jsx', '../app/_lib/theme-init.js']) {
      expect(existsSync(new URL(file, import.meta.url))).toBe(false);
    }
    for (const file of ['../app/components/ThemeButton.jsx', '../app/components/SiteHeader.jsx', '../app/components/SitePage.jsx']) {
      expect(read(file)).not.toMatch(/localStorage|efo-theme/);
    }
  });
});

describe('touch targets on a phone (760 px and down)', () => {
  const phone = (css) => css.slice(css.indexOf('@media (max-width:760px){'));

  it('the header buttons are 44 px', () => {
    expect(phone(chrome)).toContain('.menu-btn{display:inline-flex;width:44px;height:44px}');
    expect(phone(chrome)).toContain('.icon-btn{width:44px;height:44px}');
  });

  it('every footer link and the logo are at least 44 px tall', () => {
    expect(phone(chrome)).toContain('.foot-col a,.foot-bottom a,.logo{min-height:44px;display:inline-flex;align-items:center}');
  });

  it('the links of the pages are at least 44 px tall', () => {
    expect(phone(site)).toContain('p > a.link,.tier .link,.table td a,.mailbox a{min-height:44px;display:inline-flex;align-items:center}');
  });
});

describe('the header bar', () => {
  it('puts the menu at the left, 32 px after the wordmark, and the tools at the right', () => {
    expect(chrome).toContain('.site-header > .wrap{height:72px;display:flex;align-items:center;justify-content:space-between;gap:24px}');
    expect(chrome).toContain('.nav-links{display:flex;gap:4px;margin-left:8px}');
    expect(chrome).toContain('.head-actions{display:flex;gap:8px;align-items:center;margin-left:auto}');
  });
});

describe('layout rules found by the overflow walk', () => {
  /* The text of the @media block that starts with `head`, braces matched. */
  const block = (css, head) => {
    const at = css.indexOf(head);
    if (at === -1) return '';
    let depth = 0;
    for (let i = at + head.length - 1; i < css.length; i += 1) {
      if (css[i] === '{') depth += 1;
      if (css[i] === '}') depth -= 1;
      if (depth === 0) return css.slice(at + head.length, i);
    }
    return '';
  };

  it('from 761 to 1080 px product cards stand two a row, the four rules two a row', () => {
    /* The approved rule. The group classes (.span-3 and .span-4 four and three across) beat the plain .pcard rule, so
       at 768 the cards stood three and four across. Experiments and App are separate sections since 2026-12-25. */
    const tablet = block(site, '@media (max-width:1080px) and (min-width:761px){');
    expect(tablet).toContain('.span-3>.pcard,.span-4>.pcard{grid-column:span 6}');
    expect(tablet).toContain('.feats>.col-s3{grid-column:span 6}');
  });

  it('a product row whose badge does not fit wraps it to the next line (at 320 px it stood 4 px past the edge)', () => {
    expect(site).toMatch(/\.prow \.name\{[^}]*display:flex;flex-wrap:wrap;/);
  });
});

describe('a product row keeps the same space inside its hover ground', () => {
  /* Seen: the row had padding above and below only, so on hover its logo sat flush against the left edge of the
     tinted ground. */
  const rules = [...site.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .flatMap(([, selectors, body]) => selectors.split(',').map((selector) => [selector.trim(), body.split(';')]));
  /* the rules that style the row itself: not its children and not its divider */
  const row = rules.filter(([selector]) => /\.prow(?![\w-])(:(?!:)[\w-]+(\([^)]*\))?)*$/.test(selector));
  const spacing = (declarations) => declarations.filter((d) => /^\s*(padding|margin)(-[\w-]+)?\s*:/.test(d));

  it('pads all four sides alike at rest, and bleeds by that much so the logo stays on the card edge', () => {
    const rest = row.filter(([selector]) => selector === '.prow').flatMap(([, declarations]) => spacing(declarations));
    expect(rest).toEqual(['padding:var(--space-4)', 'margin-inline:calc(-1 * var(--space-4))']);
  });

  it('no hover, focus or width rule changes that space, so the logo never moves', () => {
    expect(row.map(([selector]) => selector)).toContain('a.prow:hover');
    expect(row.filter(([selector]) => selector !== '.prow').flatMap(([, declarations]) => spacing(declarations))).toEqual([]);
  });
});

describe('a touch never leaves a hover look behind', () => {
  it.each([['app/chrome.css', chrome], ['app/site.css', site]])('every :hover rule of %s sits inside @media (hover:hover)', (_name, css) => {
    let depth = 0;
    const stack = [];
    const outside = [];
    let selector = '';
    for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
      if (ch === '{') {
        stack.push(selector.trim());
        if (/:hover/.test(selector) && !stack.some((s) => s.startsWith('@media (hover:hover)'))) outside.push(selector.trim());
        selector = '';
        depth += 1;
      } else if (ch === '}') {
        stack.pop();
        selector = '';
        depth -= 1;
      } else if (ch === ';') selector = '';
      else selector += ch;
    }
    expect(depth).toBe(0);
    expect(outside).toEqual([]);
  });
});

describe('headings of the older copy are one plain line', () => {
  /* The copy writes some headings around an accent word (heroA, heroEm, heroB). The approved design has no italic
     accent word, so every page joins the parts into one line (plainHead) and no page paints a script word. */
  it('no page or component renders the old script accent', () => {
    for (const path of [...framedPages, '../app/components/SiteParts.jsx']) expect(read(path)).not.toMatch(/script accent|className="script/);
  });
});

describe('the phone menu panel', () => {
  /* The open panel has a .wrap of its own; a bar rule written as `.site-header .wrap` laid it out as one 72 px row of
     links and buttons over the page (seen in the walk at 390 and 820). The bar rules name the bar's own .wrap. */
  it('the bar rules reach only the bar, so the panel stacks its links and actions', () => {
    expect(chrome).toContain('.site-header > .wrap{height:72px;display:flex;align-items:center;justify-content:space-between;gap:24px}');
    expect(chrome).toContain('.site-header > .wrap{height:64px}');
    expect(chrome).not.toMatch(/\.site-header \.wrap\{[^}]*(height|display)/);
    expect(chrome).toContain('.mnav nav{display:flex;flex-direction:column}');
    expect(chrome).toContain('.mnav-actions{display:flex;flex-direction:column;gap:12px;margin-top:24px}');
  });
});
