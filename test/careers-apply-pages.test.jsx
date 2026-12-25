import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

/* The apply pages exist only while the switch is on. Off (as shipped): no apply page is generated, My applications
   is a 404, and the role page keeps its email button, so visitors see no change. */

vi.mock('next/navigation', () => ({ usePathname: () => '/en/careers', notFound: () => { throw new Error('NEXT_NOT_FOUND'); } }));
vi.mock('../app/components/SitePage.jsx', () => ({ default: ({ children }) => <main id="main">{children}</main> }));
const params = (o) => ({ params: Promise.resolve(o) });

describe('switch off (as shipped)', () => {
  it('generates no apply page and 404s My applications; the role page still mails', async () => {
    vi.resetModules();
    const Apply = await import('../app/[lang]/careers/[slug]/apply/page.js');
    const Mine = await import('../app/[lang]/careers/applications/page.js');
    const Role = await import('../app/[lang]/careers/[slug]/page.js');
    expect(Apply.generateStaticParams()).toEqual([]);
    expect(Apply.dynamicParams).toBe(false);
    await expect(Apply.default(params({ lang: 'en', slug: 'go-engineer' }))).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(Mine.default(params({ lang: 'en' }))).rejects.toThrow('NEXT_NOT_FOUND');
    const html = renderToStaticMarkup(await Role.default(params({ lang: 'en', slug: 'go-engineer' })));
    expect(html).toContain('href="mailto:hi@efolusi.com');
    expect(html).not.toContain('/careers/go-engineer/apply');
  });
});

describe('switch on', () => {
  it('generates one apply page per role, renders the form shell, and the role page links to it', async () => {
    vi.resetModules();
    vi.doMock('../app/lib/careers.mjs', async (orig) => ({ ...(await orig()), APPLY_FORM_ON: true }));
    const Apply = await import('../app/[lang]/careers/[slug]/apply/page.js');
    const Mine = await import('../app/[lang]/careers/applications/page.js');
    const Role = await import('../app/[lang]/careers/[slug]/page.js');
    expect(Apply.generateStaticParams().map((p) => p.slug)).toContain('go-engineer');
    const apply = renderToStaticMarkup(await Apply.default(params({ lang: 'id', slug: 'go-engineer' })));
    expect(apply).toContain('Melamar');
    expect(renderToStaticMarkup(await Mine.default(params({ lang: 'en' })))).toContain('My applications');
    const role = renderToStaticMarkup(await Role.default(params({ lang: 'en', slug: 'go-engineer' })));
    expect(role).toContain('href="/en/careers/go-engineer/apply"');
    expect(role).not.toContain('mailto:');
    vi.doUnmock('../app/lib/careers.mjs');
  });
});
