import LegalDocument from '../../components/LegalDocument.jsx';
import { getDictionary } from '../../dictionaries/config.js';
import { legalMetadata } from '../../lib/page-meta.js';

export function generateMetadata({ params }) {
  return legalMetadata('sla', params);
}

export default async function SlaPage({ params }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  return <LegalDocument name="sla" doc={d.sla} lang={lang} />;
}
