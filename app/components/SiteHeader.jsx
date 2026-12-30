/* The header of every page (approved design of 2026-12-22): the owl, five links, the design system's header tools
   (the language, the theme), Sign in and Contact us; up to 1080 px wide the links and buttons move into the menu panel. Every link is a
   plain <a>, so each page loads its own stylesheets (app/site.css, and app/rest.css where a page needs it). */
import { LOCALES } from '../dictionaries/site.mjs';
import { HeaderMenu, MenuButton, MenuPanel } from './HeaderMenu.jsx';
import HeaderTools from './HeaderTools.jsx';
import LangLink from './LangLink.jsx';
import NavLinks from './NavLinks.jsx';
import ThemeButton from './ThemeButton.jsx';
import { Icon, to } from './SiteParts.jsx';

/* The landing reads no session: my.efolusi.com sends a signed-in visitor on to their account. */
const my = { web: 'https://my.efolusi.com' };
const MENU_ID = 'mnav';

function ThemeIcons() {
  return <><Icon name="moon" size={18} className="i theme-light-only" /><Icon name="sun" size={18} className="i theme-dark-only" /></>;
}

/* The button's name, both in the markup: app/chrome.css shows the one that fits the theme, as it does the icons, so it
   is right in the first frame and without script. The hidden one is out of the accessible name. */
function ThemeNames({ t }) {
  return <><span className="theme-light-only">{t.themeToDark}</span><span className="theme-dark-only">{t.themeToLight}</span></>;
}

export default function SiteHeader({ lang, skipTo = '#main' }) {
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
            {/* Sign in and Contact us stay the site's own buttons: the design system draws its primary action with a
                download icon, and its account button needs Button styles the page does not load (it rendered as a circle). */}
            <HeaderTools className="hide-s" lang={lang} other={t.other} otherName={t.otherName} />
            <a className="btn btn-m btn-secondary hide-s" href={signIn} rel="noopener"><Icon name="log-in" size={16} />{t.signIn}</a>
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
              <a className="btn btn-secondary" href={signIn} rel="noopener"><Icon name="log-in" size={18} />{t.signIn}</a>
              <ThemeButton className="btn btn-secondary theme-btn"><ThemeIcons /><ThemeNames t={t} /></ThemeButton>
            </div>
          </div>
        </MenuPanel>
      </header>
    </HeaderMenu>
  );
}
