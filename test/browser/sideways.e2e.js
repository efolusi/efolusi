import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pagePaths } from '../../app/lib/page-paths.mjs';
import { Chrome } from './chrome.js';

// No page scrolls sideways on a phone (SITE_URL: the OpenNext Worker preview, `pnpm preview`): every page under
// app/[lang], in English and Indonesian, at 320, 390 and 430 px, with the menu shut and open. The page is as wide as
// the screen: scrollWidth and clientWidth of the document are both the screen's width. app/site.css clips html and
// body sideways, which would hide a part that is too wide from that reading, so it is taken a second time with the
// clip lifted for the moment of the reading.
// At 320 and 340 px no word of a display heading is broken over two lines: a word wider than its column would break
// (overflow-wrap in app/site.css) instead of scrolling the page, so the readings above cannot see it.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const PAGES = pagePaths(fileURLToPath(new URL('../../app', import.meta.url)));
const WIDTHS = [320, 390, 430];
const HEADING_WIDTHS = [320, 340];

const MEASURE = `(() => {
  const root = document.documentElement;
  const read = () => ({ scroll: root.scrollWidth, client: root.clientWidth });
  const drawn = read();
  for (const el of [root, document.body]) el.style.setProperty('overflow-x', 'visible', 'important');
  const unclipped = read();
  for (const el of [root, document.body]) el.style.removeProperty('overflow-x');
  return { drawn, unclipped };
})()`;

// The words of every display heading that sit on more than one line. A word may end at a space or after a hyphen; its
// Range is read across the heading's text nodes, and more than one line top in it is a broken word.
const BROKEN = `(() => {
  const headings = [...document.querySelectorAll('.t-display')];
  const broken = headings.flatMap((heading) => {
    const nodes = [], walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    let text = '';
    while (walker.nextNode()) {
      nodes.push({ node: walker.currentNode, start: text.length });
      text += walker.currentNode.data;
    }
    const at = (offset) => {
      const { node, start } = nodes.findLast((n) => n.start <= offset);
      return [node, offset - start];
    };
    return [...text.matchAll(/[^\\s-]+-?|-/g)].filter((word) => {
      const range = document.createRange();
      range.setStart(...at(word.index));
      const [node, last] = at(word.index + word[0].length - 1);
      range.setEnd(node, last + 1);
      return new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size > 1;
    }).map((word) => word[0]);
  });
  return { headings: headings.length, broken };
})()`;

const brokenAt = async (tab, width, where) => {
  const { headings, broken } = await tab.ev(BROKEN);
  if (!headings) return [`${where} ${width}: no display heading`];
  return broken.map((word) => `${where} ${width}: "${word}" is broken over two lines`);
};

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
    const button = document.querySelector('.ef-site-header__menu'), panel = document.querySelector('.ef-site-header__panel');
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

  it('self-check: a heading word wider than its column is a fault', async () => {
    const tab = await chrome.open(`${SITE}/en`, { width: 320, theme: 'light' });
    try {
      await tab.ev(`(() => { document.querySelector('.t-display').textContent = 'W'.repeat(30); return 1; })()`);
      expect(await brokenAt(tab, 320, '/en')).toEqual([`/en 320: "${'W'.repeat(30)}" is broken over two lines`]);
    } finally {
      await tab.close();
    }
  });

  it.each(['en', 'id'].flatMap((lang) => PAGES.map((page) => `/${lang}${page}`)))('%s at 320, 390 and 430 px, menu shut and open; heading words whole at 320 and 340 px', async (path) => {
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
      for (const width of HEADING_WIDTHS) {
        await resize(tab, width);
        faults.push(...await brokenAt(tab, width, path));
      }
    } finally {
      await tab.close();
    }
    expect(faults, faults.join('\n')).toEqual([]);
  });
});
