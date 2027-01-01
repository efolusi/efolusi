import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';

import nextConfig from '../next.config.mjs';
import { answerForAgents } from '../app/_lib/agent-answer.js';
import { robotsFor } from '../app/lib/robots.js';
import { GET as robots } from '../app/robots.txt/route.js';

process.env.EFOLUSI_PUBLIC_FILES = nextConfig.env.EFOLUSI_PUBLIC_FILES;
process.env.EFOLUSI_PAGE_PATHS = nextConfig.env.EFOLUSI_PAGE_PATHS;
const { middleware } = await import('../middleware');

/* What an AI agent gets: robots.txt by host, a page as Markdown when it asks for that, and the way to it from the HTML.
   The same on the built Worker: test/browser/agent-files.e2e.js. */
describe('robots.txt by host', () => {
  it('lets every crawler into production, names the AI crawlers, says what the text may be used for, and gives the sitemap', () => {
    const text = robotsFor('efolusi.com');
    const groups = text.split('\n\n').filter((group) => group.startsWith('User-agent: '));
    expect(groups.length).toBeGreaterThan(10);
    for (const group of groups) expect(group).toMatch(/^User-agent: \S+\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\nAllow: \/$/);
    for (const agent of ['*', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) expect(text).toContain(`User-agent: ${agent}\n`);
    expect(text).toContain('\nSitemap: https://efolusi.com/sitemap.xml\n');
    expect(text).not.toMatch(/disallow/i);
  });

  it.each(['dev.efolusi.com', 'localhost:3000', 'www.efolusi.com.evil.test', 'efolusi.com.example', '', undefined])('keeps every crawler out of %s and names no sitemap', (host) => {
    expect(robotsFor(host)).toBe('User-agent: *\nDisallow: /\n');
  });

  it.each(['efolusi.com:443', 'Efolusi.com'])('takes %s for production', (host) => {
    expect(robotsFor(host)).toContain('\nSitemap: https://efolusi.com/sitemap.xml\n');
  });

  it('the route takes the forwarded host before the host of the request', async () => {
    const res = robots(new Request('https://any.example/robots.txt', { headers: { 'x-forwarded-host': 'efolusi.com', host: 'internal.example' } }));
    expect(await res.text()).toContain('\nSitemap: https://efolusi.com/sitemap.xml\n');
  });

  it('the route reads the host of the request and answers plain text', async () => {
    const ask = (host) => robots(new Request('https://any.example/robots.txt', { headers: { host } }));
    expect(ask('efolusi.com').headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(await ask('efolusi.com').text()).toBe(robotsFor('efolusi.com'));
    expect(await ask('preview.example').text()).toBe('User-agent: *\nDisallow: /\n');
  });
});

describe('the answer to one request', () => {
  /** A site with an HTML page for every address and a copy for every .md one, unless `copy` says otherwise. */
  const site = ({ copy = 200 } = {}) => {
    const asked = [];
    const serve = async (request) => {
      const { pathname, search } = new URL(request.url);
      asked.push(`${pathname}${search}`);
      if (pathname.endsWith('.md')) return new Response('# Copy', { status: copy, headers: { 'content-type': 'text/markdown; charset=utf-8' } });
      return new Response('<h1>Page</h1>', { headers: { 'content-type': 'text/html; charset=utf-8', vary: 'RSC, Next-Url', 'content-security-policy': "default-src 'self'" } });
    };
    return { serve, asked };
  };
  const ask = (path, accept, init = {}) => new Request(`https://efolusi.com${path}`, { ...init, headers: accept ? { accept } : {} });
  const BROWSER = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';

  it('gives an agent that asks for Markdown the copy', async () => {
    const { serve, asked } = site();
    const res = await answerForAgents(ask('/en/about?ref=x', 'text/markdown, text/html;q=0.5'), serve);
    expect(asked).toEqual(['/en/about.md']);
    expect(await res.text()).toBe('# Copy');
    expect(res.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(res.headers.get('vary')).toBe('Accept');
  });

  it.each([['a browser', BROWSER], ['a client that takes anything', '*/*'], ['no Accept', null]])('gives %s the page, with the way to the copy', async (_, accept) => {
    const { serve, asked } = site();
    const res = await answerForAgents(ask('/id', accept), serve);
    expect(asked).toEqual(['/id']);
    expect(await res.text()).toBe('<h1>Page</h1>');
    expect(res.headers.get('link')).toBe('</llms.txt>; rel="describedby"; type="text/plain", </id.md>; rel="alternate"; type="text/markdown"');
    expect(res.headers.get('vary')).toBe('RSC, Next-Url, Accept');
    expect(res.headers.get('content-security-policy')).toBe("default-src 'self'");
  });

  it('answers HEAD as it answers GET, with the way to the copy', async () => {
    const { serve } = site();
    const res = await answerForAgents(ask('/id', BROWSER, { method: 'HEAD' }), serve);
    expect(res.headers.get('link')).toContain('</id.md>; rel="alternate"; type="text/markdown"');
    expect(res.headers.get('vary')).toBe('RSC, Next-Url, Accept');
  });

  it('gives the page when the copy does not answer', async () => {
    const { serve } = site({ copy: 404 });
    const res = await answerForAgents(ask('/en/about', 'text/markdown'), serve);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('<h1>Page</h1>');
  });

  it('passes on untouched what has no copy, and every request that is not a read', async () => {
    const { serve } = site();
    for (const request of [ask('/en/dpa', 'text/markdown'), ask('/', 'text/markdown'), ask('/en/nope', BROWSER), ask('/en', BROWSER, { method: 'POST' })]) {
      const res = await answerForAgents(request, serve);
      expect(res.headers.get('link'), request.url).toBeNull();
      expect(res.headers.get('vary'), request.url).toBe('RSC, Next-Url');
    }
  });
});

describe('the address of a copy', () => {
  const get = (path) => middleware(new NextRequest(`https://efolusi.com${path}`));

  it('is served from the route that holds it, kept by no shared cache', () => {
    for (const [path, target] of [['/en.md', '/markdown/en'], ['/id/about.md', '/markdown/id/about']]) {
      const res = get(path);
      expect(res.status, path).toBe(200);
      expect(res.headers.get('x-middleware-rewrite'), path).toBe(`https://efolusi.com${target}`);
      expect(res.headers.get('cache-control'), path).toContain('no-store');
    }
  });

  it('is a 404 for a page without one, and the route is no address of its own', () => {
    for (const path of ['/en/dpa.md', '/en/nope.md', '/about.md', '/markdown/en', '/markdown/id/about']) expect(get(path).status, path).toBe(404);
  });
});
