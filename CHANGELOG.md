# Changelog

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
