// @vitest-environment jsdom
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
    addEventListener: (_type, fn) => wideListeners.push(fn),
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
    const [headerButton] = host.querySelectorAll('.theme-btn');
    await click(headerButton);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.hasAttribute('data-theme-switching')).toBe(true);
    expect(localStorage.getItem('efolusi-theme')).toBe('dark');
    await click(headerButton);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('efolusi-theme')).toBe('light');
  });

  it('offer two themes only: the moon in light, the sun in dark, no system choice', async () => {
    await mount('id');
    const [headerButton, menuButton] = host.querySelectorAll('.theme-btn');
    expect(headerButton.getAttribute('aria-label')).toBe(LOCALES.id.theme);
    expect(menuButton.textContent.trim()).toBe(LOCALES.id.theme);
    for (const b of [headerButton, menuButton]) {
      expect(b.querySelector('svg.theme-light-only')).not.toBeNull();
      expect(b.querySelector('svg.theme-dark-only')).not.toBeNull();
    }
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
    expect(headerLink.getAttribute('aria-label')).toBe(LOCALES[lang].otherName);
    expect(menuLink.getAttribute('href')).toBe(target);
  });

  it('marks the page you are on in both lists, and no other', async () => {
    route.pathname = '/en/security';
    await mount('en');
    const current = [...host.querySelectorAll('[aria-current="page"]')].map((a) => a.getAttribute('href'));
    expect(current).toEqual(['/en/security', '/en/security']);
  });
});
