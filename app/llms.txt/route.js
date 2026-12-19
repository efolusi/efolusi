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
Every product starts as an open-source command line (CLI) that runs on the user's own machine, for people and their AI agents. Desktop, mobile and web apps wrap the same CLI. Versions are the latest release tags.
- Komando (${productById.komando.href}): one safe command line for servers, databases, caches, queues, storage, clusters and VPNs. Passwords stay in an encrypted vault, and no komando command shows one to an AI agent; a program that runs as your own user can still read the vault's key (komando's docs, Settings, Limits). Open source (AGPL-3.0)${withRelease(releases.komando, 'release')}. Source: https://github.com/sgnd/komando
- Toolips (${productById.toolips.href}): one local command line for PDFs, images, secret scans and TLS checks. Open source${withRelease(releases.toolips, 'release')}. Source: https://github.com/sgnd/toolips
- Trady (${productById.trady.href}): one local command line that turns long recordings into short captioned clips. Not a trading product. Open source${withRelease(releases.trady, 'release')}. Source: https://github.com/sgnd/trady
- Kongkow (${productById.kongkow.href}): one local command line to draft, schedule and publish social media posts. Open source${withRelease(releases.kongkow, 'release')}. Source: https://github.com/sgnd/kongkow
- Cuwan (${productById.cuwan.href}): one local command line for grid trading bots on crypto exchanges; the only trading product in the portfolio. Open source${withRelease(releases.cuwan, 'release')}. Source: https://github.com/sgnd/cuwan
- Meridian (${productById.meridian.href}): the web design system, published as the npm package @efolusi/meridian (Apache-2.0).
- Glamor (${productById.glamor.href}): the native design system for Mac, iPhone and iPad, built on SwiftUI (Apache-2.0).
- Design Tokens (${productById['design-tokens'].href}): shared design tokens for Meridian and Glamor (Apache-2.0).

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
- https://efolusi.com/en: the studio and its portfolio
- https://efolusi.com/en/token: everything official about $EFO
- https://efolusi.com/en/about: the company, how it operates, its leadership
- https://efolusi.com/en/careers: open roles and what working here is like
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
