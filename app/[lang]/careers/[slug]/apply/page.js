import { notFound } from 'next/navigation';

import { getDictionary } from '../../../../dictionaries/config.js';
import { pageMetadata } from '../../../../lib/page-meta.js';
import SitePage from '../../../../components/SitePage.jsx';
import '../../../../rest.css';
import { Crumbs } from '../../../../components/SiteParts.jsx';
import ApplyForm from '../../../../components/ApplyForm.jsx';
import { shownSiteKey } from '../../../../lib/page-settings.mjs';
import { APPLY_FORM_ON, OPENINGS, openingPath } from '../../../../lib/careers.mjs';

// One apply page per opening, and none while the switch is off (app/lib/careers.mjs).
export const dynamicParams = false;
export function generateStaticParams() {
  return APPLY_FORM_ON ? OPENINGS.map(({ slug }) => ({ slug })) : [];
}

const find = (slug) => OPENINGS.find((o) => o.slug === slug);
const fill = (text, role) => text.replace('{role}', role);

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  if (!APPLY_FORM_ON || !find(slug)) return {};
  const dict = getDictionary(lang);
  return { ...pageMetadata(lang, `${openingPath(slug)}/apply`, `${fill(dict.careersApply.title, dict.careers.openings[slug].title)} · Efolusi`, dict.careersApply.lede), robots: { index: false } };
}

export default async function ApplyPage({ params }) {
  const { lang, slug } = await params;
  if (!APPLY_FORM_ON || !find(slug)) notFound();
  const dict = getDictionary(lang);
  const d = dict.careersApply;
  const title = dict.careers.openings[slug].title;
  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path={`${openingPath(slug)}/apply`} name={d.crumb} parent={{ name: title, path: openingPath(slug) }} />
      <section className="sec">
        <div className="wrap">
          <div className="card col-1-7">
            <h1 className="t-h2">{fill(d.title, title)}</h1>
            <p className="t-lead mt-8">{d.lede}</p>
            <ApplyForm d={d} lang={lang} role={slug} roleTitle={title} siteKey={shownSiteKey()} />
          </div>
        </div>
      </section>
    </SitePage>
  );
}
