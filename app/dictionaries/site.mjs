// The copy of the five redesigned pages (home, products, about, security, contact) and their header and footer, English
// and Indonesian, as approved on 2026-12-22; `rest` holds the few words the other pages added on 2026-12-23 (their own
// copy stays in app/dictionaries/en.js and id.js). After a label of a picture changes, run `node scripts/build-art.mjs`.
// Product data is shared; each product's copy sits in the locale objects under the same id.
export const LIVE = 'https://efolusi.com';
export const STATUS = 'https://stats.uptimerobot.com/SrVLCmD6V7';

/* The line startups use for their backer, in English on both languages because it answers an English idiom. It is the
   home hero's fourth fact and a muted line under the company line in the footer. */
export const BACKED_BY = 'Backed by God';
export const TOKEN = '0xb61a09e93b4f14585e9afbac3adaea626f25fb07';

// The release tag of each product is read from GitHub at build time (app/lib/latest-releases.mjs); none shows "Coming soon".
// `holder`: who holds the code and the name. 'person' for an open-source command line, made, held and published by its
// author in person (the terms, the footer and the about page say so); 'company' for an app-only product and the design
// systems, held by PT Efolusi Dunia Teknologi. The JSON-LD (app/lib/structured-data.js) and llms.txt follow it.
// `platIcon`: the icon beside the platform line of the product card (`plat` in the copy): a monitor for desktop systems,
// a phone for phone and tablet apps, a globe for the web, code for a source or framework, a file for a data format.
export const PRODUCTS = [
  { id: 'komando', name: 'Komando', mark: 'komando', group: 'security', href: 'https://komando.efolusi.com', icon: 'server', platIcon: 'monitor', holder: 'person' },
  { id: 'cops', name: 'Cops', mark: 'cops', group: 'security', href: 'https://cops.efolusi.com', icon: 'shield-check', platIcon: 'monitor', holder: 'person' },
  { id: 'zoyya', name: 'Zoyya', mark: 'zoyya', group: 'security', href: 'https://zoyya.efolusi.com', icon: 'network', platIcon: 'monitor', holder: 'person' },
  { id: 'trady', name: 'Trady', mark: 'trady', group: 'content', href: 'https://trady.efolusi.com', icon: 'mic', platIcon: 'monitor', holder: 'person' },
  { id: 'kongkow', name: 'Kongkow', mark: 'kongkow', group: 'content', href: 'https://kongkow.efolusi.com', icon: 'send', platIcon: 'monitor', holder: 'person' },
  { id: 'toolips', name: 'Toolips', mark: 'toolips', group: 'content', href: 'https://toolips.efolusi.com', icon: 'files', platIcon: 'monitor', holder: 'person' },
  { id: 'cuwan', name: 'Cuwan', mark: 'cuwan', group: 'experiments', href: 'https://cuwan.efolusi.com', icon: 'chart-candlestick', platIcon: 'monitor', holder: 'person' },
  { id: 'serv', name: 'Serv', mark: 'serv', group: 'experiments', href: 'https://serv.efolusi.com', icon: 'database', platIcon: 'code', holder: 'person' },
  { id: 'kidstream', name: 'Kidstream', mark: null, group: 'app', href: null, icon: 'play', platIcon: 'smartphone', holder: 'company' },
  { id: 'meridian', name: 'Meridian', mark: 'meridian', group: 'blocks', href: 'https://meridian.efolusi.com', icon: 'layers', platIcon: 'globe', holder: 'company' },
  { id: 'glamor', name: 'Glamor', mark: 'glamor', group: 'blocks', href: 'https://github.com/efolusi/glamor', icon: 'smartphone', source: true, platIcon: 'code', holder: 'company' },
  { id: 'design-tokens', name: 'Design Tokens', mark: 'design-tokens', group: 'blocks', href: 'https://github.com/efolusi/design-tokens', icon: 'sliders-horizontal', source: true, platIcon: 'file-text', holder: 'company' },
  { id: 'studio', name: 'Studio', mark: null, group: 'blocks', href: null, icon: 'layout-dashboard', platIcon: 'layers', holder: 'company' },
];

// The two product chains on the home page ("The products working together", Coming soon), hidden
// on 2026-12-25 and kept for later: true shows them again under each line's product list.
export const SHOW_CHAINS = false;

/* What the newest GitHub release of each command line carries to check it by, read from its release assets and the
   repository's attestations on 2026-12-23. Every one has a checksum file and a build attestation (SLSA provenance,
   made by its release workflow). `signed`: a signature over the checksums (checksums.txt.sig). The release lines on
   home and security name the signed ones from this list; test/release-checks.test.js names the releases read. */
export const RELEASE_CHECKS = {
  komando: { signed: true },
  cops: { signed: false },
  zoyya: { signed: false },
  trady: { signed: false },
  kongkow: { signed: true },
  toolips: { signed: true },
  cuwan: { signed: true },
};

/* How each command line installs besides its install script, read from each repository's README, the formulas of
   sgnd/homebrew-tap and the manifests of sgnd/scoop-bucket on 2026-12-24. The products page builds its install line
   from this list (installLine), so the line and the facts cannot drift apart. */
export const INSTALLS = {
  trady: ['Homebrew', 'Scoop'],
  kongkow: ['Homebrew', 'Scoop'],
  toolips: ['Scoop'],
  cuwan: ['Homebrew'],
};

/** "Installs with Homebrew, Scoop or the install script" / "Dipasang dengan Homebrew, Scoop, atau skrip instal", or
    null for a product not in INSTALLS. */
export function installLine(id, lang) {
  if (!INSTALLS[id]) return null;
  const script = lang === 'id' ? 'skrip instal' : 'the install script';
  const list = new Intl.ListFormat(lang === 'id' ? 'id' : 'en-GB', { type: 'disjunction' }).format([...INSTALLS[id], script]);
  return lang === 'id' ? `Dipasang dengan ${list}` : `Installs with ${list}`;
}

/* The command lines whose repository has an install script, read from each README on 2026-12-31. Zoyya ships packages. */
const INSTALL_SCRIPTS = ['komando', 'cops', 'trady', 'kongkow', 'toolips', 'cuwan'];

/** How to install a released command line, as one line for llms.txt, or null. */
export function installStep(id) {
  if (INSTALL_SCRIPTS.includes(id)) return `\`curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/${id}/main/install.sh | sh\``;
  return id === 'zoyya' ? 'the deb or rpm package from https://github.com/sgnd/zoyya/releases' : null;
}

/* The command lines whose repository holds an agent skill, read on 2026-12-31. */
const SKILLS = ['komando', 'cops', 'zoyya', 'trady', 'kongkow', 'toolips', 'cuwan', 'serv'];

/** The files a product keeps for AI agents: the llms.txt of its own site and its agent skill, each null without one. */
export function agentFiles({ id, href }) {
  const site = href === `https://${id}.efolusi.com` ? href : null;
  let skill = null;
  if (SKILLS.includes(id)) skill = `https://raw.githubusercontent.com/sgnd/${id}/main/skills/${id}/SKILL.md`;
  else if (id === 'meridian') skill = `${site}/skills/SKILL.md`;
  return { llms: site && `${site}/llms.txt`, skill };
}

/** The names of the products that sign their checksums, as a list in `lang` ("A, B and C" / "A, B, dan C"). */
export function signedProducts(lang) {
  const names = PRODUCTS.filter((p) => RELEASE_CHECKS[p.id]?.signed).map((p) => p.name);
  return new Intl.ListFormat(lang === 'id' ? 'id' : 'en-GB', { type: 'conjunction' }).format(names);
}

const en = {
  lang: 'en', other: 'id', otherName: 'Bahasa Indonesia',
  soon: 'Coming soon', free: 'Free', skip: 'Skip to main content',
  visit: 'Visit the site', source: 'Source on GitHub', noSite: 'Site coming soon',
  nav: { products: 'Products', about: 'About', security: 'Security', careers: 'Careers', token: 'Token' },
  signIn: 'Sign in', contactCta: 'Contact us',
  groups: {
    security: { name: 'Security and operations', icon: 'shield', who: 'For Dev/Sec/Ops teams, and the AI agents that work beside them.' },
    content: { name: 'Content', icon: 'video', who: 'For creators and small teams who post every week.' },
    experiments: { name: 'Experiments', icon: 'zap', who: 'Products outside the two lines, run on the same rules.' },
    app: { name: 'App', icon: 'smartphone', who: 'An app for phones and tablets, with no command line behind it.' },
    blocks: { name: 'Building blocks', icon: 'layers', who: 'The design systems every Efolusi product is built on.' },
    platform: { name: 'Platform', icon: 'key-round', who: 'What every paid app and cloud service shares.' },
  },
  p: {
    komando: { short: 'Servers, databases, clusters and secrets behind one safe command line.', long: 'One command line in front of your servers, databases, caches, queues, storage, clusters and VPNs. You and your AI agent use the same commands; passwords stay in an encrypted vault the agent never sees.', plat: 'macOS, Linux and Windows' },
    cops: { short: 'Security checks of your code, secrets, dependencies and infrastructure.', long: 'One scanner that checks code, secrets, dependencies and infrastructure from the inside, and tests running apps from the outside. It reads the rule formats of the tools you already use.', plat: 'macOS, Linux and Windows' },
    zoyya: { short: 'See and block which program connects where, on Linux.', long: 'A host firewall that shows which program opens which connection and proves which program it really is. On Linux, rules in one file you can read decide each connection. Strict modes block: silent-deny, and block-all, which goes back to the mode before after 60 seconds unless you confirm. Ask mode, which asks you, is coming soon, and so are macOS, Windows, and file system watch and device management for Windows, Android, iOS, Mac and Linux.', plat: 'Linux' },
    trady: { short: 'Cuts long recordings into short captioned clips, on your own machine.', long: 'Give Trady a long recording and it finds the minutes worth sharing, cuts them and burns in captions on your own machine, without uploading anything. Clips from YouTube and TikTok, and sharing through Kongkow, are coming soon.', plat: 'macOS, Linux and Windows' },
    kongkow: { short: 'Draft, schedule and publish your social posts from one command.', long: 'Write a post once, schedule it, and publish it to Telegram, Mastodon, Bluesky and a folder. The schedule runs on your own machine. Facebook, Instagram, X, Threads, LinkedIn, job boards, your feed and your DMs are coming soon.', plat: 'macOS, Linux and Windows' },
    toolips: { short: 'PDFs, images, QR codes, checksums and web checks, on your machine.', long: 'Merge, convert and compress PDFs and images, make QR codes, hash files and check TLS, HTTP, DNS and email records, without uploading a file. More everyday internet tools are coming soon.', plat: 'macOS, Linux and Windows' },
    cuwan: { short: 'Grid trading bots that run on your own machine, with your own exchange keys.', long: 'Run grid trading bots from your own machine on Binance spot and USD-M futures, live or on the testnet, and on the Hyperliquid testnet. Your exchange keys stay on your machine. Hyperliquid mainnet is coming soon. The only trading product we make.', plat: 'macOS and Linux' },
    serv: { short: 'Apps, databases and queues on a chain of nodes instead of one server.', long: 'Run apps, databases, key-value stores and queues on a chain of nodes instead of one always-on server. Every app stops at the same step limit on every node.', plat: 'Open source' },
    kidstream: { short: 'Videos for children from a list their parents approve, in a player of its own.', long: 'Parents pick the videos; children watch them in a player that stays inside that list.', plat: 'iPhone, iPad and Android' },
    meridian: { short: 'The web design system: React components and tokens on npm.', long: 'React components, tokens and icons for every Efolusi website, published on npm as @efolusi/meridian.', plat: 'Web, React' },
    glamor: { short: 'The SwiftUI design system for Mac, iPhone and iPad apps.', long: 'SwiftUI components and tokens for every Efolusi app on Mac, iPhone and iPad.', plat: 'SwiftUI' },
    'design-tokens': { short: 'One set of colour, type and spacing tokens under Meridian and Glamor.', long: 'The colours, type and spacing that Meridian and Glamor share, as one JSON source.', plat: 'JSON' },
    studio: { short: 'Ready-to-use templates on Meridian and Glamor. You add the logic.', long: 'Finished templates built on Meridian and Glamor, so a team only adds its own logic.', plat: 'Meridian and Glamor' },
  },
  footer: {
    routes: {
      h: 'Write to Efolusi',
      list: [
        ['users', 'Partnership', 'hi@efolusi.com', 'mailto:hi@efolusi.com?subject=Partnership'],
        ['file-text', 'Press', 'Open the press kit', 'about.html#press'],
        ['life-buoy', 'A product question', 'Find your product', 'products.html'],
        ['shield', 'A security report', 'security@efolusi.com', 'mailto:security@efolusi.com'],
      ],
    },
    tagline: 'PT Efolusi Dunia Teknologi makes software that runs on your own machine, for you and your AI agent. Made in Indonesia.',
    cols: [
      ['Products', [['Security and operations', 'products.html#security'], ['Content', 'products.html#content'], ['Experiments', 'products.html#experiments'], ['App', 'products.html#app'], ['Building blocks', 'products.html#blocks']]],
      ['Company', [['About', 'about.html'], ['Careers', `${LIVE}/en/careers`], ['Press kit', 'about.html#press'], ['Brand', `${LIVE}/en/brand`], ['Contact', 'contact.html']]],
      ['Trust', [['Security', 'security.html'], ['Report a flaw', 'security.html#report'], ['Status', 'security.html#status'], ['Token', `${LIVE}/en/token`]]],
      ['Legal', [['Privacy notice', `${LIVE}/en/privacy`], ['Terms of service', `${LIVE}/en/terms`]]],
    ],
    holders: '© {year} PT Efolusi Dunia Teknologi. Command lines © Sugeng Agung Suganda.', holdersLink: ['Who holds what', 'terms.html#licences'],
  },
  home: {
    title: 'Efolusi · Software that runs on your own machine',
    desc: 'Efolusi makes two lines of products, security and operations, and content, plus the design systems behind them. The command lines are open source and free.',
    h1: 'Tools for servers, security and content, on your own machine',
    lead: 'Every tool we build makes heavy work light. Efolusi builds two product lines and the design systems behind them, and every command line is open source and free.',
    facts: [['package', '13 products'], ['code', 'Open-source command lines'], ['globe', 'Made in Indonesia']],
    cta: 'See all products', cta2: 'How we keep it safe',
    art: { sec: 'Security and operations', machine: 'Your machine: you and your AI agent', account: 'Efolusi ID and Efolusi Pay', content: 'Content', alt: 'Isometric drawing: on one slab, the security and operations products, your laptop with an AI agent beside it, Efolusi ID with Efolusi Pay, and the content products, each joined to the next by a path.' },
    linesH: 'Two product lines for two kinds of work',
    linesLead: 'Each line is three products that cover one job from start to end. Each runs on your machine and keeps your keys there.',
    chains: {
      security: [['cops', 'Finds the flaw'], ['komando', 'Fixes it on the server'], ['zoyya', 'Watches each connection']],
      content: [['trady', 'Cuts the clip'], ['toolips', 'Prepares the files'], ['kongkow', 'Schedules and publishes']],
    },
    together: 'The products working together',
    moreH: 'More products and the design systems behind them',
    blocks: ['Every Efolusi product', 'Meridian for the web', 'Glamor for the apps', 'Design Tokens under both'],
    moreLead: 'Products outside the two lines, and the design systems every product is built on.',
    allCard: ['Every product on one page', 'Groups, platforms, releases and links to each site.', 'See all products'],
    why: 'What every product follows',
    statement: 'Every product we make is open source for transparency, <strong>self-hosted for ownership</strong>, private for protection and secure for trust, with a cloud for convenience and a paid plan so the work can last.',
    principles: [
      ['code', 'Open source', 'Read every line of each command line on GitHub and build it.'],
      ['hard-drive', 'Self-hosted', 'It runs on your machine or your own server, with your own keys.'],
      ['eye-off', 'Private', 'Usage data stays off unless you turn it on, in each product.'],
      ['shield-check', 'Secure', 'Flaws are fixed in private first, then announced in the open.'],
      ['cloud', 'Cloud', 'We run it for you. The cloud plan comes after the apps.'],
      ['banknote', 'Commercial', 'Paid apps keep the free core going, so command lines stay free.'],
    ],
    platH: 'One Efolusi ID and Efolusi Pay behind every product',
    platLead: 'The command lines are free. The paid apps and the cloud sign in with one Efolusi ID and bill through Efolusi Pay.',
    tiers: [['terminal', 'Command lines', 'Free and open source, on GitHub', 'free'], ['laptop', 'Apps for desktop and phone', 'The same core, with a window around it', 'soon'], ['cloud', 'Cloud', 'Run for you, with your Efolusi ID', 'soon']],
    platLink: ['Efolusi Pay terms', `${LIVE}/en/terms#pay`],
    platArt: { account: 'Efolusi ID', cli: 'Command lines: free', apps: 'Apps: Coming soon', cloud: 'Cloud: Coming soon', pay: 'Efolusi Pay', alt: 'Isometric drawing of two layers: on the Efolusi ID layer stand the account key, the command line, the apps and the cloud; the Efolusi Pay layer under it carries a payment card. Apps and cloud are marked coming soon.' },
    trustH: 'Security you can check',
    trustLead: 'How we handle flaws, releases and your data. The security page has the details.',
    trust: [
      ['mail', 'Reports to security@efolusi.com', 'Write to security@efolusi.com. We aim to answer within 72 hours and never discuss a flaw in public before it is fixed.'],
      ['package', 'Release files on GitHub', `Command-line releases are published on GitHub with checksums and a build attestation; ${signedProducts('en')} also sign their checksums.`],
      ['hard-drive', 'Your data on your own computer', 'The command lines keep your files and keys on your own computer. Usage data stays off unless you turn it on.'],
    ],
    trustLink: 'Read how we work on security', txtTitle: 'security.txt on efolusi.com',
    trustArt: { file: 'security.txt names the inbox', you: 'You, with a flaw to report', inbox: 'security@efolusi.com', alt: 'Isometric drawing: in one row, efolusi.com with security.txt lifted off it, the laptop of a person who found a flaw, and a private inbox marked security@efolusi.com; paths join the laptop to both.' },
    companyH: 'The $EFO token and working at Efolusi', tokenH: '$EFO on BNB Smart Chain', tokenBody: 'EFO is live on BNB Smart Chain and trades on Uniswap. This is the only contract address we publish.', tokenLink: 'About the token', copy: 'Copy the address', copied: 'Copied',
    jobsH: 'No open roles right now', jobsBody: 'If you like how we work, write and say hello anyway.', jobsLink: 'About working at Efolusi',
  },
  products: {
    title: 'Efolusi products: servers, security and content tools', desc: 'Every Efolusi product in five groups (security and operations, content, experiments, an app, the design systems), what each does and where to find it.',
    crumb: 'Products', h1: 'Every Efolusi product, in five groups',
    lead: 'Thirteen products and the platform under them. Each one links to its own site or its source on GitHub, or says when its site is coming.',
    jump: 'Jump to a group',
    platAccount: ['Efolusi ID', 'One sign-in for every product: profile, security and subscriptions.', 'Sign in', 'https://my.efolusi.com'],
    platPay: ['Efolusi Pay', 'Billing for the paid apps and cloud. Its terms are part of the Efolusi terms.', 'Read the terms', `${LIVE}/en/terms#pay`],
    priceH: 'Free to start, paid when you want more',
    priceLead: 'Every command line is free and open source. Paid apps and cloud add a window and a server around the same core.',
  },
  about: {
    title: 'About Efolusi, a software company from Indonesia', desc: 'PT Efolusi Dunia Teknologi is a software company in Serang, Indonesia. It builds and runs its own products, and their command lines are open source.',
    crumb: 'About', h1: 'A software company from Indonesia that runs what it builds',
    lead: 'PT Efolusi Dunia Teknologi builds and runs its own products. Every tool we build makes heavy work light. Their command lines are open source, published by their author in person, and we keep every product running.',
    art: { team: 'Our team in Indonesia', open: 'Open source on GitHub', run: 'Products we run ourselves', alt: 'Isometric drawing: two laptops send their work along paths to one shared repository on GitHub, and a path leads from it to a shelf with the marks of Komando, Kongkow and Cops.' },
    goalH: 'The goal: premium features that run on your own machine',
    goalLead: 'Many of the best tools on the internet run on someone else\u2019s server. We build them to run on yours, for people and for the AI agents that work with them.',
    lanes: [['terminal', 'Open-source command line', 'Free on GitHub. The core of every product.', 'free'], ['laptop', 'Paid apps', 'Desktop and phone apps on the same core.', 'soon'], ['cloud', 'Paid cloud', 'Run for you, on one Efolusi ID.', 'soon']],
    lanesTitle: 'How a product grows',
    valuesH: 'Four rules for everything we ship',
    values: [['user', 'We use it first', 'Every product started as a tool we needed ourselves.'], ['badge-check', 'Ships when it deserves to', 'If it does not make real work easier, it does not go out.'], ['wrench', 'Maintained, not abandoned', 'The people who wrote it keep it running.'], ['search', 'Real problems, not trends', 'We build for a job that keeps getting in the way.']],
    teamH: 'The people behind Efolusi', teamLead: 'Founder-led and hands-on. Decisions stay close to the products.',
    people: [['SA', 'Sugeng Agung Suganda', 'Founder and Chief Executive Officer', 'https://linkedin.com/in/sgnd', 'https://github.com/sgnd'], ['RF', 'Rakha Febryza Rasendriya', 'Co-founder', 'https://www.linkedin.com/in/rakha-fr/', 'https://github.com/RakhaFe21']],
    factsH: 'The company on paper',
    facts: [['house', 'Legal entity', 'PT Efolusi Dunia Teknologi'], ['globe', 'Headquarters', 'Serang, Indonesia'], ['mail', 'Email', 'hi@efolusi.com'], ['shield', 'Security reports', 'security@efolusi.com'], ['github', 'Open source', 'github.com/efolusi and github.com/sgnd'], ['file-text', 'Who holds what', 'The open-source command lines are published by Sugeng Agung Suganda. The apps, online services, websites, the Efolusi name, the owl and the design systems belong to PT Efolusi Dunia Teknologi.']],
    pressH: 'Press kit', pressLead: 'Marks, facts and a contact for anyone writing about us.',
    press: [['image', 'Brand assets', 'The owl, the wordmark, the product marks and the rules for using them.', 'Open the brand page', `${LIVE}/en/brand`], ['file-text', 'Company facts', 'Name, location, contacts and who holds which rights.', 'Read the facts', '#company'], ['mail', 'Press contact', 'Questions for a story go to the same inbox as everything else.', 'hi@efolusi.com', 'mailto:hi@efolusi.com']],
  },
  security: {
    title: 'Security at Efolusi: report a flaw, releases, status', desc: 'How Efolusi handles security flaws, release files and your data, how to report a flaw in private to security@efolusi.com, and the status of each service.',
    crumb: 'Security', h1: 'How Efolusi keeps your systems and data safe',
    lead: 'Our products touch servers, secrets and money. Here is how we handle flaws, releases and your data, and where to report a problem.',
    cta: 'Report a flaw', cta2: 'Read security.txt',
    art: { report: 'Reports to security@efolusi.com', vault: 'Secrets in an encrypted vault', release: 'Release files with checksums', alt: 'Isometric drawing: in a row, a mailbox with a shield marked security@efolusi.com, an encrypted vault and a release package with a checked seal; a laptop in front is joined to all three by paths.' },
    reportH: 'Report a flaw in private',
    steps: [['mail', 'Write to security@efolusi.com', 'Describe the flaw and how to see it. Please do not open a public issue.'], ['clock', 'We answer within 72 hours', 'We aim to confirm within 72 hours that we have your report.'], ['shield-check', 'We fix it, then say so', 'The release notes say a security fix shipped, without the way in. Findings stay in private repositories.']],
    buildH: 'How we build',
    build: [['lock', 'Secrets stay encrypted', 'Komando keeps passwords and keys in an encrypted vault that an AI agent never sees.'], ['key-round', 'Ready for quantum computers', 'Our rule: key exchange and signatures use hybrid post-quantum methods (ML-KEM with X25519, ML-DSA) wherever the platform supports them.'], ['eye-off', 'Usage data is opt-in', 'Off by default, asked once in a terminal, never sent from agents or CI, and never with your IP address.'], ['globe', 'No trackers on our sites', 'Our websites use Cloudflare Web Analytics only: no cookies and no tracking of you from one site to another.'], ['package', 'Release files you can verify', `Command-line releases come from GitHub with checksums and a build attestation. ${signedProducts('en')} also sign their checksums.`], ['users', 'A second reader on every change', 'Every pull request is read by a reviewer who did not write it before it merges.']],
    payH: 'Efolusi Pay security', payLead: 'Efolusi Pay has its own controls, sub-processor list, agreements and policies.',
    pay: [['shield', 'Security and trust', 'Controls and sub-processors', `${LIVE}/en/trust`], ['file-text', 'Data processing agreement', 'For business customers', null], ['activity', 'Service level agreement', 'What we commit to', null], ['circle-alert', 'Acceptable use policy', 'What Efolusi Pay may not be used for', null], ['file', 'Cookie policy', 'Which cookies Efolusi Pay uses', null]],
    statusH: 'Status of our services', statusLead: 'Every public service of Efolusi and its address. The status page checks them around the clock.', statusCta: 'Open the status page',
    cols: ['Service', 'Address', 'What it is'],
    services: [['efolusi.com', 'efolusi.com', 'This website'], ['Efolusi ID', 'my.efolusi.com', 'Sign-in for every product'], ['Komando', 'komando.efolusi.com', 'Product site'], ['Cops', 'cops.efolusi.com', 'Product site'], ['Zoyya', 'zoyya.efolusi.com', 'Product site'], ['Toolips', 'toolips.efolusi.com', 'Product site'], ['Kongkow', 'kongkow.efolusi.com', 'Product site'], ['Trady', 'trady.efolusi.com', 'Product site'], ['Cuwan', 'cuwan.efolusi.com', 'Product site'], ['Meridian', 'meridian.efolusi.com', 'Design system docs']],
    legalH: 'Legal documents',
    legal: [['Privacy notice', 'All products', `${LIVE}/en/privacy`], ['Privacy notice, Efolusi Pay part', 'Section on Efolusi Pay', `${LIVE}/en/privacy#pay`], ['Terms of service', 'All products', `${LIVE}/en/terms`], ['Terms of service, Efolusi Pay part', 'Section on Efolusi Pay', `${LIVE}/en/terms#pay`]],
  },
  contact: {
    title: 'Contact Efolusi: questions, press and security reports', desc: 'Write to Efolusi at hi@efolusi.com about a question, a partnership or press, and report a security flaw in private to security@efolusi.com.',
    crumb: 'Contact', h1: 'Contact Efolusi',
    lead: 'Questions, partnerships, press, or just hello. Our team reads every message.',
    art: { hi: 'hi@efolusi.com', sec: 'security@efolusi.com', alt: 'Isometric drawing: a laptop between two trays, one marked hi@efolusi.com for everything and one marked security@efolusi.com for security reports, with a path to each.' },
    formH: 'Send us a message',
    name: 'Name', email: 'Email', message: 'Message', emailHint: 'We only use it to answer you.',
    check: 'Security check by Cloudflare Turnstile', send: 'Send message', privacy: 'Privacy notice',
    boxesH: 'Or write to the right inbox',
    boxes: [['mail', 'hi@efolusi.com', 'Everything else: questions, partners, press, privacy and help.'], ['shield', 'security@efolusi.com', 'Security reports only, in private.'], ['life-buoy', 'Help with a product', 'Each product\u2019s own site has its docs and its way to ask for help.']],
    company: [['PT Efolusi Dunia Teknologi', 'Serang, Indonesia']],
    faqH: 'Questions people ask first',
    faq: [
      ['What is Efolusi?', 'A software company from Indonesia. We build our own products and run the services ourselves; their command lines are open source, published by their author in person. The legal name is PT Efolusi Dunia Teknologi.'],
      ['Where are you based?', "We're in Indonesia and work online."],
      ['Are you hiring?', 'Not right now: no role is open. If you like how we work, say hello through the form.'],
      ['I need help with a product. Where do I go?', 'Go to the product\u2019s own site: each one has its docs and its way to ask for help. This form is for everything else.'],
      ['Can we work together?', 'Yes. Send the idea through the form; rough is fine.'],
      ['Is it free?', 'Every command line is free and open source, on GitHub. The apps for desktop and phone and the cloud will be paid, and they are coming soon: they sign in with one Efolusi ID and bill through Efolusi Pay. The products page shows what each product offers today.'],
      ['Which systems do the products run on?', 'The command lines run on your own machine. Komando, Cops, Trady, Kongkow and Toolips run on macOS, Linux and Windows; Cuwan on macOS and Linux; Zoyya on Linux, with macOS and Windows coming soon. Kidstream is an app for iPhone, iPad and Android, and it is coming soon.'],
      ['Does my data leave my computer?', 'With the command lines, no. They keep your files and keys on your own computer, and usage data stays off unless you turn it on. Data leaves only where you send it: Kongkow publishes the posts you schedule, and Komando connects to the servers you name.'],
    ],
    forms: {
      sending: 'Sending\u2026', sent: 'Thanks. We\u2019ll be in touch soon.', failed: 'We couldn\u2019t send your message. Please try again in a moment.',
      closed: 'This form can\u2019t send messages right now. Please write to hi@efolusi.com.',
      need: { name: 'Enter your name.', email: 'Enter your email.', message: 'Write your message.' }, badEmail: 'That email doesn\u2019t look right.',
      fixOne: '1 field needs attention.', fixMany: '{n} fields need attention.',
      checkLabel: 'Security check for your message', checkMissing: 'Please complete the security check first. If you can\u2019t see it, reload the page.',
      checkFailed: 'The security check did not pass. Please try again.', checkDown: 'The security check isn\u2019t available right now. Please try again in a moment.',
      newsCheckLabel: 'Security check for subscribing', newsSent: 'Check your inbox. We sent you a link to confirm your subscription.',
      newsFailed: 'We couldn\u2019t subscribe you. Please try again in a moment.', newsClosed: 'The newsletter isn\u2019t open yet. Check back soon.',
    },
    newsH: 'Company news by email', newsBody: 'Product launches and company news, a few times a year, with a link to leave in every mail.', newsLabel: 'Email for the newsletter', subscribe: 'Subscribe',
  },
  rest: {
    crumbLegal: 'Legal', crumbBrand: 'Brand', crumbNews: 'Newsletter', allProducts: 'All products', do: 'Do', dont: 'Don\u2019t',
    owlAlt: 'The Efolusi owl mark',
    tokenAlt: 'Isometric drawing: the revenue wallet funds the dev wallet, which buys EFO back in the EFO/USDT pool and sends it to the burn address.',
    careersAlt: 'Isometric drawing: three desks, for code, AI and design, ship their work into one release.',
    careersDesks: ['Code', 'AI', 'Design'],
  },
};

const id = {
  lang: 'id', other: 'en', otherName: 'English',
  soon: 'Segera hadir', free: 'Gratis', skip: 'Langsung ke isi utama',
  visit: 'Kunjungi situs', source: 'Kode di GitHub', noSite: 'Situs segera hadir',
  nav: { products: 'Produk', about: 'Tentang', security: 'Keamanan', careers: 'Karier', token: 'Token' },
  signIn: 'Masuk', contactCta: 'Hubungi kami',
  groups: {
    security: { name: 'Keamanan dan operasi', icon: 'shield', who: 'Untuk tim Dev/Sec/Ops, serta agen AI yang bekerja bersama mereka.' },
    content: { name: 'Konten', icon: 'video', who: 'Untuk kreator dan tim kecil yang mengunggah setiap pekan.' },
    experiments: { name: 'Eksperimen', icon: 'zap', who: 'Produk di luar dua lini, dengan aturan yang sama.' },
    app: { name: 'Aplikasi', icon: 'smartphone', who: 'Aplikasi untuk ponsel dan tablet, tanpa command line di baliknya.' },
    blocks: { name: 'Fondasi', icon: 'layers', who: 'Design system yang menjadi dasar setiap produk Efolusi.' },
    platform: { name: 'Platform', icon: 'key-round', who: 'Yang dipakai bersama oleh setiap aplikasi berbayar dan layanan cloud.' },
  },
  p: {
    komando: { short: 'Server, database, cluster, dan rahasia di balik satu command line aman.', long: 'Satu command line di depan server, database, cache, antrean, penyimpanan, cluster, dan VPN Anda. Anda dan agen AI Anda memakai perintah yang sama; kata sandi tetap di brankas terenkripsi yang tidak pernah dilihat agen.', plat: 'macOS, Linux, dan Windows' },
    cops: { short: 'Pemeriksaan keamanan kode, rahasia, dependensi, dan infrastruktur Anda.', long: 'Satu pemindai yang memeriksa kode, rahasia, dependensi, dan infrastruktur dari dalam, serta menguji aplikasi yang berjalan dari luar. Pemindai ini membaca format aturan alat yang sudah Anda pakai.', plat: 'macOS, Linux, dan Windows' },
    zoyya: { short: 'Lihat dan blokir program mana tersambung ke mana, di Linux.', long: 'Firewall host yang menunjukkan program mana membuka sambungan mana dan membuktikan program itu yang sebenarnya. Di Linux, aturan dalam satu file yang bisa Anda baca memutuskan setiap sambungan. Mode ketat memblokir: silent-deny, serta block-all yang kembali ke mode sebelumnya setelah 60 detik kecuali Anda mengonfirmasi. Mode ask, yang bertanya kepada Anda, segera hadir, begitu pula macOS, Windows, serta pemantauan file system dan manajemen perangkat untuk Windows, Android, iOS, Mac, dan Linux.', plat: 'Linux' },
    trady: { short: 'Memotong rekaman panjang menjadi klip bertakarir, di komputer sendiri.', long: 'Berikan rekaman panjang, lalu Trady menemukan menit yang layak dibagikan, memotongnya, dan menambahkan takarir di komputer Anda, tanpa mengunggah apa pun. Klip dari YouTube dan TikTok, serta berbagi lewat Kongkow, segera hadir.', plat: 'macOS, Linux, dan Windows' },
    kongkow: { short: 'Tulis, jadwalkan, dan terbitkan unggahan media sosial dari satu perintah.', long: 'Tulis unggahan sekali, jadwalkan, lalu terbitkan ke Telegram, Mastodon, Bluesky, dan folder. Jadwalnya berjalan di komputer Anda sendiri. Facebook, Instagram, X, Threads, LinkedIn, portal lowongan kerja, feed, dan DM Anda segera hadir.', plat: 'macOS, Linux, dan Windows' },
    toolips: { short: 'PDF, gambar, kode QR, checksum, dan cek web, di komputer sendiri.', long: 'Gabungkan, ubah, dan kecilkan PDF dan gambar, buat kode QR, hitung hash file, serta periksa TLS, HTTP, DNS, dan data DNS untuk email, tanpa mengunggah file. Alat internet sehari-hari lainnya segera hadir.', plat: 'macOS, Linux, dan Windows' },
    cuwan: { short: 'Bot grid trading yang berjalan di komputer Anda, dengan kunci bursa Anda sendiri.', long: 'Jalankan bot grid trading dari komputer Anda sendiri di Binance spot dan USD-M futures, di akun sungguhan atau testnet, serta di testnet Hyperliquid. Kunci bursa tidak pernah keluar dari komputer Anda. Mainnet Hyperliquid segera hadir. Satu-satunya produk trading kami.', plat: 'macOS dan Linux' },
    serv: { short: 'Aplikasi, database, dan antrean di rantai node, bukan di satu server.', long: 'Jalankan aplikasi, database, key-value store, dan antrean di rantai node, bukan di satu server yang menyala terus. Setiap aplikasi berhenti di batas langkah yang sama di setiap node.', plat: 'Open source' },
    kidstream: { short: 'Video untuk anak dari daftar yang disetujui orang tua, dengan pemutar sendiri.', long: 'Orang tua memilih videonya; anak menontonnya di pemutar yang tidak keluar dari daftar itu.', plat: 'iPhone, iPad, dan Android' },
    meridian: { short: 'Design system web: komponen React dan token di npm.', long: 'Komponen React, token, dan ikon untuk setiap situs Efolusi, terbit di npm sebagai @efolusi/meridian.', plat: 'Web, React' },
    glamor: { short: 'Design system SwiftUI untuk aplikasi Mac, iPhone, dan iPad.', long: 'Komponen dan token SwiftUI untuk setiap aplikasi Efolusi di Mac, iPhone, dan iPad.', plat: 'SwiftUI' },
    'design-tokens': { short: 'Satu set token warna, huruf, dan jarak di bawah Meridian dan Glamor.', long: 'Warna, huruf, dan jarak yang dipakai bersama oleh Meridian dan Glamor, dalam satu sumber JSON.', plat: 'JSON' },
    studio: { short: 'Template siap pakai di atas Meridian dan Glamor. Anda tinggal menambah logika.', long: 'Template jadi di atas Meridian dan Glamor, sehingga tim cukup menambah logikanya sendiri.', plat: 'Meridian dan Glamor' },
  },
  footer: {
    routes: {
      h: 'Tulis ke Efolusi',
      list: [
        ['users', 'Kemitraan', 'hi@efolusi.com', 'mailto:hi@efolusi.com?subject=Kemitraan'],
        ['file-text', 'Pers', 'Buka kit pers', 'about.html#press'],
        ['life-buoy', 'Pertanyaan soal produk', 'Cari produk Anda', 'products.html'],
        ['shield', 'Laporan keamanan', 'security@efolusi.com', 'mailto:security@efolusi.com'],
      ],
    },
    tagline: 'PT Efolusi Dunia Teknologi membuat perangkat lunak yang berjalan di komputer Anda sendiri, untuk Anda dan agen AI Anda. Dibuat di Indonesia.',
    cols: [
      ['Produk', [['Keamanan dan operasi', 'products.html#security'], ['Konten', 'products.html#content'], ['Eksperimen', 'products.html#experiments'], ['Aplikasi', 'products.html#app'], ['Fondasi', 'products.html#blocks']]],
      ['Perusahaan', [['Tentang', 'about.html'], ['Karier', `${LIVE}/id/careers`], ['Kit pers', 'about.html#press'], ['Brand', `${LIVE}/id/brand`], ['Kontak', 'contact.html']]],
      ['Kepercayaan', [['Keamanan', 'security.html'], ['Laporkan celah', 'security.html#report'], ['Status', 'security.html#status'], ['Token', `${LIVE}/id/token`]]],
      ['Legal', [['Pemberitahuan privasi', `${LIVE}/id/privacy`], ['Ketentuan layanan', `${LIVE}/id/terms`]]],
    ],
    holders: '© {year} PT Efolusi Dunia Teknologi. Command line © Sugeng Agung Suganda.', holdersLink: ['Pemegang hak', 'terms.html#licences'],
  },
  home: {
    title: 'Efolusi · Perangkat lunak di komputer Anda sendiri',
    desc: 'Efolusi membuat dua lini produk, keamanan dan operasi serta konten, beserta design system di baliknya. Command line-nya open source dan gratis.',
    h1: 'Alat untuk server, keamanan, dan konten, di komputer Anda sendiri',
    lead: 'Setiap alat buatan kami membuat pekerjaan berat menjadi ringan. Efolusi membangun dua lini produk dan design system di baliknya, dan setiap command line open source dan gratis.',
    facts: [['package', '13 produk'], ['code', 'Command line open source'], ['globe', 'Dibuat di Indonesia']],
    cta: 'Lihat semua produk', cta2: 'Cara kami menjaga keamanan',
    art: { sec: 'Keamanan dan operasi', machine: 'Komputer Anda: Anda dan agen AI', account: 'Efolusi ID dan Efolusi Pay', content: 'Konten', alt: 'Gambar isometrik: di satu alas, produk keamanan dan operasi, laptop Anda dengan agen AI di sebelahnya, Efolusi ID dengan Efolusi Pay, dan produk konten, masing-masing tersambung ke yang berikutnya oleh satu jalur.' },
    linesH: 'Dua lini produk untuk dua jenis pekerjaan',
    linesLead: 'Setiap lini berisi tiga produk yang menangani satu pekerjaan dari awal sampai akhir. Semuanya berjalan di komputer Anda dan menyimpan kunci Anda di sana.',
    chains: {
      security: [['cops', 'Menemukan celah'], ['komando', 'Memperbaikinya di server'], ['zoyya', 'Mengawasi tiap sambungan']],
      content: [['trady', 'Memotong klip'], ['toolips', 'Menyiapkan file'], ['kongkow', 'Menjadwalkan dan menerbitkan']],
    },
    together: 'Produk saling terhubung',
    moreH: 'Produk lain dan design system di baliknya',
    blocks: ['Setiap produk Efolusi', 'Meridian untuk web', 'Glamor untuk aplikasi', 'Design Tokens di bawah keduanya'],
    moreLead: 'Produk di luar dua lini, serta design system yang menjadi dasar setiap produk.',
    allCard: ['Semua produk dalam satu halaman', 'Kelompok, platform, rilis, dan tautan ke tiap situs.', 'Lihat semua produk'],
    why: 'Yang dipegang setiap produk',
    statement: 'Setiap produk kami open source demi keterbukaan, <strong>bisa dijalankan sendiri demi kepemilikan</strong>, privat demi perlindungan, dan aman demi kepercayaan, dengan cloud demi kemudahan dan paket berbayar agar pekerjaan ini bertahan.',
    principles: [
      ['code', 'Open source', 'Setiap baris command line bisa dibaca dan di-build dari GitHub.'],
      ['hard-drive', 'Dijalankan sendiri', 'Berjalan di komputer atau server Anda sendiri, dengan kunci Anda.'],
      ['eye-off', 'Privat', 'Data pemakaian tetap mati sampai Anda sendiri menyalakannya.'],
      ['shield-check', 'Aman', 'Celah diperbaiki secara tertutup dulu, lalu diumumkan terbuka.'],
      ['cloud', 'Cloud', 'Kami jalankan untuk Anda. Paket cloud hadir setelah aplikasinya.'],
      ['banknote', 'Komersial', 'Aplikasi berbayar membiayai inti gratisnya agar tetap berjalan.'],
    ],
    platH: 'Satu Efolusi ID dan Efolusi Pay di balik setiap produk',
    platLead: 'Command line-nya gratis. Aplikasi dan cloud berbayar masuk dengan satu Efolusi ID dan ditagih melalui Efolusi Pay.',
    tiers: [['terminal', 'Command line', 'Gratis dan open source, di GitHub', 'free'], ['laptop', 'Aplikasi desktop dan ponsel', 'Inti yang sama, dengan jendela di sekitarnya', 'soon'], ['cloud', 'Cloud', 'Dijalankan untuk Anda, dengan Efolusi ID Anda', 'soon']],
    platLink: ['Ketentuan Efolusi Pay', `${LIVE}/id/terms#pay`],
    platArt: { account: 'Efolusi ID', cli: 'Command line: gratis', apps: 'Aplikasi: Segera hadir', cloud: 'Cloud: Segera hadir', pay: 'Efolusi Pay', alt: 'Gambar isometrik dua lapis: di lapis Efolusi ID berdiri kunci akun, command line, aplikasi, dan cloud; lapis Efolusi Pay di bawahnya membawa kartu pembayaran. Aplikasi dan cloud bertanda segera hadir.' },
    trustH: 'Keamanan yang bisa Anda periksa',
    trustLead: 'Cara kami menangani celah, rilis, dan data Anda. Rinciannya ada di halaman keamanan.',
    trust: [
      ['mail', 'Laporan ke security@efolusi.com', 'Tulis ke security@efolusi.com. Kami berusaha menjawab dalam 72 jam dan tidak membahas celah di depan umum sebelum diperbaiki.'],
      ['package', 'File rilis di GitHub', `Rilis command line terbit di GitHub dengan checksum dan atestasi build; ${signedProducts('id')} juga menandatangani checksum-nya.`],
      ['hard-drive', 'Data Anda di komputer sendiri', 'Command line menyimpan file dan kunci Anda di komputer sendiri. Data pemakaian mati kecuali Anda menyalakannya.'],
    ],
    trustLink: 'Baca cara kami bekerja soal keamanan', txtTitle: 'security.txt di efolusi.com',
    trustArt: { file: 'security.txt menyebut kotak masuknya', you: 'Anda, dengan celah untuk dilaporkan', inbox: 'security@efolusi.com', alt: 'Gambar isometrik: dalam satu baris, efolusi.com dengan security.txt terangkat di atasnya, laptop orang yang menemukan celah, dan kotak masuk tertutup bertanda security@efolusi.com; jalur menyambungkan laptop ke keduanya.' },
    companyH: 'Token $EFO dan bekerja di Efolusi', tokenH: '$EFO di BNB Smart Chain', tokenBody: 'EFO aktif di BNB Smart Chain dan diperdagangkan di Uniswap. Ini satu-satunya alamat kontrak yang kami terbitkan.', tokenLink: 'Tentang token', copy: 'Salin alamat', copied: 'Tersalin',
    jobsH: 'Saat ini tidak ada posisi terbuka', jobsBody: 'Kalau Anda suka cara kami bekerja, Anda tetap bisa menulis dan menyapa kami.', jobsLink: 'Tentang bekerja di Efolusi',
  },
  products: {
    title: 'Produk Efolusi: alat untuk server, keamanan, dan konten', desc: 'Semua produk Efolusi dalam lima kelompok (keamanan dan operasi, konten, eksperimen, aplikasi, design system), fungsi tiap produk, dan tempat menemukannya.',
    crumb: 'Produk', h1: 'Semua produk Efolusi, dalam lima kelompok',
    lead: 'Tiga belas produk dan platform di bawahnya. Setiap produk tertaut ke situsnya sendiri atau ke kodenya di GitHub, atau memberi tahu kapan situsnya hadir.',
    jump: 'Lompat ke kelompok',
    platAccount: ['Efolusi ID', 'Satu kali masuk untuk setiap produk: profil, keamanan, dan langganan.', 'Masuk', 'https://my.efolusi.com'],
    platPay: ['Efolusi Pay', 'Penagihan untuk aplikasi dan cloud berbayar. Ketentuannya bagian dari ketentuan Efolusi.', 'Baca ketentuannya', `${LIVE}/id/terms#pay`],
    priceH: 'Gratis untuk mulai, berbayar bila Anda butuh lebih',
    priceLead: 'Setiap command line gratis dan open source. Aplikasi dan cloud berbayar menambahkan jendela dan server di sekitar inti yang sama.',
  },
  about: {
    title: 'Tentang Efolusi, perusahaan perangkat lunak dari Indonesia', desc: 'PT Efolusi Dunia Teknologi adalah perusahaan perangkat lunak di Indonesia yang membangun dan menjalankan produknya sendiri.',
    crumb: 'Tentang', h1: 'Perusahaan perangkat lunak dari Indonesia yang menjalankan buatannya sendiri',
    lead: 'PT Efolusi Dunia Teknologi membangun dan menjalankan produknya sendiri. Setiap alat buatan kami membuat pekerjaan berat menjadi ringan. Command line-nya open source dan diterbitkan oleh pembuatnya secara pribadi, dan kami menjaga setiap produk tetap berjalan.',
    art: { team: 'Tim kami di Indonesia', open: 'Open source di GitHub', run: 'Produk yang kami jalankan sendiri', alt: 'Gambar isometrik: dua laptop mengirim pekerjaannya lewat jalur ke satu repositori bersama di GitHub, lalu satu jalur dari sana menuju rak berisi logo Komando, Kongkow, dan Cops.' },
    goalH: 'Tujuannya: fitur premium yang berjalan di komputer Anda sendiri',
    goalLead: 'Banyak alat terbaik di internet berjalan di server orang lain. Kami membangunnya agar berjalan di server Anda, untuk orang dan untuk agen AI yang bekerja bersama mereka.',
    lanes: [['terminal', 'Command line open source', 'Gratis di GitHub. Inti setiap produk.', 'free'], ['laptop', 'Aplikasi berbayar', 'Aplikasi desktop dan ponsel di atas inti yang sama.', 'soon'], ['cloud', 'Cloud berbayar', 'Dijalankan untuk Anda, dengan satu Efolusi ID.', 'soon']],
    lanesTitle: 'Cara sebuah produk tumbuh',
    valuesH: 'Empat aturan untuk semua yang kami rilis',
    values: [['user', 'Kami pakai lebih dulu', 'Setiap produk berawal dari alat yang kami butuhkan sendiri.'], ['badge-check', 'Rilis kalau sudah layak', 'Kalau tidak membuat pekerjaan nyata lebih mudah, tidak kami rilis.'], ['wrench', 'Dirawat, tidak ditinggalkan', 'Orang yang menulisnya yang menjaganya tetap jalan.'], ['search', 'Masalah nyata, bukan tren', 'Kami membangun untuk pekerjaan yang terus mengganggu.']],
    teamH: 'Orang di balik Efolusi', teamLead: 'Dipimpin pendiri dan turun langsung. Keputusan tetap dekat dengan produk.',
    people: [['SA', 'Sugeng Agung Suganda', 'Pendiri dan Chief Executive Officer', 'https://linkedin.com/in/sgnd', 'https://github.com/sgnd'], ['RF', 'Rakha Febryza Rasendriya', 'Salah satu pendiri', 'https://www.linkedin.com/in/rakha-fr/', 'https://github.com/RakhaFe21']],
    factsH: 'Perusahaan di atas kertas',
    facts: [['house', 'Badan hukum', 'PT Efolusi Dunia Teknologi'], ['globe', 'Kantor pusat', 'Serang, Indonesia'], ['mail', 'Email', 'hi@efolusi.com'], ['shield', 'Laporan keamanan', 'security@efolusi.com'], ['github', 'Open source', 'github.com/efolusi dan github.com/sgnd'], ['file-text', 'Pemegang hak', 'Command line open source diterbitkan oleh Sugeng Agung Suganda. Aplikasi, layanan daring, situs web, nama Efolusi, logo burung hantu, dan design system adalah milik PT Efolusi Dunia Teknologi.']],
    pressH: 'Kit pers', pressLead: 'Logo, fakta, dan kontak untuk siapa pun yang menulis tentang kami.',
    press: [['image', 'Aset brand', 'Burung hantu, wordmark, logo produk, dan aturan memakainya.', 'Buka halaman brand', `${LIVE}/id/brand`], ['file-text', 'Fakta perusahaan', 'Nama, lokasi, kontak, dan siapa memegang hak apa.', 'Baca faktanya', '#company'], ['mail', 'Kontak pers', 'Pertanyaan untuk liputan masuk ke kotak yang sama dengan pesan lain.', 'hi@efolusi.com', 'mailto:hi@efolusi.com']],
  },
  security: {
    title: 'Keamanan di Efolusi: lapor celah, rilis, dan status', desc: 'Cara Efolusi menangani celah keamanan, file rilis, dan data Anda, cara melaporkan celah secara tertutup ke security@efolusi.com, serta status tiap layanan.',
    crumb: 'Keamanan', h1: 'Cara Efolusi menjaga sistem dan data Anda',
    lead: 'Produk kami menyentuh server, rahasia, dan uang. Berikut cara kami menangani celah, rilis, dan data Anda, serta ke mana melaporkan masalah.',
    cta: 'Laporkan celah', cta2: 'Baca security.txt',
    art: { report: 'Laporan ke security@efolusi.com', vault: 'Rahasia di brankas terenkripsi', release: 'File rilis dengan checksum', alt: 'Gambar isometrik: dalam satu baris, kotak surat berperisai bertanda security@efolusi.com, brankas terenkripsi, dan paket rilis bersegel terperiksa; laptop di depan tersambung ke ketiganya lewat jalur.' },
    reportH: 'Laporkan celah secara tertutup',
    steps: [['mail', 'Tulis ke security@efolusi.com', 'Jelaskan celahnya dan cara melihatnya. Mohon jangan membuka issue publik.'], ['clock', 'Kami menjawab dalam 72 jam', 'Kami berusaha memastikan dalam 72 jam bahwa laporan Anda sudah kami terima.'], ['shield-check', 'Kami perbaiki, lalu kami umumkan', 'Catatan rilis menyebut ada perbaikan keamanan, tanpa cara masuknya. Temuan tetap di repositori privat.']],
    buildH: 'Cara kami membangun',
    build: [['lock', 'Rahasia tetap terenkripsi', 'Komando menyimpan kata sandi dan kunci di brankas terenkripsi yang tidak pernah dilihat agen AI.'], ['key-round', 'Siap untuk komputer kuantum', 'Aturan kami: pertukaran kunci dan tanda tangan memakai metode pascakuantum hibrida (ML-KEM dengan X25519, ML-DSA) di mana pun platformnya mendukung.'], ['eye-off', 'Data pemakaian atas izin Anda', 'Mati secara bawaan, ditanyakan sekali di terminal, tidak pernah dikirim dari agen atau CI, dan tidak pernah dengan alamat IP Anda.'], ['globe', 'Tanpa pelacak di situs kami', 'Situs kami hanya memakai Cloudflare Web Analytics: tanpa cookie dan tanpa pelacakan Anda dari satu situs ke situs lain.'], ['package', 'File rilis yang bisa diverifikasi', `Rilis command line datang dari GitHub dengan checksum dan atestasi build. ${signedProducts('id')} juga menandatangani checksum-nya.`], ['users', 'Pembaca kedua di setiap perubahan', 'Setiap pull request dibaca peninjau yang tidak menulisnya sebelum digabung.']],
    payH: 'Keamanan Efolusi Pay', payLead: 'Efolusi Pay punya kontrol, daftar subprosesor, perjanjian, dan kebijakannya sendiri.',
    pay: [['shield', 'Keamanan dan kepercayaan', 'Kontrol dan subprosesor', `${LIVE}/id/trust`], ['file-text', 'Perjanjian pemrosesan data', 'Untuk pelanggan bisnis', null], ['activity', 'Perjanjian tingkat layanan', 'Komitmen kami', null], ['circle-alert', 'Kebijakan penggunaan yang dapat diterima', 'Untuk apa Efolusi Pay tidak boleh dipakai', null], ['file', 'Kebijakan cookie', 'Cookie yang dipakai Efolusi Pay', null]],
    statusH: 'Status layanan kami', statusLead: 'Setiap layanan publik Efolusi beserta alamatnya. Halaman status memeriksanya sepanjang waktu.', statusCta: 'Buka halaman status',
    cols: ['Layanan', 'Alamat', 'Isinya'],
    services: [['efolusi.com', 'efolusi.com', 'Situs ini'], ['Efolusi ID', 'my.efolusi.com', 'Masuk untuk setiap produk'], ['Komando', 'komando.efolusi.com', 'Situs produk'], ['Cops', 'cops.efolusi.com', 'Situs produk'], ['Zoyya', 'zoyya.efolusi.com', 'Situs produk'], ['Toolips', 'toolips.efolusi.com', 'Situs produk'], ['Kongkow', 'kongkow.efolusi.com', 'Situs produk'], ['Trady', 'trady.efolusi.com', 'Situs produk'], ['Cuwan', 'cuwan.efolusi.com', 'Situs produk'], ['Meridian', 'meridian.efolusi.com', 'Dokumentasi design system']],
    legalH: 'Dokumen legal',
    legal: [['Pemberitahuan privasi', 'Semua produk', `${LIVE}/id/privacy`], ['Pemberitahuan privasi, bagian Efolusi Pay', 'Bagian tentang Efolusi Pay', `${LIVE}/id/privacy#pay`], ['Ketentuan layanan', 'Semua produk', `${LIVE}/id/terms`], ['Ketentuan layanan, bagian Efolusi Pay', 'Bagian tentang Efolusi Pay', `${LIVE}/id/terms#pay`]],
  },
  contact: {
    title: 'Kontak Efolusi: pertanyaan, pers, dan laporan keamanan', desc: 'Tulis ke Efolusi di hi@efolusi.com untuk pertanyaan, kemitraan, atau pers, dan laporkan celah keamanan secara tertutup ke security@efolusi.com.',
    crumb: 'Kontak', h1: 'Hubungi Efolusi',
    lead: 'Pertanyaan, kemitraan, pers, atau sekadar menyapa. Tim kami membaca setiap pesan.',
    art: { hi: 'hi@efolusi.com', sec: 'security@efolusi.com', alt: 'Gambar isometrik: laptop di antara dua baki, satu bertanda hi@efolusi.com untuk semua hal dan satu bertanda security@efolusi.com untuk laporan keamanan, dengan jalur ke masing-masing.' },
    formH: 'Kirim pesan kepada kami',
    name: 'Nama', email: 'Email', message: 'Pesan', emailHint: 'Hanya kami pakai untuk membalas Anda.',
    check: 'Pemeriksaan keamanan oleh Cloudflare Turnstile', send: 'Kirim pesan', privacy: 'Pemberitahuan privasi',
    boxesH: 'Atau tulis ke kotak yang tepat',
    boxes: [['mail', 'hi@efolusi.com', 'Semua hal lain: pertanyaan, mitra, pers, privasi, dan bantuan.'], ['shield', 'security@efolusi.com', 'Khusus laporan keamanan, secara tertutup.'], ['life-buoy', 'Bantuan untuk produk', 'Situs tiap produk punya dokumentasi dan cara meminta bantuannya sendiri.']],
    company: [['PT Efolusi Dunia Teknologi', 'Serang, Indonesia']],
    faqH: 'Pertanyaan yang paling sering muncul',
    faq: [
      ['Apa itu Efolusi?', 'Perusahaan perangkat lunak dari Indonesia. Kami membangun produk sendiri dan menjalankan layanannya sendiri; command line-nya open source dan diterbitkan oleh pembuatnya secara pribadi. Nama resminya PT Efolusi Dunia Teknologi.'],
      ['Di mana kantor kalian?', 'Kami di Indonesia dan bekerja daring.'],
      ['Apakah sedang merekrut?', 'Tidak untuk saat ini: tidak ada posisi terbuka. Kalau Anda suka cara kami bekerja, sapa kami lewat formulir.'],
      ['Saya butuh bantuan soal produk. Ke mana?', 'Buka situs produk itu: masing-masing punya dokumentasi dan cara meminta bantuannya sendiri. Formulir ini untuk semua hal lain.'],
      ['Bisakah kita bekerja sama?', 'Bisa. Kirim idenya lewat formulir; kasar pun tidak apa-apa.'],
      ['Apakah gratis?', 'Setiap command line gratis dan open source, di GitHub. Aplikasi desktop dan ponsel serta cloud akan berbayar dan segera hadir: keduanya masuk dengan satu Efolusi ID dan ditagih melalui Efolusi Pay. Halaman produk menunjukkan apa yang ditawarkan setiap produk saat ini.'],
      ['Produknya berjalan di sistem apa saja?', 'Command line-nya berjalan di komputer Anda sendiri. Komando, Cops, Trady, Kongkow, dan Toolips berjalan di macOS, Linux, dan Windows; Cuwan di macOS dan Linux; Zoyya di Linux, dengan macOS dan Windows segera hadir. Kidstream adalah aplikasi untuk iPhone, iPad, dan Android, dan segera hadir.'],
      ['Apakah data saya keluar dari komputer saya?', 'Lewat command line, tidak. Command line menyimpan file dan kunci Anda di komputer Anda sendiri, dan data pemakaian mati kecuali Anda menyalakannya. Data hanya keluar ke tempat yang Anda tuju: Kongkow menerbitkan unggahan yang Anda jadwalkan, dan Komando tersambung ke server yang Anda sebutkan.'],
    ],
    forms: {
      sending: 'Mengirim\u2026', sent: 'Terima kasih. Kami segera menghubungi Anda.', failed: 'Pesannya belum bisa terkirim. Coba lagi sebentar lagi.',
      closed: 'Formulir ini sedang tidak bisa mengirim pesan. Silakan tulis ke hi@efolusi.com.',
      need: { name: 'Nama wajib diisi.', email: 'Email wajib diisi.', message: 'Pesan wajib diisi.' }, badEmail: 'Alamat emailnya sepertinya kurang tepat.',
      fixOne: '1 isian perlu diperbaiki.', fixMany: '{n} isian perlu diperbaiki.',
      checkLabel: 'Pemeriksaan keamanan untuk pesan Anda', checkMissing: 'Selesaikan pemeriksaan keamanan terlebih dahulu. Jika tidak tampil, muat ulang halaman.',
      checkFailed: 'Pemeriksaan keamanan belum lolos. Coba lagi.', checkDown: 'Pemeriksaan keamanan belum bisa dijalankan. Coba lagi sebentar lagi.',
      newsCheckLabel: 'Pemeriksaan keamanan untuk berlangganan', newsSent: 'Periksa kotak masuk email. Kami mengirim tautan untuk mengonfirmasi langganan.',
      newsFailed: 'Belum bisa mendaftarkan Anda. Coba lagi sebentar lagi.', newsClosed: 'Langganan belum dibuka. Silakan cek lagi nanti.',
    },
    newsH: 'Kabar perusahaan lewat email', newsBody: 'Peluncuran produk dan kabar perusahaan, beberapa kali setahun, dengan tautan berhenti di setiap email.', newsLabel: 'Email untuk buletin', subscribe: 'Berlangganan',
  },
  rest: {
    crumbLegal: 'Legal', crumbBrand: 'Brand', crumbNews: 'Buletin', allProducts: 'Semua produk', do: 'Lakukan', dont: 'Jangan',
    owlAlt: 'Logo burung hantu Efolusi',
    tokenAlt: 'Gambar isometrik: wallet pendapatan mendanai dev wallet, yang membeli kembali EFO di pool EFO/USDT lalu mengirimnya ke alamat burn.',
    careersAlt: 'Gambar isometrik: tiga meja kerja, untuk kode, AI, dan desain, mengirim hasilnya ke satu rilis.',
    careersDesks: ['Kode', 'AI', 'Desain'],
  },
};

export const LOCALES = { en, id };
