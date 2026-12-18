// API privada de la pestaña Marketing de /admin. Solo responde a admins con sesión iniciada (JWT de Supabase).
// GET  ?action=status | instagram | ads&preset=last_7d
// POST { action: 'publish', id } | { action: 'campaign', id, status: 'ACTIVE' | 'PAUSED' }
const { graph, ig, soft, sb, send, requireAdmin, publishStep, mode, windsorData, windsorInstagram, AD_ACCOUNT } = require('./_lib/meta');

const PRESETS = ['today', 'yesterday', 'last_7d', 'last_14d', 'last_30d', 'this_month', 'last_month', 'maximum'];
const INSIGHT_FIELDS = 'spend,impressions,reach,clicks,inline_link_clicks,ctr,cpc,cpm,actions,cost_per_action_type';
const errOf = p => p.catch(e => ({ error: e.message }));

async function status() {
  const m = mode();
  const out = {
    mode: m,
    env: {
      token: !!m,
      instagram_token: !!process.env.INSTAGRAM_ACCESS_TOKEN,
      meta_token: !!process.env.META_ACCESS_TOKEN,
      windsor: !!process.env.WINDSOR_API_KEY,
      service: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      cron: !!process.env.CRON_SECRET,
    },
    ad_account: AD_ACCOUNT,
  };
  if (!m) return out;
  if (m === 'windsor') {
    out.ig = await windsorData(['account_name', 'followers_count', 'media_count'], 'last_7d')
      .then(r => (r[0] ? { username: r[0].account_name, followers_count: r[0].followers_count, media_count: r[0].media_count } : { error: 'Windsor no devolvió la cuenta de Instagram' }))
      .catch(e => ({ error: e.message }));
    return out;
  }
  const [profile, me, perms, ads] = await Promise.all([
    errOf(ig('/{ig}', { fields: 'username,followers_count,media_count' })),
    m === 'facebook' ? errOf(graph('/me', { fields: 'id,name' })) : null,
    m === 'facebook' ? soft(graph('/me/permissions')) : null,
    m === 'facebook' ? errOf(graph('/act_' + AD_ACCOUNT, { fields: 'name,currency,account_status,timezone_name' })) : null,
  ]);
  out.ig = profile; out.me = me; out.ads = ads;
  if (perms && perms.data) out.permissions = perms.data.filter(p => p.status === 'granted').map(p => p.permission);
  return out;
}

async function instagram() {
  if (mode() === 'windsor') return windsorInstagram();
  const fields = 'username,name,followers_count,follows_count,media_count,profile_picture_url' + (mode() === 'facebook' ? ',biography,website' : '');
  const now = Math.floor(Date.now() / 1000);
  const [profile, media, insights] = await Promise.all([
    ig('/{ig}', { fields }),
    ig('/{ig}/media', { fields: 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count', limit: '12' }),
    soft(ig('/{ig}/insights', { metric: 'reach,profile_views,accounts_engaged,total_interactions,website_clicks', period: 'day', metric_type: 'total_value', since: String(now - 28 * 86400), until: String(now) })),
  ]);
  const items = await Promise.all((media.data || []).map(async m => {
    const ins = await soft(ig(`/${m.id}/insights`, { metric: 'reach,saved,shares,views' }));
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
      // Reintento manual tras un corte con Windsor: el admin ya comprobó en Instagram que no salió.
      if (post.status === 'error' && post.ig_container_id === 'windsor') post.ig_container_id = null;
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
    return send(res, ['no_token', 'no_ads'].includes(e.code) ? 503 : 502, { error: e.message, code: e.code || null });
  }
};
