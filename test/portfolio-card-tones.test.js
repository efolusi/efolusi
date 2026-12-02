import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ProductPortfolio from '../app/components/ProductPortfolio.jsx';
import { getDictionary, locales } from '../app/dictionaries/config.js';

/* The product cards are one scale, copper to brown (EF108): eight steps taken from the design system's
   tokens by name, one source for the home sections and the portfolio page. This file pins the approved
   table, proves every value is a token, and measures every text on every card in both themes. */

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const css = read('app/globals.css');
const tokenCss = read('node_modules/@efolusi/meridian/tokens/colors.css');

/* The approved look, in portfolio order, lightest to deepest. Do not change a value without a new owner decision. */
const APPROVED = [
  { id: 'komando', light: 'var(--brand-100)', dark: 'var(--brand-700)', ink: 'dark', muted: 'var(--sand-700)' },
  { id: 'trady', light: 'var(--brand-200)', dark: 'color-mix(in oklab, var(--brand-700) 65%, var(--brand-800))', ink: 'dark', muted: 'var(--sand-700)' },
  { id: 'toolips', light: 'var(--copper-300)', dark: 'color-mix(in oklab, var(--brand-700) 30%, var(--brand-800))', ink: 'dark', muted: 'var(--sand-800)' },
  { id: 'cuwan', light: 'var(--brand-400)', dark: 'color-mix(in oklab, var(--brand-800) 90%, var(--brand-900))', ink: 'dark', muted: 'var(--brand-950)' },
  { id: 'kongkow', light: 'var(--copper-600)', dark: 'color-mix(in oklab, var(--brand-800) 45%, var(--brand-900))', ink: 'dark', muted: 'var(--brand-950)' },
  { id: 'meridian', light: 'var(--brand-700)', dark: 'var(--brand-900)', ink: 'light', muted: 'color-mix(in srgb, var(--text-on-media) 85%, transparent)' },
  { id: 'glamor', light: 'var(--brand-800)', dark: 'color-mix(in oklab, var(--brand-900) 30%, var(--cocoa-900))', ink: 'light', muted: 'color-mix(in srgb, var(--text-on-media) 85%, transparent)' },
  { id: 'design-tokens', light: 'var(--brand-900)', dark: 'color-mix(in oklab, var(--cocoa-900) 65%, var(--brand-950))', ink: 'light', muted: 'color-mix(in srgb, var(--text-on-media) 85%, transparent)' }
];
const DARK_MUTED = 'color-mix(in srgb, var(--text-on-media) 85%, transparent)';

/* ---- the rows of the site CSS ---- */
const declarations = (body) => Object.fromEntries([...body.matchAll(/(--card-[a-z]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
const rowOf = (selector) => {
  const at = css.indexOf(`${selector} {`);
  expect(at, `${selector} is in the CSS`).toBeGreaterThan(-1);
  const open = css.indexOf('{', at);
  return declarations(css.slice(open + 1, css.indexOf('}', open)));
};
const light = (id) => rowOf(`.portfolio-browser [data-product='${id}']`);
const dark = (id) => rowOf(`[data-theme='dark'] .portfolio-browser [data-product='${id}']`);
const darkAll = () => rowOf(`[data-theme='dark'] .portfolio-browser [data-product]`);
const lightAll = () => rowOf(`.portfolio-browser [data-product]`);

/* ---- tokens of the design system (Meridian, from design-tokens), resolved per theme ---- */
const block = (start, end) => tokenCss.slice(start, end);
const lightStart = tokenCss.indexOf(':root');
const darkStart = tokenCss.indexOf('[data-theme="dark"]');
const parseBlock = (text) => Object.fromEntries([...text.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
const LIGHT = parseBlock(block(lightStart, darkStart));
const DARK = { ...LIGHT, ...parseBlock(block(darkStart, tokenCss.indexOf('}', darkStart))) };
const tokenValue = (name, theme) => {
  const map = theme === 'dark' ? DARK : LIGHT;
  let value = map[name];
  for (let i = 0; i < 8 && value && /^var\(--/.test(value); i += 1) value = map[value.match(/^var\(--([a-z0-9-]+)\)$/)[1]];
  return value;
};

/* ---- colour maths: sRGB, OKLab, WCAG ---- */
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toLab = ([r, g, b]) => {
  const [lr, lg, lb] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const fromLab = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gam);
};
const luminance = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const clamp01 = (rgb) => rgb.map((v) => Math.min(1, Math.max(0, v)));

/* A card value is `var(--token)` or `color-mix(in oklab, var(--a) P%, var(--b))`; anything else throws. */
const colourOf = (value, theme) => {
  const single = value.match(/^var\(--([a-z0-9-]+)\)$/);
  if (single) return hexToRgb(tokenValue(single[1], theme));
  const mix = value.match(/^color-mix\(in oklab, var\(--([a-z0-9-]+)\) (\d+)%, var\(--([a-z0-9-]+)\)\)$/);
  if (!mix) throw new Error(`not a token or a mix of two tokens: ${value}`);
  const [, a, p, b] = mix;
  const [la, lb] = [toLab(hexToRgb(tokenValue(a, theme))), toLab(hexToRgb(tokenValue(b, theme)))];
  const w = Number(p) / 100;
  return clamp01(fromLab(la.map((v, i) => v * w + lb[i] * (1 - w))));
};
/* The muted ink is a token, or the on-media token at an alpha over the card. */
const inkOf = (value, theme, card) => {
  const mix = value.match(/^color-mix\(in srgb, var\(--([a-z0-9-]+)\) (\d+)%, transparent\)$/);
  if (!mix) return colourOf(value, theme);
  const fg = hexToRgb(tokenValue(mix[1], theme));
  const alpha = Number(mix[2]) / 100;
  return fg.map((v, i) => v * alpha + card[i] * (1 - alpha));
};

/* The logo disc is a tone of its card: the rule in the CSS, in numbers. */
const discOf = (card) => {
  const [L, a, b] = toLab(card);
  const lift = 0.1 * Math.min(1, Math.max(-1, (0.6 - L) * 100));
  const k = Math.max(1, 0.04 / Math.max(Math.hypot(a, b), 0.005));
  return clamp01(fromLab([L + lift, a * k, b * k]));
};

const cards = APPROVED.map((row) => {
  const out = { ...row };
  for (const theme of ['light', 'dark']) {
    const card = colourOf(row[theme], theme);
    const fg = hexToRgb(tokenValue(theme === 'dark' || row.ink === 'light' ? 'text-on-media' : 'sand-950', theme));
    const muted = inkOf(theme === 'dark' ? DARK_MUTED : row.muted, theme, card);
    out[theme] = { card, fg, muted, disc: discOf(card) };
  }
  return out;
});

describe('the approved table is what the site CSS says', () => {
  it.each(APPROVED)('$id: light row, dark row, ink', (row) => {
    expect(light(row.id)['--card-bg']).toBe(row.light);
    expect(light(row.id)['--card-muted']).toBe(row.muted);
    expect(dark(row.id)['--card-bg']).toBe(row.dark);
    if (row.ink === 'light') expect(light(row.id)['--card-fg']).toBe('var(--text-on-media)');
    else expect(light(row.id)['--card-fg']).toBeUndefined();
  });

  it('the default ink is dark, and every dark card takes light ink at 85%', () => {
    expect(lightAll()['--card-fg']).toBe('var(--sand-950)');
    expect(darkAll()['--card-fg']).toBe('var(--text-on-media)');
    expect(darkAll()['--card-muted']).toBe(DARK_MUTED);
  });

  it('eight steps, lightest to deepest in portfolio order, light and dark', () => {
    const order = ['komando', 'trady', 'toolips', 'cuwan', 'kongkow', 'meridian', 'glamor', 'design-tokens'];
    expect(APPROVED.map((row) => row.id)).toEqual(order);
    for (const theme of ['light', 'dark']) {
      const lightness = cards.map((c) => toLab(c[theme].card)[0]);
      for (let i = 1; i < lightness.length; i += 1) expect(lightness[i], `${theme}: ${order[i]} is deeper than ${order[i - 1]}`).toBeLessThan(lightness[i - 1]);
    }
  });

  it('light and dark both have eight distinct cards, and no dark value equals its light value', () => {
    for (const theme of ['light', 'dark']) expect(new Set(cards.map((c) => c[theme].card.map((v) => Math.round(v * 255)).join())).size).toBe(8);
    for (const c of cards) expect(c.dark.card.map((v) => Math.round(v * 255)).join(), c.id).not.toBe(c.light.card.map((v) => Math.round(v * 255)).join());
  });

  it('the smallest step between two neighbouring cards stays clear (OKLab distance x100)', () => {
    for (const theme of ['light', 'dark']) {
      const labs = cards.map((c) => toLab(c[theme].card));
      for (let i = 1; i < labs.length; i += 1) {
        const d = 100 * Math.hypot(labs[i][0] - labs[i - 1][0], labs[i][1] - labs[i - 1][1], labs[i][2] - labs[i - 1][2]);
        expect(d, `${theme}: step ${i}`).toBeGreaterThan(theme === 'light' ? 6 : 2.5);
      }
    }
  });
});

describe('every card value is a design-system token (no literal colour in the card rows)', () => {
  const rows = [...css.matchAll(/(\.portfolio-browser \[data-product(?:='[a-z-]+')?\]|\[data-theme='dark'\] \.portfolio-browser \[data-product(?:='[a-z-]+')?\]) \{([^{}]*)\}/g)];

  it('finds the eight light rows, the eight dark rows and the two defaults', () => {
    expect(rows.length).toBeGreaterThanOrEqual(18);
  });

  it.each(rows.map(([, selector, body]) => [selector, body]))('%s names only tokens', (selector, body) => {
    expect(body, selector).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(|oklab\(|color\(/);
    for (const value of Object.values(declarations(body))) {
      expect(value, `${selector}: ${value}`).toMatch(/^(var\(--[a-z0-9-]+\)|color-mix\(in (oklab|srgb), var\(--[a-z0-9-]+\)( \d+%)?, (var\(--[a-z0-9-]+\)|transparent)\))$/);
      for (const [, name] of value.matchAll(/var\(--([a-z0-9-]+)\)/g)) expect(tokenValue(name, 'light'), `--${name} is a Meridian token`).toBeTruthy();
    }
  });

  it('no other rule sets a product card colour: one source for home and portfolio', () => {
    const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const owners = [...code.matchAll(/([^{}]+)\{([^{}]*--card-bg:[^{}]*)\}/g)].map(([, selector]) => selector.trim().replace(/\s+/g, ' '));
    const allowed = (s) => /^(\[data-theme='dark'\] )?\.portfolio-browser \[data-product(='[a-z-]+')?\]$/.test(s) || s === '#products .portfolio-featured--primary [data-product]';
    expect(owners.filter((s) => !allowed(s))).toEqual([]);
    expect(css).not.toMatch(/\.portfolio-card--(amber|coral|peach|green|band)\s*\{[^}]*background/);
    expect(css).not.toMatch(/\[data-group[^\]]*\][^{]*\{[^}]*--card-bg/);
  });

  it('the home sections and the portfolio page render the same cards from the same component', () => {
    for (const lang of locales) {
      const products = getDictionary(lang).home.products;
      const home = renderToStaticMarkup(createElement(ProductPortfolio, { products, lang }));
      const page = renderToStaticMarkup(createElement(ProductPortfolio, { products, lang, full: true }));
      for (const [view, html] of [['home', home], ['portfolio', page]]) {
        expect(html, `${lang} ${view}`).toContain('class="portfolio-browser"');
        expect(html, `${lang} ${view}: no inline card colour`).not.toMatch(/style="[^"]*--card-/);
        const ids = [...html.matchAll(/data-product="([a-z-]+)"/g)].map(([, id]) => id);
        expect(new Set(ids).size, `${lang} ${view}: every card names its product`).toBe(ids.length);
        for (const id of ids) expect(APPROVED.map((row) => row.id), `${lang} ${view}: ${id}`).toContain(id);
      }
      const homeIds = [...home.matchAll(/data-product="([a-z-]+)"/g)].map(([, id]) => id).sort();
      const pageIds = [...page.matchAll(/data-product="([a-z-]+)"/g)].map(([, id]) => id).sort();
      expect(homeIds).toEqual(pageIds);
    }
  });
});

describe('contrast, measured (WCAG 2.x), every text on every card, light and dark', () => {
  const pairs = cards.flatMap((c) => ['light', 'dark'].map((theme) => [`${c.id} ${theme}`, c[theme]]));

  it.each(pairs)('%s: title, summary and tag are at least 4.5:1', (name, c) => {
    expect(ratio(c.fg, c.card), `${name} title`).toBeGreaterThanOrEqual(4.5);
    expect(ratio(c.muted, c.card), `${name} summary and tag`).toBeGreaterThanOrEqual(4.5);
  });

  it.each(pairs)('%s: the logo on its disc is at least 3:1, and the disc is a visible tone of its card', (name, c) => {
    expect(ratio(c.fg, c.disc), `${name} logo on disc`).toBeGreaterThanOrEqual(3);
    expect(ratio(c.disc, c.card), `${name} disc on card`).toBeGreaterThan(1.2);
  });

  it('the deep cards keep a margin on their muted ink: 85% of the on-media token on brand-700 is at least 4.5:1 (75% is 4.6, too close)', () => {
    const card = hexToRgb(tokenValue('brand-700', 'light'));
    const cream = hexToRgb(tokenValue('text-on-media', 'light'));
    const over = (alpha) => cream.map((v, i) => v * alpha + card[i] * (1 - alpha));
    expect(ratio(over(0.85), card)).toBeGreaterThanOrEqual(5);
    expect(ratio(over(0.75), card)).toBeLessThan(ratio(over(0.85), card));
  });

  it('light ink is on exactly the three deepest cards in light mode, and on all eight in dark', () => {
    expect(cards.filter((c) => c.ink === 'light').map((c) => c.id)).toEqual(['meridian', 'glamor', 'design-tokens']);
    for (const c of cards) expect(toLab(c.light.card)[0] < 0.6, c.id).toBe(c.ink === 'light');
  });
});

describe('hover, focus and forced colours', () => {
  const ring = (theme) => hexToRgb(tokenValue('text-link', theme));
  const page = (theme) => hexToRgb(tokenValue('surface-page', theme));

  it('the focus ring is drawn outside the card, away from its edge, in the link colour', () => {
    const rule = css.slice(css.indexOf('.portfolio-feature:focus-visible, .portfolio-card:focus-visible'));
    expect(rule.slice(0, rule.indexOf('}'))).toMatch(/outline: 2px solid var\(--text-link\);\s*outline-offset: 4px;/);
  });

  it.each(['light', 'dark'])('the focus ring is at least 3:1 on the %s page, so it shows on the lightest and on the deepest card alike', (theme) => {
    expect(ratio(ring(theme), page(theme))).toBeGreaterThanOrEqual(3);
  });

  it('hover keeps the card colour and ink on every tone', () => {
    const hover = css.slice(css.indexOf('.portfolio-browser [data-product]:hover,'));
    expect(hover.slice(0, hover.indexOf('}'))).toMatch(/background: var\(--card-bg\);\s*color: var\(--card-fg\);/);
  });

  it('forced colours: every card keeps an edge and the disc keeps its shape', () => {
    const at = css.indexOf('@media (forced-colors: active)', css.indexOf("[data-product] .portfolio-mark {"));
    expect(at, 'the card rules have a forced-colors block').toBeGreaterThan(-1);
    const rules = css.slice(at, css.indexOf('\n}\n', at));
    expect(rules).toMatch(/\.portfolio-browser \[data-product\][^{]*\{[^}]*border: 1px solid CanvasText;/);
  });
});
