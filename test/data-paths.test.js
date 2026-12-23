import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { unknownDataPath } from '../app/_lib/data-paths.js';

/* /en.rsc and /id.rsc: Next strips the .rsc suffix before middleware, which then cannot tell them from /en and /id.
   worker.js sends every URL of a Next data route on as an unknown path, so it gets the prerendered 404 of its language
   with that page's CSP. */
const at = (path) => unknownDataPath(new URL(`https://efolusi.com${path}`))?.href ?? null;
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('app/_lib/data-paths.js', () => {
  it('sends /en.rsc and /id.rsc to an unknown path under their language', () => {
    expect(at('/en.rsc')).toBe('https://efolusi.com/en/data-route');
    expect(at('/id.rsc')).toBe('https://efolusi.com/id/data-route');
  });

  it('does the same for every other data-route URL, keeping the language where the path has one', () => {
    expect(at('/en/about.rsc')).toBe('https://efolusi.com/en/data-route');
    expect(at('/id.segments/x.segment.rsc')).toBe('https://efolusi.com/id/data-route');
    expect(at('/en.prefetch.rsc?q=1')).toBe('https://efolusi.com/en/data-route?q=1');
    expect(at('/_next/data/build/en.json')).toBe('https://efolusi.com/data-route');
    expect(at('/enx.rsc')).toBe('https://efolusi.com/data-route');
    expect(at('/nope.rsc')).toBe('https://efolusi.com/data-route');
  });

  it('leaves every other URL alone, the pages and their RSC requests among them', () => {
    for (const path of ['/', '/en', '/id/about', '/en?_rsc=1abc', '/en/rsc', '/en.rscx', '/robots.txt', '/_next/static/chunks/a.js', '/api/contact']) {
      expect(at(path), path).toBeNull();
    }
  });
});

describe('worker.js, the Worker entry', () => {
  const worker = read('worker.js');

  it('is the entry wrangler.jsonc names, and it runs OpenNext\'s worker behind the data-route step', () => {
    expect(read('wrangler.jsonc')).toMatch(/\n {2}"main": "worker\.js",\n/);
    expect(worker).toContain("import openNext from './.open-next/worker.js';");
    expect(worker).toContain('const target = unknownDataPath(new URL(request.url));');
    expect(worker).toContain('return openNext.fetch(target ? new Request(target, request) : request, env, ctx);');
  });

  it('exports every class the OpenNext worker exports, so its bindings keep working', () => {
    const template = read('node_modules/@opennextjs/cloudflare/dist/cli/templates/worker.js');
    const classes = [...template.matchAll(/^export \{ (\w+) \}/gm)].map((m) => m[1]).sort();
    expect(classes.length).toBeGreaterThan(0);
    const exported = /export \{ ([^}]+) \} from '\.\/\.open-next\/worker\.js';/.exec(worker)[1].split(',').map((s) => s.trim()).sort();
    expect(exported).toEqual(classes);
  });
});
