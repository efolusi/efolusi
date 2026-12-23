import LegalDocument from '../../components/LegalDocument.jsx';
import { getDictionary } from '../../dictionaries/config.js';
import { shownNewsletterOpen } from '../../lib/page-settings.mjs';
import { withNewsletter } from '../../lib/legal-newsletter.js';
import { legalMetadata } from '../../lib/page-meta.js';

export function generateMetadata({ params }) {
  return legalMetadata('privacy', params);
}

export default async function PrivacyPage({ params }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  // Prerendered: whether the newsletter is open is the build's answer, the same one the contact page shows
  // (app/lib/page-settings.mjs). The notice is true in both states.
  return <LegalDocument name="privacy" doc={withNewsletter(d.privacy, shownNewsletterOpen())} lang={lang} />;
}
