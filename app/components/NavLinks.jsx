'use client';

import { usePathname } from 'next/navigation';

/* The header links; the one for the page you are on carries aria-current="page". Extra children (the language
   link in the menu panel) follow the links. */
export default function NavLinks({ className, label, items, children = null }) {
  const pathname = usePathname();
  return (
    <nav className={className} aria-label={label}>
      {items.map(([text, href]) => (
        <a key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>{text}</a>
      ))}
      {children}
    </nav>
  );
}
