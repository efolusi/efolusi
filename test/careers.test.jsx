import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

/* The careers list and one page per opening (owner, 2026-12-25: real open roles, "mulai dari atas ke bawah"): the list
   shows the six openings from the top of the stack to the bottom, each links to its own page in both languages, the
   apply button leads to the apply page of the role, and JobPosting stays behind its own switch. Read with the apply
   switch on: off, none of this is shown (test/careers-closed.test.jsx). */

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/careers',
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  }
}));
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => <main id="main">{children}</main> }));
// These tests read the careers pages with the apply switch on; with it off the site shows what is live on main
// (test/careers-closed.test.jsx).
vi.mock('../app/lib/careers.mjs', async (orig) => {
  const real = await orig();
  return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS };
});

const { getDictionary } = await import('../app/dictionaries/config.js');
const { EMIT_JOB_POSTING, OPENINGS } = await import('../app/lib/careers.mjs');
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

  it.each([['en', 'Full time · Remote, for people who live in Indonesia'], ['id', 'Penuh waktu · Jarak jauh, untuk Anda yang tinggal di Indonesia']])('(%s) every opening says full time and remote for people who live in Indonesia, on the list and on its page', (lang, words) => {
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
      expect(id.good).toHaveLength(en.good.length);
      // at most five must-know points, and no version numbers
      expect(en.knows.length).toBeLessThanOrEqual(5);
      for (const o of [en, id]) expect(JSON.stringify([o.knows, o.good, o.does])).not.toMatch(/[A-Za-z] \d+(\.\d+)?\b/);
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
      const checks = [...page.matchAll(/<ul class="checks[^"]*"[^>]*>([\s\S]*?)<\/ul>/g)].map(([, list]) => list.match(/<li\b/g).length);
      expect(checks).toEqual([o.does.length, o.knows.length, o.good.length]);
      // the one must-know of every role stands once, above the lists; the notes on good to have and on proof follow
      expect(page.split(d.commonMust)).toHaveLength(2);
      expect(page.indexOf(d.commonMust)).toBeLessThan(page.indexOf('<ul class="checks" role="list">', page.indexOf('id="know-h"')));
      expect(page.indexOf(d.goodNote)).toBeGreaterThan(page.indexOf('id="good-h"'));
      expect(page).toContain(d.proofNote.replace(/'/g, '&#x27;'));
      expect(page).toContain(`href="/${lang}/careers#roles"`);
    }
  });

  it.each(['en', 'id'])('(%s) both apply buttons lead to the apply page; no email address is offered', (lang) => {
    const page = html[`/${lang}/careers/go-engineer`];
    expect(page.split(`href="/${lang}/careers/go-engineer/apply"`)).toHaveLength(3);
    expect(page).not.toContain('mailto:');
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
    // careersClosed holds the words shown while the switch is off (test/careers-closed.test.jsx)
    const { careersClosed, ...open } = getDictionary(lang);
    expect(JSON.stringify(LOCALES[lang]) + JSON.stringify(open)).not.toMatch(NONE_OPEN);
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
  const recordsOf = (page) => [...page.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(([, j]) => JSON.parse(j));
  const textOf = (markup) => markup.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

  it('the switch is off, and no careers page emits a JobPosting', () => {
    expect(EMIT_JOB_POSTING).toBe(false);
    for (const [url, page] of Object.entries(html)) expect(page, url).not.toContain('JobPosting');
  });

  // Switched on (as it will be once the apply form works): each role page, rendered with the switch on.
  const on = {};
  beforeAll(async () => {
    vi.resetModules();
    vi.doMock('../app/lib/careers.mjs', async (orig) => { const real = await orig(); return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS, EMIT_JOB_POSTING: true }; });
    const On = (await import('../app/[lang]/careers/[slug]/page.js')).default;
    for (const lang of ['en', 'id']) for (const slug of ORDER) on[`/${lang}/careers/${slug}`] = renderToStaticMarkup(await On(params({ lang, slug })));
    // Back to the file's own mock: the switch on, JobPosting off.
    vi.doMock('../app/lib/careers.mjs', async (orig) => { const real = await orig(); return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS }; });
    vi.resetModules();
  });

  for (const lang of ['en', 'id']) {
    it.each(ORDER)(`(${lang}) %s, switched on: one JobPosting, every field true of the visible page`, (slug) => {
      const page = on[`/${lang}/careers/${slug}`];
      const text = textOf(page);
      const d = getDictionary(lang).careers;
      const jobs = recordsOf(page).filter((r) => r['@type'] === 'JobPosting');
      expect(jobs).toHaveLength(1);
      const [job] = jobs;
      // title: the h1
      expect(page).toContain(`<h1 class="t-display enter">${job.title}</h1>`);
      // description: every line of it stands on the page
      for (const [, line] of job.description.matchAll(/<(?:li|p)>([^<]+)<\/(?:li|p)>/g)) expect(text).toContain(line);
      // datePosted: the date the page shows
      expect(page).toContain(`<time dateTime="${job.datePosted}">`);
      expect(job.datePosted).toBe('2026-12-25');
      // full time, remote, and in Indonesia: the line under the title says all three
      expect(job.employmentType).toBe('FULL_TIME');
      expect(job.jobLocationType).toBe('TELECOMMUTE');
      expect(job.applicantLocationRequirements).toEqual({ '@type': 'Country', name: 'Indonesia' });
      expect(text).toContain(`${d.fullTime} · ${d.remote}`);
      expect(d.remote).toContain('Indonesia');
      // with the switch on, applying is on the site: directApply and the apply page (plan point 9)
      expect(job.directApply).toBe(true);
      expect(page).toContain(`href="/${lang}/careers/${slug}/apply"`);
      expect(job.hiringOrganization).toEqual({ '@id': 'https://efolusi.com/#organization' });
      expect(job.url).toBe(`https://efolusi.com/${lang}/careers/${slug}`);
      expect(job).not.toHaveProperty('baseSalary');
    });
  }

  it('no careers page, and no careers copy, mentions nationality, age or gender', async () => {
    const { LOCALES } = await import('../app/dictionaries/site.mjs');
    const BIAS = /nationality|national of|citizens?(ship)?\b|kewarganegaraan|warga negara|\bage\b|\baged\b|years old|usia|umur|gender|\bsex\b|jenis kelamin|\bmale\b|female|\bmen\b|\bwomen\b|pria|wanita|laki-laki|perempuan/i;
    for (const [url, page] of Object.entries(html)) expect(textOf(page), url).not.toMatch(BIAS);
    for (const lang of ['en', 'id']) {
      expect(JSON.stringify(getDictionary(lang).careers), lang).not.toMatch(BIAS);
      expect(JSON.stringify(LOCALES[lang].contact.faq), lang).not.toMatch(BIAS);
    }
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
