import { connection } from 'next/server';
import LegalDocument from '../../components/LegalDocument.jsx';
import { getDictionary } from '../../dictionaries/config.js';
import { newsletterOpen } from '../../api/_lib/newsletter.js';
import { withNewsletter } from '../../lib/legal-newsletter.js';
import { legalMetadata } from '../../lib/page-meta.js';

export function generateMetadata({ params }) {
  return legalMetadata('privacy', params);
}

export default async function PrivacyPage({ params }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  // Rendered per request, like the home page: the newsletter settings are read at request time, never frozen at
  // build time (the deploy builds before any secret exists). The notice is true in both states (EF114).
  await connection();
  return <LegalDocument doc={withNewsletter(d.privacy, newsletterOpen())} lang={d.htmlLang} t={d.common} />;
}
