import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

/* The careers list and one page per opening (owner, 2026-12-25: real open roles, "mulai dari atas ke bawah"): the list
   shows the six openings from the top of the stack to the bottom, each links to its own page in both languages, the
   apply button mails hi@efolusi.com with the role in the subject, and no page emits a JobPosting while the place of
   work and the kind of employment are unknown. */

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/careers',
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  }
}));
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => <main id="main">{children}</main> }));

const { getDictionary } = await import('../app/dictionaries/config.js');
const { EMIT_JOB_POSTING, OPENINGS, applyHref } = await import('../app/lib/careers.mjs');
const List = (await import('../app/[lang]/careers/page.js')).default;
const Opening = await import('../app/[lang]/careers/[slug]/page.js');
const { default: sitemap } = await import('../app/sitemap.js');
const { LOCALES } = await import('../app/dictionaries/site.mjs');

const ORDER = ['product-designer', 'front-end-engineer', 'apple-platform-engineer', 'go-engineer', 'cloud-engineer', 'security-engineer'];
const params = (o) => ({ params: Promise.resolve(o) });

const html = {};
beforeAll(async () => {
  for (const lang of ['en', 'id']) {
    html[`/${lang}/careers`] = renderToStaticMarkup(await List(params({ lang })));
    for (const { slug } of OPENINGS) html[`/${lang}/careers/${slug}`] = renderToStaticMarkup(await Opening.default(params({ lang, slug })));
  }
});

describe('the careers list', () => {
  it('keeps the openings in stack order, top to bottom', () => {
    expect(OPENINGS.map((o) => o.slug)).toEqual(ORDER);
  });

  it.each(['en', 'id'])('(%s) shows one linked row per opening, in that order, under #roles', (lang) => {
    const page = html[`/${lang}/careers`];
    const at = page.indexOf('id="roles"');
    const block = page.slice(at, page.indexOf('</section>', at));
    const hrefs = [...block.matchAll(/<a class="opening" href="([^"]+)"/g)].map(([, h]) => h);
    expect(hrefs).toEqual(ORDER.map((slug) => `/${lang}/careers/${slug}`));
    const titles = [...block.matchAll(/<h3 class="t-h4">([^<]+)<\/h3>/g)].map(([, t]) => t);
    expect(titles).toEqual(ORDER.map((slug) => getDictionary(lang).careers.openings[slug].title));
  });

  it.each([['en', 'Remote · Full time'], ['id', 'Jarak jauh · Penuh waktu']])('(%s) every opening says remote and full time, on the list and on its page', (lang, words) => {
    const list = html[`/${lang}/careers`];
    const at = list.indexOf('id="roles"');
    const block = list.slice(at, list.indexOf('</section>', at));
    expect(block.split(`</svg>${words}</span>`)).toHaveLength(ORDER.length + 1);
    for (const slug of ORDER) expect(html[`/${lang}/careers/${slug}`]).toContain(`</svg>${words}</span>`);
  });

  it.each(['en', 'id'])('(%s) "How we work" and "What to tell us" put the heading above a full-width list, said once', (lang) => {
    const page = html[`/${lang}/careers`];
    const d = getDictionary(lang).careers;
    for (const id of ['how', 'ask']) {
      const at = page.indexOf(`id="${id}"`);
      const block = page.slice(at, page.indexOf('</section>', at));
      expect(block).not.toContain('split');
      expect(block.indexOf(`id="${id}-h"`)).toBeLessThan(block.indexOf('<ul class="ask-list cols'));
    }
    expect(d.howBody.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length).toBe(1);
  });

  it.each(['en', 'id'])('(%s) the hero button leads to the openings', (lang) => {
    expect(html[`/${lang}/careers`]).toContain(`<a class="btn btn-primary" href="#roles">`);
  });

  it('every opening has its words in both languages, with the same number of items', () => {
    for (const slug of ORDER) {
      const [en, id] = ['en', 'id'].map((lang) => getDictionary(lang).careers.openings[slug]);
      for (const o of [en, id]) for (const key of ['title', 'layer', 'line']) expect(o[key], `${slug} ${key}`).toBeTruthy();
      expect(id.does).toHaveLength(en.does.length);
      expect(id.knows).toHaveLength(en.knows.length);
    }
  });
});

describe('one opening', () => {
  it('has a page for each opening and no other', () => {
    expect(Opening.generateStaticParams()).toEqual(ORDER.map((slug) => ({ slug })));
    expect(Opening.dynamicParams).toBe(false);
  });

  it('an unknown slug is a 404', async () => {
    await expect(Opening.default(params({ lang: 'en', slug: 'nope' }))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it.each(['en', 'id'])('(%s) shows the title, both lists, and a way back to all openings', (lang) => {
    const d = getDictionary(lang).careers;
    for (const slug of ORDER) {
      const page = html[`/${lang}/careers/${slug}`];
      const o = d.openings[slug];
      expect(page).toContain(`<h1 class="t-display enter">${o.title.replace(/&/g, '&amp;')}</h1>`);
      expect([...page.matchAll(/<h1\b/g)]).toHaveLength(1);
      expect(page).toContain(`<h2 class="t-h3" id="do-h">${d.doTitle}</h2>`);
      expect(page).toContain(`>${d.knowTitle}</h2>`);
      const checks = [...page.matchAll(/<ul class="checks"[^>]*>([\s\S]*?)<\/ul>/g)].map(([, list]) => list.match(/<li\b/g).length);
      expect(checks).toEqual([o.does.length, o.knows.length]);
      expect(page).toContain(`href="/${lang}/careers#roles"`);
    }
  });

  it.each([
    ['en', 'go-engineer', 'mailto:hi@efolusi.com?subject=Application%3A%20Go%20engineer%2C%20command%20lines'],
    ['id', 'go-engineer', 'mailto:hi@efolusi.com?subject=Lamaran%3A%20Engineer%20Go%2C%20command%20line']
  ])('(%s) the apply button mails hi@efolusi.com with the role in the subject', (lang, slug, href) => {
    const d = getDictionary(lang).careers;
    expect(applyHref(d.applySubject, d.openings[slug].title)).toBe(href);
    const page = html[`/${lang}/careers/${slug}`];
    expect(page.split(`href="${href.replace(/&/g, '&amp;')}"`)).toHaveLength(3);
  });

  it('its breadcrumb goes Efolusi, Careers, the opening', () => {
    const page = html['/en/careers/security-engineer'];
    const ld = JSON.parse(page.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);
    expect(ld.itemListElement.map((s) => [s.position, s.item])).toEqual([
      [1, 'https://efolusi.com/en'],
      [2, 'https://efolusi.com/en/careers'],
      [3, 'https://efolusi.com/en/careers/security-engineer']
    ]);
  });
});

describe('the other pages follow the openings', () => {
  const NONE_OPEN = /no open roles?|no role is open|not right now|tidak ada posisi terbuka|tidak untuk saat ini/i;

  it.each(['en', 'id'])('(%s) no copy says no role is open while openings exist', (lang) => {
    expect(OPENINGS.length).toBeGreaterThan(0);
    expect(JSON.stringify(LOCALES[lang]) + JSON.stringify(getDictionary(lang))).not.toMatch(NONE_OPEN);
  });

  it.each(['en', 'id'])('(%s) the careers title and lede give the count as a number from the data, as the home card does', (lang) => {
    const d = getDictionary(lang).careers;
    for (const text of [d.meta.title, d.lede]) {
      expect(text).toContain(String(OPENINGS.length));
      expect(text).not.toMatch(/\b(six|enam)\b/i);
    }
  });

  it.each(['en', 'id'])('(%s) the home card and the about close count the openings', (lang) => {
    const t = LOCALES[lang];
    expect(t.home.jobsH).toContain(String(OPENINGS.length));
    expect(t.about.closeLead).toContain(String(OPENINGS.length));
  });

  it.each([['en', 'Are you hiring?'], ['id', 'Apakah sedang merekrut?']])('(%s) the contact FAQ answer counts the openings and links the careers page', async (lang, q) => {
    const [, answer, link] = LOCALES[lang].contact.faq.find(([question]) => question === q);
    expect(answer).toContain(String(OPENINGS.length));
    expect(link).toEqual([`efolusi.com/${lang}/careers`, `/${lang}/careers`]);
    const Contact = (await import('../app/[lang]/contact/page.js')).default;
    const page = renderToStaticMarkup(await Contact(params({ lang })));
    expect(page).toContain(`<a class="link" href="/${lang}/careers">efolusi.com/${lang}/careers</a>`);
  });
});

describe('JobPosting behind one switch', () => {
  it('the switch is off, and no careers page emits a JobPosting', () => {
    expect(EMIT_JOB_POSTING).toBe(false);
    for (const [url, page] of Object.entries(html)) expect(page, url).not.toContain('JobPosting');
  });

  it('switched on, each opening page emits one JobPosting with the owner\'s facts and no salary', async () => {
    vi.resetModules();
    vi.doMock('../app/lib/careers.mjs', async (orig) => ({ ...(await orig()), EMIT_JOB_POSTING: true }));
    const On = (await import('../app/[lang]/careers/[slug]/page.js')).default;
    const page = renderToStaticMarkup(await On(params({ lang: 'id', slug: 'go-engineer' })));
    vi.doUnmock('../app/lib/careers.mjs');
    const records = [...page.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(([, j]) => JSON.parse(j));
    const jobs = records.filter((r) => r['@type'] === 'JobPosting');
    expect(jobs).toHaveLength(1);
    const [job] = jobs;
    const o = getDictionary('id').careers.openings['go-engineer'];
    expect(job).toMatchObject({
      title: o.title,
      datePosted: '2026-12-25',
      employmentType: 'FULL_TIME',
      jobLocationType: 'TELECOMMUTE',
      applicantLocationRequirements: { '@type': 'Country', name: 'Indonesia' },
      hiringOrganization: { '@id': 'https://efolusi.com/#organization' },
      url: 'https://efolusi.com/id/careers/go-engineer'
    });
    expect(job.description).toContain(`<li>${o.does[0]}</li>`);
    expect(job).not.toHaveProperty('baseSalary');
  });

  it('middleware and the CSP check know each opening as a page, and no folder name leaks as one', async () => {
    const { pagePaths } = await import('../app/lib/page-paths.mjs');
    const paths = pagePaths(new URL('../app', import.meta.url).pathname);
    for (const slug of ORDER) expect(paths).toContain(`/careers/${slug}`);
    expect(paths.filter((p) => p.includes('['))).toEqual([]);
  });

  it('the sitemap lists every opening in both languages', () => {
    const urls = sitemap().map((e) => e.url);
    for (const slug of ORDER) for (const lang of ['en', 'id']) expect(urls).toContain(`https://efolusi.com/${lang}/careers/${slug}`);
  });
});
