'use client';

import { useEffect, useRef, useState } from 'react';

import { FileDrop } from '@efolusi/meridian/files/FileDrop.js';
import '@efolusi/meridian/files/FileDrop.css';

import TurnstileWidget from './TurnstileWidget.jsx';
import { TURNSTILE_HEADER } from '../lib/turnstile-client.js';
import { CV_MAX_BYTES, call, dayOf, fill, loginHref, readMe } from '../lib/careers-apply-client.js';

const VERIFY = 'https://my.efolusi.com';
const EMAIL = 'hi@efolusi.com';

/* Calls `then` once if `el` is not on screen. Without IntersectionObserver the field counts as in view. */
function whenOutOfView(el, then) {
  if (!el || typeof IntersectionObserver !== 'function') return;
  const io = new IntersectionObserver(([entry]) => {
    io.disconnect();
    if (!entry.isIntersecting) then();
  });
  io.observe(el.querySelector('.ef-filedrop') ?? el);
}

/* The apply form of one role (plan point 2). It asks /api/careers/me who is signed in, then shows one of: signed
   out (sign-in link), unverified email, already applied, or the form (with a note after a withdraw). Sending posts
   the CV alone as the raw body, then the fields with the key it got back. Every refusal shows its message in the
   status line and keeps every field. */
export default function ApplyForm({ d, lang, role, roleTitle, siteKey = null }) {
  const widget = useRef(null);
  const sentHeading = useRef(null);
  const cvDrop = useRef(null);
  const [file, setFile] = useState(null);
  const [me, setMe] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [signinFailed, setSigninFailed] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sent, setSent] = useState(false);
  const key = typeof siteKey === 'string' && siteKey ? siteKey : null;

  useEffect(() => {
    setMounted(true);
    setSigninFailed(new URLSearchParams(window.location.search).get('signin') === 'failed');
    readMe().then(setMe, () => setLoadFailed(true));
  }, []);

  // After sending, focus goes to the success heading, so a keyboard or screen reader user lands on the result.
  useEffect(() => {
    if (sent) sentHeading.current?.focus();
  }, [sent]);

  const privacy = (
    <section className="privacy-note mt-32" aria-labelledby="privacy-h">
      <h2 className="t-h4" id="privacy-h">{d.privacyTitle}</h2>
      <p className="t-small mt-8"><b>{d.privacy[0]}</b> {d.privacy[1]}</p>
    </section>
  );

  /* Every state in one frame: the lead (gone once sent), the state, one live region that is in the page from the
     start and only gets its text later, so screen readers announce it, then the privacy text. */
  const frame = (body) => (
    <>
      {/* Until the session is known, and without JavaScript, the lead is the one that asks to sign in. */}
      {sent ? null : <p className="t-lead mt-8">{me?.signedIn ? d.ledeSignedIn : d.lede}</p>}
      {body}
      {/* Once sent, the heading shows the result; the region stays for screen readers only. */}
      <p data-live="" className={sent ? 'sr-only' : `form-status status mt-16${status.type === 'err' ? ' err' : ''}`} role="status">
        {status.text}
        {status.closed ? <> <a href={`/${lang}/careers#roles`}>{d.openRoles}</a></> : null}
      </p>
      {privacy}
    </>
  );

  if (loadFailed) return frame(<p className="form-status status err">{d.failed}</p>);
  // The served page has no loading line: without JavaScript nothing would ever replace it.
  if (!me) {
    return frame(mounted ? <p className="t-small">{d.loading}</p> : (
      <noscript><p className="t-small">{d.noScript} <a href={`mailto:${EMAIL}`}>{EMAIL}</a></p></noscript>
    ));
  }

  if (!me.signedIn) {
    return frame(
      <>
        {signinFailed ? (
          <p className="form-status status err">{d.signinFailed} <a href={VERIFY}>{d.verifyCta}</a></p>
        ) : null}
        <h2 className="t-h3">{d.signinTitle}</h2>
        <p className="t-body mt-8">{d.signinBody}</p>
        <div className="actions mt-16"><a className="btn btn-primary" href={loginHref(lang, { role })}>{d.signinCta}</a></div>
      </>
    );
  }

  if (!me.emailVerified) {
    return frame(<p className="form-status status err">{d.unverified} <a href={VERIFY}>{d.verifyCta}</a></p>);
  }

  const mine = `/${lang}/careers/applications`;
  const ofRole = (me.applications ?? []).filter((a) => a.role === role);
  const received = ofRole.find((a) => a.state === 'received');
  if (sent) {
    return frame(
      <div className="mt-24">
        <h2 className="t-h3" tabIndex={-1} ref={sentHeading}>{fill(d.sentTitle, { role: roleTitle })}</h2>
        <p className="t-body mt-8">{d.sentBody}</p>
        <div className="actions mt-16"><a className="btn btn-primary" href={mine}>{d.mineCta}</a></div>
      </div>
    );
  }
  if (received) {
    return frame(
      <>
        <p className="t-body">{fill(d.alreadyApplied, { date: dayOf(lang, received.createdAt) })}</p>
        <div className="actions mt-16"><a className="btn btn-primary" href={mine}>{d.mineCta}</a></div>
      </>
    );
  }

  const MESSAGES = {
    too_large: d.tooLarge, wrong_type: d.wrongType, length_mismatch: d.wrongType, length_required: d.wrongType,
    too_many_requests: d.tooMany, daily_limit: d.dailyLimit, role_closed: d.roleClosed,
    turnstile_failed: d.checkFailed, turnstile_unavailable: d.failed, email_unverified: d.unverified,
    sign_in_required: d.signinFailed
  };
  const CV_ERRORS = new Set(['too_large', 'wrong_type', 'length_mismatch', 'length_required']);
  /* A refusal about the CV is shown once, at the CV field; the line at the button then says only "fix the field
     above", and only while that field is out of view. Any other refusal is shown at the button. */
  const fail = (result) => {
    if (CV_ERRORS.has(result.error)) {
      setErrors({ cv: MESSAGES[result.error] });
      setStatus({ type: '', text: '' });
      whenOutOfView(cvDrop.current, () => setStatus({ type: 'err', text: d.fixAbove }));
      return;
    }
    const text = MESSAGES[result.error] ?? (result.reference ? fill(d.failedRef, { ref: result.reference }) : d.failed);
    setStatus({ type: 'err', text, closed: result.error === 'role_closed' });
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const value = (name) => String(form.elements[name].value || '').trim();
    const found = {};
    const answer = value('answer');
    if (answer.length < 20 || answer.length > 1000) found.answer = d.needAnswer;
    const link = value('link');
    if (link && (!/^https:\/\/[^\s]+$/.test(link) || link.length > 300)) found.link = d.badLink;
    const phone = value('phone');
    if (phone && !/^[0-9+()\-\s]{1,20}$/.test(phone)) found.phone = d.badPhone;
    // A file the drop refused (type or size) keeps its own message.
    if (!file) found.cv = errors.cv ?? d.needCv;
    else if (file.size > CV_MAX_BYTES) found.cv = d.tooLarge;
    else if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) found.cv = d.wrongType;
    setErrors(found);
    const first = ['phone', 'link', 'answer', 'cv'].find((n) => found[n]);
    if (first) {
      // The error shows at its field; focus takes the person there, and the field's description reads it out.
      setStatus({ type: '', text: '' });
      (first === 'cv' ? cvDrop.current : form.elements[first]).focus();
      return;
    }
    const token = widget.current?.token() ?? '';
    if (key && !token) {
      setStatus({ type: 'err', text: d.checkFailed });
      return;
    }
    setStatus({ type: 'sending', text: d.sending });
    const upload = await call('/api/careers/cv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/pdf', ...(token ? { [TURNSTILE_HEADER]: token } : {}) },
      body: file
    });
    widget.current?.reset();
    if (!upload.ok) return fail(upload);
    const applied = await call('/api/careers/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, lang, phone, link, answer, cv: upload.data.cv })
    });
    if (!applied.ok) return fail(applied);
    setStatus({ type: 'ok', text: fill(d.sentTitle, { role: roleTitle }) });
    setSent(true);
  };

  const sending = status.type === 'sending';
  const field = (name, label, control, hint = null) => {
    const describedBy = [hint ? `a-${name}-h` : null, errors[name] ? `a-${name}-e` : null].filter(Boolean).join(' ') || undefined;
    return (
      <div className="field">
        <label htmlFor={`a-${name}`}>{label}</label>
        {control({ id: `a-${name}`, name, 'aria-invalid': errors[name] ? 'true' : undefined, 'aria-describedby': describedBy })}
        {hint ? <span className="hint" id={`a-${name}-h`}>{hint}</span> : null}
        {errors[name] ? <span className="error" id={`a-${name}-e`}>{errors[name]}</span> : null}
      </div>
    );
  };
  /* A value from Efolusi ID is shown, not typed: an input cut a long address off at 390 px (seen 2026-12-26). The
     server takes both from the session, so the form sends neither. */
  const fromId = (name, label, value) => (
    <dl className="field">
      <dt className="field-label">{label}</dt>
      <dd className="readout" id={`a-${name}`}>{value}</dd>
      <dd className="hint">{d.fromId}</dd>
    </dl>
  );
  const kb = (size) => Math.max(1, Math.round(size / 1024));
  const cvField = (
    <div className="field">
      <span className="field-label" id="a-cv-l">{d.cv}</span>
      <div ref={cvDrop} className="cv-drop">
        <FileDrop
          accept="application/pdf,.pdf"
          maxSize={CV_MAX_BYTES}
          multiple={false}
          aria-labelledby="a-cv-l"
          aria-describedby={errors.cv ? 'a-cv-e' : 'a-cv-h'}
          aria-invalid={errors.cv ? 'true' : undefined}
          title={file ? <span>{file.name} · {kb(file.size)} KB</span> : <span>{d.cvPick}</span>}
          hint={<span id="a-cv-h">{file ? d.cvChange : d.cvHint}</span>}
          onFiles={([picked]) => { setFile(picked); setErrors((e) => ({ ...e, cv: undefined })); }}
          onReject={(files, reason) => { setFile(null); setErrors((e) => ({ ...e, cv: reason === 'size' ? d.tooLarge : d.wrongType })); }}
        />
      </div>
      {errors.cv ? <span className="error" id="a-cv-e">{errors.cv}</span> : null}
    </div>
  );

  return frame(
    <>
      {ofRole.some((a) => a.state === 'withdrawn') ? <p className="t-body">{d.reapply}</p> : null}
      <p className="t-small mt-8">{d.next}</p>
      <form className="form mt-24" noValidate onSubmit={onSubmit} aria-busy={sending}>
        <fieldset disabled={sending} className="form-fields">
          {fromId('name', d.name, me.name)}
          {fromId('email', d.email, me.email)}
          {field('phone', d.phone, (p) => <input {...p} type="tel" autoComplete="tel" maxLength={20} />)}
          {field('link', d.link, (p) => <input {...p} type="url" inputMode="url" maxLength={300} />, d.linkHint)}
          {field('answer', d.answer, (p) => <textarea {...p} required maxLength={1000} rows={6} />, d.answerHint)}
          {cvField}
        </fieldset>
        {key ? (
          <div className="check-slot is-live">
            <TurnstileWidget ref={widget} siteKey={key} action="careers" lang={lang} label={d.checkLabel} />
          </div>
        ) : null}
        <div className="actions">
          <button className="btn btn-primary" type="submit" disabled={sending}>{sending ? d.sending : d.send}</button>
        </div>
      </form>
    </>
  );
}
