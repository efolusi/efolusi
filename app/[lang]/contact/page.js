import { pageMetadata } from '../../lib/page-meta.js';
import { shownNewsletterOpen, shownSiteKey } from '../../lib/page-settings.mjs';
import ContactForm from '../../components/ContactForm.jsx';
import NewsletterForm from '../../components/NewsletterForm.jsx';
import SitePage from '../../components/SitePage.jsx';
import { ArtFrame, Crumbs, Icon, Ld, PageHero, Soon } from '../../components/SiteParts.jsx';
import { faqLd } from '../../lib/structured-data.js';
import { siteCopy } from '../../lib/site-copy.js';

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const d = siteCopy(lang).contact;
  return pageMetadata(lang, '/contact', d.title, d.desc);
}

export default async function ContactPage({ params }) {
  const { lang } = await params;
  const t = siteCopy(lang);
  const d = t.contact;
  // Prerendered: the Turnstile key (null while the check is off) and whether the newsletter route can work are the
  // build's answers, worked out by the deploy from the functions the routes read (app/lib/page-settings.mjs).
  const siteKey = shownSiteKey();
  const open = shownNewsletterOpen();
  const icons = {
    send: <Icon name="send" size={18} />,
    sending: <Icon name="loader-circle" size={16} />,
    ok: <Icon name="circle-check" size={16} />,
    alert: <Icon name="circle-alert" size={16} />
  };

  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path="/contact" name={d.crumb} />
      {/* The questions below, word for word, for search and AI answers. */}
      <Ld data={faqLd(d.faq)} />
      <PageHero d={d} art={<ArtFrame t={t} art="contact" labels={d.art} />} />

      <section className="sec" id="write" aria-labelledby="form-h">
        <div className="wrap split ai-start">
          <div className="card col-1-7 read-col">
            <h2 className="t-h3" id="form-h">{d.formH}</h2>
            <ContactForm d={d} lang={lang} siteKey={siteKey} icons={icons} />
          </div>
          <div className="col-9-4 read-col">
            <h2 className="t-h3">{d.boxesH}</h2>
            <div className="mt-16">
              {d.boxes.map(([icon, b, s]) => (
                <div className="mailbox" key={b}>
                  <span className="disc"><Icon name={icon} size={22} /></span>
                  <div>{b.includes('@') ? <a href={`mailto:${b}`}>{b}</a> : <b>{b}</b>}<p className="t-small">{s}</p></div>
                </div>
              ))}
              <div className="mailbox">
                <span className="disc"><Icon name="house" size={22} /></span>
                <div><b>{d.company[0][0]}</b><p className="t-small">{d.company[0][1]}</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="faq" aria-labelledby="faq-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="faq-h">{d.faqH}</h2></div>
          <div className="faq sec-body">
            {/* An answer may end on a link: [question, answer, [link text, href]]. */}
            {d.faq.map(([q, a, link], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}<Icon name="chevron-down" size={20} /></summary>
                <p className="t-body">{a}{link && <> <a className="link" href={link[1]}>{link[0]}</a></>}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" id="news" aria-labelledby="news-h">
        <div className="wrap">
          <div className="card news-card">
            <span className="disc"><Icon name="inbox" size={22} /></span>
            <div>
              <div className="row-wrap"><h2 className="t-h3" id="news-h">{d.newsH}</h2>{open ? null : <Soon t={t} />}</div>
              <p className="t-small mt-8">{d.newsBody}</p>
              <NewsletterForm d={d} lang={lang} open={open} siteKey={siteKey} icons={icons} />
            </div>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
