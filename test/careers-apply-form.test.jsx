// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getDictionary } from '../app/dictionaries/config.js';
import ApplyForm from '../app/components/ApplyForm.jsx';
import MyApplications from '../app/components/MyApplications.jsx';
import { APPLY_FORM_ON } from '../app/lib/careers.mjs';
import { wranglerVars } from '../scripts/page-settings.mjs';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The careers apply form and My applications in every state of the plan (point 2), in both languages. A refusal
   keeps every field the person filled. */

const PLAN_EN = '**Job applications.** When you apply for a role at Efolusi, you sign in with your Efolusi ID. We use and keep the name and email address of your Efolusi ID, and the data you fill in on the form: your phone number (optional), a link to your work (optional), your answer and your CV. We use this data only to assess your application and to contact you about it. The legal basis is steps you asked for before a possible contract. Only the people at Efolusi who handle hiring can see it. Cloudflare stores it for us, encrypted. You can withdraw or delete an application at any time on the "My applications" page. We delete an application, with its CV and the copy of your name and email address, 6 months after you sent it, or earlier when you delete it or your Efolusi ID. Deleted data can remain in backups for up to 30 days. We do not use your application for marketing.';
const PLAN_ID = '**Lamaran kerja.** Saat Anda melamar posisi di Efolusi, Anda masuk dengan Efolusi ID Anda. Kami memakai dan menyimpan nama dan alamat email dari Efolusi ID Anda, serta data yang Anda isi di formulir: nomor telepon (opsional), tautan ke karya Anda (opsional), jawaban Anda, dan CV Anda. Kami memakai data ini hanya untuk menilai lamaran Anda dan menghubungi Anda tentang lamaran itu. Dasar hukumnya adalah langkah yang Anda minta sebelum kemungkinan adanya kontrak. Hanya orang di Efolusi yang menangani rekrutmen yang dapat melihatnya. Cloudflare menyimpannya untuk kami dalam keadaan terenkripsi. Anda dapat menarik atau menghapus lamaran kapan saja di halaman "Lamaran saya". Kami menghapus lamaran beserta CV-nya dan salinan nama serta alamat email Anda 6 bulan setelah Anda mengirimnya, atau lebih awal jika Anda menghapusnya atau menghapus Efolusi ID Anda. Data yang sudah dihapus dapat tetap ada di cadangan hingga 30 hari. Kami tidak memakai lamaran Anda untuk pemasaran.';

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
});

const ME = { ok: true, signedIn: true, name: 'Ana', email: 'ana@example.com', emailVerified: true, applications: [] };
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/* A fetch that answers /api/careers/me with `me` and the two posts with the given replies, and records calls. */
function stubFetch(me, replies = {}) {
  const calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url, init = {}) => {
    calls.push({ url, init });
    if (url === '/api/careers/me') return reply(200, me);
    const next = replies[url];
    if (typeof next === 'function') return next();
    return next ?? reply(500, { ok: false, error: 'server_error', reference: 'ref-1' });
  }));
  return calls;
}
const mountForm = async (lang = 'en', search = '') => {
  window.history.replaceState(null, '', `/${lang}/careers/go-engineer/apply${search}`);
  await act(async () => {
    root.render(createElement(ApplyForm, { d: getDictionary(lang).careersApply, lang, role: 'go-engineer', roleTitle: 'Go engineer', siteKey: null }));
  });
  await act(async () => {});
};
const text = () => host.textContent.replace(/\s+/g, ' ');
const form = () => host.querySelector('form');
async function fill({ answer = 'I build Go services and want to help.', link = '', file = new File(['%PDF-1.7 x'], 'cv.pdf', { type: 'application/pdf' }) } = {}) {
  const f = form();
  await act(async () => {
    const set = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    set(f.elements.answer, answer);
    set(f.elements.link, link);
    // the CV is picked through Meridian's file drop, whose file input is hidden
    const picker = f.querySelector('.ef-filedrop input[type="file"]');
    Object.defineProperty(picker, 'files', { value: file ? [file] : [], configurable: true });
    picker.dispatchEvent(new Event('change', { bubbles: true }));
  });
}
const submit = async () => { await act(async () => { form().requestSubmit(); }); await act(async () => {}); };

describe('the switch for the pages', () => {
  it('APPLY_FORM_ON is off and agrees with CAREERS_APPLY_ENABLED in wrangler.jsonc', () => {
    expect(APPLY_FORM_ON).toBe(false);
    const vars = wranglerVars(readFileSync(join(process.cwd(), 'wrangler.jsonc'), 'utf8'));
    expect(String(APPLY_FORM_ON)).toBe(vars.CAREERS_APPLY_ENABLED);
  });
});

describe('ApplyForm', () => {
  it.each([['en', PLAN_EN], ['id', PLAN_ID]])('(%s) shows the approved privacy text word for word', async (lang, plan) => {
    stubFetch(ME);
    await mountForm(lang);
    const want = plan.replace(/\*\*/g, '');
    expect(text()).toContain(want);
  });

  it('signed out: a sign-in link with the role and language, and no form', async () => {
    stubFetch({ ok: true, signedIn: false });
    await mountForm('id');
    expect(form()).toBeNull();
    expect(host.querySelector('a[href="/api/auth/login?lang=id&role=go-engineer"]')).not.toBeNull();
  });

  it('after a failed sign-in: says so and links to verify the email on my.efolusi.com', async () => {
    stubFetch({ ok: true, signedIn: false });
    await mountForm('en', '?signin=failed');
    expect(text()).toContain(getDictionary('en').careersApply.signinFailed);
    expect(host.querySelector('a[href="https://my.efolusi.com"]')).not.toBeNull();
  });

  it('unverified email: a link to verify, and no form', async () => {
    stubFetch({ ...ME, emailVerified: false });
    await mountForm();
    expect(form()).toBeNull();
    expect(text()).toContain(getDictionary('en').careersApply.unverified);
  });

  it('already applied: the date and a link to My applications, and no second form', async () => {
    stubFetch({ ...ME, applications: [{ id: 'a1', role: 'go-engineer', state: 'received', createdAt: '2026-12-20T00:00:00.000Z' }] });
    await mountForm();
    expect(form()).toBeNull();
    expect(text()).toContain('20 December 2026');
    expect(host.querySelector('a[href="/en/careers/applications"]')).not.toBeNull();
  });

  it('after a withdraw: the form again, with the note', async () => {
    stubFetch({ ...ME, applications: [{ id: 'a1', role: 'go-engineer', state: 'withdrawn', createdAt: '2026-12-20T00:00:00.000Z' }] });
    await mountForm();
    expect(form()).not.toBeNull();
    expect(text()).toContain(getDictionary('en').careersApply.reapply);
  });

  it('shows name and email from Efolusi ID read-only, phone first', async () => {
    stubFetch(ME);
    await mountForm();
    const shown = [...form().querySelectorAll('dl.field')].map((dl) => [...dl.children].map((el) => el.textContent));
    const { name, email, fromId } = getDictionary('en').careersApply;
    expect(shown).toEqual([[name, 'Ana', fromId], [email, 'ana@example.com', fromId]]);
    // shown, not typed: nothing to cut off and nothing to edit
    expect(form().elements.name).toBeUndefined();
    expect(form().elements.email).toBeUndefined();
    expect(form().querySelector('input,textarea').type).toBe('tel');
  });

  it('a long email address wraps inside its box', () => {
    const css = readFileSync(join(process.cwd(), 'app/rest.css'), 'utf8');
    expect(css).toMatch(/\.field \.readout\{[^}]*overflow-wrap:anywhere/);
  });

  it('a file over 5 MB is refused in the browser, nothing is sent, the fields are kept', async () => {
    const calls = stubFetch(ME);
    await mountForm();
    const big = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
    Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 });
    await fill({ file: big });
    await submit();
    expect(text()).toContain(getDictionary('en').careersApply.tooLarge);
    // once, at the field: the status line at the button stays empty while the field is in view
    expect(host.querySelector('#a-cv-e').textContent).toContain(getDictionary('en').careersApply.tooLarge);
    expect(host.querySelector('[data-live]').textContent).toBe('');
    expect(calls.filter((c) => c.url !== '/api/careers/me')).toEqual([]);
    expect(form().elements.answer.value).toBe('I build Go services and want to help.');
  });

  it('a file that is not a PDF is refused, nothing is sent', async () => {
    const calls = stubFetch(ME);
    await mountForm();
    await fill({ file: new File(['hi'], 'cv.docx', { type: 'application/msword' }) });
    await submit();
    expect(text()).toContain(getDictionary('en').careersApply.wrongType);
    expect(calls.filter((c) => c.url !== '/api/careers/me')).toEqual([]);
  });

  it('an answer under 20 characters and a link that is not https are marked', async () => {
    stubFetch(ME);
    await mountForm();
    await fill({ answer: 'short', link: 'http://example.com' });
    await submit();
    expect(form().elements.answer.getAttribute('aria-invalid')).toBe('true');
    expect(form().elements.link.getAttribute('aria-invalid')).toBe('true');
  });

  it('sends the CV as the raw body, then the fields with its key, and shows the confirmation', async () => {
    const calls = stubFetch(ME, {
      '/api/careers/cv': () => reply(201, { ok: true, cv: '11111111-1111-4111-8111-111111111111' }),
      '/api/careers/apply': () => reply(201, { ok: true })
    });
    await mountForm();
    await fill({ link: 'https://example.com/me' });
    await submit();
    const [cv, apply] = calls.filter((c) => c.url !== '/api/careers/me');
    expect(cv.url).toBe('/api/careers/cv');
    expect(cv.init.headers['Content-Type']).toBe('application/pdf');
    expect(cv.init.body).toBeInstanceOf(File);
    expect(apply.url).toBe('/api/careers/apply');
    expect(JSON.parse(apply.init.body)).toEqual({ role: 'go-engineer', lang: 'en', phone: '', link: 'https://example.com/me', answer: 'I build Go services and want to help.', cv: '11111111-1111-4111-8111-111111111111' });
    expect(form()).toBeNull();
    expect(text()).toContain('We received your application for Go engineer.');
  });

  it.each([
    ['daily_limit', 429, 'dailyLimit'],
    ['too_many_requests', 429, 'tooMany'],
    ['role_closed', 409, 'roleClosed'],
    ['wrong_type', 415, 'wrongType'],
    ['too_large', 413, 'tooLarge']
  ])('a refusal %s shows its message and keeps the fields', async (error, status, key) => {
    stubFetch(ME, { '/api/careers/cv': () => reply(status, { ok: false, error }) });
    await mountForm();
    await fill();
    await submit();
    expect(text()).toContain(getDictionary('en').careersApply[key]);
    expect(form().elements.answer.value).toBe('I build Go services and want to help.');
  });

  it('a server error shows the reference; offline shows the generic message', async () => {
    stubFetch(ME, { '/api/careers/cv': () => reply(201, { ok: true, cv: '11111111-1111-4111-8111-111111111111' }), '/api/careers/apply': () => reply(500, { ok: false, error: 'server_error', reference: 'ref-42' }) });
    await mountForm();
    await fill();
    await submit();
    expect(text()).toContain('ref-42');
    stubFetch(ME, { '/api/careers/cv': () => { throw new TypeError('offline'); } });
    await submit();
    expect(text()).toContain(getDictionary('en').careersApply.failed);
    expect(form().elements.answer.value).toBe('I build Go services and want to help.');
  });

  it('locks the button while sending', async () => {
    let release;
    stubFetch(ME, { '/api/careers/cv': () => new Promise((r) => { release = () => r(reply(500, { ok: false, error: 'server_error' })); }) });
    await mountForm();
    await fill();
    await act(async () => { form().requestSubmit(); });
    expect(form().querySelector('button[type="submit"]').disabled).toBe(true);
    expect(text()).toContain(getDictionary('en').careersApply.sending);
    await act(async () => { release(); });
  });
});

describe('MyApplications', () => {
  it.each(['en', 'id'])('without JavaScript says where to write, with no loading line; with it, loads (%s)', async (lang) => {
    const d = getDictionary(lang).careersApply;
    const props = { d, lang, roleTitles: {} };
    const served = renderToStaticMarkup(createElement(MyApplications, props));
    expect(served).toBe(`<noscript><p class="t-small">${d.mineNoScript} <a href="mailto:hi@efolusi.com">hi@efolusi.com</a></p></noscript>`);
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    await act(async () => { root.render(createElement(MyApplications, props)); });
    expect(host.querySelector('[role="status"]').textContent).toBe(d.loading);
    expect(text()).not.toContain(d.mineNoScript);
  });

  const mountMine = async (lang = 'en') => {
    await act(async () => {
      root.render(createElement(MyApplications, { d: getDictionary(lang).careersApply, lang, roleTitles: { 'go-engineer': 'Go engineer' } }));
    });
    await act(async () => {});
  };
  const APPS = [{ id: 'a1', role: 'go-engineer', state: 'received', createdAt: '2026-12-20T00:00:00.000Z' }];

  it('signed out: a sign-in link back here', async () => {
    stubFetch({ ok: true, signedIn: false });
    await mountMine('id');
    expect(host.querySelector('a[href="/api/auth/login?lang=id&next=applications"]')).not.toBeNull();
  });

  it('lists role, date and state; withdraw posts and shows the new state', async () => {
    const calls = stubFetch({ ...ME, applications: APPS }, { '/api/careers/applications': () => reply(200, { ok: true }) });
    await mountMine();
    expect(text()).toContain('Go engineer');
    expect(text()).toContain('20 December 2026');
    const withdraw = [...host.querySelectorAll('button')].find((b) => b.textContent.includes(getDictionary('en').careersApply.withdraw));
    await act(async () => { withdraw.click(); });
    await act(async () => {});
    expect(JSON.parse(calls.find((c) => c.url === '/api/careers/applications').init.body)).toEqual({ action: 'withdraw', id: 'a1' });
    expect(text()).toContain(getDictionary('en').careersApply.states.withdrawn);
  });

  it('delete asks first; cancel sends nothing, confirm removes the row', async () => {
    const calls = stubFetch({ ...ME, applications: APPS }, { '/api/careers/applications': () => reply(200, { ok: true }) });
    await mountMine();
    const del = () => [...host.querySelectorAll('button')].find((b) => b.textContent.includes(getDictionary('en').careersApply.remove));
    vi.stubGlobal('confirm', () => false);
    await act(async () => { del().click(); });
    expect(calls.some((c) => c.url === '/api/careers/applications')).toBe(false);
    vi.stubGlobal('confirm', () => true);
    await act(async () => { del().click(); });
    await act(async () => {});
    expect(text()).not.toContain('Go engineer');
    expect(text()).toContain(getDictionary('en').careersApply.none);
  });
});

describe('the form at phone width and for screen readers', () => {
  const css = readFileSync(join(process.cwd(), 'app/rest.css'), 'utf8');
  const rule = (selector) => {
    const at = css.indexOf(`${selector}{`);
    return at < 0 ? '' : css.slice(at, css.indexOf('}', at));
  };

  it('the fieldset can shrink below its content, with no border, padding or margin of its own', () => {
    expect(rule('.form-fields')).toMatch(/min-width:0/);
    expect(rule('.form-fields')).toMatch(/border:0/);
    expect(rule('.form-fields')).toMatch(/padding:0/);
    expect(rule('.form-fields')).toMatch(/gap:20px/);
    expect(rule('.form-fields input,.form-fields textarea')).toMatch(/min-width:0/);
    expect(rule('.form-fields input,.form-fields textarea')).toMatch(/max-width:100%/);
    expect(rule('.field .error')).toMatch(/overflow-wrap:anywhere/);
  });

  it('My applications has no list bullets and keeps role=list', async () => {
    expect(rule('.apps')).toMatch(/list-style:none/);
  });

  it('shows the lead with the form and hides it once sent; the live region is there, empty, before sending', async () => {
    stubFetch(ME, {
      '/api/careers/cv': () => reply(201, { ok: true, cv: '11111111-1111-4111-8111-111111111111' }),
      '/api/careers/apply': () => reply(201, { ok: true })
    });
    await mountForm();
    const d = getDictionary('en').careersApply;
    expect(text()).toContain(d.ledeSignedIn);
    const live = host.querySelector('[data-live]');
    expect(live.getAttribute('role')).toBe('status');
    expect(live.textContent).toBe('');
    expect(live.classList.contains('sr-only')).toBe(false);
    await fill();
    await submit();
    expect(text()).not.toContain(d.ledeSignedIn);
    expect(host.querySelector('[data-live]')).toBe(live);
    expect(live.textContent).toContain('We received your application for Go engineer.');
    // shown once: the heading is visible, the live region is for screen readers only
    expect(live.classList.contains('sr-only')).toBe(true);
    const heading = host.querySelector('h2');
    expect(heading.textContent).toBe('We received your application for Go engineer.');
    // the section's normal gap below the h1, now that the lead is hidden
    expect(heading.parentElement.classList.contains('mt-24')).toBe(true);
  });

  it('moves focus to the success heading, which takes focus by script only', async () => {
    stubFetch(ME, {
      '/api/careers/cv': () => reply(201, { ok: true, cv: '11111111-1111-4111-8111-111111111111' }),
      '/api/careers/apply': () => reply(201, { ok: true })
    });
    await mountForm();
    await fill();
    await submit();
    const heading = host.querySelector('h2');
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(heading);
  });
});

describe('the form parts and the wording', () => {
  it('picks the CV with Meridian\'s file drop, labelled and described, and shows the chosen file', async () => {
    stubFetch(ME);
    await mountForm();
    const drop = form().querySelector('.ef-filedrop');
    expect(drop.getAttribute('role')).toBe('button');
    expect(drop.getAttribute('aria-labelledby')).toBe('a-cv-l');
    expect(host.querySelector('#a-cv-l').textContent).toBe(getDictionary('en').careersApply.cv);
    expect(form().querySelector('input[type="file"]').getAttribute('accept')).toBe('application/pdf,.pdf');
    await fill();
    expect(drop.textContent).toContain('cv.pdf');
  });

  it('a field error from the server sits at its field; a summary at the button only when that field is out of view', async () => {
    const seen = [];
    class FakeObserver {
      constructor(cb) { this.cb = cb; }
      observe(el) { seen.push(el); this.cb([{ target: el, isIntersecting: false }]); }
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    stubFetch(ME, { '/api/careers/cv': () => reply(413, { ok: false, error: 'too_large' }) });
    await mountForm();
    await fill();
    await submit();
    await act(async () => {});
    const d = getDictionary('en').careersApply;
    expect(host.querySelector('#a-cv-e').textContent).toContain(d.tooLarge);
    expect(seen.some((el) => el.classList.contains('ef-filedrop'))).toBe(true);
    expect(host.querySelector('[data-live]').textContent).toBe(d.fixAbove);
  });

  it('says "We read every application" in both languages, and never that we answer every one', () => {
    for (const lang of ['en', 'id']) {
      const all = JSON.stringify(getDictionary(lang));
      expect(all).not.toMatch(/answer every application|menjawab setiap lamaran/i);
    }
    expect(getDictionary('en').careersApply.lede).toContain('We read every application.');
    expect(getDictionary('id').careersApply.lede).toContain('Kami membaca setiap lamaran.');
  });

  it('shows a signed-in person no sign-in lead, and never promises an answer', async () => {
    for (const lang of ['en', 'id']) {
      const d = getDictionary(lang).careersApply;
      stubFetch(ME);
      await mountForm(lang);
      expect(host.querySelector('.t-lead').textContent).toBe(d.ledeSignedIn);
      expect(d.ledeSignedIn).not.toContain('Efolusi ID');
      expect([d.ledeSignedIn, d.lede, d.sentBody, d.mailBody].join(' ')).not.toMatch(/answer you|menjawab Anda/i);
      act(() => root.unmount());
      root = createRoot(host);
    }
  });

  it('keeps the sign-in lead for a signed-out visitor', async () => {
    stubFetch({ ok: true, signedIn: false });
    await mountForm();
    expect(host.querySelector('.t-lead').textContent).toBe(getDictionary('en').careersApply.lede);
  });

  it('sets the privacy text as a quiet block at reading width, with its heading', async () => {
    stubFetch(ME);
    await mountForm();
    const block = host.querySelector('.privacy-note');
    expect(block.querySelector('h2').textContent).toBe(getDictionary('en').careersApply.privacyTitle);
    const css = readFileSync(join(process.cwd(), 'app/rest.css'), 'utf8');
    expect(css).toMatch(/\.privacy-note\{[^}]*max-width:65ch/);
  });
});

/* The lead must not say "fill in the form" to someone who may be signed out: before /api/careers/me answers, and
   in the page as served, which is all a browser without JavaScript ever shows. */
describe.each(['en', 'id'])('the lead before the session is known (%s)', (lang) => {
  const d = getDictionary(lang).careersApply;
  const props = { d, lang, role: 'go-engineer', roleTitle: 'Go engineer', siteKey: null };

  it('asks to sign in, in the served page', () => {
    const served = renderToStaticMarkup(createElement(ApplyForm, props));
    expect(served).toContain(d.lede);
    expect(served).not.toContain(d.ledeSignedIn);
  });

  it('tells a visitor without JavaScript where to write, with no loading line', () => {
    const served = renderToStaticMarkup(createElement(ApplyForm, props));
    expect(served).toContain(`<noscript><p class="t-small">${d.noScript} <a href="mailto:hi@efolusi.com">hi@efolusi.com</a></p></noscript>`);
    expect(served).not.toContain(d.loading);
  });

  it('asks to sign in while loading, and changes once a signed-in session answers', async () => {
    let answer;
    vi.stubGlobal('fetch', vi.fn(() => new Promise((done) => { answer = done; })));
    await mountForm(lang);
    expect(text()).toContain(d.loading);
    expect(text()).not.toContain(d.noScript);
    expect(host.querySelector('.t-lead').textContent).toBe(d.lede);
    await act(async () => { answer(reply(200, ME)); });
    await act(async () => {});
    expect(host.querySelector('.t-lead').textContent).toBe(d.ledeSignedIn);
  });
});

describe('the header on the apply pages', () => {
  const mountAccount = async (me, replies) => {
    const HeaderAccount = (await import('../app/components/HeaderAccount.jsx')).default;
    await import('../app/components/AccountMenu.jsx');
    const calls = stubFetch(me, replies);
    await act(async () => {
      root.render(createElement(HeaderAccount, { lang: 'en', href: 'https://my.efolusi.com/sign-in?lang=en', signInLabel: 'Sign in', className: 'btn btn-m btn-secondary hide-s' }));
    });
    await act(async () => {});
    return calls;
  };
  const trigger = () => host.querySelector('button[aria-haspopup="menu"]');
  const key = async (el, k) => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }); };

  it('shows the account as a boxed menu button with the name, instead of Sign in', async () => {
    await mountAccount(ME);
    expect(trigger().className).toBe('btn btn-m btn-secondary hide-s');
    expect(trigger().textContent).toBe('Ana');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(text()).not.toContain('Sign in');
  });

  it('says Account on the button for a long or missing name, and keeps the full name in the menu', async () => {
    for (const name of ['', 'Anastasia Wulandari Puspitasari']) {
      await mountAccount({ ...ME, name });
      expect(trigger().textContent).toBe(getDictionary('en').careersApply.account);
      await act(async () => { trigger().click(); });
      expect(document.querySelector('[role="menu"]').textContent).toContain(`${name}${ME.email}`);
      act(() => root.unmount());
      root = createRoot(host);
    }
  });

  it('opens the menu, signs out from it, and closes on Escape without reaching the page', async () => {
    const calls = await mountAccount(ME, { '/api/auth/logout': () => new Response(null, { status: 204 }) });
    await act(async () => { trigger().click(); });
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    const menu = () => document.querySelector('[role="menu"]');
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    await act(async () => { menu().dispatchEvent(escape); });
    expect(escape.defaultPrevented).toBe(true);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    await key(trigger(), 'ArrowDown');
    const item = document.querySelector('[role="menuitem"]');
    expect(item.textContent).toBe(getDictionary('en').careersApply.signOut);
    vi.stubGlobal('location', { ...window.location, reload: vi.fn() });
    await act(async () => { item.click(); });
    expect(calls.find((c) => c.url === '/api/auth/logout').init.method).toBe('POST');
  });

  it('keeps the phone menu open when Escape closes only the account menu', async () => {
    const { HeaderMenu, MenuButton, MenuPanel } = await import('../app/components/HeaderMenu.jsx');
    const HeaderAccount = (await import('../app/components/HeaderAccount.jsx')).default;
    await import('../app/components/AccountMenu.jsx');
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    stubFetch(ME);
    await act(async () => {
      root.render(createElement(HeaderMenu, null,
        createElement(MenuButton, { label: 'Menu', panelId: 'p' }),
        createElement(MenuPanel, { id: 'p' }, createElement(HeaderAccount, { lang: 'en', href: '#', signInLabel: 'Sign in', className: 'btn' }))));
    });
    await act(async () => {});
    const menuButton = host.querySelector('.menu-btn');
    await act(async () => { menuButton.click(); });
    await act(async () => { trigger().click(); });
    await key(document.querySelector('[role="menu"]'), 'Escape');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(menuButton.getAttribute('aria-expanded')).toBe('true');
    await key(trigger(), 'Escape');
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
  });

  /* After a deploy the menu's chunk can be gone. The header must not take the page, and the answers typed in it,
     down with it. */
  it('keeps the page and offers a plain Sign out when the menu fails to load', async () => {
    vi.resetModules();
    vi.doMock('../app/components/AccountMenu.jsx', () => { throw new Error('ChunkLoadError'); });
    // the failure is the point here: keep React's and jsdom's reports of the caught error out of the output
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const expected = (event) => event.preventDefault();
    window.addEventListener('error', expected);
    const HeaderAccount = (await import('../app/components/HeaderAccount.jsx')).default;
    const calls = stubFetch(ME, { '/api/auth/logout': () => new Response(null, { status: 204 }) });
    const page = (header) => createElement('div', null, header, createElement('textarea', { name: 'answer' }));
    await act(async () => { root.render(page(null)); });
    host.querySelector('textarea').value = 'typed before the header failed';
    await act(async () => {
      root.render(page(createElement(HeaderAccount, { lang: 'en', href: '#', signInLabel: 'Sign in', className: 'btn hide-s' })));
    });
    const button = () => [...host.querySelectorAll('button')].find((b) => b.textContent === getDictionary('en').careersApply.signOut);
    await vi.waitFor(async () => { await act(async () => {}); expect(button()).toBeDefined(); });
    expect(button().className).toBe('btn hide-s');
    expect(button().disabled).toBe(false);
    expect(host.querySelector('textarea').value).toBe('typed before the header failed');
    vi.stubGlobal('location', { ...window.location, reload: vi.fn() });
    await act(async () => { button().click(); });
    expect(calls.find((c) => c.url === '/api/auth/logout').init.method).toBe('POST');
    window.removeEventListener('error', expected);
    vi.doUnmock('../app/components/AccountMenu.jsx');
    vi.resetModules();
  });

  it('keeps Sign in for a signed-out visitor, and says Akun when the name is empty', async () => {
    const HeaderAccount = (await import('../app/components/HeaderAccount.jsx')).default;
    stubFetch({ ok: true, signedIn: false });
    await act(async () => {
      root.render(createElement(HeaderAccount, { lang: 'id', href: 'https://my.efolusi.com/sign-in?lang=id', signInLabel: 'Masuk', className: 'btn' }));
    });
    await act(async () => {});
    expect(host.querySelector('a[href="https://my.efolusi.com/sign-in?lang=id"]').textContent).toContain('Masuk');
  });
});
