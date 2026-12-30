// Pictures of the header for the owner's before-and-after look at a change:
// `node scripts/header-pictures.mjs <out-dir> <name>=<site> ...`, for example
// `after=http://localhost:8787 before=https://efolusi.com`. It drives the repo's own headless Chrome
// (test/browser/chrome.js) and writes into <out-dir>:
// - <name>-<lang>-390-<theme>.png: the open phone menu, the 390 by 844 screen; "after" is opened with a pointer
//   click through the driver, as after a tap, so no focus ring shows;
// - <name>-<lang>-1280-light.png: the desktop bar;
// - for "after" only: focus-en-390-<theme>.png (opened by keyboard), after-en-390-scrolled.png (a 390 by 560 screen,
//   scrolled to the end), after-en-390-current.png (on /en/security) and walk-en-390-NN.png (a keyboard walk that
//   fails when the focus is not where it is expected);
// - changes-id-390-light.png: the Indonesian phone menu, before and after side by side, with what changed written beside it;
// - changes-id-1280-light.png: the Indonesian desktop page, before above after, with what changed written between them.
// The two marked sheets are written in Indonesian, with numbers measured on the pages of the same run.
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

// What the marked sheets read, from either header: the box of each part, and the weight of a link row.
const read = (parts) => `(() => {
  const found = {};
  for (const [name, selector] of Object.entries(${JSON.stringify(parts)})) {
    const el = document.querySelector(selector);
    if (!el) { found[name] = null; continue; }
    const r = el.getBoundingClientRect();
    found[name] = { x: r.left, y: r.top, width: r.width, height: r.height, weight: getComputedStyle(el).fontWeight };
  }
  return found;
})()`;
const PHONE = read({
  panel: '.ef-site-header__panel, .mnav', link: '.ef-site-header__panel nav a, .mnav nav a',
  button: '.ef-site-header__panel-actions > a, .mnav-actions > .btn-primary',
  language: '.ef-site-header__panel [data-slot="header-language"]', theme: '.ef-site-header__panel [data-slot="theme-toggle"]',
  github: `.ef-site-header__panel .ef-header-tools__github, .mnav a[href="${REPOSITORY}"]`
});
const DESKTOP = read({
  bar: '.ef-site-header__inner, .site-header > .wrap',
  button: '.ef-site-header__inner .ef-header-tools__primary, .head-actions > .btn-primary',
  github: `.ef-site-header__inner .ef-header-tools__github, .head-actions a[href="${REPOSITORY}"]`
});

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

const MARK = '#c2185b';
const round = Math.round;
const picture = (data, x, y, width, height) => `<image href="data:image/png;base64,${data}" x="${x}" y="${y}" width="${width}" height="${height}"/><rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="#888"/>`;
const title = (text, x, y) => `<text x="${x}" y="${y}" font-size="20" font-weight="700">${xml(text)}</text>`;
const outline = (box) => `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="none"/>`;

// One SVG page of the given size, drawn by the same Chrome and written as <name>.png.
async function draw(name, width, height, body) {
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#fff">
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="sans-serif" font-size="15" fill="#111">
${body}
</svg>`;
  const folder = mkdtempSync(join(tmpdir(), 'header-sheet-'));
  try {
    const page = join(folder, 'sheet.html');
    writeFileSync(page, html);
    await visit(pathToFileURL(page).href, { width }, async (tab) => {
      await tab.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await shot(tab, name);
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// The distance from the panel's left edge to the link rows and to the buttons; nothing when neither moved.
function insets(before, after) {
  const gap = (boxes, part) => round(boxes[part].x - boxes.panel.x);
  const moved = [['baris', 'link'], ['tombol', 'button']]
    .map(([word, part]) => ({ word, from: gap(before, part), to: gap(after, part) }))
    .filter(({ from, to }) => from !== to);
  if (!moved.length) return null;
  const [first, second] = moved;
  const text = second && first.from === second.from && first.to === second.to
    ? `baris dan tombol ${first.from}→${first.to} px`
    : moved.map(({ word, from, to }) => `${word} ${from}→${to} px`).join(', ');
  return `berubah: jarak tepi ${text} (header bersama)`;
}

// The phone menu, before and after side by side; the callouts are an SVG laid over the two pictures.
async function phoneSheet({ before, after }) {
  const left = 24;
  const right = left + 390 + 24;
  const column = right + 390 + 40;
  const top = 56;
  const width = column + 420;
  const height = top + 844 + 24;
  const at = (box) => ({ x: right + box.x, y: top + box.y, width: box.width, height: box.height });
  const { link, button, language, theme, github } = after.boxes;
  const tools = { x: language.x, y: language.y, width: theme.x + theme.width - language.x, height: language.height };
  const weight = link.weight === before.boxes.link.weight
    ? 'tetap: bobot baris tautan (header bersama, sama di semua situs)'
    : 'berubah: baris tautan berbobot biasa (header bersama, sama di semua situs)';
  const inset = insets(before.boxes, after.boxes);
  const notes = [
    [link, weight],
    ...(inset ? [[button, inset]] : []),
    [github, `${before.boxes.github ? 'tetap' : 'baru'}: GitHub (standar baris 23)`],
    [tools, 'dipindah: bahasa dan tema ke satu baris alat berkotak (standar header baris 45)', true]
  ];
  let free = top;
  const marks = notes.map(([target, text, under]) => {
    const box = at(target);
    const rows = lines(text);
    // a callout under its part leaves it by the bottom edge, so it does not cross the part beside it
    const y = Math.max(under ? box.y + box.height + 24 : box.y + box.height / 2, free);
    free = y + rows.length * 20 + 20;
    const path = under ? `M${box.x + box.width / 2} ${box.y + box.height} V${y} H${column - 8}` : `M${box.x + box.width} ${box.y + box.height / 2} H${column - 24} V${y} H${column - 8}`;
    return `${outline(box)}<path d="${path}" fill="none"/>`
      + `<text x="${column}" y="${y + 5}" stroke="none">${rows.map((row, i) => `<tspan x="${column}" dy="${i ? 20 : 0}">${xml(row)}</tspan>`).join('')}</text>`;
  }).join('');
  await draw('changes-id-390-light', width, height, `${title('Sebelum (live)', left, 36)}${title('Sesudah (perubahan ini)', right, 36)}
${picture(before.data, left, top, 390, 844)}${picture(after.data, right, top, 390, 844)}
<g stroke="${MARK}" stroke-width="2">${marks}</g>`);
}

// The desktop page, before above after; the callouts stand in a band above the "after" header.
async function desktopSheet({ before, after }) {
  const left = 24;
  const top = 56;
  const width = left + 1280 + 24;
  const under = top + 900 + 40;
  const next = under + 100;
  const height = next + 900 + 24;
  const at = (box) => ({ x: left + box.x, y: next + box.y, width: box.width, height: box.height });
  const bar = at(after.boxes.bar);
  const button = at(after.boxes.button);
  const github = at(after.boxes.github);
  const sizes = [['tinggi bar', 'bar'], ['tombol', 'button']].map(([word, part]) => {
    const [from, to] = [round(before.boxes[part].height), round(after.boxes[part].height)];
    return from === to ? { state: 'tetap', text: `${word} ${to} px` } : { state: 'berubah', text: `${word} ${from}→${to} px` };
  });
  const [first, second] = sizes;
  const measured = first.state === second.state ? `${first.state}: ${first.text}, ${second.text}` : `${first.state}: ${first.text}; ${second.state}: ${second.text}`;
  const callout = (x, from, y, text) => `<path d="M${x} ${from} V${y + 8}" fill="none"/><text x="${x - 8}" y="${y}" stroke="none">${xml(text)}</text>`;
  const marks = `${outline(bar)}${outline(button)}${outline(github)}`
    + callout(left + 240, bar.y, next - 52, `${measured} (header bersama, sama di semua situs)`)
    + callout(github.x + github.width / 2, github.y, next - 24, `${before.boxes.github ? 'tetap' : 'baru'}: GitHub`);
  await draw('changes-id-1280-light', width, height, `${title('Sebelum (live)', left, 36)}${picture(before.data, left, top, 1280, 900)}
${title('Sesudah (perubahan ini)', left, under)}${picture(after.data, left, next, 1280, 900)}
<g stroke="${MARK}" stroke-width="2">${marks}</g>`);
}

const chrome = await Chrome.start();
try {
  const phone = {};
  const desktop = {};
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
        if (lang === 'id' && theme === 'light') phone[name] = { data, boxes: await tab.ev(PHONE) };
      });
    }
    for (const lang of ['en', 'id']) await visit(`${site}/${lang}`, { width: 1280 }, async (tab) => {
      const data = await shot(tab, `${name}-${lang}-1280-light`);
      if (lang === 'id') desktop[name] = { data, boxes: await tab.ev(DESKTOP) };
    });
    if (name === 'after') await extras(site);
  }
  if (phone.before && phone.after) await phoneSheet(phone);
  if (desktop.before && desktop.after) await desktopSheet(desktop);
} finally {
  await chrome.stop();
}
