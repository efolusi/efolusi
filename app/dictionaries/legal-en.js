/*
 * The Terms of service and Privacy notice of efolusi.com, English: the base text (legal-base-en.js) and the
 * parts of this site: efolusi.com itself, Efolusi ID at my.efolusi.com, Komando, Zoyya, Serv and Efolusi Pay.
 * See docs/legal-base.md. Keep legal-id.js in step: the same section ids, the same facts.
 */

import { ADDRESS, EMAIL, ENTITY, googleAnalytics, privacy as basePrivacy, terms as baseTerms, webAnalytics } from './legal-base-en.js';
import { composeLegal } from '../lib/legal-compose.js';

const LINKS = { terms: '/{lang}/terms', privacy: '/{lang}/privacy' };
const PAGE_META_LINE = `${ENTITY} · Last updated 28 November 2026`;
const TRUST_META_LINE = `${ENTITY} · Last updated 25 December 2026`;
const DRAFT = '**Draft: pending legal review and not yet in effect.**';

export const terms = composeLegal(baseTerms, {
  links: LINKS,
  updated: '2026-12-28',
  uses: ['serviceExamples', 'lawExamples', 'tradingLoss', 'accountChanges'], // efolusi.com has Efolusi ID accounts, a newsletter, a token and Pay
  meta: {
    title: 'Terms of service · Efolusi',
    description: 'The terms for the Efolusi products: the base text for every product, and the parts for efolusi.com, Efolusi ID, Komando, Zoyya, Serv and Efolusi Pay.'
  },
  title: 'Efolusi terms of service',
  scope: [
    {
      ul: [
        '**efolusi.com**, this website. See [efolusi.com](#site) and [The $EFO token](#token).',
        '**Efolusi ID** at my.efolusi.com. See [Efolusi ID](#account).',
        '**Komando.** See [Komando](#komando).',
        '**Zoyya.** See [Zoyya](#zoyya).',
        '**Serv.** See [Serv](#serv).',
        '**Efolusi Pay**, the payment service for Efolusi products. See [Efolusi Pay](#pay).'
      ]
    },
    'Trady, Cuwan, Toolips and Kongkow publish their own terms and privacy notice on their sites. Where those differ from this page on a matter of that product, the product page prevails.',
    {
      ul: [
        'Trady: [terms](https://trady.efolusi.com/{lang}/terms) and [privacy notice](https://trady.efolusi.com/{lang}/privacy)',
        'Cuwan: [terms](https://cuwan.efolusi.com/{lang}/terms), [privacy notice](https://cuwan.efolusi.com/{lang}/privacy) and [risk disclosure](https://cuwan.efolusi.com/{lang}/risk)',
        'Toolips: [terms](https://toolips.efolusi.com/{lang}/terms) and [privacy notice](https://toolips.efolusi.com/{lang}/privacy)',
        'Kongkow: [terms](https://kongkow.efolusi.com/terms) and [privacy notice](https://kongkow.efolusi.com/privacy)'
      ]
    },
    'Meridian, our design system, is open source under the Apache License 2.0, and that licence governs its use.'
  ],
  sections: [
    {
      id: 'account',
      head: 'Efolusi ID',
      blocks: [
        'Efolusi ID at my.efolusi.com is one account for the Efolusi services that offer sign-in. It is free.',
        'You must be at least 18 years old to create an account. Give accurate details when you sign up and keep your email address current, because it is how we reach you.',
        'When you sign in to a service with your account, my.efolusi.com tells that service who you are. The [privacy notice](/{lang}/privacy#account) says what it shares.',
        `Keep your password private, and turn on two-step verification with an authenticator app. You are responsible for what happens under your account. If you think someone else has access to it, change your password and tell us at ${EMAIL}.`,
        'To close your account, sign in at [my.efolusi.com/account/delete](https://my.efolusi.com/account/delete) and confirm. The account is deleted 7 days later, and until then you can cancel with the link we email you. After that it cannot be undone. The [privacy notice](/{lang}/privacy#deletion) says what is deleted and what is kept.',
        'We may suspend or close an account that breaks these terms, that the law requires us to close, or that puts our services or other people at risk. Unless it is urgent or unlawful to do so, we tell you first.'
      ]
    },
    {
      id: 'komando',
      head: 'Komando',
      blocks: [
        'Komando is one open-source command line for servers, databases, caches, queues, storage, clusters and VPNs. Its licence is the GNU Affero General Public License, version 3 (AGPL-3.0). You and your AI agent run it on your own computer, so the section [Software that runs on your device](#device) applies to it.',
        "Passwords stay in an encrypted vault, and no Komando command shows one to an AI agent; a program that runs as your own user can still read the vault's key (Komando's docs, Settings, Limits).",
        'The Komando apps for Mac, iPhone and iPad are coming soon; these terms will cover them when they are released. There is no web app.',
        'Use Komando only on servers and services that you own or may manage. Its site is [komando.efolusi.com](https://komando.efolusi.com).'
      ]
    },
    {
      id: 'zoyya',
      head: 'Zoyya',
      blocks: [
        'Zoyya is an open-source command line that shows which program on your computer talks to which host, and blocks connections by your rules. Its licence is the GNU Affero General Public License, version 3 (AGPL-3.0); its kernel programs are under the GNU General Public License, version 2 only (GPL-2.0-only). You and your AI agent run it on your own computer, so the section [Software that runs on your device](#device) applies to it.',
        'Zoyya runs as root on Linux and does not hold back every connection: at boot the network is open until its service, zoyyad, runs, and it stays open if zoyyad fails to start. Connections of a container with its own network namespace are not held for a decision.',
        'Zoyya runs on Linux (amd64 and arm64). Support for macOS and Windows, the mode that asks before a connection, and the Zoyya apps are coming soon. These terms will cover the apps when they are released.',
        'Use Zoyya only on computers that you own or may manage, and tell the other people who use such a computer that their connections are recorded. Its site is [zoyya.efolusi.com](https://zoyya.efolusi.com).'
      ]
    },
    {
      id: 'serv',
      head: 'Serv',
      blocks: [
        "Serv is an open-source command line that runs apps with a blockchain as their home: a node replays the app's log of writes from a chain and serves the app. Its licence is the GNU Affero General Public License, version 3 (AGPL-3.0). You run it on your own computer, so the section [Software that runs on your device](#device) applies to it.",
        'You choose and run every node and chain that Serv uses. We run no node and no chain for Serv, and Serv has no address of ours built in.',
        'What is written to a chain stays there for good; Serv cannot delete it. If you lose your reading key and no node can still read an app, its data is lost for good. Serv is built from source and has so far been checked on a local chain only.',
        'A release with an installer, a public test network, a network of operators and the Serv dashboard for the web, iPhone and iPad are coming soon; these terms will cover them when they are released. Its site is [serv.efolusi.com](https://serv.efolusi.com).'
      ]
    },
    {
      id: 'site',
      head: 'efolusi.com',
      blocks: [
        'We work to keep the information on this website accurate but do not guarantee it.',
        'The source code of this website is published at [github.com/efolusi/efolusi](https://github.com/efolusi/efolusi) under the Efolusi Reference License in its LICENSE file. That licence lets you read the code and run the site on your own machine. It does not let you copy the site into another site or product, and it does not cover the Efolusi name, the logo or the text.'
      ]
    },
    {
      id: 'token',
      head: 'The $EFO token',
      blocks: [
        "$EFO is Efolusi's own token on BNB Smart Chain. It is not a share, a security, or an investment product, and nothing on this website is an offer to sell or a solicitation to buy any financial instrument. Nothing here is financial advice.",
        'Digital assets are volatile and carry a risk of total loss: you can lose everything you put in. Please do your own research and follow the laws where you live before interacting with any digital asset.',
        'The only official contract address is the one published on [the token page](/{lang}/token). Any address published anywhere else is not ours. We never send you the first message, we never ask for your seed phrase, and we never announce airdrops or presales outside this site.'
      ]
    },
    {
      id: 'pay',
      head: 'Efolusi Pay',
      blocks: [
        'This section holds the terms of Efolusi Pay, the payment service for Efolusi products and merchants. In this section, "these Terms" means the Efolusi Pay terms that follow.',
        `${DRAFT} These Terms govern use of Pay (the "Service") by Efolusi products/merchants ("you").`,
        { h3: 'Acceptance', id: 'pay-acceptance' },
        'By accessing or using the Service you agree to these Terms together with the [Privacy Policy](/{lang}/privacy#pay), DPA, and AUP, which form an integral part hereof.',
        { h3: 'The Service', id: 'pay-service' },
        'Pay is payment orchestration: one API and one webhook across many payment gateways, with an internal per-product ledger. Pay is not a bank and does not hold customer funds except as permitted by applicable law.',
        { h3: 'Your obligations', id: 'pay-obligations' },
        {
          ul: [
            'Keep your api_key and webhook_secret confidential.',
            "Comply with each payment gateway's rules and applicable law.",
            'Do not use the Service for prohibited activity (see AUP).'
          ]
        },
        { h3: 'Fees', id: 'pay-fees' },
        'Fees follow the Pricing page and/or a written agreement. Gateway fees are passed through at provider rates.',
        { h3: 'Refunds and chargebacks', id: 'pay-refunds' },
        `${DRAFT} The refund and chargeback policy of Efolusi Pay:`,
        {
          ul: [
            '**Refunds:** Refunds are processed via the originating gateway. A refund never exceeds the amount paid minus already-refunded (anti over-refund guard). Partial and full refunds are supported and idempotent.',
            '**Processing time:** Time to funds returning follows the gateway and card issuer, typically a few business days.',
            '**Chargebacks / disputes:** Gateway-opened disputes follow an evidence window; the outcome (won/lost) posts to the ledger. A lost dispute reverses funds by amount.',
            '**Fees:** Gateway refund/chargeback fees may be passed through per the agreement.',
            '**Disputes:** Disputes over a transaction between a merchant and a customer are resolved between the parties; Pay provides supporting data.'
          ]
        },
        { h3: 'Suspension and termination', id: 'pay-suspension' },
        'We may suspend access for breach, fraud risk, or regulator request, with reasonable notice where possible.',
        { h3: 'Limitation of liability', id: 'pay-liability' },
        'To the extent permitted by law, our liability is capped per the agreement; we are not liable for indirect losses.',
        { h3: 'Changes', id: 'pay-changes' },
        'We may update these Terms; material changes are notified before they take effect.',
        { h3: 'Governing law', id: 'pay-law' },
        'Governed by the laws of the Republic of Indonesia.'
      ]
    }
  ]
});

export const privacy = composeLegal(basePrivacy, {
  links: LINKS,
  updated: '2026-12-28',
  uses: ['newsletterConsent', 'signInProvider', 'accountRights', 'accountChanges'],
  meta: {
    title: 'Privacy notice · Efolusi',
    description: 'How PT Efolusi Dunia Teknologi handles personal data: the base text for every product, and the parts for efolusi.com, Efolusi ID, Komando, Zoyya, Serv and Efolusi Pay.'
  },
  title: 'Efolusi privacy notice',
  /* The three places the newsletter changes the notice. `withNewsletter` in app/lib/legal-newsletter.js picks
     `closed` or `open` with the same function the home page form reads, so the text is true in both states. */
  newsletter: {
    closed: {
      website: '**Newsletter form:** it is not accepting sign-ups at the moment. What you type into it is not stored or sent anywhere.',
      brevo: 'contact form emails',
      retention: ''
    },
    open: {
      website: `**Newsletter form:** your email address, used only to send you Efolusi product launches and company news a few times a year. It goes to Brevo, which emails you a confirmation link. You are on the newsletter list only after you open that link, so nobody can sign you up with your address alone, and if you never open it you get no newsletter. Every newsletter email has a link to unsubscribe, and you can also write to ${EMAIL}. Legal basis: your consent, which you give by opening the link.`,
      brevo: 'contact form emails and the newsletter, which Brevo handles on our behalf as our data processor',
      retention: 'Newsletter address: until you unsubscribe. After that we keep it only as an "unsubscribed" entry, so we do not email you again, unless you ask us to delete it.'
    }
  },
  scope: [
    {
      ul: [
        '**efolusi.com**, this website. See [efolusi.com](#website).',
        '**Efolusi ID** at my.efolusi.com. See [Efolusi ID](#account).',
        '**Komando.** See [Komando](#komando).',
        '**Zoyya.** See [Zoyya](#zoyya).',
        '**Serv.** See [Serv](#serv).',
        '**Efolusi Pay.** See [Efolusi Pay](#pay).'
      ]
    },
    'Trady, Cuwan, Toolips and Kongkow publish their own privacy notice, which prevails for that product: [Trady](https://trady.efolusi.com/{lang}/privacy), [Cuwan](https://cuwan.efolusi.com/{lang}/privacy), [Toolips](https://toolips.efolusi.com/{lang}/privacy) and [Kongkow](https://kongkow.efolusi.com/privacy).'
  ],
  sections: [
    {
      id: 'website',
      head: 'efolusi.com',
      blocks: [
        {
          ul: [
            '**Contact form:** your name, email address and message, sent to us by email through Brevo so we can read and answer it. Legal basis: legitimate interests, to answer you.',
            '{newsletter.website}',
            '**Bot check:** the contact and newsletter forms use Cloudflare Turnstile, which checks your browser to tell people from bots before a form is sent. Legal basis: legitimate interests, to keep the forms free of abuse.',
            '**Requests and security:** the site is served through Cloudflare, which processes request data such as your IP address and browser to deliver and protect the site. The site also uses your IP address to limit how often a form can be sent. Legal basis: legitimate interests, to run and protect the site.',
            webAnalytics,
            googleAnalytics,
            '**Language:** a cookie named lang remembers whether you read the site in English or Indonesian. Legal basis: legitimate interests, to show the site in your language.',
            '**Theme:** when you choose light or dark, a cookie named efolusi_theme keeps your choice for efolusi.com and its subdomains for one year, and your browser storage keeps it too. Legal basis: legitimate interests, to show the site in the look you chose.'
          ]
        },
        'How long:',
        { ul: ['Language and theme cookies: one year.', 'Your choice in the cookie bar: one year, in your browser storage under efolusi-consent; it is not a cookie.', 'Google Analytics cookies, if you accept: up to two years. Google Analytics data: 2 months.', '{newsletter.retention}'] },
        'Service providers for efolusi.com: Cloudflare (delivery, protection, the bot check and visit statistics), Google (Google Analytics, only if you accept it) and Brevo ({newsletter.brevo}).'
      ]
    },
    {
      id: 'account',
      head: 'Efolusi ID',
      blocks: [
        {
          ul: [
            '**Profile:** email address, name and profile picture. Pictures you upload are kept on the server of the account service. Legal basis: contract. Kept until you delete the account.',
            '**Sign-in:** a hashed password, your two-step verification secret and backup codes, and sessions with the IP address and browser they came from. A session lasts 30 days and is extended while you use it. Legal basis: contract.',
            '**Sign-in with Google or GitHub, if you use it:** the id of your account there, and the name, email address and picture the provider shares for sign-in. We store the sign-in tokens from the provider in encrypted form. We never receive your Google or GitHub password. Legal basis: contract.',
            '**Security events:** sign-ins, password, email and two-step verification changes, and administrative actions. They can include email addresses. Legal basis: legitimate interests, to protect accounts. Kept for two years.',
            '**Connected services:** the services you have signed in to and the access you gave them. Legal basis: contract.',
            '**Acceptance records:** which version of the terms and of this notice you accepted, and when. Legal basis: legitimate interests, to show what you accepted.',
            '**Wallet, if you link one:** your BNB Smart Chain wallet address, and records of its public EFO balance, which set your EFO membership tier. Legal basis: contract. Balance records are deleted after 120 days.',
            '**Bot check:** sign-up, sign-in and password reset use Cloudflare Turnstile. Legal basis: legitimate interests, to keep accounts safe from automated abuse.',
            '**Web server logs:** the web server of the account service keeps access logs, which hold IP addresses. Legal basis: legitimate interests, to run and protect the service. Kept for 14 days.'
          ]
        },
        'When you sign in to a service with your account, my.efolusi.com shares with it your account id and the details that service asks for: your email address and whether it is verified, your name and profile picture, your organisation and role in that service where it has them, and, where the service asks for it, when you last entered a two-step verification code in that sign-in. A service can also ask for your EFO membership tier while you are signed in.',
        'When you set or change a password, we check it against the Have I Been Pwned list of breached passwords. Only the first five characters of a hash of the password leave our server, never the password itself.',
        'Account emails, such as email verification, password reset and email change, are sent through Resend.',
        'The account service runs on a server at Contabo in Germany, behind Cloudflare. Its database, the profile pictures and the backups are kept on that server, and a second copy of the backups is stored with Cloudflare in Europe. Backups are kept for up to 30 days.',
        'Service providers of the account service: Contabo (the server), Cloudflare (delivery, protection, the bot check and the second backup copy), Resend (account emails) and Have I Been Pwned (the breached password check). To read the balance of a linked wallet, we ask public BNB Smart Chain nodes. Google and GitHub take part only if you sign in with them, under their own privacy policies.',
        { h3: 'Deleting your account', id: 'deletion' },
        'You can delete your Efolusi ID at [my.efolusi.com/account/delete](https://my.efolusi.com/account/delete). Sign in and confirm with your password. If your account has no password, the request must follow a sign-in from the last five minutes. In both cases, if you use two-step verification, you also enter a code from your authenticator app.',
        'Deletion happens 7 days after you ask. We email you the date and a link to cancel. Until then you can cancel on the same page or with that link. Your other sign-ins end when you ask, and while the request is pending you cannot change your email address, password, two-step verification or sign-in providers. At the end of the 7 days we remove your profile, password, two-step verification, sessions, connected services, product memberships, linked wallet and profile picture. Security events stay for their two-year period, wallet balance records stay until their 120 days end because they are kept by wallet address, and copies stay in backups for up to 30 days.',
        `At the end of the 7 days we tell each service linked to your account to delete the data it holds for you, and Efolusi Pay, which keeps payment records, is told as well once it is set up to receive the notice. We retry for up to 7 days if a service cannot be reached. Services you have never used are not told. Financial records are kept for the time the law requires. If a service cannot receive the notice, write to ${EMAIL} from your account email address and tell us which one, and we will confirm when it is done.`,
        'You can download a copy of your account data as a JSON file with **Download my data** on your account page.'
      ]
    },
    {
      id: 'komando',
      head: 'Komando',
      blocks: [
        'Komando runs on your own computer, so the section [Software on your device](#device) applies to it. The servers, credentials and other data you manage with it stay on your computer and with the services you connect it to.'
      ]
    },
    {
      id: 'zoyya',
      head: 'Zoyya',
      blocks: [
        "Zoyya runs on your own computer, so the section [Software on your device](#device) applies to it. The records and rules it keeps stay on your computer. The only call Zoyya makes over the network is a DNS lookup through your computer's resolvers, for a host name it has not yet confirmed and that a rule allowing that host would match. It makes no HTTP request, sends no usage data and no crash report, and does not check for updates.",
        'Zoyya copies the DNS queries and answers that programs on the computer send and receive on port 53, so it sees the names that all accounts look up there. It reads the names from them and does not store the DNS messages.',
        "For each outgoing connection it records the account, the program and its parent programs, a SHA-256 of the program's file, the address, the port, the protocol, the host name and where that name came from, when the connection was first and last seen and how many times, the decision, the rule or mode that made it, and the mode in force. It also keeps a list of programs with their path, SHA-256 and first time seen. It does not record what a connection carries, and records no country or city.",
        'It also keeps a record of changes: the time, who made the change, the account, the process and program, the name of the AI agent, the command and its arguments, the result, and the state before and after. Each read of connections or of this record by an AI agent is recorded too, without what it read or searched for.',
        "Root can read the records of every account on the computer. Another account reads only its own, unless the setting show-other-users is on, which lets it read the connections of every account. An AI agent can read only while the setting agent-read is on, which is the default, and only its own account's records unless it runs as root.",
        'Connections are kept for 30 days unless you change the setting retention, which allows up to 366 days, and the oldest go sooner when the log passes 1 GiB. Changes are kept for at least a year; past 200,000 rows, rows of reads by AI agents can go sooner.',
        'Removing the package with apt remove or dnf remove keeps the rules, settings and log. apt purge deletes them. dnf has no purge: run zoyya service uninstall before you remove the package, or delete /etc/zoyya and /var/lib/zoyya yourself. zoyya service uninstall deletes the rules, settings and log unless you add --keep-data.'
      ]
    },
    {
      id: 'serv',
      head: 'Serv',
      blocks: [
        "Serv runs on your own computer, so the section [Software on your device](#device) applies to it. It sends data only to the chain and node addresses you set: reads and writes to the chain, the writes signed with your key, and the app's code when you deploy it. When you deploy a compose file, Serv runs Docker on your computer, which may fetch images from the registries the file names. It sends no usage data, does not check for updates, and sends nothing to us. Without a chain set, the chain is held in memory and lost when Serv stops.",
        "An app's code, files and variables, and every request to it that changes something, with its cookies, are written to the chain, including those of the people who use your app. A request that only reads is answered by a node and not written. Written data is sealed so that only you and the readers you name can read it. An app marked public is readable by everybody, its variables included.",
        'A node that runs an app sees what the app sees. A reader you remove keeps what it has already read.',
        'Your reading key is kept in the setting SERV_READ_KEY or in the file serv/read.key in your configuration folder, where other programs that run as your user can read it.',
        'What is written to a chain cannot be deleted, by you, by Serv or by us. If every reading key is lost, the sealed data can no longer be read, but it stays on the chain. Do not use Serv for personal data that someone may later ask you to delete.'
      ]
    },
    {
      id: 'cookies',
      head: 'Cookies and browser storage',
      blocks: [
        'efolusi.com and my.efolusi.com use cookies and browser storage only to keep you signed in, to protect sign-in and to remember your choices, and, on efolusi.com and only if you accept it, for Google Analytics. They use no advertising cookies.',
        {
          ul: [
            'efolusi.com sets a cookie named lang that remembers your language for one year. When you choose light or dark, it sets a cookie named efolusi_theme for efolusi.com and its subdomains for one year, and keeps the same choice in your browser storage. Your answer in the cookie bar is kept in your browser storage under efolusi-consent for one year. If you accept Google Analytics, it sets the cookies _ga and _ga_<id> for up to two years; Cookie settings at the bottom of every page changes your answer and, on a no, deletes them.',
            'my.efolusi.com sets a session cookie for efolusi.com and its subdomains for 30 days, a cookie that holds the two-step verification step for 10 minutes, a cookie that remembers a trusted device for 30 days, a cookie named efolusi_lang that remembers your language for one year, the same efolusi_theme cookie when you choose light or dark, and a cookie named efolusi-sidenav-collapsed that remembers for one year whether the side menu is collapsed. Its browser storage keeps the theme and side menu choices, and, until you close the tab, a note that a sign-in has just started, so it is not started twice.',
            'Cloudflare, which serves both sites, and its Turnstile check can set cookies of their own to protect the sites against bots and abuse.'
          ]
        },
        'The cookie policy of Efolusi Pay is on its own page: Efolusi Pay cookie policy.'
      ]
    },
    {
      id: 'pay',
      head: 'Efolusi Pay',
      blocks: [
        'This section holds the privacy policy of Efolusi Pay, the payment service for Efolusi products. In this section, "this policy" means the Efolusi Pay policy that follows.',
        `${DRAFT} This policy describes how Pay processes personal data under **Indonesia's PDP Law (Law 27/2022)** and in alignment with **GDPR** for EU data subjects.`,
        { h3: 'Data processed', id: 'pay-data-processed' },
        'Transaction metadata, customer email/name (when sent by a product), IP address, and technical data. Pay **does not store card data** (gateway hosted checkout/tokenization, PCI DSS SAQ-A).',
        { h3: 'Legal basis', id: 'pay-legal-basis' },
        'Contract performance, legal obligation, and legitimate interest (fraud prevention). For GDPR subjects: Art. 6(1)(b), (c), (f).',
        { h3: 'Minimization and retention', id: 'pay-retention' },
        'Personal data is minimized and retained per the retention policy; afterwards data is anonymized (see retention & erasure mechanisms).',
        { h3: 'Data subject rights', id: 'pay-rights' },
        'Access, rectification, erasure, restriction, and portability. Erasure requests are honored, including deletion by email.',
        { h3: 'Breach notification', id: 'pay-breach' },
        'Impactful incidents are notified to the authority and data subjects **within 3×24 hours** per the PDP Law.',
        { h3: 'Third-party processing', id: 'pay-third-parties' },
        'Payment gateways and sub-processors process data under the DPA; a sub-processor list is on the [trust page](/{lang}/trust#sub-processors).',
        { h3: 'Cross-border transfers', id: 'pay-transfers' },
        'Transfers use adequate safeguards per the PDP Law and GDPR.',
        { h3: 'Contact', id: 'pay-contact' },
        `Privacy questions: ${EMAIL}.`
      ]
    }
  ]
});

/*
 * Efolusi Pay documents. Moved from pay.efolusi.com on 2026-11-28 (PY87, PY109): the text is the
 * owner's and is carried over as written, apart from the host and product names, the headings
 * (sentence case, no numbers) and the section anchors. Each document ends with a contact section.
 */

const contact = {
  id: 'contact',
  head: 'Contact',
  blocks: [`${ENTITY}, ${ADDRESS}.`, `Questions about this document: ${EMAIL}.`]
};

export const dpa = {
  meta: {
    title: 'Data processing agreement · Efolusi Pay',
    description: 'The data processing agreement that applies when Efolusi Pay processes personal data on behalf of an Efolusi product or merchant.'
  },
  title: 'Efolusi Pay data processing agreement (DPA)',
  metaLine: PAGE_META_LINE,
  contentsHead: 'Contents',
  intro: [`${DRAFT} This DPA supplements the [Terms](/{lang}/terms#pay) where Pay processes personal data on your behalf (controller).`],
  sections: [
    { id: 'roles', head: 'Roles', blocks: ['You = data controller; Pay = processor. Payment gateways may be independent controllers/processors.'] },
    { id: 'scope', head: 'Scope and instructions', blocks: ['Pay processes data only per your documented instructions and applicable law.'] },
    {
      id: 'security',
      head: 'Confidentiality and security',
      blocks: ['In-transit/at-rest encryption, least-privilege access control, immutable audit logs, and periodic security testing.']
    },
    {
      id: 'sub-processors',
      head: 'Sub-processors',
      blocks: [
        'You approve the use of listed sub-processors; changes are notified with a reasonable right to object.',
        'The list is on the [trust page](/{lang}/trust#sub-processors).'
      ]
    },
    {
      id: 'assistance',
      head: 'Assistance',
      blocks: ['We assist you with data subject rights, breach notification, and impact assessments (DPIA).']
    },
    {
      id: 'deletion',
      head: 'Deletion',
      blocks: ['On termination, data is deleted or returned per your instruction, unless retention is legally required.']
    },
    { id: 'audit', head: 'Audit', blocks: ['You may audit compliance reasonably with prior notice.'] },
    contact
  ]
};

export const sla = {
  meta: {
    title: 'Service level agreement · Efolusi Pay',
    description: 'The availability target, downtime definition and service credits for customers on an Efolusi Pay plan that includes a service level commitment.'
  },
  title: 'Efolusi Pay service level agreement (SLA)',
  metaLine: PAGE_META_LINE,
  contentsHead: 'Contents',
  intro: [`${DRAFT} This SLA applies to customers on a plan that includes a service level commitment.`],
  sections: [
    {
      id: 'availability',
      head: 'Availability',
      blocks: ['Monthly availability target **99.9%** for the Charge API and webhook ingestion, excluding scheduled maintenance.']
    },
    {
      id: 'downtime',
      head: 'Downtime definition',
      blocks: ['Periods where the API returns 5xx above threshold, verified from monitoring.']
    },
    {
      id: 'credits',
      head: 'Service credits',
      blocks: ['If the target is missed, credits apply by shortfall tier: 10% when availability is 99.0% or more but below 99.9%; 25% when it is below 99.0%.']
    },
    {
      id: 'exclusions',
      head: 'Exclusions',
      blocks: ['Force majeure, third-party (payment gateway) outages, and abuse fall outside scope.']
    },
    { id: 'support', head: 'Support', blocks: ['Response times by severity; critical incidents handled by on-call.'] },
    {
      id: 'maintenance',
      head: 'Maintenance',
      blocks: ['Scheduled maintenance is pre-announced and targeted outside peak hours.']
    },
    contact
  ]
};

export const aup = {
  meta: {
    title: 'Acceptable use policy · Efolusi Pay',
    description: 'What you must not use Efolusi Pay for, and what happens when the policy is broken.'
  },
  title: 'Efolusi Pay acceptable use policy (AUP)',
  metaLine: PAGE_META_LINE,
  contentsHead: 'Contents',
  intro: [`${DRAFT} You must not use the Service for:`],
  sections: [
    {
      id: 'prohibited',
      head: 'Prohibited activity',
      blocks: [
        {
          ul: [
            'Illegal transactions, money laundering, or terrorist financing.',
            'Goods/services prohibited by law or gateway rules.',
            'Fraud, card abuse, or transaction manipulation.',
            'Attempts to breach security, API abuse, or attacks (DoS, injection).',
            'Use that infringes third-party intellectual property.'
          ]
        }
      ]
    },
    {
      id: 'enforcement',
      head: 'Enforcement',
      blocks: ['Violations may lead to suspension or termination, and reporting to regulators/law enforcement where required.']
    },
    contact
  ]
};

export const cookie = {
  meta: {
    title: 'Cookie policy · Efolusi Pay',
    description: 'Which cookies Efolusi Pay uses, which are optional, and how to decline the optional ones.'
  },
  title: 'Efolusi Pay cookie policy',
  metaLine: PAGE_META_LINE,
  contentsHead: 'Contents',
  intro: [
    DRAFT,
    'For cookies on efolusi.com and my.efolusi.com, see [Cookies and browser storage](/{lang}/privacy#cookies) in the platform privacy notice.'
  ],
  sections: [
    {
      id: 'use',
      head: 'Use of cookies',
      blocks: ['The public Pay site favors no third-party cookies. Any analytics used is privacy-first without PII and loads only after consent.']
    },
    {
      id: 'types',
      head: 'Cookie types',
      blocks: [{ ul: ['**Essential:** required for basic site function.', '**Analytics (optional):** active only after you consent.'] }]
    },
    {
      id: 'control',
      head: 'Control',
      blocks: ['You can decline non-essential cookies via the consent banner; declining does not impair core function.']
    },
    contact
  ]
};

export const trust = {
  meta: {
    title: 'Security and trust · Efolusi Pay',
    description: 'The security controls, card data scope and sub-processor list of Efolusi Pay.'
  },
  title: 'Efolusi Pay security and trust',
  metaLine: TRUST_META_LINE,
  contentsHead: 'Contents',
  intro: ['How Pay protects data and funds: a summary of security controls, PCI scope, and our sub-processor list.'],
  sections: [
    {
      id: 'security-controls',
      head: 'Security controls',
      blocks: [
        {
          ul: [
            '**No card data (PCI DSS SAQ-A).** Pay uses gateway hosted checkout/tokenization; card numbers never touch our systems.',
            '**Two-way HMAC.** Product requests and outbound webhooks are both signed (HMAC-SHA256), with timestamp-based replay protection.',
            '**Encryption.** TLS in transit; credentials & PII encrypted at rest; AES-256-GCM backups.',
            '**SSRF guard.** Callback URLs are validated and DNS-resolved; private/loopback/metadata IPs are blocked.',
            '**Tenant isolation.** Every query is scoped to product_id; idempotency keys are per-product.',
            '**Immutable audit log.** Privileged actions (refund, config change, rotation, disable-provider) are append-only.',
            '**Least privilege & rate limits.** Per-product and per-IP quotas; scoped product tokens.',
            '**Fund integrity.** Double-entry ledger (Σdebit==Σcredit), anti double/over-refund and anti-overdraw payout guards.'
          ]
        }
      ]
    },
    {
      id: 'sub-processors',
      head: 'Sub-processor list',
      blocks: [
        {
          table: {
            head: ['Party', 'Purpose', 'Region'],
            rows: [
              ['Contabo', 'The server that runs the Pay API and its database', 'Germany'],
              ['Cloudflare', 'Protection and delivery of the Pay API, and the second copy of the backups', 'Worldwide network; backups in Europe'],
              ['Resend', 'Operational alerts to the Efolusi team', 'United States']
            ]
          }
        },
        'This list may change; material changes are notified per the DPA. This trust page is a summary, not a substitute for the legal documents.'
      ]
    },
    contact
  ]
};
