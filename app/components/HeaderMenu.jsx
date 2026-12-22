'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

/* The phone and tablet menu (up to 1080 px wide): one button opens the panel under the header bar. It opens with
   a short fade from 8 px above (app/chrome.css) and closes at once. Escape closes it and puts focus back on the
   button; so does the window growing past the width where the full header returns. */
const MenuContext = createContext(null);
const WIDE = '(min-width: 1081px)';

export function HeaderMenu({ children }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const close = useCallback((focus = true) => {
    setOpen(false);
    if (focus) button.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') close();
    };
    const wide = window.matchMedia(WIDE);
    const onWide = () => {
      if (wide.matches) close(false);
    };
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [open, close]);

  return <MenuContext.Provider value={{ open, setOpen, button }}>{children}</MenuContext.Provider>;
}

export function MenuButton({ label, panelId, children }) {
  const { open, setOpen, button } = useContext(MenuContext);
  return (
    <button ref={button} className="icon-btn menu-btn" type="button" aria-label={label} aria-expanded={open ? 'true' : 'false'} aria-controls={panelId} onClick={() => setOpen(!open)}>
      {children}
    </button>
  );
}

export function MenuPanel({ id, children }) {
  const { open } = useContext(MenuContext);
  return (
    <div className="mnav" id={id} hidden={!open}>
      {children}
    </div>
  );
}
