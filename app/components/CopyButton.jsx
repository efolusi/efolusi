'use client';

import { useEffect, useRef, useState } from 'react';

/* Copies a value. The button turns green for 1.6 s once the clipboard took it (`done`, app/site.css);
   a refused clipboard leaves it as it was. */
export default function CopyButton({ value, label, children }) {
  const [done, setDone] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onClick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 1600);
    } catch {
      // The clipboard said no (no permission, an insecure page): the address stays on screen to select by hand.
    }
  };
  return (
    <button className={`icon-btn${done ? ' done' : ''}`} type="button" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}
