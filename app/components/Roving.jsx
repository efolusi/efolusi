'use client';

/* A list of links that the arrow keys walk: ArrowDown and ArrowUp move focus to the next or previous link, Home and
   End to the first and last. Tab still moves through every link as before; the keys are a shortcut on top, for the
   "On this page" lists, "Other legal documents" and the open roles. Links that are hidden (a closed subsection
   list) are skipped. */
export const ROVING_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

export function nextIndex(key, at, count) {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return Math.max(0, Math.min(count - 1, at + (key === 'ArrowDown' ? 1 : -1)));
}

export function onRovingKey(event) {
  if (!ROVING_KEYS.includes(event.key)) return;
  const links = [...event.currentTarget.querySelectorAll('a')].filter((a) => a.getClientRects().length > 0);
  const at = links.indexOf(document.activeElement);
  if (at < 0) return;
  event.preventDefault();
  links[nextIndex(event.key, at, links.length)].focus();
}

export default function Roving({ as: Tag = 'div', className, children, ...rest }) {
  return (
    <Tag className={className} onKeyDown={onRovingKey} {...rest}>
      {children}
    </Tag>
  );
}
