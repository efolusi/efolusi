import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// The header by keyboard alone (SITE_URL: the OpenNext Worker preview, `pnpm preview`), in English and Indonesian,
// light and dark: Tab reaches each part in the order it is read, and each part shows where the focus is. At 1440 px
// that is the whole bar. At 390 px it is the bar, then the menu: opened with Enter, which puts the focus on its first
// link, its parts next in the order of the header standard, shut with Escape, which puts the focus back on its button.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const VIEWS = ['en', 'id'].flatMap((lang) => ['light', 'dark'].map((theme) => [lang, theme]));
const links = (lang) => ['products', 'about', 'security', 'careers', 'token'].map((page) => `/${lang}/${page}`);
const signIn = (lang) => `https://my.efolusi.com/sign-in?lang=${lang}`;
const other = (lang) => (lang === 'en' ? '/id' : '/en');
const GITHUB = 'https://github.com/efolusi/efolusi';

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

const press = async (tab, key, code, more = {}) => {
  await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...more });
  await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
};

// The part that has the focus, and whether it draws an outline or a shadow it did not have at rest.
const FOCUSED = `new Promise((done) => setTimeout(() => {
  const el = document.activeElement;
  const s = getComputedStyle(el);
  const name = el.matches('.ef-site-header__menu') ? 'menu' : el.matches('[data-slot="theme-toggle"]') ? 'theme' : el.getAttribute('href');
  const shown = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== (el.dataset.rest ?? 'none');
  done({ name, shown });
}, 300))`;

async function open(path, view) {
  const tab = await chrome.open(`${SITE}${path}`, view);
  await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await tab.ev(`document.querySelectorAll('.ef-skip, .site-header a, .site-header button').forEach((el) => { el.dataset.rest = getComputedStyle(el).boxShadow; })`);
  return tab;
}

async function tabThrough(tab, count) {
  const stops = [];
  for (let i = 0; i < count; i++) {
    await press(tab, 'Tab', 9);
    stops.push(await tab.ev(FOCUSED));
  }
  return stops;
}

const names = (stops) => stops.map((stop) => stop.name);
const unseen = (stops) => stops.filter((stop) => !stop.shown).map((stop) => stop.name);

describe('the header by keyboard', () => {
  it.each(VIEWS)('/%s %s at 1440: Tab goes through the bar in order, and each stop shows', async (lang, theme) => {
    const tab = await open(`/${lang}`, { width: 1440, theme });
    try {
      const expected = ['#main', `/${lang}`, ...links(lang), other(lang), 'theme', GITHUB, signIn(lang), `/${lang}/contact`];
      const stops = await tabThrough(tab, expected.length);
      expect(names(stops)).toEqual(expected);
      expect(unseen(stops)).toEqual([]);
    } finally {
      await tab.close();
    }
  });

  it.each(VIEWS)('/%s %s at 390: the menu opens with Enter, Tab goes through it, Escape shuts it', async (lang, theme) => {
    const tab = await open(`/${lang}`, { width: 390, theme });
    try {
      const bar = await tabThrough(tab, 3);
      expect(names(bar)).toEqual(['#main', `/${lang}`, 'menu']);
      // the button answers only once React has taken the page over
      const expanded = () => tab.ev(`document.querySelector('.ef-site-header__menu').getAttribute('aria-expanded')`);
      for (let i = 0; i < 50 && (await expanded()) !== 'true'; i++) {
        await press(tab, 'Enter', 13, { text: '\r' });
        await new Promise((r) => setTimeout(r, 100));
      }
      expect(await expanded()).toBe('true');
      // the links as rows, Contact us, Sign in, then the one row of tools: the language, the theme and GitHub
      const expected = [...links(lang), `/${lang}/contact`, signIn(lang), other(lang), 'theme', GITHUB];
      const panel = [await tab.ev(FOCUSED), ...(await tabThrough(tab, expected.length - 1))];
      expect(names(panel)).toEqual(expected);
      expect(unseen([...bar, ...panel])).toEqual([]);
      await press(tab, 'Escape', 27);
      expect(await expanded()).toBe('false');
      expect(await tab.ev(FOCUSED)).toMatchObject({ name: 'menu' });
    } finally {
      await tab.close();
    }
  });
});
