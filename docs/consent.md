# The consent bar and Google Analytics

efolusi.com counts every visit with Cloudflare Web Analytics, which sets no cookie (`docs/legal-base.md`). Google Analytics runs beside it only for a visitor who accepts it in the consent bar. Before that choice, the page asks Google for nothing: no script, no pixel, no DNS hint, no cookie.

## Files

| File | What it holds |
|---|---|
| `app/consent/consent.js` | The stored choice, the loader of the Google Tag Manager container, the withdrawal (consent update and removal of the Google Analytics cookies), the scroll padding that keeps focus clear of the bar, and the "open again" signal. Plain browser code |
| `app/consent/copy.js` | The words of the bar and of the footer entry, English and Indonesian, with a wide and a phone text of the bar |
| `app/consent/ConsentBar.jsx` | The bar (a client component). It asks once, loads the tag on "Accept" |
| `app/consent/ConsentSettings.jsx` | "Cookie settings" / "Pengaturan cookie": the footer entry that opens the bar again |
| `app/consent/consent.css` | The look, on Meridian tokens only |

The site mounts the bar once in `app/[lang]/layout.js` with its container id, and the footer entry in `app/components/SiteFooter.jsx`. The page CSP allows the Google hosts in `middleware.ts`.

## How it behaves

- First visit: the bar appears after the page has loaded in the browser. It is not in the prerendered HTML, so the CSP hashes of every page stay those of the page without it.
- The text has two lengths. Above 760 px wide the bar shows the full text (`body` in `copy.js`); at 760 px and below, the site's phone breakpoint, it shows a shorter text (`bodyPhone`) with the same three facts: what Google receives and that a cookie is set, that a decline sends nothing, and where to change the choice. Only the reason is left out; the privacy notice gives it. Both texts are in the page, and `consent.css` hides the other one with `display:none`, so a screen reader reads only the visible one. The title, the privacy link and the two buttons are the same at every width.
- "Decline" / "Tolak" and "Accept" / "Setuju" are the same button: one size, one weight, one look, side by side. The bar and both buttons take Meridian's control border (`--border-control`), as the site's form fields do: the bar's edge against the page is 3.30:1 in light and 3.72:1 in dark, a button's edge against the bar 3.42:1 and 3.39:1 (`test/consent.test.jsx` computes them from Meridian's tokens).
- "Accept": the choice is stored, then the container loads from `www.googletagmanager.com`. Consent mode is set before it: `analytics_storage` granted; `ad_storage`, `ad_user_data` and `ad_personalization` denied, with `ads_data_redaction` on.
- On every later page a stored "Accept" loads the container after the page's `load` event, so it never competes with the page's first paint. At that moment the stored choice is read again, and a "Decline" from the footer before the load event also cancels the wait: a decline always wins.
- "Decline" after "Accept": the choice is stored, the running tag is told `analytics_storage: 'denied'` (a consent update), so it writes no cookie again, also not when the page is left; then the `_ga`, `_ga_<id>`, `_gid` and `_gat` cookies are deleted on the host and its parent domains, and the page reloads, because a script that has run cannot be unloaded.
- Every page with a stored "Decline" deletes those cookies again, on the host and its parent domains.
- While the bar is open, a focused element is never hidden behind it (WCAG 2.4.11). The space the bar covers at the bottom of the window, plus 8 px for a focus ring, becomes the root's `scroll-padding-bottom` and the height of an empty block (`consent-space`, hidden from screen readers) at the end of the page, so the last footer links can scroll above the bar too. Both follow the window and the bar when they are resized, and both go when the bar closes. The block follows the footer only because the bar is mounted last in `<body>`.
- The footer entry opens the bar again, shows the current choice, and moves the focus to the first button. Escape closes it without a change and returns the focus.

## What is stored

| When | Where | What |
|---|---|---|
| Before a choice | Nothing | Nothing is written. Cloudflare Web Analytics keeps nothing in the browser either |
| After a choice | `localStorage`, key `efolusi-consent` | `{"analytics":"granted" or "denied","at":"<ISO time>"}`. No cookie. After one year, or when the value is not one this code wrote, the bar asks again |
| After "Accept" | Cookies set by Google Analytics on the site's domain | `_ga` (tells visitors apart) and `_ga_<container>` (session state), each for up to two years as Google states (https://support.google.com/analytics/answer/11397207) |

## Why Google Tag Manager and not gtag.js

The plan names the container of each site. Google Tag Manager needs `'unsafe-eval'` only for Custom JavaScript variables (https://developers.google.com/tag-platform/security/guides/csp). The efolusi.com container (`GTM-MQJQQB84`, version 1, read on 2026-12-24) holds only Google's built-in tags and variables (the Google tag for `G-K5SNXL354Z`, its automatic events, constants and URL parts) and no Custom HTML tag or Custom JavaScript variable, and its code calls neither `eval` nor `new Function`. The loader is a same-origin chunk that adds the container's `<script src>`, so no inline script and no new hash is needed, and the policy stays free of `'unsafe-eval'` and `'unsafe-inline'`. `test/browser/consent.e2e.js` proves it on the built Worker: after "Accept" the container runs and sends hits, and the page reports no CSP violation.

A Custom HTML tag or a Custom JavaScript variable added to the container later would be blocked by this CSP. Keep the container to built-in tags; run the browser test again after each container version.

## CSP

| Directive | Added | Why |
|---|---|---|
| `script-src` | `https://www.googletagmanager.com` | The container, and the Google tag it loads from the same host |
| `img-src`, `connect-src` | `https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com` | Where the tag sends its hits; `*.analytics.google.com` serves visitors in the EU, Switzerland and the UK (https://support.google.com/analytics/answer/12017362) |

No advertising host (`doubleclick.net`, `google.com`, `googlesyndication.com`) is allowed: advertising signals are denied.

## Take it into a product site

1. Copy `app/consent/` from `main` of `efolusi/efolusi` at one commit, and put that commit in a comment at the top of each copy.
2. Mount `<ConsentBar lang={lang} containerId="GTM-..." privacyHref={...} />` once in the root layout, as the last child of `<body>`, with the site's own container id from the plan in the notes, and `privacyHref` pointing at the section of the privacy notice that lists `googleAnalytics` (on efolusi.com `/{lang}/privacy#website`). Put `<ConsentSettings lang={lang} />` in the footer.
3. Add the CSP lines above to the site's policy.
4. Copy `test/consent.test.jsx` and `test/browser/consent.e2e.js`, and run the browser test against the site's built preview.
5. Ship it together with the privacy text for Google Analytics, never before.
