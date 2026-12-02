import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the phone menu CSS (the panel is out of the flow)', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // The one block that shows the burger: from its media query to the one after.
  const start = css.indexOf('@media (max-width: 900px) {');
  const phone = css.slice(start, css.indexOf('\n@media', start + 10));
  const body = (source, selector) => source.match(new RegExp(`(?:^|\\n)\\s*${selector.replace(/[.[\]]/g, '\\$&')} \\{([^}]*)\\}`))?.[1] ?? '';

  it('lays the open panel over the page under the bar, not in the flow', () => {
    const rule = body(phone, '.mobile-menu');
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/top:\s*100%/);
    expect(rule).toMatch(/left:\s*0/);
    expect(rule).toMatch(/right:\s*0/);
  });

  it('keeps a tall menu reachable and the page behind it still', () => {
    expect(body(phone, '.mobile-menu')).toMatch(/max-height:\s*calc\(100dvh - var\(--nav-h\)\)/);
    expect(body(phone, '.mobile-menu')).toMatch(/overflow-y:\s*auto/);
    expect(body(phone, '.mobile-menu')).toMatch(/overscroll-behavior:\s*contain/);
    expect(body(phone, 'html.menu-open')).toMatch(/overflow:\s*hidden/);
  });

  it('paints the panel with a solid surface, because the bar behind it is see-through', () => {
    expect(body(phone, '.mobile-menu')).toMatch(/background:\s*var\(--surface-page\)/);
  });

  it('draws the scrim from the overlay token, below the panel, over the page', () => {
    const rule = body(phone, '.menu-scrim');
    expect(rule).toMatch(/background:\s*var\(--overlay-scrim\)/);
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/top:\s*100%/);
    expect(rule).toMatch(/display:\s*block/);
  });

  it('shows neither panel nor scrim above the menu width', () => {
    const before = css.slice(0, start);
    expect(body(before, '.mobile-menu')).toMatch(/display:\s*none/);
    expect(body(before, '.menu-scrim')).toMatch(/display:\s*none/);
  });

  it('fades the panel in, and not at all under reduced motion', () => {
    expect(body(phone, '.mobile-menu.is-open')).toMatch(/animation:\s*menu-in/);
    const reduced = css.split('@media (prefers-reduced-motion: reduce) {').slice(1).join('\n');
    expect(reduced).toMatch(/\.mobile-menu\.is-open[^{]*\{[^}]*animation:\s*none/);
  });

  it('keeps the rows 48 px tall, over the 44 px target', () => {
    expect(body(phone, '.mobile-menu a')).toMatch(/min-height:\s*48px/);
  });
});
