import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

/* While the apply switch is off, visitors see the careers words that are live on main (2026-12-26): the careers
   page, the home card, the about close and the contact FAQ say no role is open, no role page exists, the sitemap and
   llms.txt list none, and no page emits a JobPosting. The expected words are main's, copied here by hand. */

vi.mock('next/navigation', () => ({ usePathname: () => '/en', notFound: () => { throw new Error('NEXT_NOT_FOUND'); } }));
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => <main id="main">{children}</main> }));

const MAIN = {
  en: {
    pageTitle: 'Careers at Efolusi: how we work and how to say hello',
    lede: "We like people who build things that help. No role is open right now, but you can still say hello. The best people we've worked with almost never matched a job post exactly.",
    roles: 'No open roles right now',
    jobsH: 'No open roles right now',
    jobsBody: 'If you like how we work, write and say hello anyway.',
    aboutClose: 'No role is open right now, but we read every message from people who build things that help.',
    faq: ['Are you hiring?', 'Not right now: no role is open. If you like how we work, say hello through the form.']
  },
  id: {
    pageTitle: 'Karier di Efolusi: cara kami bekerja dan cara menyapa',
    lede: 'Kami suka orang yang membangun hal berguna. Saat ini tidak ada posisi terbuka, tetapi Anda tetap bisa menyapa. Orang-orang terbaik yang pernah bekerja dengan kami hampir tidak pernah pas persis dengan sebuah lowongan.',
    roles: null,
    jobsH: 'Saat ini tidak ada posisi terbuka',
    jobsBody: 'Kalau Anda suka cara kami bekerja, Anda tetap bisa menulis dan menyapa kami.',
    aboutClose: 'Saat ini tidak ada posisi terbuka, tetapi kami membaca setiap pesan dari orang yang membangun hal yang bermanfaat.',
    faq: ['Apakah sedang merekrut?', 'Tidak untuk saat ini: tidak ada posisi terbuka. Kalau Anda suka cara kami bekerja, sapa kami lewat formulir.']
  }
};
const params = (o) => ({ params: Promise.resolve(o) });
const decode = (html) => html.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

describe('switch off: the careers words visitors see are main\'s', () => {
  it.each(['en', 'id'])('(%s) careers page: main\'s title, lede and no list of roles', async (lang) => {
    const Careers = await import('../app/[lang]/careers/page.js');
    const html = decode(renderToStaticMarkup(await Careers.default(params({ lang }))));
    expect((await Careers.generateMetadata(params({ lang }))).title).toContain(MAIN[lang].pageTitle);
    expect(html).toContain(MAIN[lang].lede);
    if (MAIN[lang].roles) expect(html).toContain(MAIN[lang].roles);
    expect(html).not.toMatch(/\/careers\/[a-z-]+-(engineer|designer)/);
    expect(html).not.toContain('JobPosting');
  });

  it.each(['en', 'id'])('(%s) home card, about close and contact FAQ', async (lang) => {
    const { LOCALES } = await import('../app/dictionaries/site.mjs');
    const t = LOCALES[lang];
    const cards = Object.values(t).filter((v) => v && typeof v === 'object' && 'jobsH' in v);
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) expect([c.jobsH, c.jobsBody]).toEqual([MAIN[lang].jobsH, MAIN[lang].jobsBody]);
    expect(t.about.closeLead).toBe(MAIN[lang].aboutClose);
    expect(t.contact.faq.find(([q]) => q === MAIN[lang].faq[0])).toEqual(MAIN[lang].faq);
    const Contact = await import('../app/[lang]/contact/page.js');
    const html = decode(renderToStaticMarkup(await Contact.default(params({ lang }))));
    expect(html).toContain(MAIN[lang].faq[1]);
  });

  it('no role page, no sitemap entry, llms.txt says no role is open, no JobPosting anywhere', async () => {
    const Role = await import('../app/[lang]/careers/[slug]/page.js');
    expect(Role.generateStaticParams()).toEqual([]);
    await expect(Role.default(params({ lang: 'en', slug: 'go-engineer' }))).rejects.toThrow('NEXT_NOT_FOUND');
    const { default: sitemap } = await import('../app/sitemap.js');
    expect(sitemap().map((e) => e.url).filter((u) => /\/careers\/./.test(u))).toEqual([]);
    const llms = await (await (await import('../app/llms.txt/route.js')).GET()).text();
    expect(llms).toContain('https://efolusi.com/en/careers: what working here is like; no role is open right now');
    const { EMIT_JOB_POSTING } = await import('../app/lib/careers.mjs');
    expect(EMIT_JOB_POSTING).toBe(false);
  });
});
