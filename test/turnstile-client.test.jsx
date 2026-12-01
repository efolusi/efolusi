import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { getDictionary, locales } from '../app/dictionaries/config.js';
import TurnstileWidget from '../app/components/TurnstileWidget.jsx';
import { TURNSTILE_HEADER, TURNSTILE_SCRIPT_URL, loadTurnstile, postWithTurnstile, turnstileMessage, widgetTheme } from '../app/lib/turnstile-client.js';

const read = (path) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');

describe('the request header', () => {
  it('is X-Turnstile-Token, the name the server reads', () => {
    expect(TURNSTILE_HEADER).toBe('X-Turnstile-Token');
  });
});

describe('turnstileMessage: server codes to plain sentences', () => {
  const t = { failed: 'FAILED', unavailable: 'UNAVAILABLE' };

  it('maps both codes the server sends', () => {
    expect(turnstileMessage('turnstile_failed', t)).toBe('FAILED');
    expect(turnstileMessage('turnstile_unavailable', t)).toBe('UNAVAILABLE');
  });

  it.each([undefined, null, '', 'something_else', 42])('answers null for %j so the form shows its own error', (code) => {
    expect(turnstileMessage(code, t)).toBeNull();
  });
});

describe('the words, in every language the site has', () => {
  it.each(locales)('%s has the four texts, none empty, no dash', (lang) => {
    const t = getDictionary(lang).home.turnstile;
    expect(Object.keys(t).sort()).toEqual(['failed', 'groupLabel', 'missing', 'unavailable']);
    for (const text of Object.values(t)) {
      expect(text).toMatch(/\S/);
      expect(text).not.toMatch(/[–—]/);
    }
  });

  it('the group label is "Security check" and "Pemeriksaan keamanan"', () => {
    expect(getDictionary('en').home.turnstile.groupLabel).toBe('Security check');
    expect(getDictionary('id').home.turnstile.groupLabel).toBe('Pemeriksaan keamanan');
  });

  it.each(locales)('%s says what to do next in the missing and failed texts', (lang) => {
    const t = getDictionary(lang).home.turnstile;
    expect(t.missing.length).toBeGreaterThan(20);
    expect(t.failed.length).toBeGreaterThan(20);
  });
});

describe('TurnstileWidget markup', () => {
  const markup = renderToStaticMarkup(<TurnstileWidget siteKey="1x00000000000000000000AA" action="contact" lang="en" label="Security check" />);

  it('is a labelled group', () => {
    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-label="Security check"');
  });

  it('reserves the widget height so the form does not move when the widget loads', () => {
    expect(markup).toContain('class="turnstile"');
    expect(read('app/globals.css')).toMatch(/\.turnstile \{[^}]*min-height: 65px;/);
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

describe('HomeClient wiring', () => {
  const home = read('app/components/HomeClient.jsx');

  it('asks /api/turnstile once on mount and shows the widget only for a string site key', () => {
    expect(home).toContain("fetch('/api/turnstile'");
    expect(home).toMatch(/typeof data\.siteKey === 'string'/);
    expect(home.match(/<TurnstileWidget/g)).toHaveLength(2);
    expect(home).toContain('action="contact"');
    expect(home).toContain('action="newsletter"');
  });

  it('sends both forms through postWithTurnstile, with the widget of that form', () => {
    expect(home.match(/postWithTurnstile\(/g)).toHaveLength(2);
    expect(home).toMatch(/url: '\/api\/contact'[\s\S]*widget: contactWidget\.current/);
    expect(home).toMatch(/url: '\/api\/newsletter'[\s\S]*widget: newsletterWidget\.current/);
  });

  it('shows the missing-token text and maps the server codes through turnstileMessage, for both forms', () => {
    expect(home.match(/turnstile\.missing/g)).toHaveLength(2);
    expect(home.match(/turnstileMessage\(/g)).toHaveLength(2);
  });

  it('keeps the honeypot field', () => {
    expect(home).toContain('name="company"');
    expect(home).toContain('className="hp"');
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
