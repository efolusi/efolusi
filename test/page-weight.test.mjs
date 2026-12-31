import { createServer } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { faultsOf, filesOf, weigh } from '../scripts/page-weight.mjs';

const PAGE = 'https://site.test/en';

describe('the files a page makes a browser download', () => {
  it('takes stylesheets, scripts, preloads and pictures, each once', () => {
    const html = `<link rel="stylesheet" href="/a.css"/><link href="/a.css" rel="preload" as="style"/><script src="/b.js?v=1&amp;w=2" async=""></script>
      <link rel="preload" as="font" href="/c.woff2"/><img alt="" src="/d.png"/>`;
    expect(filesOf(html, PAGE)).toEqual(['/a.css', '/b.js?v=1&w=2', '/c.woff2', '/d.png'].map((path) => `https://site.test${path}`));
  });

  it('leaves out other hosts, inline scripts, data addresses and links that load nothing', () => {
    const html = `<script src="https://other.test/x.js"></script><script>1</script><script src="/old.js" noModule=""></script><img src="data:image/gif;base64,AA"/>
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

describe('weighing a site', () => {
  let server, site;
  beforeAll(async () => {
    const answers = {
      '/page': [200, '<link rel="stylesheet" href="/a.css"/><script src="/b.js"></script><img src="/c.png"/>'],
      '/a.css': [200, 'a{}'.repeat(1000)],
      '/b.js': [200, 'let a;'],
      '/c.png': [200, 'x'.repeat(500)],
      '/moved': [308, ''],
      '/broken': [500, ''],
      '/en/not-found': [404, '<p>Not here</p>']
    };
    server = createServer((request, response) => {
      const [status, body] = answers[request.url] ?? [404, ''];
      response.writeHead(status, status === 308 ? { location: '/page' } : {}).end(body);
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    site = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(() => new Promise((done) => server.close(done)));

  it('counts text as gzip and a picture as it is', async () => {
    const [page] = await weigh(site, ['/page']);
    expect(page.css).toBeLessThan(200);
    expect(page.picture).toBe(500);
    expect(page.total).toBe(page.html + page.css + page.js + page.font + page.picture);
  });

  it('stops at a page that moved, broke or is gone, and reads the 404 page itself', async () => {
    await expect(weigh(site, ['/moved'])).rejects.toThrow('answers 308');
    await expect(weigh(site, ['/broken'])).rejects.toThrow('answers 500');
    await expect(weigh(site, ['/gone'])).rejects.toThrow('answers 404');
    expect(await weigh(site, ['/en/not-found'])).toHaveLength(1);
  });
});
