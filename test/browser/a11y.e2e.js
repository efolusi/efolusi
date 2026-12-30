import { fileURLToPath } from 'node:url';
import axe from 'axe-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pagePaths } from '../../app/lib/page-paths.mjs';
import { Chrome } from './chrome.js';

// An automated accessibility check of the built site (SITE_URL: the OpenNext Worker preview, `pnpm preview`): axe-core,
// with its WCAG 2.0, 2.1 and 2.2 A and AA rules, on every page under app/[lang], in English and Indonesian, light and
// dark, at 390 and 1280 px. A violation with impact serious or critical fails. The consent bar is read as a first visitor
// gets it; the pages are read after the bar is declined, so it covers no part of them. A rule axe cannot decide
// ("incomplete") does not fail, and no automated check replaces a walk by keyboard and screen reader.
// Content that is closed when a page opens is not scanned: the phone menu, a closed details element, and the consent bar
// opened again from the footer.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const PAGES = pagePaths(fileURLToPath(new URL('../../app', import.meta.url)));
const PATHS = ['en', 'id'].flatMap((lang) => PAGES.map((page) => `/${lang}${page}`));
const VIEWS = ['light', 'dark'].flatMap((theme) => [390, 1280].map((width) => ({ width, theme })));
const RUN = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] };

// Only the rule, its impact, the element's selector and the help address leave the page.
const READ = `axe.run(document, ${JSON.stringify(RUN)}).then(({ violations }) => violations
  .filter((v) => v.impact === 'serious' || v.impact === 'critical')
  .flatMap((v) => v.nodes.map((node) => v.id + ' (' + v.impact + ') ' + node.target.flat().join(' ') + ' ' + v.helpUrl)))`;

const faultsOf = async (tab) => {
  // Runtime.evaluate is not held by the page's CSP, so the check runs under the policy that ships.
  await tab.ev(`${axe.source}\n;1`);
  return tab.ev(READ);
};

const waitFor = async (tab, expression) => {
  for (let i = 0; i < 150; i++) {
    if (await tab.ev(expression)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`timed out waiting for ${expression}`);
};
const BAR = `document.querySelector('section.consent')`;
const PAGE = `({ theme: document.documentElement.getAttribute('data-theme'), lang: document.documentElement.lang, main: Boolean(document.querySelector('main')?.getClientRects().length) })`;

/** Every fault of `path` in every view, each as "<width> <theme> <fault>"; `ready` waits for what the view must show. */
const faultsIn = async (chrome, path, ready) => {
  const faults = [];
  for (const view of VIEWS) {
    const tab = await chrome.open(`${SITE}${path}`, view);
    try {
      if (ready) await waitFor(tab, ready);
      // The view is the one asked for, and the page is there: a scan of anything else would pass for nothing.
      expect(await tab.ev(PAGE), `${view.width} ${view.theme} ${path}`).toEqual({ theme: view.theme, lang: path.split('/')[1], main: true });
      faults.push(...(await faultsOf(tab)).map((fault) => `${view.width} ${view.theme} ${fault}`));
    } finally {
      await tab.close();
    }
  }
  return faults;
};

describe('the consent bar, as a first visitor gets it', () => {
  // Its own Chrome: a fresh profile holds no stored choice.
  let chrome;
  beforeAll(async () => {
    chrome = await Chrome.start();
  });
  afterAll(async () => {
    await chrome?.stop();
  });

  it.each(['/en', '/id'])('%s has no serious or critical violation', async (path) => {
    const faults = await faultsIn(chrome, path, `!!${BAR}`);
    expect(faults, faults.join('\n')).toEqual([]);
  });
});

describe('every page', () => {
  let chrome;
  beforeAll(async () => {
    chrome = await Chrome.start();
    const tab = await chrome.open(`${SITE}/en`, { width: 1280 });
    await waitFor(tab, `!!${BAR}`);
    await tab.ev(`[...document.querySelectorAll('.consent-btn')].find((b) => b.textContent === 'Decline').click() ?? 1`);
    await waitFor(tab, `!${BAR}`);
    await tab.close();
  });
  afterAll(async () => {
    await chrome?.stop();
  });

  it('self-check: a picture without a text alternative is a fault', async () => {
    const tab = await chrome.open(`${SITE}/en`, { width: 1280 });
    try {
      // Planted only once React has taken the page over (the footer comes after <main>), so hydration cannot drop it.
      await waitFor(tab, `Object.keys(document.querySelector('footer') ?? {}).some((key) => key.startsWith('__reactFiber'))`);
      await tab.ev(`(async () => { const img = document.createElement('img'); img.id = 'no-alt'; img.src = '/efolusi/logo-owl-240.png'; document.querySelector('main').append(img); await img.decode(); return 1; })()`);
      expect(await tab.ev(`document.querySelector('main #no-alt')?.getBoundingClientRect().width > 0`)).toBe(true);
      // Only the planted fault is read here; the page's own faults are for the tests below.
      const planted = (await faultsOf(tab)).filter((fault) => fault.includes(' #no-alt '));
      expect(planted).toEqual([expect.stringMatching(/^image-alt \(critical\) #no-alt https:/)]);
    } finally {
      await tab.close();
    }
  });

  it.each(PATHS)('%s has no serious or critical violation', async (path) => {
    const faults = await faultsIn(chrome, path);
    expect(faults, faults.join('\n')).toEqual([]);
  });
});
