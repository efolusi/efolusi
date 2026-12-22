'use client';

import { useEffect, useRef, useState } from 'react';

/* A picture or diagram whose pulses loop. Its pause button stops and restarts every loop inside it
   (`data-paused`, read by app/site.css); every loop stops by itself after 30 seconds unless the pointer is on it,
   and under reduced motion the CSS keeps the frame still. A frame without `pauseLabel` has no button. */
const STOP_AFTER_MS = 30000;

export default function AnimFrame({ as: Tag = 'div', className, diagram, pauseLabel, pauseIcons, after = null, children }) {
  const ref = useRef(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!ref.current?.matches(':hover')) setPaused(true);
    }, STOP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Tag ref={ref} className={className} data-anim="" data-diagram={diagram} data-paused={paused ? '' : undefined}>
      {children}
      {pauseLabel ? (
        <button className="art-pause" type="button" aria-label={pauseLabel} aria-pressed={paused ? 'true' : 'false'} onClick={() => setPaused((p) => !p)}>
          {pauseIcons}
        </button>
      ) : null}
      {after}
    </Tag>
  );
}
