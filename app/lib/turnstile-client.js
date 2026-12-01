/* The browser side of the Turnstile check: the header the server reads, the one-time script load,
   and the words for the codes the server answers with. */

export const TURNSTILE_HEADER = 'X-Turnstile-Token';

/* Explicit render: the page decides when and where each widget starts. The script is allowed by
   the host in script-src (middleware.ts), so it needs no nonce. */
export const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

const loading = new WeakMap();

/* Loads the Turnstile script once per window and resolves `window.turnstile`. A failed load is
   forgotten, so the next caller tries again. */
export function loadTurnstile({ win = window, doc = document } = {}) {
  if (win.turnstile) return Promise.resolve(win.turnstile);
  const pending = loading.get(win);
  if (pending) return pending;

  const promise = new Promise((resolve, reject) => {
    const script = doc.createElement('script');
    const fail = () => {
      script.remove();
      loading.delete(win);
      reject(new Error('The Turnstile script did not load'));
    };
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', () => (win.turnstile ? resolve(win.turnstile) : fail()));
    script.addEventListener('error', fail);
    doc.head.appendChild(script);
  });
  loading.set(win, promise);
  return promise;
}

/* The widget's theme: the one the site shows. Meridian's theme toggle keeps <html data-theme> at
   light or dark; 'auto' (the device setting) only when that is missing. */
export function widgetTheme(doc = globalThis.document) {
  const theme = doc?.documentElement?.getAttribute('data-theme');
  return theme === 'light' || theme === 'dark' ? theme : 'auto';
}

/* The sentence for a code from the server, or null when the form should show its own error. */
export function turnstileMessage(code, texts) {
  if (code === 'turnstile_failed') return texts.failed;
  if (code === 'turnstile_unavailable') return texts.unavailable;
  return null;
}

/* Posts a form as JSON with the visitor's token in the header.
   - Check shown, no token yet: nothing is sent, `{ ok: false, missing: true }`.
   - Sent: `{ ok: true }`, or `{ ok: false, error, code }` (`code` is the server's, when it gave one).
   A token works once, so the widget is reset after every request, whatever the outcome. */
export async function postWithTurnstile({ url, payload, siteKey, widget, fetchImpl = fetch }) {
  const token = widget?.token() ?? '';
  if (siteKey && !token) return { ok: false, missing: true };

  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { [TURNSTILE_HEADER]: token } : {}) },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || (data && data.ok === false)) {
      return { ok: false, error: data?.error || `Request failed with status ${res.status}`, code: data?.code };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Request failed' };
  } finally {
    widget?.reset();
  }
}
