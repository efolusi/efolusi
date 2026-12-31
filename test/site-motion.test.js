import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const { ENTRANCE } = await import('../app/components/SitePage.jsx');

/* The motion of the redesigned pages (approved on 2026-12-22): the hero enters once, every control
   answers the pointer, the loops come to rest by themselves, and under reduced motion everything rests and nothing
   stays hidden.
   No section fades or slides in on scroll. */
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const site = read('app/site.css');
const chrome = read('app/chrome.css');
/* The text of every @media (prefers-reduced-motion:reduce) block, braces matched. */
const reduced = (css) => {
  const head = '@media (prefers-reduced-motion:reduce){';
  const blocks = [];
  for (let at = css.indexOf(head); at !== -1; at = css.indexOf(head, at + 1)) {
    let depth = 0;
    for (let i = at + head.length - 1; i < css.length; i += 1) {
      if (css[i] === '{') depth += 1;
      if (css[i] === '}') depth -= 1;
      if (depth === 0) {
        blocks.push(css.slice(at + head.length, i));
        break;
      }
    }
  }
  return blocks.join('\n');
};

describe('the hero enters once on load', () => {
  it('starts hidden only once the script has marked the page, so without script it is there at once', () => {
    expect(site).toContain('html.m-enter [data-enter] .enter{opacity:0;transform:translateY(12px);filter:blur(4px)}');
    expect(read('app/components/SitePage.jsx')).toContain("d.classList.add('m-enter')");
  });

  /* A transparent element is no paint for LCP: the faded heading was counted only once it showed, after the fonts
     (Lighthouse mobile 3.2 to 3.9 s on the hero pages, 1.2 to 1.7 s with the heading painted from the first frame). */
  it('paints the heading in its place from the first frame: no fade, no rise, no blur', () => {
    expect(site).toContain('html.m-enter [data-enter] h1.enter{opacity:1;transform:none;filter:none}');
    const at = site.indexOf('html.m-enter [data-enter] h1.enter{opacity:1;transform:none;filter:none}');
    expect(at).toBeGreaterThan(site.indexOf('html.m-enter [data-enter] .enter{opacity:0;'));
  });

  /* On token and contact the lead is longer than the heading and was the largest paint: faded, it held LCP at 3.3 to
     3.8 s after the heading was fixed. It keeps its rise and blur, never its fade. */
  it('never makes the lead transparent', () => {
    const at = site.indexOf('html.m-enter [data-enter] .t-lead.enter{opacity:1}');
    expect(at).toBeGreaterThan(site.indexOf('html.m-enter [data-enter] .enter{opacity:0;'));
  });

  /* The heading is the largest paint of most pages: it may stay hidden for the first painted frame only (it waited
     700 ms before, which held LCP back by as much). The script runs here against a stand-in page and frame clock. */
  it('reveals the hero on the second frame after the first paint, and by a timer when no frame comes', () => {
    const run = () => {
      const classes = new Set();
      const frames = [];
      const timers = [];
      const env = {
        document: { documentElement: { classList: { add: (c) => classes.add(c) } } },
        requestAnimationFrame: (fn) => frames.push(fn),
        setTimeout: (fn, ms) => timers.push([fn, ms])
      };
      new Function('document', 'requestAnimationFrame', 'setTimeout', ENTRANCE)(env.document, env.requestAnimationFrame, env.setTimeout);
      return { classes, frames, timers };
    };
    const a = run();
    expect([...a.classes]).toEqual(['m-enter']);
    a.frames.shift()();
    expect(a.classes.has('m-enter-done')).toBe(false);
    a.frames.shift()();
    expect(a.classes.has('m-enter-done')).toBe(true);
    const b = run();
    expect(b.timers.map(([, ms]) => ms)).toEqual([1000]);
    b.timers[0][0]();
    expect(b.classes.has('m-enter-done')).toBe(true);
  });

  it('shows heading, lead, actions and facts 100 ms apart in 300 ms, the picture at 200 ms', () => {
    expect(site).toContain('transition:opacity 300ms var(--ease-enter),transform 300ms var(--ease-enter),filter 300ms var(--ease-enter)');
    expect(site).toContain('html.m-enter-done [data-enter] .enter:nth-child(2){transition-delay:100ms}');
    expect(site).toContain('html.m-enter-done [data-enter] .enter:nth-child(3){transition-delay:200ms}');
    expect(site).toContain('html.m-enter-done [data-enter] .enter:nth-child(4){transition-delay:300ms}');
    expect(site).toContain('html.m-enter-done [data-enter] .enter-art{transition-delay:200ms}');
  });

  it('under reduced motion the hero is shown at once', () => {
    expect(reduced(site)).toContain('html.m-enter [data-enter] .enter{opacity:1;transform:none;filter:none}');
  });

  it('the inline script carries no nonce: the page is prerendered and the CSP names the script by hash', () => {
    expect(read('app/components/SitePage.jsx')).toContain('<script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: ENTRANCE }} />');
  });
});

describe('nothing moves because the page scrolled, except the one moment in its own section', () => {
  it('no component reveals a section on scroll', () => {
    for (const file of ['app/components/SiteParts.jsx', 'app/components/SitePage.jsx', 'app/[lang]/page.js']) {
      expect(read(file), file).not.toMatch(/IntersectionObserver|\breveal\b/);
    }
  });

  it('a picture frame watches the view only to play its loops again, never to show or hide anything', () => {
    const frame = read('app/components/AnimFrame.jsx');
    expect(frame.match(/IntersectionObserver\(/g)).toHaveLength(1);
    expect(frame).toContain('new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && play())');
    expect(frame).not.toMatch(/\breveal\b|opacity|hidden|visible/);
  });

  it('the statement moment rests in full ink without script and under reduced motion', () => {
    expect(site).toContain('.mo-wh .mo-w{color:color-mix(in oklab,var(--ink) 50%,var(--bg));transition:color 160ms ease}');
    expect(site).toContain('@media (prefers-reduced-motion:reduce){.mo-wh .mo-w{color:var(--ink);transition:none}.mo-wh strong .mo-w{color:var(--accent)}}');
    const moment = read('app/components/WordHighlight.jsx');
    // The half-ink look needs the class the script adds after mount; the server render has none.
    expect(moment).toContain("className={`mo-wh__text${live ? ' mo-wh' : ''}`}");
    expect(moment).toContain('useState(false)');
  });
});

describe('the loops (pulses on the pictures and diagrams)', () => {
  const loops = ['.art .flow', '.art .float', '.links path'];

  it('cycle in 3.2 s', () => {
    expect(site).toContain('animation:flow 3.2s linear infinite');
    expect(site).toContain('animation:bob 3.2s var(--ease-standard) infinite alternate');
  });

  it('move every link of a diagram with one loop: round dots, one dash, the pictures\' flow', () => {
    expect(site).toContain('.links path{fill:none;stroke:var(--iso-flow);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:0 8;animation:flow 3.2s linear infinite}');
    // a gap of 40 px between two boxes: five periods, so four whole dots show between the half dots under the boxes
    for (const gap of ['.chain{display:flex;align-items:stretch;gap:40px;', '.lanes{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px;', '.chain{flex-direction:column;gap:40px}', '.lanes{grid-template-columns:minmax(0,1fr);gap:40px}', '.blocks{position:relative;display:flex;flex-direction:column;gap:40px;']) expect(site).toContain(gap);
    // the old stripes, each with its own length and phase, are gone
    expect(site).not.toMatch(/repeating-linear-gradient|tree-trunk|tree-bar|\.wire\b|b-wires|@keyframes (wire|trunk)/);
    // the gap between the lanes is the grid's own, so the three lane cards are equally wide
    expect(site).not.toMatch(/\.lane\{[^}]*margin|\.lane:(first|last)/);
  });

  it.each(loops)('%s stops under reduced motion', (selector) => {
    expect(reduced(site)).toContain(selector);
  });

  it.each(loops)('%s rests inside a resting frame', (selector) => {
    const rested = [...site.matchAll(/\[data-rest\][^{]*\{animation:none\}/g)].map((m) => m[0]).join(' ');
    expect(rested).toContain(`[data-rest] ${selector.replace('.art ', '')}`);
  });
});

describe('every control answers the pointer', () => {
  it('buttons lift 1 px on hover and press to 0.96, never when disabled', () => {
    expect(chrome).toContain('.btn:not(:disabled):active{transform:scale(.96)}');
    expect(chrome).toContain('@media (hover:hover){.btn-primary:hover{background:var(--accent-hover)}');
    expect(chrome).toContain('@media (hover:hover) and (prefers-reduced-motion:no-preference){.btn-primary:hover,.btn-secondary:hover{transform:translateY(-1px)}}');
  });

  it('the primary button lies flat: no rule gives it a shadow', () => {
    const rules = [...chrome.matchAll(/([^{}]*\.btn-primary[^{}]*)\{([^{}]*)\}/g)];
    expect(rules.length).toBeGreaterThan(0);
    for (const [, selector, body] of rules) expect(body, selector).not.toContain('box-shadow');
  });

  it('linked cards lift 2 px and their arrow moves up and right', () => {
    expect(site).toContain('@media (hover:hover){a.card:hover,.lift:hover{box-shadow:var(--shadow-md);border-color:var(--border-strong)}}');
    expect(site).toContain('@media (hover:hover) and (prefers-reduced-motion:no-preference){a.card:hover,.lift:hover{transform:translateY(-2px)}}');
    expect(site).toContain('@media (hover:hover) and (prefers-reduced-motion:no-preference){a.pcard:hover .foot svg{transform:translate(2px,-2px)}}');
  });

  it('text links draw their underline from the left', () => {
    expect(chrome).toContain('@media (hover:hover){.link:hover{background-size:100% 1.5px}}');
  });


  it('under reduced motion the cards and buttons keep their colour change and drop the movement', () => {
    expect(reduced(site)).toContain('a.card,.lift,.tchip{transition:none}');
    expect(chrome).toContain('@media (prefers-reduced-motion:reduce){.btn{transition:none}}');
  });
});

/* Every stylesheet of the site, not only the ones named above: a hover may change colour or shadow for everybody, but it
   moves a part only for a reader who has not asked for less motion. Dropping the transition alone still jumps. */
const sheets = (dir) =>
  readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sheets(`${dir}/${entry.name}`) : entry.name.endsWith('.css') ? [`${dir}/${entry.name}`] : []
  );
/* Each rule that moves a part while something is hovered, nested rules included: the hover may stand on the rule
   itself or on one around it, and declarations may stand before a nested rule. */
const hoverMoves = (css) => {
  const stack = [];
  const moves = [];
  let text = '';
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') {
      const start = text.lastIndexOf(';') + 1;
      if (stack.length) stack.at(-1).body += text.slice(0, start);
      stack.push({ selector: text.slice(start).trim(), body: '' });
      text = '';
    } else if (ch === '}') {
      const rule = stack.pop();
      const chain = [...stack, rule].map(({ selector }) => selector);
      if (chain.some((selector) => /:hover/.test(selector)) && /(^|;)\s*(transform|translate|scale|rotate)\s*:(?!\s*none)/.test(rule.body + text)) {
        moves.push({
          selector: chain.filter((selector) => !selector.startsWith('@')).join(' '),
          guarded: chain.some((selector) => /^@media\b.*\(prefers-reduced-motion:\s*no-preference\)/.test(selector))
        });
      }
      text = '';
    } else text += ch;
  }
  return moves;
};

describe('no hover moves a part under reduced motion', () => {
  it('tells a guarded hover transform from one outside the guard', () => {
    const sample = '@media (hover:hover){a:hover{color:red;transform:scale(2)}b:hover{text-transform:none}}@media (prefers-reduced-motion:no-preference){i:hover{translate:1px}}';
    expect(hoverMoves(sample)).toEqual([{ selector: 'a:hover', guarded: false }, { selector: 'i:hover', guarded: true }]);
  });

  it('reads nested rules: a hover around the moving rule, and a move before a nested rule', () => {
    expect(hoverMoves('a:hover{svg{transform:scale(2)}}')).toEqual([{ selector: 'a:hover svg', guarded: false }]);
    expect(hoverMoves('a:hover{transform:scale(2);svg{color:red}}')).toEqual([{ selector: 'a:hover', guarded: false }]);
    expect(hoverMoves('a{color:red;&:hover{@media (prefers-reduced-motion:no-preference){scale:2}}}')).toEqual([{ selector: 'a &:hover', guarded: true }]);
  });

  it('keeps every hover transform of every stylesheet inside @media (prefers-reduced-motion:no-preference)', () => {
    const found = sheets('app').flatMap((file) => hoverMoves(read(file)).map((move) => ({ file, ...move })));
    expect(found.map(({ file }) => file)).toEqual(expect.arrayContaining(['app/chrome.css', 'app/rest.css', 'app/site.css']));
    expect(found.filter(({ guarded }) => !guarded)).toEqual([]);
  });
});
