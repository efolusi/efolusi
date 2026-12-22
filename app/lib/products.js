import { PRODUCTS } from '../dictionaries/site.mjs';
import { releaseRepos } from './latest-releases.mjs';

/* The one product list is PRODUCTS in app/dictionaries/site.mjs (id, name, mark, group, link); each product's copy
   sits in the locale objects there under the same id. */
export const productById = Object.fromEntries(PRODUCTS.map((product) => [product.id, product]));

/* Latest release tag of each product that ships one. next.config.mjs reads them
   from GitHub at build time (app/lib/latest-releases.mjs) and hands them over in
   EFOLUSI_RELEASES. A product without a release, or whose lookup failed, is null
   and shows "Coming soon". */
export const releases = { ...Object.fromEntries(Object.keys(releaseRepos).map((id) => [id, null])), ...JSON.parse(process.env.EFOLUSI_RELEASES ?? '{}') };

/* ", release <tag>" for prose, or nothing when there is no tag. */
export const withRelease = (tag, label) => (tag ? `, ${label} ${tag}` : '');
