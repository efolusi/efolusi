'use client';

import { useEffect, useRef, useState } from 'react';

/* A picture or diagram whose pulses loop. The loops play for PLAY_MS, then come to rest on their finished frame
   (`data-rest`, read by app/site.css: the loops' animation is removed, so each part stands in its own place). They
   play again for PLAY_MS when the pointer comes onto the frame, when something inside it takes focus, or when the frame
   scrolls back into view. Under reduced motion the CSS shows the finished frame from the start. No button: motion that
   starts by itself stops within 5 seconds (WCAG 2.2.2). */
export const PLAY_MS = 5000;

export default function AnimFrame({ as: Tag = 'div', className, diagram, after = null, children }) {
  const ref = useRef(null);
  const [resting, setResting] = useState(false);

  useEffect(() => {
    const frame = ref.current;
    let timer;
    const play = () => {
      clearTimeout(timer);
      setResting(false);
      timer = setTimeout(() => setResting(true), PLAY_MS);
    };
    play();
    const view = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && play()) : null;
    view?.observe(frame);
    frame.addEventListener('pointerenter', play);
    frame.addEventListener('focusin', play);
    return () => {
      clearTimeout(timer);
      view?.disconnect();
      frame.removeEventListener('pointerenter', play);
      frame.removeEventListener('focusin', play);
    };
  }, []);

  return (
    <Tag ref={ref} className={className} data-anim="" data-diagram={diagram} data-rest={resting ? '' : undefined}>
      {children}
      {after}
    </Tag>
  );
}
