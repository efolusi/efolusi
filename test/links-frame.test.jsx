// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import AnimFrame from '../app/components/AnimFrame.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* A diagram frame draws its links as SVG paths under its boxes, from what the browser laid out, and draws them again
   when a box changes size. jsdom lays nothing out, so each box carries its rectangle in `data-box`. */
let host;
let root;
let resize;
const rect = (el) => {
  const [left, top, width, height] = (el.dataset?.box ?? '0,0,0,0').split(',').map(Number);
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top };
};
const original = Element.prototype.getBoundingClientRect;
beforeEach(() => {
  Element.prototype.getBoundingClientRect = function () {
    return rect(this);
  };
  globalThis.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  };
  globalThis.ResizeObserver = class {
    constructor(callback) {
      this.watched = [];
      resize = () => callback([]);
    }
    observe(el) {
      this.watched.push(el);
    }
    disconnect() {}
  };
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  Element.prototype.getBoundingClientRect = original;
  delete globalThis.IntersectionObserver;
  delete globalThis.ResizeObserver;
});

const mount = async (links, children) => {
  await act(async () => root.render(h(AnimFrame, { className: 'tree', links }, ...children)));
  return host.firstElementChild;
};
const ds = (frame) => [...frame.querySelectorAll('svg.links path')].map((p) => p.getAttribute('d'));

describe('the links of a diagram frame', () => {
  it('draws one path per leaf of a tree, under the boxes, hidden from assistive technology', async () => {
    const frame = await mount('tree', [
      h('div', { key: 'r', 'data-link': 'root', 'data-box': '532,32,136,56' }),
      ...[0, 1, 2].map((i) => h('b', { key: i, 'data-link': 'leaf', 'data-box': `${i * 408},144,384,40` }))
    ]);
    const svg = frame.querySelector('svg.links');
    expect(svg).toBe(frame.firstElementChild);
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    const d = ds(frame);
    expect(d).toHaveLength(3);
    expect(d[1]).toBe('M600 88 L600 144');
    expect(d[0].startsWith('M600 88 L600 ')).toBe(true);
    expect(d[0].endsWith('L192 144')).toBe(true);
    for (const p of frame.querySelectorAll('svg.links path')) expect(Number(p.getAttribute('pathLength'))).toBeGreaterThan(0);
  });

  it('links every box of a layer to every box of the next', async () => {
    const frame = await mount('layers', [
      h('div', { key: 'a', 'data-link': 0, 'data-box': '16,16,300,120' }),
      h('div', { key: 'b', 'data-link': 1, 'data-box': '348,16,300,120' }),
      h('div', { key: 'c', 'data-link': 2, 'data-box': '680,16,300,120' })
    ]);
    expect(ds(frame)).toEqual(['M316 76 L348 76', 'M648 76 L680 76']);
  });

  it('works the paths out again when a box changes size, keeping each path element so its loop stays in step', async () => {
    const frame = await mount('layers', [
      h('div', { key: 'a', 'data-link': 0, 'data-box': '16,16,300,120' }),
      h('div', { key: 'b', 'data-link': 1, 'data-box': '348,16,300,120' })
    ]);
    const before = frame.querySelector('svg.links path');
    // the row became a column (a phone): the second box now stands under the first
    frame.querySelector('[data-link="1"]').dataset.box = '16,160,300,120';
    await act(async () => resize());
    expect(ds(frame)).toEqual(['M166 136 L166 160']);
    expect(frame.querySelector('svg.links path')).toBe(before);
  });

  it('draws nothing in a frame that names no links', async () => {
    const frame = await mount(undefined, [h('div', { key: 'a', 'data-link': 0 })]);
    expect(frame.querySelector('svg.links')).toBeNull();
  });
});
