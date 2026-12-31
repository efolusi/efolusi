'use client';

import { useParams } from 'next/navigation';
import { Suspense, lazy } from 'react';

import { ERROR_COPY } from '../lib/error-copy.js';

/* What a reader sees when a page breaks while it is shown. Every page loads this file up front, so it holds only a
   plain form of the page; the full one, with the header, the footer and the picture, loads when it is needed, and the
   plain form stands in when that load fails too (no network, or a deploy that replaced the files). */
function PlainError({ lang, onRetry }) {
  const d = ERROR_COPY[lang];
  return (
    <main id="main" className="sec">
      <div className="wrap" role="alert">
        <h1 className="t-h2">{d.title}</h1>
        <p className="t-lead mt-16">{d.body}</p>
        <div className="actions mt-24">
          <button className="btn btn-primary" type="button" onClick={onRetry}>{d.retry}</button>
          <a className="btn btn-secondary" href={`/${lang}`}>{d.home}</a>
        </div>
      </div>
    </main>
  );
}

const ErrorView = lazy(() => import('../components/ErrorView.jsx').catch(() => ({ default: PlainError })));

/* A fresh load, not Next's reset(): it also heals a page left behind by a deploy, whose files are gone. */
const reload = () => window.location.reload();

export default function ErrorPage({ onRetry = reload }) {
  const { lang } = useParams();
  const known = Object.hasOwn(ERROR_COPY, lang) ? lang : 'en';
  return (
    <Suspense fallback={null}>
      <ErrorView lang={known} onRetry={onRetry} />
    </Suspense>
  );
}
