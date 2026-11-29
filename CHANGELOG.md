# Changelog

## v0.0.23 - 2026-11-29

Semver level: PATCH.

The site links its products on their efolusi.com subdomains. The old addresses toolips.xyz, cuwan.xyz and kongkow.xyz answered 526 and zoyya.xyz did not answer; the home page linked three of them.

- **Product addresses are the efolusi.com subdomains.** toolips, cuwan, kongkow and zoyya move to `https://<id>.efolusi.com` in the product list, the home page tiles, the case cards (en and id), `llms.txt`, the Organization JSON-LD and 16 lines of the legal text (8 per language). The wording of the legal text is unchanged, only the host. There was no mail address on an old domain.
- **One place for the addresses: `app/lib/products.js`.** The tiles, the case cards, `llms.txt` and the JSON-LD read from it. `test/product-addresses.test.js` fails when a file writes a product address of its own, when a product address is not `https://<id>.efolusi.com` (glamor and design-tokens: their repository), or when any text names a host of ours outside the allow-list.
- **`pnpm run check:links` requests every product address and every own-product link of the legal text on the live site.** It passes on a 200 or a same-host redirect that ends in a 200 and fails on anything else. The addresses that do not answer today (zoyya, relay, loop, runa and sanctum have no DNS record; `cuwan.efolusi.com/risk` answers 404) are listed in the script and printed on every run. It reads the live site, so it is not part of `pnpm test`: run it after a deploy.
- **What the owner still decides.** The legal text links ZOYYA's terms, privacy and refund pages and Cuwan's risk disclosure at addresses that do not answer yet.
