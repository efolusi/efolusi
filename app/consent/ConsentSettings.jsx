'use client';

import { openConsent } from './consent.js';
import { CONSENT_COPY } from './copy.js';

/* "Cookie settings" in the footer: opens the consent bar again, so a choice can be changed at any time. */
export default function ConsentSettings({ lang, className = '' }) {
  const t = CONSENT_COPY[lang] ?? CONSENT_COPY.en;
  return (
    <button className={`consent-open ${className}`.trim()} type="button" onClick={(event) => openConsent(event.currentTarget)}>
      {t.settings}
    </button>
  );
}
