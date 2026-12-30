import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import nextConfig from '../next.config.mjs';

// Next does not shake a package's root barrel in the client graph: a client component that imported one name from
// '@efolusi/meridian' shipped every component of the library (669,653 B of first-load JavaScript on /en/token even with
// optimizePackageImports). The pages take Meridian's tokens, theme script and icon table by their own paths, and draw
// their parts with the site's own markup, apart from the header: Meridian's SiteHeader, imported by its own path.
const appFiles = (dir) => readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? appFiles(`${dir}/${e.name}`) : /\.(jsx?|mjs)$/.test(e.name) && !/\.test\./.test(e.name) ? [`${dir}/${e.name}`] : []);

describe('package imports', () => {
  it.each(appFiles('app'))('%s imports no Meridian component: neither the package root nor components.css', (file) => {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    expect(source).not.toMatch(/from '@efolusi\/meridian'|@efolusi\/meridian\/components\.css|@efolusi\/meridian\/styles\.css/);
  });

  it('puts the metadata in <head> for every client, not only for the bots on Next\'s list', () => {
    expect(nextConfig.htmlLimitedBots).toBeInstanceOf(RegExp);
    for (const agent of ['Mozilla/5.0 (Linux; Android 11; moto g power (2022)) Chrome/159.0.0.0 Mobile Safari/537.36', 'Googlebot/2.1', '']) {
      expect(nextConfig.htmlLimitedBots.test(agent), agent).toBe(true);
    }
  });

  it('keeps the global not-found page', () => {
    expect(nextConfig.experimental?.globalNotFound).toBe(true);
  });
});

describe('Meridian stylesheets', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const order = ['layers', 'fonts', 'colors', 'typography', 'spacing', 'effects', 'base'];

  const meridianImports = (source) => [...source.matchAll(/import '(@efolusi\/meridian\/[^']+\.css)';/g)].map((m) => m[1]);

  it('base.css is the tokens and base styles of styles.css, in its order, without the component CSS', () => {
    const tokens = (file) => [...read(`node_modules/@efolusi/meridian/${file}`).matchAll(/@import "\.\/tokens\/([a-z]+)\.css";/g)].map((m) => m[1]);
    expect(tokens('styles.css')).toEqual(order);
    expect(tokens('base.css')).toEqual(order);
    expect([...read('node_modules/@efolusi/meridian/base.css').matchAll(/@import /g)]).toHaveLength(order.length);
  });

  it('every page loads base.css and no other Meridian stylesheet', () => {
    expect(meridianImports(read('app/[lang]/layout.js'))).toEqual(['@efolusi/meridian/base.css']);
  });

  it('the 404, which has no layout above it, loads the same stylesheet', () => {
    expect(meridianImports(read('app/global-not-found.js'))).toEqual(['@efolusi/meridian/base.css']);
  });
});
