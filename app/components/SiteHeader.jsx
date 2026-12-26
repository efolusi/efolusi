/* The header of every page (approved design of 2026-12-22): the owl, five links, the language, the theme,
   Sign in and Contact us; up to 1080 px wide the links and buttons move into the menu panel. Every link is a
   plain <a>, so each page loads its own stylesheets (app/site.css, and app/rest.css where a page needs it). */
import { LOCALES } from '../dictionaries/site.mjs';
import { HeaderMenu, MenuButton, MenuPanel } from './HeaderMenu.jsx';
import LangLink from './LangLink.jsx';
import NavLinks from './NavLinks.jsx';
import ThemeButton from './ThemeButton.jsx';
import { Icon, to } from './SiteParts.jsx';
import HeaderAccount from './HeaderAccount.jsx';

/* The landing reads no session: my.efolusi.com sends a signed-in visitor on to their account. */
const my = { web: 'https://my.efolusi.com' };
const MENU_ID = 'mnav';

function ThemeIcons() {
  return <><Icon name="moon" size={18} className="i theme-light-only" /><Icon name="sun" size={18} className="i theme-dark-only" /></>;
}

/* `account`: the careers apply pages show the visitor's account (HeaderAccount) instead of Sign in. */
const accountIcons = (size) => ({ user: <Icon name="user" size={size} />, open: <Icon name="chevron-down" size={size} />, out: <Icon name="log-out" size={16} /> });

export default function SiteHeader({ lang, skipTo = '#main', account = false }) {
  const t = LOCALES[lang];
  const signIn = `${my.web}/sign-in?lang=${lang}`;
  const contact = to(lang, 'contact.html');
  const items = [
    ['products', to(lang, 'products.html')],
    ['about', to(lang, 'about.html')],
    ['security', to(lang, 'security.html')],
    ['careers', `/${lang}/careers`],
    ['token', `/${lang}/token`]
  ].map(([key, href]) => [t.nav[key], href]);

  return (
    <HeaderMenu>
      <header className="nav site-header">
        <div className="wrap">
          <a className="skip" href={skipTo}>{t.skip}</a>
          <a className="logo" href={`/${lang}`}><img src="/efolusi/logo-owl-64.png" width="32" height="32" alt="" />Efolusi</a>
          <NavLinks className="nav-links" label={lang === 'id' ? 'Utama' : 'Main'} items={items} />
          <div className="head-actions">
            <LangLink className="icon-btn lang hide-s" lang={t.other} label={t.otherName}><Icon name="globe" size={16} />{t.otherLabel}</LangLink>
            <ThemeButton className="icon-btn theme-btn hide-s" label={t.theme}><ThemeIcons /></ThemeButton>
            {account
              ? <HeaderAccount lang={lang} href={signIn} signInLabel={t.signIn} className="btn btn-m btn-secondary hide-s" icon={<Icon name="log-in" size={16} />} accountIcons={accountIcons(16)} />
              : <a className="btn btn-m btn-secondary hide-s" href={signIn} rel="noopener"><Icon name="log-in" size={16} />{t.signIn}</a>}
            <a className="btn btn-m btn-primary hide-s" href={contact}><Icon name="mail" size={16} />{t.contactCta}</a>
            <MenuButton label={t.menu} panelId={MENU_ID} icon={<Icon name="menu" size={20} />} openIcon={<Icon name="x" size={20} />} />
          </div>
        </div>
        <MenuPanel id={MENU_ID}>
          <div className="wrap">
            <NavLinks label={t.menu} items={items}>
              <LangLink lang={t.other}>{t.otherName}</LangLink>
            </NavLinks>
            <div className="mnav-actions">
              <a className="btn btn-primary" href={contact}><Icon name="mail" size={18} />{t.contactCta}</a>
              {account
                ? <HeaderAccount lang={lang} href={signIn} signInLabel={t.signIn} className="btn btn-secondary" icon={<Icon name="log-in" size={18} />} accountIcons={accountIcons(18)} />
                : <a className="btn btn-secondary" href={signIn} rel="noopener"><Icon name="log-in" size={18} />{t.signIn}</a>}
              <ThemeButton className="btn btn-secondary theme-btn"><ThemeIcons />{t.theme}</ThemeButton>
            </div>
          </div>
        </MenuPanel>
      </header>
    </HeaderMenu>
  );
}
