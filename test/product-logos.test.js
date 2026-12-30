import { execFile } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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

/* The colours approved on 2026-12-23 (the sheets all-A and all-B), typed from those sheets, not read from
   forms.json: mark light, mark dark, box and ink light, box and ink dark. zoyya's mark is its own box (no ink). */
const K = '#1E1A14', W = '#FCFBF9', BROWN = ['#5C3A1F', '#DFB585', ['#5C3A1F', '#F4E9D2'], ['#DFB585', '#2C1709']];
const APPROVED = {
  komando: ['#A8623A', '#E7B496', ['#CD8F69', K], ['#CD8F69', K]],
  cops: ['#1F5FA8', '#6FA8E6', ['#1F5FA8', W], ['#6FA8E6', '#14202C']],
  zoyya: ['#3C4110', '#C3C88A', ['#3C4110'], ['#C3C88A']],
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

/* Runs brand/logos/check.mjs on folders, in one process. The run is asynchronous: a synchronous child (execFileSync,
   spawnSync) held the test worker's event loop for the whole run, so neither the test timeout nor Vitest could act, and
   the deploy job of v0.7.1 sat in this file for 41 minutes until it was cancelled. A run that passes CHILD_TIMEOUT is
   killed, and the tests fail with what the check printed so far. A run takes about a second; the limit leaves room for a
   machine that runs other builds and test suites at the same time. */
const CHILD_TIMEOUT = 60000;
const root = new URL('..', import.meta.url);
const check = (dirs) =>
  new Promise((resolve) => {
    execFile('node', ['brand/logos/check.mjs', ...dirs], { cwd: root, encoding: 'utf8', timeout: CHILD_TIMEOUT, killSignal: 'SIGKILL' }, (error, stdout, stderr) =>
      resolve({ status: error ? (typeof error.code === 'number' ? error.code : null) : 0, signal: error?.signal ?? null, stdout, stderr })
    );
  });

/* Folders with faults on purpose: a copy of brand/logos that each entry breaks. */
const BROKEN = {
  drift: (dir) => {
    const box = join(dir, 'cops-box-light.svg');
    writeFileSync(box, readFileSync(box, 'utf8').replace('#1F5FA8', '#1F5FA9'));
    const mark = join(dir, 'trady-dark.svg');
    writeFileSync(mark, readFileSync(mark, 'utf8').replace(/ d="M\d+/, ' d="M1'));
  },
  noPath: (dir) => {
    const plain = join(dir, 'cuwan.svg');
    writeFileSync(plain, readFileSync(plain, 'utf8').replace('<path fill=', '<path stroke="#000" fill='));
  },
  favicons: (dir) => {
    cpSync(path('../brand/logos/favicons/'), join(dir, 'favicons'), { recursive: true });
    const f = (id, file) => join(dir, 'favicons', id, file);
    copyFileSync(f('cops', 'icon-512.png'), f('cops', 'icon-maskable-512.png'));
    copyFileSync(f('toolips', 'apple-touch-icon.png'), f('trady', 'apple-touch-icon.png'));
    copyFileSync(f('kongkow', 'icon-192.png'), f('kongkow', 'icon-512.png'));
  },
};

/* The one run of the check for this file: the sources, the public marks and every broken folder. The first test that
   asks starts it, the others share its result. section(name) is what the check printed about one folder. */
let shared;
const checked = () =>
  (shared ??= (async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'logos-'));
    try {
      const dirs = { 'brand/logos': 'brand/logos', public: 'public' };
      for (const [name, damage] of Object.entries(BROKEN)) {
        dirs[name] = join(tmp, name);
        mkdirSync(dirs[name]);
        // every svg, the optional small forms too: a product with one draws its icon.svg from it
        for (const file of readdirSync(path('../brand/logos/')).filter((f) => f.endsWith('.svg'))) copyFileSync(path(`../brand/logos/${file}`), join(dirs[name], file));
        damage(dirs[name]);
      }
      const run = await check(Object.values(dirs));
      // The last line is the total of the whole run; it belongs to no folder.
      const parts = run.stdout.replace(/^CHECK: .*\n/m, '').split(/^== (.*)\n/m);
      const section = (name) => parts[parts.indexOf(dirs[name]) + 1] ?? '';
      const said = (name) => `${name}: status ${run.status} ${run.signal ?? ''}\n${section(name)}\n${run.stderr}`;
      const fails = (name) => [...section(name).matchAll(/^FAIL (\S+)/gm)].map((m) => m[1]).sort();
      return { ...run, section, said, fails };
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  })());

// The limit is above CHILD_TIMEOUT, so a slow run fails with the check's own output and not with the runner's bare timeout.
describe('product marks', { timeout: CHILD_TIMEOUT + 5000 }, () => {
  it('every logo is at /<id>.svg', () => {
    for (const id of LOGOS) expect(existsSync(path(`../public/${id}.svg`)), id).toBe(true);
    expect(existsSync(path('../public/meridian-mark.svg'))).toBe(false);
  });

  it('every logo has its five files in brand/logos, and nothing else is an svg there but the optional small forms and 16-forms', () => {
    const forms = ['small', '16'].flatMap((t) => [`-${t}-light`, `-${t}-dark`, `-box-${t}-light`, `-box-${t}-dark`]);
    const small = LOGOS.flatMap((id) => forms.map((f) => `${id}${f}.svg`));
    const svgs = readdirSync(path('../brand/logos/')).filter((f) => f.endsWith('.svg') && !small.includes(f)).sort();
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
    const run = await checked();
    // The run as a whole fails, on the broken folders; that it got to its total line shows it did not stop half way.
    const all = `status ${run.status} ${run.signal ?? ''}\n${run.stdout}\n${run.stderr}`;
    expect(run.status, all).toBe(1);
    // The check counts what it prints: a failure it prints without counting would leave a folder passing on its own.
    const total = run.stdout.match(/^CHECK: FAIL \((\d+)\)$/m);
    expect(total, all).not.toBeNull();
    expect(run.stdout.match(/^FAIL /gm), all).toHaveLength(Number(total[1]));
    for (const name of ['brand/logos', 'public']) {
      for (const file of FILES) expect(run.section(name), run.said(name)).toContain(`PASS ${file}`);
      expect(run.section(name), run.said(name)).not.toMatch(/^FAIL /m);
    }
    for (const id of LOGOS) expect(run.section('brand/logos'), run.said('brand/logos')).toContain(`PASS favicons/${id}/icon.svg`);
  });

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
    const run = await checked();
    expect(run.fails('drift'), run.said('drift')).toEqual(['cops-box-light.svg', 'trady-dark.svg']);
  });

  it('every logo has its favicon set, with the light box in the icon and the dark box for a dark browser', () => {
    for (const [id, [, , boxLight, boxDark]] of Object.entries(APPROVED)) {
      expect(readdirSync(path(`../brand/logos/favicons/${id}/`)).sort(), id).toEqual(FAVICONS);
      const svg = readFileSync(path(`../brand/logos/favicons/${id}/icon.svg`), 'utf8');
      expect([...svg.matchAll(/<path class="[a-z]+" fill="([^"]+)"/g)].map((m) => m[1]), id).toEqual(boxLight);
      for (const c of boxDark) expect(svg, id).toContain(`{fill:${c}}`);
    }
  });

  it('the hole of a favicon is filled with sand.25, which is #FCFBF9', () => {
    const tokens = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('@efolusi/meridian/tokens.json'), 'utf8'));
    const spec = JSON.parse(readFileSync(path('../brand/logos/forms.json'), 'utf8'));
    expect(spec.favicon.hole.zoyya).toBe('{sand.25}');
    expect(tokens.sand['25'].$value.toUpperCase()).toBe('#FCFBF9');
  });

  it('the check prints FAIL, and does not crash, when a one-colour mark has no path of the right form', async () => {
    const run = await checked();
    expect(run.stderr).not.toContain('TypeError');
    expect(run.fails('noPath'), run.said('noPath')).toEqual(FORMS.map((f) => `cuwan${f}.svg`).sort());
    expect(run.section('noPath'), run.said('noPath')).toContain('no path of the right form');
  });

  it('the check fails a favicon of the wrong kind, size or colour', async () => {
    const run = await checked();
    expect(run.fails('favicons'), run.said('favicons')).toEqual(
      ['cops/icon-maskable-512.png', 'kongkow/icon-512.png', 'trady/apple-touch-icon.png'].map((f) => `favicons/${f}`)
    );
  });
});
