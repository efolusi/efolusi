'use client';

import { useEffect, useState } from 'react';

import { EMAIL, call, dayOf, loginHref, readMe } from '../lib/careers-apply-client.js';

/* My applications (plan point 3): role, date and state of each application of the signed-in account, with withdraw
   (the CV is deleted at once, the row kept 30 days) and delete (after a confirm, the row and the CV removed). */
export default function MyApplications({ d, lang, roleTitles }) {
  const [me, setMe] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    setMounted(true);
    readMe().then(setMe, () => setFailed(true));
  }, []);

  if (failed) return <p className="form-status status err" role="status">{d.failed}</p>;
  // As on the apply page: the served page has no loading line, which nothing would replace without JavaScript.
  if (!me) {
    return mounted ? <p className="t-small" role="status">{d.loading}</p> : (
      <noscript><p className="t-small">{d.mineNoScript} <a href={`mailto:${EMAIL}`}>{EMAIL}</a></p></noscript>
    );
  }
  if (!me.signedIn) {
    return (
      <>
        <p className="t-body">{d.mineSignin}</p>
        <div className="actions mt-16"><a className="btn btn-primary" href={loginHref(lang, { next: 'applications' })}>{d.signinCta}</a></div>
      </>
    );
  }

  const act = async (action, id) => {
    if (action === 'delete' && !window.confirm(d.removeConfirm)) return;
    setBusy(id);
    const result = await call('/api/careers/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, id })
    });
    setBusy(null);
    if (!result.ok) {
      setStatus({ type: 'err', text: d.failed });
      return;
    }
    setMe((m) => ({
      ...m,
      applications: action === 'delete' ? m.applications.filter((a) => a.id !== id) : m.applications.map((a) => (a.id === id ? { ...a, state: 'withdrawn' } : a))
    }));
    setStatus({ type: 'ok', text: action === 'delete' ? d.removed : d.withdrawn });
  };

  const apps = me.applications ?? [];
  return (
    <>
      {apps.length === 0 ? (
        <p className="t-body">{d.none}</p>
      ) : (
        <ul className="apps" role="list">
          {apps.map((a) => (
            <li className="card mt-16" key={a.id}>
              <h2 className="t-h4">{roleTitles[a.role] ?? a.role}</h2>
              <p className="t-small mt-8">{d.sent}: {dayOf(lang, a.createdAt)} · {d.state}: {d.states[a.state] ?? a.state}</p>
              <div className="actions mt-16">
                {a.state === 'received' ? (
                  <button className="btn btn-secondary" type="button" disabled={busy === a.id} onClick={() => act('withdraw', a.id)}>{d.withdraw}</button>
                ) : null}
                <button className="btn btn-secondary" type="button" disabled={busy === a.id} onClick={() => act('delete', a.id)}>{d.remove}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className={`form-status status${status.type === 'ok' ? ' ok' : status.type === 'err' ? ' err' : ''}`} role="status">{status.text}</p>
    </>
  );
}
