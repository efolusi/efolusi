// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { LOCALES } from '../app/dictionaries/site.mjs';
import WordHighlight from '../app/components/WordHighlight.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* The statement moment of home: its words in their own spans, the strong part in <strong>, and the spaces exactly as
   the copy has them (a comma right after the strong part stays on it). Screen readers get the sentence once. */
const text = (html) => html.replace(/<\/?[^>]+>/g, '');
let host;
let root;
beforeEach(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe.each(['en', 'id'])('the statement moment (%s)', (lang) => {
  const html = LOCALES[lang].home.statement;
  const sentence = text(html);

  it('reads as the copy, with the spaces and the comma where the copy has them', () => {
    const markup = renderToStaticMarkup(createElement(WordHighlight, { html }));
    const [, shown] = markup.match(/<span aria-hidden="true">([\s\S]*)<\/span><\/p>$/);
    expect(text(shown)).toBe(sentence);
    expect(markup).toContain(`<span class="sr-only">${sentence}</span>`);
    expect(text(shown)).not.toMatch(/ [,.]/);
  });

  it('puts the strong part in <strong>, word by word', () => {
    const markup = renderToStaticMarkup(createElement(WordHighlight, { html }));
    const strong = html.match(/<strong>([\s\S]*?)<\/strong>/)[1];
    const inside = markup.match(/<strong>([\s\S]*?)<\/strong>/)[1];
    expect(text(inside)).toBe(strong);
    expect(inside.match(/class="mo-w/g)).toHaveLength(strong.split(' ').length);
  });

  it('is in ink without script, and takes the half-ink look only once it runs', async () => {
    expect(renderToStaticMarkup(createElement(WordHighlight, { html }))).toMatch(/^<p class="mo-wh__text">/);
    await act(async () => root.render(createElement(WordHighlight, { html })));
    expect(host.querySelector('p').className).toBe('mo-wh__text mo-wh');
  });
});
