import { PRODUCTS } from '../../dictionaries/site.mjs';
import { pageMetadata } from '../../lib/page-meta.js';
import AnimFrame from '../../components/AnimFrame.jsx';
import SitePage from '../../components/SitePage.jsx';
import { Close, Crumbs, Icon, ProductCard, Ready, Soon, Tile, ext, to } from '../../components/SiteParts.jsx';
import { siteCopy } from '../../lib/site-copy.js';

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const d = siteCopy(lang).products;
  return pageMetadata(lang, '/products', d.title, d.desc);
}

const GROUPS = ['security', 'content', 'experiments', 'app', 'blocks'];
const SPAN = { security: 4, content: 4, experiments: 6, app: 12, blocks: 3 };
// One band per group, each its own section; the bands alternate plain and sunken down the page.

function Head({ id, icon, name, who }) {
  return (
    <div className="group-title">
      <span className="disc"><Icon name={icon} size={24} /></span>
      <div><h2 id={id} className="t-h2 t-h2-s">{name}</h2><p className="t-body mt-4">{who}</p></div>
    </div>
  );
}

function GroupTitle({ t, g }) {
  return <Head id={`${g}-h`} icon={t.groups[g].icon} name={t.groups[g].name} who={t.groups[g].who} />;
}

function Grid({ t, lang, g, span }) {
  return (
    <div className={`pgrid span-${span}`}>
      {PRODUCTS.filter((p) => p.group === g).map((p) => <ProductCard key={p.id} p={p} t={t} lang={lang} long id={p.id} />)}
    </div>
  );
}

function Group({ t, lang, g, sunken }) {
  return (
    <section className={`sec${sunken ? ' sunken' : ''}`} id={g} aria-labelledby={`${g}-h`}>
      <div className="wrap"><GroupTitle t={t} g={g} /><Grid t={t} lang={lang} g={g} span={SPAN[g]} /></div>
    </section>
  );
}

export default async function ProductsPage({ params }) {
  const { lang } = await params;
  const t = siteCopy(lang);
  const d = t.products;
  const plat = [d.platAccount, d.platPay];

  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path="/products" name={d.crumb} />
      <section className="page-hero" data-enter="">
        <div className="wrap">
          <div className="ph-copy" data-align="page-hero-copy">
            <p className="crumb enter"><Icon name="layout-dashboard" size={16} />Efolusi / {d.crumb}</p>
            <h1 className="t-display enter">{d.h1}</h1>
            <p className="t-lead enter">{d.lead}</p>
          </div>
          <div className="enter enter-art col-full mt-48">
            <AnimFrame className="tree" links="tree">
              <div className="tree-root" data-link="root"><img src="/efolusi/logo-owl-64.png" width="32" height="32" alt="" />Efolusi</div>
              <div className="tree-cols">
                {GROUPS.map((g) => (
                  <div className="tcol" key={g}>
                    <b data-link="leaf">{t.groups[g].name}</b>
                    {PRODUCTS.filter((p) => p.group === g).map((p) => (
                      <a className="tchip" href={`#${p.id}`} key={p.id}><Tile p={p} size={18} />{p.name}</a>
                    ))}
                  </div>
                ))}
              </div>
            </AnimFrame>
          </div>
        </div>
      </section>

      {GROUPS.map((g, i) => <Group key={g} t={t} lang={lang} g={g} sunken={i % 2 === 1} />)}

      {/* The price model and the shared platform, one topic per section since 2026-12-25 (before: one section, two
          columns, two heading styles). The three steps stand in their real order. */}
      <section className="sec sunken" id="pricing" aria-labelledby="pricing-h">
        <div className="wrap">
          <Head id="pricing-h" icon="coins" name={d.priceH} who={d.priceLead} />
          <div className="steps3">
            {t.home.tiers.map(([icon, b, s, state]) => (
              <div className="card step3" key={b}>
                <div className="top"><span className="disc"><Icon name={icon} size={24} /></span>{state === 'free' ? <Ready t={t} /> : <Soon t={t} />}</div>
                <h3 className="t-h4">{b}</h3>
                <p className="t-small">{s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec band" id="platform" aria-labelledby="platform-h">
        <div className="wrap">
          <Head id="platform-h" icon="key-round" name={t.groups.platform.name} who={t.groups.platform.who} />
          <div className="plat2">
            {plat.map(([n, s, cta, href], i) => (
              <div className="card plat-card" key={n}>
                <span className="disc"><Icon name={i ? 'wallet' : 'user'} size={24} /></span>
                <h3 className="t-h4">{n}</h3>
                <p className="t-small">{s}</p>
                <a className="btn btn-secondary" href={to(lang, href)} {...ext(to(lang, href))}><Icon name={i ? 'file-text' : 'log-in'} size={18} />{cta}</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Close t={t} lang={lang} h={t.home.closeH} lead={t.home.closeLead} cta={t.contactCta} href="contact.html" />
    </SitePage>
  );
}
