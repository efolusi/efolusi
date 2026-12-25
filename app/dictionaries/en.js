import * as legal from './legal-en.js';
import { careersApply } from './careers-apply-en.js';

import { OPENINGS } from '../lib/careers.mjs';

// The careers title and lede count the openings, as the home card and the contact FAQ do (site.mjs).
const ROLES = OPENINGS.length;

const en = {
  htmlLang: 'en',
  ogLocale: 'en_US',

  notFound: {
    meta: 'Page not found · Efolusi',
    code: 'Error 404',
    titleA: 'This page',
    titleEm: 'wandered',
    titleB: 'off',
    body: 'The link may be old, or the page has moved. Everything we build is still one click away.',
    home: 'Back to home',
    products: 'See all products'
  },

  newsletterConfirmed: {
    meta: {
      title: 'Subscription confirmed · Efolusi',
      description: 'Your email address is confirmed. You will get the Efolusi newsletter.'
    },
    heroA: "You're",
    heroEm: 'subscribed',
    heroB: '',
    lede: 'Thank you for confirming. We write a few times a year, and every mail has a link to leave.',
    home: 'Back to the home page'
  },


  careers: {
    meta: {
      title: `Careers at Efolusi: ${ROLES} openings across the stack`,
      description:
        'Six remote, full-time roles at a software company in Indonesia, from design systems to security. How we work, what each role does and how to apply.'
    },
    heroA: 'Care about how software gets built?',
    heroEm: "Let's talk",
    lede: `We like people who build things that help. We are looking for ${ROLES} people, one for each layer of our stack. A good fit rarely matches a job post word for word, so tell us what you build.`,
    seeOpenings: 'See the openings',
    howTitle: 'How we work',
    howBody: 'What holds for every product we build.',
    howItems: [
      ['users', 'Our team runs the whole stack, from code to servers'],
      ['cpu', 'AI agents are part of how we do the work'],
      ['git-pull-request', 'Every change read by a second reader before it lands'],
      ['badge-check', 'Releases go out only through a gate of tests and checks'],
      ['file-text', 'Work in writing: plans, pull requests and notes, in English'],
      ['globe', "We're in Indonesia and work online."]
    ],
    rolesTitle: 'Openings, from the top of the stack to the bottom',
    rolesBody: 'Each opening owns one layer, from what people see down to how we keep it safe.',
    readOpening: 'Read the opening',
    remote: 'Remote, for people who live in Indonesia',
    fullTime: 'Full time',
    posted: 'Posted',
    reachOut: 'Say hello',
    askTitle: 'What to tell us',
    askItems: [
      ['code', "What you've built"],
      ['rocket', 'What you want to build next'],
      ['github', 'Where we can see it: a portfolio or a repo, not a long CV']
    ],
    doTitle: 'What you do here',
    knowTitle: 'What you must know',
    applyTitle: 'Where to apply',
    applyBody: 'Email us with the role in the subject line. Tell us what you have built and where we can see it: a portfolio or a repo, not a long CV.',
    applyCta: 'Apply by email',
    applySubject: 'Application',
    commonMust: 'Every role: you can read and write English at work.',
    goodTitle: 'Good to have',
    goodNote: 'You do not need every point under good to have.',
    proofNote: 'Much good work is not public. A link or a short description of what you did both count as proof.',
    allOpenings: 'All openings',
    openings: {
      'product-designer': {
        title: 'Product designer, design systems',
        layer: 'Product and design',
        line: 'Keep one set of design tokens for web and native, and design the components and pages built from it.',
        does: [
          'Keep Design Tokens as the one source of colour, type, space and motion for web and native.',
          'Design components in Meridian (web) and Glamor (Mac, iPhone, iPad) from those tokens, every state, light and dark.',
          'Design the product pages and app screens of Komando, Cops, Zoyya and the other products.',
          'Check contrast and accessibility before a component ships.'
        ],
        knows: [
          'Design systems: show components you designed from tokens, with every state, in light and dark.',
          'Enough HTML and CSS to read and review a component\'s code.',
          'Apple\'s Human Interface Guidelines: show a Mac, iPhone or iPad screen you designed.',
          'Accessibility: contrast, focus and keyboard rules applied in your own work.',
          'Interface copy: labels, errors and empty states you wrote.'
        ],
        good: [
          'Indonesian interface copy.',
          'A token pipeline from design files to code.'
        ]
      },
      'front-end-engineer': {
        title: 'Front-end engineer, web',
        layer: 'Web front end',
        line: 'Build efolusi.com, the product sites and the web apps of Efolusi SSO and Efolusi Pay.',
        does: [
          'Build efolusi.com, the product sites and the web apps of Efolusi SSO and Efolusi Pay.',
          'Run them on Cloudflare Workers through OpenNext.',
          'Keep pages fast, accessible and in two languages.',
          'Write the tests that run in CI before a deploy.'
        ],
        knows: [
          'React and Next.js in production: a site or app you built, with a link.',
          'TypeScript or modern JavaScript, in code we can read.',
          'Tests you wrote that run in CI before a deploy.',
          'Accessible pages: keyboard, focus, contrast, reduced motion.',
          'Building inside a design system instead of one-off CSS.'
        ],
        good: [
          'Cloudflare Workers or another edge runtime.',
          'Sites in more than one language, Indonesian among them.',
          'Vitest.'
        ]
      },
      'apple-platform-engineer': {
        title: 'Apple platform engineer (Swift, SwiftUI)',
        layer: 'Native apps',
        line: 'Build the Mac, iPhone and iPad apps, and Glamor, the native design system they share.',
        does: [
          'Build the Mac, iPhone and iPad apps of Komando and the other products.',
          'Build and keep Glamor, the native design system those apps share.',
          'Make each app work in English and Indonesian, with VoiceOver and Dynamic Type.',
          'Ship signed and notarized builds.'
        ],
        knows: [
          'Swift and SwiftUI in a shipped app, with a link.',
          'Tests you wrote for views and logic.',
          'VoiceOver and Dynamic Type in your own screens.',
          'A Mac app you worked on, not only iPhone.'
        ],
        good: [
          'AppKit, for controls SwiftUI cannot draw.',
          'Swift packages you maintained.',
          'String catalogs and apps in more than one language, Indonesian among them.',
          'You have signed and notarized a Mac app.',
          'Snapshot tests.'
        ]
      },
      'go-engineer': {
        title: 'Go engineer, command lines',
        layer: 'Command lines and back ends',
        line: 'Build Komando, Cops and Zoyya: open command-line tools written in Go.',
        does: [
          'Build Komando, Cops and Zoyya: open command-line tools written in Go.',
          'Write the tests first, including end-to-end runs against real services.',
          'Keep releases signed, notarized for macOS and with build provenance.',
          'Read and answer issues and pull requests from people outside the company.'
        ],
        knows: [
          'Go in production, with tests you wrote.',
          'A command-line tool you built: flags, exit codes, error messages people can act on.',
          'Table tests and tests that run against real services.'
        ],
        good: [
          'Open-source work: issues or pull requests you answered or merged.',
          'Mutation testing.',
          'SSH, cloud SDKs, or database and queue protocols.',
          'GitHub Actions release pipelines with signing and build provenance.'
        ]
      },
      'cloud-engineer': {
        title: 'Cloud and infrastructure engineer',
        layer: 'Cloud and infrastructure',
        line: 'Run the services behind Efolusi SSO and Efolusi Pay, and keep deploys and rollbacks safe.',
        does: [
          'Run the services behind Efolusi SSO and Efolusi Pay on our own servers, with PostgreSQL.',
          'Keep deploys, database migrations and rollbacks safe and repeatable.',
          'Look after Cloudflare: Workers, custom domains, Turnstile, rate limits and security headers.',
          'Keep CI green on self-hosted runners.'
        ],
        knows: [
          'Linux servers you ran: services, cron, logs, Docker Compose.',
          'PostgreSQL in production: migrations, roles, backups and a backup you restored yourself.',
          'Back-end services in TypeScript or another typed language, in production.',
          'Deploy pipelines with database migrations and a rollback.'
        ],
        good: [
          'Hono, Fastify, Drizzle.',
          'Cloudflare Workers and Wrangler.',
          'Self-hosted CI runners.',
          'Authentication and sessions (OAuth, OpenID Connect).'
        ]
      },
      'security-engineer': {
        title: 'Security engineer (detection and scanning)',
        layer: 'Security',
        line: 'Build Cops and Zoyya, write detection rules, and review every product before a release.',
        does: [
          'Build Cops, a security scanner, and Zoyya, which watches a Linux host with an eBPF sensor.',
          'Write detection rules and test them against real cases.',
          'Review the security of every Efolusi product before a release.',
          'Handle reports from outside researchers in private.'
        ],
        knows: [
          'Go you wrote, with tests.',
          'Detection or scanner rules you wrote (Semgrep, Gitleaks, Nuclei, Rego or similar), with the cases that test them.',
          'Supply-chain security: pinned dependencies, signed releases, build provenance.',
          'Web security findings you reported or fixed (XSS, injection, CSP and similar).'
        ],
        good: [
          'Responsible disclosure: findings you kept private until they were fixed.',
          'eBPF and C on Linux.',
          'Security headers and bot checks on Cloudflare.'
        ]
      }
    },
    closerA: 'Made something',
    closerEm: 'worth showing',
    closerB: '?',
    closerBody: 'Write to us. If you care about software that helps and can show us something you made, we want to hear from you.',
    closerCta: 'Say hello'
  },

  token: {
    meta: {
      title: '$EFO token: contract address and on-chain facts · Efolusi',
      description:
        "$EFO is Efolusi's own token on BNB Smart Chain, traded on Uniswap. The official contract address, on-chain facts, trading links and safety notes."
    },
    heroA: "Efolusi's own",
    heroEm: 'token',
    heroB: '',
    lede: "EFO is Efolusi's own token, live on BNB Smart Chain. This page is its official home: the contract address, the on-chain facts, and every announcement we make about it.",
    tradable: 'Tradable on Uniswap v4',
    bep20: 'BEP-20',
    addrTitleA: 'One address.',
    addrTitleEm: "Don't get it wrong",
    addrTitleB: '',
    addrLede: "This is the only official $EFO contract address. Anything else that calls itself EFO isn't ours. Check it here first.",
    facts: [
      ['Contract address', '0xb61a09e93b4f14585e9afbac3adaea626f25fb07'],
      ['Token name', 'EFOLUSI'],
      ['Symbol', 'EFO'],
      ['Network', 'BNB Smart Chain (BEP-20)'],
      ['Decimals', '18'],
      ['Total supply', '100,000,000,000 EFO'],
      ['Pool', 'EFO/USDT on Uniswap v4']
    ],
    readNote: 'Read from the contract on 22 July 2026.',
    viewBscscan: 'View on BscScan',
    poolTitleA: 'One pool,',
    poolTitleEm: 'linked from here',
    poolTitleB: '',
    poolLede: 'Prices and liquidity move all day, so we point you to real-time sources instead of a fake chart.',
    trade: {
      swapTitle: 'Swap on Uniswap',
      swapDesc: 'Swap EFO with Uniswap on BNB Chain',
      chartTitle: 'Live chart on GeckoTerminal',
      chartDesc: 'Price, liquidity, and trades for the EFO/USDT pool',
      contractTitle: 'Contract on BscScan',
      contractDesc: 'Holders, transfers, and the verified source'
    },
    nomicsTitleA: 'Where the supply',
    nomicsTitleEm: 'lives',
    nomicsTitleB: '',
    nomicsLede: 'How the 100 billion EFO are allocated. Simple on purpose, and verifiable on-chain.',
    allocations: [
      ['Liquidity pool', 50, 'Paired with USDT in the Uniswap v4 pool'],
      ['TRADY to EFO migration', 30, 'Reserved for holders migrating from TRADY to EFO'],
      ['Team, locked', 15, 'Team allocation under lock'],
      ['Burned', 5, 'Sent to the burn address, permanently out of circulation']
    ],
    bbTitleA: 'Buyback and burn,',
    bbTitleEm: 'live',
    bbTitleB: '',
    bbLede: 'Revenue funds buybacks from the dev wallet, and bought-back EFO gets burned. These bars are read straight from the chain every time you load this page, not typed in by us.',
    bbBurned: 'Burned',
    bbBuyback: 'Buyback wallet',
    bbRevenue: 'Revenue wallet (USDT)',
    bbOfSupply: 'of total supply',
    bbLoading: 'Reading from the chain…',
    bbError: "Couldn't reach the chain right now. The links below always work.",
    bbUpdated: 'Read live from BNB Smart Chain',
    bbWallets: [
      ['Dev wallet (buyback & burn)', '0x23bb2435a859ec52736bab3180806b8c7ae85fc6'],
      ['Revenue wallet', '0x0297e732858a4d99f5e6aa5ec72fb9f715396f4e'],
      ['Burn address', '0x000000000000000000000000000000000000dEaD']
    ],
    utilTitleA: 'Utility, documented',
    utilTitleEm: 'when it ships',
    utilTitleB: '',
    utilLede: "We wire EFO into our products one piece at a time. Each bit of utility, tokenomics, and documentation shows up here once it's live. We'd rather show you something that works than talk about something that might.",
    flywheel: [
      ['Products charge ordinary money', 'Any product subscription is denominated in ordinary money. Nobody is ever required to pay in EFO.'],
      ['Buybacks are on-chain', 'When company funds are used for an EFO buyback, the transaction must come from a disclosed wallet and remain independently verifiable on-chain.'],
      ['Buybacks get burned', 'Bought-back EFO is sent to the burn address, permanently out of circulation. The bars above track it live.']
    ],
    faqTitleA: 'Straight',
    faqTitleEm: 'answers',
    faqTitleB: '',
    faq: [
      [
        'Is EFO tradable right now?',
        "Yes, in the EFO/USDT pool on Uniswap v4. Start from the links above rather than searching for it, so you know you're in the real pool."
      ],
      [
        'Where does official token information live?',
        'Right here, and only here. This page is the single source of truth for the $EFO contract address and any announcement about the token. Treat anything else as unofficial until you see it here.'
      ],
      [
        'How do I avoid scams?',
        "Check the contract address here, character by character, before you interact with anything. And remember: we never message you first, we'll never ask for your seed phrase, and we don't run surprise airdrops or presales anywhere but this site."
      ]
    ],
    closerA: 'Questions about',
    closerEm: '$EFO',
    closerB: '?',
    closerBody: 'Partnerships, integrations, or anything about the token. Write to us. Our team reads every message.',
    closerCta: 'Get in touch'
  },

  brand: {
    meta: {
      title: 'Efolusi brand: the owl, the wordmark and product logos',
      description:
        'Official Efolusi brand assets and usage rules: the owl mark, the wordmark, the product marks, and what not to do with them.'
    },
    heroA: 'The owl, the wordmark,',
    heroEm: 'and the rules',
    heroB: '',
    lede: "The owl and the wordmark are ours, and we're a little protective of them. Everything here is free to use for press, partners, or anyone writing about us, as long as you stick to the few rules below. The site's code is under the Efolusi Reference License, which does not cover the Efolusi name, the owl or our names.",
    owlTitleA: 'One owl,',
    owlTitleEm: 'treated well',
    owlTitleB: '',
    owlMark: 'Owl mark',
    owlMeta: 'PNG · transparent · 668×668',
    download: 'Download',
    wordmark: 'Wordmark',
    wordmarkMeta: 'Bricolage Grotesque · 650 to 700 · tracking -0.02em',
    wordmarkNote: 'Render in type; there is no separate logotype file.',
    marksTitleA: 'Product marks,',
    marksTitleEm: 'each in its own colour',
    marksTitleB: '',
    marksMeta: 'SVG · light and dark, with and without box',
    marksNote: 'Each product has its own colour, in two forms: the mark on a box, for icons and cards, and the mark alone, for text and lists. Every mark is drawn in the same 64 by 64 square, so every mark takes the same space.',
    forms: { box: 'With box', plain: 'Without box' },
    themes: { light: 'Light', dark: 'Dark' },
    rulesTitleA: 'The rules,',
    rulesTitleEm: 'briefly',
    rulesTitleB: '',
    dos: [
      'Show the owl as it is, on a warm or white background',
      'Write "Efolusi" in Bricolage Grotesque, semibold and up',
      'Give the owl at least 24px so its face stays clear',
      'Link to efolusi.com whenever you mention us or $EFO'
    ],
    donts: [
      'Recolor, redraw, stretch, or add effects to the owl',
      'Use our name or owl to brand your product or token',
      "Imply we endorse or partner with you when we don't",
      'Call any contract address ours except the one on the token page'
    ],
    closerA: 'Need something',
    closerEm: 'else',
    closerB: '?',
    closerBody: "Need a bigger file, a product logo, or a quote for a story? Email us, we're quick.",
    closerCta: 'Email us'
  },

  careersApply,

  privacy: legal.privacy,
  terms: legal.terms,
  dpa: legal.dpa,
  sla: legal.sla,
  aup: legal.aup,
  cookie: legal.cookie,
  trust: legal.trust
};

export default en;
