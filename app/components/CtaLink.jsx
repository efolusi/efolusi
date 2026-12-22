'use client';

import { Button } from '@efolusi/meridian';

/* The site's call-to-action link: Meridian's xl pill button as a link (52 px, the hero size), drawn by Meridian's Button
   (2.7.0: `href` and `asChild`), so the button classes and the arrow bubble are Meridian's and this file writes none.
   `primary` is the copper button, `secondary` the outlined one, `band` the cream button for the cream band and the dark band.
   `primary` and `band` end in the arrow bubble (`iconBubble`); `secondary` has none.
   `disabled` and `loading` are Button's: aria-disabled, out of the tab order, the click swallowed. */
export default function CtaLink({ variant = 'primary', bubble = variant !== 'secondary', disabled, loading, children, ...rest }) {
  return (
    <Button asChild variant={variant} size="xl" shape="pill" iconBubble={bubble ? 'arrow-up-right' : undefined} disabled={disabled} loading={loading}>
      <a {...rest}>{children}</a>
    </Button>
  );
}
