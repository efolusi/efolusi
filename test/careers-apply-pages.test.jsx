import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

/* The apply pages exist only while the switch is on. Off (as shipped): no apply page and no role page is
   generated and My applications is a 404, so visitors see no change (test/careers-closed.test.jsx). On: the role
   page's apply button leads to the apply page. */

vi.mock('next/navigation', () => ({ usePathname: () => '/en/careers', notFound: () => { throw new Error('NEXT_NOT_FOUND'); } }));
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => <main id="main">{children}</main> }));
const params = (o) => ({ params: Promise.resolve(o) });

describe('switch off (as shipped)', () => {
  it('generates no apply page and no role page, and 404s My applications', async () => {
    vi.resetModules();
    const Apply = await import('../app/[lang]/careers/[slug]/apply/page.js');
    const Mine = await import('../app/[lang]/careers/applications/page.js');
    const Role = await import('../app/[lang]/careers/[slug]/page.js');
    expect(Apply.generateStaticParams()).toEqual([]);
    expect(Apply.dynamicParams).toBe(false);
    await expect(Apply.default(params({ lang: 'en', slug: 'go-engineer' }))).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(Mine.default(params({ lang: 'en' }))).rejects.toThrow('NEXT_NOT_FOUND');
    expect(Role.generateStaticParams()).toEqual([]);
    await expect(Role.default(params({ lang: 'en', slug: 'go-engineer' }))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('switch on', () => {
  it('generates one apply page per role, renders the form shell, and the role page links to it', async () => {
    vi.resetModules();
    vi.doMock('../app/lib/careers.mjs', async (orig) => { const real = await orig(); return { ...real, APPLY_FORM_ON: true, LISTED_OPENINGS: real.OPENINGS }; });
    const Apply = await import('../app/[lang]/careers/[slug]/apply/page.js');
    const Mine = await import('../app/[lang]/careers/applications/page.js');
    const Role = await import('../app/[lang]/careers/[slug]/page.js');
    expect(Apply.generateStaticParams().map((p) => p.slug)).toContain('go-engineer');
    const apply = renderToStaticMarkup(await Apply.default(params({ lang: 'id', slug: 'go-engineer' })));
    expect(apply).toContain('Melamar');
    // col-1-7 places the card only inside a grid: without one it ran the full 1200 px (seen 2026-12-26).
    expect(apply).toContain('<div class="wrap split"><div class="card col-1-7 read-col">');
    expect(renderToStaticMarkup(await Mine.default(params({ lang: 'en' })))).toContain('My applications');
    const role = renderToStaticMarkup(await Role.default(params({ lang: 'en', slug: 'go-engineer' })));
    expect(role).toContain('href="/en/careers/go-engineer/apply"');
    expect(role).not.toContain('mailto:');
    vi.doUnmock('../app/lib/careers.mjs');
  });
});
