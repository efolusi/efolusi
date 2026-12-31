import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Chrome } from './chrome.js';

// The privacy link beside the send button of the contact form, as the browser lays it out (SITE_URL: the OpenNext
// Worker preview, `pnpm preview`): on a phone it is a target of at least 44 px, clear of the button; on a desktop it
// stands on the button's row.

const SITE = process.env.SITE_URL;
if (!SITE) throw new Error('SITE_URL is not set: run the OpenNext Worker preview (pnpm preview) and point SITE_URL at the address it prints');

let chrome;
beforeAll(async () => {
  chrome = await Chrome.start();
});
afterAll(async () => {
  await chrome?.stop();
});

describe.each(['en', 'id'])('the privacy link of the contact form (%s)', (lang) => {
  const boxes = async (width) => {
    const tab = await chrome.open(`${SITE}/${lang}/contact`, { width });
    const read = await tab.ev(`(() => { const box = (el) => { const { top, bottom, height } = el.getBoundingClientRect(); return { top, bottom, height }; };
      const row = document.querySelector('.form .actions'); return { link: box(row.querySelector('a')), button: box(row.querySelector('button')) }; })()`);
    await tab.close();
    return read;
  };

  it.each([320, 390])('is at least 44 px tall at %i px and does not touch the button', async (width) => {
    const { link, button } = await boxes(width);
    expect(link.height).toBeGreaterThanOrEqual(44);
    expect(link.top).toBeGreaterThanOrEqual(button.bottom + 8);
  });

  it('stands on the row of the button at 1280 px', async () => {
    const { link, button } = await boxes(1280);
    expect(Math.abs((link.top + link.bottom) / 2 - (button.top + button.bottom) / 2)).toBeLessThanOrEqual(2);
  });
});
