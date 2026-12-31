# Efolusi

The source of [efolusi.com](https://efolusi.com), the website of PT Efolusi Dunia Teknologi, a software company from Indonesia. The site presents every Efolusi product, security, the company, contact, the $EFO ecosystem token, careers, brand assets and the legal documents, in English and Indonesian, styled with the [Meridian design system](https://github.com/efolusi/meridian). You may read this code and run the site on your own machine; the terms are in [License](#license).

## Tech Stack

- Next.js 15 App Router
- React 18
- @efolusi/meridian design system (components, tokens, self-hosted fonts)
- Brevo API for the contact form and newsletter subscriptions
- Deployed to Cloudflare Workers with OpenNext (`@opennextjs/cloudflare`), Worker `efolusi`

## Getting Started

Use Node.js 26.13.1 (`.nvmrc`). Clone and install dependencies with pnpm 11.24.0 (`npm install -g pnpm@11.24.0`; Node 26 has no corepack):

```bash
git clone https://github.com/efolusi/efolusi.git
cd efolusi
pnpm install
```

Start the development server:

```bash
pnpm dev
```

Open the site at:

```text
http://localhost:3000
```

## Scripts

```bash
pnpm dev
```

Runs the local Next.js development server.

```bash
pnpm run build
```

Creates a production build and checks the app for build-time issues.

```bash
pnpm preview
```

Builds the Worker with OpenNext and serves it locally with wrangler, the way Cloudflare runs it.

```bash
pnpm test
```

Runs the Vitest suite: every page in both languages, the legal text, the pictures, llms.txt, the
API routes, the middleware, the security settings, the deploy guard and the changelog.

From v0.5.0 on, the [GitHub release notes](https://github.com/efolusi/efolusi/releases) are the changelog, so `CHANGELOG.md` and the `version` in `package.json` stay at 0.5.0; `pnpm test` fails when the newest entry of the file is not the package version.

The browser tests run against the Worker preview, not `next start`: under the page CSP `next start` blocks the
inline scripts. Start the preview, then run the tests in a second shell with the address it prints:

```bash
pnpm preview
SITE_URL=http://localhost:8787 pnpm test:browser
```

One of them reads the labelled pictures: every letter and end dot of a label shows, the
words stay inside their chip and clear of the links, and on a phone the labels become the legend. Another reads the
dotted links of the diagrams at 1440, 900 and 390 px: each runs from an edge centre to another box, crosses no box,
and every link of a frame moves with one loop, rests within 5 seconds and stands still under reduced motion. The browser tests need
Google Chrome (or `CHROME_PATH`) and are not part of `pnpm test`. CI runs all of them on every pull request and on `main`.

Another browser test runs axe-core (WCAG 2.2 A and AA rules) on every page in both languages, light and dark, at 390 and
1280 px, and fails on a violation of serious or critical impact. It finds only part of the accessibility problems, so
a walk by keyboard and screen reader is still needed.

CI also weighs a first visit to every page of the built site (`node scripts/page-weight.mjs <site> --check`): the HTML and the
files it names, text as gzip, without fonts and icons. A page over its limit in `scripts/page-weight.json` fails.

Every browser test starts Chrome through `test/browser/chrome.js`, with scrollbars hidden by a launch flag. One of
them opens every page at 320, 390 and 430 px, with the menu shut and open, and fails on anything wider than the screen, and at 320 and 340 px on a heading word broken over two lines.

```bash
pnpm run check:links
```

Requests every product address with the product's llms.txt and agent skill, the own-product subdomains and the own-product links of the legal text on the live site. It passes on a 200 or a same-host redirect that ends in 200 and fails on anything else; the addresses that do not answer yet are listed in `scripts/check-product-links.mjs` and printed on every run. Run it after a deploy.

```bash
node scripts/check-search.mjs
```

Reads the live site as a search engine does: robots.txt, llms.txt, the icons, and every page of the sitemap (200, not noindex, title, description, canonical, hreflang, share picture, one h1, JSON-LD). `.github/workflows/site-checks.yml` runs both live checks once a week and can be run by hand before a release; the deploy does not run them.

Two scripts take pictures for a person's look before a merge, from a running preview. `.github/workflows/header-pictures.yml`
runs both on a pull request that touches those parts and keeps each set as an artifact:

```bash
node scripts/header-pictures.mjs <out-dir> after=http://localhost:8787 before=https://efolusi.com
node scripts/state-pictures.mjs <out-dir> http://localhost:8787
```

The first shows the header before and after; the second the error pages and the contact form with its errors, in both
languages, at 390 and 1280 px, light and dark.

`pnpm deploy` builds and deploys the Worker, see [Deployment](#deployment).

## Environment Variables

For local development, put the variables in `.env.local`, which is ignored by git. On the
Worker they are secrets of the `production` environment in GitHub, which the deploy
uploads with the Worker. Plain values
(`EFOLUSI_EXTERNAL_ORIGIN`, `TURNSTILE_SITE_KEY`) live in `vars` in `wrangler.jsonc`.

```bash
BREVO_API_KEY=
EMAIL_TO=
EMAIL_FROM=
TURNSTILE_SECRET_KEY=
BREVO_NEWSLETTER_LIST_ID=
BREVO_NEWSLETTER_TEMPLATE_ID_ID=
BREVO_NEWSLETTER_TEMPLATE_ID_EN=
BREVO_NEWSLETTER_REDIRECT_URL=
```

### Contact Form

The contact form posts to `app/api/contact/route.js` and delivers the message through the Brevo transactional email API.

Required variables:

- `BREVO_API_KEY`
- `EMAIL_TO`, the inbox that receives contact form messages: a bare address
- `EMAIL_FROM`, a sender address verified in Brevo: a bare address or `Name <address>`

The deploy stops when one of the two is not an email address, or its address holds a `=`, as a pasted settings line does
(`scripts/deploy-guard.mjs`). Brevo gets 8 seconds to
answer. A failed send is logged by kind: not configured, refused, no answer in time, or an exception. When a second try
cannot help (a missing setting, or a refusal other than 408 and 429), the route answers with the code `contact_closed`
and the form gives hi@efolusi.com instead of "try again".

### Security check (Cloudflare Turnstile)

Both forms are gated with Cloudflare Turnstile, checked on the server in `app/api/_lib/turnstile.js`.

- `TURNSTILE_SECRET_KEY`, a Worker secret. It is the roll-out switch: the check is on when it is set and off when it is not.
- `TURNSTILE_SITE_KEY`, public, in `vars` in `wrangler.jsonc`.

The contact page is prerendered, so it shows the site key the build got (`app/lib/page-settings.mjs`) and shows the widget only when it got one, which is only while the check is on; the widget's box is then in the first HTML, so the forms do not grow. The deploy works the key out before the build with the route's own function (`publicSiteKey()`, in `scripts/page-settings.mjs`) over the vars and secrets the Worker gets, and hands the build only the key, never the secret. The widget's token travels in the `X-Turnstile-Token` header and is checked once with Cloudflare for the action (`contact` or `newsletter`) and the hostname of `EFOLUSI_EXTERNAL_ORIGIN`. Answers: 403 `turnstile_failed` (no, wrong or spent token), 503 `turnstile_unavailable` (Cloudflare did not answer, or the setup is wrong). A secret without a site key, or without `EFOLUSI_EXTERNAL_ORIGIN`, refuses every request.

Turning it on: set the GitHub secret `TURNSTILE_SECRET_KEY` in the `production` environment and deploy; the deploy uploads it only when it is set. Turning it off: the upload is additive (`wrangler`'s `--secrets-file` never deletes a secret the file leaves out), so removing the GitHub secret does not turn the check off. Run `wrangler secret delete TURNSTILE_SECRET_KEY` on the Worker `efolusi`, then deploy. A deploy that leaves the secret on the Worker but not in GitHub builds a page without the widget in front of a route that asks for it; `scripts/check-forms.mjs` finds that after the deploy and the job rolls back.

Local development: leave `TURNSTILE_SECRET_KEY` unset, so the check is off and the forms work without a widget. A local build shows what `EFOLUSI_TURNSTILE_SITE_KEY` and `EFOLUSI_NEWSLETTER_OPEN` say (both off when unset); give them the values that fit the local secrets, as `node scripts/page-settings.mjs` prints them. Cloudflare's documented test secrets do not fit this server: they answer hostname `example.com` and no action, so the action and hostname checks refuse every request (403). Never put a real secret in a local file or a test; the tests use a fake siteverify.

The page CSP allows `https://challenges.cloudflare.com` in `script-src` and `frame-src` (`middleware.ts`).

### Newsletter

The newsletter form posts to `app/api/newsletter/route.js`, which asks Brevo's double opt-in endpoint (`POST /v3/contacts/doubleOptinConfirmation`, [documentation](https://developers.brevo.com/reference/createdoicontact)) to mail the person a confirmation link. The person is on the list only after opening it, and then lands on `/en/newsletter/confirmed` or `/id/newsletter/confirmed`. The route answers the same for a new address and one that is already a contact.

Four Worker secrets open the newsletter, all optional in the deploy. Until all four are set and valid the route answers 503 `newsletter_closed` without reading the body, and the contact page draws the field and the button disabled under "Coming soon". The route reads `readNewsletterConfig` in `app/api/_lib/newsletter.js` per request; the prerendered contact and privacy pages show the answer the deploy worked out with the same function before the build (`scripts/page-settings.mjs`), and `scripts/check-forms.mjs` checks after the deploy that the live route agrees, so the form is never live for a route that cannot work.

- `BREVO_NEWSLETTER_LIST_ID`, the id of the Brevo list the confirmed contacts join
- `BREVO_NEWSLETTER_TEMPLATE_ID_ID`, the id of the Indonesian double opt-in template; its body holds the tag `{{ params.DOIurl }}`
- `BREVO_NEWSLETTER_TEMPLATE_ID_EN`, the id of the English double opt-in template; same tag
- `BREVO_NEWSLETTER_REDIRECT_URL`, an https address on the host of `EFOLUSI_EXTERNAL_ORIGIN`, without a language, in production `https://efolusi.com/newsletter/confirmed`

Brevo's call takes one template and has no language field, so there is one mail per language. The form sends the language of the page it is shown in (`id` or `en`); the route sends that language's template and puts the language in front of the redirect path (`/id/newsletter/confirmed` or `/en/newsletter/confirmed`), so the person lands on the confirmed page in the language of the mail. The server accepts only `id` or `en` and falls back to the default language (`en`) for anything else; the request never carries a template id or an address.

`BREVO_API_KEY` is the same key as the contact form's.

## Project Structure

```text
app/
  api/
    _lib/guard.js         Shared endpoint protections (origin check, rate limit)
    _lib/turnstile.js     Turnstile check on the server (the gate of both forms)
    _lib/buyback.js       Reads the token page's figures from the BNB chain
    buyback/route.js      Read-only endpoint for those figures (GET)
    contact/route.js      Contact form endpoint (Brevo transactional email)
    newsletter/route.js   Newsletter signup endpoint (Brevo double opt-in), closed until its four settings exist
  [lang]/page.js, [lang]/products|about|security|contact/page.js
                          The five main pages, built from components/SiteParts.jsx and app/site.css
  [lang]/careers|brand|token/page.js, [lang]/newsletter/confirmed/page.js
                          The other pages, on the same parts plus app/rest.css
  privacy|terms|dpa|sla|aup|cookie|trust/page.js
                          The legal documents (components/LegalDocument.jsx): the base text in
                          dictionaries/legal-base-*.js, this site's parts in legal-en.js and legal-id.js
  components/             Header, footer, the page parts, the forms and the picture frames
  consent/                The consent bar that asks before analytics runs (docs/consent.md)
  sitemap.js, robots.txt/route.js, llms.txt/route.js, llms-full.txt/route.js
                          What search engines and AI agents read first
  markdown/[...path]/route.js
                          The Markdown copy of each sitemap page (lib/page-markdown.js)
  [lang]/error.js, global-error.js
                          The error pages: a page that broke, and a layout that broke
  chrome.css              Footer and buttons, on every page (the header is Meridian's SiteHeader, with its own styles)
  site.css                Every page but the header and footer
  rest.css                What the token, brand, careers, legal, 404 and newsletter pages add
  [lang]/layout.js        Metadata, JSON-LD, Meridian tokens, theme init
scripts/
  art/, build-art.mjs     The isometric pictures and the script that writes them
  page-settings.mjs       Before the build: the public Turnstile and newsletter answers
  csp-hashes.mjs          After the build: the CSP hashes of every prerendered page
  check-csp.mjs           Every page's CSP against its inline scripts, and every status
  rollback-target.mjs     Before the deploy: the version to roll back to
  check-forms.mjs         After the deploy: the contact page and its form routes agree
  check-search.mjs        Weekly: what search engines get from the live site
docs/
  legal-base.md           How a product site takes the base Terms and Privacy notice
public/
  efolusi/logo-owl.png    Site icon and brand asset
  og-image.png            Social share image
open-next.config.ts       OpenNext adapter config (prerendered pages served from assets)
wrangler.jsonc            Worker name, assets, vars and rate limit bindings
middleware.ts             Security headers and CSP
worker.js                 The Worker entry: OpenNext's worker, data-route URLs sent to the 404, Markdown for agents
```

## Endpoint protections

The two form endpoints (contact and newsletter) reject cross-origin POSTs, cap field lengths, check the Turnstile token
(see [Security check](#security-check-cloudflare-turnstile)), and rate limit per IP
(5 requests per minute, keyed by `CF-Connecting-IP`) using the Workers Rate Limiting
bindings `CONTACT_RATE_LIMIT` and `NEWSLETTER_RATE_LIMIT` from `wrangler.jsonc`, read in
`app/api/_lib/guard.js`. The contact form also carries a honeypot field; submissions that
fill it are silently dropped.

A failing limiter denies the request. Local development may explicitly opt into an unbound
limiter with `ALLOW_UNBOUND_RATE_LIMIT_IN_DEVELOPMENT=true`; production always ignores that
bypass.

## Content Updates

All user-facing copy is bilingual. The five main pages (home, products, about, security, contact), the header
and the footer take theirs from `app/dictionaries/site.mjs`, English and Indonesian side by side; the token,
brand, careers, legal, 404 and newsletter pages from `app/dictionaries/en.js` and `id.js`; the error pages from
`app/lib/error-copy.js`, which every page loads and so holds nothing else. Keep both languages in
step (`test/site-pages.test.jsx` checks the keys of `site.mjs`). The product list (id, name, mark, group, link)
is `PRODUCTS` in `site.mjs`. The release tag on each card is read from GitHub at build time, never written in the
source (`app/lib/latest-releases.mjs`): the newest stable release (`vX.Y.Z`), or the newest pre-release while there is
no stable one. The build sends `GITHUB_TOKEN` with that lookup when it is set (the workflows
give the run's own token; it goes only to api.github.com and is never inlined into the bundle); a local build without
it asks unauthenticated. A failed lookup logs each repo with its HTTP status and rate-limit headers or its error. With
`RELEASE_LOOKUP_REQUIRED=1`, which the deploy workflow and `pnpm run deploy` set, it stops the build instead of showing
"Coming soon" for a released product: every repo has a version or is listed in `UNRELEASED` (the products that may have none yet; one that has a release shows it); elsewhere it only warns. A
repo with no published release (drafts do not count) shows "Coming soon". For local pictures without a token,
`RELEASE_FIXTURE=test/fixtures/releases.json` supplies versions read from GitHub at the time the file states; the build
logs it and a deploy build refuses it. `scripts/deploy-guard.mjs` also refuses
to deploy any output built from a fixture; `pnpm run deploy` and the deploy workflow run it. Adding a product takes three steps:

1. One row in `PRODUCTS` and its copy under `p` in both languages of `app/dictionaries/site.mjs`.
2. Its repository in `releaseRepos` in `app/lib/latest-releases.mjs`, once it publishes releases (until then the
   card says "Coming soon").
3. Its 64 by 64 mark in `brand/logos/`, with its colours in `brand/logos/forms.json` and its four coloured forms
   from `python3 brand/logos/build.py forms` (`brand/logos/README.md`), then `node scripts/build-art.mjs`. The cards,
   rows and the brand page show its box form in its own colours. Serv has no colour form yet: its one-colour mark is
   the one file in `scripts/art/marks/`, shown on a plain tile. A product with no mark shows its Meridian icon and
   skips this step. Optional: a small form for sizes below 32 px, `<id>-small-light.svg`, `-small-dark.svg`,
   `-box-small-light.svg` and `-box-small-dark.svg`; every tile, chip and picture smaller than 32 px then shows it.

The pictures are isometric drawings made in code: `scripts/art/` holds the drawing kit and the scenes, and
`node scripts/build-art.mjs` writes them, with the product marks, to `app/lib/site-art.generated.js`. Run it after
a label of a picture changes; never edit the generated file. A link between two parts runs on the ground from the
centre of one part to the centre of the other, along the ground axes with one bend at most, painted under every part
(`a.link`); a label rises on a short upright leader from a free spot of its part's top (`a.label`, with `at` to keep
its end dot off a glyph). `test/art-lines.test.js` and `test/art.test.js` hold every picture to these rules; look at
each changed picture at 2x in both themes as well. The diagrams made of boxes (the products tree, the chains and the
building blocks of the home page, the lanes of the about page) mark their boxes with `data-link` and name their
`links` on `AnimFrame`; `components/Links.jsx` measures the boxes and draws one dotted path per link under them,
worked out in `app/lib/links.js` (`test/links.test.js`), again on every resize. The AI-answer-engine catalog is in
`app/llms.txt/route.js`; site metadata and JSON-LD in `app/[lang]/layout.js`, the records themselves in
`app/lib/structured-data.js`: the company and the holder on every page, the WebSite on home, a BreadcrumbList on
every inner page (`Crumbs` in `SiteParts.jsx`) and an FAQPage of the contact page's questions. Each sitemap URL
carries the day its content last changed, read from git at build time (`app/lib/page-dates.mjs` names the files of
each page); a page git cannot date gets no `lastmod`.

The one product list is `PRODUCTS` in `app/dictionaries/site.mjs`, with each product's copy, its
platforms and how it installs (`INSTALLS`) in the same file. The pages, llms.txt and the JSON-LD
are built from it; if a surface here disagrees with that list, this surface is wrong.

## AI agents

What an agent gets follows the design system's shared standard (`@efolusi/meridian/agent`), the same on every Efolusi site:

- `robots.txt` (`app/robots.txt/route.js`): on efolusi.com every crawler is let in, the AI crawlers by name, each with one
  `Content-Signal` line. Any other host keeps every crawler out.
- `llms.txt`: the company and its products, with each product's own llms.txt, its agent skill and how to install it
  (`agentFiles` and `installStep` in `site.mjs`). `llms-full.txt`: every English page in full.
- A Markdown copy of each page of the sitemap (`app/lib/agent-pages.js`), at its address with `.md` (`/en/about.md`) or at
  its own address when the request ranks `text/markdown` above `text/html` in `Accept`. The HTML names llms.txt and the
  copy in a `Link` header, the copy names its page as canonical, and both say `Vary: Accept`.

The copies are built with the site from the pages themselves (`app/lib/markdown.js`), so there is no second text to keep.
A client component cannot run there: it is read by its children, or by its stand-in in `app/lib/page-markdown.js`, and one
with neither stops the build. Live figures are not in a copy; it says where they are. `test/markdown-complete.test.jsx`
compares every text a page shows with its copy, and `test/browser/agent-files.e2e.js` asks the built Worker for each.

## Language

`middleware.ts` picks the language with the design system's rule (`chooseLanguage` from
`@efolusi/meridian/lang`), the same on every Efolusi site:

1. the cookie `lang`, the language the reader chose before;
2. the browser's language (`Accept-Language`, q-values honoured);
3. the country Cloudflare puts in `cf-ipcountry` (`ID` gives Indonesian);
4. English.

`/` is only the picker: it answers with a `307` to `/en` or `/id` and `Cache-Control: private, no-store`,
so no shared cache keeps a guess. An old page address without a language (`/about`,
`/newsletter/confirmed`) answers a permanent `308` to the same page under `/en`, with its query; an
address that names no page gets the 404. `/en/…` and `/id/…` are never redirected, and no answer of the
site carries `Set-Cookie`. The page's own script (`app/components/RememberLanguage.jsx`) writes the
cookie with `languageCookie` from `@efolusi/meridian/lang` (one year, `Path=/`, `SameSite=Lax`,
`Secure`), so the language switch, a plain link to the same page in the other language, is
remembered, and a reader who opened `/en` gets `/en` from `/` next time. Each page names `/` as its
hreflang `x-default`. `middleware.test.js` holds each step, each kind of address and the cache
headers; `test/hreflang.test.jsx` the `x-default` of every page; `test/browser/language.e2e.js` the
cookie in a real browser.

## Deployment

The site runs as the Cloudflare Worker `efolusi`, built with OpenNext, on the custom
domains `efolusi.com` and `www.efolusi.com`. Every page under `/en` and `/id` is prerendered
at build time and served from the Worker's static assets, the 404 of each language among them
(`app/[lang]/not-found/page.js`): middleware rewrites a URL no page claims to the 404 of the
reader's language (the path, then the language rule below) with status 404. Only
an unknown path under `/api/`, `/_next/static/` or `/_next/image` reaches
`app/global-not-found.js`, which is prerendered too. The Worker's entry, `worker.js`, runs
OpenNext's worker behind two steps. A page with a Markdown copy answers with it when the
request asks for one, and says so in its headers (`app/_lib/agent-answer.js`, see
[AI agents](#ai-agents)). A URL of one of Next's data routes (`/en.rsc`,
`/_next/data/...`), which Next would otherwise show to middleware as `/en`, is served as an
unknown path and gets the 404 (`app/_lib/data-paths.js`).

A page that breaks in the browser shows `app/[lang]/error.js`: the layout of the 404 with "Try
again", which loads the page anew. When the header or the footer is what broke, or the full
form cannot load, a plain form without them takes its place, and a fault in the layout around
the pages gets that plain form from `app/global-error.js`. None of them says anything about the
fault.

A page that reads a request header,
a cookie or `connection()` in its render stops being prerendered, and a render costs more CPU
than the 10 ms per request of the Workers Free plan (Error 1102), so
`test/prerender-guard.test.js` keeps them out of the render path.

The page CSP (`middleware.ts`) names each inline script a page may run. A prerendered page
lists the sha256 of each of its inline scripts: `scripts/csp-hashes.mjs` reads the built
pages after `opennextjs-cloudflare build` and writes the hashes into the built middleware,
and stops the deploy when a page was not prerendered. Anything else that passes middleware
(the metadata routes, `next dev`) gets a fresh nonce. `scripts/check-csp.mjs` reads every
page and 404 of a running site and fails when its CSP does not allow one of its inline
scripts or a status is wrong; run it against a local preview with
`node scripts/check-csp.mjs http://localhost:8787`.

Production deploys only from a `v*` tag on `main`. `.github/workflows/deploy.yml` runs on
the tag push, or by hand on a tag, on a GitHub-hosted runner. It
refuses a commit that is not on `main`, runs the tests, works out the two public page
settings (`scripts/page-settings.mjs`), builds, writes the CSP hashes, serves the build on
the runner and runs `scripts/check-csp.mjs` on it before any traffic moves, notes the
version that serves now (`scripts/rollback-target.mjs`), and deploys with
the `CLOUDFLARE_API_TOKEN` secret and `CLOUDFLARE_ACCOUNT_ID` variable of the
`production` environment, which only `v*` tags may deploy to. `wrangler.jsonc` names that
account too (`account_id`), and wrangler takes it before the variable, so no wrangler command
has to ask which account to use. The same environment holds
the Worker secrets `BREVO_API_KEY`, `EMAIL_FROM` and `EMAIL_TO`; the deploy
stops when one is missing, and `scripts/deploy-guard.mjs` stops it when one of the two
addresses is not an email address (it names the setting, never the value). `TURNSTILE_SECRET_KEY` and the four `BREVO_NEWSLETTER_*` secrets are optional and are uploaded only when set
(see [Security check](#security-check-cloudflare-turnstile) and [Newsletter](#newsletter)); removing it from GitHub does not remove it from the Worker.

Every change lands through a pull request into the protected `main` branch.

## Releasing

1. Write the release notes in a file of their own, with a line that starts with `Rollback:`
   and names the previous tag. `CHANGELOG.md` is not updated per release.
2. When the changes are on `main` and its CI is green, a repository admin runs
   the [2ndBrain](https://github.com/sgnd/2ndBrain) kit's `release.sh` in a checkout of this
   repository: `sh <kit>/starter/tools/release.sh vX.Y.Z <notes file>`. It tags the head of
   `main`, pushes the tag and publishes the GitHub release, titled `vX.Y.Z` alone, with the
   notes. The ruleset "Protect release tags" lets only admins create, move or delete a `v*` tag,
   so the push prints `Bypassed rule violations for refs/tags/vX.Y.Z`: that is the admin bypass
   the rule allows, not an error. A tag pushed with a workflow token would not start the deploy.
3. The tag push starts `deploy.yml`. After the deploy, `scripts/live-check.mjs` reads `/en`,
   `/id`, `/en/token` and `/en/products` until each answers 200 with the tagged commit in
   `<meta name="release">`, the products page shows a version, not "Coming soon", on Komando and Cops, and `/healthz`
   answers `{"ok":true,"release":"<commit>"}` with that commit, for up to two minutes; `scripts/check-csp.mjs` reads every live
   page; `scripts/check-forms.mjs` checks that the contact page and its form routes agree.
   When one of them fails, or the run is cancelled once the deploy step has started, the job runs
   `wrangler rollback` to the version that served before the deploy, then fails. Cancel once: a
   second cancel stops the rollback too.

A failed check after the deploy rolls back by itself. To roll back a release that passed its
checks, run the deploy workflow by hand on the previous tag.

## Notes

- Node.js is pinned to `26.13.1` in `.nvmrc`, `package.json`, and CI.
- `.env.local`, `.next`, `.open-next`, `.wrangler` and `node_modules` are intentionally ignored.

## License

Efolusi Reference License, see [LICENSE](LICENSE). You may read the code and run the site on your own machine; you may not copy the site, or a substantial part of it, into another site, template, theme or product. One exception: repositories owned by PT Efolusi Dunia Teknologi may carry and adapt a copy of the legal base files, which stays under this license; whoever receives such a repository may keep the copies unchanged in it and its forks, and nowhere else ([docs/legal-base.md](docs/legal-base.md)). The Efolusi name, logo and text are not part of the grant. Meridian and the `@efolusi/meridian` package stay under the Apache License 2.0.
