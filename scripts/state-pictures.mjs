// Pictures of the states a visit rarely shows, for a person's look at a change before it merges:
// `node scripts/state-pictures.mjs <out-dir> <site>`, for example `<out-dir> http://localhost:8787`. It drives the repo's
// own headless Chrome (test/browser/chrome.js), as scripts/header-pictures.mjs does, and writes into <out-dir>, each in
// English and Indonesian, at 390 and 1280 px, light and dark, as <state>-<lang>-<width>-<theme>.png:
// - error-page: a page that broke, in the site frame (the token page, its live figures answered with nothing);
// - error-plain: a fault in the layout around the page (the browser refuses the language cookie);
// - contact-form: the form as it opens; contact-errors: sent empty; contact-closed: a fault a retry cannot help.
// No form reaches the server: the page's own requests are answered in the browser. It fails when a state does not show.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { Chrome } from '../test/browser/chrome.js';

const [out, address] = process.argv.slice(2);
if (!out || !address) throw new Error('usage: node scripts/state-pictures.mjs <out-dir> <site>');
const site = address.replace(/\/$/, '');
mkdirSync(out, { recursive: true });

// Runs before the page's own scripts: the consent question is answered, so its bar covers nothing.
const ANSWERED = `localStorage.setItem('efolusi-consent', JSON.stringify({ analytics: 'denied', at: new Date(Date.now() - 60000).toISOString() }));`;
const answer = (path, body, status) => `{ const real = window.fetch; window.fetch = (url, init) => String(url).startsWith('${path}') ? Promise.resolve(Response.json(${body}, { status: ${status} })) : real(url, init); }`;
// Only once React holds the form: before that, the browser itself would post it to the server.
const whenReady = (act) => `const form = document.querySelector('.form'); if (form && Object.keys(form).some((key) => key.startsWith('__reactProps'))) { ${act} }`;
const send = `form.querySelector('button[type="submit"]').click();`;
const fill = `for (const [name, value] of [['name', 'Ada'], ['email', 'ada@example.com'], ['message', 'Hello']]) form.elements[name].value = value;`;
const FORM = '#write .card';

// Each state: the page, what is set up before it loads, what is done until `shown` holds, and the part to picture
// (the screen when none is named).
const STATES = {
  'error-page': { path: '/token', before: answer('/api/buyback', '{}', 200), shown: `!!document.querySelector('main [role="alert"] h1') && !!document.querySelector('.site-footer')` },
  'error-plain': { path: '/about', before: `Object.defineProperty(document, 'cookie', { get: () => '', set: () => { throw new Error('refused'); } });`, shown: `!!document.querySelector('.plain-error h1')` },
  'contact-form': { path: '/contact', shown: `!!document.querySelector('.form')`, part: FORM },
  'contact-errors': { path: '/contact', act: whenReady(send), shown: `document.querySelectorAll('.form .field .error').length === 3`, part: FORM },
  'contact-closed': { path: '/contact', before: answer('/api/contact', `{ ok: false, code: 'contact_closed' }`, 502), act: whenReady(`${fill} ${send}`), shown: `document.querySelector('.form [role="alert"]')?.textContent.includes('hi@efolusi.com')`, part: FORM }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(tab, state) {
  for (let i = 0; i < 150; i += 1) {
    if (await tab.ev(state.shown).catch(() => false)) return true;
    // Again until React has taken the page over and answers.
    if (state.act) await tab.ev(`(() => { ${state.act}; return 1; })()`).catch(() => 0);
    await sleep(100);
  }
  return false;
}

const chrome = await Chrome.start();
try {
  for (const [name, state] of Object.entries(STATES)) for (const lang of ['en', 'id']) for (const width of [390, 1280]) for (const theme of ['light', 'dark']) {
    const file = `${name}-${lang}-${width}-${theme}`;
    const tab = await chrome.open('about:blank', { width, theme });
    try {
      await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol.startsWith('http')) { ${ANSWERED} ${state.before ?? ''} }` });
      await tab.send('Page.navigate', { url: `${site}/${lang}${state.path}` });
      if (!(await until(tab, state))) throw new Error(`${file}: the state does not show`);
      await tab.ev('document.fonts.ready.then(() => 1)');
      await tab.ev('(() => { document.activeElement?.blur(); scrollTo(0, 0); return 1; })()');
      await sleep(500);
      const clip = state.part && await tab.ev(`(() => { const r = document.querySelector(${JSON.stringify(state.part)}).getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, width: r.width, height: r.height, scale: 1 }; })()`);
      const { data } = await tab.send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip, captureBeyondViewport: true } : {}) });
      writeFileSync(join(out, `${file}.png`), Buffer.from(data, 'base64'));
      console.log(`wrote ${file}.png`);
    } finally {
      await tab.close();
    }
  }
} finally {
  await chrome.stop();
}
