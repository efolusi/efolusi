import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// The group headings of the products page as the browser lays them out (SITE_URL: the OpenNext Worker preview,
// `pnpm preview`; `next start` blocks the inline scripts under the page CSP, so it is not a valid target). In English
// and Indonesian, at three widths, light and dark: the icon tile is 40 px and its centre is within 1 px of the centre
// of the title's first line box, also when the title wraps.
// A failure lists each fault as "<lang> <width> <theme> <heading>: <what>".

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

const TILE = 40;
const HEADINGS = 7; // five product groups, the price model and the shared platform

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

// `wrap` lengthens every title first, so that each one takes two lines or more.
const measure = (wrap) => `((wrap) => [...document.querySelectorAll('.group-title')].map((head) => {
  const h2 = head.querySelector('h2');
  const tile = head.querySelector('.disc');
  const line = parseFloat(getComputedStyle(h2).lineHeight);
  if (wrap) {
    const word = h2.textContent;
    for (let n = 0; n < 200 && h2.getBoundingClientRect().height <= line * 1.5; n++) h2.textContent += ' ' + word;
  }
  const title = h2.getBoundingClientRect(), box = tile.getBoundingClientRect();
  return { id: h2.id, width: box.width, height: box.height, off: box.top + box.height / 2 - (title.top + line / 2), lines: Math.round(title.height / line) };
}))(${wrap})`;

const faultsOf = (where, heads, wrapped) => heads.flatMap((head) => [
  ...(Math.abs(head.width - TILE) > 0.5 || Math.abs(head.height - TILE) > 0.5 ? [`tile ${head.width} x ${head.height}, not ${TILE}`] : []),
  ...(!(Math.abs(head.off) <= 1) ? [`tile centre ${head.off.toFixed(2)} px off the first line`] : []),
  ...(wrapped && head.lines < 2 ? ['the long title did not wrap'] : [])
].map((what) => `${where} ${head.id}: ${what}`));

describe('the icon tile of a group heading', () => {
  it('is 40 px and centred on the first line of its title, at 1440, 900 and 390, light and dark', async () => {
    const faults = [];
    for (const lang of ['en', 'id']) {
      for (const width of [1440, 900, 390]) {
        for (const theme of ['light', 'dark']) {
          const tab = await chrome.open(`${SITE}/${lang}/products`, { width, theme });
          try {
            for (const wrapped of [false, true]) {
              const heads = await tab.ev(measure(wrapped));
              const where = `${lang} ${width} ${theme}${wrapped ? ' wrapped' : ''}`;
              if (heads.length !== HEADINGS) faults.push(`${where}: ${heads.length} group headings, not ${HEADINGS}`);
              faults.push(...faultsOf(where, heads, wrapped));
            }
          } finally {
            await tab.close();
          }
        }
      }
    }
    expect(faults, `${faults.length} heading faults:\n${faults.join('\n')}`).toEqual([]);
  });
});
