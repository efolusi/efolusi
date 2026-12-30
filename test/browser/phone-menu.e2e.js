import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// The open phone menu at 390 px against the header standard, line 45 (SITE_URL: the OpenNext Worker preview,
// `pnpm preview`), in English and Indonesian, light and dark. Top to bottom: the five links as rows, Contact us full
// width, Sign in full width, then ONE row of boxed tools: the language (globe and ID or EN) and the theme (the icon
// alone, 44 by 44). No language link among the rows.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const VIEWS = ['en', 'id'].flatMap((lang) => ['light', 'dark'].map((theme) => [lang, theme]));

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

// Every visible link and button in the open panel, top to bottom, with its box and what it is.
const READ = `(() => {
  const panel = document.querySelector('.ef-site-header__panel');
  const p = panel.getBoundingClientRect();
  const inner = { left: p.left + parseFloat(getComputedStyle(panel).paddingLeft), right: p.right - parseFloat(getComputedStyle(panel).paddingRight) };
  // The words a person sees: text whose element is drawn, not a tip kept hidden or clipped to 1 px until hover.
  const shown = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t = '', n;
    while ((n = w.nextNode())) { const e = n.parentElement, r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.opacity !== '0') t += n.textContent; }
    return t.replace(/\s+/g, ' ').trim(); };
  const parts = [...panel.querySelectorAll('a, button')].filter((el) => el.getBoundingClientRect().height > 0).map((el) => {
    const r = el.getBoundingClientRect();
    const kind = el.closest('nav') ? 'link' : el.closest('.ef-site-header__panel-actions') ? (el.href.includes('/sign-in') ? 'account' : 'primary') : el.closest('[data-slot="header-tools"]') ? 'tool' : 'other';
    return { kind, slot: el.getAttribute('data-slot'), text: shown(el), lang: el.getAttribute('hreflang') ?? el.getAttribute('lang'), href: el.getAttribute('href'),
      top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  });
  return { inner, parts, rows: panel.querySelectorAll('[data-slot="header-tools"]').length };
})()`;

async function openMenu(tab) {
  // the button answers only once React has taken the page over
  await tab.ev(`new Promise((done, fail) => { let tries = 0; const open = () => { const b = document.querySelector('.ef-site-header__menu'); if (b.getAttribute('aria-expanded') === 'true') return done(1); if (++tries > 50) return fail(new Error('the menu did not open')); b.click(); setTimeout(open, 100); }; open(); })`);
  await tab.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))');
}

describe('the phone menu at 390 px (header standard, line 45)', () => {
  it.each(VIEWS)('/%s %s: links as rows, Contact us, Sign in, then one row of 44 px tools', async (lang, theme) => {
    const tab = await chrome.open(`${SITE}/${lang}`, { width: 390, theme });
    try {
      await openMenu(tab);
      const { inner, parts, rows } = await tab.ev(READ);
      const signIn = `https://my.efolusi.com/sign-in?lang=${lang}`;

      // the order, top to bottom
      expect(parts.map((part) => part.kind)).toEqual(['link', 'link', 'link', 'link', 'link', 'primary', 'account', 'tool', 'tool']);
      for (let i = 1; i < parts.length; i++) {
        if (parts[i].kind !== 'tool' || parts[i - 1].kind !== 'tool') expect(parts[i].top, `${parts[i].text} under ${parts[i - 1].text}`).toBeGreaterThanOrEqual(parts[i - 1].bottom - 1);
      }
      const [primary, account] = parts.filter((part) => part.kind === 'primary' || part.kind === 'account');
      expect(primary.href).toBe(`/${lang}/contact`);
      expect(account.href).toBe(signIn);

      // the rows and the two actions take the panel's full width
      for (const part of parts.filter((x) => x.kind !== 'tool')) {
        expect(part.left, `${part.text} left`).toBeLessThanOrEqual(inner.left + 1);
        expect(part.right, `${part.text} right`).toBeGreaterThanOrEqual(inner.right - 1);
        expect(part.height, `${part.text} height`).toBeGreaterThanOrEqual(44);
      }

      // one row of tools: the language then the theme, one top, 44 px high, the theme 44 by 44, each under half the width
      expect(rows).toBe(1);
      const tools = parts.filter((part) => part.kind === 'tool');
      expect(tools.map((tool) => tool.slot)).toEqual(['header-language', 'theme-toggle']);
      expect(Math.abs(tools[0].top - tools[1].top)).toBeLessThanOrEqual(1);
      for (const tool of tools) {
        expect(Math.abs(tool.height - 44), `${tool.slot} height ${tool.height}`).toBeLessThanOrEqual(1);
        expect(tool.width).toBeLessThan((inner.right - inner.left) / 2);
      }
      const [language, toggle] = tools;
      expect(Math.abs(toggle.width - 44)).toBeLessThanOrEqual(1);
      expect(toggle.text).toBe('');
      expect(language.text).toBe(lang === 'en' ? 'ID' : 'EN');
      expect(tools[0].top).toBeGreaterThanOrEqual(account.bottom);

      // no language among the rows
      for (const part of parts.filter((x) => x.kind !== 'tool')) {
        expect(part.lang, `${part.text} is a language link`).toBeNull();
        expect(part.text).not.toMatch(/^(English|Bahasa Indonesia)$/);
      }
    } finally {
      await tab.close();
    }
  });
});
