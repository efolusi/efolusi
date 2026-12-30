'use client';

import { usePathname } from 'next/navigation';

/* The same page in the other language, as a plain link in the menu panel: /en/products becomes /id/products. */
export default function LangLink({ lang, children }) {
  const rest = usePathname().replace(/^\/(en|id)(?=\/|$)/, '');
  return (
    <a href={`/${lang}${rest}`} lang={lang}>
      {children}
    </a>
  );
}
