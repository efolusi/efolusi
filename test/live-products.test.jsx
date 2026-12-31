import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

/* What is live is shown as live: a product with a site links to it on its card and in llms.txt, and one with a release
   never reads "Coming soon". Every repository that may not be without a release gets a made-up tag here. */
const TAG = 'v9.8.7';
vi.hoisted(() => {
  const ids = ['komando', 'cops', 'zoyya', 'trady', 'kongkow', 'toolips', 'cuwan', 'meridian', 'glamor', 'design-tokens'];
  process.env.EFOLUSI_RELEASES = JSON.stringify(Object.fromEntries(ids.map((id) => [id, 'v9.8.7'])));
});

const { LOCALES, PRODUCTS, agentFiles } = await import('../app/dictionaries/site.mjs');
const { ProductCard } = await import('../app/components/SiteParts.jsx');
const { UNRELEASED, releaseRepos } = await import('../app/lib/latest-releases.mjs');
const { GET } = await import('../app/llms.txt/route.js');
const { collectTargets } = await import('../scripts/check-product-links.mjs');

const body = await GET().text();
const card = (p, lang) => renderToStaticMarkup(<ProductCard p={p} t={LOCALES[lang]} lang={lang} long id={p.id} />);
const llmsLine = (p) => body.split('\n').find((line) => line.startsWith(`- ${p.name} (`));
const live = PRODUCTS.filter((p) => p.href?.endsWith('.efolusi.com'));
const released = PRODUCTS.filter((p) => p.id in releaseRepos && !UNRELEASED.includes(p.id));

describe('a product whose site is live', () => {
  it('covers every product site, Serv among them', () => {
    expect(live.map((p) => p.id)).toEqual(['komando', 'cops', 'zoyya', 'trady', 'kongkow', 'toolips', 'cuwan', 'serv', 'meridian']);
  });

  it.each(live)('$id: its card and its llms.txt line lead there and never call the site coming', (p) => {
    for (const lang of ['en', 'id']) {
      expect(card(p, lang)).toContain(`href="${p.href}"`);
      expect(card(p, lang)).toContain(LOCALES[lang].visit);
      expect(card(p, lang)).not.toContain(LOCALES[lang].noSite);
    }
    expect(llmsLine(p)).toContain(`(${p.href})`);
    expect(llmsLine(p)).not.toMatch(/site is coming soon/i);
  });
});

describe('a released product', () => {
  it.each(released)('$id: shows its version, not "Coming soon"', (p) => {
    for (const lang of ['en', 'id']) {
      expect(card(p, lang)).toContain(`<span class="badge badge-ver">${TAG}</span>`);
      expect(card(p, lang)).not.toContain('badge-soon');
    }
    expect(llmsLine(p)).toContain(`, release ${TAG}`);
  });
});

describe('the files for AI agents', () => {
  const agents = body.slice(body.indexOf('## For AI agents'), body.indexOf('## Shared platform'));

  it('links the llms.txt of every live site and the skill of every command line and of Meridian', () => {
    for (const p of live) expect(agents, p.id).toContain(`[${p.name} llms.txt](${p.href}/llms.txt)`);
    for (const id of ['komando', 'cops', 'zoyya', 'trady', 'kongkow', 'toolips', 'cuwan', 'serv']) {
      expect(agents, id).toContain(`(https://raw.githubusercontent.com/sgnd/${id}/main/skills/${id}/SKILL.md)`);
    }
    expect(agents).toContain('(https://meridian.efolusi.com/skills/SKILL.md)');
    expect(agents).not.toMatch(/null|undefined|Kidstream|Studio/);
  });

  it('says how to install every released command line, and nothing for Serv, which has no release', () => {
    const line = (name) => agents.split('\n').find((l) => l.startsWith(`- [${name} llms.txt]`));
    for (const p of released.filter((x) => x.holder === 'person')) expect(line(p.name), p.id).toMatch(/\. Install: \S/);
    expect(line('Toolips')).toContain("Install: `curl --proto '=https' --tlsv1.2 -fsSL https://raw.githubusercontent.com/sgnd/toolips/main/install.sh | sh`");
    expect(line('Serv')).not.toContain('Install');
  });

  it('the link check asks for each of them', () => {
    const targets = collectTargets(() => '');
    for (const p of PRODUCTS) for (const url of Object.values(agentFiles(p)).filter(Boolean)) expect(targets.has(url), url).toBe(true);
  });
});
