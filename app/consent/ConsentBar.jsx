'use client';

import './consent.css';

import { useEffect, useRef, useState } from 'react';

import { clearGoogleCookies, keepClearOf, loadAfterPageLoad, loadGoogleTag, onOpenRequest, readChoice, withdrawConsent, writeChoice } from './consent.js';
import { CONSENT_COPY } from './copy.js';

/* The bar that asks once whether Google Analytics may run (form A). The prerendered page holds nothing of it: the bar
   appears after hydration when no choice is stored, and the tag loads only on a stored or fresh "Accept", after the
   page has loaded. Decline and Accept are the same button, in the same size and weight. The footer entry
   (ConsentSettings.jsx) opens it again. Non-modal: it takes the focus only when the visitor opened it. */

const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export default function ConsentBar({ lang, containerId, privacyHref }) {
  const t = CONSENT_COPY[lang] ?? CONSENT_COPY.en;
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(null);
  const [asked, setAsked] = useState(false);
  const [space, setSpace] = useState(0);
  const returnTo = useRef(null);
  const first = useRef(null);
  const bar = useRef(null);
  // Cancels a stored Accept that still waits for the page's load event.
  const pending = useRef(() => {});

  useEffect(() => {
    const stored = readChoice(storage());
    setChoice(stored);
    if (!stored) setOpen(true);
    else if (stored.analytics === 'granted') pending.current = loadAfterPageLoad(window, storage(), containerId);
    else clearGoogleCookies(document, window.location.hostname);
    const off = onOpenRequest((from) => {
      returnTo.current = from;
      setAsked(true);
      setOpen(true);
    });
    return () => {
      off();
      pending.current();
    };
  }, [containerId]);

  // While the bar is open, the page keeps focused elements clear of it, and ends with room for the bar.
  useEffect(() => (open && bar.current ? keepClearOf(window, bar.current, setSpace) : undefined), [open]);

  // Opened from the footer: the focus moves into the bar, and Escape closes it without a change.
  useEffect(() => {
    if (!open || !asked) return undefined;
    first.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape' && readChoice(storage())) close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, asked]);

  const close = () => {
    setOpen(false);
    setAsked(false);
    returnTo.current?.focus();
    returnTo.current = null;
  };

  const accept = () => {
    setChoice(writeChoice(storage(), true));
    close();
    loadGoogleTag(window, containerId);
  };

  const decline = () => {
    pending.current();
    pending.current = () => {};
    const ran = Boolean(window.__efolusiConsentTag);
    setChoice(writeChoice(storage(), false));
    withdrawConsent(window);
    if (ran) {
      // The tag already runs on this page and cannot be unloaded: a fresh page starts without it.
      window.location.reload();
      return;
    }
    close();
  };

  if (!open) return null;
  return (
    <>
      {/* The room at the end of the page: the bar is mounted last in <body>, so this block follows the footer. */}
      <div className="consent-space" aria-hidden="true" style={{ height: space }} />
      <section ref={bar} className="consent" aria-labelledby="consent-title" lang={lang}>
        <span className="consent-mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3v16a2 2 0 0 0 2 2h16" />
            <path d="M18 17V9" />
            <path d="M13 17V5" />
            <path d="M8 17v-3" />
          </svg>
        </span>
        <div className="consent-text">
          <h2 id="consent-title" className="consent-title">{t.title}</h2>
          <p className="consent-body">
            <span className="consent-body-wide">{t.body}</span>
            <span className="consent-body-phone">{t.bodyPhone}</span> <a className="consent-link" href={privacyHref}>{t.privacy}</a>
          </p>
          {asked && choice ? <p className="consent-now">{t.current[choice.analytics]}</p> : null}
        </div>
        <div className="consent-actions">
          <button ref={first} className="consent-btn" type="button" onClick={decline}>{t.decline}</button>
          <button className="consent-btn" type="button" onClick={accept}>{t.accept}</button>
        </div>
      </section>
    </>
  );
}
