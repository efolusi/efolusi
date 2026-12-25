/* The JSON-LD of efolusi.com, in the one shape every Efolusi site shares (the search JSON-LD note of the landing site):
   the company record carries the @id https://efolusi.com/#organization, which the product sites point to, and the
   holder of the open-source command lines carries https://efolusi.com/#holder. Only facts the pages show: the name and
   legal name (header, about), the owl (public/efolusi/), the contact inbox (contact), the address (about, legal pages),
   the footer's three profiles, and who holds what (about, "Who holds what"; the legal pages). Each product of PRODUCTS
   is a Brand of its holder: an open-source command line of the person, an app-only product or a design system of the
   company. No rating, review, award or user number. */
import { PRODUCTS } from '../dictionaries/site.mjs';

const SITE = 'https://efolusi.com';
export const ORGANIZATION_ID = `${SITE}/#organization`;
export const HOLDER_ID = `${SITE}/#holder`;
// The author and holder of the open-source command lines, as the about page and the legal text name him.
export const HOLDER_NAME = 'Sugeng Agung Suganda';

const brands = (holder) => PRODUCTS.filter((p) => p.holder === holder).map((p) => ({ '@type': 'Brand', name: p.name, ...(p.href ? { url: p.href } : {}) }));

export const organizationLd = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: 'Efolusi',
  legalName: 'PT Efolusi Dunia Teknologi',
  url: SITE,
  logo: `${SITE}/efolusi/logo-owl-240.png`,
  email: 'hi@efolusi.com',
  address: { '@type': 'PostalAddress', addressLocality: 'Serang', addressRegion: 'Banten', addressCountry: 'ID' },
  sameAs: ['https://github.com/efolusi', 'https://linkedin.com/company/efolusi', 'https://x.com/efolusicom'],
  brand: brands('company')
};

export const holderLd = {
  '@type': 'Person',
  '@id': HOLDER_ID,
  name: HOLDER_NAME,
  brand: brands('person')
};

/** What every page carries: the company and the holder of the command lines, in one graph. */
export const siteGraphLd = { '@context': 'https://schema.org', '@graph': [organizationLd, holderLd] };

/** The WebSite record of the home page: one site in two languages, under one address, published by the company. */
export const websiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE}/#website`,
  url: SITE,
  name: 'Efolusi',
  inLanguage: ['en', 'id'],
  publisher: { '@id': ORGANIZATION_ID }
};

/** JSON for a <script type="application/ld+json">: every "<" escaped, so no text in it can close the tag. */
export const ldJson = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

/** The BreadcrumbList of an inner page, as its crumb shows it: the home page of its language, then the page. */
export const breadcrumbLd = (lang, path, name, parent) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { name: 'Efolusi', item: `${SITE}/${lang}` },
    ...(parent ? [{ name: parent.name, item: `${SITE}/${lang}${parent.path}` }] : []),
    { name, item: `${SITE}/${lang}${path}` }
  ].map((step, i) => ({ '@type': 'ListItem', position: i + 1, ...step }))
});

/** The FAQPage record of the questions and answers a page shows, word for word; an answer's link adds its text. */
export const faqLd = (faq) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a, link]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: link ? `${a} ${link[0]}` : a } }))
});

/** The JobPosting record of one opening, from its words and the shared facts (POSTING, app/lib/careers.mjs). The
    company is the Organization record by its @id. No salary: the owner has given none, so no baseSalary. directApply comes
    from POSTING: a role page exists only with the apply form on. */
export const jobPostingLd = (lang, path, opening, posting) => ({
  '@context': 'https://schema.org',
  '@type': 'JobPosting',
  title: opening.title,
  description: `<p>${opening.line}</p>${[opening.does, [opening.common, ...opening.knows], opening.good].map((list) => `<ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul>`).join('')}`,
  datePosted: posting.datePosted,
  employmentType: posting.employmentType,
  hiringOrganization: { '@id': ORGANIZATION_ID },
  jobLocationType: posting.jobLocationType,
  applicantLocationRequirements: { '@type': 'Country', name: posting.applicantCountry },
  directApply: posting.directApply === true,
  url: `${SITE}/${lang}${path}`
});
