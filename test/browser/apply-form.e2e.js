import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome, Tab } from './chrome.js';

// The careers apply form as the browser lays it out, at every 20 px from 320 to 1440 px, in English and Indonesian,
// empty and with its field errors shown. The 2026-12-26 pictures showed fields 54 px past their card at 390 px and a
// clipped error line. SITE_URL: the OpenNext Worker preview of a build with the apply switch on (APPLY_FORM_ON in
// app/lib/careers.mjs set to true for that build only; with it off the page does not exist). The API is not called:
// a script in the page answers /api/careers/me as a signed-in person with a verified email.
// Rules, from the rendered boxes and text:
//   1. no element of the form, its errors or the privacy note runs past the form's card;
//   2. the card is at most 720 px (Meridian's text width) and no value from Efolusi ID is cut;
//   3. the page does not scroll sideways.
// A failure lists each fault as "<width> <lang> <state> <element>: <what> by <px>".

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview of a build with the apply switch on');

const WIDTHS = Array.from({ length: (1440 - 320) / 20 + 1 }, (_, i) => 320 + i * 20);
const SLACK = 0.5;

const MOCK = `(() => {
  const me = { ok: true, signedIn: true, name: 'Ana Pratiwi Kusumawardhani', email: 'ana.pratiwi.kusumawardhani@example.com', emailVerified: true, applications: [] };
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    if (url.includes('/api/careers/me')) return Promise.resolve(new Response(JSON.stringify(me), { status: 200, headers: { 'content-type': 'application/json' } }));
    if (url.includes('/api/careers/') || url.includes('/api/auth/')) return Promise.resolve(new Response('{"ok":false,"error":"server_error"}', { status: 500 }));
    return real(input, init);
  };
})();`;

const MEASURE = `((slack) => {
  const out = [];
  const form = document.querySelector('form.form');
  if (!form) return ['form: not rendered'];
  const card = form.closest('.card');
  const c = card.getBoundingClientRect();
  const name = (el) => (el.id || el.getAttribute('aria-label') || el.className || el.tagName).toString().trim().slice(0, 40);
  const textRect = (el) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
  for (const el of card.querySelectorAll('label, dt, .readout, input, textarea, button, .hint, .error, .ef-filedrop, .ef-filedrop__title, .ef-filedrop__hint, .privacy-note, .privacy-note p, .form-status')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.right > c.right + slack) out.push(name(el) + ': past the card by ' + (r.right - c.right).toFixed(1));
    if (r.left < c.left - slack) out.push(name(el) + ': before the card by ' + (c.left - r.left).toFixed(1));
    const t = textRect(el);
    if (t.width && t.right > c.right + slack) out.push(name(el) + ': text past the card by ' + (t.right - c.right).toFixed(1));
  }
  if (c.width > 720 + slack) out.push('card: wider than the text width by ' + (c.width - 720).toFixed(1));
  for (const el of card.querySelectorAll('.readout')) if (el.scrollWidth > el.clientWidth) out.push(name(el) + ': value cut by ' + (el.scrollWidth - el.clientWidth));
  const sx = document.documentElement.scrollWidth - innerWidth;
  if (sx > slack) out.push('page: scrolls sideways by ' + sx.toFixed(1));
  return [...new Set(out)];
})(${SLACK})`;

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

/** A tab with the API answered in the page, opened on `url` at `width`. */
async function openMocked(url, width) {
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const tab = new Tab(chrome, sessionId, targetId);
  await tab.send('Page.enable');
  await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
  await tab.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await tab.send('Page.navigate', { url });
  await tab.ev(`new Promise((resolve) => { const t = Date.now(); (function wait() { if (document.querySelector('form.form') || Date.now() - t > 10000) resolve(1); else setTimeout(wait, 50); })(); })`);
  await tab.ev('document.fonts.ready.then(() => 1)');
  return tab;
}

describe('the apply form at every width', () => {
  it('keeps every field, error and note inside its card, 320 to 1440 px, EN and ID, empty and with errors', async () => {
    const faults = [];
    for (const lang of ['en', 'id']) {
      const tab = await openMocked(`${SITE}/${lang}/careers/go-engineer/apply`, 1440);
      try {
        for (const state of ['empty', 'errors']) {
          if (state === 'errors') {
            await tab.ev(`(document.querySelector('form.form').requestSubmit(), 1)`);
            await tab.ev('new Promise((r) => setTimeout(() => r(1), 100))');
            const shown = await tab.ev(`document.querySelectorAll('.field .error').length`);
            expect(shown, `${lang}: the empty form shows its field errors`).toBeGreaterThan(0);
          }
          for (const width of WIDTHS) {
            await tab.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
            await tab.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))');
            for (const f of await tab.ev(MEASURE)) faults.push(`${width} ${lang} ${state} ${f}`);
          }
        }
      } finally {
        await tab.close();
      }
    }
    expect(faults).toEqual([]);
  });
});
