// Pictures of the header for the owner's before-and-after look at a change:
// `node scripts/header-pictures.mjs <out-dir> <name>=<site> ...`, for example
// `after=http://localhost:8787 before=https://efolusi.com`. It drives the repo's own headless Chrome
// (test/browser/chrome.js) and writes into <out-dir>:
// - <name>-<lang>-390-<theme>.png: the open phone menu, the 390 by 844 screen; "after" is opened with a pointer
//   click through the driver, as after a tap, so no focus ring shows;
// - <name>-en-1280-light.png: the desktop bar;
// - for "after" only: focus-en-390-<theme>.png (opened by keyboard), after-en-390-scrolled.png (a 390 by 560 screen,
//   scrolled to the end), after-en-390-current.png (on /en/security) and walk-en-390-NN.png (a keyboard walk that
//   fails when the focus is not where it is expected);
// - changes-en-390-light.png: before and after side by side, with what changed written beside it.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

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

const MENU = '.ef-site-header__menu';
const REPOSITORY = 'https://github.com/efolusi/efolusi';
const sleep = (tab, ms) => tab.ev(`new Promise((r) => setTimeout(r, ${ms}))`);
const expanded = (tab) => tab.ev(`document.querySelector('${MENU}').getAttribute('aria-expanded') === 'true'`);
const check = (truth, what) => {
  if (!truth) throw new Error(what);
};

const press = async (tab, key, code, more = {}) => {
  await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...more });
  await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code });
};

// A real pointer click on the menu button; the pointer then leaves, so no hover ground stays on the button.
async function openByTap(tab) {
  const { x, y, bottom } = await tab.ev(`(() => { const r = document.querySelector('${MENU}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, bottom: innerHeight - 1 }; })()`);
  // the button answers only once React has taken the page over
  for (let i = 0; i < 50 && !(await expanded(tab)); i++) {
    await tab.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    for (const type of ['mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    await sleep(tab, 100);
  }
  check(await expanded(tab), 'the menu did not open with a click');
  await tab.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: bottom });
  await sleep(tab, 500);
  check(await tab.ev(`!document.activeElement.matches(':focus-visible')`), 'a focus ring shows after a click');
}

async function openByKey(tab) {
  await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await tab.ev(`document.querySelector('${MENU}').focus()`);
  for (let i = 0; i < 50 && !(await expanded(tab)); i++) {
    await press(tab, 'Enter', 13, { text: '\r' });
    await sleep(tab, 100);
  }
  check(await expanded(tab), 'the menu did not open with Enter');
  await sleep(tab, 500);
  check(await tab.ev(`document.activeElement === document.querySelector('.ef-site-header__panel a') && document.activeElement.matches(':focus-visible')`), 'the first link has no focus ring after a keyboard open');
}

async function shot(tab, name) {
  const { data } = await tab.send('Page.captureScreenshot', { format: 'png' });
  const file = join(out, `${name}.png`);
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`wrote ${file}`);
  return data;
}

async function visit(url, view, run) {
  const tab = await chrome.open(url, view);
  try {
    return await run(tab);
  } finally {
    await tab.close();
  }
}

// The boxes the marked sheet reads, from either header.
const BOXES = `(() => {
  const box = (selector) => { const el = document.querySelector(selector); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; };
  return {
    bar: box('.ef-site-header__inner, .site-header > .wrap'), button: box('.ef-site-header__menu, .menu-btn'),
    link: box('.ef-site-header__panel nav a'), language: box('.ef-site-header__panel [data-slot="header-language"]'),
    theme: box('.ef-site-header__panel [data-slot="theme-toggle"]'), github: box('.ef-site-header__panel .ef-header-tools__github')
  };
})()`;

// What a keyboard walk must pass, in order.
const WALK = ['/en/products', '/en/about', '/en/security', '/en/careers', '/en/token', '/en/contact', 'https://my.efolusi.com/sign-in?lang=en', '/id', 'theme', REPOSITORY];
const FOCUSED = `(() => { const el = document.activeElement; return el.matches('${MENU}') ? 'menu' : el.matches('[data-slot="theme-toggle"]') ? 'theme' : el.getAttribute('href'); })()`;

async function extras(site) {
  for (const theme of ['light', 'dark']) await visit(`${site}/en`, { width: 390, theme }, async (tab) => {
    await openByKey(tab);
    await shot(tab, `focus-en-390-${theme}`);
  });

  await visit(`${site}/en`, { width: 390 }, async (tab) => {
    await tab.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 560, deviceScaleFactor: 1, mobile: true });
    await openByTap(tab);
    const seen = await tab.ev(`(() => {
      const panel = document.querySelector('.ef-site-header__panel');
      panel.scrollTop = panel.scrollHeight;
      const tools = [...panel.querySelectorAll('.ef-header-tools__button')].map((el) => el.getBoundingClientRect());
      return { content: panel.scrollHeight, room: panel.clientHeight, tools: tools.length, inside: tools.every((r) => r.top >= panel.getBoundingClientRect().top && r.bottom <= innerHeight) };
    })()`);
    console.log(`short screen: panel content ${seen.content} px in ${seen.room} px`);
    check(seen.tools === 3 && seen.inside, 'not every tool is reachable on a 390 by 560 screen');
    await sleep(tab, 200);
    await shot(tab, 'after-en-390-scrolled');
  });

  await visit(`${site}/en/security`, { width: 390 }, async (tab) => {
    await openByTap(tab);
    check(await tab.ev(`document.querySelector('.ef-site-header__panel [aria-current="page"]')?.getAttribute('href') === '/en/security'`), 'the current page is not marked');
    await shot(tab, 'after-en-390-current');
  });

  await visit(`${site}/en`, { width: 390 }, async (tab) => {
    await openByKey(tab);
    let step = 0;
    const stop = async (expected) => {
      await sleep(tab, 300);
      const focused = await tab.ev(FOCUSED);
      check(focused === expected, `keyboard walk step ${step + 1}: focus on ${focused}, expected ${expected}`);
      await shot(tab, `walk-en-390-${String(++step).padStart(2, '0')}`);
    };
    for (const [i, expected] of WALK.entries()) {
      if (i) await press(tab, 'Tab', 9);
      await stop(expected);
    }
    await press(tab, 'Escape', 27);
    await stop('menu');
    check(!(await expanded(tab)), 'Escape did not close the menu');
  });
}

const xml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const lines = (text) => text.match(/.{1,48}(\s|$)/g).map((line) => line.trim());

// Before and after side by side; the callouts are an SVG laid over the two pictures. The numbers are the ones measured
// on the two pages.
async function sheet({ before, after }) {
  const left = 24;
  const right = left + 390 + 24;
  const column = right + 390 + 40;
  const top = 56;
  const width = column + 420;
  const height = top + 844 + 24;
  const at = (box) => ({ x: right + box.x, y: top + box.y, width: box.width, height: box.height });
  const { bar, button, link, language, theme, github } = after.boxes;
  const tools = { x: language.x, y: language.y, width: theme.x + theme.width - language.x, height: language.height };
  const round = Math.round;
  const notes = [
    [bar, `changed: bar ${round(before.boxes.bar.height)}→${round(bar.height)} px, buttons ${round(before.boxes.button.height)}→${round(button.height)} px (shared header, same on every site)`],
    [link, 'changed: link rows regular weight (shared header, same on every site)'],
    [github, 'new: GitHub (standard line 23)'],
    [tools, 'moved: language and theme into one row of boxed tools (header standard line 45)', true]
  ];
  let free = top;
  const marks = notes.map(([target, text, under]) => {
    const box = at(target);
    const rows = lines(text);
    // a callout under its part leaves it by the bottom edge, so it does not cross the part beside it
    const y = Math.max(under ? box.y + box.height + 24 : box.y + box.height / 2, free);
    free = y + rows.length * 20 + 20;
    const path = under ? `M${box.x + box.width / 2} ${box.y + box.height} V${y} H${column - 8}` : `M${box.x + box.width} ${box.y + box.height / 2} H${column - 24} V${y} H${column - 8}`;
    return `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="none"/><path d="${path}" fill="none"/>`
      + `<text x="${column}" y="${y + 5}" stroke="none">${rows.map((row, i) => `<tspan x="${column}" dy="${i ? 20 : 0}">${xml(row)}</tspan>`).join('')}</text>`;
  }).join('');
  const picture = (data, x) => `<image href="data:image/png;base64,${data}" x="${x}" y="${top}" width="390" height="844"/><rect x="${x}" y="${top}" width="390" height="844" fill="none" stroke="#888"/>`;
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff">
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="sans-serif" font-size="15" fill="#111">
<text x="${left}" y="36" font-size="20" font-weight="700">Before (live)</text><text x="${right}" y="36" font-size="20" font-weight="700">After (this change)</text>
${picture(before.data, left)}${picture(after.data, right)}
<g stroke="#c2185b" stroke-width="2">${marks}</g>
</svg>`;
  const folder = mkdtempSync(join(tmpdir(), 'header-sheet-'));
  try {
    const page = join(folder, 'sheet.html');
    writeFileSync(page, html);
    await visit(pathToFileURL(page).href, { width }, async (tab) => {
      await tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await shot(tab, 'changes-en-390-light');
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const chrome = await Chrome.start();
try {
  const pair = {};
  for (const arg of sites) {
    const at = arg.indexOf('=');
    const [name, site] = [arg.slice(0, at), arg.slice(at + 1).replace(/\/$/, '')];
    for (const lang of ['en', 'id']) for (const theme of ['light', 'dark']) {
      await visit(`${site}/${lang}`, { width: 390, theme }, async (tab) => {
        if (name === 'after') await openByTap(tab);
        else {
          await tab.ev(OPEN);
          // the menu's entrance has settled, under reduced motion as the browser tests run
          await sleep(tab, 500);
        }
        const data = await shot(tab, `${name}-${lang}-390-${theme}`);
        if (lang === 'en' && theme === 'light') pair[name] = { data, boxes: await tab.ev(BOXES) };
      });
    }
    await visit(`${site}/en`, { width: 1280 }, (tab) => shot(tab, `${name}-en-1280-light`));
    if (name === 'after') await extras(site);
  }
  if (pair.before && pair.after) await sheet(pair);
} finally {
  await chrome.stop();
}
