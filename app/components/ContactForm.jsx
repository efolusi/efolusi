'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import TurnstileWidget from './TurnstileWidget.jsx';
import { postWithTurnstile, turnstileMessage } from '../lib/turnstile-client.js';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/* The contact form of the contact page. It posts to /api/contact with the Turnstile token, as the form on the old
   home page did. States (app/site.css, drawn on the approved state sheet): a field that is empty or not an email
   is marked invalid with its message under it and the first one takes focus. One status line that a screen reader
   hears says how many fields need attention, then sending, sent or failed; an error in it is an alert, read at once,
   and the line around it is quiet then, so it is read once. The security check shows only while the server checks: the page passes
   the site key it read on the server, or null while the check is off. `icons` are the server-rendered glyphs. */
export default function ContactForm({ d, lang, siteKey = null, icons }) {
  const f = d.forms;
  const widget = useRef(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', text: '' });
  const key = typeof siteKey === 'string' && siteKey ? siteKey : null;

  const onSubmit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name) => String(data.get(name) || '').trim();
    const found = {};
    if (!value('name')) found.name = f.need.name;
    if (!value('email')) found.email = f.need.email;
    else if (!EMAIL.test(value('email'))) found.email = f.badEmail;
    if (!value('message')) found.message = f.need.message;
    const first = ['name', 'email', 'message'].find((name) => found[name]);
    // Rendered before focus moves, so a screen reader reads the field with its invalid state and message.
    flushSync(() => setErrors(found));
    if (first) {
      // The status line says how many, because a field that already has focus gets no new focus to be read by.
      const count = Object.keys(found).length;
      const text = count === 1 ? f.fixOne : f.fixMany.replace('{n}', count);
      // A new `attempt` replaces the text node, so the same words are announced again.
      setStatus((last) => ({ type: 'err', text, attempt: (last.attempt || 0) + 1 }));
      form.elements[first].focus();
      return;
    }
    setStatus({ type: 'sending', text: f.sending });
    postWithTurnstile({
      url: '/api/contact',
      payload: { name: value('name'), email: value('email'), message: value('message'), company: value('company') },
      siteKey: key,
      widget: widget.current
    }).then((result) => {
      if (result.ok) {
        setStatus({ type: 'ok', text: f.sent });
        form.reset();
      } else if (result.missing) {
        setStatus({ type: 'err', text: f.checkMissing });
      } else {
        const texts = { failed: f.checkFailed, missing: f.checkMissing, unavailable: f.checkDown };
        setStatus({ type: 'err', text: turnstileMessage(result.code, texts, Boolean(key)) ?? (result.code === 'contact_closed' ? f.closed : f.failed) });
      }
    });
  };

  const field = (name, label, control, hint = null) => {
    const describedBy = [hint ? `f-${name}-h` : null, errors[name] ? `f-${name}-e` : null].filter(Boolean).join(' ') || undefined;
    return (
      <div className="field">
        <label htmlFor={`f-${name}`}>{label}</label>
        {control({ id: `f-${name}`, name, 'aria-invalid': errors[name] ? 'true' : undefined, 'aria-describedby': describedBy, required: true })}
        {hint ? <span className="hint" id={`f-${name}-h`}>{hint}</span> : null}
        {errors[name] ? <span className="error" id={`f-${name}-e`}>{icons.alert}{errors[name]}</span> : null}
      </div>
    );
  };

  return (
    <form action="/api/contact" method="post" className="form mt-24" noValidate onSubmit={onSubmit}>
      {field('name', d.name, (p) => <input {...p} autoComplete="name" />)}
      {field('email', d.email, (p) => <input {...p} type="email" autoComplete="email" />, d.emailHint)}
      {field('message', d.message, (p) => <textarea {...p} />)}
      <div className="hp" aria-hidden="true">
        <label htmlFor="f-company">Company</label>
        <input id="f-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {key ? (
        <div className="check-slot is-live">
          <TurnstileWidget ref={widget} siteKey={key} action="contact" lang={lang} label={f.checkLabel} />
        </div>
      ) : null}
      <div className="actions">
        <button className="btn btn-primary" type="submit" disabled={status.type === 'sending'}>{icons.send}{d.send}</button>
        {/* In a paragraph, so a phone gives it the 44 px of every link that stands alone (app/site.css). */}
        <p><a className="link t-small" href={`/${lang}/privacy#website`}>{d.privacy}</a></p>
      </div>
      <p className={`form-status status${status.type === 'ok' ? ' ok' : status.type === 'err' ? ' err' : ''}`} role="status" aria-live={status.type === 'err' ? 'off' : undefined}>
        {status.type === 'sending' ? icons.sending : status.type === 'ok' ? icons.ok : status.type === 'err' ? icons.alert : null}
        {status.text ? <span key={`${status.type}${status.attempt ?? ''}`} role={status.type === 'err' ? 'alert' : undefined}>{status.text}</span> : null}
      </p>
    </form>
  );
}
