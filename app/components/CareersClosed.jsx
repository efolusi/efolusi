import { ArtFrame, Close, Crumbs, Icon, plainHead, to } from './SiteParts.jsx';

// The copy names a perk icon; `sparkles` is a generic-AI glyph, so the real-review perk shows a checked badge.
const PERK_ICONS = { key: 'key-round', sparkles: 'badge-check' };

/* The careers page while no role is open: the page as it is live on origin/main (2026-12-26), kept unchanged while
   the apply switch is off (APPLY_FORM_ON in app/lib/careers.mjs). Its words are dictionaries/careers-closed-*.js. */
export default function CareersClosed({ lang, t, d }) {
  const contact = to(lang, 'contact.html');
  const [a, b, c] = t.rest.careersDesks;
  return (
    <>
      <Crumbs lang={lang} path="/careers" name={t.nav.careers} />
      <section className="page-hero" data-enter="">
        <div className="wrap">
          <div className="ph-copy">
            <p className="crumb enter"><Icon name="users" size={16} />Efolusi / {t.nav.careers}</p>
            <h1 className="t-display enter">{plainHead(d.heroA, d.heroEm)}</h1>
            <p className="t-lead enter">{d.lede}</p>
            <div className="actions enter"><a className="btn btn-primary" href={contact}><Icon name="mail" size={18} />{d.reachOut}</a></div>
          </div>
          <div className="ph-art enter enter-art"><ArtFrame t={t} art="careers" labels={{ a, b, c }} /></div>
        </div>
      </section>

      <section className="sec" id="life" aria-labelledby="life-h">
        <div className="wrap">
          <div className="sec-head"><h2 className="t-h2" id="life-h">{plainHead(d.whatTitleA, d.whatTitleEm, d.whatTitleB)}</h2></div>
          <div className="feats sec-body">
            {d.perks.map(([icon, title, body]) => (
              <div className="card feat col-s3" key={title}>
                <span className="disc"><Icon name={PERK_ICONS[icon] ?? icon} size={22} /></span>
                <h3 className="t-h4">{title}</h3>
                <p className="t-small">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec sunken" id="roles" aria-labelledby="roles-h">
        <div className="wrap split ai-start">
          <div className="s-copy">
            <h2 className="t-h2" id="roles-h">{d.rolesTitle}</h2>
            <p className="t-lead mt-16">{d.rolesBody}</p>
            <div className="actions mt-24"><a className="btn btn-primary" href={contact}><Icon name="mail" size={18} />{d.reachOut}</a></div>
          </div>
          <div className="card col-7-6">
            <h3 className="t-h4">{d.askTitle}</h3>
            <ul className="ask-list" role="list">
              {d.askItems.map(([icon, item]) => (
                <li key={item}><span className="disc disc-s"><Icon name={icon} size={18} /></span>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Close t={t} lang={lang} h={plainHead(d.closerA, d.closerEm, d.closerB)} lead={d.closerBody} cta={d.closerCta} href="contact.html" />
    </>
  );
}
