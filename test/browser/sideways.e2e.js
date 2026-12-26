import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pagePaths } from '../../app/lib/page-paths.mjs';
import { Chrome } from './chrome.js';

// No page scrolls sideways on a phone (SITE_URL: the OpenNext Worker preview, `pnpm preview`): every page under
// app/[lang], in English and Indonesian, at 320, 390 and 430 px, with the menu shut and open. The page is as wide as
// the screen: scrollWidth and clientWidth of the document are both the screen's width. app/site.css clips html and
// body sideways, which would hide a part that is too wide from that reading, so it is taken a second time with the
// clip lifted for the moment of the reading.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const PAGES = pagePaths(fileURLToPath(new URL('../../app', import.meta.url)));
const WIDTHS = [320, 390, 430];

const MEASURE = `(() => {
  const root = document.documentElement;
  const read = () => ({ scroll: root.scrollWidth, client: root.clientWidth });
  const drawn = read();
  for (const el of [root, document.body]) el.style.setProperty('overflow-x', 'visible', 'important');
  const unclipped = read();
  for (const el of [root, document.body]) el.style.removeProperty('overflow-x');
  return { drawn, unclipped };
})()`;

const faultsAt = async (tab, width, where) =>
  Object.entries(await tab.ev(MEASURE))
    .filter(([, { scroll, client }]) => scroll !== width || client !== width)
    .map(([reading, { scroll, client }]) => `${where} ${reading}: scrollWidth ${scroll}, clientWidth ${client}`);

const frame = (tab) => tab.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))');
const resize = async (tab, width) => {
  await tab.send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true });
  await frame(tab);
};
// The button answers only after React has taken over the page, so the click is repeated until the menu says `open`.
const menu = async (tab, open) => {
  const done = await tab.ev(`(async () => {
    const button = document.querySelector('.menu-btn'), panel = document.querySelector('.mnav');
    for (let i = 0; i < 50 && button.getAttribute('aria-expanded') !== '${open}'; i++) {
      button.click();
      await new Promise((r) => setTimeout(r, 100));
    }
    return (panel.getBoundingClientRect().height > 0) === ${open};
  })()`);
  expect(done, `the menu is ${open ? 'open' : 'shut'}`).toBe(true);
  await frame(tab);
};

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

describe('no page scrolls sideways on a phone', () => {
  it('self-check: a part wider than the screen is a fault', async () => {
    const tab = await chrome.open(`${SITE}/en`, { width: 320, theme: 'light' });
    try {
      await tab.ev(`(() => { const wide = document.createElement('div'); wide.style.width = '600px'; wide.style.height = '1px'; document.querySelector('main').append(wide); return 1; })()`);
      // The clip hides the part from the drawn reading, so the fault has to come from the reading with the clip lifted.
      expect(await faultsAt(tab, 320, '/en')).toEqual(expect.arrayContaining([expect.stringContaining('/en unclipped:')]));
    } finally {
      await tab.close();
    }
  });

  it.each(['en', 'id'].flatMap((lang) => PAGES.map((page) => `/${lang}${page}`)))('%s at 320, 390 and 430 px, menu shut and open', async (path) => {
    const tab = await chrome.open(`${SITE}${path}`, { width: WIDTHS[0], theme: 'light' });
    const faults = [];
    try {
      for (const width of WIDTHS) {
        await resize(tab, width);
        faults.push(...await faultsAt(tab, width, `${width} menu shut`));
        await menu(tab, true);
        faults.push(...await faultsAt(tab, width, `${width} menu open`));
        await menu(tab, false);
      }
    } finally {
      await tab.close();
    }
    expect(faults, faults.join('\n')).toEqual([]);
  });
});
