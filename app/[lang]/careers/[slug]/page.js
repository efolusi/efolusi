import { notFound } from 'next/navigation';

import { getDictionary } from '../../../dictionaries/config.js';
import { pageMetadata } from '../../../lib/page-meta.js';
import SitePage from '../../../components/SitePage.jsx';
// After SitePage, so rest.css comes after site.css and wins where both set a value.
import '../../../rest.css';
import { ArtFrame, Crumbs, Icon, Ld } from '../../../components/SiteParts.jsx';
import { siteCopy } from '../../../lib/site-copy.js';
import { APPLY_FORM_ON, EMIT_JOB_POSTING, OPENINGS, POSTING, applyHref, openingPath } from '../../../lib/careers.mjs';
import { jobPostingLd } from '../../../lib/structured-data.js';

// Only the openings of app/lib/careers.mjs have a page; any other slug is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return OPENINGS.map(({ slug }) => ({ slug }));
}

// The day the roles were opened, as the page shows it: 25 December 2026 / 25 Desember 2026.
const dateOf = (lang, day) => new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

const find = (slug) => OPENINGS.find((o) => o.slug === slug);

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  if (!find(slug)) return {};
  const d = getDictionary(lang).careers;
  const o = d.openings[slug];
  return pageMetadata(lang, openingPath(slug), `${o.title} · Efolusi`, o.line);
}

export default async function OpeningPage({ params }) {
  const { lang, slug } = await params;
  const opening = find(slug);
  if (!opening) notFound();
  const t = siteCopy(lang);
  const d = getDictionary(lang).careers;
  const o = d.openings[slug];
  const list = `/${lang}/careers`;
  // With the apply form on, the button leads to the apply page of this role; off, it stays an email.
  const dict = getDictionary(lang);
  const apply = APPLY_FORM_ON ? `/${lang}${openingPath(slug)}/apply` : applyHref(d.applySubject, o.title);
  const applyIcon = APPLY_FORM_ON ? 'send' : 'mail';
  const applyCta = APPLY_FORM_ON ? dict.careersApply.applyCta : d.applyCta;
  const [a, b, c] = t.rest.careersDesks;

  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path={openingPath(slug)} name={o.title} parent={{ name: t.nav.careers, path: '/careers' }} />
      {EMIT_JOB_POSTING && <Ld data={jobPostingLd(lang, openingPath(slug), { ...o, common: d.commonMust }, POSTING)} />}
      <section className="page-hero op-hero" data-enter="">
        <div className="wrap">
          <div className="ph-copy">
            <p className="crumb enter"><Icon name="users" size={16} />Efolusi / <a href={list}>{t.nav.careers}</a></p>
            <p className="op-meta enter">
              <span className="disc disc-s"><Icon name={opening.icon} size={18} /></span>
              <span className="t-small">{o.layer}</span>
              <span className="t-small op-where"><Icon name="globe" size={14} />{d.fullTime} · {d.remote}</span>
            </p>
            <h1 className="t-display enter">{o.title}</h1>
            <p className="t-lead enter">{o.line}</p>
            <p className="t-small op-posted enter">{d.posted} <time dateTime={POSTING.datePosted}>{dateOf(lang, POSTING.datePosted)}</time></p>
            <div className="actions enter">
              <a className="btn btn-primary" href={apply}><Icon name={applyIcon} size={18} />{applyCta}</a>
              <a className="btn btn-secondary" href={`${list}#roles`}><Icon name="chevron-left" size={18} />{d.allOpenings}</a>
            </div>
          </div>
          <div className="ph-art enter enter-art"><ArtFrame t={t} art="careers" labels={{ a, b, c }} /></div>
        </div>
      </section>

      <section className="sec" aria-labelledby="do-h">
        <div className="wrap split ai-start">
          <div className="s-copy op-doc">
            <h2 className="t-h3" id="do-h">{d.doTitle}</h2>
            <ul className="checks" role="list">{o.does.map((x) => <li key={x}><Icon name="check" size={20} />{x}</li>)}</ul>
            <h2 className="t-h3 mt-48" id="know-h">{d.knowTitle}</h2>
            <p className="t-body mt-16 op-common">{d.commonMust}</p>
            <ul className="checks" role="list">{o.knows.map((x) => <li key={x}><Icon name="check" size={20} />{x}</li>)}</ul>
            <h2 className="t-h3 mt-48" id="good-h">{d.goodTitle}</h2>
            <ul className="checks op-good" role="list">{o.good.map((x) => <li key={x}><Icon name="plus" size={20} />{x}</li>)}</ul>
            <p className="t-small mt-16">{d.goodNote}</p>
          </div>
          <div className="card col-7-6 op-side">
            <h2 className="t-h4" id="how-h">{d.howTitle}</h2>
            <ul className="ask-list" role="list">
              {d.howItems.map(([icon, item]) => (
                <li key={item}><span className="disc disc-s"><Icon name={icon} size={18} /></span>{item}</li>
              ))}
            </ul>
            <h2 className="t-h4 mt-32" id="apply-h">{d.applyTitle}</h2>
            <p className="t-small mt-8">{d.applyBody}</p>
            <p className="t-small mt-8">{d.proofNote}</p>
            <div className="actions mt-16"><a className="btn btn-primary" href={apply}><Icon name={applyIcon} size={18} />{applyCta}</a></div>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
