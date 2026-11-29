import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';

import nextConfig from '../next.config.mjs';
import { middleware } from '../middleware';

// next.config.mjs lists public/ at build time and hands the list to middleware through env.
process.env.EFOLUSI_PUBLIC_FILES = nextConfig.env.EFOLUSI_PUBLIC_FILES;

const PATH = '/.well-known/security.txt';
const file = new URL(`../public${PATH}`, import.meta.url);
const lines = () => readFileSync(file, 'utf8').trimEnd().split('\n');
const field = (name) => lines().filter((line) => line.startsWith(`${name}: `)).map((line) => line.slice(name.length + 2));

/* EF76: RFC 9116 security.txt. One Contact (security@efolusi.com, no alias), Expires renewed before it is 60 days out. */
describe('security.txt (RFC 9116)', () => {
  it('is a file in public/, so it is served at /.well-known/security.txt', () => {
    expect(existsSync(file)).toBe(true);
  });

  it('is not rewritten to a locale path by the middleware', () => {
    const res = middleware(new NextRequest(new URL(`https://efolusi.com${PATH}`)));
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    expect(res.headers.get('location')).toBeNull();
  });

  it('has exactly the agreed fields and no other', () => {
    expect(lines().map((line) => line.split(': ')[0])).toEqual(['Contact', 'Expires', 'Preferred-Languages', 'Canonical']);
    expect(field('Contact')).toEqual(['mailto:security@efolusi.com']);
    expect(field('Preferred-Languages')).toEqual(['id, en']);
    expect(field('Canonical')).toEqual(['https://efolusi.com/.well-known/security.txt']);
  });

  it('Expires is ISO 8601 and at least 60 days away (renew it before that)', () => {
    const [expires] = field('Expires');
    expect(expires).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
    const days = (Date.parse(expires) - Date.now()) / 86_400_000;
    expect(days, `Expires ${expires} is ${Math.floor(days)} days away: renew security.txt`).toBeGreaterThanOrEqual(60);
  });
});
