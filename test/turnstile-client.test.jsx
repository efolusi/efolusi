import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { locales } from '../app/dictionaries/config.js';
import { LOCALES } from '../app/dictionaries/site.mjs';
import TurnstileWidget from '../app/components/TurnstileWidget.jsx';
import { TURNSTILE_HEADER, TURNSTILE_SCRIPT_URL, loadTurnstile, postWithTurnstile, turnstileMessage, widgetSize, widgetTheme } from '../app/lib/turnstile-client.js';

const read = (path) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');

describe('the request header', () => {
  it('is X-Turnstile-Token, the name the server reads', () => {
    expect(TURNSTILE_HEADER).toBe('X-Turnstile-Token');
  });
});

describe('turnstileMessage: server codes to plain sentences', () => {
  const t = { failed: 'FAILED', unavailable: 'UNAVAILABLE', missing: 'MISSING' };

  it('maps both codes the server sends while the widget is shown', () => {
    expect(turnstileMessage('turnstile_failed', t, true)).toBe('FAILED');
    expect(turnstileMessage('turnstile_unavailable', t, true)).toBe('UNAVAILABLE');
  });

  it('says "complete the check, or reload" when the server refuses a visitor who was shown no widget', () => {
    expect(turnstileMessage('turnstile_failed', t, false)).toBe('MISSING');
    expect(turnstileMessage('turnstile_unavailable', t, false)).toBe('UNAVAILABLE');
  });

  it.each([undefined, null, '', 'something_else', 42])('answers null for %j so the form shows its own error', (code) => {
    expect(turnstileMessage(code, t, true)).toBeNull();
    expect(turnstileMessage(code, t, false)).toBeNull();
  });
});

describe('widgetSize: flexible needs 300px, so a narrower host gets the compact widget', () => {
  it('is flexible at 300px and wider, 65px high', () => {
    expect(widgetSize(300)).toEqual({ size: 'flexible', height: 65 });
    expect(widgetSize(375)).toEqual({ size: 'flexible', height: 65 });
    expect(widgetSize(1200)).toEqual({ size: 'flexible', height: 65 });
  });

  it('is compact below 300px, 140px high (the 214px contact form and 272px newsletter row at 320px)', () => {
    expect(widgetSize(299)).toEqual({ size: 'compact', height: 140 });
    expect(widgetSize(272)).toEqual({ size: 'compact', height: 140 });
    expect(widgetSize(214)).toEqual({ size: 'compact', height: 140 });
    expect(widgetSize(1)).toEqual({ size: 'compact', height: 140 });
  });

  it.each([0, undefined, null, NaN, '300'])('is flexible when the width is unknown (%j)', (width) => {
    expect(widgetSize(width)).toEqual({ size: 'flexible', height: 65 });
  });
});

describe('the words, in every language the site has', () => {
  const texts = (lang) => {
    const f = LOCALES[lang].contact.forms;
    return { contactLabel: f.checkLabel, newsletterLabel: f.newsCheckLabel, missing: f.checkMissing, failed: f.checkFailed, unavailable: f.checkDown };
  };

  it.each(locales)('%s has the five texts, none empty, no dash', (lang) => {
    for (const text of Object.values(texts(lang))) {
      expect(text).toMatch(/\S/);
      expect(text).not.toMatch(/[–—]/);
    }
  });

  it('each widget is named for its form, so a list of groups can tell them apart', () => {
    expect(texts('en').contactLabel).toBe('Security check for your message');
    expect(texts('en').newsletterLabel).toBe('Security check for subscribing');
    expect(texts('id').contactLabel).toBe('Pemeriksaan keamanan untuk pesan Anda');
    expect(texts('id').newsletterLabel).toBe('Pemeriksaan keamanan untuk berlangganan');
  });

  it.each(locales)('%s says what to do next in the missing and failed texts', (lang) => {
    expect(texts(lang).missing.length).toBeGreaterThan(20);
    expect(texts(lang).failed.length).toBeGreaterThan(20);
  });
});

describe('TurnstileWidget markup', () => {
  const markup = renderToStaticMarkup(<TurnstileWidget siteKey="1x00000000000000000000AA" action="contact" lang="en" label="Security check" />);

  it('is a labelled group', () => {
    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-label="Security check"');
  });

  it('reserves the widget height so the form does not move when the widget loads: 65px, 140px when compact', () => {
    expect(markup).toContain('class="turnstile"');
    const css = read('app/site.css');
    // The height comes from the width of the check's own box, from the first frame, by the same
    // 300px line widgetSize uses: 65px for the flexible widget, 140px for the compact one.
    expect(css).toMatch(/\.turnstile\{[^}]*container-type:inline-size;/);
    expect(css).toMatch(/\.turnstile>div\{min-height:65px\}/);
    expect(css).toMatch(/@container \(max-width:299\.98px\)\{\.turnstile>div\{min-height:140px\}\}/);
    expect(widgetSize(299).size).toBe('compact');
    expect(widgetSize(300).size).toBe('flexible');
  });

  it('renders the size widgetSize chose, measured on its own host before the widget starts', () => {
    const source = read('app/components/TurnstileWidget.jsx');
    expect(source).toMatch(/widgetSize\(hostRef\.current\.clientWidth\)/);
    expect(source).toMatch(/const size = widgetSize\(hostRef\.current\.clientWidth\)\.size;/);
    expect(source).toMatch(/size,\n/);
    expect(source).not.toContain("size: 'flexible'");
  });

  it('puts no focusable element, no tabindex and no key in the markup', () => {
    expect(markup).not.toMatch(/tabindex|<a |<button|<input/i);
    expect(markup).not.toContain('1x00000000000000000000AA');
  });
});

/* A document that records what is appended, so no browser is needed. */
function fakeBrowser() {
  const appended = [];
  const win = {};
  const doc = {
    head: {
      appendChild(el) {
        appended.push(el);
      },
      removeChild(el) {
        appended.splice(appended.indexOf(el), 1);
      }
    },
    createElement() {
      const listeners = {};
      return {
        attrs: {},
        listeners,
        addEventListener(name, fn) {
          listeners[name] = fn;
        },
        setAttribute(name, value) {
          this.attrs[name] = value;
        },
        remove() {
          appended.splice(appended.indexOf(this), 1);
        }
      };
    },
    querySelector: () => null
  };
  return { win, doc, appended };
}

describe('loadTurnstile', () => {
  it('loads the explicit-render script once, from Cloudflare, for any number of callers', async () => {
    const { win, doc, appended } = fakeBrowser();
    const first = loadTurnstile({ win, doc });
    const second = loadTurnstile({ win, doc });
    expect(appended).toHaveLength(1);
    expect(appended[0].src).toBe(TURNSTILE_SCRIPT_URL);
    expect(TURNSTILE_SCRIPT_URL).toBe('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
    expect(appended[0].async).toBe(true);
    win.turnstile = { render: vi.fn() };
    appended[0].listeners.load();
    expect(await first).toBe(win.turnstile);
    expect(await second).toBe(win.turnstile);
  });

  it('answers at once when the script is already there', async () => {
    const { win, doc, appended } = fakeBrowser();
    win.turnstile = { render: vi.fn() };
    expect(await loadTurnstile({ win, doc })).toBe(win.turnstile);
    expect(appended).toHaveLength(0);
  });

  it('rejects when the script cannot load, and the next caller tries again', async () => {
    const { win, doc, appended } = fakeBrowser();
    const failed = loadTurnstile({ win, doc });
    appended[0].listeners.error();
    await expect(failed).rejects.toThrow();
    expect(appended).toHaveLength(0);
    const again = loadTurnstile({ win, doc });
    expect(appended).toHaveLength(1);
    win.turnstile = { render: vi.fn() };
    appended[0].listeners.load();
    expect(await again).toBe(win.turnstile);
  });
});

describe('postWithTurnstile', () => {
  const widget = (token) => ({ token: vi.fn(() => token), reset: vi.fn() });
  const json = (body, status = 200) => async () => new Response(JSON.stringify(body), { status });
  const post = (overrides) => postWithTurnstile({ url: '/api/contact', payload: { name: 'Ada' }, ...overrides });

  it('posts the payload as JSON with the token in X-Turnstile-Token when the check is shown', async () => {
    const fetchImpl = vi.fn(json({ ok: true }));
    const result = await post({ siteKey: 'key', widget: widget('TOKEN-1'), fetchImpl });
    expect(result).toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('/api/contact');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json', 'X-Turnstile-Token': 'TOKEN-1' });
    expect(JSON.parse(init.body)).toEqual({ name: 'Ada' });
  });

  it('sends no token header when no check is shown (the server check is off)', async () => {
    const fetchImpl = vi.fn(json({ ok: true }));
    expect(await post({ siteKey: null, widget: null, fetchImpl })).toEqual({ ok: true });
    expect(fetchImpl.mock.calls[0][1].headers).toEqual({ 'Content-Type': 'application/json' });
  });

  it('does not send when the check is shown and no token has arrived, and keeps the widget as it is', async () => {
    const fetchImpl = vi.fn();
    const w = widget('');
    expect(await post({ siteKey: 'key', widget: w, fetchImpl })).toEqual({ ok: false, missing: true });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(w.reset).not.toHaveBeenCalled();
  });

  it('also does not send when the check is shown but its widget never mounted', async () => {
    const fetchImpl = vi.fn();
    expect(await post({ siteKey: 'key', widget: null, fetchImpl })).toEqual({ ok: false, missing: true });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('resets the widget after a success', async () => {
    const w = widget('T');
    await post({ siteKey: 'key', widget: w, fetchImpl: json({ ok: true }) });
    expect(w.reset).toHaveBeenCalledTimes(1);
  });

  it('resets the widget after a refusal and passes the server code on', async () => {
    const w = widget('T');
    const result = await post({
      siteKey: 'key',
      widget: w,
      fetchImpl: json({ ok: false, error: 'The security check did not pass.', code: 'turnstile_failed' }, 403)
    });
    expect(result).toMatchObject({ ok: false, code: 'turnstile_failed' });
    expect(w.reset).toHaveBeenCalledTimes(1);
  });

  it('resets the widget after a network failure', async () => {
    const w = widget('T');
    const result = await post({
      siteKey: 'key',
      widget: w,
      fetchImpl: async () => {
        throw new TypeError('offline');
      }
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBeUndefined();
    expect(w.reset).toHaveBeenCalledTimes(1);
  });

  it('resets the widget after an answer that is not JSON', async () => {
    const w = widget('T');
    const result = await post({ siteKey: 'key', widget: w, fetchImpl: async () => new Response('<html>', { status: 502 }) });
    expect(result.ok).toBe(false);
    expect(w.reset).toHaveBeenCalledTimes(1);
  });

  it('treats ok false in a 200 answer as a failure', async () => {
    expect((await post({ siteKey: null, widget: null, fetchImpl: json({ ok: false, error: 'Send failed' }) })).ok).toBe(false);
  });
});

describe('the contact page wiring', () => {
  const page = read('app/[lang]/contact/page.js');
  const contact = read('app/components/ContactForm.jsx');
  const news = read('app/components/NewsletterForm.jsx');

  it('takes the site key from the build and asks no route for it', () => {
    for (const form of [contact, news]) expect(form).not.toContain('/api/turnstile');
    expect(page).toContain('const siteKey = shownSiteKey();');
    expect(page).toContain('<ContactForm d={d} lang={lang} siteKey={siteKey}');
    expect(page).toContain('<NewsletterForm d={d} lang={lang} open={open} siteKey={siteKey}');
    expect(contact.match(/<TurnstileWidget/g)).toHaveLength(1);
    expect(news.match(/<TurnstileWidget/g)).toHaveLength(1);
    expect(contact).toContain('action="contact"');
    expect(news).toContain('action="newsletter"');
  });

  it('sends both forms through postWithTurnstile, with the widget of that form', () => {
    expect(contact).toMatch(/url: '\/api\/contact'[\s\S]*widget: widget\.current/);
    expect(news).toMatch(/url: '\/api\/newsletter'[\s\S]*widget: widget\.current/);
  });

  it('shows the missing-token text and maps the server codes through turnstileMessage, for both forms', () => {
    for (const form of [contact, news]) {
      expect(form).toContain('f.checkMissing');
      expect(form).toMatch(/turnstileMessage\(result\.code, texts, Boolean\(key\)\)/);
    }
  });

  it('puts the newsletter widget before the Subscribe button, so the keyboard solves the check first', () => {
    const live = news.slice(news.indexOf('onSubmit={onSubmit}'));
    expect(live.indexOf('<TurnstileWidget')).toBeGreaterThan(-1);
    expect(live.indexOf('<TurnstileWidget')).toBeLessThan(live.indexOf('<button type="submit"'));
    // What the eye sees follows the DOM: field, check on its own line, then Subscribe. No CSS order (WCAG 2.4.3).
    const css = read('app/site.css');
    expect(css).toMatch(/\.news \.form-status,\.news \.news-check\{flex:1 0 100%\}/);
    expect(css).not.toMatch(/news-check[^}]*order:/);
  });

  it('keeps the honeypot field', () => {
    expect(contact).toContain('name="company"');
    expect(contact).toContain('className="hp"');
  });
});

describe('widgetTheme: the widget follows the site theme, not only the device', () => {
  const docWith = (value) => ({ documentElement: { getAttribute: (name) => (name === 'data-theme' ? value : null) } });

  it('takes light or dark from <html data-theme>, which the theme toggle sets', () => {
    expect(widgetTheme(docWith('light'))).toBe('light');
    expect(widgetTheme(docWith('dark'))).toBe('dark');
  });

  it('falls back to the device setting for anything else', () => {
    expect(widgetTheme(docWith(null))).toBe('auto');
    expect(widgetTheme(docWith('sepia'))).toBe('auto');
    expect(widgetTheme(undefined)).toBe('auto');
  });
});

describe('the first paint of the contact page', () => {
  it('prerenders the contact page with the key the deploy worked out with the route\'s own function', () => {
    const page = read('app/[lang]/contact/page.js');
    expect(page).not.toMatch(/connection\(\)|next\/server|process\.env/);
    expect(page).toContain("import { shownNewsletterOpen, shownSiteKey } from '../../lib/page-settings.mjs';");
    expect(read('scripts/page-settings.mjs')).toContain("import { publicSiteKey } from '../app/api/_lib/turnstile.js';");
  });

  it('takes the key as a prop from the server render, so the check slot is in the first HTML', () => {
    expect(read('app/components/ContactForm.jsx')).toMatch(/export default function ContactForm\(\{[^}]*siteKey[^}]*\}\)/);
    expect(read('app/components/ContactForm.jsx')).not.toMatch(/setSiteKey|useState\(null\)/);
  });

  it('names each widget for its form', () => {
    expect(read('app/components/ContactForm.jsx')).toMatch(/action="contact"[^>]*label=\{f\.checkLabel\}/);
    expect(read('app/components/NewsletterForm.jsx')).toMatch(/action="newsletter"[^>]*label=\{f\.newsCheckLabel\}/);
  });
});
