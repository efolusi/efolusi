'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

/* The page's one dealt moment (home, "What every product follows"): the statement's words rest at half ink and
   turn to ink one by one as the statement crosses the middle of the screen; the words of the <strong> part turn
   to the accent. It runs back when the page scrolls up. Without script, and under reduced motion, every word is
   in ink and the strong words in the accent (app/site.css). Screen readers read the sentence once, whole.
   Ported from the taste kit's word-highlight moment: from 0.85 (the statement's top at 85% of the screen height
   lights the first word) to 0.45 (its bottom at 45% lights the last). */
const FROM = 0.85;
const TO = 0.45;

/* "a <strong>b c</strong> d" -> [{ text: 'a', strong: false }, { text: 'b', strong: true }, ...] */
function words(html) {
  return html.split(/(<strong>[\s\S]*?<\/strong>)/).flatMap((part) => {
    const strong = part.startsWith('<strong>');
    const text = strong ? part.slice(8, -9) : part;
    return text.split(/\s+/).filter(Boolean).map((word) => ({ word, strong }));
  });
}

export default function WordHighlight({ html }) {
  const list = useMemo(() => words(html), [html]);
  const ref = useRef(null);
  const [live, setLive] = useState(false);
  const [lit, setLit] = useState(list.length);

  useEffect(() => {
    setLive(true);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = ref.current.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * FROM;
      const end = vh * TO;
      const t = Math.min(1, Math.max(0, (start - r.top) / Math.max(1, start - end + r.height)));
      const atEnd = vh + window.scrollY >= document.documentElement.scrollHeight - 2;
      setLit(atEnd ? list.length : Math.round(t * list.length));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [list.length]);

  const plain = list.map((w) => w.word).join(' ');
  const parts = [];
  list.forEach(({ word, strong }, i) => {
    const span = <span key={i} className={i < lit ? 'mo-w is-on' : 'mo-w'}>{word}</span>;
    const last = parts[parts.length - 1];
    if (strong && last?.strong) last.items.push(' ', span);
    else parts.push({ strong, items: [span] });
  });

  return (
    <p ref={ref} className={`mo-wh__text${live ? ' mo-wh' : ''}`}>
      <span className="sr-only">{plain}</span>
      <span aria-hidden="true">
        {parts.map((part, i) => (
          <span key={i}>
            {i ? ' ' : null}
            {part.strong ? <strong>{part.items}</strong> : part.items.flatMap((s, k) => (k ? [' ', s] : [s]))}
          </span>
        ))}
      </span>
    </p>
  );
}
