/* The frame of the five redesigned pages: their stylesheet, the hero entrance, the header, <main> and the footer. */
import '../site.css';
import { headers } from 'next/headers';

import NoEmailObfuscation from './NoEmailObfuscation.jsx';
import SiteFooter from './SiteFooter.jsx';
import SiteHeader from './SiteHeader.jsx';

/* The hero enters once on load (app/site.css, [data-enter] .enter): hidden from the first paint, shown 700 ms later
   in 100 ms steps. Without script, and under reduced motion, it is there at once. */
const ENTRANCE = "document.documentElement.classList.add('m-enter');setTimeout(function(){document.documentElement.classList.add('m-enter-done')},700)";

export default async function SitePage({ lang, children }) {
  // middleware.ts sets the nonce of this request's CSP.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <>
      <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: ENTRANCE }} />
      <SiteHeader lang={lang} />
      {/* The pages name both mailboxes in text and links: Cloudflare must not rewrite them (see NoEmailObfuscation). */}
      <NoEmailObfuscation><main id="main">{children}</main></NoEmailObfuscation>
      <SiteFooter lang={lang} />
    </>
  );
}
