import { LOCALES } from '../../../dictionaries/site.mjs';
import { getDictionary } from '../../../dictionaries/config.js';
import { pageMetadata } from '../../../lib/page-meta.js';
import SitePage from '../../../components/SitePage.jsx';
// After SitePage, so rest.css comes after site.css and wins where both set a value.
import '../../../rest.css';
import { ArtFrame, Icon, plainHead } from '../../../components/SiteParts.jsx';

/* Where the link in the newsletter confirmation mail ends. The address the mail service redirects to is the
   BREVO_NEWSLETTER_REDIRECT_URL setting; it is not listed in the sitemap and crawlers are told to stay out. */
export async function generateMetadata({ params }) {
  const { lang } = await params;
  const { meta } = getDictionary(lang).newsletterConfirmed;
  return { ...pageMetadata(lang, '/newsletter/confirmed', meta.title, meta.description), robots: { index: false, follow: false } };
}

export default async function NewsletterConfirmedPage({ params }) {
  const { lang } = await params;
  const t = LOCALES[lang];
  const d = getDictionary(lang).newsletterConfirmed;

  return (
    <SitePage lang={lang}>
      <section className="hero short-hero" data-enter="">
        <div className="wrap">
          <div className="hero-copy">
            <p className="crumb enter"><Icon name="inbox" size={16} />Efolusi / {t.rest.crumbNews}</p>
            <h1 className="t-display t-hero enter">{plainHead(d.heroA, d.heroEm, d.heroB)}</h1>
            <p className="t-lead enter">{d.lede}</p>
            <div className="actions enter">
              <a className="btn btn-primary" href={`/${lang}`}><Icon name="house" size={18} />{d.home}</a>
              <a className="btn btn-secondary" href={`/${lang}/products`}><Icon name="layout-dashboard" size={18} />{t.home.cta}</a>
            </div>
          </div>
          <div className="hero-art enter enter-art"><ArtFrame t={t} art="confirmed" /></div>
        </div>
      </section>
    </SitePage>
  );
}
