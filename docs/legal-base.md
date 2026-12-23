# The base Terms of service and Privacy notice

The Terms of service and the Privacy notice of PT Efolusi Dunia Teknologi have one base text, in English and Indonesian, that is true for every Efolusi product. Each product site shows the base and adds a part of its own. This repository holds the base and the part of efolusi.com.

## Files

| File | What it holds |
|---|---|
| `app/dictionaries/legal-base-en.js`, `legal-base-id.js` | The base: `LEGAL_VERSION`, `LEGAL_UPDATED`, the company's name, address, contact email and security email, the `webAnalytics` paragraph, and `terms` and `privacy`. Each document has `intro`, `before` (sections placed before the product part), `after` (sections placed after it), `updated` and `metaLine`. The two files import nothing but each other |
| `app/lib/legal-compose.js` | `composeLegal(base, part)`: builds one page from the base and a part |
| `app/lib/legal-inline.js` | The markup inside the text: `[label](href)` and `**strong**`; `{lang}` in a link becomes the page language |
| `app/dictionaries/legal-en.js`, `legal-id.js` | The part of efolusi.com (this site, the Efolusi account, Komando, Efolusi Pay) and the Efolusi Pay documents. Read them as a worked example |

## Take the base into a product site

1. Copy `legal-base-en.js`, `legal-base-id.js`, `legal-compose.js` and `legal-inline.js` from `main` of `efolusi/efolusi` at one commit. Put that commit in a comment at the top of each copy, and do not edit the copies: a change to the base is made here first.

   Licence: the four files fall under the Efolusi Reference License in `LICENSE`. Its one exception lets a repository that PT Efolusi Dunia Teknologi owns and publishes carry and adapt a copy of them. Whoever receives a product repository may keep the copies, unchanged and in place, while using, forking or redistributing that repository; nobody may use them, or the legal text in them, for another product, site or service. A copy stays under that licence, also in a repository whose own code is open source (for example under the AGPL): the product's licence does not cover the copy. So each copy starts with this header, with the commit filled in:

   ```js
   /*
    * SPDX-License-Identifier: LicenseRef-Efolusi-Reference-License
    * Copied from efolusi/efolusi at <commit>. Copyright (c) 2026 PT Efolusi Dunia Teknologi.
    * Licensed under the Efolusi Reference License, https://github.com/efolusi/efolusi/blob/<commit>/LICENSE,
    * not under the license of this repository. It may stay, unchanged, in this repository and its forks;
    * it may not be used for another product, site or service.
    */
   ```

   The section "License" of the product's README carries this sentence, with the paths of the copies filled in: "The files `<paths>` are copied from efolusi/efolusi and stay under the Efolusi Reference License of that repository. They may stay, unchanged, in this repository and its forks, and may not be used for another product, site or service." Where the product's own licence is a different one (for example AGPL-3.0), add: "The `<product licence>` does not cover them."

2. Write the part, one per language:

   ```js
   import { privacy as base } from './legal-base-en.js';
   import { composeLegal } from './legal-compose.js';

   export const privacy = composeLegal(base, {
     links: { terms: '/{lang}/terms', privacy: '/{lang}/privacy' }, // where this site serves the two pages
     updated: '2026-12-23', // the day this part last changed, YYYY-MM-DD
     meta: { title: 'Privacy notice · Example', description: '...' },
     title: 'Example privacy notice',
     scope: [{ ul: ['**Example**, a command line that runs on your device. See [Example](#example).'] }], // required, may be []
     sections: [{ id: 'example', head: 'Example', blocks: ['Example runs on your own computer, so [Software on your device](#device) applies to it.'] }] // required, may be []
   });
   ```

3. Render each page. A section is `{ id, head, blocks }`; a block is a paragraph string, `{ h3, id }`, `{ ul: [...] }` or `{ table: { head, rows } }`. `app/components/LegalDocument.jsx` shows one way.
4. Test that both languages have the same section ids and the same facts. `composeLegal` refuses a part without `scope` or `sections` (both are required; give `[]` when the page adds none), a part without an `updated` date in the form YYYY-MM-DD, a part section whose id the base already uses, and a `{terms}` or `{privacy}` link the part gives no address for.

## What a part says

- Whether the product runs only on the person's device. If it does, point to the base section `device` and promise no hosted service.
- The licence of the product's code, and the licences of programs it runs that others made.
- For each service it runs: what personal data, why, the legal basis (one of the four in the base section `bases`), how long it is kept, and which service providers process it.
- A risk notice, or a link to the product's own risk page, where the product needs one.
- Visit statistics, when the site runs Cloudflare Web Analytics: put the base's `webAnalytics` in the list of what the site processes, as it is, and write no paragraph of your own (see "Cloudflare Web Analytics" below). Name Cloudflare among the site's service providers. A site that does not run it leaves the paragraph out.
- Nothing that is not built yet. A part grows when the product does: a paid plan or an Efolusi sign-in is added to the part on the day it exists.

## Ids the base uses

| Document | `before` | `after` |
|---|---|---|
| Terms | `scope`, `device`, `licences`, `third-party`, `use`, `content`, `marks`, `output` | `availability`, `warranty`, `liability`, `ending`, `law`, `changes`, `contact` |
| Privacy | `scope`, `device`, `bases` | `sharing`, `transfers`, `retention`, `rights`, `security`, `children`, `changes`, `contact` |

## Cloudflare Web Analytics

`webAnalytics`, in both base files, is one list item that says what Cloudflare Web Analytics records and keeps. It holds only what Cloudflare's own pages said on 2026-12-23:

| Fact | Cloudflare's page |
|---|---|
| The script reports on every page view, with load timing | https://developers.cloudflare.com/web-analytics/faq/, https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/ |
| Page address without the query string, referring page, country, browser, operating system, device type | https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/, https://developers.cloudflare.com/web-analytics/faq/ |
| No cookie and no browser storage | https://www.cloudflare.com/web-analytics/ |
| No tracking of a person across sites | https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/ |
| Every page view for 7 days, then a sample of about 10 percent; six months shown | https://developers.cloudflare.com/web-analytics/faq/ |

When Cloudflare changes what it records, the paragraph changes here first, with these links read again.

## Version

`LEGAL_VERSION` in `legal-base-en.js` is the version every page shows, with its date. A version takes effect on the day it is published on a page (the "changes" sections say so). A change that matters to people (a new rule, a new use of data) gets a new version and date. A correction that changes no rule, no duty and no use of data keeps the version and moves only the "Last updated" date in the top line; accounts are not asked again. Spelling and grammar that keep the meaning are such a correction. So is a more exact account of a use of data the notice already names, with the same purpose, legal basis and provider (for example the `webAnalytics` paragraph in place of a shorter one); a new purpose, a new provider, or data outside the use the notice names, is not.

The top line of a page shows the base's version and one date: the later of the base's `LEGAL_UPDATED` and the part's own `updated`. `composeLegal` picks it, and the base writes it in the page's language. So a change to the base moves the date on every site that copies it, and a change to a part moves only that site's date; neither moves the version. Set `LEGAL_UPDATED` on each change to the base, and `updated` on each change to a part. my.efolusi.com shows a banner on the account page that asks the person to accept a new version once its settings `LEGAL_TERMS_VERSION` and `LEGAL_PRIVACY_VERSION` change; until then the version the account accepted earlier keeps applying to it. So the new text goes live on efolusi.com first, and the settings change after. A product site then copies the base at the new commit.
