// API privada de la pestaña Marketing de /admin. Solo responde a admins con sesión iniciada (JWT de Supabase).
// GET  ?action=status | instagram | ads&preset=last_7d
// POST { action: 'publish', id } | { action: 'campaign', id, status: 'ACTIVE' | 'PAUSED' }
const { graph, graphSoft, sb, send, requireAdmin, publishStep, IG_ID, AD_ACCOUNT } = require('./_lib/meta');

const PRESETS = ['today', 'yesterday', 'last_7d', 'last_14d', 'last_30d', 'this_month', 'last_month', 'maximum'];
const INSIGHT_FIELDS = 'spend,impressions,reach,clicks,inline_link_clicks,ctr,cpc,cpm,actions,cost_per_action_type';

async function status() {
  const out = {
    env: {
      token: !!process.env.META_ACCESS_TOKEN,
      service: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      cron: !!process.env.CRON_SECRET,
    },
    ig_id: IG_ID, ad_account: AD_ACCOUNT,
  };
  if (!out.env.token) return out;
  const [me, perms, ig, ads] = await Promise.all([
    graph('/me', { fields: 'id,name' }).catch(e => ({ error: e.message })),
    graphSoft('/me/permissions'),
    graph('/' + IG_ID, { fields: 'username,followers_count,media_count' }).catch(e => ({ error: e.message })),
    graph('/act_' + AD_ACCOUNT, { fields: 'name,currency,account_status,timezone_name' }).catch(e => ({ error: e.message })),
  ]);
  out.me = me; out.ig = ig; out.ads = ads;
  if (perms && perms.data) out.permissions = perms.data.filter(p => p.status === 'granted').map(p => p.permission);
  return out;
}

async function instagram() {
  const [profile, media, insights] = await Promise.all([
    graph('/' + IG_ID, { fields: 'username,name,biography,website,followers_count,follows_count,media_count,profile_picture_url' }),
    graph(`/${IG_ID}/media`, { fields: 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count', limit: '12' }),
    graphSoft(`/${IG_ID}/insights`, { metric: 'reach,profile_views,accounts_engaged,total_interactions,website_clicks', period: 'day', metric_type: 'total_value', since: String(Math.floor(Date.now() / 1000) - 28 * 86400), until: String(Math.floor(Date.now() / 1000)) }),
  ]);
  const items = await Promise.all((media.data || []).map(async m => {
    const ins = await graphSoft(`/${m.id}/insights`, { metric: 'reach,saved,shares,views' });
    const val = {};
    ((ins && ins.data) || []).forEach(x => { val[x.name] = x.values ? x.values[0].value : (x.total_value || {}).value; });
    return { ...m, insights: val };
  }));
  const account = {};
  ((insights && insights.data) || []).forEach(x => { account[x.name] = (x.total_value || {}).value; });
  return { profile, media: items, account28d: account };
}

async function ads(preset) {
  const p = PRESETS.includes(preset) ? preset : 'last_7d';
  const [account, totals, campaigns] = await Promise.all([
    graph('/act_' + AD_ACCOUNT, { fields: 'name,currency,account_status,amount_spent,spend_cap,timezone_name' }),
    graph(`/act_${AD_ACCOUNT}/insights`, { fields: INSIGHT_FIELDS, date_preset: p }),
    graph(`/act_${AD_ACCOUNT}/campaigns`, { fields: `id,name,objective,status,effective_status,daily_budget,lifetime_budget,start_time,stop_time,insights.date_preset(${p}){${INSIGHT_FIELDS}}`, limit: '50' }),
  ]);
  return {
    preset: p, account,
    totals: (totals.data || [])[0] || null,
    campaigns: (campaigns.data || []).map(c => ({ ...c, insights: c.insights && c.insights.data ? c.insights.data[0] : null })),
  };
}

module.exports = async (req, res) => {
  const jwt = await requireAdmin(req);
  if (!jwt) return send(res, 401, { error: 'Inicia sesión como administrador.' });
  let body = {};
  try { body = req.method === 'POST' ? (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})) : {}; }
  catch (e) { return send(res, 400, { error: 'JSON no válido' }); }
  const action = (req.query && req.query.action) || body.action;
  try {
    if (req.method === 'GET' && action === 'status') return send(res, 200, await status());
    if (req.method === 'GET' && action === 'instagram') return send(res, 200, await instagram());
    if (req.method === 'GET' && action === 'ads') return send(res, 200, await ads(req.query.preset));

    if (req.method === 'POST' && action === 'publish') {
      if (!/^[0-9a-f-]{36}$/.test(String(body.id || ''))) return send(res, 400, { error: 'id no válido' });
      const rows = await sb('mk_posts?id=eq.' + body.id + '&select=*', { jwt });
      if (!rows.length) return send(res, 404, { error: 'No existe la publicación' });
      const post = rows[0];
      if (post.status === 'publicado') return send(res, 409, { error: 'Ya está publicada' });
      const save = patch => sb('mk_posts?id=eq.' + post.id, { jwt, method: 'PATCH', body: patch });
      return send(res, 200, await publishStep(post, save, { wait: 8, gap: 2500 }));
    }

    if (req.method === 'POST' && action === 'campaign') {
      if (!/^\d+$/.test(String(body.id || '')) || !['ACTIVE', 'PAUSED'].includes(body.status)) return send(res, 400, { error: 'Datos no válidos' });
      // Solo campañas de la cuenta configurada.
      const c = await graph('/' + body.id, { fields: 'account_id' });
      if (String(c.account_id) !== AD_ACCOUNT) return send(res, 403, { error: 'La campaña no es de la cuenta de Beats2me' });
      await graph('/' + body.id, { status: body.status }, 'POST');
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { error: 'Acción no válida' });
  } catch (e) {
    return send(res, e.code === 'no_token' ? 503 : 502, { error: e.message, code: e.code || null });
  }
};
