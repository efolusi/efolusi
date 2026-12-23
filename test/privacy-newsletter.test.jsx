import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { LEGAL_VERSION } from '../app/dictionaries/legal-base-en.js';
import { getDictionary, locales } from '../app/dictionaries/config.js';
import { newsletterOpen } from '../app/api/_lib/newsletter.js';
import { withNewsletter } from '../app/lib/legal-newsletter.js';
import LegalDocument from '../app/components/LegalDocument.jsx';

vi.mock('next/navigation', () => ({ usePathname: () => '/en/privacy' }));
// SitePage is drawn as its header, <main id="main"> and footer; its stylesheet and entrance script are not under test.
vi.mock('../app/components/SitePage.jsx', async () => {
  const { default: SiteHeader } = await import('../app/components/SiteHeader.jsx');
  const { default: SiteFooter } = await import('../app/components/SiteFooter.jsx');
  return { default: ({ lang, children }) => <><SiteHeader lang={lang} /><main id="main">{children}</main><SiteFooter lang={lang} /></> };
});
// social-icons.js holds JSX in a .js file, which Vitest does not transform; the icons are not under test.
vi.mock('../app/lib/social-icons.js', () => ({ SocialIcon: () => null }));

/* EF114: the privacy notice is true in both states of the newsletter. The page asks the function the form and the
   route read, so a notice that says "open" for a closed newsletter fails here. */

const read = (path) => readFileSync(path, 'utf8');
const textOf = (value) =>
  typeof value === 'string'
    ? [value]
    : Array.isArray(value)
      ? value.flatMap(textOf)
      : value && typeof value === 'object'
        ? Object.values(value).flatMap(textOf)
        : [];
const noticeText = (lang, open) => textOf(withNewsletter(getDictionary(lang).privacy, open)).join('\n');

const OPEN_ENV = {
  BREVO_API_KEY: 'test-key',
  BREVO_NEWSLETTER_LIST_ID: '7',
  BREVO_NEWSLETTER_TEMPLATE_ID_ID: '12',
  BREVO_NEWSLETTER_TEMPLATE_ID_EN: '13',
  BREVO_NEWSLETTER_REDIRECT_URL: 'https://efolusi.com/newsletter/confirmed',
  EFOLUSI_EXTERNAL_ORIGIN: 'https://efolusi.com'
};

describe.each(locales)('the privacy notice (%s)', (lang) => {
  const privacy = getDictionary(lang).privacy;

  it('has no token left in either state, and the state texts are not in the other state', () => {
    for (const open of [false, true]) {
      expect(noticeText(lang, open)).not.toMatch(/\{newsletter\./);
    }
    expect(noticeText(lang, false)).not.toContain(privacy.newsletter.open.website);
    expect(noticeText(lang, true)).not.toContain(privacy.newsletter.closed.website);
  });

  it('closed: says what it said before, no sign-up, nothing stored, Brevo for contact emails only, no newsletter retention', () => {
    const text = noticeText(lang, false);
    expect(text).toContain(privacy.newsletter.closed.website);
    expect(text).toMatch(lang === 'en' ? /not accepting sign-ups/ : /belum menerima pendaftaran/);
    expect(text).toMatch(lang === 'en' ? /Brevo \(contact form emails\)/ : /Brevo \(email formulir kontak\)/);
    expect(text).not.toMatch(/unsubscribe|berhenti berlangganan/);
  });

  it('says "langganan" for the Indonesian thing in both states, and keeps "newsletter" in English', () => {
    for (const open of [false, true]) {
      const text = noticeText(lang, open);
      if (lang === 'id') {
        expect(text).toContain('Formulir langganan');
        expect(text).not.toMatch(/Formulir newsletter|daftar newsletter|email newsletter|Alamat newsletter/);
      } else {
        expect(text).toContain('Newsletter form');
      }
    }
    expect(noticeText(lang, true)).toMatch(lang === 'en' ? /newsletter list/ : /daftar langganan/);
  });

  it('shows the version and date of the base text in both states', () => {
    const meta = (open) => withNewsletter(privacy, open).metaLine;
    for (const open of [false, true]) {
      expect(meta(open)).toContain(lang === 'en' ? 'Last updated 23 December 2026' : 'Terakhir diperbarui 23 Desember 2026');
      expect(meta(open)).toContain(LEGAL_VERSION);
    }
  });

  it('names consent as the legal basis of the newsletter once it is open', () => {
    expect(noticeText(lang, true)).toMatch(lang === 'en' ? /Legal basis: your consent/ : /Dasar pemrosesan: persetujuan Anda/);
  });

  it('open: names the address, the purpose, Brevo and its role, double opt-in, unsubscribing and the retention', () => {
    const text = noticeText(lang, true);
    const facts =
      lang === 'en'
        ? [/email address/, /product launches and company news/, /Brevo/, /on our behalf as our data processor/, /only after you open that link/, /link to unsubscribe/, /until you unsubscribe/, /hi@efolusi\.com/]
        : [/alamat email/, /peluncuran produk dan kabar perusahaan/, /Brevo/, /atas nama kami sebagai pemroses data/, /baru masuk daftar langganan setelah membuka tautan/, /tautan untuk berhenti berlangganan/, /sampai Anda berhenti berlangganan/, /hi@efolusi\.com/];
    for (const fact of facts) expect(text, String(fact)).toMatch(fact);
    expect(text).not.toMatch(lang === 'en' ? /not accepting sign-ups|not stored or sent anywhere/ : /belum menerima pendaftaran|tidak disimpan dan tidak dikirim ke mana pun/);
  });

  it('keeps the same sections and anchors in both states', () => {
    const ids = (doc) => doc.sections.map((s) => s.id);
    expect(ids(withNewsletter(privacy, true))).toEqual(ids(withNewsletter(privacy, false)));
  });

  it('adds exactly one list item when open (the retention line) and none else', () => {
    const count = (doc) => JSON.stringify(doc).split('"ul":[').length - 1;
    const items = (doc) => doc.sections.flatMap((s) => s.blocks.filter((b) => b && b.ul).map((b) => b.ul.length)).reduce((a, b) => a + b, 0);
    expect(count(withNewsletter(privacy, true))).toBe(count(withNewsletter(privacy, false)));
    expect(items(withNewsletter(privacy, true))).toBe(items(withNewsletter(privacy, false)) + 1);
  });

  it('renders on the page in the state it is given', () => {
    const html = (open) => renderToStaticMarkup(<LegalDocument name="privacy" doc={withNewsletter(privacy, open)} lang={lang} />);
    expect(html(false)).toContain(lang === 'en' ? 'not accepting sign-ups' : 'belum menerima pendaftaran');
    expect(html(true)).toContain(lang === 'en' ? 'link to unsubscribe' : 'tautan untuk berhenti berlangganan');
  });
});

describe('withNewsletter', () => {
  const doc = { newsletter: { closed: { a: 'x', b: '' }, open: { a: 'y', b: 'z' } }, sections: [{ blocks: [{ ul: ['{newsletter.a}', '{newsletter.b}', 'keep'] }] }] };

  it('picks the text by the flag, drops an empty item, and treats anything but true as closed', () => {
    expect(withNewsletter(doc, true).sections[0].blocks[0].ul).toEqual(['y', 'z', 'keep']);
    expect(withNewsletter(doc, false).sections[0].blocks[0].ul).toEqual(['x', 'keep']);
    expect(withNewsletter(doc, undefined).sections[0].blocks[0].ul).toEqual(['x', 'keep']);
    expect(withNewsletter(doc, 'yes').sections[0].blocks[0].ul).toEqual(['x', 'keep']);
  });

  it('does not carry the variants into the document and does not change the input', () => {
    const copy = JSON.stringify(doc);
    expect('newsletter' in withNewsletter(doc, true)).toBe(false);
    expect(JSON.stringify(doc)).toBe(copy);
  });

  it('fails loudly on a token without a text', () => {
    expect(() => withNewsletter({ newsletter: { closed: {}, open: {} }, sections: ['{newsletter.nope}'] }, true)).toThrow(/nope/);
  });
});

describe('the page and the form agree', () => {
  it('shows the same build answer as the contact page, which the deploy works out with the route\'s function', () => {
    const page = read('app/[lang]/privacy/page.js');
    expect(page).toContain("import { shownNewsletterOpen } from '../../lib/page-settings.mjs';");
    expect(page).toContain('withNewsletter(d.privacy, shownNewsletterOpen())');
    expect(page).not.toContain('connection()');
    expect(read('app/[lang]/contact/page.js')).toContain('const open = shownNewsletterOpen();');
    expect(read('scripts/page-settings.mjs')).toContain("import { newsletterOpen } from '../app/api/_lib/newsletter.js';");
  });

  it.each([
    ['all settings', OPEN_ENV, true],
    ['no Indonesian template id', { ...OPEN_ENV, BREVO_NEWSLETTER_TEMPLATE_ID_ID: '' }, false],
    ['no English template id', { ...OPEN_ENV, BREVO_NEWSLETTER_TEMPLATE_ID_EN: '' }, false],
    ['no list id', { ...OPEN_ENV, BREVO_NEWSLETTER_LIST_ID: '' }, false],
    ['no redirect address', { ...OPEN_ENV, BREVO_NEWSLETTER_REDIRECT_URL: '' }, false],
    ['nothing set', {}, false]
  ])('%s: the notice text follows what the form does', (_name, env, open) => {
    expect(newsletterOpen(env)).toBe(open);
    const text = noticeText('en', newsletterOpen(env));
    expect(text.includes('link to unsubscribe')).toBe(open);
    expect(text.includes('not accepting sign-ups')).toBe(!open);
  });
});
