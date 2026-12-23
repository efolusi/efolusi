// After a deploy: the prerendered contact page and the two form routes agree.
//
// The contact page shows the build's answers (app/lib/page-settings.mjs): a Turnstile widget or none, the newsletter
// form or the closed one. The routes read the Worker's own settings per request. Both come from the same secrets, but
// the deploy uploads secrets additively: a secret still on the Worker that the deploy did not have would switch a
// route's check on behind a page that shows no widget, and every message would be refused. This reads the page, then
// sends each route one empty request that stops before any mail is sent, and fails when an answer does not fit the
// page. It sends no address and no message.
// With RELEASE_SHA set (after a deploy) the page must come from that release, and the whole check is made again when
// it does not pass: for a short time after a deploy some requests still reach the version before it.
// Usage: [RELEASE_SHA=<40 hex>] node scripts/check-forms.mjs <origin>   (the live site after a deploy; a local preview
// with the same settings)
import { pathToFileURL } from 'node:url';

import { markerOf } from './live-check.mjs';

/** What the contact page shows: the widget, and the newsletter form that can be sent. */
export function shownOnPage(html) {
  return { widget: /<div class="turnstile"/.test(html), newsletter: /<form class="news" novalidate=""/i.test(html) };
}

/** The answer each route must give to an empty request, for what the page shows. */
export function expectedAnswers({ widget, newsletter }) {
  const gate = widget ? { status: 403, code: 'turnstile_failed' } : { status: 400 };
  return { contact: gate, newsletter: newsletter ? gate : { status: 503, code: 'newsletter_closed' } };
}

/** The problem with one route's answer, or null. */
export function answerProblem(route, want, status, body) {
  if (status !== want.status) return `${route}: status ${status}, expected ${want.status} for what the contact page shows`;
  if (want.code && body?.code !== want.code) return `${route}: code ${body?.code ?? 'none'}, expected ${want.code}`;
  return null;
}

async function probe(origin, route, fetchImpl) {
  const res = await fetchImpl(`${origin}/api/${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000)
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

/** One pass: the problems found, empty when the routes fit the page. A route at its rate limit is asked once more
    after the limit's minute. */
async function oneCheck({ origin, release, fetchImpl, sleep }) {
  const page = await fetchImpl(`${origin}/en/contact`, { redirect: 'manual', headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(15_000) });
  if (page.status !== 200) return [`/en/contact: status ${page.status}, expected 200`];
  const html = await page.text();
  if (release && markerOf(html) !== release) return [`/en/contact: answered by release ${markerOf(html) ?? 'unknown (no marker)'}, expected ${release}`];
  const want = expectedAnswers(shownOnPage(html));
  const problems = [];
  for (const route of ['contact', 'newsletter']) {
    let answer = await probe(origin, route, fetchImpl);
    if (answer.status === 429) {
      await sleep(61_000);
      answer = await probe(origin, route, fetchImpl);
    }
    const problem = answerProblem(route, want[route], answer.status, answer.body);
    if (problem) problems.push(problem);
  }
  return problems;
}

/** Resolves to the list of problems of the last pass; empty when the routes fit the page. With `release` a pass that
    fails is made again, at most `attempts` times, `pauseMs` apart. */
export async function checkForms({ origin, release = null, fetchImpl = fetch, attempts = 6, pauseMs = 10_000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  let problems = [];
  for (let attempt = 1; attempt <= (release ? attempts : 1); attempt += 1) {
    problems = await oneCheck({ origin, release, fetchImpl, sleep });
    if (!problems.length) return problems;
    if (attempt < attempts && release) await sleep(pauseMs);
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const origin = process.argv[2] ?? '';
  const release = process.env.RELEASE_SHA || null;
  if (!/^https?:\/\/[a-z0-9.-]+(:\d+)?$/.test(origin) || (release && !/^[0-9a-f]{40}$/.test(release))) {
    console.error('usage: [RELEASE_SHA=<40 hex>] node scripts/check-forms.mjs <origin>, such as https://efolusi.com');
    process.exit(2);
  }
  const problems = await checkForms({ origin, release });
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`The contact page of ${origin} and its two form routes agree.`);
}
