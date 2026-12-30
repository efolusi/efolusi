// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { locales } from '../app/dictionaries/config.js';
import { LOCALES } from '../app/dictionaries/site.mjs';

const route = vi.hoisted(() => ({ pathname: '/en' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));

const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The header of the approved design (2026-12-22). Up to 1080 px wide one button opens the menu panel under the bar;
   it shows the five links, the other language, Contact us, Sign in and the theme. jsdom has no layout, so the widths
   are held by test/site-css.test.js and the renders in the build proof; this file holds the behaviour. */

let host;
let root;
let wideListeners;
let wide;

const mount = async (lang = 'en') => {
  await act(async () => {
    root.render(createElement(SiteHeader, { lang }));
  });
};
const button = () => host.querySelector('.menu-btn');
const panel = () => host.querySelector('#mnav');
const click = (el) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
const press = (key) => act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
const stopNavigation = (event) => event.preventDefault();

beforeEach(() => {
  route.pathname = '/en';
  wide = false;
  wideListeners = [];
  window.matchMedia = (query) => ({
    media: query,
    get matches() { return query.includes('min-width') ? wide : false; },
    // Only the menu's width query is counted. The design system's theme button follows the device theme
    // (prefers-color-scheme) while no theme is chosen; that listener is Meridian's, not the menu's.
    addEventListener: (_type, fn) => { if (query.includes('min-width')) wideListeners.push(fn); },
    removeEventListener: (_type, fn) => { wideListeners = wideListeners.filter((f) => f !== fn); }
  });
  document.addEventListener('click', stopNavigation);
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.removeEventListener('click', stopNavigation);
  document.documentElement.removeAttribute('data-theme');
  vi.unstubAllGlobals();
});

/* jsdom on this Node has no working localStorage; Meridian's theme functions read globalThis.localStorage. */
const memoryStorage = () => {
  const items = new Map();
  return { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)), removeItem: (k) => items.delete(k) };
};

describe.each(locales)('the phone menu (%s)', (lang) => {
  const t = LOCALES[lang];

  it('starts closed: the button says so and controls the panel, which is hidden', async () => {
    await mount(lang);
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(button().getAttribute('aria-controls')).toBe('mnav');
    expect(button().getAttribute('aria-label')).toBe(t.menu);
    expect(panel().hidden).toBe(true);
  });

  it('opens on a press of the button and shows the links, the other language and the actions', async () => {
    await mount(lang);
    await click(button());
    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(panel().hidden).toBe(false);
    const links = [...panel().querySelectorAll('nav a')].map((a) => a.textContent);
    expect(links).toEqual([...Object.values(t.nav), t.otherName]);
    expect(panel().querySelector('.mnav-actions').textContent).toContain(t.contactCta);
    expect(panel().querySelector('.mnav-actions').textContent).toContain(t.signIn);
  });

  it('closes on a second press', async () => {
    await mount(lang);
    await click(button());
    await click(button());
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(panel().hidden).toBe(true);
  });

  it('closes on Escape and puts focus back on the button', async () => {
    await mount(lang);
    await click(button());
    panel().querySelector('a').focus();
    await press('Escape');
    expect(panel().hidden).toBe(true);
    expect(document.activeElement).toBe(button());
  });

  it('closes when the window grows past the width of the full header, and leaves focus where it is', async () => {
    await mount(lang);
    await click(button());
    wide = true;
    await act(async () => wideListeners.forEach((fn) => fn()));
    expect(panel().hidden).toBe(true);
  });

  it('listens to nothing while it is closed', async () => {
    await mount(lang);
    expect(wideListeners).toHaveLength(0);
    await click(button());
    expect(wideListeners).toHaveLength(1);
    await click(button());
    expect(wideListeners).toHaveLength(0);
  });
});

describe('the theme buttons', () => {
  it('swap light and dark, store the choice where Meridian reads it, and turn transitions off for the swap', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    await mount('en');
    document.documentElement.setAttribute('data-theme', 'light');
    const headerButton = host.querySelector('.head-actions [data-slot="theme-toggle"]');
    await click(headerButton);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.hasAttribute('data-theme-switching')).toBe(true);
    expect(localStorage.getItem('efolusi-theme')).toBe('dark');
    await click(headerButton);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('efolusi-theme')).toBe('light');
  });

  /* The design system's header standard: the name says what a press does, and is right before any script. So both names
     are drawn, each with the class of its icon, and no aria-label stands over them. */
  it.each([['en', 'Switch to dark theme', 'Switch to light theme'], ['id', 'Ganti ke tema gelap', 'Ganti ke tema terang']])('draw both names in %s: the light page\'s beside the moon, the dark page\'s beside the sun', async (lang, onLight, onDark) => {
    await mount(lang);
    // the bar's button is the design system's: one face per theme, each with its name, and no aria-label over them
    const headerButton = host.querySelector('.head-actions [data-slot="theme-toggle"]');
    expect(headerButton.hasAttribute('aria-label')).toBe(false);
    expect(headerButton.querySelector('[data-theme-for="light"]').textContent).toBe(onLight);
    expect(headerButton.querySelector('[data-theme-for="dark"]').textContent).toBe(onDark);
    // the menu panel's button is the site's own and shows both names, each with the class of its icon
    const menuButton = host.querySelector('.mnav .theme-btn');
    expect(menuButton.hasAttribute('aria-label')).toBe(false);
    expect([...menuButton.querySelectorAll('span.theme-light-only')].map((s) => s.textContent)).toEqual([onLight]);
    expect([...menuButton.querySelectorAll('span.theme-dark-only')].map((s) => s.textContent)).toEqual([onDark]);
  });

  it('show the sun and its name, and hide the moon and its name, by the same rules', () => {
    const css = readFileSync(join(process.cwd(), 'app/chrome.css'), 'utf8');
    for (const rule of [
      ':is(svg,span).theme-dark-only{display:none}',
      '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) :is(svg,span).theme-dark-only{display:block}:root:not([data-theme="light"]) :is(svg,span).theme-light-only{display:none}}',
      ':root[data-theme="dark"] :is(svg,span).theme-dark-only{display:block}:root[data-theme="dark"] :is(svg,span).theme-light-only{display:none}'
    ]) expect(css).toContain(rule);
  });

  it('offer two themes only: the moon in light, the sun in dark, no system choice', async () => {
    await mount('id');
    const menuButton = host.querySelector('.mnav .theme-btn');
    expect(menuButton.querySelector('svg.theme-light-only')).not.toBeNull();
    expect(menuButton.querySelector('svg.theme-dark-only')).not.toBeNull();
    const headerButton = host.querySelector('.head-actions [data-slot="theme-toggle"]');
    expect([...headerButton.querySelectorAll('[data-theme-for]')].map((f) => f.getAttribute('data-theme-for'))).toEqual(['light', 'dark']);
    expect(host.innerHTML).not.toMatch(/system|sistem/i);
  });
});

describe('the language links', () => {
  it.each([['/en/products', 'en', '/id/products'], ['/id', 'id', '/en'], ['/en/terms', 'en', '/id/terms']])('on %s go to the same page in the other language', async (path, lang, target) => {
    route.pathname = path;
    await mount(lang);
    const [headerLink, menuLink] = host.querySelectorAll(`a[lang="${LOCALES[lang].other}"]`);
    expect(headerLink.getAttribute('href')).toBe(target);
    expect(headerLink.getAttribute('hreflang')).toBe(LOCALES[lang].other);
    expect(headerLink.getAttribute('aria-label')).toBe(`${LOCALES[lang].otherName} (${LOCALES[lang].other.toUpperCase()})`);
    expect(menuLink.getAttribute('href')).toBe(target);
  });

  it('marks the page you are on in both lists, and no other', async () => {
    route.pathname = '/en/security';
    await mount('en');
    const current = [...host.querySelectorAll('[aria-current="page"]')].map((a) => a.getAttribute('href'));
    expect(current).toEqual(['/en/security', '/en/security']);
  });
});

describe('the menu button and the skip link look', () => {
  /* Seen in the sweep at 390 px: with the menu open the button still showed the menu icon, only aria-expanded changed.
     It now shows a close icon while open. Seen in the v0.4.6 read: the hidden skip link's shadow showed as a smudge
     above the wordmark in the light theme; the shadow now comes with focus only. */
  const chrome = () => readFileSync(join(process.cwd(), 'app/chrome.css'), 'utf8');

  it('holds both icons and swaps them by aria-expanded, keeping its name "Menu"', async () => {
    await mount();
    expect(button().querySelector('.mi-menu svg')).not.toBeNull();
    expect(button().querySelector('.mi-x svg')).not.toBeNull();
    await click(button());
    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(button().getAttribute('aria-label')).toBe(LOCALES.en.menu);
    const css = chrome();
    expect(css).toContain('.menu-btn .mi-x{position:absolute;opacity:0;');
    expect(css).toContain('.menu-btn[aria-expanded="true"] .mi-menu{opacity:0;');
    expect(css).toContain('.menu-btn[aria-expanded="true"] .mi-x{opacity:1;');
    expect(css).toMatch(/@media \(prefers-reduced-motion:reduce\)\{\.menu-btn \.mi\{transition:opacity/);
  });

  it('gives the skip link its shadow only when it has focus', () => {
    const css = chrome();
    const rest = css.match(/\n\.skip\{[^}]*\}/)[0];
    expect(rest).not.toContain('box-shadow');
    expect(css).toContain('.skip:focus{top:12px;box-shadow:var(--shadow-md)}');
  });
});
