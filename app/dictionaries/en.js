import * as legal from './legal-en.js';

const en = {
  htmlLang: 'en',
  ogLocale: 'en_US',

  notFound: {
    meta: 'Page not found · Efolusi',
    code: 'Error 404',
    titleA: 'This page',
    titleEm: 'wandered',
    titleB: 'off.',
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
    heroB: '.',
    lede: 'Thank you for confirming. We write a few times a year, and every mail has a link to leave.',
    home: 'Back to the home page'
  },


  careers: {
    meta: {
      title: 'Careers at Efolusi: how we work and how to say hello',
      description:
        'Work with a software company in Indonesia that builds and runs its own products. Real ownership of the whole stack, from code to servers.'
    },
    heroA: 'Care about how software gets built?',
    heroEm: "Let's talk.",
    lede: "We like people who build things that help. No role is open right now, but you can still say hello. The best people we've worked with almost never matched a job post exactly.",
    whatTitleA: "What it's",
    whatTitleEm: 'actually like',
    whatTitleB: '.',
    perks: [
      [
        'key',
        'Real ownership',
        "Every product is built by one team that runs the whole stack. You'll ship things people use the same month."
      ],
      [
        'globe',
        'Online by default',
        "We're in Indonesia and work online. We care what you ship, not when you're online."
      ],
      [
        'sparkles',
        'Less process, more building',
        'Code review is real. Design review is real. "Good enough" actually has to be good, not a box you tick.'
      ],
      ['trending-up', 'A growing portfolio', 'New products mean new problems worth digging into, not ignoring without a fix.']
    ],
    rolesTitle: 'No open roles right now',
    rolesBody: 'If you like how we work, write and say hello anyway.',
    reachOut: 'Say hello',
    askTitle: 'What to tell us',
    askItems: [
      ['code', "What you've built"],
      ['rocket', 'What you want to build next'],
      ['github', 'Where we can see it: a portfolio or a repo, not a long CV']
    ],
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
    heroB: '.',
    lede: "EFO is Efolusi's own token, live on BNB Smart Chain. This page is its official home: the contract address, the on-chain facts, and every announcement we make about it.",
    tradable: 'Tradable on Uniswap v4',
    bep20: 'BEP-20',
    addrTitleA: 'One address.',
    addrTitleEm: "Don't get it wrong",
    addrTitleB: '.',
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
    poolTitleB: '.',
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
    nomicsTitleB: '.',
    nomicsLede: 'How the 100 billion EFO are allocated. Simple on purpose, and verifiable on-chain.',
    allocations: [
      ['Liquidity pool', 50, 'Paired with USDT in the Uniswap v4 pool'],
      ['TRADY to EFO migration', 30, 'Reserved for holders migrating from TRADY to EFO'],
      ['Team, locked', 15, 'Team allocation under lock'],
      ['Burned', 5, 'Sent to the burn address, permanently out of circulation']
    ],
    bbTitleA: 'Buyback and burn,',
    bbTitleEm: 'live',
    bbTitleB: '.',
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
    utilTitleB: '.',
    utilLede: "We wire EFO into our products one piece at a time. Each bit of utility, tokenomics, and documentation shows up here once it's live. We'd rather show you something that works than talk about something that might.",
    flywheel: [
      ['Products charge ordinary money', 'Any product subscription is denominated in ordinary money. Nobody is ever required to pay in EFO.'],
      ['Buybacks are on-chain', 'When company funds are used for an EFO buyback, the transaction must come from a disclosed wallet and remain independently verifiable on-chain.'],
      ['Buybacks get burned', 'Bought-back EFO is sent to the burn address, permanently out of circulation. The bars above track it live.']
    ],
    faqTitleA: 'Straight',
    faqTitleEm: 'answers',
    faqTitleB: '.',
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
    closerBody: 'Partnerships, integrations, or anything about the token. Write to us and a person will read it.',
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
    heroB: '.',
    lede: "The owl and the wordmark are ours, and we're a little protective of them. Everything here is free to use for press, partners, or anyone writing about us, as long as you stick to the few rules below. The site's code is under the Efolusi Reference License, which does not cover the Efolusi name, the owl or our names.",
    owlTitleA: 'One owl,',
    owlTitleEm: 'treated well',
    owlTitleB: '.',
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
    rulesTitleB: '.',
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

  privacy: legal.privacy,
  terms: legal.terms,
  dpa: legal.dpa,
  sla: legal.sla,
  aup: legal.aup,
  cookie: legal.cookie,
  trust: legal.trust
};

export default en;
