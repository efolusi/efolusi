// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { locales } from '../app/dictionaries/config.js';
import { ERROR_COPY } from '../app/lib/error-copy.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The page in place of one that broke: the full form with the site around it, and the plain form when that cannot load. */
const route = vi.hoisted(() => ({ lang: 'en' }));
vi.mock('next/navigation', () => ({ useParams: () => ({ lang: route.lang }), usePathname: () => `/${route.lang}/token` }));

let host;
let root;
beforeEach(() => {
  // jsdom has no matchMedia; the header asks it for the theme and the menu fold.
  window.matchMedia = (media) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} });
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  for (const part of ['ErrorView', 'SiteHeader', 'SiteFooter']) vi.doUnmock(`../app/components/${part}.jsx`);
  vi.restoreAllMocks();
  vi.resetModules();
});

const show = async (onRetry) => {
  const { default: ErrorPage } = await import('../app/[lang]/error.js');
  await act(async () => root.render(createElement(ErrorPage, { onRetry })));
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(host.querySelector('h1')).not.toBeNull();
  }, { timeout: 10_000 });
};

describe.each(locales)('the error page (%s)', (lang) => {
  const d = ERROR_COPY[lang];

  it('stands in the site frame, says what happened as an alert, and leads home', async () => {
    route.lang = lang;
    await show(() => {});
    expect(host.querySelector('header')).not.toBeNull();
    expect(host.querySelector('footer')).not.toBeNull();
    const alert = host.querySelector('main [role="alert"]');
    expect(alert.querySelector('h1').textContent).toBe(d.title);
    expect(alert.textContent).toContain(d.body);
    expect(alert.querySelector(`a[href="/${lang}"]`).textContent).toBe(d.home);
    expect(host.querySelectorAll('h1')).toHaveLength(1);
  });

  it('tries again when asked', async () => {
    route.lang = lang;
    const onRetry = vi.fn();
    await show(onRetry);
    const button = host.querySelector('main button');
    expect(button.textContent).toBe(d.retry);
    act(() => button.click());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('keeps the words, the button and the way home when the full form cannot load', async () => {
    route.lang = lang;
    vi.resetModules();
    vi.doMock('../app/components/ErrorView.jsx', () => {
      throw new Error('the file is gone');
    });
    const onRetry = vi.fn();
    await show(onRetry);
    expect(host.querySelector('footer')).toBeNull();
    expect(host.querySelector('h1').textContent).toBe(d.title);
    act(() => host.querySelector('button').click());
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(host.querySelector(`a[href="/${lang}"]`).textContent).toBe(d.home);
  });

  it.each(['SiteHeader', 'SiteFooter'])('stands without the site frame when %s is what breaks', async (part) => {
    route.lang = lang;
    // React reports a fault it caught; the test expects this one.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const seen = vi.fn((event) => event.preventDefault());
    window.addEventListener('error', seen);
    vi.resetModules();
    vi.doMock(`../app/components/${part}.jsx`, () => ({ default: () => { throw new Error('private detail of the fault'); } }));
    const onRetry = vi.fn();
    try {
      await show(onRetry);
    } finally {
      window.removeEventListener('error', seen);
    }
    expect(host.querySelector('header, footer')).toBeNull();
    expect(host.querySelector('[role="alert"] h1').textContent).toBe(d.title);
    expect(host.textContent).not.toContain('private detail');
    act(() => host.querySelector('button').click());
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(host.querySelector(`a[href="/${lang}"]`).textContent).toBe(d.home);
  });
});

describe('the error page of the layout itself (app/global-error.js)', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it.each([['/id/token', 'id'], ['/id', 'id'], ['/en/about', 'en'], ['/', 'en'], ['/idea', 'en']])('at %s it is a document of its own in "%s", with no detail of the fault', async (path, lang) => {
    window.history.replaceState(null, '', path);
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { default: GlobalError } = await import('../app/global-error.js');
    const d = ERROR_COPY[lang];
    const page = renderToStaticMarkup(createElement(GlobalError, { error: Object.assign(new Error('private detail of the fault'), { digest: '12345' }) }));
    expect(page).toMatch(new RegExp(`^<html lang="${lang}"`));
    expect(page).toContain(`<title>${d.title} · Efolusi</title>`);
    expect(page).toContain(`<h1>${d.title}</h1>`);
    expect(page).toContain(`>${d.retry}</button>`);
    expect(page).toContain(`href="/${lang}">${d.home}</a>`);
    expect(page).not.toMatch(/private detail|12345|<header|<footer/);
  });
});
