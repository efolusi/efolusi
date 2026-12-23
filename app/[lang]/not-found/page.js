import { getDictionary } from '../../dictionaries/config.js';
import NotFoundView from '../../components/NotFoundView.jsx';

/* The 404 of every URL no page claims, one per language, prerendered at build time. Middleware rewrites such a URL to
   the 404 of the reader's language with status 404 (middleware.ts), so an unknown URL renders nothing per request.
   No description, share tags or canonical address: the page stands for every missing URL, not for itself. */
export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: getDictionary(lang).notFound.meta, description: null, robots: { index: false }, alternates: null, openGraph: null, twitter: null };
}

export default async function NotFoundPage({ params }) {
  const { lang } = await params;
  return <NotFoundView lang={lang} />;
}
