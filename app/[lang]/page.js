import { getDictionary } from '../dictionaries/config.js';
import HomeClient from '../components/HomeClient.jsx';
import { publicSiteKey } from '../api/_lib/turnstile.js';

export default async function HomePage({ params }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  // The page renders per request (the layout reads the CSP nonce), so the key is read here and the
  // widget boxes are in the first HTML: the forms do not grow when it arrives. Null while the check
  // is off, and then nothing is reserved (EF95).
  return <HomeClient d={d.home} common={d.common} lang={lang} turnstileSiteKey={publicSiteKey()} />;
}
