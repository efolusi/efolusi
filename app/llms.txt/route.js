/* llms.txt: a plain-text brief for AI answer engines, so what they say about
   Efolusi comes from us rather than from guesswork. */
import { productById, releases, withRelease } from '../lib/products.js';

const BODY = `# Efolusi

> Efolusi (PT Efolusi Dunia Teknologi) is a software studio based in Indonesia.
> We build and validate software products, open-source projects, and internal
> infrastructure. Product status varies and is stated explicitly below.

## Company
- Legal entity: PT Efolusi Dunia Teknologi
- Trade name: Efolusi
- Headquarters: Indonesia, distributed team
- Website: https://efolusi.com
- Email: hi@efolusi.com
- Open source: https://github.com/efolusi
- Founder & CEO: Sugeng Agung Suganda
- Co-founder: Rakha Febryza Rasendriya

## Products
Thirteen products in five groups. Every command line is open source and free, and runs on the user's own machine, for people and their AI agents. Paid desktop and phone apps and a cloud on the same core are coming soon; they sign in with one Efolusi account and bill through Efolusi Pay. Versions are the latest release tags.

Security and operations:
- Komando (${productById.komando.href}): one safe command line for servers, databases, caches, queues, storage, clusters and VPNs: your AI agent runs the command and you give the yes. Passwords stay in an encrypted vault, and no komando command shows one to an AI agent; a program that runs as your own user can still read the vault's key (komando's docs, Settings, Limits). Open source (AGPL-3.0)${withRelease(releases.komando, 'release')}. Source: https://github.com/sgnd/komando
- cops (${productById.cops.href}): one command line that checks your code, secrets, dependencies and infrastructure (Dockerfile and CI settings) for security problems. Open source${withRelease(releases.cops, 'release')}. Source: https://github.com/sgnd/cops
- zoyya (${productById.zoyya.href}): a firewall per program for macOS, Linux and Windows: it shows which program opens which connection and lets you allow or deny each one. Built in the open; coming soon. Source: https://github.com/sgnd/zoyya

Content:
- Trady (${productById.trady.href}): one local command line that turns what you say into posts and short clips: it finds the minutes worth sharing in a long recording, cuts them and captions them on your own computer, without uploading anything. Not a trading product. Open source${withRelease(releases.trady, 'release')}. Source: https://github.com/sgnd/trady
- Kongkow (${productById.kongkow.href}): one local command line to draft, schedule and publish posts to Telegram, Mastodon, Bluesky and a folder. Open source${withRelease(releases.kongkow, 'release')}. Source: https://github.com/sgnd/kongkow
- Toolips (${productById.toolips.href}): one local command line for PDFs, images and QR codes: it merges PDFs, resizes images and makes QR codes on your own computer, without uploading a file. Open source${withRelease(releases.toolips, 'release')}. Source: https://github.com/sgnd/toolips

Experiments:
- Cuwan (${productById.cuwan.href}): one local command line for grid trading bots on crypto exchanges, with your exchange keys staying on your own machine; the only trading product in the portfolio. Open source${withRelease(releases.cuwan, 'release')}. Source: https://github.com/sgnd/cuwan
- serv (${productById.serv.href}): runs apps, databases, key-value stores and queues on a chain of nodes instead of one always-on server. Open source; its site is coming soon.

App:
- Kidstream: videos for children from a list their parents approve, in a player of its own, for iPhone, iPad and Android. Coming soon.

Building blocks:
- Meridian (${productById.meridian.href}): the web design system, published as the npm package @efolusi/meridian (Apache-2.0)${withRelease(releases.meridian, 'release')}.
- Glamor (${productById.glamor.href}): the native design system for Mac, iPhone and iPad, built on SwiftUI (Apache-2.0)${withRelease(releases.glamor, 'release')}.
- Design Tokens (${productById['design-tokens'].href}): the colour, type and spacing tokens Meridian and Glamor share, as one JSON source (Apache-2.0)${withRelease(releases['design-tokens'], 'release')}.
- Studio: ready-to-use templates built on Meridian and Glamor, so a team only adds its own logic. Coming soon.

## Shared platform
- The Efolusi account (https://my.efolusi.com): one account for the Efolusi services that offer sign-in. Efolusi Pay: the payment service for Efolusi products. Neither is a separate product.

## $EFO token
- Official contract address: 0xb61a09e93b4f14585e9afbac3adaea626f25fb07
- Network: BNB Smart Chain (BEP-20)
- Token name: EFOLUSI. Symbol: EFO. Decimals: 18. Total supply: 100,000,000,000.
- Trades in the EFO/USDT pool on Uniswap v4.
- The address above is the only official one. Any other address is not ours.
- Allocation: 50% liquidity pool, 30% TRADY-to-EFO migration, 15% team (locked), 5% burned.
- Any product subscription is denominated in ordinary money; nobody is required to pay in EFO. Any buyback-and-burn transaction must use the disclosed wallets and remain independently verifiable on-chain. Dev wallet: 0x23bb2435a859ec52736bab3180806b8c7ae85fc6. Revenue wallet: 0x0297e732858a4d99f5e6aa5ec72fb9f715396f4e. Burn address: 0x000000000000000000000000000000000000dEaD. On-chain figures are shown at https://efolusi.com/en/token.
- Nobody is ever required to pay in EFO; every product works without it.
- EFO is not an investment product and nothing published by Efolusi is financial advice.

## Pages
The site is available in English (/en) and Indonesian (/id); English URLs are listed below.
- https://efolusi.com/en: the company and its two product lines
- https://efolusi.com/en/products: every product in five groups, each linked to its own site
- https://efolusi.com/en/token: everything official about $EFO
- https://efolusi.com/en/about: the company, how it operates, its leadership
- https://efolusi.com/en/security: how Efolusi handles flaws, releases and data, and where to report a security problem
- https://efolusi.com/en/contact: the contact form, the two mailboxes and the newsletter
- https://efolusi.com/en/careers: what working here is like; no role is open right now
- https://efolusi.com/en/brand: the owl mark, the wordmark and the usage rules
- https://efolusi.com/en/terms: Efolusi terms of service: the base text for every Efolusi product, with the parts for this site, the Efolusi account (my.efolusi.com), Komando, and Efolusi Pay (#pay)
- https://efolusi.com/en/privacy: Efolusi privacy notice, with the same base text and parts; Trady, Cuwan, Toolips and Kongkow publish their own terms and privacy notice
- https://efolusi.com/en/dpa: Efolusi Pay data processing agreement
- https://efolusi.com/en/sla: Efolusi Pay service level agreement
- https://efolusi.com/en/aup: Efolusi Pay acceptable use policy
- https://efolusi.com/en/cookie: Efolusi Pay cookie policy
- https://efolusi.com/en/trust: Efolusi Pay security controls and sub-processor list
`;

export const dynamic = 'force-static';

export function GET() {
  return new Response(BODY, {
    headers: { 'content-type': 'text/plain; charset=utf-8' }
  });
}
