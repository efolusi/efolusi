import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Tile, Mark } from '../app/components/SiteParts.jsx';
import { PRODUCTS } from '../app/dictionaries/site.mjs';
import { formAt } from '../app/lib/mark-form.js';
import { BOXES, BOXES_SMALL, MARKS, MARKS_SMALL } from '../app/lib/site-art.generated.js';
import { PHONE_ART_PX } from '../scripts/art/iso.mjs';
import { PICTURES, draw } from '../scripts/art/pictures.mjs';

/* Below 32 px the traces of a full mark merge, so a product with a small form (zoyya) shows it there and the full form
   at 32 px and up; a product without one (komando) keeps the full form at every size. */
const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
const firstD = (html) => /<path[^>]* d="([^"]+)"/.exec(html)[1];
const svgD = (file) => /<path[^>]* d="([^"]+)"/.exec(readFileSync(new URL(`../brand/logos/${file}`, import.meta.url), 'utf8'))[1];

describe('small forms of the marks', () => {
  it('reads the small files of zoyya and no small form for komando', () => {
    expect(MARKS_SMALL.zoyya).toEqual([svgD('zoyya-small-light.svg')]);
    expect(BOXES_SMALL.zoyya.paths[0].d).toBe(svgD('zoyya-box-small-light.svg'));
    expect(MARKS_SMALL.komando).toBeUndefined();
    expect(BOXES_SMALL.komando).toBeUndefined();
  });

  it.each([[31, 'small'], [28, 'small'], [32, 'full'], [48, 'full']])('a zoyya tile of %i px shows its %s box', (px, form) => {
    const d = firstD(renderToStaticMarkup(createElement(Tile, { p: byId.zoyya, px })));
    expect(d).toBe((form === 'small' ? BOXES_SMALL : BOXES).zoyya.paths[0].d);
    expect(BOXES_SMALL.zoyya.paths[0].d).not.toBe(BOXES.zoyya.paths[0].d);
  });

  it.each([16, 31, 32, 48])('a komando tile of %i px keeps its full box', (px) => {
    expect(firstD(renderToStaticMarkup(createElement(Tile, { p: byId.komando, px })))).toBe(BOXES.komando.paths[0].d);
  });

  it('a one-colour zoyya mark switches at 32 px; komando never', () => {
    const d = (p, size) => firstD(renderToStaticMarkup(createElement(Mark, { p: byId[p], size })));
    expect(d('zoyya', 31)).toBe(MARKS_SMALL.zoyya[0]);
    expect(d('zoyya', 32)).toBe(MARKS.zoyya[0]);
    expect(d('komando', 16)).toBe(MARKS.komando[0]);
    expect(formAt(31, MARKS, MARKS_SMALL, 'komando')).toBe(MARKS.komando);
  });

  it('every mark in the pictures is below 32 px on a phone, so the pictures print the small form', () => {
    for (const name of PICTURES) {
      const { svg, data } = draw(name, 'en');
      const width = Number(/viewBox="[^ ]+ [^ ]+ ([^ ]+) /.exec(svg)[1]);
      for (const m of data.marks) expect(m.side * PHONE_ART_PX / width, `${name} ${m.name}`).toBeLessThan(32);
    }
    const hero = draw('hero', 'en').svg;
    expect(hero).toContain(MARKS_SMALL.zoyya[0]);
    expect(hero).not.toContain(MARKS.zoyya[0]);
    expect(hero).toContain(MARKS.komando[0]);
  });
});
