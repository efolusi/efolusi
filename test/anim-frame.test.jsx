// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AnimFrame from '../app/components/AnimFrame.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* A picture whose pulses loop: its pause button stops and restarts them, and every loop stops by itself after
   30 seconds (WCAG 2.2.2 asks for a way to stop motion that runs past five seconds). */
let host;
let root;
beforeEach(() => {
  vi.useFakeTimers();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

const mount = async (props) => {
  await act(async () => root.render(createElement(AnimFrame, { as: 'figure', className: 'stage', ...props }, createElement('svg'))));
  return host.firstElementChild;
};

describe('the picture frame', () => {
  it('runs at first, and its button pauses and restarts the loops, saying which it is', async () => {
    const frame = await mount({ pauseLabel: 'Pause the animation', pauseIcons: null });
    const button = frame.querySelector('button.art-pause');
    expect(frame.hasAttribute('data-anim')).toBe(true);
    expect(frame.hasAttribute('data-paused')).toBe(false);
    expect(button.getAttribute('aria-label')).toBe('Pause the animation');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    await act(async () => button.click());
    expect(frame.hasAttribute('data-paused')).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    await act(async () => button.click());
    expect(frame.hasAttribute('data-paused')).toBe(false);
  });

  it('stops by itself after 30 seconds', async () => {
    const frame = await mount({ pauseLabel: 'Pause the animation', pauseIcons: null });
    await act(async () => vi.advanceTimersByTime(29999));
    expect(frame.hasAttribute('data-paused')).toBe(false);
    await act(async () => vi.advanceTimersByTime(1));
    expect(frame.hasAttribute('data-paused')).toBe(true);
    expect(frame.querySelector('button').getAttribute('aria-pressed')).toBe('true');
  });

  it('a diagram without a pause label has no button and still stops after 30 seconds', async () => {
    const frame = await mount({ as: 'div', className: 'chain', diagram: 'chain' });
    expect(frame.querySelector('button')).toBeNull();
    expect(frame.getAttribute('data-diagram')).toBe('chain');
    await act(async () => vi.advanceTimersByTime(30000));
    expect(frame.hasAttribute('data-paused')).toBe(true);
  });
});
