import { getDictionary } from '../../dictionaries/config.js';
import { pageMetadata } from '../../lib/page-meta.js';
import SitePage from '../../components/SitePage.jsx';
// After SitePage, so rest.css comes after site.css and wins where both set a value.
import '../../rest.css';
import { ArtFrame, Close, Crumbs, Icon, plainHead, to } from '../../components/SiteParts.jsx';
import { siteCopy } from '../../lib/site-copy.js';
import CareersClosed from '../../components/CareersClosed.jsx';
import { APPLY_FORM_ON, OPENINGS, openingPath } from '../../lib/careers.mjs';

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const { meta } = APPLY_FORM_ON ? getDictionary(lang).careers : getDictionary(lang).careersClosed;
  return pageMetadata(lang, '/careers', meta.title, meta.description);
}

export default async function CareersPage({ params }) {
  const { lang } = await params;
  const t = siteCopy(lang);
  // Off, the page stays as it is live while no role is open.
  if (!APPLY_FORM_ON) return <SitePage lang={lang}><CareersClosed lang={lang} t={t} d={getDictionary(lang).careersClosed} /></SitePage>;
  const d = getDictionary(lang).careers;
  const contact = to(lang, 'contact.html');
  const [a, b, c] = t.rest.careersDesks;

  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path="/careers" name={t.nav.careers} />
      <section className="page-hero" data-enter="">
        <div className="wrap">
          <div className="ph-copy">
            <p className="crumb enter"><Icon name="users" size={16} />Efolusi / {t.nav.careers}</p>
            <h1 className="t-display enter">{plainHead(d.heroA, d.heroEm)}</h1>
            <p className="t-lead enter">{d.lede}</p>
            <div className="actions enter"><a className="btn btn-primary" href="#roles"><Icon name="arrow-down-right" size={18} />{d.seeOpenings}</a></div>
          </div>
          <div className="ph-art enter enter-art"><ArtFrame t={t} art="careers" labels={{ a, b, c }} /></div>
        </div>
      </section>

      <section className="sec" id="how" aria-labelledby="how-h">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2" id="how-h">{d.howTitle}</h2>
            <p className="t-lead">{d.howBody}</p>
          </div>
          <ul className="ask-list cols sec-body" role="list">
            {d.howItems.map(([icon, item]) => (
              <li key={item}><span className="disc disc-s"><Icon name={icon} size={18} /></span>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec sunken" id="roles" aria-labelledby="roles-h">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2" id="roles-h">{d.rolesTitle}</h2>
            <p className="t-lead">{d.rolesBody}</p>
          </div>
          {/* One row per opening, in stack order; each opens its own page. */}
          <ol className="openings sec-body" role="list">
            {OPENINGS.map(({ slug, icon }, i) => {
              const o = d.openings[slug];
              return (
                <li key={slug}>
                  <a className="opening" href={`/${lang}${openingPath(slug)}`}>
                    <span className="op-step" aria-hidden="true">{i + 1}</span>
                    <span className="disc"><Icon name={icon} size={22} /></span>
                    <div className="op-text">
                      <span className="op-meta-row"><span className="t-small op-layer">{o.layer}</span><span className="t-small op-where"><Icon name="globe" size={14} />{d.fullTime} · {d.remote}</span></span>
                      <h3 className="t-h4">{o.title}</h3>
                      <span className="t-small">{o.line}</span>
                    </div>
                    <span className="op-go">{d.readOpening}<Icon name="arrow-right" size={18} /></span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="sec" id="ask" aria-labelledby="ask-h">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2" id="ask-h">{d.askTitle}</h2>
            <div className="actions mt-24"><a className="btn btn-primary" href={contact}><Icon name="mail" size={18} />{d.reachOut}</a></div>
          </div>
          <ul className="ask-list cols sec-body" role="list">
            {d.askItems.map(([icon, item]) => (
              <li key={item}><span className="disc disc-s"><Icon name={icon} size={18} /></span>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <Close t={t} lang={lang} h={plainHead(d.closerA, d.closerEm, d.closerB)} lead={d.closerBody} cta={d.closerCta} href="contact.html" />
    </SitePage>
  );
}
