/* The two settings the contact and privacy pages show, fixed at build time so both pages are prerendered:

   - EFOLUSI_TURNSTILE_SITE_KEY: the public site key of the Turnstile widget, or empty while the server check is off.
     The widget is shown only with a key, so the page never shows a widget without the check behind it.
   - EFOLUSI_NEWSLETTER_OPEN: 'true' while the newsletter route can work, else 'false'.

   Both are public answers, never secrets. The deploy works them out before the build from the same functions the
   routes read (scripts/page-settings.mjs: publicSiteKey and newsletterOpen over the Worker's settings), and the build
   gets only the two answers. next.config.mjs checks them and writes them into the build; after the deploy,
   scripts/check-forms.mjs checks that the live routes agree with what the page shows. */
export const SITE_KEY = 'EFOLUSI_TURNSTILE_SITE_KEY';
export const NEWSLETTER_OPEN = 'EFOLUSI_NEWSLETTER_OPEN';

/** The two values for next.config.mjs `env`, checked. An unset value means off. Throws on anything else, so a wrong
    value stops the build instead of reaching a page. */
export function pageSettings(env) {
  const siteKey = String(env[SITE_KEY] ?? '').trim();
  if (siteKey && !/^[0-9A-Za-z_-]{1,128}$/.test(siteKey)) throw new Error(`${SITE_KEY} is not a Turnstile site key`);
  const open = String(env[NEWSLETTER_OPEN] ?? '').trim() || 'false';
  if (open !== 'true' && open !== 'false') throw new Error(`${NEWSLETTER_OPEN} must be true or false`);
  return { [SITE_KEY]: siteKey, [NEWSLETTER_OPEN]: open };
}

/** The site key the contact page shows a widget for, or null. Next writes the build's value in place of process.env. */
export function shownSiteKey() {
  return process.env.EFOLUSI_TURNSTILE_SITE_KEY || null;
}

/** Whether the contact page shows the newsletter form and the privacy notice its open text. */
export function shownNewsletterOpen() {
  return process.env.EFOLUSI_NEWSLETTER_OPEN === 'true';
}
