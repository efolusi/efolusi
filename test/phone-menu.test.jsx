// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDictionary, locales } from '../app/dictionaries/config.js';

vi.mock('next/navigation', () => ({ usePathname: () => '/en' }));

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
const toggle = () => host.querySelector('.menu-toggle');
const panel = () => host.querySelector('nav.mobile-menu');
const scrim = () => host.querySelector('.menu-scrim');
const click = (el) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
const stopNavigation = (event) => event.preventDefault();
const press = (key) => act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

beforeEach(() => {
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
