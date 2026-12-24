// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import ConsentBar from '../app/consent/ConsentBar.jsx';
import ConsentSettings from '../app/consent/ConsentSettings.jsx';
import { FOCUS_ROOM, MAX_AGE_MS, STORAGE_KEY, clearGoogleCookies, keepClearOf, loadAfterPageLoad, loadGoogleTag, readChoice, withdrawConsent, writeChoice } from '../app/consent/consent.js';
import { CONSENT_COPY } from '../app/consent/copy.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The consent bar of form A (app/consent/). Nothing from Google before "Accept"; Decline as easy as Accept; the choice
   kept for a year in localStorage, never in a cookie; the footer entry opens the bar again. A real browser run of the
   same promises, with the network log, is test/browser/consent.e2e.js. */

const NOW = Date.parse('2026-12-24T10:00:00Z');
const memory = (init = {}) => {
  const data = { ...init };
  return {
    getItem: (k) => (Object.hasOwn(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    clear: () => { for (const k of Object.keys(data)) delete data[k]; },
    data
  };
};
// Node 26 shadows jsdom's localStorage with its own, which is undefined without --localstorage-file: give the window
// one that behaves like the browser's.
Object.defineProperty(window, 'localStorage', { configurable: true, value: memory() });
const googleScripts = () => [...document.querySelectorAll('script[src]')].filter((s) => /google/.test(s.src));
const CONSENT_CSS = readFileSync(join(import.meta.dirname, '../app/consent/consent.css'), 'utf8');

/* Meridian's colour tokens, as the site loads them: light on :root, dark under [data-theme="dark"]. A var() is
   followed to its value. */
const MERIDIAN = readFileSync(join(createRequire(import.meta.url).resolve('@efolusi/meridian/package.json'), '../tokens/colors.css'), 'utf8');
const block = (selector) => {
  const start = MERIDIAN.indexOf(`${selector} {`);
  return MERIDIAN.slice(start, MERIDIAN.indexOf('}', start));
};
const tokenMap = (text) => Object.fromEntries([...text.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const LIGHT = tokenMap(block(':root, [data-theme="light"]'));
const THEMES = { light: LIGHT, dark: { ...LIGHT, ...tokenMap(block('[data-theme="dark"]')) } };
const hex = (theme, name) => {
  let value = THEMES[theme][name];
  for (let i = 0; i < 5 && value?.startsWith('var('); i += 1) value = THEMES[theme][value.slice(6, -1)];
  return value;
};
const lum = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const rule = (selector) => new RegExp(`(^|\\n)${selector.replace('.', '\\.')}\\{([^}]*)\\}`).exec(CONSENT_CSS)[2];
const tokenOf = (declarations, property) => new RegExp(`${property}:[^;]*var\\(--([\\w-]+)\\)`).exec(declarations)[1];

describe('the edges of the bar and its buttons', () => {
  it('are at least 3:1 against what is behind them, in light and dark: the bar against the page, a button against the bar', () => {
    const bar = rule('.consent');
    const button = rule('.consent-btn');
    const ratios = {};
    for (const theme of ['light', 'dark']) {
      const barEdge = contrast(hex(theme, tokenOf(bar, 'border')), hex(theme, 'surface-page'));
      const buttonEdge = contrast(hex(theme, tokenOf(button, 'border')), hex(theme, tokenOf(bar, 'background')));
      ratios[theme] = [barEdge, buttonEdge].map((r) => Math.round(r * 100) / 100);
    }
    // The figures the pull request states: bar edge on the page, button edge on the bar.
    expect(ratios).toEqual({ light: [3.3, 3.42], dark: [3.72, 3.39] });
    for (const [barEdge, buttonEdge] of Object.values(ratios)) {
      expect(barEdge).toBeGreaterThanOrEqual(3);
      expect(buttonEdge).toBeGreaterThanOrEqual(3);
    }
  });

  it('reads the dark tokens the browser uses when the system is dark and no theme is set', () => {
    const system = tokenMap(MERIDIAN.slice(MERIDIAN.indexOf('@media (prefers-color-scheme:dark)')));
    for (const name of ['border-control', 'surface-page', 'surface-card']) expect(system[name], name).toBe(THEMES.dark[name]);
  });
});

describe('the stored choice', () => {
  it('is null when nothing is stored, when the value is not one this file wrote, or when storage throws', () => {
    expect(readChoice(memory(), NOW)).toBeNull();
    for (const raw of ['granted', '{}', '{"analytics":"yes","at":"2026-12-01T00:00:00Z"}', '{"analytics":"granted"}', '{"analytics":"granted","at":"nope"}', 'not json']) {
      expect(readChoice(memory({ [STORAGE_KEY]: raw }), NOW), raw).toBeNull();
    }
    expect(readChoice({ getItem: () => { throw new Error('blocked'); } }, NOW)).toBeNull();
    expect(readChoice(null, NOW)).toBeNull();
  });

  it('keeps an answer for one year, then asks again; a date in the future is not honoured', () => {
    const at = (ms) => memory({ [STORAGE_KEY]: JSON.stringify({ analytics: 'denied', at: new Date(ms).toISOString() }) });
    expect(readChoice(at(NOW - MAX_AGE_MS + 1000), NOW)).toEqual({ analytics: 'denied', at: new Date(NOW - MAX_AGE_MS + 1000).toISOString() });
    expect(readChoice(at(NOW - MAX_AGE_MS), NOW)).toBeNull();
    expect(readChoice(at(NOW + 60_000), NOW)).toBeNull();
  });

  it('writes exactly the answer and the time, and survives a storage that throws', () => {
    const store = memory();
    expect(writeChoice(store, true, NOW)).toEqual({ analytics: 'granted', at: '2026-12-24T10:00:00.000Z' });
    expect(JSON.parse(store.data[STORAGE_KEY])).toEqual({ analytics: 'granted', at: '2026-12-24T10:00:00.000Z' });
    expect(readChoice(store, NOW)?.analytics).toBe('granted');
    expect(writeChoice({ setItem: () => { throw new Error('full'); } }, false, NOW).analytics).toBe('denied');
  });
});

describe('the loader', () => {
  afterEach(() => {
    for (const s of googleScripts()) s.remove();
    delete window.__efolusiConsentTag;
    delete window.dataLayer;
  });

  it('refuses anything but a container id, so no other address can be loaded', () => {
    for (const id of ['', 'G-K5SNXL354Z', 'GTM-abc', 'GTM-MQJQQB84&l=x', 'GTM-MQJQQB84"><script>', '//evil.example']) {
      expect(() => loadGoogleTag(window, id), id).toThrow(/container id/);
    }
    expect(googleScripts()).toEqual([]);
  });

  it('sets consent mode before the container, with every advertising signal denied, and loads it once', () => {
    expect(loadGoogleTag(window, 'GTM-MQJQQB84')).toBe(true);
    expect(loadGoogleTag(window, 'GTM-MQJQQB84')).toBe(false);
    expect(googleScripts().map((s) => s.src)).toEqual(['https://www.googletagmanager.com/gtm.js?id=GTM-MQJQQB84']);
    const [consent, redaction, start] = window.dataLayer;
    expect([...consent]).toEqual(['consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }]);
    expect([...redaction]).toEqual(['set', 'ads_data_redaction', true]);
    expect(start.event).toBe('gtm.js');
  });

  it('deletes the Google Analytics cookies on the host and its parent domains, and no other cookie', () => {
    const writes = [];
    const doc = { get cookie() { return '_ga=GA1.1.1.1; _ga_K5SNXL354Z=GS1; lang=en; efolusi_theme=dark; _gid=x; gaming=1'; }, set cookie(v) { writes.push(v); } };
    expect(clearGoogleCookies(doc, 'efolusi.com')).toEqual(['_ga', '_ga_K5SNXL354Z', '_gid']);
    expect(writes).toContain('_ga=; Max-Age=0; path=/');
    expect(writes).toContain('_ga=; Max-Age=0; path=/; domain=.efolusi.com');
    expect(writes.some((w) => /^(lang|efolusi_theme|gaming)=/.test(w))).toBe(false);
  });

  it('on a withdrawal tells a running tag "analytics denied" before it deletes the cookies', () => {
    const order = [];
    const layer = [];
    layer.push = (entry) => order.push(['layer', [...entry]]);
    const doc = { get cookie() { return '_ga=GA1.1.1.1; _ga_K5SNXL354Z=GS1; lang=en'; }, set cookie(v) { order.push(['cookie', v]); } };
    const win = { __efolusiConsentTag: true, dataLayer: layer, document: doc, location: { hostname: 'efolusi.com' } };
    expect(withdrawConsent(win)).toEqual(['_ga', '_ga_K5SNXL354Z']);
    expect(order[0]).toEqual(['layer', ['consent', 'update', { analytics_storage: 'denied' }]]);
    expect(order.slice(1).every(([kind]) => kind === 'cookie')).toBe(true);
    expect(order.slice(1).map(([, v]) => v)).toEqual(expect.arrayContaining(['_ga=; Max-Age=0; path=/; domain=.efolusi.com', '_ga_K5SNXL354Z=; Max-Age=0; path=/']));
  });

  it('on a withdrawal with no tag on the page sends nothing to a data layer, and still deletes the cookies', () => {
    const writes = [];
    const win = { document: { get cookie() { return '_ga=1'; }, set cookie(v) { writes.push(v); } }, location: { hostname: 'efolusi.com' } };
    expect(withdrawConsent(win)).toEqual(['_ga']);
    expect(win.dataLayer).toBeUndefined();
    expect(writes).toContain('_ga=; Max-Age=0; path=/');
  });

  it.each([
    // width, the bar's bottom offset from consent.css, a bar height of the wide and of the phone layout
    [1440, '16px', 108],
    [390, '12px', 236]
  ])('at %i px lets the last link of the page, flush with its end, scroll clear of the open bar with room for its focus ring', (width, bottom, barHeight) => {
    expect(CONSENT_CSS).toContain(width > 760 ? `bottom:${bottom};` : `bottom:${bottom};grid-template-columns:auto minmax(0,1fr)`);
    const el = document.createElement('section');
    Object.defineProperty(el, 'offsetHeight', { configurable: true, get: () => barHeight });
    let space = 0;
    const win = { document, getComputedStyle: () => ({ bottom }), addEventListener() {}, removeEventListener() {} };
    const undo = keepClearOf(win, el, (px) => { space = px; });
    // A page 3000 px long in a window 844 or 900 px high; the focused link is 24 px high and ends where the page ends.
    const viewport = width < 600 ? 844 : 900;
    const pageHeight = 3000 + space;
    const linkBottom = 3000 - (pageHeight - viewport);
    const barTop = viewport - parseFloat(bottom) - barHeight;
    expect(barTop - linkBottom, `${width}: room between the link and the bar`).toBeGreaterThanOrEqual(FOCUS_ROOM);
    // Without the room at the end the same link sits behind the bar, as the walk saw.
    expect(barTop - (3000 - (3000 - viewport))).toBeLessThan(0);
    undo();
    document.documentElement.style.scrollPaddingBottom = '';
  });

  it('loads a stored Accept after the load event only if the choice is still "granted" then, and can be cancelled', () => {
    const fakeWin = () => {
      const handlers = new Set();
      return {
        document: { readyState: 'loading' },
        addEventListener: (type, fn) => type === 'load' && handlers.add(fn),
        removeEventListener: (type, fn) => type === 'load' && handlers.delete(fn),
        fire: () => [...handlers].forEach((fn) => fn())
      };
    };
    const store = memory();
    writeChoice(store, true);
    const changed = fakeWin();
    loadAfterPageLoad(changed, store, 'GTM-MQJQQB84');
    writeChoice(store, false);
    changed.fire();
    expect(changed.__efolusiConsentTag).toBeUndefined();

    writeChoice(store, true);
    const cancelled = fakeWin();
    loadAfterPageLoad(cancelled, store, 'GTM-MQJQQB84')();
    cancelled.fire();
    expect(cancelled.__efolusiConsentTag).toBeUndefined();
  });

  it('keeps focused elements clear of the open bar: the space it covers plus room for a focus ring, as scroll-padding-bottom and as room at the end of the page, updated on resize, undone on close', () => {
    const el = document.createElement('section');
    let height = 120;
    Object.defineProperty(el, 'offsetHeight', { configurable: true, get: () => height });
    const win = { document, getComputedStyle: () => ({ bottom: '16px' }), addEventListener: window.addEventListener.bind(window), removeEventListener: window.removeEventListener.bind(window) };
    const root = document.documentElement;
    root.style.scrollPaddingBottom = '4px';
    const spaces = [];
    const undo = keepClearOf(win, el, (px) => spaces.push(px));
    // 120 px of bar, 16 px from the bottom of the window, 8 px for the focus ring
    expect(root.style.scrollPaddingBottom).toBe('144px');
    expect(spaces).toEqual([144]);
    height = 200;
    window.dispatchEvent(new Event('resize'));
    expect(root.style.scrollPaddingBottom).toBe('224px');
    expect(spaces).toEqual([144, 224]);
    undo();
    expect(root.style.scrollPaddingBottom).toBe('4px');
    expect(spaces).toEqual([144, 224, 0]);
    height = 50;
    window.dispatchEvent(new Event('resize'));
    expect(root.style.scrollPaddingBottom).toBe('4px');
    expect(spaces).toEqual([144, 224, 0]);
    root.style.scrollPaddingBottom = '';
  });
});

describe('the bar and the footer entry', () => {
  let host;
  let root;
  const mount = (lang = 'en') =>
    act(async () => {
      root.render(createElement('div', null, createElement(ConsentBar, { lang, containerId: 'GTM-MQJQQB84', privacyHref: `/${lang}/privacy` }), createElement(ConsentSettings, { lang })));
    });
  const bar = () => host.querySelector('section.consent');
  const buttons = () => [...host.querySelectorAll('.consent-btn')];
  const named = (name) => buttons().find((b) => b.textContent === name);
  const click = (el) => act(async () => el.click());
  const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');

  beforeEach(() => {
    window.localStorage.clear();
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    for (const s of googleScripts()) s.remove();
    delete window.__efolusiConsentTag;
    delete window.dataLayer;
  });

  it('asks once when nothing is stored, and requests nothing from Google while it asks', async () => {
    await mount();
    expect(bar()).not.toBeNull();
    expect(bar().getAttribute('aria-labelledby')).toBe('consent-title');
    expect(host.querySelector('#consent-title').textContent).toBe(CONSENT_COPY.en.title);
    expect(googleScripts()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
    expect(document.cookie).toBe('');
  });

  it('gives Decline and Accept the same element, class and size: neither is the easier one', async () => {
    await mount('id');
    const [decline, accept] = buttons();
    expect([decline.textContent, accept.textContent]).toEqual(['Tolak', 'Setuju']);
    expect(decline.tagName).toBe(accept.tagName);
    expect(decline.className).toBe(accept.className);
    const css = readFileSync(join(import.meta.dirname, '../app/consent/consent.css'), 'utf8');
    // No rule may style one of the two apart from the other.
    expect(css).not.toMatch(/consent-btn(:first-child|:last-child|:nth|\+|\.primary|\.accept|\.decline)/);
  });

  it('Decline stores "denied", closes, loads nothing and sets no cookie', async () => {
    await mount();
    await click(named('Decline'));
    expect(bar()).toBeNull();
    expect(stored().analytics).toBe('denied');
    expect(googleScripts()).toEqual([]);
    expect(document.cookie).toBe('');
  });

  it('Accept stores "granted", closes and adds the container', async () => {
    await mount();
    await click(named('Accept'));
    expect(bar()).toBeNull();
    expect(stored().analytics).toBe('granted');
    expect(googleScripts().map((s) => s.src)).toEqual(['https://www.googletagmanager.com/gtm.js?id=GTM-MQJQQB84']);
  });

  it('does not ask again on the next page; a stored Accept loads the tag, a stored Decline does not', async () => {
    writeChoice(window.localStorage, false);
    await mount();
    expect(bar()).toBeNull();
    expect(googleScripts()).toEqual([]);
    act(() => root.unmount());
    root = createRoot(host);
    writeChoice(window.localStorage, true);
    await mount();
    expect(bar()).toBeNull();
    expect(googleScripts()).toHaveLength(1);
  });

  it('opens again from the footer with the current choice, focus inside; Escape closes and returns the focus', async () => {
    writeChoice(window.localStorage, false);
    await mount('id');
    const entry = host.querySelector('.consent-open');
    expect(entry.textContent).toBe('Pengaturan cookie');
    entry.focus();
    await click(entry);
    expect(bar()).not.toBeNull();
    expect(host.querySelector('.consent-now').textContent).toBe(CONSENT_COPY.id.current.denied);
    expect(document.activeElement).toBe(named('Tolak'));
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(bar()).toBeNull();
    expect(document.activeElement).toBe(entry);
    expect(stored().analytics).toBe('denied');
  });

  it('a Decline from the footer before the page has loaded keeps a stored Accept from loading the tag at the load event', async () => {
    Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'loading' });
    try {
      // Without a Decline the tag waits for the load event, then loads.
      writeChoice(window.localStorage, true);
      await mount();
      expect(googleScripts()).toEqual([]);
      await act(async () => window.dispatchEvent(new Event('load')));
      expect(googleScripts()).toHaveLength(1);
      act(() => root.unmount());
      for (const s of googleScripts()) s.remove();
      delete window.__efolusiConsentTag;
      delete window.dataLayer;

      root = createRoot(host);
      await mount();
      await click(host.querySelector('.consent-open'));
      await click(named('Decline'));
      await act(async () => window.dispatchEvent(new Event('load')));
      expect(googleScripts()).toEqual([]);
      expect(stored().analytics).toBe('denied');
    } finally {
      delete document.readyState;
    }
  });

  it('deletes the Google Analytics cookies on every page with a stored Decline', async () => {
    document.cookie = '_ga=GA1.1.1.1; path=/';
    document.cookie = '_ga_K5SNXL354Z=GS1; path=/';
    document.cookie = 'lang=en; path=/';
    writeChoice(window.localStorage, false);
    await mount();
    expect(document.cookie).toBe('lang=en');
    document.cookie = 'lang=; Max-Age=0; path=/';
  });

  it('while the bar is open, ends the page with room as tall as the bar\'s cover and sets the same scroll-padding-bottom; both go when it closes', async () => {
    const height = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { return this.classList.contains('consent') ? 150 : 0; } });
    try {
      await mount();
      expect(bar()).not.toBeNull();
      const room = host.querySelector('.consent-space');
      expect(room.getAttribute('aria-hidden')).toBe('true');
      // jsdom loads no stylesheet, so the bar's bottom offset reads as 0: 150 px of bar and 8 px for the focus ring
      expect(room.style.height).toBe('158px');
      expect(document.documentElement.style.scrollPaddingBottom).toBe('158px');
      await click(named('Decline'));
      expect(host.querySelector('.consent-space')).toBeNull();
      expect(document.documentElement.style.scrollPaddingBottom).toBe('');
    } finally {
      if (height) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', height);
      else delete HTMLElement.prototype.offsetHeight;
    }
  });

  it('changes the choice from the footer: Accept then loads the tag', async () => {
    writeChoice(window.localStorage, false);
    await mount();
    await click(host.querySelector('.consent-open'));
    await click(named('Accept'));
    expect(stored().analytics).toBe('granted');
    expect(googleScripts()).toHaveLength(1);
  });

  it('holds the wide and the phone text, each exactly once, before the privacy link', async () => {
    const want = {
      en: 'If you accept, Google sets a cookie and receives the pages you open and what you do there. If you decline, nothing is sent. Change it any time in Cookie settings.',
      id: 'Jika setuju, Google memasang cookie dan menerima halaman yang Anda buka serta apa yang Anda lakukan di sana. Jika menolak, tidak ada yang dikirim. Ubah kapan saja di Pengaturan cookie.'
    };
    for (const lang of ['en', 'id']) {
      await mount(lang);
      const body = host.querySelector('.consent-body');
      expect([...body.querySelectorAll('.consent-body-wide')].map((s) => s.textContent), lang).toEqual([CONSENT_COPY[lang].body]);
      expect([...body.querySelectorAll('.consent-body-phone')].map((s) => s.textContent), lang).toEqual([want[lang]]);
      expect(body.lastElementChild.className, lang).toBe('consent-link');
      act(() => root.unmount());
      root = createRoot(host);
    }
  });

  it('shows only the wide text above the phone breakpoint and only the phone text at it, hiding the other with display:none', () => {
    const css = readFileSync(join(import.meta.dirname, '../app/consent/consent.css'), 'utf8');
    const block = css.match(/@media \(max-width:760px\)\{([\s\S]*?)\n\}/);
    const phone = block[1];
    const wide = css.replace(block[0], '');
    const rule = (text, cls) => (text.match(new RegExp(`\\.${cls}\\{([^}]*)\\}`)) ?? [])[1];
    expect(rule(wide, 'consent-body-phone')).toBe('display:none');
    expect(rule(wide, 'consent-body-wide')).toBeUndefined();
    expect(rule(phone, 'consent-body-wide')).toBe('display:none');
    expect(rule(phone, 'consent-body-phone')).toBe('display:inline');
  });

  it('has the same keys in both languages', () => {
    const keys = (o) => Object.keys(o).sort().join();
    expect(keys(CONSENT_COPY.id)).toBe(keys(CONSENT_COPY.en));
    expect(keys(CONSENT_COPY.id.current)).toBe(keys(CONSENT_COPY.en.current));
  });
});
