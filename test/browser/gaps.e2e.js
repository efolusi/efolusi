import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// The spacing rule of the design system, as the browser lays each page out (SITE_URL: the OpenNext Worker preview,
// `pnpm preview`), at 1440 and 390 px, light and dark:
//   - a badge or button that follows running text stands at least --space-4 (16 px) below the text's last line;
//   - a badge above a heading stands at least --space-3 (12 px) above its first line.
// A line is its line box: a Range over each text node gives the drawn rect, and the line box is that rect's middle
// plus and minus half the line height. Both numbers are minimums: a wider gap passes. A failure lists each fault as "<width> <theme> <path> <pair>: <gap> px".

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const BELOW = 16;
const ABOVE = 12;
const SLACK = 1;
const below = (name, box, text, control, more = {}) => ({ name, box, text, control, rule: BELOW, ...more });
const above = (name, box, control, text) => ({ name, box, text, control, rule: ABOVE, above: true });
const hero = below('hero actions', '.hero-copy', '.t-lead', '.actions .btn');
const pageHero = below('hero actions', '.page-hero .ph-copy', '.t-lead', '.actions .btn');
const productBadge = above('product card badge', '.pcard', '.top .badge', 'h3');

const PAGES = {
  '/en': [hero, productBadge, below('consent bar buttons', '.consent', '.consent-body', '.consent-btn', { widths: [390] })],
  '/en/products': [
    productBadge,
    above('price step badge', '.step3', '.top .badge', 'h3'),
    below('platform card button', '.plat-card', 'p', '.btn')
  ],
  '/en/about': [
    above('lane badge', '.lane', '.row .badge', 'h3'),
    below('profile links', '.person', 'p', '.socials .icon-btn'),
    below('footer social links', '.foot-brand', '.backed', '.socials .icon-btn'),
    below('cookie settings', '.foot-bottom', 'p', '.consent-open', { widths: [390] })
  ],
  '/en/security': [pageHero],
  '/en/careers': [pageHero, below('open roles button', '#roles .s-copy', '.t-lead', '.actions .btn')],
  '/en/token': [below('hero badges', '.page-hero .ph-copy', '.t-lead', '.badge')],
  '/en/brand': [below('asset download', '.asset', '.asset-meta p', '.btn')],
  '/en/contact': [below('newsletter button', '.news-card', 'p.t-small', '.news .btn')],
  '/en/newsletter/confirmed': [hero],
  '/en/no-such-page': [hero]
};

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

/* Every instance of one pair on the page: the gap of each box that holds the control. The consent bar appears after
   hydration, so the control is waited for. */
const MEASURE = `(async (pair) => {
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const find = () => [...document.querySelectorAll(pair.box)].map((box) => [box, [...box.querySelectorAll(pair.control)].filter(shown)]).filter(([, c]) => c.length);
  for (let i = 0; i < 100 && !find().length; i++) await new Promise((r) => setTimeout(r, 100));
  const lineBoxes = (el) => {
    const out = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.textContent.trim()) continue;
      const half = parseFloat(getComputedStyle(node.parentElement).lineHeight) / 2;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 1) out.push({ top: (r.top + r.bottom) / 2 - half, bottom: (r.top + r.bottom) / 2 + half });
    }
    return out;
  };
  return find().map(([box, controls]) => {
    const text = box.querySelector(pair.text);
    const lines = text ? lineBoxes(text) : [];
    if (!lines.length) return null;
    const rects = controls.map((c) => c.getBoundingClientRect());
    return pair.above
      ? Math.min(...lines.map((l) => l.top)) - Math.max(...rects.map((r) => r.bottom))
      : Math.min(...rects.map((r) => r.top)) - Math.max(...lines.map((l) => l.bottom));
  });
})`;

async function faultsOf(tab, pair) {
  const gaps = await tab.ev(`${MEASURE}(${JSON.stringify(pair)})`);
  if (!gaps.length) return ['not found'];
  // NaN ("normal" line height) arrives as null, as a box without its text does.
  if (gaps.some((g) => typeof g !== 'number')) return ['no text line to measure'];
  const near = Math.min(...gaps);
  return near < pair.rule - SLACK ? [`${near.toFixed(1)} px, the rule is at least ${pair.rule}`] : [];
}

describe('the gap between text and the badge or button beside it', () => {
  it('self-check: a button moved to 12 px under its text is a fault', async () => {
    const tab = await chrome.open(`${SITE}/en/about`, { width: 1440, theme: 'light' });
    try {
      await tab.ev(`(() => { const s = document.createElement('style'); s.textContent = '.person .socials{margin-top:12px}'; document.head.append(s); return 1; })()`);
      const pair = PAGES['/en/about'].find((p) => p.name === 'profile links');
      expect(await faultsOf(tab, pair)).toEqual(['12.0 px, the rule is at least 16']);
    } finally {
      await tab.close();
    }
  });

  it.each([[1440, 'light'], [1440, 'dark'], [390, 'light'], [390, 'dark']])('keeps every pair by the rule at %i px, %s', async (width, theme) => {
    const faults = [];
    for (const [path, pairs] of Object.entries(PAGES)) {
      const tab = await chrome.open(`${SITE}${path}`, { width, theme });
      try {
        for (const pair of pairs.filter((p) => !p.widths || p.widths.includes(width))) {
          for (const f of await faultsOf(tab, pair)) faults.push(`${width} ${theme} ${path} ${pair.name}: ${f}`);
        }
      } finally {
        await tab.close();
      }
    }
    expect(faults, `${faults.length} gap faults:\n${faults.join('\n')}`).toEqual([]);
  });
});
