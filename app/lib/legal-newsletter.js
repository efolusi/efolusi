/* The privacy notice in the state of the newsletter (EF114).

   The notice names the newsletter in three places: the efolusi.com list, the service providers and the retention
   list. The strings in the dictionary hold the tokens {newsletter.website}, {newsletter.brevo} and
   {newsletter.retention}, and `doc.newsletter.closed` / `doc.newsletter.open` hold the two texts. The privacy page
   asks `newsletterOpen()` (app/api/_lib/newsletter.js, the function the home page form and the route read) and
   passes the answer here, so the notice says what is true: the closed text while no one can sign up, the open
   text from the day the form works. An empty text drops its list item. */

const TOKEN = /\{newsletter\.([a-z]+)\}/g;

function resolve(value, texts) {
  if (typeof value === 'string') {
    return value.replace(TOKEN, (_, key) => {
      if (typeof texts[key] !== 'string') throw new Error(`The privacy notice has no newsletter text named "${key}"`);
      return texts[key];
    });
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => resolve(item, texts))
      .filter((item) => item !== '');
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolve(item, texts)]));
  }
  return value;
}

/* The document with the newsletter text for `open` (true or false) in place of the tokens. */
export function withNewsletter(doc, open) {
  const { newsletter, ...rest } = doc;
  return resolve(rest, newsletter[open === true ? 'open' : 'closed']);
}
