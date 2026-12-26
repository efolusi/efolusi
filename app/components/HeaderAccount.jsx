'use client';

import { useEffect, useState } from 'react';

import { getDictionary } from '../dictionaries/config.js';

/* The header's sign-in button on the careers apply pages. It renders as Sign in (the same link as everywhere else)
   and, once /api/careers/me says the visitor is signed in, shows the account instead: the name (or "Account") and a
   sign-out button that ends the efolusi.com session. One request per page, shared by the header and the menu. */
let me = null;
const readMe = () => {
  me ??= fetch('/api/careers/me', { headers: { accept: 'application/json' }, credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : { signedIn: false }))
    .catch(() => ({ signedIn: false }));
  return me;
};

export default function HeaderAccount({ lang, href, signInLabel, className, icon = null }) {
  const d = getDictionary(lang).careersApply;
  const [account, setAccount] = useState(null);

  useEffect(() => {
    let live = true;
    me = null;
    readMe().then((m) => { if (live && m?.signedIn) setAccount(m); });
    return () => { live = false; };
  }, []);

  if (!account) return <a className={className} href={href} rel="noopener">{icon}{signInLabel}</a>;
  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    window.location.reload();
  };
  return (
    <span className="head-account">
      <span className="t-small">{account.name?.trim() || d.account}</span>
      <button className={className} type="button" onClick={signOut}>{d.signOut}</button>
    </span>
  );
}
