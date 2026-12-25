/* The footer of every page (approved design of 2026-12-22): the owl and the company line, four columns of
   links, who holds which rights, the cookie settings (app/consent/) and the status page. */
import { LOCALES, STATUS } from '../dictionaries/site.mjs';
import { withYear } from '../lib/copyright.js';
import ConsentSettings from '../consent/ConsentSettings.jsx';
import NoEmailObfuscation from './NoEmailObfuscation.jsx';
import { Icon, ext, to } from './SiteParts.jsx';

const SOCIALS = [
  ['GitHub', 'https://github.com/efolusi', 'github'],
  ['LinkedIn', 'https://linkedin.com/company/efolusi', 'linkedin'],
  ['X', 'https://x.com/efolusicom', 'x-brand']
];

export default function SiteFooter({ lang }) {
  const t = LOCALES[lang];
  return (
    <footer className="closing site-footer">
      <NoEmailObfuscation>
        <div className="wrap">
          <div className="foot-top">
            <div className="foot-brand">
              <a className="logo" href={`/${lang}`}><img src="/efolusi/logo-owl-64.png" width="32" height="32" alt="" />Efolusi</a>
              <p className="t-small foot-tag">{t.footer.tagline}</p>
              <div className="socials">
                {SOCIALS.map(([label, href, icon]) => (
                  <a key={label} className="icon-btn" href={href} rel="noopener" aria-label={label}><Icon name={icon} size={18} /></a>
                ))}
                <a className="icon-btn" href="mailto:hi@efolusi.com" aria-label="hi@efolusi.com"><Icon name="mail" size={18} /></a>
              </div>
            </div>
            {t.footer.cols.map(([head, links]) => (
              <div className="foot-col" key={head}>
                <b>{head}</b>
                {links.map(([label, href]) => {
                  const target = to(lang, href);
                  return <a key={label} href={target} {...ext(target)}>{label}</a>;
                })}
              </div>
            ))}
          </div>
          <div className="foot-bottom">
            <p className="t-small">{withYear(t.footer.holders)} <a className="link" href={to(lang, t.footer.holdersLink[1])}>{t.footer.holdersLink[0]}</a></p>
            <div className="foot-end">
              <ConsentSettings lang={lang} />
              <a className="link t-small nowrap" href={STATUS} rel="noopener">{lang === 'id' ? 'Status layanan' : 'Service status'}</a>
            </div>
          </div>
        </div>
      </NoEmailObfuscation>
    </footer>
  );
}
