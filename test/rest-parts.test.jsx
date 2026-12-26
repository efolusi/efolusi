// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Roving, { nextIndex } from '../app/components/Roving.jsx';
import { TocPhone, TocSide } from '../app/components/LegalToc.jsx';
import BuybackBurn from '../app/components/BuybackBurn.jsx';
import { getDictionary } from '../app/dictionaries/config.js';

/* The client parts the token, careers and legal pages added on 2026-12-23: the arrow keys in link lists, the two
   "On this page" lists, and the live buyback card in its three states. */
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Under jsdom import.meta.url is not a file address; the tests run from the repository root.
const read = (path) => readFileSync(join(process.cwd(), path), 'utf8');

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
  vi.unstubAllGlobals();
});
const render = async (element) => act(async () => root.render(element));
const key = (target, k) => act(() => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })));
// jsdom lays nothing out; a link counts as shown when it has a box, as in a browser.
const shown = (links) => links.forEach((a) => { a.getClientRects = () => [{}]; });

describe('arrow keys in a list of links', () => {
  it('step one link at a time, stop at both ends, and jump with Home and End', () => {
    expect(nextIndex('ArrowDown', 0, 3)).toBe(1);
    expect(nextIndex('ArrowDown', 2, 3)).toBe(2);
    expect(nextIndex('ArrowUp', 0, 3)).toBe(0);
    expect(nextIndex('ArrowUp', 2, 3)).toBe(1);
    expect(nextIndex('Home', 2, 3)).toBe(0);
    expect(nextIndex('End', 0, 3)).toBe(2);
  });

  it('move the focus inside the list, skip hidden links and leave other keys alone', async () => {
    await render(createElement(Roving, { className: 'legal-list' }, ['a', 'b', 'c'].map((x) => createElement('a', { key: x, href: `#${x}` }, x))));
    const links = [...host.querySelectorAll('a')];
    shown([links[0], links[2]]);
    links[1].getClientRects = () => [];
    links[0].focus();
    key(links[0], 'ArrowDown');
    expect(document.activeElement).toBe(links[2]);
    key(links[2], 'Home');
    expect(document.activeElement).toBe(links[0]);
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    links[0].dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);
  });
});

describe('"On this page"', () => {
  const sections = [
    { id: 'scope', head: 'What these terms cover', subs: [] },
    { id: 'pay', head: 'Efolusi Pay', subs: [{ id: 'pay-refunds', text: 'Refunds' }] }
  ];

  // jsdom lays nothing out: each section gets the top it would have, and the next frame is the next microtask.
  const place = (tops) => Object.entries(tops).map(([id, top]) => {
    const el = document.createElement('section');
    el.id = id;
    el.getBoundingClientRect = () => ({ top: top() });
    document.body.appendChild(el);
    return el;
  });

  it('the side list marks the first section before any scroll, with aria-current', async () => {
    vi.stubGlobal('requestAnimationFrame', (fn) => { queueMicrotask(fn); return 1; });
    const els = place({ scope: () => 400, pay: () => 2000 });
    await render(createElement(TocSide, { sections, label: 'Contents', icon: null }));
    const current = host.querySelector('li.is-current > a');
    expect(current.getAttribute('href')).toBe('#scope');
    expect(current.getAttribute('aria-current')).toBe('location');
    expect(host.querySelectorAll('[aria-current]')).toHaveLength(1);
    expect(host.querySelector('nav').getAttribute('aria-label')).toBe('Contents');
    els.forEach((e) => e.remove());
  });

  it('the side list marks the section whose top has passed a third of the screen, not a short one above it', async () => {
    vi.stubGlobal('requestAnimationFrame', (fn) => { queueMicrotask(fn); return 1; });
    let y = 0;
    // A short section above, its end still on screen, and the long one under it starting at 185 px (a cold jump to #pay).
    const els = place({ scope: () => -256 - y, pay: () => 185 - y });
    await render(createElement(TocSide, { sections, label: 'Contents', icon: null }));
    await act(async () => window.dispatchEvent(new Event('scroll')));
    expect(host.querySelector('li.is-current > a').getAttribute('href')).toBe('#pay');
    y = -1000;
    await act(async () => window.dispatchEvent(new Event('scroll')));
    expect(host.querySelector('li.is-current > a').getAttribute('href')).toBe('#scope');
    els.forEach((e) => e.remove());
  });

  it('the phone panel opens closed, lists subsections, and closes once a link is chosen', async () => {
    await render(createElement(TocPhone, { sections, label: 'Daftar isi', icon: null, chevron: null }));
    const box = host.querySelector('details.toc-m');
    expect(box.open).toBe(false);
    box.open = true;
    expect(host.querySelector('a[href="#pay-refunds"]')).not.toBeNull();
    act(() => host.querySelector('a[href="#pay"]').click());
    expect(box.open).toBe(false);
  });
});

describe('the live buyback card', () => {
  const t = getDictionary('en').token;
  const icons = {};

  it('stands with its three rows while loading, so the page does not move when the numbers come', async () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    await render(createElement(BuybackBurn, { t, lang: 'en', icons }));
    expect(host.querySelectorAll('.meter')).toHaveLength(3);
    expect([...host.querySelectorAll('.meter-val')].map((v) => v.textContent)).toEqual(['\u2026', '\u2026', '\u2026']);
    expect(host.querySelector('.bb-note').textContent).toBe(t.bbLoading);
    expect(host.querySelectorAll('.wallets a')).toHaveLength(3);
  });

  it('shows the balances read from /api/buyback, in the page language', async () => {
    vi.stubGlobal('fetch', async (url) => {
      expect(url).toBe('/api/buyback');
      return { ok: true, json: async () => ({ burned: 5000000000, buyback: 263217547, revenue: 52.28 }) };
    });
    await render(createElement(BuybackBurn, { t: getDictionary('id').token, lang: 'id', icons }));
    const values = [...host.querySelectorAll('.meter-val')].map((v) => v.textContent);
    expect(values[0]).toBe(`5.000.000.000 EFO \u00b7 5% ${getDictionary('id').token.bbOfSupply}`);
    expect(values[2]).toBe('52,28 USDT');
    expect(host.querySelector('.bb-note.ok').textContent).toBe(getDictionary('id').token.bbUpdated);
  });

  it('announces only what changes: the numbers and the status line, not the wallet addresses', async () => {
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    await render(createElement(BuybackBurn, { t, lang: 'en', icons }));
    const live = host.querySelectorAll('[aria-live]');
    expect(live).toHaveLength(1);
    expect(live[0].getAttribute('aria-live')).toBe('polite');
    expect(live[0].querySelectorAll('.meter-val')).toHaveLength(3);
    expect(live[0].querySelector('.bb-note')).not.toBeNull();
    expect(live[0].querySelector('.wallets')).toBeNull();
  });

  it('says so when the balances cannot be read', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 502 }));
    await render(createElement(BuybackBurn, { t, lang: 'en', icons }));
    expect(host.querySelector('.bb-note.err').textContent).toBe(t.bbError);
    expect(host.querySelectorAll('.meter')).toHaveLength(3);
  });
});

describe('stylesheet order', () => {
  /* rest.css sets values site.css also sets (the legal hero's column). It must come after site.css,
     which SitePage brings; imported before it, the legal title wrapped into two lines (seen in the first build). */
  it.each([
    'app/components/LegalDocument.jsx',
    'app/components/NotFoundView.jsx',
    'app/[lang]/token/page.js',
    'app/[lang]/brand/page.js',
    'app/[lang]/careers/page.js',
    'app/[lang]/newsletter/confirmed/page.js'
  ])('%s imports rest.css after SitePage', (file) => {
    const source = read(file);
    const sitePage = source.indexOf("import SitePage from");
    const rest = source.search(/import '(\.\.\/)+rest\.css';/);
    expect(sitePage).toBeGreaterThan(-1);
    expect(rest).toBeGreaterThan(sitePage);
  });

  /* A reset outside every layer beats each rule in Meridian's `@layer meridian`, whatever its specificity: the CV
     drop zone lost its padding (seen 2026-12-26). site.css keeps the reset in `base`, ordered before `meridian`. */
  it('keeps the site reset in a layer ordered before meridian, so a Meridian part keeps its padding', () => {
    expect(read('app/site.css')).toContain('@layer base{*{box-sizing:border-box;margin:0;padding:0}}');
    const order = read('node_modules/@efolusi/meridian/tokens/layers.css').match(/^@layer ([\w,-]+);/m)[1].split(',');
    expect(order.indexOf('base')).toBeGreaterThan(-1);
    expect(order.indexOf('base')).toBeLessThan(order.indexOf('meridian'));
  });

  // Stacked splits run a card across the page: the apply and contact forms were 1048 px wide at 1080 (2026-12-26).
  it('caps a form card at Meridian\'s text width', () => {
    expect(read('app/site.css')).toContain('.read-col{max-width:var(--container-text)}');
    expect(read('node_modules/@efolusi/meridian/tokens/spacing.css')).toMatch(/--container-text:\s*720px/);
  });

  const UNLAYERED_RESET = /^\s*(html\s+)?\*(::?[\w-]+)?\s*(,[^{]*)?\{[^}]*(margin|padding)/m;

  it.each(['*{margin:0}', '*,*::after{padding:0}', '*::before{margin:0}', '*:after {padding:0}', 'html *{box-sizing:border-box;margin:0}'])(
    'counts %s as a reset on every element', (rule) => {
      expect(rule).toMatch(UNLAYERED_RESET);
    });

  it.each(['app/site.css', 'app/rest.css', 'app/chrome.css'])('%s has no unlayered margin or padding reset on every element', (file) => {
    expect(read(file)).not.toMatch(UNLAYERED_RESET);
  });
});
