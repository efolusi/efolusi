import './plain-error.css';

import { ERROR_COPY } from '../lib/error-copy.js';

/* A fresh load, not Next's reset(): it also heals a page left behind by a deploy, whose files are gone. */
export const reload = () => window.location.reload();

/* The error page without the site around it: no header, footer or picture, because one of them may be what broke. It
   says nothing about the fault itself. */
export default function PlainError({ lang, onRetry = reload }) {
  const d = ERROR_COPY[lang];
  return (
    <main id="main" className="plain-error">
      <div role="alert">
        <h1>{d.title}</h1>
        <p>{d.body}</p>
      </div>
      <div className="plain-error-actions">
        <button className="btn btn-primary" type="button" onClick={onRetry}>{d.retry}</button>
        <a className="btn btn-secondary" href={`/${lang}`}>{d.home}</a>
      </div>
    </main>
  );
}
