import { execFile } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PRODUCTS } from '../app/dictionaries/site.mjs';

/* Every logo of brand/logos/, each in five files: the one-colour mark and four coloured forms. serv has no colour form
   yet: its one-colour mark stays in scripts/art/marks/, the only file left there. */
const LOGOS = ['komando', 'trady', 'toolips', 'cuwan', 'kongkow', 'meridian', 'glamor', 'design-tokens', 'cops', 'zoyya'];
const FORMS = ['', '-light', '-dark', '-box-light', '-box-dark'];
const FILES = LOGOS.flatMap((id) => FORMS.map((f) => `${id}${f}.svg`));
/* The favicon set of every logo, made from its box form (brand/logos/favicons/<id>/). */
const FAVICONS = ['apple-touch-icon.png', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon.svg'];

/* The colours the owner approved on 2026-12-23 (the sheets all-A and all-B), typed from those sheets, not read from
   forms.json: mark light, mark dark, box and ink light, box and ink dark. zoyya's mark is its own box (no ink). */
const K = '#1E1A14', W = '#FCFBF9', BROWN = ['#5C3A1F', '#DFB585', ['#5C3A1F', '#F4E9D2'], ['#DFB585', '#2C1709']];
const APPROVED = {
  komando: ['#A8623A', '#E7B496', ['#CD8F69', K], ['#CD8F69', K]],
  cops: ['#1F5FA8', '#6FA8E6', ['#1F5FA8', W], ['#6FA8E6', '#14202C']],
  zoyya: ['#545A2A', '#C3C88A', ['#545A2A'], ['#C3C88A']],
  toolips: ['#0A7686', '#4FD1E0', ['#0A7686', W], ['#4FD1E0', '#1C1814']],
  kongkow: ['#237A42', '#5FD27F', ['#14120D', '#5FD27F'], ['#5FD27F', '#14120D']],
  trady: ['#8A6100', '#FFD400', ['#FFD400', K], ['#FFD400', K]],
  cuwan: ['#2D753D', '#8FCB9A', ['#CFE6D2', '#1F5A2D'], ['#A9D6B2', '#173D20']],
  meridian: BROWN,
  glamor: BROWN,
  'design-tokens': BROWN,
};

const path = (p) => new URL(p, import.meta.url);
const fills = (file) => [...readFileSync(path(`../brand/logos/${file}`), 'utf8').matchAll(/<path fill="([^"]+)"/g)].map((m) => m[1]);

/* WCAG relative luminance and contrast ratio. */
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/* Runs brand/logos/check.mjs on a folder. The run is asynchronous: a synchronous child (execFileSync, spawnSync) held
   the test worker's event loop for the whole run, so neither the test timeout nor Vitest could act, and the deploy job
   of v0.7.1 sat in this file for 41 minutes until it was cancelled. A run that passes CHILD_TIMEOUT is killed, and the
   test fails with what the check printed so far. */
const CHILD_TIMEOUT = 20000;
const root = new URL('..', import.meta.url);
const check = (dir) =>
  new Promise((resolve) => {
    execFile('node', ['brand/logos/check.mjs', dir], { cwd: root, encoding: 'utf8', timeout: CHILD_TIMEOUT, killSignal: 'SIGKILL' }, (error, stdout, stderr) =>
      resolve({ status: error ? (typeof error.code === 'number' ? error.code : null) : 0, signal: error?.signal ?? null, stdout, stderr })
    );
  });

// Several tests start brand/logos/check.mjs, which decodes every mark and favicon (PNG and ICO); a busy CI runner needs more than the 5 s default.
describe('product marks (EF21, EF24)', { timeout: 30000 }, () => {
  it('every logo is at /<id>.svg', () => {
    for (const id of LOGOS) expect(existsSync(path(`../public/${id}.svg`)), id).toBe(true);
    expect(existsSync(path('../public/meridian-mark.svg'))).toBe(false);
  });

  it('every logo has its five files in brand/logos, and nothing else is an svg there', () => {
    const svgs = readdirSync(path('../brand/logos/')).filter((f) => f.endsWith('.svg')).sort();
    expect(svgs).toEqual([...FILES].sort());
  });

  it('each public logo file is a byte-for-byte copy of its source in brand/logos', () => {
    for (const file of FILES) {
      const source = readFileSync(path(`../brand/logos/${file}`));
      expect(readFileSync(path(`../public/${file}`)).equals(source), file).toBe(true);
    }
  });

  it('every product that shows a mark has its source: brand/logos, or scripts/art/marks for serv alone', () => {
    for (const product of PRODUCTS.filter((p) => p.mark)) {
      const file = LOGOS.includes(product.mark) ? `../brand/logos/${product.mark}.svg` : `../scripts/art/marks/${product.mark}.svg`;
      expect(existsSync(path(file)), product.id).toBe(true);
    }
    expect(readdirSync(path('../scripts/art/marks/'))).toEqual(['serv.svg']);
  });

  it('the pictures and the one-colour marks of the site are drawn from the files of brand/logos', async () => {
    const { MARKS } = await import('../app/lib/site-art.generated.js');
    const paths = (file) => [...readFileSync(path(file), 'utf8').matchAll(/<path[^>]*?d="([^"]+)"/g)].map((m) => m[1]);
    for (const id of LOGOS) expect(MARKS[id], id).toEqual(paths(`../brand/logos/${id}.svg`));
  });

  it('the box form the site draws is the box form of brand/logos, with the colours of its light and dark file', async () => {
    const { BOXES } = await import('../app/lib/site-art.generated.js');
    expect(Object.keys(BOXES).sort()).toEqual([...LOGOS].sort());
    for (const id of LOGOS) {
      const light = readFileSync(path(`../brand/logos/${id}-box-light.svg`), 'utf8');
      expect(BOXES[id].paths.map((p) => p.d), id).toEqual([...light.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]));
      expect(BOXES[id].light, id).toEqual(APPROVED[id][2]);
      expect(BOXES[id].dark, id).toEqual(APPROVED[id][3]);
    }
  });

  it('the sources and the public marks pass the logo system check', async () => {
    for (const dir of ['brand/logos', 'public']) {
      const run = await check(dir);
      expect(run.status, `${dir}: ${run.signal ?? ''}\n${run.stdout}\n${run.stderr}`).toBe(0);
      expect(run.stdout, dir).toContain('CHECK: PASS');
    }
    // Two runs of up to CHILD_TIMEOUT each: the test allows both, so a slow run fails with the check's own output.
  }, 2 * CHILD_TIMEOUT + 5000);

  it('the coloured forms carry the approved colours', () => {
    for (const [id, [light, dark, boxLight, boxDark]] of Object.entries(APPROVED)) {
      expect(fills(`${id}.svg`), id).toEqual(['#2C1709']);
      expect(fills(`${id}-light.svg`), id).toEqual([light]);
      expect(fills(`${id}-dark.svg`), id).toEqual([dark]);
      expect(fills(`${id}-box-light.svg`), id).toEqual(boxLight);
      expect(fills(`${id}-box-dark.svg`), id).toEqual(boxDark);
    }
  });

  it('each coloured mark reads on the page, and each box ink on its box, at 4.5:1 or more', () => {
    const tokens = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('@efolusi/meridian/tokens.json'), 'utf8'));
    const page = tokens.surface.page;
    const light = tokens.sand[page.$value.slice(1, -1).split('.')[1]].$value;
    const dark = page.$extensions['com.efolusi.meridian'].modes.dark;
    for (const [id, [ml, md, bl, bd]] of Object.entries(APPROVED)) {
      expect(ratio(ml, light), `${id} mark on the light page`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(md, dark), `${id} mark on the dark page`).toBeGreaterThanOrEqual(4.5);
      if (bl[1]) expect(ratio(bl[0], bl[1]), `${id} ink on the light box`).toBeGreaterThanOrEqual(4.5);
      if (bd[1]) expect(ratio(bd[0], bd[1]), `${id} ink on the dark box`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the check fails a form whose colour or shape drifts from its source', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'logos-'));
    try {
      for (const file of FILES) copyFileSync(path(`../brand/logos/${file}`), join(dir, file));
      const box = join(dir, 'cops-box-light.svg');
      writeFileSync(box, readFileSync(box, 'utf8').replace('#1F5FA8', '#1F5FA9'));
      const mark = join(dir, 'trady-dark.svg');
      writeFileSync(mark, readFileSync(mark, 'utf8').replace(/ d="M\d+/, ' d="M1'));
      const run = await check(dir);
      expect(run.status).toBe(1);
      expect(run.stdout).toContain('FAIL cops-box-light.svg');
      expect(run.stdout).toContain('FAIL trady-dark.svg');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('every logo has its favicon set, with the light box in the icon and the dark box for a dark browser', () => {
    for (const [id, [, , boxLight, boxDark]] of Object.entries(APPROVED)) {
      expect(readdirSync(path(`../brand/logos/favicons/${id}/`)).sort(), id).toEqual(FAVICONS);
      const svg = readFileSync(path(`../brand/logos/favicons/${id}/icon.svg`), 'utf8');
      expect([...svg.matchAll(/<path class="[a-z]+" fill="([^"]+)"/g)].map((m) => m[1]), id).toEqual(boxLight);
      for (const c of boxDark) expect(svg, id).toContain(`{fill:${c}}`);
    }
  });

  it('the check prints FAIL, and does not crash, when a one-colour mark has no path of the right form', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'logos-'));
    try {
      for (const file of FILES) copyFileSync(path(`../brand/logos/${file}`), join(dir, file));
      const plain = join(dir, 'cuwan.svg');
      writeFileSync(plain, readFileSync(plain, 'utf8').replace('<path fill=', '<path stroke="#000" fill='));
      const run = await check(dir);
      expect(run.status).toBe(1);
      expect(run.stderr).not.toContain('TypeError');
      expect(run.stdout).toContain('FAIL cuwan.svg');
      expect(run.stdout).toContain('FAIL cuwan-box-dark.svg');
      expect(run.stdout).toContain('no path of the right form');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('the check fails a favicon of the wrong kind, size or colour', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'logos-'));
    try {
      for (const file of FILES) copyFileSync(path(`../brand/logos/${file}`), join(dir, file));
      cpSync(path('../brand/logos/favicons/'), join(dir, 'favicons'), { recursive: true });
      const f = (id, file) => join(dir, 'favicons', id, file);
      copyFileSync(f('cops', 'icon-512.png'), f('cops', 'icon-maskable-512.png'));
      copyFileSync(f('toolips', 'apple-touch-icon.png'), f('trady', 'apple-touch-icon.png'));
      copyFileSync(f('kongkow', 'icon-192.png'), f('kongkow', 'icon-512.png'));
      const run = await check(dir);
      expect(run.status).toBe(1);
      expect(run.stdout).toContain('FAIL favicons/cops/icon-maskable-512.png');
      expect(run.stdout).toContain('FAIL favicons/trady/apple-touch-icon.png');
      expect(run.stdout).toContain('FAIL favicons/kongkow/icon-512.png');
      expect(run.stdout).not.toContain('FAIL favicons/zoyya');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
