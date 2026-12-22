import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import nextConfig from '../next.config.mjs';
import { SecurityTxt } from '../app/components/SiteParts.jsx';

/* The home page shows security.txt as a file. It is the served file: next.config.mjs reads it when the site is built,
   so a renewed Expires (or any changed line) shows on the page without a second edit. */
const served = readFileSync(new URL('../public/.well-known/security.txt', import.meta.url), 'utf8').trimEnd();
const handed = JSON.parse(nextConfig.env.EFOLUSI_SECURITY_TXT);

describe('the security.txt on the home page', () => {
  it('the build hands over every line of the served file, field and value', () => {
    expect(handed.map(([field, value]) => `${field}: ${value}`).join('\n')).toBe(served);
  });

  it('shows exactly those lines, each field in bold', () => {
    const html = renderToStaticMarkup(<SecurityTxt title="security.txt on efolusi.com" lines={handed} />);
    const code = html.match(/<code>([\s\S]*)<\/code>/)[1];
    expect(code.replace(/<\/?b>/g, '')).toBe(served);
    expect(code.match(/<b>[A-Za-z-]+:<\/b>/g)).toHaveLength(handed.length);
  });
});
