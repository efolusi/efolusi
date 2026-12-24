import { getDictionary } from '../../dictionaries/config.js';
import { pageMetadata } from '../../lib/page-meta.js';
import SitePage from '../../components/SitePage.jsx';
// After SitePage, so rest.css comes after site.css and wins where both set a value.
import '../../rest.css';
import { PRODUCTS } from '../../dictionaries/site.mjs';
import { BOXES } from '../../lib/site-art.generated.js';
import { Close, Crumbs, Icon, Soon, Tile, plainHead } from '../../components/SiteParts.jsx';
import { siteCopy } from '../../lib/site-copy.js';

/* Every product with a mark, in the order of the products page. Each logo of brand/logos/ is offered in its four
   coloured forms (served as public/<id>-box-light.svg and so on); serv has no colour form yet: it shows its one-colour
   mark, and "Coming soon" where its files will be. */
const MARKED = PRODUCTS.filter((p) => p.mark);
const FORMS = [['box', '-box'], ['plain', '']];
const THEMES = ['light', 'dark'];

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const { meta } = getDictionary(lang).brand;
  return pageMetadata(lang, '/brand', meta.title, meta.description);
}

/* A real download of the file; the button is described by the name of the asset it belongs to. */
function Download({ href, file, of, label }) {
  return <a className="btn btn-m btn-secondary" href={href} download={file} aria-describedby={of}><Icon name="download" size={16} />{label}</a>;
}

export default async function BrandPage({ params }) {
  const { lang } = await params;
  const t = siteCopy(lang);
  const d = getDictionary(lang).brand;

  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path="/brand" name={t.rest.crumbBrand} />
      <section className="page-hero" data-enter="">
        <div className="wrap">
          <div className="ph-copy">
            <p className="crumb enter"><Icon name="image" size={16} />Efolusi / {t.rest.crumbBrand}</p>
            <h1 className="t-display enter">{plainHead(d.heroA, d.heroEm, d.heroB)}</h1>
            <p className="t-lead enter">{d.lede}</p>
          </div>
          <div className="ph-art enter enter-art brand-art">
            <figure className="stage brand-stage">
              <img src="/efolusi/logo-owl-480.webp" width="240" height="240" alt={t.rest.owlAlt} fetchpriority="high" />
              <span className="brand-wordmark" aria-hidden="true">Efolusi</span>
            </figure>
          </div>
        </div>
      </section>

      <section className="sec" id="owl" aria-labelledby="owl-h">
        <div className="wrap">
          <div className="sec-head"><h2 className="t-h2" id="owl-h">{plainHead(d.owlTitleA, d.owlTitleEm, d.owlTitleB)}</h2></div>
          <div className="brand-pair sec-body">
            <div className="card asset">
              <div className="asset-preview"><img src="/efolusi/logo-owl-480.webp" width="120" height="120" alt="" loading="lazy" decoding="async" /></div>
              <div className="asset-meta"><h3 className="t-h4" id="a-owl">{d.owlMark}</h3><p className="t-small mono">{d.owlMeta}</p></div>
              <Download href="/efolusi/logo-owl.png" file="efolusi-owl.png" of="a-owl" label={d.download} />
            </div>
            <div className="card asset">
              <div className="asset-preview"><span className="brand-wordmark">Efolusi</span></div>
              <div className="asset-meta">
                <h3 className="t-h4">{d.wordmark}</h3>
                <p className="t-small mono">{d.wordmarkMeta}</p>
                <p className="t-small row-8 mt-8"><Icon name="info" size={16} />{d.wordmarkNote}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="marks" aria-labelledby="marks-h">
        <div className="wrap">
          <div className="sec-head"><h2 className="t-h2" id="marks-h">{plainHead(d.marksTitleA, d.marksTitleEm, d.marksTitleB)}</h2><p className="t-lead">{d.marksNote}</p></div>
          <div className="marks-grid sec-body">
            {MARKED.map((p) => (
              <div className="card mtile" key={p.id}>
                <Tile p={p} size={44} className="mark-l" />
                <div><h3 className="t-h4" id={`m-${p.id}`}>{p.name}</h3>{BOXES[p.id] ? <p className="t-small mono">{d.marksMeta}</p> : null}</div>
                {BOXES[p.id] ? (
                  <div className="dl-forms">
                    {FORMS.map(([form, suffix]) => (
                      <div className="dl-form" key={form}>
                        <p className="t-label" id={`f-${p.id}-${form}`}>{d.forms[form]}</p>
                        <div className="dl-pair">
                          {THEMES.map((theme) => {
                            const file = `${p.id}${suffix}-${theme}.svg`;
                            return <Download key={theme} href={`/${file}`} file={file} of={`m-${p.id} f-${p.id}-${form}`} label={d.themes[theme]} />;
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <Soon t={t} />}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" id="rules" aria-labelledby="rules-h">
        <div className="wrap">
          <div className="sec-head"><h2 className="t-h2" id="rules-h">{plainHead(d.rulesTitleA, d.rulesTitleEm, d.rulesTitleB)}</h2></div>
          <div className="brand-pair sec-body">
            <div className="card rules rules-do">
              <h3 className="t-h4 row-8"><Icon name="circle-check" size={20} />{t.rest.do}</h3>
              <ul className="checks">{d.dos.map((x) => <li key={x}><Icon name="check" size={20} />{x}</li>)}</ul>
            </div>
            <div className="card rules rules-dont">
              <h3 className="t-h4 row-8"><Icon name="circle-alert" size={20} />{t.rest.dont}</h3>
              <ul className="checks">{d.donts.map((x) => <li key={x}><Icon name="x" size={20} />{x}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <Close t={t} lang={lang} h={plainHead(d.closerA, d.closerEm, d.closerB)} lead={d.closerBody} cta={d.closerCta} href="mailto:hi@efolusi.com" />
    </SitePage>
  );
}
