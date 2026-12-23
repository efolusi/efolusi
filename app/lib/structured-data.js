/* The JSON-LD of efolusi.com, in the one shape every Efolusi site shares: the company record carries the @id
   https://efolusi.com/#organization, which the product sites point to. Only facts the pages show: the name and legal
   name (header, about), the owl (public/efolusi/), the contact inbox (contact), the address (about, legal pages), the
   footer's three profiles, and one Brand per product of PRODUCTS. No rating, review, award or user number. */
import { PRODUCTS } from '../dictionaries/site.mjs';

const SITE = 'https://efolusi.com';
export const ORGANIZATION_ID = `${SITE}/#organization`;

export const organizationLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: 'Efolusi',
  legalName: 'PT Efolusi Dunia Teknologi',
  url: SITE,
  logo: `${SITE}/efolusi/logo-owl-240.png`,
  email: 'hi@efolusi.com',
  address: { '@type': 'PostalAddress', addressLocality: 'Serang', addressRegion: 'Banten', addressCountry: 'ID' },
  sameAs: ['https://github.com/efolusi', 'https://linkedin.com/company/efolusi', 'https://x.com/efolusicom'],
  brand: PRODUCTS.map((p) => ({ '@type': 'Brand', name: p.name, ...(p.href ? { url: p.href } : {}) }))
};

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
