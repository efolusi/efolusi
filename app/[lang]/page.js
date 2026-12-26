import { PRODUCTS, SHOW_CHAINS, TOKEN } from '../dictionaries/site.mjs';
import { pageMetadata } from '../lib/page-meta.js';
import CopyButton from '../components/CopyButton.jsx';
import SitePage from '../components/SitePage.jsx';
import WordHighlight from '../components/WordHighlight.jsx';
import { ArtFrame, Blocks, Chain, Icon, ProductCard, ProductRow, SecurityTxt, Soon, TierRow, to } from '../components/SiteParts.jsx';
import { BACKED_BY, backedBy } from '../lib/backed-by.js';
import { siteCopy } from '../lib/site-copy.js';
import { ldJson, websiteLd } from '../lib/structured-data.js';

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const h = siteCopy(lang).home;
  return pageMetadata(lang, '', h.title, h.desc);
}

export default async function HomePage({ params }) {
  const { lang } = await params;
  const t = siteCopy(lang);
  const h = t.home;
  const more = PRODUCTS.filter((p) => !['security', 'content'].includes(p.group));

  return (
    <SitePage lang={lang}>
      {/* The site record, on the home page only; the company record is on every page (layout.js). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(websiteLd) }} />
      <section className="hero" data-enter="">
        <div className="wrap">
          <div className="hero-copy hero-text" data-align="hero-copy">
            <h1 className="t-display t-hero enter">{h.h1}</h1>
            <p className="t-lead enter">{h.lead}</p>
            <div className="actions enter">
              <a className="btn btn-primary" href={to(lang, 'products.html')}><Icon name="layout-dashboard" size={18} />{h.cta}</a>
              <a className="btn btn-secondary" href={to(lang, 'security.html')}><Icon name="shield-check" size={18} />{h.cta2}</a>
            </div>
            <div className="hero-fact enter">
              {h.facts.map(([icon, s]) => <span key={s}><Icon name={icon} size={16} />{s}</span>)}
              {backedBy('hero') ? <span lang="en"><Icon name="sun" size={16} />{BACKED_BY}</span> : null}
            </div>
          </div>
          <div className="hero-art enter enter-art" data-align="hero-art"><ArtFrame t={t} art="hero" labels={h.art} /></div>
        </div>
      </section>

      <section className="sec" id="lines" aria-labelledby="lines-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="lines-h">{h.linesH}</h2><p className="t-lead">{h.linesLead}</p></div>
          <div className="lines sec-body" data-align="lines">
            {['security', 'content'].map((g) => (
              <article className="card line" id={g} key={g}>
                <div className="line-head">
                  <span className="disc"><Icon name={t.groups[g].icon} size={22} /></span>
                  <div><h3 className="t-h3">{t.groups[g].name}</h3><p className="t-small">{t.groups[g].who}</p></div>
                </div>
                <div className="plist">{PRODUCTS.filter((p) => p.group === g).map((p) => <ProductRow key={p.id} p={p} t={t} />)}</div>
                {SHOW_CHAINS ? (
                  <>
                    <Chain list={h.chains[g]} t={t} />
                    <div className="chain-foot"><span className="t-small">{h.together}</span><Soon t={t} /></div>
                  </>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="sec sunken" id="more" aria-labelledby="more-h">
        <div className="wrap">
          <div className="split mid">
            <div className="s-copy"><h2 className="t-h2" id="more-h">{h.moreH}</h2><p className="t-lead mt-16">{h.moreLead}</p></div>
            <div className="s-art" data-align="split-art"><Blocks labels={h.blocks} t={t} /></div>
          </div>
          <div className="pgrid sec-body" data-align="more-grid">
            {more.map((p) => <ProductCard key={p.id} p={p} t={t} lang={lang} />)}
            <a className="card pcard" href={to(lang, 'products.html')}>
              <div className="top"><span className="disc"><Icon name="layout-dashboard" size={22} /></span></div>
              <div><h3 className="t-h4">{h.allCard[0]}</h3><p className="t-small mt-8">{h.allCard[1]}</p></div>
              <span className="foot">{h.allCard[2]}<Icon name="arrow-right" size={16} /></span>
            </a>
          </div>
        </div>
      </section>

      <section className="statement" id="why" data-moment="word-highlight" aria-label={h.why}>
        <div className="wrap">
          <p className="t-label"><Icon name="badge-check" size={16} />{h.why}</p>
          <WordHighlight html={h.statement} />
          <div className="principles">
            {h.principles.map(([icon, b, s]) => (
              <div className="pr" key={b}><span className="disc"><Icon name={icon} size={20} /></span><b>{b}</b><span>{s}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec band" id="platform" aria-labelledby="plat-h">
        <div className="wrap split ai-start">
          <div className="s-copy">
            <h2 className="t-h2" id="plat-h">{h.platH}</h2>
            <p className="t-lead mt-16">{h.platLead}</p>
            <div className="tiers">{h.tiers.map((row) => <TierRow key={row[1]} row={row} t={t} />)}</div>
            <p className="mt-24"><a className="link" href={to(lang, h.platLink[1])}>{h.platLink[0]}</a></p>
          </div>
          <div className="s-art" data-align="split-art"><ArtFrame t={t} art="platform" labels={h.platArt} /></div>
        </div>
      </section>

      <section className="sec" id="trust" aria-labelledby="trust-h">
        <div className="wrap">
          <div className="split ai-start">
            <div className="s-copy">
              <h2 className="t-h2" id="trust-h">{h.trustH}</h2>
              <p className="t-lead mt-16">{h.trustLead}</p>
              <div className="trust-list">
                {h.trust.map(([icon, b, s]) => (
                  <div className="trust-row" key={b}><span className="disc"><Icon name={icon} size={22} /></span><div><h3 className="t-h4">{b}</h3><p className="t-small mt-4">{s}</p></div></div>
                ))}
              </div>
              <p className="mt-24"><a className="link" href={to(lang, 'security.html')}>{h.trustLink}</a></p>
            </div>
            <div className="s-art" data-align="split-art">
              <ArtFrame t={t} art="trust" labels={h.trustArt} />
              <div className="mt-24"><SecurityTxt title={h.txtTitle} /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="company" aria-labelledby="company-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="company-h">{h.companyH}</h2></div>
          <div className="strip sec-body">
            <div className="card">
              <span className="disc"><Icon name="coins" size={22} /></span>
              <h3 className="t-h3">{h.tokenH}</h3>
              <p className="t-small">{h.tokenBody}</p>
              <div className="addr" data-ui="address"><span className="grow">{TOKEN}</span><CopyButton value={TOKEN} label={h.copy} copied={h.copied}><Icon name="copy" size={16} /></CopyButton></div>
              <p><a className="link" href={`/${lang}/token`}>{h.tokenLink}</a></p>
            </div>
            <div className="card">
              <span className="disc"><Icon name="users" size={22} /></span>
              <h3 className="t-h3">{h.jobsH}</h3>
              <p className="t-small">{h.jobsBody}</p>
              <p><a className="link" href={`/${lang}/careers`}>{h.jobsLink}</a></p>
            </div>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
