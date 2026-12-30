'use client';

import '@efolusi/meridian/marketing/SiteHeaderTools.css';
import { SiteHeaderTools } from '@efolusi/meridian/marketing/SiteHeaderTools';
import { usePathname } from 'next/navigation';

/* The bar's tools from the design system, in its order: the language the page switches to, then the theme.
   The language button goes to the same page in the other language (/en/products becomes /id/products), so it reads
   the path here. The CSS is imported, not injected on first render, so the tools are styled in the first frame. */
export default function HeaderTools({ lang, other, otherName, className }) {
  const rest = usePathname().replace(/^\/(en|id)(?=\/|$)/, '');
  return (
    <SiteHeaderTools
      className={className}
      lang={lang}
      language={{ code: other, href: `/${other}${rest}`, name: otherName }}
    />
  );
}
