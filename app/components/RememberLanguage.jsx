'use client';

import { languageCookie } from '@efolusi/meridian/lang';
import { useEffect } from 'react';

/* Remembers the language of the page the reader opened, on the reader's side: the cookie `lang` (one year, Path=/,
   SameSite=Lax, Secure), which only the picker on / reads. The page's answer sets no cookie, so it may be cached. */
export default function RememberLanguage({ lang }) {
  useEffect(() => {
    document.cookie = languageCookie(lang, { cookie: 'lang' });
  }, [lang]);
  return null;
}
