import { escapeHtml as e, reviewerOf } from '../../careers/_lib/team.js';
import { careersApplyEnabled } from '../../careers/_lib/switch.js';
import { configured } from '../../careers/_lib/respond.js';

/* The first filter runs in the reviewer's browser, on the bytes it downloads, and only when asked: on the server
   it costs 9 to 43 ms CPU for 1 to 5 MB (measured 2026-12-26), over the 10 ms of Workers Free. It is a warning,
   never a verdict: it cannot see inside compressed streams. The attachment-only download is the protection. */
const FILTER = `const m=['/JavaScript','/JS','/Launch','/EmbeddedFile','/OpenAction'];
document.getElementById('scan').addEventListener('click',async(ev)=>{const out=document.getElementById('scan-out');ev.target.disabled=true;out.textContent='Checking...';
try{const r=await fetch(ev.target.dataset.cv);if(!r.ok)throw new Error(String(r.status));const t=new TextDecoder('latin1').decode(await r.arrayBuffer());
const hit=m.filter((x)=>t.includes(x));out.textContent=hit.length?'Found: '+hit.join(', ')+'. Treat this file as hostile.':'Nothing found by the first filter. This does not mean the file is safe.';}
catch(err){out.textContent='The check failed ('+err.message+').';}finally{ev.target.disabled=false;}});`;

function page(title, body, nonce) {
  const headers = {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
  };
  const css = 'body{font:16px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccc;padding:.5rem;text-align:left}pre{white-space:pre-wrap}';
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${e(title)}</title><style nonce="${nonce}">${css}</style></head><body>${body}</body></html>`, { status: 200, headers });
}

const plain = (status, text) => new Response(text, { status, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' } });

/* GET /api/team/careers (list) and /api/team/careers?id=<id> (one application). */
export async function handleTeamPage(req, deps) {
  if (!careersApplyEnabled(deps.env)) return plain(404, 'Not Found');
  const member = await reviewerOf(req, deps);
  if (!member) return plain(403, 'Forbidden');
  if (!configured(deps)) return plain(503, 'Not configured');
  const nonce = crypto.randomUUID().replace(/-/g, '');
  const id = new URL(req.url).searchParams.get('id');

  if (!id) {
    const rows = await deps.store.teamList();
    const list = rows.map((a) => `<tr><td><a href="/api/team/careers?id=${encodeURIComponent(a.id)}">${e(a.role_slug)}</a></td><td>${e(a.created_at.slice(0, 10))}</td><td>${e(a.state)}</td></tr>`).join('');
    return page('Applications', `<h1>Applications</h1><table><thead><tr><th>Role</th><th>Sent</th><th>State</th></tr></thead><tbody>${list || '<tr><td colspan="3">No applications.</td></tr>'}</tbody></table>`, nonce);
  }

  const a = await deps.store.teamGet(id);
  if (!a) return plain(404, 'Not Found');
  await deps.store.logAccess({ member, applicationId: a.id, action: 'view', at: deps.now().toISOString() });
  const cv = `/api/team/careers/cv?id=${encodeURIComponent(a.id)}`;
  const cvPart = a.state === 'received'
    ? `<p><a href="${cv}">Download the CV (PDF, ${e(Math.ceil(a.cv_size / 1024))} KB)</a>. Every CV is treated as hostile: open it in an up-to-date viewer, never in the browser.</p>
<p><button id="scan" type="button" data-cv="${cv}">Run the first filter</button> <span id="scan-out" role="status"></span></p><script nonce="${nonce}">${FILTER}</script>`
    : '<p>Withdrawn: the CV was deleted.</p>';
  return page(`Application: ${a.role_slug}`, `<p><a href="/api/team/careers">All applications</a></p><h1>${e(a.role_slug)}</h1>
<dl><dt>Name</dt><dd>${e(a.name)}</dd><dt>Email</dt><dd>${e(a.email)}</dd><dt>Phone</dt><dd>${e(a.phone ?? '-')}</dd>
<dt>Link</dt><dd>${a.link ? `<a href="${e(a.link)}" rel="noopener noreferrer nofollow" target="_blank">${e(a.link)}</a>` : '-'}</dd>
<dt>Sent</dt><dd>${e(a.created_at.slice(0, 10))}</dd><dt>State</dt><dd>${e(a.state)}</dd></dl>
<h2>Why this role?</h2><pre>${e(a.answer)}</pre>${cvPart}`, nonce);
}

export async function GET(req) {
  const { productionDeps } = await import('../../careers/_lib/deps.js');
  return handleTeamPage(req, productionDeps());
}
