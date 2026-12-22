// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CopyButton from '../app/components/CopyButton.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The copy button of the $EFO address: it turns to its copied look for 1.6 s once the clipboard took the value, and
   stays as it was when the clipboard refuses (the address is still on screen to select by hand). */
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
  vi.unstubAllGlobals();
});

const mount = async () => {
  await act(async () => root.render(createElement(CopyButton, { value: '0xabc', label: 'Copy the address', copied: 'Copied' })));
  return host.querySelector('button');
};

describe('the copy button', () => {
  it('copies the value, shows the copied look, and goes back after 1.6 s', async () => {
    const written = [];
    vi.stubGlobal('navigator', { clipboard: { writeText: async (v) => written.push(v) } });
    const button = await mount();
    expect(button.getAttribute('aria-label')).toBe('Copy the address');
    // the status line is there before anything happens, empty, so a screen reader hears it when it fills
    const status = host.querySelector('[role="status"]');
    expect(status.className).toBe('sr-only');
    expect(status.textContent).toBe('');
    await act(async () => button.click());
    expect(written).toEqual(['0xabc']);
    expect(button.className).toBe('icon-btn done');
    expect(status.textContent).toBe('Copied');
    await act(async () => vi.advanceTimersByTime(1599));
    expect(button.className).toBe('icon-btn done');
    await act(async () => vi.advanceTimersByTime(1));
    expect(button.className).toBe('icon-btn');
    expect(status.textContent).toBe('');
  });

  it('stays as it was when the clipboard refuses', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: async () => { throw new Error('denied'); } } });
    const button = await mount();
    await act(async () => button.click());
    expect(button.className).toBe('icon-btn');
    expect(host.querySelector('[role="status"]').textContent).toBe('');
  });
});
