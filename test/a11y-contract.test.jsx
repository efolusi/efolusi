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

/* The pages kept from before the redesign: their <main> is #top, and they tell the header so. */
const keptPages = [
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

  it.each(keptPages)('%s points the skip link at its <main id="top" tabIndex={-1}>', (path) => {
    const source = read(path);
    expect(source).toContain('<SiteHeader lang={lang} skipTo="#top" />');
    // Without tabIndex the browser scrolls but leaves focus in the header.
    expect(source).toMatch(/<main id="top" tabIndex=\{-1\}/);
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
  it('runs Meridian\'s pre-paint script, with the request nonce, on every page and the 404', () => {
    for (const file of ['../app/[lang]/layout.js', '../app/global-not-found.js']) {
      const src = read(file);
      expect(src).toContain("import { themeInitScript } from '@efolusi/meridian/theme';");
      expect(src).toContain('<script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeInitScript() }} />');
      expect(src).toContain("const nonce = (await headers()).get('x-nonce') ?? undefined;");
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

  it('the lanes of about, still on a phone, carry no pause button there, so no dead target', () => {
    expect(site).toMatch(/@media \(max-width:760px\)\{[^@]*\.lanes \.art-pause\{display:none\}/);
  });

  it('the links of the pages are at least 44 px tall, and the picture pause buttons 44 px', () => {
    expect(phone(site)).toContain('.close .mails a,p > a.link,.tier .link,.table td a,.mailbox a{min-height:44px;display:inline-flex;align-items:center}');
    expect(phone(site)).toMatch(/\.art-pause\{right:12px;bottom:auto;top:12px;width:44px;height:44px\}/);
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

  it('from 761 to 1080 px product cards stand two a row, the App column under Experiments, the four rules two a row', () => {
    /* The approved rule. The group classes (.span-3 and .span-4 four and three across, .col-s8 beside .col-s4) beat the
       plain .pcard rule, so at 768 the cards stood three and four across and the App card ran 19 px past the edge. */
    const tablet = block(site, '@media (max-width:1080px) and (min-width:761px){');
    expect(tablet).toContain('.span-3>.pcard,.span-4>.pcard,.span-12>.pcard{grid-column:span 6}');
    expect(tablet).toContain('.wrap.pgrid>.col-s8,.wrap.pgrid>.col-s4{grid-column:1/-1}');
    expect(tablet).toContain('.feats>.col-s3{grid-column:span 6}');
  });

  it('a product row whose badge does not fit wraps it to the next line (at 320 px it stood 4 px past the edge)', () => {
    expect(site).toMatch(/\.prow \.name\{[^}]*display:flex;flex-wrap:wrap;/);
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

describe('the italic word in the cream band of the token, brand and careers pages', () => {
  /* It was painted brand-300 inline, made for the dark band of Meridian 1.x: 1.57:1 on the cream band of 2.x (axe,
     serious; it is on the live site too). It now takes the site's accent word, the accent edge. */
  const tokens = readFileSync(fileURLToPath(new URL('../node_modules/@efolusi/meridian/tokens/colors.css', import.meta.url)), 'utf8');
  const hex = (name) => tokens.match(new RegExp(`--${name}: (#[0-9A-Fa-f]{6});`))[1];
  const channel = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b); };
  const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

  it.each(['token', 'brand', 'careers'])('%s uses the accent class and no inline colour', (page) => {
    const source = read(`../app/[lang]/${page}/page.js`);
    expect(source).toContain('<span className="script accent">{d.closerEm}</span>');
    expect(source).not.toContain("var(--brand-300)");
  });

  it('the accent edge on the light band (brand-600 on brand-100) clears 3:1 for its 46 px text', () => {
    expect(read('../app/globals.css')).toContain('--accent-word: var(--accent-edge);');
    expect(contrast(hex('brand-600'), hex('brand-100'))).toBeGreaterThanOrEqual(3);
    expect(contrast(hex('brand-300'), hex('brand-100'))).toBeLessThan(3);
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
