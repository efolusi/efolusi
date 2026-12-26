'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import TurnstileWidget from './TurnstileWidget.jsx';
import { postWithTurnstile, turnstileMessage } from '../lib/turnstile-client.js';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/* The newsletter row of the contact page. While the newsletter is closed (the server says so) the field and the
   button are drawn disabled, as approved, under a "Coming soon" badge. Once it opens they post to /api/newsletter
   with the Turnstile token and answer in one status line. */
export default function NewsletterForm({ d, lang, open = false, siteKey = null, icons }) {
  const f = d.forms;
  const widget = useRef(null);
  const [status, setStatus] = useState({ type: '', text: '' });
  const key = typeof siteKey === 'string' && siteKey ? siteKey : null;

  if (!open) {
    return (
      <form className="news">
        <label className="field news-field"><span className="hint">{d.newsLabel}</span><input type="email" disabled placeholder="email@example.com" aria-label={d.newsLabel} /></label>
        <button type="button" disabled className="btn btn-secondary news-btn">{d.subscribe}</button>
      </form>
    );
  }

  const onSubmit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get('email') || '').trim();
    if (!EMAIL.test(email)) {
      // Rendered before focus moves, so a screen reader reads the field with its invalid state and message.
      // A new `attempt` replaces the text node, so the same words are announced again.
      flushSync(() => setStatus((last) => ({ type: 'err', text: f.badEmail, invalid: true, attempt: (last.attempt || 0) + 1 })));
      form.elements.email.focus();
      return;
    }
    setStatus({ type: 'sending', text: f.sending });
    postWithTurnstile({ url: '/api/newsletter', payload: { email, lang }, siteKey: key, widget: widget.current }).then((result) => {
      if (result.ok) {
        setStatus({ type: 'ok', text: f.newsSent });
        form.reset();
      } else if (result.missing) {
        setStatus({ type: 'err', text: f.checkMissing });
      } else {
        const texts = { failed: f.checkFailed, missing: f.checkMissing, unavailable: f.checkDown };
        const text = result.code === 'newsletter_closed' ? f.newsClosed : turnstileMessage(result.code, texts, Boolean(key)) ?? f.newsFailed;
        setStatus({ type: 'err', text });
      }
    });
  };

  return (
    <form className="news" noValidate onSubmit={onSubmit}>
      <label className="field news-field"><span className="hint">{d.newsLabel}</span><input type="email" name="email" autoComplete="email" placeholder="email@example.com" aria-label={d.newsLabel} aria-invalid={status.invalid ? 'true' : undefined} aria-describedby={status.invalid ? 'f-news-status' : undefined} required /></label>
      {key ? (
        <div className="check-slot is-live news-check">
          <TurnstileWidget ref={widget} siteKey={key} action="newsletter" lang={lang} label={f.newsCheckLabel} />
        </div>
      ) : null}
      <button type="submit" className="btn btn-secondary news-btn" disabled={status.type === 'sending'}>{d.subscribe}</button>
      <p id="f-news-status" className={`form-status status${status.type === 'ok' ? ' ok' : status.type === 'err' ? ' err' : ''}`} role="status">
        {status.type === 'sending' ? icons.sending : status.type === 'ok' ? icons.ok : status.type === 'err' ? icons.alert : null}
        {status.text ? <span key={status.attempt}>{status.text}</span> : null}
      </p>
    </form>
  );
}
