// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDictionary } from '../app/dictionaries/config.js';

/* Since Meridian 2.12.0 a Button that declares `loading` (true or false) waits like a native one: busy at once,
   spinner after 300 ms, kept at least 500 ms, and a second click within 300 ms is swallowed. A Button with no
   `loading` prop is unchanged. The two submit buttons of the home page must declare it; a call-to-action link
   must not, or a fast second tap on it would be lost. */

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
// social-icons.js holds JSX in a .js file, which Vitest does not transform; the icons are not under test.
vi.mock('../app/lib/social-icons.js', () => ({ SocialIcon: () => null }));
const { default: HomeClient } = await import('../app/components/HomeClient.jsx');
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

describe('the home page submit buttons declare loading', () => {
  it('the contact and the newsletter submit buttons pass loading as a boolean', async () => {
    const d = getDictionary('en');
    await render(createElement(HomeClient, { d: d.home, common: d.common, lang: 'en', newsletterOpen: true }));
    const submits = buttons.filter((props) => props.type === 'submit');
    const named = [...new Set(submits.map((props) => props.iconRight ?? 'none'))].sort();
    expect(named).toEqual(['none', 'send']);
    for (const props of submits) expect(typeof props.loading).toBe('boolean');
  });
});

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
