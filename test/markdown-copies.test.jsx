import { describe, expect, it, vi } from 'vitest';

/* The Markdown copies of the pages, from the pages' own elements. On the server a client component is only a reference
   that cannot be called; each one is that here too, so these tests read what the build reads. */
const ref = vi.hoisted(() => () => Object.defineProperty(() => {
  throw new Error('a client component was called on the server');
}, '$$typeof', { value: Symbol.for('react.client.reference') }));
vi.mock('next/navigation', () => ({ usePathname: () => '/en', notFound: () => { throw new Error('not found'); } }));
vi.mock('../app/components/AnimFrame.jsx', () => ({ default: ref() }));
vi.mock('../app/components/WordHighlight.jsx', () => ({ default: ref() }));
vi.mock('../app/components/ContactForm.jsx', () => ({ default: ref() }));
vi.mock('../app/components/NewsletterForm.jsx', () => ({ default: ref() }));
vi.mock('../app/components/BuybackBurn.jsx', () => ({ default: ref() }));
vi.mock('../app/components/CopyButton.jsx', () => ({ default: ref() }));
vi.mock('../app/components/Roving.jsx', () => ({ default: ref() }));
vi.mock('../app/components/LegalToc.jsx', () => ({ TocPhone: ref(), TocSide: ref() }));

const { toMarkdown } = await import('../app/lib/markdown.js');
const { pageMarkdown } = await import('../app/lib/page-markdown.js');
const { AGENT_PAGES, hasMarkdown, markdownRoute } = await import('../app/lib/agent-pages.js');
const { PAGE_SOURCES } = await import('../app/lib/page-dates.mjs');
const { LOCALES } = await import('../app/dictionaries/site.mjs');
const { getDictionary } = await import('../app/dictionaries/config.js');
const copies = await import('../app/markdown/[...path]/route.js');
const full = await import('../app/llms-full.txt/route.js');

const base = 'https://efolusi.com/en/about';
const md = (node) => toMarkdown(node, { base });

describe('elements as Markdown', () => {
  it('headings, text, strong words and links, with addresses made whole', async () => {
    expect(await md(<section><h2>Title</h2><p>One <strong>two</strong>, <a href="/en/terms#pay">three</a>.</p></section>)).toBe(
      '## Title\n\nOne **two**, [three](https://efolusi.com/en/terms#pay).'
    );
  });

  it('a bold name and its text in two elements stay apart', async () => {
    expect(await md(<div><b>Private</b><span>Off by default.</span></div>)).toBe('**Private** Off by default.');
  });

  it('a list, with a nested block under its item', async () => {
    expect(await md(<ul><li>One</li><li><h3>Two</h3><p>Text</p></li></ul>)).toBe('- One\n- ### Two\n\n  Text');
  });

  it('a table, without the labels meant for the eye', async () => {
    const table = (
      <table>
        <thead><tr><th>Name</th><th>Use</th></tr></thead>
        <tbody><tr><th>A|B</th><td><span aria-hidden="true">Use</span><span>Both</span></td></tr></tbody>
      </table>
    );
    expect(await md(table)).toBe('| Name | Use |\n| --- | --- |\n| A\\|B | Both |');
  });

  it('facts, questions and a file', async () => {
    expect(await md(<dl><dt>Name</dt><dd>EFO</dd><dt>Decimals</dt><dd>18</dd></dl>)).toBe('**Name:** EFO\n\n**Decimals:** 18');
    expect(await md(<details><summary>Why?</summary><p>So.</p></details>)).toBe('**Why?**\n\nSo.');
    expect(await md(<pre><code><b>Contact:</b> a*b</code></pre>)).toBe('```\nContact: a*b\n```');
  });

  it('a card that is one link keeps its words, then gives the address', async () => {
    expect(await md(<a href="https://x.example/y"><div><h3>Card</h3><p>Text</p></div></a>)).toBe('### Card\n\nText\n\n<https://x.example/y>');
  });

  it('text cannot turn into markup', async () => {
    expect(await md(<p>{'<script> [x](y) *z*'}</p>)).toBe('\\<script> \\[x\\](y) \\*z\\*');
  });

  it('leaves out pictures, forms, buttons and what is hidden', async () => {
    expect(await md(<div><svg><title>t</title></svg><button>b</button><form>f</form><p aria-hidden="true">h</p><span hidden>s</span><p>kept</p></div>)).toBe('kept');
  });

  it('runs a server component, and of a client one reads only the children', async () => {
    const Server = async ({ name }) => <h2>{name}</h2>;
    const Client = ref();
    expect(await md(<><Server name="S" /><Client><p>inside</p></Client></>)).toBe('## S\n\ninside');
  });

  it('takes the named stand-in of a client component, and nothing for a control', async () => {
    const [Card, Control] = [ref(), ref()];
    const parts = new Map([[Card, ({ value }) => <p>{value}</p>], [Control, null]]);
    expect(await toMarkdown(<><Card value="kept" /><Control><p>label</p></Control></>, { base, parts })).toBe('kept');
  });

  it('stops on a client component it can say nothing about, so no page loses its data in silence', async () => {
    const Card = ref();
    await expect(md(<Card t="words" rows={[1]} />)).rejects.toThrow('a client component with no stand-in in the Markdown copy (props: t, rows)');
  });
});

describe('which pages have a copy', () => {
  it('the pages of the sitemap, no draft among them', () => {
    expect([...AGENT_PAGES].sort()).toEqual(Object.keys(PAGE_SOURCES).sort());
  });

  it('reads the address of a page and of its copy', () => {
    expect(hasMarkdown('/en')).toBe(true);
    expect(hasMarkdown('/id/about')).toBe(true);
    for (const path of ['/', '/about', '/en/dpa', '/en/nope', '/fr/about', '/fr/en/about', '/en/', '/enx']) expect(hasMarkdown(path), path).toBe(false);
    expect(markdownRoute('/en.md')).toBe('/markdown/en');
    expect(markdownRoute('/id/about.md')).toBe('/markdown/id/about');
    for (const path of ['/en/about', '/en/about.js', '/en/dpa.md', '/nope.md', '/markdown/en', '/en/.md']) expect(markdownRoute(path), path).toBeNull();
  });
});

describe.each(['en', 'id'])('the copies (%s)', (lang) => {
  it.each(AGENT_PAGES.map((path) => [path || '/']))('%s: front matter, one h1, no leftover of the page\'s code', async (shown) => {
    const text = await pageMarkdown(lang, shown === '/' ? '' : shown);
    expect(text).toMatch(/^---\ntitle: ".+"\ndescription: ".+"\n---\n\n/);
    expect(text.match(/^# \S/gm)).toHaveLength(1);
    expect(text).not.toMatch(/<\/?(svg|div|span|script|p)\b|undefined|\[object|className|\]\(\/|\]\(#/);
    expect(text.length).toBeGreaterThan(500);
  });

  it('carry what the pages say', async () => {
    const t = LOCALES[lang];
    const about = await pageMarkdown(lang, '/about');
    expect(about).toContain(`# ${t.about.h1}`);
    expect(about).toContain(t.about.goalLead);
    const products = await pageMarkdown(lang, '/products');
    for (const id of ['komando', 'serv', 'kidstream']) expect(products, id).toContain(t.p[id].long);
    expect(products).toContain('<https://serv.efolusi.com/>');
    const security = await pageMarkdown(lang, '/security');
    expect(security).toMatch(/\| Komando \| \[komando\.efolusi\.com\]\(https:\/\/komando\.efolusi\.com\/\) \|/);
    const contact = await pageMarkdown(lang, '/contact');
    for (const [q, a] of t.contact.faq) expect(contact).toContain(`**${q}**\n\n${a}`);
    const token = await pageMarkdown(lang, '/token');
    expect(token).toContain('0xb61a09e93b4f14585e9afbac3adaea626f25fb07');
    const d = getDictionary(lang).token;
    const wallets = ['0x23bb2435a859ec52736bab3180806b8c7ae85fc6', '0x0297e732858a4d99f5e6aa5ec72fb9f715396f4e', '0x000000000000000000000000000000000000dEaD'];
    wallets.forEach((address, i) => {
      expect(token).toContain(`**${d.bbWallets[i][0]}:** [${address}](https://bscscan.com/address/${address})`);
    });
    expect(token).toContain(`${d.bbCopyNote} [${d.bbCopyLink}](https://efolusi.com/${lang}/token#buyback)`);
    const terms = await pageMarkdown(lang, '/terms');
    for (const { head } of getDictionary(lang).terms.sections) expect(terms).toContain(`## ${head}`);
  });
});

describe('the routes that hold them', () => {
  it('build one file per page and language', () => {
    const params = copies.generateStaticParams();
    expect(params).toHaveLength(AGENT_PAGES.length * 2);
    expect(params).toContainEqual({ path: ['en'] });
    expect(params).toContainEqual({ path: ['id', 'about'] });
  });

  it('answer Markdown for a page and 404 for anything else', async () => {
    const ask = (...path) => copies.GET(new Request('https://efolusi.com/markdown'), { params: Promise.resolve({ path }) });
    const page = await ask('id', 'about');
    expect(page.status).toBe(200);
    expect(page.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(page.headers.get('link')).toBe('<https://efolusi.com/id/about>; rel="canonical"');
    expect((await ask('en')).headers.get('link')).toBe('<https://efolusi.com/en>; rel="canonical"');
    expect(await page.text()).toContain(`# ${LOCALES.id.about.h1}`);
    for (const path of [['en', 'dpa'], ['fr'], ['en', 'constructor']]) expect((await ask(...path)).status, path.join('/')).toBe(404);
  });

  it('llms-full.txt holds every English page in full', async () => {
    const res = await full.GET();
    const text = await res.text();
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(text).toMatch(/^# Efolusi\n\n> /);
    for (const path of AGENT_PAGES) {
      expect(text, path).toContain(`<!-- https://efolusi.com/en${path} -->`);
      expect(text, path).toContain((await pageMarkdown('en', path)).trim());
    }
  });
});
