// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { locales } from '../app/dictionaries/config.js';
import { LOCALES } from '../app/dictionaries/site.mjs';
import ContactForm from '../app/components/ContactForm.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The contact form of the contact page in the states of the approved state sheet: invalid (with its message under
   the field), sending (the button waits, nothing is sent twice), sent and failed, each in one status line. */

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const mount = async (lang) => {
  await act(async () => {
    root.render(createElement(ContactForm, { d: LOCALES[lang].contact, lang, icons }));
  });
  return host.querySelector('form');
};
const type = async (form, name, value) => {
  const field = form.elements[name];
  const proto = field.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const submit = async (form) => {
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
};
const fill = async (form, email = 'ada@example.com') => {
  await type(form, 'name', 'Ada');
  await type(form, 'email', email);
  await type(form, 'message', 'Hello');
};

/* What a screen reader can read at the instant a field takes focus. A later render is too late. */
const atFocus = (form) => {
  const seen = [];
  form.addEventListener('focusin', ({ target }) => {
    const ids = (target.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    seen.push({
      name: target.name,
      invalid: target.getAttribute('aria-invalid'),
      description: ids.map((id) => form.querySelector(`#${id}`)?.textContent).join(' ')
    });
  });
  return seen;
};

describe.each(locales)('the contact form (%s)', (lang) => {
  const d = LOCALES[lang].contact;

  it('has a visible label for every field, the email hint tied to its field, and a status line', async () => {
    const form = await mount(lang);
    for (const [name, label] of [['name', d.name], ['email', d.email], ['message', d.message]]) {
      expect(form.querySelector(`label[for="f-${name}"]`).textContent).toBe(label);
      expect(form.elements[name].id).toBe(`f-${name}`);
    }
    expect(form.elements.email.getAttribute('aria-describedby')).toBe('f-email-h');
    expect(form.querySelector('#f-email-h').textContent).toBe(d.emailHint);
    expect(form.querySelector('[role="status"]').textContent).toBe('');
  });

  it('marks every empty field invalid with its own message, focuses the first, and sends nothing', async () => {
    const sent = [];
    vi.stubGlobal('fetch', async (url) => sent.push(url));
    const form = await mount(lang);
    await submit(form);
    expect(sent).toEqual([]);
    for (const name of ['name', 'email', 'message']) {
      const field = form.elements[name];
      expect(field.getAttribute('aria-invalid')).toBe('true');
      expect(field.getAttribute('aria-describedby')).toContain(`f-${name}-e`);
      expect(form.querySelector(`#f-${name}-e`).textContent).toBe(d.forms.need[name]);
    }
    expect(document.activeElement).toBe(form.elements.name);
  });

  it('has the invalid state and the visible message in place at the moment focus moves', async () => {
    const form = await mount(lang);
    const seen = atFocus(form);
    await submit(form);
    await fill(form, 'not-an-address');
    await submit(form);
    // Typing in `fill` moves no focus, so these are the two focus moves of the two refused submits.
    expect(seen).toEqual([
      { name: 'name', invalid: 'true', description: d.forms.need.name },
      { name: 'email', invalid: 'true', description: `${d.emailHint} ${d.forms.badEmail}` }
    ]);
  });

  it('Enter inside the invalid field: focus stays, and the status line says how many need attention', async () => {
    const form = await mount(lang);
    const status = form.querySelector('[role="status"]');
    const { email } = form.elements;
    await fill(form, 'not-an-address');
    email.focus();
    await submit(form);
    expect(document.activeElement).toBe(email);
    expect(form.querySelector('[role="status"]')).toBe(status);
    expect(status.textContent).toBe(d.forms.fixOne);
    await type(form, 'name', '');
    await submit(form);
    expect(status.textContent).toBe(d.forms.fixMany.replace('{n}', '2'));
  });

  it('a second refused submit puts the same words in a new node, so they are announced again', async () => {
    const form = await mount(lang);
    const status = form.querySelector('[role="status"]');
    await submit(form);
    const first = status.querySelector('span');
    await submit(form);
    expect(status.querySelector('span')).not.toBe(first);
    expect(status.textContent).toBe(first.textContent);
    expect(status.textContent).toBe(d.forms.fixMany.replace('{n}', '3'));
  });

  it('says an email that is not one does not look right, and clears the mark once it is fixed', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ ok: true }));
    const form = await mount(lang);
    await fill(form, 'not-an-address');
    await submit(form);
    expect(form.elements.email.getAttribute('aria-invalid')).toBe('true');
    expect(form.querySelector('#f-email-e').textContent).toBe(d.forms.badEmail);
    expect(document.activeElement).toBe(form.elements.email);
    await type(form, 'email', 'ada@example.com');
    await submit(form);
    expect(form.elements.email.hasAttribute('aria-invalid')).toBe(false);
    expect(form.querySelector('#f-email-e')).toBeNull();
  });

  it('while sending: says so, and the button waits, so a second press sends nothing more', async () => {
    let answer;
    const posted = [];
    vi.stubGlobal('fetch', (url, init) => {
      posted.push({ url, body: JSON.parse(init.body) });
      return new Promise((resolve) => (answer = resolve));
    });
    const form = await mount(lang);
    await fill(form);
    await submit(form);
    expect(form.querySelector('[role="status"]').textContent).toBe(d.forms.sending);
    expect(form.querySelector('button[type="submit"]').disabled).toBe(true);
    expect(posted).toEqual([{ url: '/api/contact', body: { name: 'Ada', email: 'ada@example.com', message: 'Hello', company: '' } }]);
    await act(async () => answer(Response.json({ ok: true })));
    await vi.waitFor(() => expect(form.querySelector('[role="status"]').textContent).toBe(d.forms.sent));
    expect(form.querySelector('[role="status"]').className).toContain('ok');
    expect(form.querySelector('button[type="submit"]').disabled).toBe(false);
    expect(form.elements.name.value).toBe('');
  });

  it('when the send fails: says so in the failed look and keeps what was typed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', async () => Response.json({ ok: false, error: 'down' }, { status: 502 }));
    const form = await mount(lang);
    await fill(form);
    await submit(form);
    await vi.waitFor(() => expect(form.querySelector('[role="status"]').textContent).toBe(d.forms.failed));
    expect(form.querySelector('[role="status"]').className).toContain('err');
    expect(form.elements.message.value).toBe('Hello');
  });
});
