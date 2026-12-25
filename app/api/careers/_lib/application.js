/* The form fields of an application, parsed once at the edge. Name and email are not form fields: they come
   from the Efolusi ID session, never from the body. */
const ROLE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PHONE = /^[0-9+()\-\s]{1,20}$/;

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function httpsLink(value) {
  if (value.length > 300) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname ? url.href : null;
  } catch {
    return null;
  }
}

export function parseApplication(body) {
  const role = typeof body?.role === 'string' ? body.role : '';
  if (!ROLE.test(role) || role.length > 80) return { ok: false, code: 'bad_role' };
  const answer = text(body.answer);
  if (answer.length < 20 || answer.length > 1000) return { ok: false, code: 'answer_length' };
  const phone = text(body.phone);
  if (phone && !PHONE.test(phone)) return { ok: false, code: 'bad_phone' };
  const linkText = text(body.link);
  const link = linkText ? httpsLink(linkText) : null;
  if (linkText && !link) return { ok: false, code: 'bad_link' };
  // The language of the page it was sent from, for the confirmation email; en unless it is exactly id.
  const lang = body.lang === 'id' ? 'id' : 'en';
  return { ok: true, value: { role, answer, phone: phone || null, link: linkText ? linkText : null, lang } };
}

/* One application per role among rows in state `received`; a withdrawn or deleted one does not count. */
export function applyDecision({ roleOpen, received }) {
  if (!roleOpen) return { ok: false, code: 'role_closed' };
  if (received) return { ok: false, code: 'already_applied', appliedAt: received.created_at };
  return { ok: true };
}
