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
// - changes-id-390-light.png: the Indonesian phone menu, before and after side by side, each change numbered on "after"
//   and listed beside it;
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

// What the marked sheets read, from either header: the box of each part, its type, and its edge and corner.
const read = (parts) => `(() => {
  const found = {};
  for (const [name, selector] of Object.entries(${JSON.stringify(parts)})) {
    const el = document.querySelector(selector);
    if (!el) { found[name] = null; continue; }
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const rgb = s.borderTopColor.match(/^rgb\\((\\d+), (\\d+), (\\d+)\\)$/);
    found[name] = { x: r.left, y: r.top, width: r.width, height: r.height, weight: s.fontWeight, font: s.fontFamily.split(',')[0].replace(/["']/g, ''), size: parseFloat(s.fontSize),
      edge: rgb ? '#' + rgb.slice(1).map((n) => Number(n).toString(16).padStart(2, '0')).join('') : s.borderTopColor, corner: parseFloat(s.borderTopLeftRadius) };
  }
  return found;
})()`;
const PHONE = read({
  panel: '.ef-site-header__panel, .mnav', link: '.ef-site-header__panel nav a, .mnav nav a',
  primary: '.ef-site-header__panel-actions > a:not([href*="/sign-in"]), .mnav-actions > .btn-primary',
  account: '.ef-site-header__panel-actions > a[href*="/sign-in"], .mnav-actions > a[href*="/sign-in"]',
  close: '.ef-site-header__menu, .menu-btn',
  language: '.ef-site-header__panel [data-slot="header-language"]', theme: '.ef-site-header__panel [data-slot="theme-toggle"]',
  github: `.ef-site-header__panel .ef-header-tools__github, .mnav a[href="${REPOSITORY}"]`
});
// What the open menu does to the page behind it.
const BEHIND = `(() => {
  const scrim = document.querySelector('.ef-site-header__scrim');
  return {
    dim: Boolean(scrim) && getComputedStyle(scrim).display !== 'none',
    lock: [document.documentElement, document.body].some((el) => getComputedStyle(el).overflowY === 'hidden')
  };
})()`;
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

// What was measured before and after, as "berubah: <name>, <word> X→Y; tetap: <name>, <word> Y".
function compared(name, values) {
  const say = (state, list, text) => (list.length ? [`${state}: ${name ? `${name}, ` : ''}${list.map(text).join(', ')}`] : []);
  return [
    ...say('berubah', values.filter(([, from, to]) => from !== to), ([word, from, to, unit = '']) => `${word} ${from}→${to}${unit}`),
    ...say('tetap', values.filter(([, from, to]) => from === to), ([word, , to, unit = '']) => `${word} ${to}${unit}`)
  ].join('; ');
}

const badge = (number, x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="${MARK}" stroke="#fff"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-weight="700" fill="#fff" stroke="none">${number}</text>`;

// The phone menu, before and after side by side; each change is numbered on the "after" picture and listed beside it.
async function phoneSheet({ before, after }) {
  const left = 24;
  const right = left + 390 + 24;
  const column = right + 390 + 40;
  const top = 56;
  const width = column + 420;
  const height = top + 844 + 24;
  const at = (box) => ({ x: right + box.x, y: top + box.y, width: box.width, height: box.height });
  const was = before.boxes;
  const is = after.boxes;
  const [link, primary, account, close, language, theme, github, panel] = ['link', 'primary', 'account', 'close', 'language', 'theme', 'github', 'panel'].map((part) => at(is[part]));
  const both = (part, key) => [round(was[part][key]), round(is[part][key])];
  const inset = (boxes, part) => round(boxes[part].x - boxes.panel.x);
  const tools = { x: language.x, y: language.y, width: theme.x + theme.width - language.x, height: language.height };
  const margin = { x: panel.x, y: link.y + link.height, width: link.x - panel.x, height: link.height };
  const end = Math.min(panel.y + panel.height, top + 844 - 24);
  const behind = { x: right, y: end, width: 390, height: top + 844 - end };
  // each note: the parts outlined, where its number sits, and what it says
  const notes = [
    [[link], [link.x + link.width - 14, link.y + link.height / 2], compared('baris tautan', [
      ['bobot', was.link.weight, is.link.weight], ['huruf', was.link.font, is.link.font],
      ['ukuran', ...both('link', 'size'), ' px'], ['tinggi', ...both('link', 'height'), ' px']])],
    [[margin], [margin.x + margin.width / 2, margin.y + margin.height / 2], compared('jarak tepi panel', [
      ['baris', inset(was, 'link'), inset(is, 'link'), ' px'], ['tombol', inset(was, 'primary'), inset(is, 'primary'), ' px']])],
    [[primary, account], [primary.x + 14, primary.y + primary.height / 2], compared('tombol lebar', [
      ['tinggi Hubungi kami', ...both('primary', 'height'), ' px'], ['tinggi Masuk', ...both('account', 'height'), ' px']])],
    [[tools], [tools.x, tools.y], `${was.language ? 'tetap' : 'dipindah'}: bahasa dan tema ke satu baris alat berkotak (standar header baris 45)`],
    [[github], [github.x + github.width, github.y], `${was.github ? 'tetap' : 'baru'}: GitHub (standar baris 23)`],
    [[close], [close.x - 14, close.y + close.height / 2], compared('tombol tutup', [
      ['warna tepi', was.close.edge, is.close.edge], ['sudut', ...both('close', 'corner'), ' px']])],
    [[behind], [behind.x + behind.width / 2, behind.y + behind.height / 2], compared('halaman di belakang menu', [
      ['diredupkan', ...[before, after].map((side) => (side.behind.dim ? 'ya' : 'tidak'))],
      ['gulir', ...[before, after].map((side) => (side.behind.lock ? 'terkunci' : 'bebas'))]])]
  ];
  let free = top + 12;
  let marks = '';
  let list = '';
  notes.forEach(([parts, [x, y], text], i) => {
    const rows = lines(text);
    marks += parts.map(outline).join('') + badge(i + 1, x, y);
    list += badge(i + 1, column + 11, free)
      + `<text x="${column + 30}" y="${free + 5}">${rows.map((row, n) => `<tspan x="${column + 30}" dy="${n ? 20 : 0}">${xml(row)}</tspan>`).join('')}</text>`;
    free += rows.length * 20 + 20;
  });
  list += `<text x="${column}" y="${free + 5}">Header bersama, sama di semua situs.</text>`;
  await draw('changes-id-390-light', width, height, `${title('Sebelum (live)', left, 36)}${title('Sesudah (perubahan ini)', right, 36)}
${picture(before.data, left, top, 390, 844)}${picture(after.data, right, top, 390, 844)}
<g stroke="${MARK}" stroke-width="2">${marks}</g>
${list}`);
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
  const measured = compared('', [['tinggi bar', 'bar'], ['tombol', 'button']].map(([word, part]) => [word, round(before.boxes[part].height), round(after.boxes[part].height), ' px']));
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
        if (lang === 'id' && theme === 'light') phone[name] = { data, boxes: await tab.ev(PHONE), behind: await tab.ev(BEHIND) };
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
