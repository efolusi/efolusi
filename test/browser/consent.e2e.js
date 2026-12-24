import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome, Tab } from './chrome.js';

// The consent bar on the built site (SITE_URL: a local preview of the Worker build, so the page CSP is the one that
// ships, hashes and all), read from the browser's own network log. Nothing may go to a Google host before "Accept";
// Decline is as easy as Accept; the choice holds across pages; the footer opens the bar again; the tag runs under the
// CSP without a violation. Google Analytics hits are answered here with 204 and never reach Google, so the test sends
// nothing to the site's property. The container itself is fetched from www.googletagmanager.com (a public file).
// With CONSENT_SHOTS=<folder> it also saves the bar at 1440 and 390 px, light theme, in English and Indonesian.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the Worker preview (pnpm preview) and point SITE_URL at it');
const SHOTS = process.env.CONSENT_SHOTS;

const GOOGLE = /(^|\.)(google-analytics\.com|analytics\.google\.com|googletagmanager\.com|doubleclick\.net|google\.com|googleadservices\.com|googlesyndication\.com|google\.co\.id)$/;
const COLLECT = /(^|\.)(google-analytics\.com|analytics\.google\.com|doubleclick\.net|google\.com|google\.co\.id)$/;
const host = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

/** One browser context (its own cookies and storage, like one visitor) with a network log and every Google
    Analytics hit answered locally. */
async function visitor(width = 1440) {
  const { browserContextId } = await chrome.send('Target.createBrowserContext');
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const tab = new Tab(chrome, sessionId, targetId);
  const log = { requests: [], hits: [], loads: 0 };
  chrome.listeners.add((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Network.requestWillBeSent') log.requests.push(m.params.request.url);
    if (m.method === 'Page.loadEventFired') log.loads += 1;
    if (m.method === 'Fetch.requestPaused') {
      const { requestId, request } = m.params;
      if (COLLECT.test(host(request.url))) {
        log.hits.push({ url: request.url, body: request.postData ?? '' });
        tab.send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: SITE }, { name: 'Access-Control-Allow-Credentials', value: 'true' }] }).catch(() => {});
      } else tab.send('Fetch.continueRequest', { requestId }).catch(() => {});
    }
  });
  await tab.send('Page.enable');
  await tab.send('Network.enable');
  await tab.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await tab.send('Emulation.setDeviceMetricsOverride', { width, height: width < 600 ? 844 : 900, deviceScaleFactor: width < 600 ? 3 : 2, mobile: width < 600 });
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  // Every CSP violation of every page this visitor opens, kept in the page for the test to read.
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+e.blockedURI))" });
  const go = async (path) => {
    const before = log.loads;
    await tab.send('Page.navigate', { url: `${SITE}${path}` });
    for (let i = 0; i < 300 && log.loads === before; i++) await sleep(50);
    await tab.ev('document.fonts.ready.then(() => 1)');
  };
  const waitFor = async (expression, ms = 15_000) => {
    for (let i = 0; i < ms / 100; i++) {
      if (await tab.ev(expression)) return true;
      await sleep(100);
    }
    throw new Error(`timed out waiting for ${expression}`);
  };
  const google = () => log.requests.filter((url) => GOOGLE.test(host(url)));
  const cookies = async () => (await tab.send('Network.getCookies', { urls: [SITE] })).cookies.map((c) => c.name);
  const close = () => chrome.send('Target.disposeBrowserContext', { browserContextId });
  return { tab, log, go, waitFor, google, cookies, close };
}

const BAR = "document.querySelector('section.consent')";
const clickButton = (tab, name) => tab.ev(`[...document.querySelectorAll('.consent-btn')].find((b) => b.textContent === ${JSON.stringify(name)}).click() ?? 1`);

describe('before a choice', () => {
  it('asks on the first page, and nothing goes to Google: no script, no pixel, no hint, no cookie', async () => {
    const v = await visitor();
    await v.go('/en');
    await v.waitFor(`!!${BAR}`);
    await sleep(3000);
    expect(v.google()).toEqual([]);
    expect(await v.tab.ev(`[...document.querySelectorAll('link[rel~=dns-prefetch],link[rel~=preconnect],link[rel~=preload],img,iframe,script[src]')].map((e) => e.href || e.src).filter((u) => /google|doubleclick/.test(u))`)).toEqual([]);
    expect((await v.cookies()).filter((n) => n.startsWith('_g'))).toEqual([]);
    expect(await v.tab.ev("localStorage.getItem('efolusi-consent')")).toBeNull();
    expect(await v.tab.ev('window.__csp')).toEqual([]);
    // The bar is not in the prerendered page: the page's CSP hashes stay those of the page without it.
    expect(await v.tab.ev("fetch(location.href).then((r) => r.text()).then((t) => t.includes('consent-title'))")).toBe(false);
    await v.close();
  });

  it('gives Decline and Accept the same size, weight and look, on a desktop and on a phone', async () => {
    for (const width of [1440, 390]) {
      const v = await visitor(width);
      await v.go('/id');
      await v.waitFor(`!!${BAR}`);
      const look = await v.tab.ev(`[...document.querySelectorAll('.consent-btn')].map((b) => { const s = getComputedStyle(b), r = b.getBoundingClientRect(); return { text: b.textContent, w: Math.round(r.width), h: Math.round(r.height), weight: s.fontWeight, size: s.fontSize, bg: s.backgroundColor, color: s.color, border: s.borderColor }; })`);
      expect(look.map((b) => b.text)).toEqual(['Tolak', 'Setuju']);
      const [decline, accept] = look;
      expect({ ...decline, text: '' }, `${width}`).toEqual({ ...accept, text: '' });
      expect(decline.h).toBeGreaterThanOrEqual(44);
      await v.close();
    }
  });
});

describe('Decline', () => {
  it('closes the bar, holds across pages and reloads, and nothing goes to Google', async () => {
    const v = await visitor();
    await v.go('/en');
    await v.waitFor(`!!${BAR}`);
    await clickButton(v.tab, 'Decline');
    await v.waitFor(`!${BAR}`);
    expect(JSON.parse(await v.tab.ev("localStorage.getItem('efolusi-consent')")).analytics).toBe('denied');
    for (const path of ['/en/about', '/en/contact', '/en']) {
      await v.go(path);
      await sleep(1500);
      expect(await v.tab.ev(`!!${BAR}`), path).toBe(false);
    }
    expect(v.google()).toEqual([]);
    expect((await v.cookies()).filter((n) => n.startsWith('_g'))).toEqual([]);
    await v.close();
  });
});

describe('Accept', () => {
  it('loads the container after the choice, sends hits, and the CSP blocks nothing', async () => {
    const v = await visitor();
    await v.go('/en');
    await v.waitFor(`!!${BAR}`);
    expect(v.google()).toEqual([]);
    await clickButton(v.tab, 'Accept');
    await v.waitFor(`!${BAR}`);
    await v.waitFor('Array.isArray(window.dataLayer) && window.google_tag_manager !== undefined');
    for (let i = 0; i < 100 && !v.log.hits.length; i++) await sleep(100);
    expect(v.google().some((u) => u.startsWith('https://www.googletagmanager.com/gtm.js?id=GTM-MQJQQB84'))).toBe(true);
    expect(v.log.hits.length).toBeGreaterThan(0);
    expect(v.log.hits.some((h) => /[?&]tid=G-K5SNXL354Z/.test(h.url))).toBe(true);
    expect(await v.tab.ev('window.__csp')).toEqual([]);
    expect((await v.cookies()).some((n) => n === '_ga')).toBe(true);
    // The next page loads the tag again without asking.
    v.log.requests.length = 0;
    await v.go('/en/about');
    await v.waitFor('window.google_tag_manager !== undefined');
    expect(await v.tab.ev(`!!${BAR}`)).toBe(false);
    expect(await v.tab.ev('window.__csp')).toEqual([]);
    // No email, phone or address from a form field leaves in a hit (the container's automatic user-provided data).
    await v.go('/en/contact');
    await v.waitFor('window.google_tag_manager !== undefined');
    await v.tab.ev(`(() => { const f = document.querySelector('input[type=email]'); if (!f) return 0; f.focus(); f.value = 'visitor@example.com'; f.dispatchEvent(new Event('input', { bubbles: true })); f.blur(); return 1; })()`);
    await sleep(3000);
    const sent = v.log.hits.map((h) => `${h.url}\n${h.body}`).join('\n');
    expect(sent).not.toMatch(/visitor(%40|@)example\.com/);
    expect(sent).not.toMatch(/[?&](em|_em|ecid)=/);
    expect(await v.tab.ev('window.__csp')).toEqual([]);
    await v.close();
  });
});

describe('the footer entry', () => {
  it('opens the bar again; a change to Decline removes the Google cookies and stops the tag', async () => {
    const v = await visitor();
    await v.go('/en');
    await v.waitFor(`!!${BAR}`);
    await clickButton(v.tab, 'Accept');
    await v.waitFor('window.google_tag_manager !== undefined');
    for (let i = 0; i < 100 && !(await v.cookies()).includes('_ga'); i++) await sleep(100);
    expect(await v.tab.ev("document.querySelector('.consent-open').textContent")).toBe('Cookie settings');
    await v.tab.ev("document.querySelector('.consent-open').focus() ?? document.querySelector('.consent-open').click() ?? 1");
    await v.waitFor(`!!${BAR}`);
    expect(await v.tab.ev("document.querySelector('.consent-now').textContent")).toBe('Your choice now: accepted.');
    expect(await v.tab.ev('document.activeElement.textContent')).toBe('Decline');
    const loads = v.log.loads;
    await clickButton(v.tab, 'Decline');
    for (let i = 0; i < 200 && v.log.loads === loads; i++) await sleep(50);
    expect(v.log.loads).toBeGreaterThan(loads);
    v.log.requests.length = 0;
    await sleep(3000);
    expect(await v.tab.ev('window.google_tag_manager === undefined')).toBe(true);
    expect(v.google()).toEqual([]);
    expect((await v.cookies()).filter((n) => n.startsWith('_g'))).toEqual([]);
    expect(JSON.parse(await v.tab.ev("localStorage.getItem('efolusi-consent')")).analytics).toBe('denied');
    await v.close();
  });

  it('reads "Pengaturan cookie" in Indonesian and Escape closes the bar without a change', async () => {
    const v = await visitor(390);
    await v.go('/id');
    await v.waitFor(`!!${BAR}`);
    await clickButton(v.tab, 'Tolak');
    await v.waitFor(`!${BAR}`);
    expect(await v.tab.ev("document.querySelector('.consent-open').textContent")).toBe('Pengaturan cookie');
    await v.tab.ev("document.querySelector('.consent-open').focus() ?? document.querySelector('.consent-open').click() ?? 1");
    await v.waitFor(`!!${BAR}`);
    await v.tab.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await v.tab.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await v.waitFor(`!${BAR}`);
    expect(await v.tab.ev("document.activeElement.className")).toContain('consent-open');
    expect(v.google()).toEqual([]);
    await v.close();
  });
});

describe.skipIf(!SHOTS)('pictures of the bar', () => {
  it('saves the bar at 1440 and 390 px, light, in English and Indonesian', async () => {
    mkdirSync(SHOTS, { recursive: true });
    for (const [lang, suffix] of [['en', ''], ['id', '-id']]) {
      for (const width of [1440, 390]) {
        const v = await visitor(width);
        await v.go(`/${lang}`);
        await v.waitFor(`!!${BAR}`);
        await sleep(600);
        const { data } = await v.tab.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(SHOTS, `bar-${width}${suffix}.png`), Buffer.from(data, 'base64'));
        expect(v.google()).toEqual([]);
        await v.close();
      }
    }
  });
});
