// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDictionary, locales } from '../app/dictionaries/config.js';
import { newsletterOpen } from '../app/api/_lib/newsletter.js';
import { POST } from '../app/api/newsletter/route.js';

import { LOCALES } from '../app/dictionaries/site.mjs';
import NewsletterForm from '../app/components/NewsletterForm.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The newsletter form is live only while the route can work. The contact page reads the same function as the
   route (readNewsletterConfig), and these tests hold the two together: a live form for a route that answers 503
   fails here. While it is closed the approved design draws the field and the button disabled, under "Coming soon". */

const read = (path) => readFileSync(path, 'utf8');
const BREVO_DOI = 'https://api.brevo.com/v3/contacts/doubleOptinConfirmation';

const FULL = {
  BREVO_API_KEY: 'test-brevo-key',
  BREVO_NEWSLETTER_LIST_ID: '7',
  BREVO_NEWSLETTER_TEMPLATE_ID_ID: '21',
  BREVO_NEWSLETTER_TEMPLATE_ID_EN: '12',
  BREVO_NEWSLETTER_REDIRECT_URL: 'https://efolusi.com/newsletter/confirmed',
  EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com',
  TURNSTILE_SECRET_KEY: ''
};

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const icons = { sending: null, ok: null, alert: null };
const mount = async (lang, open) => {
  await act(async () => {
    root.render(createElement(NewsletterForm, { d: LOCALES[lang].contact, lang, open, icons }));
  });
  return host.querySelector('form.news');
};

describe.each(locales)('the newsletter row of the contact page (%s)', (lang) => {
  const d = LOCALES[lang].contact;

  it('while closed: the field and the button are there, both disabled, and nothing can be sent', async () => {
    const form = await mount(lang, false);
    expect(form.querySelector('input[type="email"]').disabled).toBe(true);
    expect(form.querySelector('button').disabled).toBe(true);
    expect(form.querySelector('button[type="submit"]')).toBeNull();
    expect(form.querySelector('input').getAttribute('aria-label')).toBe(d.newsLabel);
  });

  it('once open: a live field and a Subscribe button that submits, and a status line', async () => {
    const form = await mount(lang, true);
    expect(form.querySelector('input[type="email"]').disabled).toBe(false);
    expect(form.querySelector('button[type="submit"]').textContent).toBe(d.subscribe);
    expect(form.querySelector('[role="status"]')).not.toBeNull();
  });

  it('is closed when the page says nothing', async () => {
    await act(async () => {
      root.render(createElement(NewsletterForm, { d, lang, icons }));
    });
    expect(host.querySelector('button[type="submit"]')).toBeNull();
  });

  it('refuses an address that is not one, and says so in the status line', async () => {
    const posted = [];
    vi.stubGlobal('fetch', async (url) => posted.push(url));
    const form = await mount(lang, true);
    const input = form.querySelector('input[type="email"]');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'not-an-address');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(posted).toEqual([]);
    expect(form.querySelector('[role="status"]').textContent).toBe(d.forms.badEmail);
  });
});

describe.each(locales)('an address the newsletter row refuses (%s)', (lang) => {
  const d = LOCALES[lang].contact;
  const send = async (form, value) => {
    const input = form.elements.email;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
  };

  it('has the invalid state and the visible message in place at the moment focus moves', async () => {
    const form = await mount(lang, true);
    const input = form.elements.email;
    const seen = [];
    input.addEventListener('focus', () => {
      const message = form.querySelector(`#${input.getAttribute('aria-describedby')}`);
      seen.push({ invalid: input.getAttribute('aria-invalid'), message: message?.textContent });
    });
    await send(form, 'not-an-address');
    expect(seen).toEqual([{ invalid: 'true', message: d.forms.badEmail }]);
    expect(document.activeElement).toBe(input);
  });

  it('a second refused submit puts the same words in a new node, so they are announced again', async () => {
    const form = await mount(lang, true);
    const status = form.querySelector('[role="status"]');
    await send(form, 'not-an-address');
    const first = status.querySelector('span');
    await send(form, 'not-an-address');
    expect(status.querySelector('span')).not.toBe(first);
    expect(status.textContent).toBe(first.textContent);
    expect(status.textContent).toBe(d.forms.badEmail);
  });

  it('clears the mark once the address is fixed, and a failed send does not mark the field', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ ok: false }, { status: 502 }));
    const form = await mount(lang, true);
    const input = form.elements.email;
    await send(form, 'not-an-address');
    await send(form, 'ada@example.com');
    await vi.waitFor(() => expect(form.querySelector('[role="status"]').textContent).toBe(d.forms.newsFailed));
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('the page and the route agree', () => {
  const cases = [
    ['the key, the list, both templates and the redirect address', FULL, true],
    ['no list id', { ...FULL, BREVO_NEWSLETTER_LIST_ID: '' }, false],
    ['no Indonesian template id', { ...FULL, BREVO_NEWSLETTER_TEMPLATE_ID_ID: '' }, false],
    ['no English template id', { ...FULL, BREVO_NEWSLETTER_TEMPLATE_ID_EN: '' }, false],
    ['no redirect address', { ...FULL, BREVO_NEWSLETTER_REDIRECT_URL: '' }, false],
    ['no API key', { ...FULL, BREVO_API_KEY: '' }, false],
    ['no site origin', { ...FULL, EFOLUSI_EXTERNAL_ORIGIN: '' }, false],
    ['a list id that is not a number', { ...FULL, BREVO_NEWSLETTER_LIST_ID: 'abc' }, false],
    ['a redirect address on another site', { ...FULL, BREVO_NEWSLETTER_REDIRECT_URL: 'https://evil.example/x' }, false],
    ['nothing set (today)', { BREVO_API_KEY: 'test-brevo-key', EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com' }, false]
  ];

  it.each(cases)('%s: the form is shown exactly when the route reaches Brevo', async (_name, env, expected) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT', 'true');
    for (const name of Object.keys(FULL)) vi.stubEnv(name, '');
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);

    const reached = [];
    vi.stubGlobal('fetch', async (url) => {
      reached.push(url);
      return new Response('{}', { status: 201 });
    });
    const res = await POST(
      new Request('https://efolusi.com/api/newsletter', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'ada@example.com' })
      })
    );
    const routeWorks = reached.includes(BREVO_DOI) && res.status === 200;

    const form = await mount('en', newsletterOpen(process.env));
    const formShown = form.querySelector('button[type="submit"]') !== null;

    expect(routeWorks).toBe(expected);
    expect(formShown).toBe(routeWorks);
    if (!routeWorks) expect(res.status).toBe(503);
  });

  it.each(locales)('the form in %s sends the language it is shown in, and nothing else that picks a template', async (lang) => {
    vi.stubEnv('ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT', 'true');
    const posted = [];
    vi.stubGlobal('fetch', async (url, init) => {
      posted.push({ url, body: JSON.parse(init.body) });
      return Response.json({ ok: true });
    });
    const form = await mount(lang, true);
    const input = form.querySelector('input[type="email"]');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'ada@example.com');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await vi.waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0].url).toBe('/api/newsletter');
    expect(posted[0].body).toEqual({ email: 'ada@example.com', lang });
  });

  it('wires the page to the build answer the deploy works out with the function the route reads', () => {
    expect(read('app/[lang]/contact/page.js')).toContain('const open = shownNewsletterOpen();');
    expect(read('app/[lang]/contact/page.js')).toContain('<NewsletterForm d={d} lang={lang} open={open}');
    expect(read('scripts/page-settings.mjs')).toContain("from '../app/api/_lib/newsletter.js'");
    expect(read('app/api/newsletter/route.js')).toContain("from '../_lib/newsletter.js'");
    expect(read('app/api/newsletter/route.js')).toContain('readNewsletterConfig()');
  });
});

describe('what a person reads', () => {
  it.each(locales)('has the closed and the confirmed texts in %s', (lang) => {
    const d = getDictionary(lang);
    const f = LOCALES[lang].contact.forms;
    for (const text of [f.newsClosed, f.newsSent, d.newsletterConfirmed.heroA, d.newsletterConfirmed.lede, d.newsletterConfirmed.home]) {
      expect(typeof text).toBe('string');
      expect(text.length).toBeGreaterThan(0);
      expect(text).not.toMatch(/[—–]/);
    }
  });

  it('says the closed sentences exactly: the form is not open, check back', () => {
    expect(LOCALES.en.contact.forms.newsClosed).toBe('The newsletter isn\u2019t open yet. Check back soon.');
    expect(LOCALES.id.contact.forms.newsClosed).toBe('Langganan belum dibuka. Silakan cek lagi nanti.');
  });

  it('uses langganan, never the English word, in the Indonesian running text of the form and the confirmation page', () => {
    const id = getDictionary('id');
    const c = LOCALES.id.contact;
    const texts = [c.newsH, c.newsBody, c.newsLabel, c.forms.newsSent, c.forms.newsClosed, c.forms.newsFailed, c.forms.newsCheckLabel, id.newsletterConfirmed.meta.description, id.newsletterConfirmed.lede, id.newsletterConfirmed.heroA];
    for (const text of texts) expect(text).not.toMatch(/newsletter/i);
    expect(id.newsletterConfirmed.lede).toContain('berhenti berlangganan');
  });

  it('no longer says "you are on the list" before the person confirmed', () => {
    for (const lang of locales) {
      expect(LOCALES[lang].contact.forms.newsSent).toMatch(/(inbox|kotak masuk)/);
    }
  });
});

describe('the confirmation page', () => {
  const page = read('app/[lang]/newsletter/confirmed/page.js');

  it('stands in the site frame like its sibling pages, with the way back home and to the products', () => {
    expect(page).toContain('<SitePage lang={lang}>');
    expect(page).toContain('href={`/${lang}`}');
    expect(page).toContain('href={`/${lang}/products`}');
  });

  it('tells crawlers to stay out and is not in the sitemap', () => {
    expect(page).toContain('robots: { index: false, follow: false }');
    expect(read('app/sitemap.js')).not.toContain('newsletter');
  });

  it('is reached by the address the setting names with the language in front, which is on the site host', () => {
    expect(FULL.BREVO_NEWSLETTER_REDIRECT_URL).toBe('https://efolusi.com/newsletter/confirmed');
    expect(newsletterOpen(FULL)).toBe(true);
    expect(read('README.md')).toContain('https://efolusi.com/newsletter/confirmed');
  });
});
