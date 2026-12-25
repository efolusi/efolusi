'use client';

import { Fragment, useEffect, useState } from 'react';

/* The live buyback card of the token page: the burned and bought-back EFO and the revenue wallet, read from
   /api/buyback on load and every 30 s. Loading and failed have their own line; a failed refresh keeps the last
   values. The rows are there from the first paint, so nothing below moves when the numbers come. The bars share one
   hue, and the number beside each bar carries the value, so colour is never the only cue.
   The icons come from the server page (`icons`: burned, buyback, revenue, live, loading, failed, link), so this file
   ships none. */
const TOTAL_SUPPLY = 100_000_000_000;

async function readBalances() {
  const res = await fetch('/api/buyback');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export default function BuybackBurn({ t, lang, icons }) {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    const load = () =>
      readBalances()
        .then((b) => alive && setState({ status: 'ready', ...b }))
        .catch(() => alive && setState((s) => (s.status === 'ready' ? s : { status: 'error' })));
    load();
    const timer = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const locale = lang === 'id' ? 'id-ID' : 'en-US';
  const pct = (n) => `${((n / TOTAL_SUPPLY) * 100).toLocaleString(locale, { maximumFractionDigits: 2 })}%`;
  const amount = (n) => `${n.toLocaleString(locale)} EFO`;
  const usdt = (n) => `${n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT`;
  // Until the numbers come, each value reads "…" and its bar is empty.
  const ready = state.status === 'ready';
  const rows = [
    { key: 'burned', label: t.bbBurned, value: state.burned, show: amount, share: true },
    { key: 'buyback', label: t.bbBuyback, value: state.buyback, show: amount, share: true },
    { key: 'revenue', label: t.bbRevenue, value: state.revenue, show: usdt, share: false }
  ];
  const scale = ready ? Math.max(1, ...rows.map((r) => r.value)) : 1;

  return (
    <div className="card bb sec-body">
      {/* Only the numbers and the status line change, so only they are announced; the wallets stay still. */}
      <div aria-live="polite">
        <ul className="meters">
          {rows.map((r) => (
            <li className="meter" key={r.key}>
              <div className="meter-head">
                <span className="row-8 meter-label">{icons[r.key]}{r.label}</span>
                <span className="meter-val">
                  {ready ? r.show(r.value) : '\u2026'}
                  {ready && r.share ? <> <span className="meter-sub">{`· ${pct(r.value)} ${t.bbOfSupply}`}</span></> : null}
                </span>
              </div>
              <div className="meter-track" aria-hidden="true"><i style={{ '--w': ready ? `${Math.max(1.5, (r.value / scale) * 100).toFixed(2)}%` : '0%' }} /></div>
            </li>
          ))}
        </ul>
        {state.status === 'loading' ? <p className="bb-note">{icons.loading}{t.bbLoading}</p> : null}
        {state.status === 'error' ? <p className="bb-note err">{icons.failed}{t.bbError}</p> : null}
        {ready ? <p className="bb-note ok">{icons.live}{t.bbUpdated}</p> : null}
      </div>
      <dl className="wallets">
        {t.bbWallets.map(([label, addr]) => (
          <Fragment key={addr}>
            <dt>{label}</dt>
            <dd><a className="mono" href={`https://bscscan.com/address/${addr}`} target="_blank" rel="noopener noreferrer">{addr}{icons.link}</a></dd>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}
