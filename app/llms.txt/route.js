/* llms.txt: a plain-text brief for AI answer engines, so what they say about
   Efolusi comes from us rather than from guesswork. */
import { LOCALES, PRODUCTS, agentFiles, installLine, installStep } from '../dictionaries/site.mjs';
import { productById, releases, withRelease } from '../lib/products.js';
import { HOLDER_NAME } from '../lib/structured-data.js';

/* " Runs on macOS, Linux and Windows; installs with Homebrew, Scoop or the install script." from the products page's
   own facts (the platform line of the copy and INSTALLS), so llms.txt cannot say something the page does not. */
const facts = (id) => {
  const install = installLine(id, 'en');
  return ` Runs on ${LOCALES.en.p[id].plat}${install ? `; ${install[0].toLowerCase()}${install.slice(1)}` : ''}.`;
};

/* One line per product with files for AI agents: its llms.txt, its agent skill and how to install it. */
const AGENT_LINES = PRODUCTS.flatMap((p) => {
  const { llms, skill } = agentFiles(p);
  if (!llms && !skill) return [];
  const links = [llms && `[${p.name} llms.txt](${llms})`, skill && `[${p.name} agent skill](${skill})`].filter(Boolean).join(', ');
  const install = installStep(p.id);
  return [`- ${links}${install ? `. Install: ${install}` : ''}`];
}).join('\n');

const BODY = `# Efolusi

> Efolusi (PT Efolusi Dunia Teknologi) is a software company in Indonesia. Every
> tool we build makes heavy work light: local command lines for people and their
> AI agents, with apps and a cloud coming soon.

## Company
- Legal entity: PT Efolusi Dunia Teknologi
- Trade name: Efolusi
- Headquarters: Serang, Indonesia
- Website: https://efolusi.com
- Email: hi@efolusi.com
- Open source: https://github.com/efolusi
- Founder & CEO: Sugeng Agung Suganda
- Co-founder: Rakha Febryza Rasendriya

## Products
Thirteen products in five groups. Every command line is open source and free, and runs on the user's own machine, for people and their AI agents. Paid desktop and phone apps and a cloud on the same core are coming soon; they sign in with one Efolusi ID and bill through Efolusi Pay. Versions are the latest release tags.

Security and operations:
- Komando (${productById.komando.href}): one safe command line for servers, databases, caches, queues, storage, clusters and VPNs: your AI agent runs the command and you give the yes. Passwords stay in an encrypted vault, and no Komando command shows one to an AI agent; a program that runs as your own user can still read the vault's key (Komando's docs, Settings, Limits).${facts('komando')} Open source (AGPL-3.0)${withRelease(releases.komando, 'release')}. Source: https://github.com/sgnd/komando
- Cops (${productById.cops.href}): one command line that checks your code, secrets, dependencies and infrastructure (Dockerfile and CI settings) for security problems.${facts('cops')} Open source${withRelease(releases.cops, 'release')}. Source: https://github.com/sgnd/cops
- Zoyya (${productById.zoyya.href}): one command line to see and block which program connects where, on Linux. It proves which program it really is, and rules in one file you can read decide each connection. Strict modes block: silent-deny, and block-all, which goes back to the mode before after 60 seconds unless you confirm. Ask mode, which asks you, is coming soon, and so are macOS, Windows, and file system watch and device management for Windows, Android, iOS, Mac and Linux.${facts('zoyya')} Open source${withRelease(releases.zoyya, 'release')}. Source: https://github.com/sgnd/zoyya

Content:
- Trady (${productById.trady.href}): one local command line that cuts long recordings into short captioned clips: it finds the minutes worth sharing, cuts them and captions them on your own computer, without uploading anything. Clips from YouTube and TikTok, and sharing through Kongkow, are coming soon.${facts('trady')} Not a trading product. Open source${withRelease(releases.trady, 'release')}. Source: https://github.com/sgnd/trady
- Kongkow (${productById.kongkow.href}): one local command line to draft, schedule and publish posts to Telegram, Mastodon, Bluesky and a folder. Facebook, Instagram, X, Threads, LinkedIn, job boards, your feed and your DMs are coming soon.${facts('kongkow')} Open source${withRelease(releases.kongkow, 'release')}. Source: https://github.com/sgnd/kongkow
- Toolips (${productById.toolips.href}): one local command line for PDFs, images, QR codes, checksums and web checks: it merges, converts and compresses PDFs and images, makes QR codes, hashes files and checks TLS, HTTP, DNS and email records on your own computer, without uploading a file. More everyday internet tools are coming soon.${facts('toolips')} Open source${withRelease(releases.toolips, 'release')}. Source: https://github.com/sgnd/toolips

Experiments:
- Cuwan (${productById.cuwan.href}): one local command line for grid trading bots on Binance spot and USD-M futures (live and testnet) and the Hyperliquid testnet, with Hyperliquid mainnet coming soon, and your exchange keys staying on your own machine; the only trading product in the portfolio.${facts('cuwan')} Open source${withRelease(releases.cuwan, 'release')}. Source: https://github.com/sgnd/cuwan
- Serv (${productById.serv.href}): runs apps, databases, key-value stores and queues on a chain of nodes instead of one always-on server. Open source${releases.serv ? withRelease(releases.serv, 'release') : '; its first release is coming soon'}. Source: https://github.com/sgnd/serv

App:
- Kidstream: videos for children from a list their parents approve, in a player of its own, for iPhone, iPad and Android. Coming soon.

Building blocks:
- Meridian (${productById.meridian.href}): the web design system, published as the npm package @efolusi/meridian (Apache-2.0)${withRelease(releases.meridian, 'release')}.
- Glamor (${productById.glamor.href}): the native design system for Mac, iPhone and iPad, built on SwiftUI (Apache-2.0)${withRelease(releases.glamor, 'release')}.
- Design Tokens (${productById['design-tokens'].href}): the colour, type and spacing tokens Meridian and Glamor share, as one JSON source (Apache-2.0)${withRelease(releases['design-tokens'], 'release')}.
- Studio: ready-to-use templates built on Meridian and Glamor, so a team only adds its own logic. Coming soon.

## For AI agents
What each product says to an AI agent, the skill that teaches an agent its commands, and how to install it.
${AGENT_LINES}

## Shared platform
- Efolusi ID (https://my.efolusi.com): one account for the Efolusi services that offer sign-in. Efolusi Pay: the payment service for Efolusi products. Neither is a separate product.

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
The site is available in English (/en) and Indonesian (/id); English URLs are listed below. Each page listed here also comes as Markdown: ask for it with the header "Accept: text/markdown", or add .md to its address (https://efolusi.com/en/about.md). All of them in one file: https://efolusi.com/llms-full.txt
- https://efolusi.com/en: the company and its two product lines
- https://efolusi.com/en/products: every product in five groups, each linked to its own site
- https://efolusi.com/en/token: everything official about $EFO
- https://efolusi.com/en/about: the company, how it operates, its leadership
- https://efolusi.com/en/security: how Efolusi handles flaws, releases and data, and where to report a security problem
- https://efolusi.com/en/contact: the contact form, the two mailboxes and the newsletter
- https://efolusi.com/en/careers: what working here is like; no role is open right now
- https://efolusi.com/en/brand: the owl mark, the wordmark and the usage rules
- https://efolusi.com/en/terms: Efolusi terms of service: the base text for every Efolusi product, with the parts for this site, Efolusi ID (my.efolusi.com), Komando, and Efolusi Pay (#pay)
- https://efolusi.com/en/privacy: Efolusi privacy notice, with the same base text and parts; Trady, Cuwan, Toolips and Kongkow publish their own terms and privacy notice
- https://efolusi.com/en/trust: Efolusi Pay security controls and sub-processor list
`;

/* Who makes each product, from its holder in PRODUCTS: an open-source command line is made and published by its author
   in person, as the terms say; an app-only product and a design system are made by the company. The sentence goes before
   the product's "Source:" link, or at the end of its line when it has none. */
const madeBy = (p) => (p.holder === 'person' ? `Made and published by ${HOLDER_NAME}.` : 'Made by PT Efolusi Dunia Teknologi.');
const TEXT = BODY.split('\n').map((line) => {
  const p = PRODUCTS.find((x) => line.startsWith(`- ${x.name} (`) || line.startsWith(`- ${x.name}:`));
  if (!p) return line;
  const at = line.indexOf(' Source: ');
  return at < 0 ? `${line} ${madeBy(p)}` : `${line.slice(0, at)} ${madeBy(p)}${line.slice(at)}`;
}).join('\n');

export const dynamic = 'force-static';

export function GET() {
  return new Response(TEXT, {
    headers: { 'content-type': 'text/plain; charset=utf-8' }
  });
}
