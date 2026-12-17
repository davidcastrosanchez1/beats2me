// Publicación programada: GitHub Actions (.github/workflows/publicar-instagram.yml) llama aquí cada 15 minutos
// con «Authorization: Bearer <CRON_SECRET>». Publica lo que está «programado» y cuya hora ya llegó,
// y termina las publicaciones que quedaron «procesando» (videos).
const crypto = require('crypto');
const { sb, send, publishStep, refreshIgToken, mode } = require('./_lib/meta');

function authorized(req) {
  const secret = process.env.CRON_SECRET || '';
  const got = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (secret.length < 16 || got.length !== secret.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(secret));
}

module.exports = async (req, res) => {
  if (!authorized(req)) return send(res, 401, { error: 'no autorizado' });
  if (!mode() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return send(res, 503, { error: 'Falta la conexión de Instagram (WINDSOR_API_KEY, INSTAGRAM_ACCESS_TOKEN o META_ACCESS_TOKEN) o SUPABASE_SERVICE_ROLE_KEY en Vercel' });
  const now = new Date().toISOString();
  try {
    const token = await refreshIgToken().catch(e => ({ refreshed: false, error: e.message }));
    const or = encodeURIComponent(`(and(status.eq.programado,scheduled_at.lte."${now}"),status.eq.procesando)`);
    const due = await sb(`mk_posts?select=*&or=${or}&order=scheduled_at.asc&limit=5`, { service: true });
    const results = [];
    for (const post of due) {
      const save = patch => sb('mk_posts?id=eq.' + post.id, { service: true, method: 'PATCH', body: patch });
      const r = await publishStep(post, save, { wait: 5, gap: 2500 });
      results.push({ id: post.id, title: post.title, ...r });
    }
    return send(res, 200, { at: now, token, checked: due.length, results });
  } catch (e) {
    return send(res, 502, { error: e.message });
  }
};
