/* The page of every legal document (terms, privacy, dpa, sla, aup, cookie, trust), as approved on 2026-12-23: the
   document facts beside the title, one reading column, the "On this page" list (sticky beside the text on a wide
   screen, a panel above it up to 1080 px) and the other legal documents at the end.
   `doc` comes from the dictionaries (app/dictionaries/legal-*.js), used word for word: intro blocks plus sections,
   each with the id other pages and products link to (/terms#pay, /privacy#pay-refunds). A block is a paragraph,
   { h3, id }, { ul } or { table: { head, rows } }. */
import { LOCALES } from '../dictionaries/site.mjs';
import { getDictionary } from '../dictionaries/config.js';
import { parseInline } from '../lib/legal-inline.js';
import { LEGAL_DRAFTS } from '../lib/legal-drafts.js';
import SitePage from './SitePage.jsx';
// After SitePage, so rest.css comes after site.css and wins where both set a value.
import '../rest.css';
import { TocPhone, TocSide } from './LegalToc.jsx';
import Roving from './Roving.jsx';
import { Crumbs, Icon } from './SiteParts.jsx';

export const LEGAL = ['terms', 'privacy', 'dpa', 'sla', 'aup', 'cookie', 'trust'];
// terms and privacy cover every product; the others are the documents of Efolusi Pay.
const FOR_ALL = new Set(['terms', 'privacy']);

function Inline({ text, lang }) {
  return parseInline(text, lang).map((part, i) => {
    if (part.type === 'strong') return <strong key={i}>{part.text}</strong>;
    if (part.type === 'link') {
      const external = /^https?:\/\//.test(part.href);
      return (
        <a key={i} className="tlink" href={part.href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {part.text}
        </a>
      );
    }
    return part.text;
  });
}
const plain = (text, lang) => parseInline(text, lang).map((part) => part.text).join('');

function Block({ block, lang }) {
  if (typeof block === 'string') return <p><Inline text={block} lang={lang} /></p>;
  if (block.h3) return <h3 id={block.id} className="legal-h3"><Inline text={block.h3} lang={lang} /></h3>;
  if (block.table) {
    const { head, rows } = block.table;
    /* On a wide screen a table, which scrolls sideways inside its own region if it must. Under 560 px each row is a
       block (rest.css): the first cell as its heading, then one labelled line per other column, so no column is off
       screen. The visible labels are for the eye; a screen reader gets the column headers, so they are aria-hidden,
       and the explicit roles keep the table a table when the CSS turns its rows into blocks. */
    return (
      <div className="legal-table card card-flush" tabIndex={0} role="region" aria-label={head.join(', ')}>
        <table className="table" role="table">
          <thead role="rowgroup"><tr role="row">{head.map((cell) => <th key={cell} scope="col" role="columnheader">{cell}</th>)}</tr></thead>
          <tbody role="rowgroup">
            {rows.map((row) => (
              <tr key={row[0]} role="row">
                {row.map((cell, i) => (i
                  ? <td key={i} role="cell"><span className="cell-label" aria-hidden="true">{head[i]}</span><span>{cell}</span></td>
                  : <th key={i} scope="row" role="rowheader">{cell}</th>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return <ul>{block.ul.map((item) => <li key={item}><Inline text={item} lang={lang} /></li>)}</ul>;
}

/* The meta line ("Efolusi · Version 2026-12-21 · Updated 21 December 2026") as one row per fact. */
function DocMeta({ line }) {
  const parts = line.split(' · ');
  const icons = parts.length === 3 ? ['house', 'file-text', 'calendar'] : ['house', 'calendar'];
  return (
    <ul className="doc-meta enter enter-art" aria-label={line}>
      {parts.map((part, i) => <li key={part}><Icon name={icons[i] ?? 'calendar'} size={18} /><span>{part}</span></li>)}
    </ul>
  );
}

export default function LegalDocument({ name, doc, lang }) {
  const t = LOCALES[lang];
  const d = getDictionary(lang);
  const sections = doc.sections.map((s) => ({
    id: s.id,
    head: s.head,
    subs: s.blocks.filter((b) => b?.h3).map((b) => ({ id: b.id, text: plain(b.h3, lang) }))
  }));
  // The list names the documents in effect: a draft is linked from no page (app/lib/legal-drafts.js).
  const others = LEGAL.filter((n) => n !== name && !LEGAL_DRAFTS.includes(n));

  return (
    <SitePage lang={lang}>
      {/* Legal / <document>: the document is the page, so the list names it by its title. */}
      <Crumbs lang={lang} path={`/${name}`} name={doc.title} />
      <section className="page-hero legal-hero" data-enter="">
        <div className="wrap">
          <div className="ph-copy">
            <p className="crumb enter"><Icon name="file-text" size={16} />Efolusi / {t.rest.crumbLegal}</p>
            <h1 className="t-display enter">{doc.title}</h1>
          </div>
          <DocMeta line={doc.metaLine} />
        </div>
      </section>

      <div className="sec legal-sec">
        <div className="wrap legal-grid">
          <TocSide sections={sections} label={doc.contentsHead} icon={<Icon name="list-todo" size={16} />} />
          <div className="legal-body">
            <TocPhone sections={sections} label={doc.contentsHead} icon={<Icon name="list-todo" size={18} />} chevron={<Icon name="chevron-down" size={20} />} />
            <div className="legal-intro">{doc.intro.map((b, i) => <Block key={i} block={b} lang={lang} />)}</div>
            {doc.sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
                <h2 className="legal-h2" id={`${s.id}-h`}>{s.head}</h2>
                {s.blocks.map((b, i) => <Block key={i} block={b} lang={lang} />)}
              </section>
            ))}
          </div>
        </div>
      </div>

      <section className="sec sunken" id="documents" aria-labelledby="documents-h">
        <div className="wrap">
          <div className="sec-head"><h2 className="t-h2 t-h2-s" id="documents-h">{t.security.legalH}</h2></div>
          <Roving className="legal-list sec-body">
            {others.map((n) => (
              <a key={n} href={`/${lang}/${n}`}>
                <span className="row-12"><Icon name="file-text" size={18} /><span>{d[n].title}<br /><span>{FOR_ALL.has(n) ? t.rest.allProducts : 'Efolusi Pay'}</span></span></span>
                <Icon name="arrow-right" size={16} />
              </a>
            ))}
          </Roving>
        </div>
      </section>
    </SitePage>
  );
}
