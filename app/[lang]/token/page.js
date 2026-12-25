import { TOKEN } from '../../dictionaries/site.mjs';
import { getDictionary } from '../../dictionaries/config.js';
import { pageMetadata } from '../../lib/page-meta.js';
import BuybackBurn from '../../components/BuybackBurn.jsx';
import CopyButton from '../../components/CopyButton.jsx';
import SitePage from '../../components/SitePage.jsx';
// After SitePage, so rest.css comes after site.css and wins where both set a value.
import '../../rest.css';
import { ArtFrame, Close, Crumbs, Icon, plainHead } from '../../components/SiteParts.jsx';
import { siteCopy } from '../../lib/site-copy.js';

const POOL = '0xd604ddcd9aed73a761afe65ccc931a608fe36ede3478e71128b6633c5ec503f4';
const OUT = { target: '_blank', rel: 'noopener noreferrer' };
// One icon per row of the facts (contract, name, symbol, network, decimals, supply, pool) and of the allocations.
const FACT_ICONS = ['file-text', 'badge-check', 'coins', 'network', 'sliders-horizontal', 'layers', 'refresh-cw'];
const ALLOC_ICONS = ['coins', 'refresh-cw', 'lock', 'flame'];
const STEP_ICONS = ['banknote', 'search', 'flame'];

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const { meta } = getDictionary(lang).token;
  return pageMetadata(lang, '/token', meta.title, meta.description);
}

export default async function TokenPage({ params }) {
  const { lang } = await params;
  const t = siteCopy(lang);
  const d = getDictionary(lang).token;
  const locale = lang === 'id' ? 'id-ID' : 'en-US';
  const copy = (
    <CopyButton value={TOKEN} label={t.home.copy} copied={t.home.copied}><Icon name="copy" size={16} /></CopyButton>
  );
  const art = { revenue: d.bbRevenue, dev: d.bbWallets[0][0], pool: d.facts[6][1], burn: d.bbWallets[2][0] };
  const trade = [
    ['refresh-cw', d.trade.swapTitle, d.trade.swapDesc, `https://app.uniswap.org/swap?chain=bnb&outputCurrency=${TOKEN}`],
    ['chart-line', d.trade.chartTitle, d.trade.chartDesc, `https://www.geckoterminal.com/bsc/pools/${POOL}`],
    ['file-text', d.trade.contractTitle, d.trade.contractDesc, `https://bscscan.com/token/${TOKEN}`]
  ];
  const bbIcons = {
    burned: <Icon name="flame" size={16} />,
    buyback: <Icon name="wallet" size={16} />,
    revenue: <Icon name="banknote" size={16} />,
    live: <Icon name="signal" size={16} />,
    loading: <Icon name="loader-circle" size={16} className="i spin" />,
    failed: <Icon name="circle-alert" size={16} />,
    link: <Icon name="arrow-up-right" size={14} />
  };

  return (
    <SitePage lang={lang}>
      <Crumbs lang={lang} path="/token" name={t.nav.token} />
      <section className="page-hero" data-enter="">
        <div className="wrap">
          <div className="ph-copy">
            <p className="crumb enter"><Icon name="coins" size={16} />Efolusi / {t.nav.token}</p>
            <h1 className="t-display enter">$EFO, {plainHead(d.heroA, d.heroEm, d.heroB)}</h1>
            <p className="t-lead enter">{d.lede}</p>
            <div className="enter token-hero-addr">
              <div className="row-wrap">
                <span className="badge badge-ready"><Icon name="check" size={12} />{d.tradable}</span>
                <span className="badge badge-ver">{d.bep20}</span>
              </div>
              <div className="addr mt-16" data-ui="address"><span className="grow">{TOKEN}</span>{copy}</div>
            </div>
            <div className="actions enter">
              <a className="btn btn-secondary" href={`https://bscscan.com/token/${TOKEN}`} {...OUT}><Icon name="file-text" size={18} />{d.viewBscscan}</a>
            </div>
          </div>
          <div className="ph-art enter enter-art"><ArtFrame t={t} art="token" labels={art} /></div>
        </div>
      </section>

      <section className="sec" id="address" aria-labelledby="address-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head">
            <h2 className="t-h2" id="address-h">{plainHead(d.addrTitleA, d.addrTitleEm, d.addrTitleB)}</h2>
            <p className="t-lead">{d.addrLede}</p>
            <p className="t-small row-8 mt-24"><Icon name="clock" size={16} />{d.readNote}</p>
          </div>
          <dl className="facts sec-body">
            {d.facts.map(([k, v], i) => (
              <FactRow key={k} icon={FACT_ICONS[i]} label={k} value={v} address={i === 0 ? copy : null} />
            ))}
          </dl>
        </div>
      </section>

      <section className="sec band" id="pool" aria-labelledby="pool-h">
        <div className="wrap">
          <div className="sec-head"><h2 className="t-h2" id="pool-h">{plainHead(d.poolTitleA, d.poolTitleEm, d.poolTitleB)}</h2><p className="t-lead">{d.poolLede}</p></div>
          <div className="tiers sec-body pay-grid">
            {trade.map(([icon, b, s, href]) => (
              <a className="tier lift" href={href} key={href} {...OUT}>
                <span className="disc"><Icon name={icon} size={20} /></span>
                <span><b>{b}</b><p className="t-small">{s}</p></span>
                <Icon name="arrow-up-right" size={18} />
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" id="supply" aria-labelledby="supply-h">
        <div className="wrap split mid">
          <div className="s-copy">
            <h2 className="t-h2" id="supply-h">{plainHead(d.nomicsTitleA, d.nomicsTitleEm, d.nomicsTitleB)}</h2>
            <p className="t-lead mt-16">{d.nomicsLede}</p>
          </div>
          <div className="card alloc col-7-6">
            <ul className="meters">
              {d.allocations.map(([label, share, note], i) => (
                <li className="meter" key={label}>
                  <div className="meter-head">
                    <span className="row-8 meter-label"><Icon name={ALLOC_ICONS[i]} size={16} />{label}</span>
                    <span className="meter-val">{share.toLocaleString(locale)}%</span>
                  </div>
                  <div className="meter-track" aria-hidden="true"><i style={{ '--w': `${share}%` }} /></div>
                  <p className="t-small">{note}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="buyback" aria-labelledby="buyback-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head">
            <h2 className="t-h2" id="buyback-h">{plainHead(d.bbTitleA, d.bbTitleEm, d.bbTitleB)}</h2>
            <p className="t-lead">{d.bbLede}</p>
          </div>
          <BuybackBurn t={d} lang={lang} icons={bbIcons} />
        </div>
      </section>

      <section className="sec" id="utility" aria-labelledby="utility-h">
        <div className="wrap">
          <div className="sec-head"><h2 className="t-h2" id="utility-h">{plainHead(d.utilTitleA, d.utilTitleEm, d.utilTitleB)}</h2><p className="t-lead">{d.utilLede}</p></div>
          <ol className="steps sec-body">
            {d.flywheel.map(([b, s], i) => (
              <li className="card step step-item" key={b}>
                <div className="step-top"><span className="disc"><Icon name={STEP_ICONS[i]} size={22} /></span><span className="t-label">{i + 1} / {d.flywheel.length}</span></div>
                <h3 className="t-h4">{b}</h3>
                <p className="t-small">{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec sunken" id="faq" aria-labelledby="faq-h">
        <div className="wrap">
          <div className="sec-head" data-align="sec-head"><h2 className="t-h2" id="faq-h">{plainHead(d.faqTitleA, d.faqTitleEm, d.faqTitleB)}</h2></div>
          <div className="faq sec-body">
            {d.faq.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary>{q}<Icon name="chevron-down" size={20} /></summary>
                <p className="t-body">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Close t={t} lang={lang} h={plainHead(d.closerA, d.closerEm, d.closerB)} lead={d.closerBody} cta={d.closerCta} href="contact.html" />
    </SitePage>
  );
}

function FactRow({ icon, label, value, address }) {
  return (
    <>
      <dt><Icon name={icon} size={16} />{label}</dt>
      <dd className={address ? 'mono dd-addr' : undefined}>{value}{address}</dd>
    </>
  );
}
