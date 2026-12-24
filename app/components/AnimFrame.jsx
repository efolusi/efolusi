'use client';

import { useEffect, useRef, useState } from 'react';

import Links from './Links.jsx';

/* A picture or diagram whose pulses loop. The loops play for PLAY_MS, then come to rest on their finished frame
   (`data-rest`, read by app/site.css: the loops' animation is removed, so each part stands in its own place; a
   floating part eases there). They
   play again for PLAY_MS when the pointer comes onto the frame, when something inside it takes focus, or when the frame
   scrolls back into view. Under reduced motion the CSS shows the finished frame from the start. No button: motion that
   starts by itself stops within 5 seconds (WCAG 2.2.2). A diagram names its `links` ("tree" or "layers"): its dotted
   links are drawn under its boxes (app/components/Links.jsx) and move and rest with the frame. */
export const PLAY_MS = 5000;
/* A floating part eases to its place when the frame rests (better-motion: a state change eases out, a small move
   about 300 to 400 ms), from wherever its loop left it, instead of dropping there in one frame. */
const SETTLE = { duration: 400, easing: 'cubic-bezier(0.2, 0, 0, 1)' };

export default function AnimFrame({ as: Tag = 'div', className, diagram, links, after = null, children }) {
  const ref = useRef(null);
  const [resting, setResting] = useState(false);

  useEffect(() => {
    const frame = ref.current;
    let timer;
    // Read where each floating part stands before its loop is taken away, then ease it from there to its place: the
    // script animation sits above the CSS one, so it holds the part until the loop is gone, then carries it home.
    const rest = () => {
      const moving = [...frame.querySelectorAll('.float')].map((el) => [el, getComputedStyle(el).transform]);
      setResting(true);
      for (const [el, from] of moving) if (from && from !== 'none' && typeof el.animate === 'function') el.animate([{ transform: from }, { transform: 'none' }], SETTLE);
    };
    const play = () => {
      clearTimeout(timer);
      setResting(false);
      timer = setTimeout(rest, PLAY_MS);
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
      {links ? <Links kind={links} /> : null}
      {children}
      {after}
    </Tag>
  );
}
