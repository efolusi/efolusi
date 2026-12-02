'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, ThemeToggle, buttonVariants } from '@efolusi/meridian';

const my = { web: 'https://my.efolusi.com' };

/* The phone menu is a panel over the page, not part of it. The width is the one
   in globals.css where .menu-toggle appears; past it the menu closes by itself. */
const MENU_ID = 'site-menu';
const MENU_QUERY = '(max-width: 900px)';

/* Header buttons are Meridian buttons: lg is the 44 px target, pill is the site's shape.
   `header-pill` only lets the phone layout hide them (the menu repeats both). */
const signInButton = buttonVariants({ variant: 'secondary', size: 'lg', shape: 'pill', className: 'header-pill' });
const contactButton = buttonVariants({ variant: 'primary', size: 'lg', shape: 'pill', className: 'header-pill' });

/* The highlight marks the page you are on, nothing else. Anchor links into
   home sections never light up. */
export default function SiteHeader({ lang, t }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef(null);
  const panelRef = useRef(null);

  /* Every way to close the menu puts focus back on its button, except the window
     growing past the menu width (the button is hidden then). The effect below does
     the focus move once the menu is really closed. preventScroll: the bar is sticky and
     html carries a scroll-padding-top, so a plain focus() would scroll the page by 22 px. */
  const returnFocus = useRef(true);
  const closeMenu = useCallback((restoreFocus = true) => {
    returnFocus.current = restoreFocus;
    setMenuOpen(false);
  }, []);

  /* Another page: close, and leave focus where the navigation put it. */
  useEffect(() => {
    closeMenu(false);
  }, [pathname, closeMenu]);

  /* Tab or Shift+Tab out of the open menu, into the page (or the skip link), closes it, as
     Meridian's SiteHeader does. Without this the locked page scrolls to the element that took
     focus behind the scrim. A tap on the scrim moves no focus, so the scrim closes it itself. */
  const onBlur = (event) => {
    if (menuOpen && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) closeMenu(false);
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    returnFocus.current = true;
    panelRef.current?.querySelector('a')?.focus({ preventScroll: true });
    const root = document.documentElement;
    root.classList.add('menu-open');
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeMenu();
    };
    const wide = window.matchMedia(MENU_QUERY);
    const onWide = () => {
      if (!wide.matches) closeMenu(false);
    };
    document.addEventListener('keydown', onKeyDown);
    wide.addEventListener('change', onWide);
    return () => {
      root.classList.remove('menu-open');
      document.removeEventListener('keydown', onKeyDown);
      wide.removeEventListener('change', onWide);
      if (returnFocus.current) toggleRef.current?.focus({ preventScroll: true });
    };
  }, [menuOpen, closeMenu]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const base = `/${lang}`;
  const navLinks = [
    [t.nav.portfolio, `${base}/#products`, null],
    [t.nav.token, `${base}/token`, `${base}/token`],
    [t.nav.company, `${base}/about`, `${base}/about`],
    [t.nav.careers, `${base}/careers`, `${base}/careers`]
  ];

  const other = lang === 'en' ? 'id' : 'en';
  const rest = pathname.replace(/^\/(en|id)/, '');
  const switchHref = `/${other}${rest}`;

  return (
    <>
      {/* First stop for keyboard users. Every page that renders this header puts
          its content in <main id="top" tabIndex={-1}>, so following the link
          moves focus into the page, not just the scroll position. */}
      <a className="skip-link" href="#top">
        {t.skipToContent}
      </a>
      <header className={`site-header${scrolled ? ' is-scrolled' : ''}`} onBlur={onBlur}>
        <div className="wrap site-header-inner">
          <Link href={base} className="brand" aria-label="Efolusi home" onClick={() => closeMenu()}>
            <img src="/efolusi/logo-owl-240.png" alt="" width="30" height="30" />
            Efolusi
          </Link>

          <nav className="site-nav" aria-label="Primary">
            {navLinks.map(([label, href, page]) => (
              <Link key={label} href={href} className={page && pathname === page ? 'is-active' : ''}>
                {label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <Link
              className="lang-switch"
              href={switchHref}
              hrefLang={other}
              lang={other}
              aria-label={t.switchLanguage}
              onClick={() => closeMenu()}
            >
              {t.langLabel}
            </Link>
            <ThemeToggle lang={lang} />
            <a className={signInButton} href={`${my.web}/sign-in?lang=${lang}`}>
              {t.signIn}
            </a>
            <Link className={contactButton} href={`${base}/#contact`} onClick={() => closeMenu()}>
              {t.getInTouch}
            </Link>
            <button
              type="button"
              className="menu-toggle"
              ref={toggleRef}
              aria-label={menuOpen ? t.closeMenu : t.openMenu}
              aria-expanded={menuOpen ? 'true' : 'false'}
              aria-controls={MENU_ID}
              onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
            >
              <Icon name={menuOpen ? 'x' : 'menu'} size={18} />
            </button>
          </div>
        </div>

        {/* Lies under the panel, over the page. A tap closes; the keyboard has Escape and the X. */}
        {menuOpen && <div className="menu-scrim" aria-hidden="true" onClick={() => closeMenu()} />}
        <nav id={MENU_ID} ref={panelRef} className={`mobile-menu${menuOpen ? ' is-open' : ''}`} aria-label={t.menuLabel}>
          {navLinks.map(([label, href]) => (
            <Link key={label} href={href} onClick={() => closeMenu()}>
              {label}
            </Link>
          ))}
          <Link href={`${base}/#contact`} onClick={() => closeMenu()}>
            {t.contact}
          </Link>
          {/* Duplicates the header pill, so it only shows once the pill hides (<=480px). */}
          <a className="menu-signin" href={`${my.web}/sign-in?lang=${lang}`} onClick={() => closeMenu()}>
            {t.signIn}
          </a>
        </nav>
      </header>
    </>
  );
}
