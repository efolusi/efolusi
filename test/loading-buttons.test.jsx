// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/* Since Meridian 2.12.0 a Button that declares `loading` (true or false) waits like a native one: busy at once,
   spinner after 300 ms, kept at least 500 ms, and a second click within 300 ms is swallowed. A Button with no
   `loading` prop is unchanged. A call-to-action link must not declare it, or a fast second tap on it would be lost.
   (The contact page forms use the design's own buttons; test/contact-form.test.jsx holds their sending state.) */

const buttons = vi.hoisted(() => []);
vi.mock('@efolusi/meridian', async (importOriginal) => {
  const real = await importOriginal();
  const { createElement: h, forwardRef: fr } = await import('react');
  const Button = fr(function RecordedButton(props, ref) {
    buttons.push(props);
    return h(real.Button, { ...props, ref });
  });
  return { ...real, Button };
});
vi.mock('next/navigation', () => ({ usePathname: () => '/en' }));
const { default: CtaLink } = await import('../app/components/CtaLink.jsx');
const { Button } = await import('@efolusi/meridian');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let host;
let root;

beforeEach(() => {
  buttons.length = 0;
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const render = async (element) => {
  await act(async () => root.render(element));
};

const clickTwice = async (target) => {
  await act(async () => {
    target.click();
    target.click();
  });
};

describe('a call-to-action link does not declare loading', () => {
  it('CtaLink hands Button an unset loading when its caller sets none', async () => {
    await render(createElement(CtaLink, { href: '#x' }, 'Go'));
    expect(buttons).toHaveLength(1);
    expect(buttons[0].loading).toBeUndefined();
  });

  it('two fast clicks on a CtaLink both reach its handler', async () => {
    const onClick = vi.fn((event) => event.preventDefault());
    await render(createElement(CtaLink, { href: '#x', onClick }, 'Go'));
    await clickTwice(host.querySelector('a'));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('while a Button that declares loading={false} swallows the second of two fast clicks (the wait contract)', async () => {
    // The guard compares Date.now() of the two clicks with 300 ms. A loaded machine can take longer than that
    // between two synchronous clicks in jsdom (measured: 563 ms), so the clock stands still here.
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const onClick = vi.fn();
      await render(createElement(Button, { type: 'button', loading: false, onClick }, 'Send'));
      await clickTwice(host.querySelector('button'));
      expect(onClick).toHaveBeenCalledTimes(1);
      vi.setSystemTime(Date.now() + 301);
      await act(async () => host.querySelector('button').click());
      expect(onClick).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
