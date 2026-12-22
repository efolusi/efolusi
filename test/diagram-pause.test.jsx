// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/* Every loop can be stopped (WCAG 2.2.2): the product-line diagrams of home and the lanes of about have the pause
   button of the pictures, in the same corner, in room kept under the diagram; under reduced motion the loops rest. */

vi.mock('next/navigation', () => ({ usePathname: () => '/en' }));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => children }));

const { LOCALES } = await import('../app/dictionaries/site.mjs');
const { Chain } = await import('../app/components/SiteParts.jsx');
const { default: AboutPage } = await import('../app/[lang]/about/page.js');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// jsdom replaces the global URL, so the file is found from the project folder the tests run in
const css = readFileSync(join(process.cwd(), 'app/site.css'), 'utf8');

let host;
let root;
beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const pauseAndCheck = async (frame, label) => {
  const button = frame.querySelector(':scope > button.art-pause');
  expect(button.getAttribute('aria-label')).toBe(label);
  expect(button.getAttribute('aria-pressed')).toBe('false');
  expect(button.querySelector('svg.i-pause')).not.toBeNull();
  expect(button.querySelector('svg.i-play')).not.toBeNull();
  await act(async () => button.click());
  expect(frame.hasAttribute('data-paused')).toBe(true);
  expect(button.getAttribute('aria-pressed')).toBe('true');
  await act(async () => button.click());
  expect(frame.hasAttribute('data-paused')).toBe(false);
};

describe.each(['en', 'id'])('the pause buttons added to the diagrams (%s)', (lang) => {
  const t = LOCALES[lang];

  it('each product-line diagram of home has the pause button, and it stops and restarts its pulses', async () => {
    for (const g of ['security', 'content']) {
      await act(async () => root.render(createElement(Chain, { list: t.home.chains[g], t })));
      await pauseAndCheck(host.querySelector('.chain[data-anim]'), t.pause);
    }
  });

  it('the lanes of about have the pause button, and it stops and restarts their pulses', async () => {
    const page = await AboutPage({ params: Promise.resolve({ lang }) });
    await act(async () => root.render(page));
    await pauseAndCheck(host.querySelector('.lanes[data-anim]'), t.pause);
  });
});

describe('their place and their still frame', () => {
  it('sit in room kept under the diagram; on a phone the chain keeps its button at the bottom', () => {
    expect(css).toContain('.chain,.lanes{padding-bottom:72px}');
    expect(css).toContain('.lanes{position:relative}');
    expect(css).toContain('@media (max-width:760px){.chain .art-pause{top:auto;bottom:12px}');
  });

  it('on a phone the lanes, whose connectors rest there, have no pause button and no room for one', () => {
    // At 760 px and down the lane connectors are still (animation:none), so a button there would control nothing.
    const phone = css.slice(css.lastIndexOf('@media (max-width:760px){.chain .art-pause'));
    expect(phone).toMatch(/^@media \(max-width:760px\)\{[^@]*\.lanes\{padding-bottom:16px\}\.lanes \.art-pause\{display:none\}\}/);
    expect(css).toMatch(/\.lane \+ \.lane::before\{left:50%;top:-24px;width:3px;height:24px;[^}]*animation:none\}/);
  });

  it('the paused frame stops the pulses of both, and reduced motion keeps them still', () => {
    expect(css).toContain('[data-paused] .wire{animation-play-state:paused}');
    expect(css).toContain('[data-paused] .lane + .lane::before{animation-play-state:paused}');
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce){\n'));
    expect(reduced.slice(0, reduced.indexOf('\n}'))).toMatch(/\.wire,[^{]*\.lane \+ \.lane::before\{animation:none\}/);
  });
});
