import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome, Tab } from './chrome.js';

// The language a reader picked is remembered by the page's own script, not by the answer (SITE_URL, the OpenNext
// Worker preview, `pnpm preview`): a reader from Indonesia whose browser asks for Indonesian opens /en on purpose, and
// the picker on / sends them to /en next time. No answer of the site carries Set-Cookie.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

describe('the language a reader opened', () => {
  it('a reader from Indonesia opens /en, then the root, and lands on /en', async () => {
    const { browserContextId } = await chrome.send('Target.createBrowserContext');
    const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
    const tab = new Tab(chrome, sessionId, targetId);
    const go = async (path) => {
      const loaded = new Promise((resolve) => {
        const f = (m) => {
          if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') {
            chrome.listeners.delete(f);
            resolve();
          }
        };
        chrome.listeners.add(f);
      });
      await tab.send('Page.navigate', { url: `${SITE}${path}` });
      await loaded;
      return new URL(await tab.ev('location.href')).pathname;
    };
    const lang = async () => (await tab.send('Network.getCookies', { urls: [SITE] })).cookies.find((c) => c.name === 'lang');
    // The page script writes the cookie once the page has hydrated, after the load event: wait for it.
    const langBecomes = async (value) => {
      for (let i = 0; i < 100 && (await lang())?.value !== value; i++) await new Promise((r) => setTimeout(r, 100));
      return lang();
    };
    try {
      await tab.send('Page.enable');
      await tab.send('Network.enable');
      await tab.send('Network.setExtraHTTPHeaders', { headers: { 'cf-ipcountry': 'ID', 'accept-language': 'id-ID,id;q=0.9' } });

      // with nothing stored, the picker guesses Indonesian
      expect(await go('/')).toBe('/id');
      expect((await langBecomes('id'))?.value).toBe('id');

      // the reader opens the English page on purpose; its script stores the choice
      expect(await go('/en')).toBe('/en');
      const cookie = await langBecomes('en');
      expect(cookie?.value).toBe('en');
      expect(cookie?.path).toBe('/');
      expect(cookie?.sameSite).toBe('Lax');
      expect(cookie?.expires - Date.now() / 1000).toBeGreaterThan(364 * 24 * 3600);

      // and the picker follows it
      expect(await go('/')).toBe('/en');
    } finally {
      await chrome.send('Target.disposeBrowserContext', { browserContextId });
    }
  });

  it('no answer carries Set-Cookie: the pages, the 308s, the 307 and the files', async () => {
    for (const path of ['/', '/en', '/id', '/en/products', '/id/about', '/products', '/about?x=1', '/en/nope', '/favicon.ico', '/komando.svg', '/sitemap.xml', '/healthz']) {
      const res = await fetch(`${SITE}${path}`, { redirect: 'manual', headers: { 'cf-ipcountry': 'ID', cookie: 'lang=en' } });
      expect(res.headers.get('set-cookie'), path).toBeNull();
    }
  });
});
