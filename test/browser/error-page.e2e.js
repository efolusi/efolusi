import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// The error page on the built site (SITE_URL: the OpenNext Worker preview, `pnpm preview`). The token page is made to
// break in the browser: its live figures are answered with an empty object, which its card cannot draw. "Try again"
// loads the page anew, and with good figures it stands again.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const COPY = {
  en: { title: 'This page did not load', retry: 'Try again', home: 'Back to home' },
  id: { title: 'Halaman ini gagal dimuat', retry: 'Coba lagi', home: 'Kembali ke beranda' }
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

/** Waits until `expression` holds on the page; a page that is loading anew has no answer yet and is asked again. */
async function until(tab, expression) {
  for (let i = 0; i < 150; i += 1) {
    if (await tab.ev(expression).catch(() => false)) return;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${expression}`);
}

describe.each(Object.entries(COPY))('a page that breaks (%s)', (lang, copy) => {
  it.each([1440, 390])('shows the error page in the site frame at %i px, and "try again" brings the page back', async (width) => {
    const tab = await chrome.open(`${SITE}/${lang}`, { width });
    await tab.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => { const real = window.fetch; window.fetch = (url, init) => String(url).startsWith('/api/buyback')
        ? Promise.resolve(Response.json(sessionStorage.getItem('good') ? { burned: 1, buyback: 1, revenue: 1 } : {})) : real(url, init); })()`
    });
    await tab.send('Page.navigate', { url: `${SITE}/${lang}/token` });
    await until(tab, `document.querySelector('main h1')?.textContent === ${JSON.stringify(copy.title)}`);
    const seen = await tab.ev(`(() => { const main = document.querySelector('main'); return {
      header: !!document.querySelector('header'), footer: !!document.querySelector('footer'), h1: document.querySelectorAll('h1').length,
      retry: main.querySelector('button').textContent, home: main.querySelector('a[href="/${lang}"]').textContent,
      ink: getComputedStyle(main.querySelector('.actions')).opacity, wide: document.documentElement.scrollWidth - innerWidth }; })()`);
    expect(seen).toMatchObject({ header: true, footer: true, h1: 1, retry: copy.retry, home: copy.home, ink: '1' });
    expect(seen.wide).toBeLessThanOrEqual(0);
    await tab.ev(`(() => { sessionStorage.setItem('good', '1'); document.querySelector('main button').click(); return 1; })()`);
    await until(tab, `!!document.querySelector('main .meters') && document.querySelector('main h1').textContent !== ${JSON.stringify(copy.title)}`);
    await tab.close();
  });

  it.each([1440, 390])('a fault in the layout around the page gives the plain form in a document of its own at %i px, and heals', async (width) => {
    const tab = await chrome.open(`${SITE}/${lang}`, { width });
    // The layout's language script writes a cookie; here the browser refuses it.
    await tab.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `if (!sessionStorage.getItem('healed')) Object.defineProperty(document, 'cookie', { get: () => '', set: () => { throw new Error('private detail of the fault'); } })`
    });
    await tab.send('Page.navigate', { url: `${SITE}/${lang}/about` });
    await until(tab, `document.querySelector('.plain-error h1')?.textContent === ${JSON.stringify(copy.title)}`);
    const seen = await tab.ev(`(() => { const button = document.querySelector('.plain-error .btn-primary'); const s = getComputedStyle(button); return {
      lang: document.documentElement.lang, frame: !!document.querySelector('.site-header, .site-footer'), detail: document.body.textContent.includes('private detail'),
      height: button.getBoundingClientRect().height, ground: s.backgroundColor, wide: document.documentElement.scrollWidth - innerWidth }; })()`);
    expect(seen).toMatchObject({ lang, frame: false, detail: false, height: 48 });
    // The button is drawn with the site's styles, so they reached this page too.
    expect(seen.ground).not.toBe('rgba(0, 0, 0, 0)');
    expect(seen.wide).toBeLessThanOrEqual(0);
    await tab.ev(`(() => { sessionStorage.setItem('healed', '1'); document.querySelector('.plain-error button').click(); return 1; })()`);
    await until(tab, `!!document.querySelector('.site-footer') && !document.querySelector('.plain-error')`);
    await tab.close();
  });
});
