/* The building blocks of the five redesigned pages, as server components. Each one renders the markup of the
   approved design (2026-12-22) with the classes of app/site.css; the icons are Meridian's own glyphs. */
import { Fragment } from 'react';
import { SVGS as MERIDIAN } from '@efolusi/meridian/icons/_svg.js';

import { EXTRA_SVGS } from '../lib/extra-icons.js';
import { ART, BOXES, MARKS } from '../lib/site-art.generated.js';
import { PRODUCTS, LIVE, installLine } from '../dictionaries/site.mjs';
import { releases } from '../lib/products.js';
import { breadcrumbLd, ldJson } from '../lib/structured-data.js';
import AnimFrame from './AnimFrame.jsx';

export const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
export const tagOf = (id) => releases[id] ?? null;

/* The copy writes links as the reference build did (products.html#security, https://efolusi.com/id/careers).
   On the site they are paths: /<lang>/products#security, /id/careers. Other addresses stay as they are. */
export function to(lang, href) {
  if (href.startsWith(`${LIVE}/`)) return href.slice(LIVE.length);
  const page = /^([a-z-]+)\.html(#.*)?$/.exec(href);
  if (page) return `/${lang}${page[1] === 'index' ? '' : `/${page[1]}`}${page[2] ?? ''}`;
  return href;
}
/* A heading of the older copy, written in parts around an accent word (heroA, heroEm, heroB), as one plain line:
   the approved design has no accent word. "Don't get it wrong" + "." reads "Don't get it wrong." */
export const plainHead = (...parts) => parts.filter(Boolean).join(' ').replace(/ ([.?!,])/g, '$1');

/* An outside address opens with rel="noopener", as in the design. */
export const ext = (href) => (/^https?:/.test(href) ? { rel: 'noopener' } : {});

const SVGS = { ...MERIDIAN, ...EXTRA_SVGS };
const inner = (name) => {
  const svg = SVGS[name];
  if (!svg) throw new Error(`not a Meridian icon: ${name}`);
  return svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
};

export function Icon({ name, size = 20, className = 'i' }) {
  const filled = /<svg[^>]*fill="currentColor"/.test(SVGS[name] ?? '');
  const paint = filled
    ? { fill: 'currentColor' }
    : { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" {...paint} aria-hidden="true" dangerouslySetInnerHTML={{ __html: inner(name) }} />;
}

/* A product's official mark in one colour, the text colour; a product without one shows its Meridian icon. */
export function Mark({ p, size = 30 }) {
  if (!p.mark) return <Icon name={p.icon} size={Math.round(size * 0.8)} />;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      {MARKS[p.id].map((d, i) => <path key={i} fill="currentColor" fillRule="evenodd" d={d} />)}
    </svg>
  );
}

/* The tile of a product: its logo on the box, in its own colours (brand/logos/<id>-box-light.svg and -box-dark.svg).
   The colours of both themes ride on the svg as custom properties; app/site.css picks the pair of the theme. A
   product without a box form (serv) keeps its one-colour mark on the plain tile, one without a mark its icon.
   `size` is the size of the mark on the plain tile; the box fills the tile. */
export function Tile({ p, size = 30, className = '' }) {
  const box = BOXES[p.id];
  if (!box) return <span className={`mark${className ? ` ${className}` : ''}`}><Mark p={p} size={size} /></span>;
  const style = Object.fromEntries(box.light.flatMap((c, i) => [[`--${'bk'[i]}`, c], [`--${'bk'[i]}d`, box.dark[i]]]));
  return (
    <span className={`mark box${className ? ` ${className}` : ''}`}>
      <svg className="mbox" viewBox="0 0 64 64" aria-hidden="true" style={style}>
        {box.paths.map(({ d, rule }, i) => <path key={i} className={`p${i}`} fillRule={rule} d={d} />)}
      </svg>
    </span>
  );
}

/* The JSON-LD of any record, as a data block the browser never runs (the CSP hashes leave it out). */
export function Ld({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />;
}
/* The BreadcrumbList of an inner page: Efolusi, then the page under the name its crumb shows. */
export function Crumbs({ lang, path, name }) {
  return <Ld data={breadcrumbLd(lang, path, name)} />;
}

export function Soon({ t }) {
  return <span className="badge badge-soon" lang={t.lang}><Icon name="clock" size={12} />{t.soon}</span>;
}
export function Ready({ t }) {
  return <span className="badge badge-ready"><Icon name="check" size={12} />{t.free}</span>;
}
/* The newest release tag, read at build time, or "Coming soon". */
export function Ver({ p, t }) {
  const tag = tagOf(p.id);
  return tag ? <span className="badge badge-ver">{tag}</span> : <Soon t={t} />;
}

/* An isometric picture on its stage, with, on a phone, the legend of its labels. A picture
   without a label (the 404 and newsletter pages) is decoration and hidden from screen readers. */
export function ArtFrame({ t, art, labels }) {
  const a = ART[t.lang][art];
  const name = a.label ? { role: 'img', 'aria-label': a.label } : { 'aria-hidden': 'true' };
  return (
    <AnimFrame as="figure" className="stage" after={labels ? <Legend labels={labels} /> : null}>
      <svg className={a.className} viewBox={a.viewBox} {...name} dangerouslySetInnerHTML={{ __html: a.body }} />
    </AnimFrame>
  );
}

export function Legend({ labels }) {
  return (
    <ul className="legend" aria-hidden="true">
      {Object.entries(labels).filter(([k]) => k !== 'alt').map(([k, v]) => <li key={k}>{v}</li>)}
    </ul>
  );
}

export function ProductCard({ p, t, lang, long = false, id }) {
  const c = t.p[p.id];
  const body = (
    <>
      <div className="top"><Tile p={p} /><Ver p={p} t={t} /></div>
      <div>
        {long ? <h3 className="t-h3">{p.name}</h3> : <h3 className="t-h4">{p.name}</h3>}
        <p className="t-small mt-8">{long ? c.long : c.short}</p>
      </div>
      {long ? <p className="t-label row-8"><Icon name="monitor" size={16} />{c.plat}</p> : null}
      {long && installLine(p.id, t.lang) ? <p className="t-label row-8"><Icon name="download" size={16} />{installLine(p.id, t.lang)}</p> : null}
      {p.href
        ? <span className="foot">{p.source ? t.source : t.visit}<Icon name="arrow-up-right" size={16} /></span>
        : <span className="foot none">{t.noSite}<Icon name="clock" size={16} /></span>}
    </>
  );
  return p.href
    ? <a className="card pcard" id={id} href={p.href} rel="noopener">{body}</a>
    : <div className="card pcard" id={id}>{body}</div>;
}

export function ProductRow({ p, t }) {
  return (
    <a className="prow" href={p.href} rel="noopener">
      <Tile p={p} size={22} className="mark-s" />
      <div>
        <span className="name">{p.name}<Icon name="arrow-up-right" size={16} /><Ver p={p} t={t} /></span>
        <p className="t-small">{t.p[p.id].short}</p>
      </div>
    </a>
  );
}

/* Three products of one line in a row, with pulses on the wires between them. */
export function Chain({ list, t }) {
  return (
    <AnimFrame className="chain" diagram="chain">
      {list.map(([id, verb], i) => (
        <ChainNode key={id} first={i === 0} p={byId[id]} verb={verb} />
      ))}
    </AnimFrame>
  );
}
function ChainNode({ first, p, verb }) {
  return (
    <>
      {first ? null : <span className="wire" aria-hidden="true" />}
      <div className="node"><Tile p={p} size={22} /><b>{p.name}</b><span>{verb}</span></div>
    </>
  );
}

export function TierRow({ row: [icon, b, s, state], t }) {
  return (
    <div className="tier">
      <span className="disc"><Icon name={icon} size={20} /></span>
      <span><b>{b}</b><p className="t-small">{s}</p></span>
      {state === 'free' ? <Ready t={t} /> : <Soon t={t} />}
    </div>
  );
}

/* The building blocks under every product: Design Tokens feed Meridian (web) and Glamor (apps), which carry every product. */
export function Blocks({ labels, t }) {
  const family = PRODUCTS.filter((p) => p.mark && !['meridian', 'glamor', 'design-tokens'].includes(p.id));
  return (
    <AnimFrame className="blocks" diagram="stack">
      <div className="b-row">
        <span className="b-node b-top"><Icon name="package" size={18} />{labels[0]}
          <span className="b-marks">{family.map((p) => <Tile key={p.id} p={p} size={16} />)}</span>
        </span>
      </div>
      <div className="b-wires" aria-hidden="true"><i /><i /></div>
      <div className="b-row two">
        <span className="b-node"><Tile p={byId.meridian} size={20} />{labels[1]}</span>
        <span className="b-node"><Tile p={byId.glamor} size={20} />{labels[2]}</span>
      </div>
      <div className="b-wires" aria-hidden="true"><i /><i /></div>
      <div className="b-row"><span className="b-node b-base"><Tile p={byId['design-tokens']} size={20} />{labels[3]}</span></div>
    </AnimFrame>
  );
}

/* The security.txt of efolusi.com as it is served (public/.well-known/security.txt). next.config.mjs reads the file
   when the site is built and hands its lines over in EFOLUSI_SECURITY_TXT, so a renewed Expires shows here too. */
const SECURITY_TXT = JSON.parse(process.env.EFOLUSI_SECURITY_TXT ?? '[]');

export function SecurityTxt({ title, lines = SECURITY_TXT }) {
  return (
    <figure className="file" data-ui="security-txt">
      <div className="file-head"><Icon name="file-text" size={16} /><span>{title}</span><span className="badge badge-ready"><Icon name="check" size={12} />200</span></div>
      <pre className="file-body"><code>{lines.map(([field, value], i) => (
        <Fragment key={field}>{i ? '\n' : null}<b>{field}:</b> {value}</Fragment>
      ))}</code></pre>
    </figure>
  );
}

/* The last section of a page: the one action, both inboxes and the owl. */
export function Close({ t, lang, h, lead, cta, href }) {
  const target = to(lang, href);
  return (
    <section className="close" aria-labelledby="close-h">
      <div className="wrap split ai-start">
        <div className="s-copy col-1-6">
          <h2 className="t-h2" id="close-h">{h}</h2>
          <p className="t-lead">{lead}</p>
          <div className="actions"><a className="btn btn-primary" href={target} {...ext(target)}><Icon name="mail" size={18} />{cta}</a></div>
          <div className="mails">
            <a href="mailto:hi@efolusi.com"><Icon name="mail" size={16} />hi@efolusi.com</a>
            <a href="mailto:security@efolusi.com"><Icon name="shield" size={16} />security@efolusi.com</a>
          </div>
        </div>
        <div className="s-art col-7-6 owl-stage"><img className="owl" src="/efolusi/logo-owl-480.webp" width="240" height="240" alt="Efolusi" loading="lazy" decoding="async" /></div>
      </div>
    </section>
  );
}

/* The hero of an inner page: crumb, heading, lead, its actions and its picture. */
export function PageHero({ d, crumbIcon = 'house', art, actions = null }) {
  return (
    <section className="page-hero" data-enter="">
      <div className="wrap">
        <div className="ph-copy" data-align="page-hero-copy">
          <p className="crumb enter"><Icon name={crumbIcon} size={16} />Efolusi / {d.crumb}</p>
          <h1 className="t-display enter">{d.h1}</h1>
          <p className="t-lead enter">{d.lead}</p>
          {actions}
        </div>
        <div className="ph-art enter enter-art" data-align="page-hero-art">{art}</div>
      </div>
    </section>
  );
}
