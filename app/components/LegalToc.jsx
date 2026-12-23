'use client';

import { useEffect, useRef, useState } from 'react';
import { onRovingKey } from './Roving.jsx';

/* The "On this page" list of a legal document, built from its own section headings. `side` is the sticky column of
   a wide screen: it marks the section being read (the first one before any scroll), opens that section's subsections
   and keeps the marked row inside its own scroll panel. `phone` is the panel above the text up to 1080 px wide,
   closed at first and closed again once a link is chosen. The arrow keys walk both lists (Roving.jsx).
   `sections`: [{ id, head, subs: [{ id, text }] }]. The icons come from the server page, so this file ships none. */
// The section in view is the last one whose top has passed this line, a third of the way down the screen: a short
// section above a long one (the token terms above the Efolusi Pay terms) is not marked while the long one is read.
const READING_LINE = 1 / 3;

function List({ sections, current, onPick }) {
  return (
    <ol className="toc-list" onKeyDown={onRovingKey}>
      {sections.map((s, i) => {
        const on = s.id === current;
        return (
          <li key={s.id} className={on ? 'is-current' : undefined}>
            <a href={`#${s.id}`} data-sec={s.id} aria-current={on ? 'location' : undefined} onClick={onPick}>
              <span className="toc-n">{i + 1}</span>
              <span>{s.head}</span>
            </a>
            {s.subs.length ? (
              <ol className="toc-sub">
                {s.subs.map((b) => <li key={b.id}><a href={`#${b.id}`} onClick={onPick}>{b.text}</a></li>)}
              </ol>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function TocSide({ sections, label, icon }) {
  const [current, setCurrent] = useState(sections[0]?.id);
  const panel = useRef(null);

  useEffect(() => {
    const targets = sections.map((s) => document.getElementById(s.id)).filter(Boolean);
    let frame = 0;
    const mark = () => {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      const passed = targets.filter((t) => t.getBoundingClientRect().top <= line);
      setCurrent((passed.at(-1) ?? targets[0])?.id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(mark);
    };
    mark();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sections]);

  // Long lists scroll inside the column: keep the marked row in sight without moving the page.
  useEffect(() => {
    const box = panel.current;
    const row = box?.querySelector('li.is-current > a');
    if (!row) return;
    const b = box.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    if (r.top < b.top) box.scrollTop -= b.top - r.top + 8;
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 8;
  }, [current]);

  return (
    <aside className="toc-side" ref={panel}>
      <nav aria-label={label}>
        <p className="t-label toc-head">{icon}{label}</p>
        <List sections={sections} current={current} />
      </nav>
    </aside>
  );
}

export function TocPhone({ sections, label, icon, chevron }) {
  const box = useRef(null);
  const close = () => {
    if (box.current) box.current.open = false;
  };
  return (
    <details className="toc-m" ref={box}>
      <summary>{icon}<span>{label}</span>{chevron}</summary>
      <nav aria-label={label}>
        <List sections={sections} onPick={close} />
      </nav>
    </details>
  );
}
