import '@efolusi/meridian/components.css';
import '../../../globals.css';
import { getDictionary } from '../../../dictionaries/config.js';
import { socialMeta } from '../../../lib/page-meta.js';
import CtaLink from '../../../components/CtaLink.jsx';
import SiteHeader from '../../../components/SiteHeader.jsx';
import SiteFooter from '../../../components/SiteFooter.jsx';

/* Where the link in the newsletter confirmation mail ends (EF79). The address the mail service redirects to is the
   BREVO_NEWSLETTER_REDIRECT_URL setting; it is not listed in the sitemap and crawlers are told to stay out. */
export async function generateMetadata({ params }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  return {
    title: d.newsletterConfirmed.meta.title,
    description: d.newsletterConfirmed.meta.description,
    robots: { index: false, follow: false },
    alternates: {
      canonical: `/${lang}/newsletter/confirmed`,
      languages: { en: '/en/newsletter/confirmed', id: '/id/newsletter/confirmed', 'x-default': '/en/newsletter/confirmed' }
    },
    ...socialMeta(lang, '/newsletter/confirmed', d.newsletterConfirmed.meta.title, d.newsletterConfirmed.meta.description)
  };
}

export default async function NewsletterConfirmedPage({ params }) {
  const { lang } = await params;
  const dict = getDictionary(lang);
  const d = dict.newsletterConfirmed;

  return (
    <>
      <SiteHeader lang={lang} skipTo="#top" />
      <main id="top" tabIndex={-1} className="newsletter-confirmed">
        <section className="page-hero">
          <div className="wrap">
            <h1>
              {d.heroA} <span className="script accent">{d.heroEm}</span>
              {d.heroB}
            </h1>
            <p className="page-lede">{d.lede}</p>
            <div className="hero-actions">
              <CtaLink variant="primary" href={`/${lang}`}>
                {d.home}
              </CtaLink>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
