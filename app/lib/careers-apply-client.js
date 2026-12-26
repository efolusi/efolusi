/* What the apply form and My applications share in the browser. */
export const CV_MAX_BYTES = 5 * 1024 * 1024;
/* Where a visitor writes when the page cannot run: the company's general address. */
export const EMAIL = 'hi@efolusi.com';

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] : m));

export const dayOf = (lang, iso) =>
  new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(iso));

export const loginHref = (lang, query) => `/api/auth/login?${new URLSearchParams({ lang, ...query }).toString()}`;

export async function readMe(fetchImpl = fetch) {
  const res = await fetchImpl('/api/careers/me', { headers: { accept: 'application/json' }, credentials: 'same-origin' });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

/* The server's answer as { ok, error, reference }; a network failure is error 'offline'. */
export async function call(url, init, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(url, { credentials: 'same-origin', ...init });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) return { ok: false, error: data?.error || data?.code || 'server_error', reference: data?.reference };
    return { ok: true, data };
  } catch {
    return { ok: false, error: 'offline' };
  }
}
