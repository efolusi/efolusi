import { PRODUCTS, STATUS } from '../../dictionaries/site.mjs';
import { pageMetadata } from '../../lib/page-meta.js';
import SitePage from '../../components/SitePage.jsx';
import { ArtFrame, Crumbs, Icon, PageHero, Soon, Tile, ext, to } from '../../components/SiteParts.jsx';
import { siteCopy } from '../../lib/site-copy.js';

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const d = siteCopy(lang).security;
  return pageMetadata(lang, '/security', d.title, d.desc);
}

export default async function SecurityPage({ params }) {
  const { lang } = await params;
  const t = siteCopy(lang);
  const d = t.security;
  const actions = (
    <div className="actions enter">
      <a className="btn btn-primary" href="mailto:security@efolusi.com"><Icon name="mail" size={18} />{d.cta}</a>
      <a className="btn btn-secondary" href="/.well-known/security.txt"><Icon name="file-text" size={18} />{d.cta2}</a>
    </div>
  );

  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path="/security" name={d.crumb} />
      <PageHero d={d} art={<ArtFrame t={t} art="security" labels={d.art} />} actions={actions} />

      <section className="sec" id="report" aria-labelledby="report-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="report-h">{d.reportH}</h2></div>
          <ol className="steps sec-body">
            {d.steps.map(([icon, b, s], i) => (
              <li className="card step step-item" key={b}>
                <div className="step-top"><span className="disc"><Icon name={icon} size={22} /></span><span className="t-label">{i + 1} / {d.steps.length}</span></div>
                <h3 className="t-h4">{b}</h3>
                <p className="t-small">{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec sunken" id="build" aria-labelledby="build-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="build-h">{d.buildH}</h2></div>
          <div className="feats sec-body" data-align="feats">
            {d.build.map(([icon, b, s]) => (
              <div className="card feat" key={b}><span className="disc"><Icon name={icon} size={22} /></span><h3 className="t-h4">{b}</h3><p className="t-small">{s}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec band" id="pay" aria-labelledby="pay-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="pay-h">{d.payH}</h2><p className="t-lead">{d.payLead}</p></div>
          <div className="tiers sec-body pay-grid">
            {/* A document without an address is a draft (app/lib/legal-drafts.js): it keeps its place, unlinked. */}
            {d.pay.map(([icon, b, s, href]) => (href ? (
              <a className="tier lift" href={to(lang, href)} key={b}>
                <span className="disc"><Icon name={icon} size={20} /></span>
                <span><b>{b}</b><p className="t-small">{s}</p></span>
                <Icon name="arrow-up-right" size={18} />
              </a>
            ) : (
              <div className="tier" key={b}>
                <span className="disc"><Icon name={icon} size={20} /></span>
                <span><b>{b}</b><p className="t-small">{s}</p></span>
                <Soon t={t} />
              </div>
            )))}
          </div>
        </div>
      </section>

      <section className="sec" id="status" aria-labelledby="status-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="status-h">{d.statusH}</h2><p className="t-lead">{d.statusLead}</p></div>
          <div className="sec-body card card-flush">
            {/* Explicit roles keep the table a table when the CSS turns its rows into blocks on a phone. */}
            <table className="table status-table" role="table">
              <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">{d.cols[0]}</th><th scope="col" role="columnheader">{d.cols[1]}</th><th scope="col" role="columnheader" className="hide-s">{d.cols[2]}</th></tr></thead>
              <tbody role="rowgroup">
                {d.services.map(([name, address, what]) => {
                  const p = PRODUCTS.find((x) => x.name === name);
                  return (
                    <tr key={address} role="row">
                      <th scope="row" role="rowheader">
                        <span className="tcell">
                          {p ? <Tile p={p} size={20} px={32} /> : <span className="mark"><img src="/efolusi/logo-owl-64.png" width="20" height="20" alt="" /></span>}
                          {name}
                        </span>
                      </th>
                      <td role="cell"><a href={`https://${address}`} rel="noopener">{address}</a></td>
                      <td role="cell" className="hide-s">{what}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="actions mt-32"><a className="btn btn-secondary" href={STATUS} {...ext(STATUS)}><Icon name="activity" size={18} />{d.statusCta}</a></div>
        </div>
      </section>

      <section className="sec sunken" id="legal" aria-labelledby="legal-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="legal-h">{d.legalH}</h2></div>
          <div className="legal-list sec-body">
            {d.legal.map(([name, s, href]) => (
              <a href={to(lang, href)} key={href}>
                <span className="row-12"><Icon name="file-text" size={18} /><span>{name}<br /><span>{s}</span></span></span>
                <Icon name="arrow-right" size={16} />
              </a>
            ))}
          </div>
        </div>
      </section>
    </SitePage>
  );
}
