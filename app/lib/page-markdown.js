/* The Markdown copy of each page of agent-pages.js, from the page itself. Built once, with the site: the routes that
   hold the copies (app/markdown, app/llms-full.txt) are static. */
import { markdownPage } from '@efolusi/meridian/agent';

import * as home from '../[lang]/page.js';
import * as about from '../[lang]/about/page.js';
import * as brand from '../[lang]/brand/page.js';
import * as careers from '../[lang]/careers/page.js';
import * as contact from '../[lang]/contact/page.js';
import * as privacy from '../[lang]/privacy/page.js';
import * as products from '../[lang]/products/page.js';
import * as security from '../[lang]/security/page.js';
import * as terms from '../[lang]/terms/page.js';
import * as token from '../[lang]/token/page.js';
import * as trust from '../[lang]/trust/page.js';
import BuybackBurn from '../components/BuybackBurn.jsx';
import ContactForm from '../components/ContactForm.jsx';
import CopyButton from '../components/CopyButton.jsx';
import { TocPhone, TocSide } from '../components/LegalToc.jsx';
import NewsletterForm from '../components/NewsletterForm.jsx';
import SitePage from '../components/SitePage.jsx';
import { toMarkdown } from './markdown.js';
import { siteUrl } from './page-meta.js';

const PAGES = {
  '': home,
  '/products': products,
  '/security': security,
  '/contact': contact,
  '/token': token,
  '/about': about,
  '/careers': careers,
  '/brand': brand,
  '/privacy': privacy,
  '/terms': terms,
  '/trust': trust
};

/* The live card of the token page: the wallets, which do not change, and where the live figures are, which a copy built
   with the site cannot hold. */
function Buyback({ t }) {
  return (
    <>
      <dl>
        {t.bbWallets.map(([label, address]) => [
          <dt key={label}>{label}</dt>,
          <dd key={address}><a href={`https://bscscan.com/address/${address}`}>{address}</a></dd>
        ])}
      </dl>
      <p>{t.bbCopyNote} <a href="#buyback">{t.bbCopyLink}</a></p>
    </>
  );
}

/* What the copy shows for each client component that has no children to read; null for a control. */
const PARTS = new Map([
  [BuybackBurn, Buyback],
  [ContactForm, null],
  [CopyButton, null],
  [NewsletterForm, null],
  [TocPhone, null],
  [TocSide, null]
]);

/** The copy of the page at `path` ('' for home) in `lang`: its title and description, then its text. */
export async function pageMarkdown(lang, path) {
  const page = PAGES[path];
  const params = Promise.resolve({ lang });
  const { title, description } = await page.generateMetadata({ params });
  const body = await toMarkdown(await page.default({ params }), { base: `${siteUrl}/${lang}${path}`, frame: SitePage, parts: PARTS });
  return markdownPage({ title, description, body });
}
