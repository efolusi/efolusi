import { notFound } from 'next/navigation';

import { getDictionary } from '../../../dictionaries/config.js';
import { pageMetadata } from '../../../lib/page-meta.js';
import SitePage from '../../../components/SitePage.jsx';
import '../../../rest.css';
import { Crumbs } from '../../../components/SiteParts.jsx';
import MyApplications from '../../../components/MyApplications.jsx';
import { APPLY_FORM_ON, OPENINGS } from '../../../lib/careers.mjs';
import { siteCopy } from '../../../lib/site-copy.js';

export async function generateMetadata({ params }) {
  const { lang } = await params;
  if (!APPLY_FORM_ON) return {};
  const d = getDictionary(lang).careersApply;
  return { ...pageMetadata(lang, '/careers/applications', `${d.mineTitle} · Efolusi`, d.mineLede), robots: { index: false } };
}

/* My applications: a 404 while the switch is off (app/lib/careers.mjs). */
export default async function ApplicationsPage({ params }) {
  const { lang } = await params;
  if (!APPLY_FORM_ON) notFound();
  const dict = getDictionary(lang);
  const d = dict.careersApply;
  const roleTitles = Object.fromEntries(OPENINGS.map(({ slug }) => [slug, dict.careers.openings[slug].title]));
  return (
    <SitePage lang={lang} account>
      <Crumbs lang={lang} path="/careers/applications" name={d.mineTitle} parent={{ name: siteCopy(lang).nav.careers, path: '/careers' }} />
      <section className="sec">
        <div className="wrap">
          <h1 className="t-h2">{d.mineTitle}</h1>
          <p className="t-lead mt-8">{d.mineLede}</p>
          <MyApplications d={d} lang={lang} roleTitles={roleTitles} />
        </div>
      </section>
    </SitePage>
  );
}
