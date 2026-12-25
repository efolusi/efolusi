import { getDictionary } from '../../../dictionaries/config.js';
import { parseSender } from '../../contact/route.js';

const SITE = 'https://efolusi.com';

/* The applicant's confirmation, in the language of the page they applied on: the role's title, the day and a link
   to My applications under that language. No CV and no answer text. A failed send is logged by status only and
   does not undo the application. */
export async function sendConfirmation({ to, role, date, lang }, env, fetchImpl = fetch) {
  const apiKey = String(env.BREVO_API_KEY || '').trim();
  const from = String(env.EMAIL_FROM || '').trim();
  if (!apiKey || !from) {
    console.error('Careers confirmation not sent: not configured');
    return;
  }
  const language = lang === 'id' ? 'id' : 'en';
  const dict = getDictionary(language);
  const d = dict.careersApply;
  const title = dict.careers.openings[role]?.title ?? role;
  const day = new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(date));
  const values = { role: title, date: day, link: `${SITE}/${language}/careers/applications` };
  const response = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: parseSender(from),
      to: [{ email: to }],
      subject: d.mailSubject,
      textContent: d.mailBody.replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m)
    })
  });
  if (!response.ok) console.error(`Careers confirmation not sent: status ${response.status}`);
}
