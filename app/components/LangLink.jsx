'use client';

import { usePathname } from 'next/navigation';

/* The same page in the other language: /en/products becomes /id/products. With `label` it is the header
   button (hreflang and a name); without it, the plain link in the menu panel. */
export default function LangLink({ className, lang, label, children }) {
  const rest = usePathname().replace(/^\/(en|id)(?=\/|$)/, '');
  return (
    <a className={className} href={`/${lang}${rest}`} hrefLang={label ? lang : undefined} lang={lang} aria-label={label}>
      {children}
    </a>
  );
}
