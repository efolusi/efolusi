'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { loadTurnstile, widgetSize, widgetTheme } from '../lib/turnstile-client.js';

/* One Turnstile widget for one form. The parent reads the token and resets the widget through the
   ref: `token()` is '' until the visitor passes, `reset()` clears it and starts a new challenge.
   A token works once, so the parent resets after every request. The widget is removed on unmount. */
const TurnstileWidget = forwardRef(function TurnstileWidget({ siteKey, action, lang, label }, ref) {
  const hostRef = useRef(null);
  const widgetId = useRef(null);
  const token = useRef('');

  useImperativeHandle(
    ref,
    () => ({
      token: () => token.current,
      reset() {
        token.current = '';
        if (widgetId.current !== null) window.turnstile?.reset(widgetId.current);
      }
    }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    // Measured before the script loads: the flexible widget needs 300px, and a narrower host takes the
    // compact one. The CSS reserves the matching height by the same 300px line (globals.css).
    // Measured once: a box that later shrinks below 300px (a phone turned) keeps the flexible size.
    const size = widgetSize(hostRef.current.clientWidth).size;
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !hostRef.current) return;
        widgetId.current = turnstile.render(hostRef.current, {
          sitekey: siteKey,
          action,
          theme: widgetTheme(),
          language: lang,
          size,
          callback: (value) => {
            token.current = value;
          },
          'expired-callback': () => {
            token.current = '';
          },
          'error-callback': () => {
            token.current = '';
          }
        });
      })
      .catch(() => {
        // The script did not load: no token will come, and the form says so when it is submitted.
      });
    return () => {
      cancelled = true;
      if (widgetId.current !== null) {
        window.turnstile?.remove(widgetId.current);
        widgetId.current = null;
      }
      token.current = '';
    };
  }, [siteKey, action, lang]);

  return (
    <div className="turnstile" role="group" aria-label={label}>
      <div ref={hostRef} />
    </div>
  );
});

export default TurnstileWidget;
