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

/* The header is Meridian's SiteHeader. Up to 1080 px wide one button opens the menu under the bar: the five links as
   rows, Contact us and Sign in as full-width buttons, then one row of boxed tools, the language, the theme and GitHub
   (header standard, line 45). jsdom has no layout, so the boxes are held by test/browser/phone-menu.e2e.js; this file holds
   the order and the behaviour. */

let host;
let root;
let phone;
let foldListeners;

const mount = async (lang = 'en') => {
  await act(async () => {
    root.render(createElement(SiteHeader, { lang }));
  });
};
const header = () => host.querySelector('[data-slot="site-header"]');
const button = () => host.querySelector('.ef-site-header__menu');
const panel = () => host.querySelector('.ef-site-header__panel');
const isOpen = () => panel().hasAttribute('data-open');
const click = (el) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
const press = (key) => act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
const stopNavigation = (event) => event.preventDefault();
/* The panel's parts, top to bottom: each direct child, named by what it is. */
const panelOrder = () => [...panel().children].map((el) => {
  if (el.matches('nav')) return 'links';
  if (el.matches('.ef-site-header__panel-actions')) return 'actions';
  if (el.matches('[data-slot="header-tools"]')) return 'tools';
  return el.className;
});

beforeEach(() => {
  route.pathname = '/en';
  phone = true;
  foldListeners = [];
  window.matchMedia = (query) => ({
    media: query,
    get matches() { return query.includes('max-width') ? phone : false; },
    // Only the menu's fold query is counted; the theme button's prefers-color-scheme listener is Meridian's.
    addEventListener: (_type, fn) => { if (query.includes('max-width')) foldListeners.push(fn); },
    removeEventListener: (_type, fn) => { foldListeners = foldListeners.filter((f) => f !== fn); }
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
});

describe('the header is the shared part', () => {
  it('renders Meridian\'s SiteHeader, folding at 1080 px, with the site\'s class for its wordmark', async () => {
    await mount();
    expect(header().getAttribute('data-fold')).toBe('1080');
    expect(header().classList.contains('site-header')).toBe(true);
    expect(header().querySelector('.ef-site-header__brand').textContent).toBe('Efolusi');
  });
});

describe.each(locales)('the phone menu (%s)', (lang) => {
  const t = LOCALES[lang];

  it('starts closed: the button says so and controls the panel', async () => {
    await mount(lang);
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(button().getAttribute('aria-controls')).toBe(panel().id);
    expect(button().getAttribute('aria-label')).toBe(lang === 'id' ? 'Buka menu' : 'Open menu');
    expect(isOpen()).toBe(false);
  });

  it('opens on a press and names the button for closing', async () => {
    await mount(lang);
    await click(button());
    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(button().getAttribute('aria-label')).toBe(lang === 'id' ? 'Tutup menu' : 'Close menu');
    expect(isOpen()).toBe(true);
  });

  it('holds, top to bottom: the links, Contact us then Sign in, then one row of tools', async () => {
    await mount(lang);
    await click(button());
    expect(panelOrder()).toEqual(['links', 'actions', 'tools']);
    expect([...panel().querySelectorAll('nav a')].map((a) => a.textContent)).toEqual(Object.values(t.nav));
    const actions = [...panel().querySelectorAll('.ef-site-header__panel-actions > a')];
    expect(actions.map((a) => a.textContent)).toEqual([t.contactCta, t.signIn]);
    expect(actions[0].getAttribute('href')).toBe(`/${lang}/contact`);
    expect(actions[1].getAttribute('href')).toBe(`https://my.efolusi.com/sign-in?lang=${lang}`);
  });

  it('puts the language, the theme and GitHub in the one row of tools, and no language among the links', async () => {
    await mount(lang);
    await click(button());
    const rows = panel().querySelectorAll('[data-slot="header-tools"]');
    expect(rows).toHaveLength(1);
    const tools = [...rows[0].children].map((el) => el.getAttribute('data-slot') ?? el.getAttribute('aria-label'));
    expect(tools).toEqual(['header-language', 'theme-toggle', 'GitHub']);
    const language = rows[0].querySelector('[data-slot="header-language"]');
    expect(language.textContent.startsWith(t.other.toUpperCase())).toBe(true);
    expect(panel().querySelector('nav [hreflang], nav [lang]')).toBeNull();
    expect([...panel().querySelectorAll('nav a')].map((a) => a.textContent)).not.toContain(t.otherName);
    // the theme is an icon alone: no visible words beside it, only its tooltip
    const theme = rows[0].querySelector('[data-slot="theme-toggle"]');
    expect([...theme.querySelectorAll(':scope > span > :not(.ef-theme-toggle__tip):not(svg):not([data-slot="icon"])')]).toEqual([]);
  });

  it('closes on a second press', async () => {
    await mount(lang);
    await click(button());
    await click(button());
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(isOpen()).toBe(false);
  });

  it('closes on Escape and puts focus back on the button', async () => {
    await mount(lang);
    await click(button());
    await press('Escape');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(button());
  });

  it('closes when the window grows past the fold', async () => {
    await mount(lang);
    await click(button());
    phone = false;
    await act(async () => foldListeners.forEach((fn) => fn()));
    expect(isOpen()).toBe(false);
  });
});

describe.each(locales)('the GitHub tool (%s)', (lang) => {
  it('is in the bar and in the menu: the icon alone, named GitHub, going to this site\'s repository', async () => {
    await mount(lang);
    const found = [...host.querySelectorAll('.ef-header-tools__github')];
    expect(found).toHaveLength(2);
    for (const link of found) {
      expect(link.getAttribute('href')).toBe('https://github.com/efolusi/efolusi');
      expect(link.getAttribute('aria-label')).toBe('GitHub');
      expect(link.querySelector('.ef-header-tools__tip').textContent).toBe('GitHub');
      expect(link.textContent).toBe('GitHub'); // the tooltip is the only text
    }
  });
});

describe('the theme button', () => {
  it.each([['en', 'Switch to dark theme', 'Switch to light theme'], ['id', 'Ganti ke tema gelap', 'Ganti ke tema terang']])('in %s names what a press does, one face per theme', async (lang, onLight, onDark) => {
    await mount(lang);
    for (const toggle of host.querySelectorAll('[data-slot="theme-toggle"]')) {
      expect(toggle.hasAttribute('aria-label')).toBe(false);
      expect(toggle.querySelector('[data-theme-for="light"]').textContent).toBe(onLight);
      expect(toggle.querySelector('[data-theme-for="dark"]').textContent).toBe(onDark);
    }
  });

  it('offers two themes only: no system choice', async () => {
    await mount('id');
    const toggle = host.querySelector('[data-slot="theme-toggle"]');
    expect([...toggle.querySelectorAll('[data-theme-for]')].map((f) => f.getAttribute('data-theme-for'))).toEqual(['light', 'dark']);
    expect(host.innerHTML).not.toMatch(/system|sistem/i);
  });
});

describe('the language button', () => {
  it.each([['/en/products', 'en', '/id/products'], ['/id', 'id', '/en'], ['/en/terms', 'en', '/id/terms']])('on %s goes to the same page in the other language', async (path, lang, target) => {
    route.pathname = path;
    await mount(lang);
    const languages = host.querySelectorAll('[data-slot="header-language"]');
    expect(languages).toHaveLength(2);
    for (const link of languages) {
      expect(link.getAttribute('href')).toBe(target);
      expect(link.getAttribute('hreflang')).toBe(LOCALES[lang].other);
      expect(link.getAttribute('aria-label')).toBe(`${LOCALES[lang].otherName} (${LOCALES[lang].other.toUpperCase()})`);
    }
  });

  it('marks the page you are on in the bar and in the menu, and no other', async () => {
    route.pathname = '/en/security';
    await mount('en');
    const current = [...host.querySelectorAll('[aria-current="page"]')].map((a) => a.getAttribute('href'));
    expect(current).toEqual(['/en/security', '/en/security']);
  });
});
