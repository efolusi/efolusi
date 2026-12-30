'use client';

import '@efolusi/meridian/marketing/SiteHeader.css';
import '@efolusi/meridian/site-header-folds/1080.css';
import { logInGlyph } from '@efolusi/meridian/icons/log-in.js';
import { mailGlyph } from '@efolusi/meridian/icons/mail.js';
import { SiteHeader } from '@efolusi/meridian/marketing/SiteHeader';
import { usePathname } from 'next/navigation';

/* Meridian's SiteHeader with the words SiteHeader.jsx read. It reads the path, so it marks the page you are on and
   sends the language button to the same page in the other language (/en/products becomes /id/products). The bar
   folds into the menu at 1080 px, the width where this site's header always switched. */
export default function HeaderBar({ lang, skip, links, language, github, signIn, contact }) {
  const pathname = usePathname();
  const rest = pathname.replace(/^\/(en|id)(?=\/|$)/, '');
  return (
    <SiteHeader
      className="site-header"
      lang={lang}
      fold={1080}
      brand={<><img src="/efolusi/logo-owl-64.png" width="32" height="32" alt="" />Efolusi</>}
      brandHref={`/${lang}`}
      labels={{ skip }}
      links={links.map((link) => ({ ...link, current: pathname === link.href }))}
      tools={{
        language: { ...language, href: `/${language.code}${rest}` },
        github,
        account: { ...signIn, icon: logInGlyph },
        primary: { ...contact, icon: mailGlyph }
      }}
    />
  );
}
