import { escapeHtml as e, plain, teamGate } from '../../careers/_lib/team.js';
import { careersApplyEnabled } from '../../careers/_lib/switch.js';
import { configured } from '../../careers/_lib/respond.js';
import { getDictionary } from '../../../dictionaries/config.js';
import { OPENINGS } from '../../../lib/careers.mjs';
import { TEAM_CSS } from '../../../lib/team-css.generated.js';

/* The first filter runs in the reviewer's browser, on the bytes it downloads, and only when asked: on the server
   it costs 9 to 43 ms CPU for 1 to 5 MB (measured 2026-12-26), over the 10 ms of Workers Free. It is a warning,
   never a verdict: it cannot see inside compressed streams. The attachment-only download is the protection. */
const FILTER = `const m=['/JavaScript','/JS','/Launch','/EmbeddedFile','/OpenAction'];
document.getElementById('scan').addEventListener('click',async(ev)=>{const out=document.getElementById('scan-out');ev.target.disabled=true;out.textContent='Checking...';
try{const r=await fetch(ev.target.dataset.cv);if(!r.ok)throw new Error(String(r.status));const t=new TextDecoder('latin1').decode(await r.arrayBuffer());
const hit=m.filter((x)=>t.includes(x));out.textContent=hit.length?'Found: '+hit.join(', ')+'. Treat this file as hostile.':'Nothing found by the first filter. This does not mean the file is safe.';}
catch(err){out.textContent='The check failed ('+err.message+').';}finally{ev.target.disabled=false;}});`;

const TITLES = Object.fromEntries(OPENINGS.map(({ slug }) => [slug, getDictionary('en').careers.openings[slug].title]));
const roleTitle = (slug) => TITLES[slug] ?? slug;
const day = (iso) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(iso));
const STATE_NOTE = {
  received: 'Received: the applicant is waiting for an answer.',
  withdrawn: 'Withdrawn: the applicant took it back; the CV is deleted and the record goes after 30 days.'
};
const stateBadge = (state) => `<span class="state state-${state === 'received' ? 'received' : 'other'}">${e(state === 'received' ? 'Received' : state === 'withdrawn' ? 'Withdrawn' : state)}</span>`;

if (TEAM_CSS.includes('</')) throw new Error('team stylesheet must not hold "</"');

function page(title, body, nonce) {
  const headers = {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
  };
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${e(title)}</title><style nonce="${nonce}">${TEAM_CSS}</style></head><body><main>${body}</main></body></html>`, { status: 200, headers });
}

/* GET /api/team/careers (list) and /api/team/careers?id=<id> (one application). */
export async function handleTeamPage(req, deps) {
  if (!careersApplyEnabled(deps.env)) return plain(404, 'Not Found');
  const { response, member } = await teamGate(req, deps);
  if (response) return response;
  if (!configured(deps)) return plain(503, 'Not configured');
  const nonce = crypto.randomUUID().replace(/-/g, '');
  const id = new URL(req.url).searchParams.get('id');

  if (!id) {
    const rows = await deps.store.teamList();
    const list = rows.map((a) => `<tr><td><a href="/api/team/careers?id=${encodeURIComponent(a.id)}">${e(roleTitle(a.role_slug))}</a></td><td data-label="Sent">${e(day(a.created_at))}</td><td data-label="State">${stateBadge(a.state)}</td></tr>`).join('');
    return page('Applications · Efolusi', `<p class="crumb">Efolusi · Careers</p><h1>Applications</h1><div class="card scroll"><table><thead><tr><th scope="col">Role</th><th scope="col">Sent</th><th scope="col">State</th></tr></thead><tbody>${list || '<tr><td colspan="3">No applications.</td></tr>'}</tbody></table></div>`, nonce);
  }

  const a = await deps.store.teamGet(id);
  if (!a) return plain(404, 'Not Found');
  await deps.store.logAccess({ member, applicationId: a.id, action: 'view', at: deps.now().toISOString() });
  const cv = `/api/team/careers/cv?id=${encodeURIComponent(a.id)}`;
  const cvPart = a.state === 'received'
    ? `<div class="actions"><a class="btn btn-primary" href="${cv}" download>Download the CV (PDF, ${e(Math.ceil(a.cv_size / 1024))} KB)</a><button class="btn btn-secondary" id="scan" type="button" data-cv="${cv}">Run the first filter</button></div>
<p class="note">The first filter searches the PDF for markers of active content (JavaScript, launch actions, embedded files). A warning only: it cannot see inside compressed parts.</p>
<p class="note" id="scan-out" role="status"></p>
<p class="note">Every CV is treated as hostile: open it in an up-to-date PDF viewer, never in the browser.</p><script nonce="${nonce}">${FILTER}</script>`
    : '<p class="note">Withdrawn: the CV was deleted.</p>';
  return page(`${roleTitle(a.role_slug)} · Applications`, `<a class="crumb" href="/api/team/careers">All applications</a><h1>${e(roleTitle(a.role_slug))}</h1>
<div class="card"><dl><dt>Name</dt><dd>${e(a.name)}</dd><dt>Email</dt><dd>${e(a.email)}</dd><dt>Phone</dt><dd>${e(a.phone ?? '-')}</dd>
<dt>Link</dt><dd>${a.link ? `<a href="${e(a.link)}" rel="noopener noreferrer nofollow" target="_blank">${e(a.link)}</a>` : '-'}</dd>
<dt>Sent</dt><dd>${e(day(a.created_at))}</dd><dt>State</dt><dd>${stateBadge(a.state)} <span class="note-inline">${e(STATE_NOTE[a.state] ?? '')}</span></dd></dl>
<h2>Why this role?</h2><pre>${e(a.answer)}</pre>${cvPart}</div>`, nonce);
}

export async function GET(req) {
  const { productionDeps } = await import('../../careers/_lib/deps.js');
  return handleTeamPage(req, productionDeps());
}
