import { defaultLocale, isLocale } from '../../dictionaries/config.js';

/* The newsletter, subscribed through Brevo's double opt-in endpoint (EF79, EF118).

   POST https://api.brevo.com/v3/contacts/doubleOptinConfirmation
   Body: email, includeListIds (list ids), templateId (the double opt-in template),
   redirectionUrl (where the person lands after the link in the mail). All four are required.
   The call takes one template and has no language field, so the site keeps one template per language (id and en)
   and sends the one that matches the language of the page the person subscribed from (EF118).
   Source: https://developers.brevo.com/reference/createdoicontact (read 2026-12-03).
   Answer: 201 with `{}` when the confirmation mail is on its way, 400 with `{ code, message }` otherwise.
   Each template must hold the tag {{ params.DOIurl }}: it is the confirmation link and it ends at redirectionUrl.

   Four settings open the route: the list, the Indonesian template, the English template and the redirect address.
   Until all four are valid the route stays closed and the home page shows one sentence instead of the form; both
   read the same function, `readNewsletterConfig`, so the form can never be shown for a route that cannot work.
   Names of settings may reach a log, values never. */

const DOI_URL = 'https://api.brevo.com/v3/contacts/doubleOptinConfirmation';

export const NEWSLETTER_SETTINGS = {
  list: 'BREVO_NEWSLETTER_LIST_ID',
  templateId: 'BREVO_NEWSLETTER_TEMPLATE_ID_ID',
  templateEn: 'BREVO_NEWSLETTER_TEMPLATE_ID_EN',
  redirect: 'BREVO_NEWSLETTER_REDIRECT_URL'
};

function setting(env, name) {
  return String(env[name] ?? '').trim();
}

/* A Brevo id: digits only, above zero, a safe integer. */
function brevoId(raw) {
  if (!/^[0-9]{1,15}$/.test(raw)) return null;
  const value = Number(raw);
  return value > 0 ? value : null;
}

/* The redirect setting is the address of the confirmed page without its language, in production
   https://efolusi.com/newsletter/confirmed; `confirmedAddress` puts the language of the subscription in front of the
   path. It must be an https address on the site's own host (the host of EFOLUSI_EXTERNAL_ORIGIN), without credentials
   and without a language of its own: a setting that points elsewhere would send people to another site after the mail
   link, and one that names a language would clash with the one the person subscribed in. */
function redirectAddress(raw, env) {
  let target;
  let site;
  try {
    target = new URL(raw);
    site = new URL(setting(env, 'EFOLUSI_EXTERNAL_ORIGIN'));
  } catch {
    return null;
  }
  if (target.protocol !== 'https:' || target.username || target.password || target.hash) return null;
  if (target.pathname.split('/').some((part) => isLocale(part))) return null;
  return target.host === site.host ? target.href : null;
}

/* What the environment says about the newsletter: `{ open: true, ... }`, or `{ open: false, missing }` where
   `missing` lists the names of the settings that are empty or not valid (never a value). */
export function readNewsletterConfig(env = process.env) {
  const apiKey = setting(env, 'BREVO_API_KEY');
  const listId = brevoId(setting(env, NEWSLETTER_SETTINGS.list));
  const templateId = brevoId(setting(env, NEWSLETTER_SETTINGS.templateId));
  const templateEn = brevoId(setting(env, NEWSLETTER_SETTINGS.templateEn));
  const redirectUrl = redirectAddress(setting(env, NEWSLETTER_SETTINGS.redirect), env);

  const missing = [];
  if (!apiKey) missing.push('BREVO_API_KEY');
  if (!listId) missing.push(NEWSLETTER_SETTINGS.list);
  if (!templateId) missing.push(NEWSLETTER_SETTINGS.templateId);
  if (!templateEn) missing.push(NEWSLETTER_SETTINGS.templateEn);
  if (!redirectUrl) missing.push(NEWSLETTER_SETTINGS.redirect);
  if (missing.length) return { open: false, missing };
  return { open: true, apiKey, listId, templateIds: { id: templateId, en: templateEn }, redirectUrl };
}

/* The language of a subscription: `id` or `en`, and the default language for anything else (a missing value, another
   text, a value that is not text). The language only picks one of two templates the site itself holds; the request
   never carries a template id or an address. */
export function newsletterLanguage(value) {
  return typeof value === 'string' && isLocale(value) ? value : defaultLocale;
}

/* The address Brevo redirects to once the link in the mail is opened: the confirmed page of that language. */
function confirmedAddress(redirectUrl, lang) {
  const target = new URL(redirectUrl);
  target.pathname = `/${lang}${target.pathname === '/' ? '' : target.pathname}`;
  return target.href;
}

/* The one answer the home page reads: is the newsletter open. */
export function newsletterOpen(env = process.env) {
  return readNewsletterConfig(env).open;
}

/* Only a short plain code reaches a log line, whatever Brevo's answer carried. */
function safeCode(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : 'no code';
}

/* Brevo answers 400 for an address that is already a contact. The documentation does not say which code it uses,
   so both the code `duplicate_parameter` and a message that says "already exist" count as "known". This is the
   one assumption in the flow: the first real subscription of a known address confirms it (gaps row EF111). */
function isKnownContact(status, data) {
  if (status !== 400 || data === null || typeof data !== 'object') return false;
  return data.code === 'duplicate_parameter' || (typeof data.message === 'string' && /already\s+exist/i.test(data.message));
}

/* Asks Brevo to send the confirmation mail. Resolves
   - `{ ok: true, outcome: 'sent' }`: Brevo took it (201);
   - `{ ok: true, outcome: 'known' }`: the address is already a contact; the caller answers exactly as for 'sent';
   - `{ ok: false, kind: 'refused', status, code }`: Brevo answered with another status;
   - `{ ok: false, kind: 'timeout' }` or `{ ok: false, kind: 'exception', name }`: no answer came.
   It never throws and never returns the address, the key or Brevo's message. */
export async function requestDoubleOptIn({ email, config, lang, fetchImpl = fetch, timeoutMs = 8000 }) {
  const language = newsletterLanguage(lang);
  let response;
  try {
    response = await fetchImpl(DOI_URL, {
      method: 'POST',
      headers: {
        'api-key': config.apiKey,
        'content-type': 'application/json',
        accept: 'application/json'
      },
      body: JSON.stringify({
        email,
        includeListIds: [config.listId],
        templateId: config.templateIds[language],
        redirectionUrl: confirmedAddress(config.redirectUrl, language)
      }),
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return { ok: false, kind: 'timeout' };
    return { ok: false, kind: 'exception', name: error instanceof Error ? error.name : 'error' };
  }

  if (response.ok) return { ok: true, outcome: 'sent' };

  const data = await response.json().catch(() => null);
  if (isKnownContact(response.status, data)) return { ok: true, outcome: 'known' };
  return { ok: false, kind: 'refused', status: response.status, code: safeCode(data?.code) };
}
