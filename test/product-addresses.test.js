import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { PRODUCTS } from '../app/dictionaries/site.mjs';

/* Owner, 2026-11-29: "banyak informasi ke link yang lama, kita sekarang pakai subdomain dari efolusi.com".
   Every address of an Efolusi product is https://<id>.efolusi.com. The old domains (toolips.xyz, cuwan.xyz,
   kongkow.xyz, zoyya.xyz) answer 526 and must not appear in a link, a legal line or any other text of the site. */

const OWN_IDS = ['toolips', 'cuwan', 'kongkow', 'trady', 'komando', 'cops', 'zoyya', 'meridian', 'my', 'pay'];
/* my-api.efolusi.com is the Efolusi ID issuer that the careers sign-in calls server side (sso CONSUMER-CONTRACT);
   no page links to it. */
const API_HOSTS = ['my-api.efolusi.com'];
const ALLOWED_HOSTS = new Set([...OWN_IDS.map((id) => `${id}.efolusi.com`), 'efolusi.com', 'www.efolusi.com', ...API_HOSTS]);
/* Names that mark a host as one of ours; any host containing one must be on the allow-list. */
const OWN_NAMES = ['toolips', 'cuwan', 'kongkow', 'trady', 'komando', 'cops', 'zoyya', 'meridian', 'glamor', 'efolusi'];
/* The products that live on GitHub, not on a subdomain (serv until its site is live), and those with no site yet. */
const ON_GITHUB = { glamor: 'efolusi', 'design-tokens': 'efolusi', serv: 'sgnd' };
const NO_SITE = ['kidstream', 'studio'];
const SITES = PRODUCTS.filter((product) => !(product.id in ON_GITHUB) && !NO_SITE.includes(product.id));

const walk = (dir) =>
  readdirSync(new URL(`../${dir}/`, import.meta.url)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(new URL(`../${rel}`, import.meta.url)).isDirectory() ? walk(rel) : [rel];
  });
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sources = walk('app').filter((file) => /\.(jsx?|mjs)$/.test(file) && !/\.test\.[jm]?js$/.test(file));
const DOMAIN = /\b(?:[a-z0-9-]+\.)+(?:xyz|com|id|io|app|dev|net|org)\b/gi;

describe('every product address is its efolusi.com subdomain', () => {
  it.each(SITES)('$id: href is https://$id.efolusi.com', (product) => {
    expect(product.href).toBe(`https://${product.id}.efolusi.com`);
  });

  it.each(PRODUCTS.filter((product) => product.id in ON_GITHUB))('$id: href is its repository on GitHub', (product) => {
    expect(product.href).toBe(`https://github.com/${ON_GITHUB[product.id]}/${product.id}`);
  });

  it.each(NO_SITE)('%s has no link yet', (id) => {
    expect(PRODUCTS.find((product) => product.id === id).href).toBeNull();
  });
});

describe('no link, legal line or text names a host of ours outside the allow-list', () => {
  it('the allow-list is the own-product subdomains plus efolusi.com, www and the Efolusi ID API', () => {
    expect([...ALLOWED_HOSTS].sort()).toEqual(
      ['cops', 'cuwan', 'komando', 'kongkow', 'meridian', 'my', 'pay', 'toolips', 'trady', 'zoyya'].map((id) => `${id}.efolusi.com`).concat(['efolusi.com', 'www.efolusi.com', 'my-api.efolusi.com']).sort()
    );
  });

  it('every domain written in app/ that contains an own name is on the allow-list (links, headings, mail addresses)', () => {
    const outside = [];
    for (const file of sources) {
      for (const [number, line] of read(file).split('\n').entries()) {
        for (const host of (line.match(DOMAIN) ?? []).map((domain) => domain.toLowerCase())) {
          if (OWN_NAMES.some((name) => host.includes(name)) && !ALLOWED_HOSTS.has(host)) outside.push(`${file}:${number + 1} ${host}`);
        }
      }
    }
    expect(outside).toEqual([]);
  });

  it('the legal text still links to its products on their subdomains (the lines exist, with the new host)', () => {
    for (const file of ['app/dictionaries/legal-en.js', 'app/dictionaries/legal-id.js']) {
      const text = read(file);
      for (const id of ['cuwan', 'toolips', 'kongkow', 'trady']) {
        expect(text, `${file} ${id}`).toContain(`https://${id}.efolusi.com/`);
      }
    }
  });
});

describe('one place for product addresses: PRODUCTS in app/dictionaries/site.mjs', () => {
  it('no other file under app/ writes the address of a product that PRODUCTS holds', () => {
    const repeated = [];
    for (const file of sources) {
      if (file === 'app/dictionaries/site.mjs' || /dictionaries\/legal-(en|id)\.js$/.test(file)) continue;
      const text = read(file);
      for (const { id, href } of PRODUCTS.filter((product) => product.href)) {
        if (text.includes(`'${href}'`) || text.includes(`"${href}"`) || text.includes(`${href}\``) || text.includes(`(${href})`)) repeated.push(`${file} ${id}`);
      }
    }
    expect(repeated).toEqual([]);
  });
});
