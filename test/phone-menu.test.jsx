// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDictionary, locales } from '../app/dictionaries/config.js';

const route = vi.hoisted(() => ({ pathname: '/en' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.pathname }));

const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The phone menu is a panel over the page (owner, 2026-12-02: the hero must not move
   when the burger opens). jsdom has no layout, so the "moves nothing" half is held by
   phone-menu-css.test.js and measured in a real browser; this file holds the behaviour. */

let host;
let root;
let wideListeners;
let matches;

const mount = async (lang = 'en') => {
  await act(async () => {
    root.render(createElement(SiteHeader, { lang, t: getDictionary(lang).common }));
  });
};

/* jsdom has no Tab key: this one walks the document's tab order the way the browser does,
   and sends the keydown first, so a handler that watches Tab sees it. */
const TABBABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]';
const tab = (shift = false) => act(async () => {
  const order = [...document.querySelectorAll(TABBABLE)].filter((el) => el.tabIndex >= 0);
  const at = order.indexOf(document.activeElement);
  const next = order[(at + (shift ? -1 : 1) + order.length) % order.length];
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: shift, bubbles: true, cancelable: true }));
  next.focus();
});
const toggle = () => host.querySelector('.menu-toggle');
const panel = () => host.querySelector('nav.mobile-menu');
const scrim = () => host.querySelector('.menu-scrim');
const click = (el) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
const stopNavigation = (event) => event.preventDefault();
const press = (key) => act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

beforeEach(() => {
  route.pathname = '/en';
  matches = true;
  wideListeners = [];
  window.matchMedia = () => ({
    get matches() { return matches; },
    addEventListener: (_type, fn) => wideListeners.push(fn),
    removeEventListener: (_type, fn) => { wideListeners = wideListeners.filter((f) => f !== fn); }
  });
  // jsdom cannot navigate; the click has done its work by the time it reaches the document.
  document.addEventListener('click', stopNavigation);
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  document.removeEventListener('click', stopNavigation);
  document.documentElement.className = '';
});

for (const lang of locales) {
  const t = getDictionary(lang).common;

  describe(`${lang}: the phone menu opens over the page and closes four ways`, () => {
    it('names its button for what it does next, and ties it to the panel', async () => {
      await mount(lang);
      expect(toggle().getAttribute('aria-label')).toBe(t.openMenu);
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(toggle().getAttribute('aria-controls')).toBe(panel().id);
      await click(toggle());
      expect(toggle().getAttribute('aria-label')).toBe(t.closeMenu);
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(t.closeMenu).not.toBe(t.openMenu);
    });

    it('the panel is a labelled navigation region in the page language', async () => {
      await mount(lang);
      expect(panel().tagName).toBe('NAV');
      expect(panel().getAttribute('aria-label')).toBe(t.menuLabel);
      expect(panel().getAttribute('role')).toBeNull();
    });

    it('opening moves focus into the panel, puts a scrim under it and locks the page scroll', async () => {
      await mount(lang);
      expect(scrim()).toBeNull();
      await click(toggle());
      expect(panel().classList.contains('is-open')).toBe(true);
      expect(panel().contains(document.activeElement)).toBe(true);
      expect(scrim()).not.toBeNull();
      expect(scrim().getAttribute('aria-hidden')).toBe('true');
      expect(document.documentElement.classList.contains('menu-open')).toBe(true);
    });

    for (const [how, close] of [
      ['Escape', () => press('Escape')],
      ['a tap on the scrim', () => click(scrim())],
      ['the X button', () => click(toggle())],
      ['choosing a link', () => click(panel().querySelector('a'))]
    ]) {
      it(`${how} closes it, gives the page its scroll back and returns focus to the button`, async () => {
        await mount(lang);
        await click(toggle());
        await close();
        expect(panel().classList.contains('is-open')).toBe(false);
        expect(scrim()).toBeNull();
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
        expect(toggle().getAttribute('aria-label')).toBe(t.openMenu);
        expect(document.documentElement.classList.contains('menu-open')).toBe(false);
        expect(document.activeElement).toBe(toggle());
      });
    }

    it('other keys do nothing while it is open', async () => {
      await mount(lang);
      await click(toggle());
      await press('a');
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
    });
  });
}

describe('moving focus never scrolls the page', () => {
  it('asks for preventScroll when it focuses the panel and the button', async () => {
    const calls = [];
    const real = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function focus(options) {
      calls.push([this.className, options]);
      return real.call(this, options);
    };
    try {
      await mount('en');
      await click(toggle());
      await press('Escape');
    } finally {
      HTMLElement.prototype.focus = real;
    }
    expect(calls.length).toBe(2);
    for (const [, options] of calls) expect(options).toEqual({ preventScroll: true });
  });
});

/* Meridian's SiteHeader does the same: leaving the open menu for the page closes it, and the
   lock goes with it. Before, Tab out of the last item left the menu open over a locked page
   that then scrolled to the focused element behind the scrim. */
describe('tabbing out of the open menu closes it', () => {
  let after;
  beforeEach(() => {
    after = document.createElement('a');
    after.href = '#after';
    after.textContent = 'after the header';
    host.after(after);
  });
  afterEach(() => after.remove());

  it('stays open and keeps the lock while Tab moves through the panel', async () => {
    await mount('en');
    await click(toggle());
    const links = [...panel().querySelectorAll('a')];
    expect(document.activeElement).toBe(links[0]);
    for (const link of links.slice(1)) {
      await tab();
      expect(document.activeElement).toBe(link);
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(document.documentElement.classList.contains('menu-open')).toBe(true);
    }
  });

  it('Tab from the last item closes the menu, releases the lock and leaves focus where Tab put it', async () => {
    await mount('en');
    await click(toggle());
    const links = [...panel().querySelectorAll('a')];
    for (let i = 1; i < links.length; i += 1) await tab();
    expect(document.activeElement).toBe(links[links.length - 1]);
    await tab();
    expect(document.activeElement).toBe(after);
    expect(panel().classList.contains('is-open')).toBe(false);
    expect(scrim()).toBeNull();
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(document.documentElement.classList.contains('menu-open')).toBe(false);
  });

  it('Shift+Tab out of the bar, to the skip link, closes it too and leaves focus there', async () => {
    await mount('en');
    await click(toggle());
    const skip = document.querySelector('.skip-link');
    for (let guard = 0; guard < 40 && document.activeElement !== skip; guard += 1) await tab(true);
    expect(document.activeElement).toBe(skip);
    expect(panel().classList.contains('is-open')).toBe(false);
    expect(document.documentElement.classList.contains('menu-open')).toBe(false);
  });

  it('a click on the scrim, where nothing takes focus, still closes it through its own handler', async () => {
    await mount('en');
    await click(toggle());
    await click(scrim());
    expect(panel().classList.contains('is-open')).toBe(false);
  });
});

describe('the lock never outlives the header', () => {
  it('unmounting while the menu is open takes the lock off the page', async () => {
    await mount('en');
    await click(toggle());
    expect(document.documentElement.classList.contains('menu-open')).toBe(true);
    await act(async () => root.unmount());
    expect(document.documentElement.classList.contains('menu-open')).toBe(false);
    root = createRoot(host); // afterEach unmounts once more
  });

  it('going to another page closes the menu without taking focus', async () => {
    await mount('en');
    await click(toggle());
    route.pathname = '/en/token';
    await mount('en');
    expect(panel().classList.contains('is-open')).toBe(false);
    expect(document.documentElement.classList.contains('menu-open')).toBe(false);
    expect(document.activeElement).not.toBe(toggle());
  });
});

describe('the menu follows the window', () => {
  it('closes without taking focus when the window grows past the menu width', async () => {
    await mount('en');
    await click(toggle());
    matches = false;
    await act(async () => wideListeners.forEach((fn) => fn()));
    expect(panel().classList.contains('is-open')).toBe(false);
    expect(document.documentElement.classList.contains('menu-open')).toBe(false);
    expect(document.activeElement).not.toBe(toggle());
  });

  it('removes its listeners when it closes', async () => {
    await mount('en');
    const others = wideListeners.length; // the theme control listens too
    await click(toggle());
    expect(wideListeners.length).toBe(others + 1);
    await press('Escape');
    expect(wideListeners.length).toBe(others);
  });
});

describe('nothing is removed from the menu', () => {
  for (const lang of locales) {
    it(`${lang}: the panel keeps Portfolio, Token, Company, Careers, Contact and Sign in`, async () => {
      const t = getDictionary(lang).common;
      await mount(lang);
      const labels = [...panel().querySelectorAll('a')].map((a) => a.textContent.trim());
      expect(labels).toEqual([t.nav.portfolio, t.nav.token, t.nav.company, t.nav.careers, t.contact, t.signIn]);
    });
  }
});
