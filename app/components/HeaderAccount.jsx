'use client';

import { Component, Suspense, lazy, useEffect, useState } from 'react';

import { getDictionary } from '../dictionaries/config.js';

/* The menu comes with Meridian's DropdownMenu, so only a signed-in visitor loads it. */
const AccountMenu = lazy(() => import('./AccountMenu.jsx'));
/* The menu's chunk can fail to load (a deploy replaced it). Without this the error would unmount the whole page,
   with the answers typed in the form. */
class MenuBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
/* A longer name would push the header's buttons, so the box says "Account" and the menu holds the full name. */
const NAME_MAX = 20;

/* The header's sign-in button on the careers apply pages. It renders as Sign in (the same link as everywhere else)
   and, once /api/careers/me says the visitor is signed in, shows the account instead: a button with the name (or
   "Account") that opens a menu with Sign out, which ends the efolusi.com session. One request per page, shared by the header and the menu. */
let me = null;
const readMe = () => {
  me ??= fetch('/api/careers/me', { headers: { accept: 'application/json' }, credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : { signedIn: false }))
    .catch(() => ({ signedIn: false }));
  return me;
};

export default function HeaderAccount({ lang, href, signInLabel, className, icon = null, accountIcons }) {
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
  const name = account.name?.trim() ?? '';
  const label = name && name.length <= NAME_MAX ? name : d.account;
  const plainSignOut = <button className={className} type="button" onClick={signOut}>{accountIcons?.out}{d.signOut}</button>;
  return (
    <MenuBoundary fallback={plainSignOut}>
      <Suspense fallback={<button className={className} type="button" disabled>{label}</button>}>
        <AccountMenu className={className} label={label} name={name} email={account.email} signOutLabel={d.signOut} onSignOut={signOut} icons={accountIcons} />
      </Suspense>
    </MenuBoundary>
  );
}
