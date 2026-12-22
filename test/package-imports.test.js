import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import nextConfig from '../next.config.mjs';

// Next does not shake a package's root barrel in the client graph: a client component that imported one name from
// '@efolusi/meridian' shipped every component of the library (669,653 B of first-load JavaScript on /en/token even with
// optimizePackageImports). The pages take Meridian's tokens, theme script and icon table by their own paths, and draw
// their parts with the site's own markup.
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

  it('every page gets the tokens and base styles of styles.css, in its order, without components.css', () => {
    const meridian = read('node_modules/@efolusi/meridian/styles.css');
    expect([...meridian.matchAll(/@import "\.\/tokens\/([a-z]+)\.css";/g)].map((m) => m[1])).toEqual(order);
    const layout = read('app/[lang]/layout.js');
    expect([...layout.matchAll(/import '@efolusi\/meridian\/tokens\/([a-z]+)\.css';/g)].map((m) => m[1])).toEqual(order);
    expect(layout).not.toContain("@efolusi/meridian/styles.css");
    expect(layout).not.toContain("@efolusi/meridian/components.css");
  });

  it('the 404, which has no layout above it, loads the same tokens in the same order', () => {
    const page = read('app/global-not-found.js');
    expect([...page.matchAll(/import '@efolusi\/meridian\/tokens\/([a-z]+)\.css';/g)].map((m) => m[1])).toEqual(order);
  });
});
