import { connection } from 'next/server';
import { getDictionary } from '../dictionaries/config.js';
import HomeClient from '../components/HomeClient.jsx';
import { publicSiteKey } from '../api/_lib/turnstile.js';
import { newsletterOpen } from '../api/_lib/newsletter.js';

export default async function HomePage({ params }) {
  const { lang } = await params;
  const d = getDictionary(lang);
  // Rendered per request (connection), so the key is read at request time, never frozen at build
  // time, and the widget boxes are in the first HTML: the forms do not grow when it arrives. Null
  // while the check is off, and then nothing is reserved (EF95). The newsletter is read the same way:
  // the form shows only while the route can work, one sentence otherwise (EF79).
  await connection();
  return <HomeClient d={d.home} common={d.common} lang={lang} turnstileSiteKey={publicSiteKey()} newsletterOpen={newsletterOpen()} />;
}
