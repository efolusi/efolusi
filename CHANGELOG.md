# Changelog

From v0.5.0 on, the [GitHub release notes](https://github.com/efolusi/efolusi/releases) are the changelog.

## v0.5.0 - 2026-12-24

**Legal text without internal notes, drafts out of search, product facts from the repositories**

The terms and the privacy notice lose two internal notes, say the Komando apps are coming soon, and no longer link the four Efolusi Pay drafts, which leave the sitemap and search. The products page says how each command line installs and which systems it runs on, and every page carries the company record that all Efolusi sites share.

Semver level: MINOR.

### ✨ New

- **Install lines:** Trady and Kongkow install with Homebrew, Scoop or the install script, Toolips with Scoop, Cuwan with Homebrew; the products page and llms.txt take the line from one list.
- **Search:** Every page carries the Organization record with the shared `@id` `https://efolusi.com/#organization` and a Person record for the holder of the open-source command lines; each of the 13 products is a brand of its holder. The home page adds a WebSite record. The main pages have descriptions of 110 to 160 characters.
- **llms.txt:** Each product line says who makes it: the open-source command lines are made and published by their author, the app and the design systems by the company.

### 🐛 Fixes

- **Legal text:** The two internal notes in the Efolusi Pay parts of the terms and the privacy notice are removed; the Komando apps sentence says the apps are coming soon and that the terms will cover them when they are released; the five links to the draft DPA, AUP and cookie policy are plain words. The version stays 2026-12-21; the "Last updated" date is 24 December 2026.
- **Draft documents:** The DPA, SLA, acceptable use policy and cookie policy of Efolusi Pay carry noindex, leave the sitemap and llms.txt, and are linked from no page. On the security page they keep their place, marked "Coming soon".
- **Trust page on a phone:** Under 560 px the sub-processor table shows each row as a block, so no column is off screen.
- **Product facts:** Trady cuts long recordings into captioned clips; Kongkow names the four places it publishes to; Toolips adds checksums and web checks; Trady, Kongkow and Toolips run on macOS, Linux and Windows, Cuwan on macOS and Linux, zoyya on Linux, with blocking, macOS and Windows coming soon. What each product does not do yet says "coming soon".
- **Token page:** The utility heading agrees with its lead: utility is documented when it ships.
- **Home on a tall window:** The hero fills the first screen up to 780 px, so the heading no longer starts halfway down a tall window.
- **llms.txt:** Speaks as the company.
- **Docs:** The README points at the one product list, CONTRIBUTING uses pnpm, and this changelog has the entries from v0.4.0 on.

### Checks

On the branch: the unit tests, the production build, the OpenNext build with the CSP hash step, the CSP and form checks on a local preview, and a walk of the main pages at 390 and 1440 px in light and dark, in English and Indonesian, with the browser console open.

### Rollback

Run the deploy workflow on the tag `v0.4.6`; the previous pages come back. Nothing stored on this site changes.

## v0.4.6 - 2026-12-23

**Every page built ahead of time, and deploy checks that wait for the new release**

Carries everything of the withdrawn v0.4.5. The checks after a deploy wait until the new release answers, and the pictures have no play and pause button any more.

Semver level: PATCH.

### 🐛 Fixes

- **Deploy checks:** The checks after a deploy wait until the new release answers, so a request still served by the release before no longer fails them; the deploy rolls back by itself also when the deploy step fails.
- **Pictures:** No play and pause button: each picture comes to rest on its finished frame and plays again on hover, focus or scrolling back. With reduced motion it shows the finished frame.
- **Header:** The menu starts next to the logo.

### Checks

Written after the release from its release notes; the checks that ran are in its pull request.

### Rollback

Run the deploy workflow on the tag `v0.4.4`. v0.4.5 was withdrawn and never stayed live.

## v0.4.5 - 2026-12-23

**Withdrawn: every page built ahead of time**

Withdrawn, never stayed live: the deploy check found one address answering an error and rolled back to v0.4.4 by itself. v0.4.6 carries everything it had.

Semver level: PATCH.

### 🐛 Fixes

- **Pages:** Every page, including contact, the privacy notice and the not-found pages, is built ahead of time; the content security policy lists each page's own scripts by hash.
- **Addresses ending in .rsc:** They answer not found instead of an error.
- **Deploy:** The policy is checked on a local preview first, the live site and the forms after the deploy, with a rollback when a check fails.
- **Company copy:** About, home and careers describe the company as it is today; the security and home pages name the products that sign their checksums; the brand page names the site's licence correctly.

### Checks

Written after the release from its release notes; the checks that ran are in its pull request.

### Rollback

It rolled back to v0.4.4 by itself.

## v0.4.4 - 2026-12-23

**Pages built ahead of time, with the CSP by hash**

Pages are built ahead of time and served without a render on each request, so each request costs the server a fraction of what it did. It carries everything of the withdrawn v0.4.3.

Semver level: PATCH.

### 🐛 Fixes

- **Pages:** Served without a render on each request. The content security policy lists each page's own scripts by hash and is as strict as before.
- **Pictures:** Redrawn, as in v0.4.3.
- **About and contact:** The company is in Serang, Indonesia, and works online.
- **Design system:** Meridian 2.18.0; buttons show the same focus ring as links.

### Checks

Written after the release from its release notes; the checks that ran are in its pull request.

### Rollback

Run the deploy workflow on the tag `v0.4.2`. v0.4.3 was withdrawn the same day.

## v0.4.3 - 2026-12-23

**Withdrawn: every picture redrawn**

Withdrawn and rolled back the same day after Worker resource errors. v0.4.4 carries everything it had.

Semver level: PATCH.

### 🐛 Fixes

- **Pictures:** Each link lies on the ground and runs from one part to the next, under the parts; every label stands clear with its own leader; the phone legends follow the order of the parts.
- **About and contact:** The company is in Serang, Indonesia, and works online.
- **Design system:** Meridian 2.18.0.

### Checks

Written after the release from its release notes; the checks that ran are in its pull request.

### Rollback

It was rolled back to v0.4.2.

## v0.4.2 - 2026-12-23

**The Efolusi Pay sub-processors, and the footer's legal column**

The trust page names the three services that process data for Efolusi Pay and where. The footer lists only the privacy notice and the terms.

Semver level: PATCH.

### 🐛 Fixes

- **Trust page:** Contabo (Germany), Cloudflare (worldwide network, backups in Europe) and Resend (United States).
- **Footer:** Only the privacy notice and the terms; the Efolusi Pay documents are on the security page.
- **Indonesian legal text:** Clearer sentences where a missing comma allowed a second reading. No change of meaning; the version stays 2026-12-21.
- **Legal dates:** A legal page shows the later of the shared base date and its own part's date.
- **Web Analytics:** The privacy notice says exactly what it records; the security page says it runs with no cookies and no tracking from one site to another.

### Checks

Written after the release from its release notes; the checks that ran are in its pull request.

### Rollback

Run the deploy workflow on the tag `v0.4.1`.

## v0.4.1 - 2026-12-23

**No open roles, said plainly**

The careers page no longer lists roles. It says no role is open and invites people who like how we work to say hello.

Semver level: PATCH.

### 🐛 Fixes

- **Careers:** The home page, the about page, the contact questions and llms.txt say the same.
- **Careers picture:** Its desks are labelled Code, AI and Design.

### Checks

Written after the release from its release notes; the checks that ran are in its pull request.

### Rollback

Run the deploy workflow on the tag `v0.4.0`.

## v0.4.0 - 2026-12-23

**The remaining pages in the redesigned system**

Token, brand, careers, the seven legal pages, the newsletter confirmation and both 404 pages use the redesigned system, in English and Indonesian. Versions go on from v0.4.0.

Semver level: PATCH.

### ✨ New

- **Pages:** The legal text is unchanged, word for word, and every legal anchor still works.
- **Speed:** On a phone the largest paint arrives in 1.1 to 1.7 seconds (3.5 to 4.8 seconds before).

### 🐛 Fixes

- **Pictures:** The token, careers, newsletter and 404 pictures were redrawn so no line runs behind a box; the primary button is flat.
- **Dependencies:** A dependency of a dependency (es-toolkit) moves to a patched version.

### Checks

Written after the release from its release notes; the checks that ran are in its pull request.

### Rollback

Run the deploy workflow on the tag `v0.0.38`.

## v0.0.38 - 2026-12-22

**efolusi.com is redesigned**

The site has new home, products, about, security and contact pages in English and Indonesian, built from the approved design. Every product shows with its newest release or "Coming soon", and a product with a site links to it. The token, brand, careers and legal pages keep their content in the new header and footer.

Semver level: PATCH.

### ✨ New

- **Pages:** Home, products, about, security and contact, each in both languages, at phone, tablet and desktop widths, in light and dark.
- **Products:** The products page lists every product by group; the home page shows the two product lines (security and operations, content). Release tags are read when the site is built.
- **Pictures and motion:** Drawn scenes for each product line, a statement that lights as you read, and quiet hover and press states. Every picture that moves has a pause button, and nothing moves when your system asks for reduced motion.
- **Security:** A security page on how to report a flaw, and a trust section on the home page that shows the published security.txt as it is served.
- **llms.txt:** Lists every product and page of today.
- **Accessibility:** The copy button of the token address tells screen readers that it copied.
- **Design system:** The site uses Meridian 2.16.0.

### 🐛 Fixes

- **Old addresses:** The portfolio page moved to the products page; its old addresses redirect there.
- **Contrast:** The italic word on the cream band of the token, brand and careers pages is readable.
- **Release tags:** A second build within an hour no longer shows every product as "Coming soon".
- **zoyya:** Its card names the systems it runs on: macOS, Linux and Windows.

### Checks

On the release branch, whose content the tag carries: CI ran the unit tests and the production build. Before the merge, the redesign was walked page by page at 1440, 820 and 390 px by keyboard and with reduced motion, compared against the approved renders, and checked for accessibility with no violations.

### Rollback

Run the deploy workflow on the tag `v0.0.37`; the previous pages come back. Nothing stored on this site changes.

## v0.0.37 - 2026-12-21

**The Terms of service and the Privacy notice are now version 2026-12-21**

The legal pages name who holds the open-source command lines, the product names and the apps and services, which court hears a dispute that is not a consumer dispute, where the account service runs and how long its web server keeps access logs. The home and portfolio pages no longer say that every product shares one account and billing.

Semver level: PATCH.

### ✨ New

- **Who holds what:** The open-source command lines are published by their author, who holds the copyright; the apps, the online services and the websites are made by PT Efolusi Dunia Teknologi, which uses the command lines with his permission. The names of the command lines and of the products built on them are his; the Efolusi name, the owl mark, the names of the design systems and of app-only products are the company's. No name is claimed as a registered mark.
- **Disputes and liability:** A dispute that is not a consumer dispute goes to the district court of the company's registered seat; consumer law and its dispute channels stay untouched. The limit of liability is the greater of the amount paid in the last 12 months and USD 100.
- **Hosting and logs:** The account service runs on a server at Contabo in Germany, with a second copy of its backups stored with Cloudflare in Europe. Its web server keeps access logs, with IP addresses, for 14 days.
- **Web Analytics:** The Privacy notice says Cloudflare Web Analytics runs on efolusi.com and sets no cookie.
- **Security reports:** Security issues are reported to security@efolusi.com, in the legal pages and in `SECURITY.md`.
- **For product sites:** `LICENSE` lets repositories of PT Efolusi Dunia Teknologi carry the legal base files, and `docs/legal-base.md` gives the header and the README sentence a copy carries.

### 🐛 Fixes

- **Shared account and billing:** The home and portfolio pages said every product uses one Efolusi account and Efolusi Pay; none does today. They now say each of the four jobs is an open-source command line that runs on your own machine.

### Checks

On the release branch, whose content the tag carries: CI ran the unit tests, the production audit and the production build. The four legal pages are looked at after the deploy, in both languages, before my.efolusi.com asks accounts to accept version 2026-12-21.

### Rollback

Run the deploy workflow on the tag `v0.0.36`; the two pages then show version 2026-12-20 again. Nothing stored on this site changes. Once my.efolusi.com asks accounts to accept 2026-12-21, fix forward instead.

## v0.0.36 - 2026-12-20

**The Terms of service and the Privacy notice are now version 2026-12-20**

Both pages start with a base text written for every Efolusi product, followed by the parts for efolusi.com, the Efolusi account, Komando and Efolusi Pay, and in the Terms the $EFO token. Their top line now reads Version 2026-12-20, last updated 20 December 2026, where it read Version 2026-10-16, last updated 4 December 2026.

Semver level: PATCH.

### ✨ New

- **One base text:** In English and Indonesian, the base adds sections on software that runs on your device, open-source licences, services of other companies, the legal basis for each use of personal data, and transfers to other countries. The section on AI output now covers the output of every product, and your rights name the GDPR beside Indonesian law.
- **Until you accept:** The Terms now say that, until you accept a new version on your account page, the version you accepted before keeps applying to your account.
- **For product sites:** `docs/legal-base.md` says how a product site takes the base text at a commit and adds its own part.

### 🐛 Fixes

- **What the texts cover:** The platform payments and refunds section, the Komando monitors and the description of the old Kongkow service are gone; they described things the products do not do today. Kongkow's own terms and privacy notice are linked instead. The refund rules of Efolusi Pay stay, in its own section.
- **Cookies:** The Privacy notice lists each cookie that efolusi.com and my.efolusi.com set and how long it lasts, including the theme cookie `efolusi_theme`.
- **Account details:** Deleting an account that has no password needs a sign-in from the last five minutes, and the records of a linked wallet's EFO balance are deleted after 120 days, as the account service does.
- **Names:** The footer links read "Terms of service" and "Ketentuan layanan" instead of "Platform terms" and "Ketentuan platform". `llms.txt` describes the two pages the same way.
- **Licence:** The README, `package.json` and the Terms called this site's code MIT. The README now names the Efolusi Reference License in `LICENSE`, `package.json` points to that file, and the Terms no longer call the code MIT.

### Checks

On the release branch, whose content the tag carries: 892 unit tests, the production audit and the production build passed, and the built Worker, run locally, served the four legal pages with Version 2026-12-20 and the new footer names. CI passed on main for the legal text change. One test fails when a cookie this site or Meridian sets is missing from the cookie section in either language; another fails when the English and Indonesian texts of a section hold different numbers, links or names. The deploy's live check reads the release marker on `/en`, `/id` and `/en/token`.

### Rollback

Run the deploy workflow on the tag `v0.0.35`; the two pages then show version 2026-10-16 again. Nothing stored on this site changes. Once my.efolusi.com asks accounts to accept 2026-12-20, fix forward instead: a rollback would leave accepted versions that the site no longer shows.

## v0.0.35 - 2026-12-19

**The product cards and the legal links say what is true today**

Two product cards called the newest release a first release, and the link to Cuwan's risk page in the Terms led to a page that is not there. Both are corrected, and this build reads the newest release of every product again.

Semver level: PATCH.

### 🐛 Fixes

- **Product cards:** The Toolips and Trady cards say "release" instead of "first release", like the Komando and Kongkow cards. Toolips has had several releases.
- **Cuwan risk link:** The Terms link Cuwan's risk page in the reader's language (`/en/risk`, `/id/risk`). The old link answered 404.
- **Release numbers:** The cards and `llms.txt` read each product's newest release when the site is built. The last build was on 2026-12-08, so they showed older numbers.
- **Link check:** The list of links known to be down is empty; every own-product address answers.
- **Dependencies:** semver is at 7.8.6 or newer, which clears GHSA-rfgr-cjwv-66j6 in the production audit.

### Checks

The unit tests, the production audit and the production build in CI on both pull requests. The link check against the live sites: 23 addresses, none failing. After the deploy the release marker and the product cards were read on the live pages.

### Rollback

Run the deploy workflow on the tag `v0.0.34`. Nothing stored changes with this release.

## v0.0.34 - 2026-12-08

**The heavy pages load less than half the JavaScript, and buttons answer your touch**

The about, brand, careers and token pages no longer carry the whole design system to the browser, and the site moves to Meridian 2.12.0: presses, loading buttons and page changes now move.

Semver level: PATCH.

### ✨ New

- **Lighter pages:** The about, brand, careers and token pages load about 660 KB of JavaScript instead of 1.58 MB (about 200 KB instead of 437 KB compressed). Next now imports each design-system component from its own file instead of the whole library.
- **Motion:** An accordion row or a tag fills when pressed, and a full page change fades over 200 ms. People who ask their system for reduced motion get a shorter fade.
- **Busy buttons:** The contact and newsletter buttons show their spinner only when sending takes longer than 300 ms, keep it at least 500 ms, and ignore a second press within 300 ms.

### Checks

828 unit tests, the production build, the Worker started locally with eight pages read, and a deploy dry run. The busy buttons were pictured before and after in light and dark with the form request held. After the deploy the release marker was read on four live pages.

### Rollback

Run the deploy workflow on the tag `v0.0.33`. Nothing stored changes with this release.

## v0.0.33 - 2026-12-04

**What the site says about komando matches what komando does today**

Three texts described komando's password vault and apps as they were planned, not as they are. They now say what is true.

Semver level: PATCH.

### 🐛 Fixes

- **`llms.txt` and the Komando card:** The vault keeps passwords encrypted and no komando command shows one to an AI agent; the apps for Mac, iPhone and iPad are built and in testing.
- **Terms:** The Komando section says the same, and the Terms are dated 4 December 2026.
- **Privacy notice:** Copies of an account stay in backups for up to 30 days, not 14. The backups themselves did not change.

### Checks

The legal, privacy and product-link tests, then the deploy workflow on the tag: the whole unit suite and the build in the job, then the deploy (run 47312787389, passed).

### Rollback

Run the deploy workflow on the tag `v0.0.32`. Text only; nothing stored changes.

## v0.0.32 - 2026-12-03

**The privacy notice says what is true whether the newsletter is open or closed**

The notice now reads the same setting as the newsletter form, so it never describes a sign-up that is not running.

Semver level: PATCH.

### 🐛 Fixes

- **Privacy notice:** While the newsletter is closed, the notice says the form takes no sign-ups and stores nothing; once it opens, it describes the double opt-in. The Indonesian wording uses the same word for the newsletter everywhere.

### Checks

The deploy workflow on the tag: the whole unit suite and the build in the job, then the deploy (run 47037363822, passed).

### Rollback

Run the deploy workflow on the tag `v0.0.31`. Text only; nothing stored changes.

## v0.0.31 - 2026-12-03

**One confirmation mail per language, and Meridian 2.11.0**

Someone who signs up in Indonesian gets the confirmation mail in Indonesian, and in English otherwise.

Semver level: PATCH.

### ✨ New

- **Newsletter mail in two languages:** One Brevo template for Indonesian and one for English. The newsletter opens only when the list, both templates and the return address are set.
- **Meridian 2.11.0:** Exact pin. The site keeps its own header, so nothing visible changes.

### Checks

The deploy workflow on the tag: the whole unit suite and the build in the job, then the deploy (run 47032482817, passed).

### Rollback

Run the deploy workflow on the tag `v0.0.30`. Nothing stored changes.

## v0.0.30 - 2026-12-03

**The newsletter signs people up by double opt-in**

The newsletter form asks Brevo for a confirmation mail; an address joins the list only after its owner clicks the link in it.

Semver level: PATCH.

### ✨ New

- **Double opt-in:** The form sends the address to Brevo's double opt-in endpoint. The form shows only while every setting it needs is present; otherwise the home page says one sentence and the route answers 503.

### 🐛 Fixes

- **Contact form log:** When a message cannot be sent, the log says why in a short code.

### Checks

The deploy workflow on the tag: the whole unit suite and the build in the job, then the deploy (run 47018803280, passed).

### Rollback

Run the deploy workflow on the tag `v0.0.29`. Nothing stored changes.

## v0.0.29 - 2026-12-02

**The phone menu lies over the page, and the product cards share one colour scale**

Opening the menu on a phone no longer pushes the page down, and the eight product cards read as one family.

Semver level: PATCH.

### 🐛 Fixes

- **Phone menu:** The open menu hangs from the bar over a scrim and moves nothing. Escape, a tap outside, the close button or a link closes it, and focus goes back to the menu button.
- **Product cards:** One copper-to-brown scale of eight design-system tokens, lightest to deepest in portfolio order, in light and dark.

### Checks

The deploy workflow on the tag: the whole unit suite and the build in the job, then the deploy (run 46953243929, passed).

### Rollback

Run the deploy workflow on the tag `v0.0.28`. Nothing stored changes.

## v0.0.28 - 2026-12-02

**The legal pages name only products that exist, and Meridian 2.10.0**

The Terms and the privacy notice named four products that are not on the site. They are gone, in English and Indonesian.

Semver level: PATCH.

### 🐛 Fixes

- **Legal pages:** Relay, Loop, Runa and Sanctum are removed from both documents. The payment service is "Efolusi Pay" wherever it is named, and the company is "PT Efolusi Dunia Teknologi" without a dot.
- **Meridian 2.10.0:** Exact pin. No page text, route or setting changes.

### Checks

The deploy workflow on the tag: the whole unit suite and the build in the job, then the deploy (run 46846989577, passed).

### Rollback

Run the deploy workflow on the tag `v0.0.27`. Text only; nothing stored changes.

## v0.0.27 - 2026-12-02

**A human check on the forms, and dependency updates for published advisories**

The contact and newsletter forms ask Cloudflare Turnstile whether a person is sending, and the server checks the answer.

Semver level: PATCH.

### ✨ New

- **Turnstile:** Both form routes check a Turnstile token after the same-origin and rate-limit checks and before reading the message. A token works once and must name its form. The check box is in the first HTML, so the forms do not grow when it loads.
- **Privacy notice:** It says what Efolusi receives when someone signs in with Google or GitHub, and that a provider can be disconnected.

### 🐛 Fixes

- **Dependencies:** next 15.5.29 and the OpenNext adapter 1.20.19 for published advisories, and CI now stops on a new advisory against a production dependency.

### Checks

The deploy workflow on the tag: the whole unit suite and the build in the job, then the deploy (run 46803840112, passed).

### Rollback

Run the deploy workflow on the tag `v0.0.26`. Nothing stored changes.

## v0.0.26 - 2026-11-29

Semver level: PATCH.

Meridian moves to 2.8.1.

- **Meridian is exactly 2.8.1** (from 2.7.2). 2.7.3 changed demo content only. 2.8.0 moved the rules of the shared 404 page into an opt-in file; this site draws its own 404 and loads none of them. 2.8.1 stops components overflowing on a 320 px screen with long values. No other dependency changes.
- **Looked at.** The 404 page in light and dark at 1280 and 320 px on 2.8.0: nothing overflows.

## v0.0.25 - 2026-11-29

Semver level: PATCH.

The site publishes a security.txt, and Meridian moves to 2.7.2.

- **`/.well-known/security.txt` (RFC 9116).** One `Contact: mailto:security@efolusi.com`, `Expires: 2027-11-29T00:00:00.000Z`, `Preferred-Languages: id, en` and the `Canonical` address. No second contact, no policy or hiring line. It is a file in `public/`, which the middleware already lets through without a locale.
- **Meridian is exactly 2.7.2.** No other dependency changes.
- **Tests.** `test/security-txt.test.js` checks that the file exists, is not rewritten by the middleware, has only the agreed fields, and fails when `Expires` is less than 60 days away. Renew `Expires` before that (gaps row EF76).

## v0.0.24 - 2026-11-29

Semver level: PATCH.

The call-to-action links are drawn by Meridian's own link button, so the site keeps no copy of the button classes or the arrow bubble.

- **`CtaLink` gives its link to Meridian's `<Button asChild>` (Meridian 2.7.0).** The classes (`ef-btn`, variant, `xl`, `pill`, `bubble`) and the arrow bubble come from Meridian; `app/components/CtaLink.jsx` writes none of them. The markup of the 13 buttons on the home page, the 404 and the token, about, brand and careers pages is the same as in v0.0.23. A router link (`as={Link}`) keeps its own `href` and props.
- **A blocked `CtaLink` leaves the tab order.** `disabled` and `loading` go to the Button: the link says `aria-disabled="true"`, has `tabindex="-1"` and swallows the click. No `CtaLink` on the site is disabled today.
- **Tests.** `test/cta-link.test.jsx` compares `CtaLink` with `<Button href>` (the Meridian side is a link, so its tag is `a`, not `button`), and adds three: `CtaLink` uses `<Button asChild>` and writes no bubble markup, a router link keeps its `href` and gets the classes and bubble, and a disabled link is `aria-disabled` and out of the tab order.

## v0.0.23 - 2026-11-29

Semver level: PATCH.

The site links its products on their efolusi.com subdomains. The old addresses toolips.xyz, cuwan.xyz and kongkow.xyz answered 526 and zoyya.xyz did not answer; the home page linked three of them.

- **Product addresses are the efolusi.com subdomains.** toolips, cuwan, kongkow and zoyya move to `https://<id>.efolusi.com` in the product list, the home page tiles, the case cards (en and id), `llms.txt`, the Organization JSON-LD and 16 lines of the legal text (8 per language). The wording of the legal text is unchanged, only the host. There was no mail address on an old domain.
- **One place for the addresses: `app/lib/products.js`.** The tiles, the case cards, `llms.txt` and the JSON-LD read from it. `test/product-addresses.test.js` fails when a file writes a product address of its own, when a product address is not `https://<id>.efolusi.com` (glamor and design-tokens: their repository), or when any text names a host of ours outside the allow-list.
- **`pnpm run check:links` requests every product address and every own-product link of the legal text on the live site.** It passes on a 200 or a same-host redirect that ends in a 200 and fails on anything else. The addresses that do not answer today (zoyya, relay, loop, runa and sanctum have no DNS record; `cuwan.efolusi.com/risk` answers 404) are listed in the script and printed on every run. It reads the live site, so it is not part of `pnpm test`: run it after a deploy.
- **What the owner still decides.** The legal text links ZOYYA's terms, privacy and refund pages and Cuwan's risk disclosure at addresses that do not answer yet.
