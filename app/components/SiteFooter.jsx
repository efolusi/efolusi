/* The footer of every page (approved design of 2026-12-22): since 2026-12-26 it opens with the ways to write to
   Efolusi beside the about picture (the owner chose this over a closing band on each page), then the owl and the
   company line, four columns of links, who holds which rights, the cookie settings (app/consent/) and the status page. */
import { LOCALES, STATUS } from '../dictionaries/site.mjs';
import { BACKED_BY, backedBy } from '../lib/backed-by.js';
import { withYear } from '../lib/copyright.js';
import ConsentSettings from '../consent/ConsentSettings.jsx';
import NoEmailObfuscation from './NoEmailObfuscation.jsx';
import { ArtFrame, Icon, ext, to } from './SiteParts.jsx';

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
          <div className="foot-routes">
            <div className="foot-art"><ArtFrame t={t} art="about" labels={t.about.art} /></div>
            <div>
              <h2 className="t-h3" id="foot-routes-h">{t.footer.routes.h}</h2>
              {/* The action's icon says what the link does: write (mail), the press kit (download), find (search);
                  the tile beside it names the route, so no icon shows twice. A link to hi@ names its purpose in the subject. */}
              <ul className="foot-route-list" aria-labelledby="foot-routes-h">
                {t.footer.routes.list.map(([icon, title, label, href]) => {
                  const target = to(lang, href);
                  const does = href.startsWith('mailto:') ? 'mail' : href.includes('#press') ? 'download' : 'search';
                  return (
                    <li className="foot-route" key={title}>
                      <span className="disc disc-s"><Icon name={icon} size={18} /></span>
                      <b>{title}</b>
                      <a className="link" href={target} {...ext(target)}><Icon name={does} size={16} />{label}</a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <div className="foot-top">
            <div className="foot-brand">
              <a className="logo" href={`/${lang}`}><img src="/efolusi/logo-owl-64.png" width="32" height="32" alt="" />Efolusi</a>
              <p className="t-small foot-tag">{t.footer.tagline}</p>
              {backedBy('footer') ? <p className="t-small backed" lang="en">{BACKED_BY}</p> : null}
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
