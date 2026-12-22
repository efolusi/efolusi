import '@efolusi/meridian/components.css';
import '../globals.css';
import { getDictionary } from '../dictionaries/config.js';
import CtaLink from './CtaLink.jsx';
import SiteHeader from './SiteHeader.jsx';
import SiteFooter from './SiteFooter.jsx';

/* The branded 404 body, shared by app/global-not-found.js (server render of
   every unknown URL) and app/[lang]/not-found.js (client navigation). */
export default function NotFoundView({ lang }) {
  const dict = getDictionary(lang);
  const t = dict.notFound;

  return (
    <>
      <SiteHeader lang={lang} skipTo="#top" />
      <main id="top" tabIndex={-1} className="not-found">
        <section className="page-hero">
          <div className="wrap">
            <span className="eyebrow">{t.code}</span>
            <h1>
              {t.titleA} <span className="script accent">{t.titleEm}</span> {t.titleB}
            </h1>
            <p className="page-lede">{t.body}</p>
            <div className="hero-actions">
              <CtaLink variant="primary" href={`/${lang}`}>
                {t.home}
              </CtaLink>
              <CtaLink variant="secondary" href={`/${lang}/products`}>
                {t.products}
              </CtaLink>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
