import { LOCALES } from '../dictionaries/site.mjs';
import { ERROR_COPY } from '../lib/error-copy.js';
import SitePage from './SitePage.jsx';
// After SitePage, so rest.css comes after site.css and wins where both set a value.
import '../rest.css';
import { ArtFrame, Icon } from './SiteParts.jsx';

/* The page in place of one that broke while it was shown (app/[lang]/error.js): the layout of the 404
   (NotFoundView.jsx), with a button that loads the page again. */
export default function ErrorView({ lang, onRetry }) {
  const d = ERROR_COPY[lang];
  return (
    <SitePage lang={lang}>
      <section className="hero short-hero" data-enter="">
        <div className="wrap">
          <div className="hero-copy" role="alert">
            <p className="crumb enter"><Icon name="circle-alert" size={16} />{d.code}</p>
            <h1 className="t-display t-hero enter">{d.title}</h1>
            <p className="t-lead enter">{d.body}</p>
            <div className="actions enter">
              <button className="btn btn-primary" type="button" onClick={onRetry}><Icon name="refresh-cw" size={18} />{d.retry}</button>
              <a className="btn btn-secondary" href={`/${lang}`}><Icon name="house" size={18} />{d.home}</a>
            </div>
          </div>
          <div className="hero-art enter enter-art"><ArtFrame t={LOCALES[lang]} art="lost" /></div>
        </div>
      </section>
    </SitePage>
  );
}
