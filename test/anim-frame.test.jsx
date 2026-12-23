// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AnimFrame, { PLAY_MS } from '../app/components/AnimFrame.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* A picture whose pulses loop: no button; the loops come to rest by themselves within 5 seconds (WCAG 2.2.2), and play
   again when the pointer comes onto the frame, something in it takes focus, or it scrolls back into view. */
let host;
let root;
let observers;
beforeEach(() => {
  vi.useFakeTimers();
  observers = [];
  globalThis.IntersectionObserver = class {
    constructor(callback) {
      this.callback = callback;
      observers.push(this);
    }
    observe() {}
    disconnect() {
      this.gone = true;
    }
  };
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  delete globalThis.IntersectionObserver;
  vi.useRealTimers();
});

const mount = async (props = {}) => {
  await act(async () => root.render(createElement(AnimFrame, { as: 'figure', className: 'stage', ...props }, createElement('a', { href: '#x' }, 'x'))));
  return host.firstElementChild;
};
const wait = (ms) => act(async () => vi.advanceTimersByTime(ms));

describe('the picture frame', () => {
  it('plays for at most 5 seconds, then rests, with no button', async () => {
    expect(PLAY_MS).toBeLessThanOrEqual(5000);
    const frame = await mount();
    expect(frame.querySelector('button')).toBeNull();
    expect(frame.hasAttribute('data-anim')).toBe(true);
    expect(frame.hasAttribute('data-rest')).toBe(false);
    await wait(PLAY_MS - 1);
    expect(frame.hasAttribute('data-rest')).toBe(false);
    await wait(1);
    expect(frame.hasAttribute('data-rest')).toBe(true);
  });

  it.each([
    ['the pointer comes onto it', (frame) => frame.dispatchEvent(new Event('pointerenter'))],
    ['something in it takes focus', (frame) => frame.querySelector('a').focus()],
    ['it scrolls back into view', () => observers[0].callback([{ isIntersecting: true }])]
  ])('plays again for 5 seconds when %s', async (_name, wake) => {
    const frame = await mount();
    await wait(PLAY_MS);
    expect(frame.hasAttribute('data-rest')).toBe(true);
    await act(async () => wake(frame));
    expect(frame.hasAttribute('data-rest')).toBe(false);
    await wait(PLAY_MS);
    expect(frame.hasAttribute('data-rest')).toBe(true);
  });

  it('stays at rest while it scrolls out of view', async () => {
    const frame = await mount();
    await wait(PLAY_MS);
    await act(async () => observers[0].callback([{ isIntersecting: false }]));
    expect(frame.hasAttribute('data-rest')).toBe(true);
  });

  it('keeps its diagram name and stops listening when it leaves the page', async () => {
    const frame = await mount({ as: 'div', className: 'chain', diagram: 'chain' });
    expect(frame.getAttribute('data-diagram')).toBe('chain');
    await act(async () => root.unmount());
    expect(observers[0].gone).toBe(true);
    root = createRoot(host);
  });
});
