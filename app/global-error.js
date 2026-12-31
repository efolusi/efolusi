'use client';

// This page takes the place of the layout, so it loads Meridian's tokens and the buttons itself, as the layout does.
import '@efolusi/meridian/base.css';
import './chrome.css';
import PlainError from './components/PlainError.jsx';
import { ERROR_COPY } from './lib/error-copy.js';

/* What a reader sees when the layout around the pages breaks (the consent bar, the language script): the plain error
   page in a document of its own. No layout gives it a language, so it reads the address: /id and below is Indonesian,
   anything else English. */
export default function GlobalError() {
  const path = typeof window === 'undefined' ? '' : window.location.pathname;
  const lang = /^\/id(\/|$)/.test(path) ? 'id' : 'en';
  return (
    <html lang={lang} data-shape="pill">
      <head><title>{`${ERROR_COPY[lang].title} · Efolusi`}</title></head>
      <body><PlainError lang={lang} /></body>
    </html>
  );
}
