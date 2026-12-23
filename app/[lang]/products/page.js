import { PRODUCTS } from '../../dictionaries/site.mjs';
import { pageMetadata } from '../../lib/page-meta.js';
import AnimFrame from '../../components/AnimFrame.jsx';
import SitePage from '../../components/SitePage.jsx';
import { Close, Icon, Mark, PauseIcons, ProductCard, TierRow, ext, to } from '../../components/SiteParts.jsx';
import { siteCopy } from '../../lib/site-copy.js';

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const d = siteCopy(lang).products;
  return pageMetadata(lang, '/products', d.title, d.desc);
}

const GROUPS = ['security', 'content', 'experiments', 'app', 'blocks'];
const SPAN = { security: 4, content: 4, experiments: 6, app: 6, blocks: 3 };

function GroupTitle({ t, g, small = false }) {
  return (
    <div className="group-title">
      <span className="disc"><Icon name={t.groups[g].icon} size={20} /></span>
      <div><h2 id={`${g}-h`} className={`t-h2 ${small ? 't-h2-xs' : 't-h2-s'}`}>{t.groups[g].name}</h2><p className="t-body mt-4">{t.groups[g].who}</p></div>
    </div>
  );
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
      <section className="page-hero" data-enter="">
        <div className="wrap">
          <div className="ph-copy" data-align="page-hero-copy">
            <p className="crumb enter"><Icon name="layout-dashboard" size={16} />Efolusi / {d.crumb}</p>
            <h1 className="t-display enter">{d.h1}</h1>
            <p className="t-lead enter">{d.lead}</p>
          </div>
          <div className="enter enter-art col-full mt-48">
            <AnimFrame className="tree" pauseLabel={t.pause} pauseIcons={<PauseIcons />}>
              <div className="tree-root"><img src="/efolusi/logo-owl-64.png" width="32" height="32" alt="" />Efolusi</div>
              <div className="tree-trunk" aria-hidden="true" />
              <div className="tree-bar" aria-hidden="true" />
              <div className="tree-cols">
                {GROUPS.map((g) => (
                  <div className="tcol" key={g}>
                    <b>{t.groups[g].name}</b>
                    {PRODUCTS.filter((p) => p.group === g).map((p) => (
                      <a className="tchip" href={`#${p.id}`} key={p.id}><span className="mark"><Mark p={p} size={18} /></span>{p.name}</a>
                    ))}
                  </div>
                ))}
              </div>
            </AnimFrame>
          </div>
        </div>
      </section>

      <Group t={t} lang={lang} g="security" sunken={false} />
      <Group t={t} lang={lang} g="content" sunken />
      <section className="sec" id="experiments" aria-labelledby="experiments-h">
        <div className="wrap pgrid ai-start">
          <div className="col-s8"><GroupTitle t={t} g="experiments" small /><Grid t={t} lang={lang} g="experiments" span={6} /></div>
          <div className="col-s4" id="app"><GroupTitle t={t} g="app" small /><Grid t={t} lang={lang} g="app" span={12} /></div>
        </div>
      </section>
      <Group t={t} lang={lang} g="blocks" sunken />

      <section className="sec band" id="platform" aria-labelledby="platform-h">
        <div className="wrap">
          <div className="group-title">
            <span className="disc"><Icon name="key-round" size={20} /></span>
            <div><h2 id="platform-h" className="t-h2 t-h2-s">{t.groups.platform.name}</h2><p className="t-body mt-4">{t.groups.platform.who}</p></div>
          </div>
          <div className="split ai-start">
            <div className="s-copy col-1-6">
              {plat.map(([n, s, cta, href], i) => (
                <div className="tier mb-12" key={n}>
                  <span className="disc"><Icon name={i ? 'wallet' : 'key-round'} size={20} /></span>
                  <span><b>{n}</b><p className="t-small">{s}</p></span>
                  <a className="link t-small nowrap" href={to(lang, href)} {...ext(to(lang, href))}>{cta}</a>
                </div>
              ))}
            </div>
            <div className="s-art col-7-6">
              <h3 className="t-h3" id="pricing">{d.priceH}</h3>
              <p className="t-small mt-8">{d.priceLead}</p>
              <div className="tiers mt-16">{t.home.tiers.map((row) => <TierRow key={row[1]} row={row} t={t} />)}</div>
            </div>
          </div>
        </div>
      </section>

      <Close t={t} lang={lang} h={t.home.closeH} lead={t.home.closeLead} cta={t.contactCta} href="contact.html" />
    </SitePage>
  );
}
