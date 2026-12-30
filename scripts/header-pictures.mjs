// Pictures of the open phone menu at 390 px, English and Indonesian, light and dark, for the owner's before-and-after
// look at a header change: `node scripts/header-pictures.mjs <out-dir> <name>=<site> ...`, for example
// `after=http://localhost:8787 before=https://efolusi.com`. It drives the repo's own headless Chrome
// (test/browser/chrome.js) and writes <out-dir>/<name>-<lang>-390-<theme>.png, the 390 by 844 screen.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { Chrome } from '../test/browser/chrome.js';

const [out, ...sites] = process.argv.slice(2);
if (!out || !sites.length) throw new Error('usage: node scripts/header-pictures.mjs <out-dir> <name>=<site> ...');
mkdirSync(out, { recursive: true });

// The shared header's menu button, or the one the site drew before it.
const OPEN = `new Promise((done, fail) => {
  let tries = 0;
  const open = () => {
    const b = document.querySelector('.ef-site-header__menu, .menu-btn');
    if (b?.getAttribute('aria-expanded') === 'true') return done(1);
    if (++tries > 50) return fail(new Error('the menu did not open'));
    b?.click();
    setTimeout(open, 100);
  };
  open();
})`;

const chrome = await Chrome.start();
try {
  for (const pair of sites) {
    const at = pair.indexOf('=');
    const [name, site] = [pair.slice(0, at), pair.slice(at + 1).replace(/\/$/, '')];
    for (const lang of ['en', 'id']) for (const theme of ['light', 'dark']) {
      const tab = await chrome.open(`${site}/${lang}`, { width: 390, theme });
      try {
        await tab.ev(OPEN);
        // the menu's entrance has settled, under reduced motion as the browser tests run
        await tab.ev('new Promise((r) => setTimeout(r, 500))');
        const { data } = await tab.send('Page.captureScreenshot', { format: 'png' });
        const file = join(out, `${name}-${lang}-390-${theme}.png`);
        writeFileSync(file, Buffer.from(data, 'base64'));
        console.log(`wrote ${file}`);
      } finally {
        await tab.close();
      }
    }
  }
} finally {
  await chrome.stop();
}
