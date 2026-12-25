import { reviewerOf } from '../../../careers/_lib/team.js';
import { careersApplyEnabled } from '../../../careers/_lib/switch.js';
import { configured } from '../../../careers/_lib/respond.js';

const plain = (status, text) => new Response(text, { status, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' } });

/* GET /api/team/careers/cv?id=<id>: the CV as an attachment, never inline, never a bucket URL. */
export async function handleTeamCv(req, deps) {
  if (!careersApplyEnabled(deps.env)) return plain(404, 'Not Found');
  const member = await reviewerOf(req, deps);
  if (!member) return plain(403, 'Forbidden');
  if (!configured(deps)) return plain(503, 'Not configured');
  const id = new URL(req.url).searchParams.get('id') ?? '';
  const a = await deps.store.teamGet(id);
  if (!a) return plain(404, 'Not Found');
  if (a.state !== 'received') return plain(410, 'Gone');
  const object = await deps.env.CAREERS_CV.get(`cv/${a.cv_object}`);
  if (!object) return plain(410, 'Gone');
  await deps.store.logAccess({ member, applicationId: a.id, action: 'download', at: deps.now().toISOString() });
  return new Response(object.body, {
    status: 200,
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `attachment; filename="cv-${a.id.replace(/[^A-Za-z0-9-]/g, '')}.pdf"`,
      'x-content-type-options': 'nosniff',
      'cache-control': 'no-store',
      'content-security-policy': 'sandbox'
    }
  });
}

export async function GET(req) {
  const { productionDeps } = await import('../../../careers/_lib/deps.js');
  return handleTeamCv(req, productionDeps());
}
