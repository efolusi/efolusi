/* The visitor's choice about Google Analytics, and the loader that runs only after "Accept" (one bar with Accept and
   Decline side by side, so that saying no is as easy as saying yes). Plain browser code, no React and nothing of this
   site: a product site copies the folder app/consent/ as it is and passes its own container id (docs/consent.md).

   - Nothing is requested from Google before the visitor accepts: no script, no pixel, no preconnect. Until then the
     page holds no Google host at all; the CSP only allows the hosts (middleware.ts).
   - The choice is kept in localStorage under STORAGE_KEY, never in a cookie, for one year (MAX_AGE_MS). After that,
     or when the stored value is not one this file wrote, the bar asks again.
   - Decline after Accept first tells the running tag that analytics storage is denied, so it writes no cookie again
     (also not on pagehide), then deletes the Google Analytics cookies and reloads the page, so the tag stops at once:
     a script that has run cannot be unloaded. Every page with a stored "denied" deletes them again.
   - A stored Accept loads the tag only after the page's load event, and reads the choice again at that moment: a
     Decline in between wins. */

export const STORAGE_KEY = 'efolusi-consent';
export const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
export const GTM_HOST = 'https://www.googletagmanager.com';
const CONTAINER_ID = /^GTM-[A-Z0-9]{4,12}$/;
const GOOGLE_COOKIE = /^(_ga|_gid|_gat)(_|$)/;

/** The stored choice, `{ analytics: 'granted' | 'denied', at }`, or null when there is none to honour: never asked,
    older than a year, written in the future, unreadable, or storage that throws (a private window, blocked data). */
export function readChoice(storage, now = Date.now()) {
  let raw;
  try {
    raw = storage?.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (typeof raw !== 'string') return null;
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || (value.analytics !== 'granted' && value.analytics !== 'denied') || typeof value.at !== 'string') return null;
  const at = Date.parse(value.at);
  if (!Number.isFinite(at) || at > now || now - at >= MAX_AGE_MS) return null;
  return { analytics: value.analytics, at: value.at };
}

/** Stores the choice; returns it. A storage that throws keeps it for this page only. */
export function writeChoice(storage, granted, now = Date.now()) {
  const choice = { analytics: granted ? 'granted' : 'denied', at: new Date(now).toISOString() };
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(choice));
  } catch {
    // Nothing to do: the bar asks again on the next page.
  }
  return choice;
}

/** Adds the Google Tag Manager container to the page, once. Consent mode is set first: analytics storage granted,
    every advertising signal denied, so the tag measures and does not advertise. */
export function loadGoogleTag(win, containerId) {
  if (!CONTAINER_ID.test(containerId)) throw new Error(`not a Google Tag Manager container id: ${containerId}`);
  if (win.__efolusiConsentTag) return false;
  win.__efolusiConsentTag = true;
  const layer = (win.dataLayer = win.dataLayer || []);
  // gtag() pushes its arguments object, the form the tag reads as a command.
  function gtag() {
    layer.push(arguments);
  }
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('set', 'ads_data_redaction', true);
  layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = win.document.createElement('script');
  script.async = true;
  script.src = `${GTM_HOST}/gtm.js?id=${containerId}`;
  win.document.head.appendChild(script);
  return true;
}

/** Runs `fn` once the page has loaded (the tag must never compete with the page's own first paint). Returns a
    function that cancels a run still waiting for the load event. */
export function afterLoad(win, fn) {
  if (win.document.readyState === 'complete') {
    fn();
    return () => {};
  }
  win.addEventListener('load', fn, { once: true });
  return () => win.removeEventListener('load', fn);
}

/** Loads the tag after the page has loaded, if the choice stored at that moment is still "granted". Returns the
    cancel of afterLoad. */
export function loadAfterPageLoad(win, storage, containerId) {
  return afterLoad(win, () => {
    if (readChoice(storage)?.analytics === 'granted') loadGoogleTag(win, containerId);
  });
}

/** Deletes the Google Analytics cookies (_ga, _ga_<id>, and the older _gid and _gat) on this host and on each parent
    domain, where the tag sets them by default. */
export function clearGoogleCookies(doc, hostname) {
  const names = doc.cookie
    .split(';')
    .map((part) => part.split('=')[0].trim())
    .filter((name) => GOOGLE_COOKIE.test(name));
  const labels = hostname.split('.');
  const domains = [''];
  for (let i = 0; i < labels.length - 1; i += 1) domains.push(`; domain=.${labels.slice(i).join('.')}`);
  for (const name of names) for (const domain of domains) doc.cookie = `${name}=; Max-Age=0; path=/${domain}`;
  return names;
}

/** Withdraws consent on this page: when the tag runs, it is told first that analytics storage is denied, so it
    writes no Google Analytics cookie again; then the cookies are deleted. Returns the names deleted. */
export function withdrawConsent(win) {
  if (win.__efolusiConsentTag) {
    const layer = (win.dataLayer = win.dataLayer || []);
    (function gtag() {
      layer.push(arguments);
    })('consent', 'update', { analytics_storage: 'denied' });
  }
  return clearGoogleCookies(win.document, win.location.hostname);
}

/** Room kept between the bar and a focused element, for its focus ring. */
export const FOCUS_ROOM = 8;

/** While the fixed bar `el` is open, keeps a focused or scrolled-to element clear of it (WCAG 2.4.11). The space is
    the height the bar covers at the bottom of the window plus FOCUS_ROOM, updated when the window or the bar is
    resized. It becomes the root's scroll-padding-bottom, and goes to `onSpace`, which adds that much room at the end
    of the page, so the last links can scroll above the bar too. Returns the undo, which puts the earlier
    scroll-padding back and gives `onSpace` 0. */
export function keepClearOf(win, el, onSpace = () => {}) {
  const root = win.document.documentElement;
  const before = root.style.scrollPaddingBottom;
  const update = () => {
    const space = Math.ceil(el.offsetHeight + (parseFloat(win.getComputedStyle(el).bottom) || 0) + FOCUS_ROOM);
    root.style.scrollPaddingBottom = `${space}px`;
    onSpace(space);
  };
  update();
  win.addEventListener('resize', update);
  const observer = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(update) : null;
  observer?.observe(el);
  return () => {
    win.removeEventListener('resize', update);
    observer?.disconnect();
    root.style.scrollPaddingBottom = before;
    onSpace(0);
  };
}

/* The footer entry opens the bar again. Both are client components of one page, so they meet in this module. */
const listeners = new Set();

/** Subscribes the bar to "open again"; returns the unsubscribe. */
export function onOpenRequest(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Opens the bar; `returnTo` gets the focus back when the visitor has chosen. */
export function openConsent(returnTo) {
  for (const fn of listeners) fn(returnTo ?? null);
}
