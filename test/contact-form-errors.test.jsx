// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { locales } from '../app/dictionaries/config.js';
import { LOCALES } from '../app/dictionaries/site.mjs';
import ContactForm from '../app/components/ContactForm.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The contact form's errors reach a screen reader at once, and the privacy notice is one step from the send button. */
let host;
let root;
const icons = { send: null, sending: null, ok: null, alert: null };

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

const mount = async (lang) => {
  await act(async () => root.render(createElement(ContactForm, { d: LOCALES[lang].contact, lang, icons })));
  return host.querySelector('form');
};
const submit = (form) => act(async () => {
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
});
const fill = (form) => {
  form.elements.name.value = 'Ada';
  form.elements.email.value = 'ada@example.com';
  form.elements.message.value = 'Hello';
};

describe.each(locales)('the contact form (%s)', (lang) => {
  const d = LOCALES[lang].contact;

  it('links the privacy notice of its language beside the send button', async () => {
    const form = await mount(lang);
    const link = form.querySelector('.actions a');
    expect(link.textContent).toBe(d.privacy);
    expect(link.getAttribute('href')).toBe(`/${lang}/privacy#website`);
    expect(link.closest('.actions').querySelector('button[type="submit"]')).not.toBeNull();
  });

  it('says a fault as an alert, once: the status line around it is not live then', async () => {
    const form = await mount(lang);
    expect(form.querySelector('[role="alert"]')).toBeNull();
    await submit(form);
    expect(form.querySelector('[role="alert"]').textContent).toBe(d.forms.fixMany.replace('{n}', '3'));
    expect(form.querySelector('[role="status"]').getAttribute('aria-live')).toBe('off');
  });

  it('says sending and sent in the live status line, with no alert', async () => {
    let answer;
    vi.stubGlobal('fetch', () => new Promise((resolve) => (answer = resolve)));
    const form = await mount(lang);
    await submit(form);
    fill(form);
    await submit(form);
    const status = form.querySelector('[role="status"]');
    expect(status.textContent).toBe(d.forms.sending);
    expect(status.hasAttribute('aria-live')).toBe(false);
    expect(form.querySelector('[role="alert"]')).toBeNull();
    await act(async () => answer(Response.json({ ok: true })));
    await vi.waitFor(() => expect(status.textContent).toBe(d.forms.sent));
    expect(form.querySelector('[role="alert"]')).toBeNull();
  });

  it.each([
    ['gives the mailbox when a second try will not help', { code: 'contact_closed' }, 'closed'],
    ['says to try again when it may pass', {}, 'failed']
  ])('%s, and keeps what was typed', async (_, extra, key) => {
    vi.stubGlobal('fetch', async () => Response.json({ ok: false, error: 'Send failed', ...extra }, { status: 502 }));
    const form = await mount(lang);
    fill(form);
    await submit(form);
    await vi.waitFor(() => expect(form.querySelector('[role="alert"]')?.textContent).toBe(d.forms[key]));
    expect(form.elements.message.value).toBe('Hello');
  });

  it('the text for a lasting fault names the mailbox', () => {
    expect(d.forms.closed).toContain('hi@efolusi.com');
  });
});
