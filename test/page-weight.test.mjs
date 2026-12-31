import { describe, expect, it } from 'vitest';
import { faultsOf, filesOf } from '../scripts/page-weight.mjs';

const PAGE = 'https://site.test/en';

describe('the files a page makes a browser download', () => {
  it('takes stylesheets, scripts, preloads and pictures, each once', () => {
    const html = `<link rel="stylesheet" href="/a.css"/><link href="/a.css" rel="preload" as="style"/><script src="/b.js?v=1&amp;w=2" async=""></script>
      <link rel="preload" as="font" href="/c.woff2"/><img alt="" src="/d.png"/>`;
    expect(filesOf(html, PAGE)).toEqual(['/a.css', '/b.js?v=1&w=2', '/c.woff2', '/d.png'].map((path) => `https://site.test${path}`));
  });

  it('leaves out other hosts, inline scripts, data addresses and links that load nothing', () => {
    const html = `<script src="https://other.test/x.js"></script><script>1</script><img src="data:image/gif;base64,AA"/>
      <link rel="canonical" href="/en"/><link rel="alternate" href="/id"/><a href="/en/about">About</a>`;
    expect(filesOf(html, PAGE)).toEqual([]);
  });
});

describe('the limits', () => {
  const page = { path: '/en', html: 10, css: 10, js: 10, font: 0, picture: 0, total: 2048 };

  it('passes a page at its limit and names one over it', () => {
    expect(faultsOf([page], { '/en': 2 })).toEqual([]);
    expect(faultsOf([{ ...page, total: 2049 }], { '/en': 2 })).toEqual(['/en weighs 3 KiB, its limit is 2']);
  });

  it('names a page without a limit, a limit without a page and a page that was not read', () => {
    expect(faultsOf([page], {})).toEqual(['/en has no limit']);
    expect(faultsOf([page], { '/en': 2, '/gone': 2 })).toEqual(['/gone has a limit and is no page']);
    expect(faultsOf([{ ...page, js: 0 }], { '/en': 2 })).toEqual(['/en names no stylesheet or no script']);
  });
});
