/* The frame of every page: the shared stylesheet, the hero entrance, the header, <main> and the footer. */
import '../site.css';
import { headers } from 'next/headers';

import NoEmailObfuscation from './NoEmailObfuscation.jsx';
import SiteFooter from './SiteFooter.jsx';
import SiteHeader from './SiteHeader.jsx';

/* The hero enters once on load (app/site.css, [data-enter] .enter): set back in the first paint, then entering from
   the next frame in 100 ms steps, as the motion spec has it. It starts at once, not after a wait, because the heading
   is the largest paint of most pages. The timer is the fallback for a tab that paints no frame (hidden at load).
   Without script, and under reduced motion, it is there at once. */
export const ENTRANCE = "(function(d){d.classList.add('m-enter');var done=function(){d.classList.add('m-enter-done')};requestAnimationFrame(function(){requestAnimationFrame(done)});setTimeout(done,1000)})(document.documentElement)";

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
