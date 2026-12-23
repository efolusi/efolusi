import { LOCALES } from '../dictionaries/site.mjs';
import { getDictionary } from '../dictionaries/config.js';
import SitePage from './SitePage.jsx';
// After SitePage, so rest.css comes after site.css and wins where both set a value.
import '../rest.css';
import { ArtFrame, Icon, plainHead } from './SiteParts.jsx';

/* The 404, shared by app/global-not-found.js (every unknown URL) and app/[lang]/not-found.js (a page under /en or
   /id that calls notFound()): what happened, the way back home or to the products, and the picture of the missing
   page. */
export default function NotFoundView({ lang }) {
  const t = LOCALES[lang];
  const d = getDictionary(lang).notFound;
  return (
    <SitePage lang={lang}>
      <section className="hero short-hero" data-enter="">
        <div className="wrap">
          <div className="hero-copy">
            <p className="crumb enter"><Icon name="circle-alert" size={16} />{d.code}</p>
            <h1 className="t-display t-hero enter">{plainHead(d.titleA, d.titleEm, d.titleB)}</h1>
            <p className="t-lead enter">{d.body}</p>
            <div className="actions enter">
              <a className="btn btn-primary" href={`/${lang}`}><Icon name="house" size={18} />{d.home}</a>
              <a className="btn btn-secondary" href={`/${lang}/products`}><Icon name="layout-dashboard" size={18} />{d.products}</a>
            </div>
          </div>
          <div className="hero-art enter enter-art"><ArtFrame t={t} art="lost" /></div>
        </div>
      </section>
    </SitePage>
  );
}
