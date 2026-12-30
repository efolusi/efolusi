/* The header of every page: Meridian's SiteHeader with the owl, five links and the header tools as data. The part
   draws the bar, the skip link, the theme button and the phone menu: the links as rows, Contact us and Sign in as
   full-width buttons, then the language, the theme and GitHub as one row of boxed tools (header standard, line 45). This
   file reads the words on the server, so the dictionary stays out of the page's JavaScript; HeaderBar marks the page
   you are on. */
import { LOCALES } from '../dictionaries/site.mjs';
import HeaderBar from './HeaderBar.jsx';
import { to } from './SiteParts.jsx';

/* The landing reads no session: my.efolusi.com sends a signed-in visitor on to their account. */
const my = { web: 'https://my.efolusi.com' };
/* This site's own repository: the GitHub tool of a site with a public one (header standard, line 23). */
const repository = 'https://github.com/efolusi/efolusi';

export default function SiteHeader({ lang }) {
  const t = LOCALES[lang];
  const links = [
    ['products', to(lang, 'products.html')],
    ['about', to(lang, 'about.html')],
    ['security', to(lang, 'security.html')],
    ['careers', `/${lang}/careers`],
    ['token', `/${lang}/token`]
  ].map(([key, href]) => ({ label: t.nav[key], href }));

  return (
    <HeaderBar
      lang={lang}
      skip={t.skip}
      links={links}
      language={{ code: t.other, name: t.otherName }}
      github={repository}
      signIn={{ label: t.signIn, href: `${my.web}/sign-in?lang=${lang}` }}
      contact={{ label: t.contactCta, href: to(lang, 'contact.html') }}
    />
  );
}
