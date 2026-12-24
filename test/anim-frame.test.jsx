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

describe('a floating part coming to rest', () => {
  /* Seen in the v0.4.6 read: when the frame rested, a floating part dropped up to 6 px in one frame, because removing
     its animation put it back in its place at once. It now eases from where it is to its place; and a part that plays
     again starts from its place, never from halfway (no negative delay). */
  it('eases from its last position to its place instead of jumping', async () => {
    const animate = vi.fn();
    const real = window.getComputedStyle;
    Element.prototype.animate = animate;
    window.getComputedStyle = (el) => (el.classList?.contains('float') ? { transform: 'matrix(1, 0, 0, 1, 0, -4.2)' } : real(el));
    try {
      await act(async () => root.render(createElement(AnimFrame, { className: 'stage' }, createElement('svg', null, createElement('g', { className: 'float' }), createElement('g', { className: 'still' })))));
      await wait(PLAY_MS);
      expect(host.firstElementChild.hasAttribute('data-rest')).toBe(true);
      expect(animate).toHaveBeenCalledTimes(1);
      const [frames, timing] = animate.mock.calls[0];
      expect(frames).toEqual([{ transform: 'matrix(1, 0, 0, 1, 0, -4.2)' }, { transform: 'none' }]);
      expect(timing.duration).toBeGreaterThanOrEqual(300);
      expect(timing.easing).toBe('cubic-bezier(0.2, 0, 0, 1)');
    } finally {
      window.getComputedStyle = real;
      delete Element.prototype.animate;
    }
  });

  it('a part already in its place, as under reduced motion, is left alone', async () => {
    const animate = vi.fn();
    const real = window.getComputedStyle;
    Element.prototype.animate = animate;
    window.getComputedStyle = (el) => (el.classList?.contains('float') ? { transform: 'none' } : real(el));
    try {
      await act(async () => root.render(createElement(AnimFrame, { className: 'stage' }, createElement('svg', null, createElement('g', { className: 'float' })))));
      await wait(PLAY_MS);
      expect(animate).not.toHaveBeenCalled();
    } finally {
      window.getComputedStyle = real;
      delete Element.prototype.animate;
    }
  });

  it('the stylesheet starts the second floating parts later, not halfway through', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const css = readFileSync(join(process.cwd(), 'app/site.css'), 'utf8');
    expect(css).toContain('.art .float:nth-of-type(2n){animation-delay:1.6s}');
    expect(css).not.toMatch(/\.float[^{]*\{[^}]*animation-delay:-/);
  });
});
