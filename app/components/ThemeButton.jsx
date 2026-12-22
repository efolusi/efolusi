'use client';

import { applyTheme, readThemePreference, resolveTheme, swapTheme, writeThemePreference } from '@efolusi/meridian/theme';

/* Swaps light and dark with Meridian's own theme functions, so the choice is stored where themeInitScript()
   reads it on the next page. The swap runs with every transition off for one frame (swapTheme). The moon and the
   sun are both in the markup; app/chrome.css shows the one that fits the theme. */
export default function ThemeButton({ className, label, children }) {
  const onClick = () =>
    swapTheme(() => {
      const now = document.documentElement.getAttribute('data-theme') ?? resolveTheme(readThemePreference());
      const next = now === 'dark' ? 'light' : 'dark';
      writeThemePreference(next);
      applyTheme(next);
    });
  return (
    <button className={className} type="button" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}
