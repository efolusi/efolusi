import { pageMetadata } from '../../lib/page-meta.js';
import AnimFrame from '../../components/AnimFrame.jsx';
import SitePage from '../../components/SitePage.jsx';
import { ArtFrame, Close, Crumbs, Icon, PageHero, Ready, Soon, ext, to } from '../../components/SiteParts.jsx';
import { siteCopy } from '../../lib/site-copy.js';

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const d = siteCopy(lang).about;
  return pageMetadata(lang, '/about', d.title, d.desc);
}

export default async function AboutPage({ params }) {
  const { lang } = await params;
  const t = siteCopy(lang);
  const d = t.about;

  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path="/about" name={d.crumb} />
      <PageHero d={d} art={<ArtFrame t={t} art="about" labels={d.art} />} />

      <section className="sec" id="goal" aria-labelledby="goal-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="goal-h">{d.goalH}</h2><p className="t-lead">{d.goalLead}</p></div>
          <div className="sec-body">
            <p className="t-label label-row"><Icon name="trending-up" size={16} />{d.lanesTitle}</p>
            <AnimFrame className="lanes" links="layers">
              {d.lanes.map(([icon, b, s, state], i) => (
                <div className="lane" data-link={i} key={b}>
                  <div className="row"><span className="disc"><Icon name={icon} size={22} /></span>{state === 'free' ? <Ready t={t} /> : <Soon t={t} />}</div>
                  <h3 className="t-h4">{b}</h3>
                  <p className="t-small">{s}</p>
                </div>
              ))}
            </AnimFrame>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="values" aria-labelledby="values-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="values-h">{d.valuesH}</h2></div>
          <div className="feats sec-body" data-align="feats">
            {d.values.map(([icon, b, s]) => (
              <div className="card feat col-s3" key={b}><span className="disc"><Icon name={icon} size={22} /></span><h3 className="t-h4">{b}</h3><p className="t-small">{s}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" id="team" aria-labelledby="team-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="team-h">{d.teamH}</h2><p className="t-lead">{d.teamLead}</p></div>
          <div className="people sec-body">
            {d.people.map(([initials, name, role, linkedin, github]) => (
              <div className="card person" key={name}>
                <span className="avatar" aria-hidden="true">{initials}</span>
                <div>
                  <h3 className="t-h3">{name}</h3>
                  <p className="t-small">{role}</p>
                  <div className="socials">
                    <a className="icon-btn" href={linkedin} rel="noopener" aria-label={`${name}: LinkedIn`}><Icon name="linkedin" size={18} /></a>
                    <a className="icon-btn" href={github} rel="noopener" aria-label={`${name}: GitHub`}><Icon name="github" size={18} /></a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec sunken" id="company" aria-labelledby="company-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="company-h">{d.factsH}</h2></div>
          <dl className="facts sec-body">
            {d.facts.flatMap(([icon, k, v]) => [
              <dt key={`${k}-k`}><Icon name={icon} size={16} />{k}</dt>,
              <dd key={`${k}-v`}>{v}</dd>
            ])}
          </dl>
        </div>
      </section>

      <section className="sec" id="press" aria-labelledby="press-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="press-h">{d.pressH}</h2><p className="t-lead">{d.pressLead}</p></div>
          <div className="feats sec-body" data-align="feats">
            {d.press.map(([icon, b, s, cta, href]) => {
              const target = to(lang, href);
              return (
                <a key={b} className="card feat" href={target} {...ext(target)}>
                  <span className="disc"><Icon name={icon} size={22} /></span>
                  <h3 className="t-h4">{b}</h3>
                  <p className="t-small">{s}</p>
                  <span className="link t-small mt-auto">{cta}</span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <Close t={t} lang={lang} h={d.closeH} lead={d.closeLead} cta={d.closeCta} href={`/${lang}/careers`} />
    </SitePage>
  );
}
