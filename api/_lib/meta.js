// Utilidades compartidas de la pestaña Marketing: Graph API de Meta, Supabase (REST) y publicación en Instagram.
// Los archivos de api/_lib no se publican como funciones (empiezan por «_»).
//
// Dos formas de conectar Instagram (variables de Vercel → Settings → Environment Variables):
//   INSTAGRAM_ACCESS_TOKEN  token de la «API de Instagram con inicio de sesión de Instagram» (no necesita Facebook,
//                           portafolio ni cuenta de anuncios). Dura 60 días: meta-cron lo renueva solo y guarda
//                           la versión vigente en la tabla privada mk_secrets.
//   META_ACCESS_TOKEN       token de usuario del sistema de un portafolio de Meta. Da Instagram + Meta Ads.
//                           Si existe, se usa para todo.
//   WINDSOR_API_KEY         clave de Windsor.ai (Settings → API Access). Lee Instagram con su API de datos y publica
//                           con su servidor MCP (hay que activar «Enable write actions… & API»). No necesita
//                           portafolio de Meta. Prioridad: META_ACCESS_TOKEN > INSTAGRAM_ACCESS_TOKEN > WINDSOR_API_KEY.
// Otras: SUPABASE_SERVICE_ROLE_KEY y CRON_SECRET (secretos); META_IG_USER_ID, META_AD_ACCOUNT_ID,
// META_GRAPH_VERSION (opcionales).
const crypto = require('crypto');

const VERSION = process.env.META_GRAPH_VERSION || 'v24.0';
const FB_GRAPH = 'https://graph.facebook.com/' + VERSION;
const IG_GRAPH = 'https://graph.instagram.com/' + VERSION;
const SB_URL = process.env.SUPABASE_URL || 'https://dwjnouhaphgbphbxflib.supabase.co';
const SB_ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_ndXe-21AERhBbZcMB9qrwQ_rHQGDDgp';
const IG_ID_FB = process.env.META_IG_USER_ID || '17841478041602091';
const AD_ACCOUNT = String(process.env.META_AD_ACCOUNT_ID || '1017313691811228').replace(/^act_/, '');

const sleep = ms => new Promise(r => setTimeout(r, ms));
// 'facebook' (usuario del sistema), 'instagram' (inicio de sesión de Instagram) o null (sin conectar).
const mode = () => (process.env.META_ACCESS_TOKEN ? 'facebook' : process.env.INSTAGRAM_ACCESS_TOKEN ? 'instagram' : process.env.WINDSOR_API_KEY ? 'windsor' : null);
const WINDSOR_ACCOUNT = process.env.WINDSOR_IG_ACCOUNT || IG_ID_FB;

function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
const fail = (msg, code) => { const e = new Error(msg); e.code = code; return e; };

// ---------- Supabase REST ----------
async function sb(path, { jwt, service, method = 'GET', body, prefer } = {}) {
  const key = service ? process.env.SUPABASE_SERVICE_ROLE_KEY : SB_ANON;
  if (!key) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en Vercel');
  const h = { apikey: key, 'Content-Type': 'application/json' };
  if (jwt) h.Authorization = 'Bearer ' + jwt;
  else if (service && !key.startsWith('sb_')) h.Authorization = 'Bearer ' + key; // clave service_role antigua (JWT)
  if (prefer) h.Prefer = prefer;
  const r = await fetch(SB_URL + '/rest/v1/' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  const j = text ? JSON.parse(text) : null;
  if (!r.ok) throw new Error('Supabase: ' + ((j && (j.message || j.hint)) || r.status));
  return j;
}

// Comprueba que la petición viene de un admin con sesión iniciada en /admin. Devuelve su JWT.
async function requireAdmin(req) {
  const m = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  try { return (await sb('rpc/is_admin', { jwt: m[1], method: 'POST', body: {} })) === true ? m[1] : null; }
  catch (e) { return null; }
}

// ---------- Token de Instagram (inicio de sesión de Instagram) ----------
// La versión vigente vive en mk_secrets (solo la clave de servicio la lee). Si cambias el token en Vercel,
// se detecta por su huella y se usa el nuevo.
let igTokenCache = null;
const seedOf = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 16);

async function secretRow() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try { return (await sb('mk_secrets?name=eq.instagram&select=*', { service: true }))[0] || null; }
  catch (e) { return null; } // tabla aún no creada: se usa el token de Vercel
}
async function saveSecret(value, seed) {
  await sb('mk_secrets?on_conflict=name', { service: true, method: 'POST', prefer: 'resolution=merge-duplicates',
    body: { name: 'instagram', value, seed, updated_at: new Date().toISOString() } });
}
async function igToken() {
  if (igTokenCache) return igTokenCache;
  const env = process.env.INSTAGRAM_ACCESS_TOKEN;
  const row = await secretRow();
  if (row && row.seed === seedOf(env)) return (igTokenCache = row.value);
  // Primera vez o token nuevo en Vercel: se guarda como punto de partida para las renovaciones.
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) await saveSecret(env, seedOf(env)).catch(() => {});
  return (igTokenCache = env);
}
// Renueva el token si tiene más de 7 días (dura 60). La llama meta-cron.
async function refreshIgToken() {
  if (mode() !== 'instagram' || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const row = await secretRow();
  if (row && Date.now() - new Date(row.updated_at).getTime() < 7 * 86400e3) return { refreshed: false };
  const tok = await igToken();
  const r = await fetch('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' + encodeURIComponent(tok));
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) return { refreshed: false, error: (j.error && j.error.message) || 'no se pudo renovar' };
  await saveSecret(j.access_token, seedOf(process.env.INSTAGRAM_ACCESS_TOKEN));
  igTokenCache = j.access_token;
  return { refreshed: true, expires_in_days: Math.round((j.expires_in || 0) / 86400) };
}

// ---------- Graph API ----------
async function call(base, token, path, params, method) {
  const qs = new URLSearchParams({ ...params, access_token: token });
  const r = await fetch(base + path + (method === 'GET' ? '?' + qs : ''), method === 'GET' ? {} : { method, body: qs });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) {
    const m = j.error || {};
    const e = new Error(m.error_user_msg || m.message || `Meta respondió ${r.status}`);
    e.code = m.code; e.subcode = m.error_subcode;
    throw e;
  }
  return j;
}

// Meta Ads (solo con META_ACCESS_TOKEN).
async function graph(path, params = {}, method = 'GET') {
  if (!process.env.META_ACCESS_TOKEN) throw fail('Meta Ads no está conectado (falta META_ACCESS_TOKEN en Vercel)', 'no_ads');
  return call(FB_GRAPH, process.env.META_ACCESS_TOKEN, path, params, method);
}

// Instagram: «{ig}» en la ruta se cambia por el ID de la cuenta.
let igIdCache = null;
async function igId() {
  if (mode() === 'facebook') return IG_ID_FB;
  if (!igIdCache) igIdCache = String((await call(IG_GRAPH, await igToken(), '/me', { fields: 'user_id' }, 'GET')).user_id);
  return igIdCache;
}
async function ig(path, params = {}, method = 'GET') {
  const m = mode();
  if (!m) throw fail('Instagram no está conectado (falta WINDSOR_API_KEY en Vercel)', 'no_token');
  if (m === 'windsor') throw fail('Con Windsor.ai no se usa la Graph API directa', 'windsor');
  const p = path.includes('{ig}') ? path.replace('{ig}', await igId()) : path;
  return m === 'facebook' ? call(FB_GRAPH, process.env.META_ACCESS_TOKEN, p, params, method) : call(IG_GRAPH, await igToken(), p, params, method);
}
const soft = p => p.catch(() => null);


// ---------- Windsor.ai ----------
// Lectura: API de datos REST (connectors.windsor.ai). Escritura: herramienta execute_action del servidor MCP.
async function windsorData(fields, preset) {
  const qs = new URLSearchParams({ api_key: process.env.WINDSOR_API_KEY, fields: fields.join(','), date_preset: preset });
  const r = await fetch('https://connectors.windsor.ai/instagram?' + qs);
  const text = await r.text();
  let j; try { j = JSON.parse(text); } catch (e) { throw new Error('Windsor respondió algo inesperado (' + r.status + ')'); }
  if (!r.ok || j.error) throw new Error('Windsor: ' + ((j.error && (j.error.message || j.error)) || j.detail || r.status));
  return Array.isArray(j) ? j : (j.data || []);
}

// Cliente MCP mínimo (HTTP «streamable»): initialize → notifications/initialized → tools/call.
async function windsorTool(name, args) {
  const url = process.env.WINDSOR_MCP_URL || 'https://mcp.windsor.ai';
  const headers = { Authorization: 'Bearer ' + process.env.WINDSOR_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  let session = null;
  const post = async body => {
    const h = { ...headers }; if (session) { h['Mcp-Session-Id'] = session; h['MCP-Protocol-Version'] = '2025-06-18'; }
    const r = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
    session = r.headers.get('mcp-session-id') || session;
    const text = await r.text();
    if (r.status === 401 || r.status === 403) throw new Error('Windsor rechazó la clave (WINDSOR_API_KEY) o no tiene permiso.');
    if (!r.ok) throw new Error('Windsor MCP respondió ' + r.status + (text ? ': ' + text.slice(0, 200) : ''));
    if (body.id == null) return null;
    const msgs = (r.headers.get('content-type') || '').includes('text/event-stream')
      ? text.split('\n').filter(l => l.startsWith('data:')).map(l => { try { return JSON.parse(l.slice(5)); } catch (e) { return null; } }).filter(Boolean)
      : [JSON.parse(text)];
    const m = msgs.find(x => x.id === body.id);
    if (!m) throw new Error('Windsor MCP no devolvió respuesta');
    if (m.error) throw new Error('Windsor: ' + (m.error.message || JSON.stringify(m.error)));
    return m.result;
  };
  await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'beats2me-panel', version: '1.0' } } });
  await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
  const res = await post({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name, arguments: args } });
  const text = ((res && res.content) || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
  if (res && res.isError) throw new Error('Windsor: ' + (text || 'error al ejecutar la acción').slice(0, 500));
  let data = res && res.structuredContent; if (!data) { try { data = JSON.parse(text); } catch (e) { data = { text }; } }
  if (data && data.error) throw new Error('Windsor: ' + (data.error.message || data.error));
  return data;
}
const findKey = (o, keys) => { if (!o || typeof o !== 'object') return null; for (const k of keys) if (o[k]) return o[k]; for (const v of Object.values(o)) { const f = findKey(v, keys); if (f) return f; } return null; };

async function windsorPublish(post, save) {
  if (post.ig_container_id === 'windsor') {
    // Un intento anterior se cortó a mitad: puede que ya esté en Instagram. No se reintenta solo para no duplicar.
    const msg = 'La publicación se interrumpió. Revisa en Instagram si salió; si no, pulsa «Publicar ahora» de nuevo.';
    await save({ status: 'error', last_error: msg });
    return { state: 'error', error: msg };
  }
  const m = post.media, caption = post.caption || '';
  let action, params;
  if (post.kind === 'carrusel') { action = 'create_carousel_post'; params = { caption, items: m.map(x => (x.type === 'video' ? { video_url: x.url } : { image_url: x.url })) }; }
  else if (post.kind === 'story') { action = 'create_story'; params = m[0].type === 'video' ? { video_url: m[0].url } : { image_url: m[0].url }; }
  else if (post.kind === 'reel' || m[0].type === 'video') { action = 'create_video_post'; params = { video_url: m[0].url, caption, share_to_feed: true }; }
  else { action = 'create_image_post'; params = { image_url: m[0].url, caption }; }
  await save({ status: 'procesando', ig_container_id: 'windsor', last_error: null });
  try {
    const out = await windsorTool('execute_action', { connector: 'instagram', account: WINDSOR_ACCOUNT, action, params });
    const permalink = findKey(out, ['permalink', 'url', 'link']);
    const mediaId = findKey(out, ['media_id', 'id']);
    const patch = { status: 'publicado', published_at: new Date().toISOString(), ig_media_id: mediaId ? String(mediaId) : null,
      ig_permalink: typeof permalink === 'string' && permalink.includes('instagram.com') ? permalink : null, ig_container_id: null, last_error: null };
    await save(patch);
    return { state: 'publicado', permalink: patch.ig_permalink };
  } catch (e) {
    const patch = { status: 'error', last_error: String(e.message || e).slice(0, 2000), attempts: (post.attempts || 0) + 1, ig_container_id: null };
    await save(patch);
    return { state: 'error', error: patch.last_error };
  }
}

// Perfil y últimas publicaciones con el mismo formato que la Graph API.
async function windsorInstagram() {
  const [prof, media, daily] = await Promise.all([
    windsorData(['account_name', 'followers_count', 'follows_count', 'media_count', 'biography'], 'last_7d'),
    windsorData(['media_id', 'timestamp', 'media_type', 'media_product_type', 'media_url', 'media_thumbnail_url', 'media_permalink', 'media_like_count', 'media_comments_count', 'media_reach', 'media_saved', 'media_shares', 'media_views', 'media_caption'], 'last_30d'),
    windsorData(['date', 'total_interactions'], 'last_28d').catch(() => []),
  ]);
  const p = prof[0] || {};
  const seen = new Set();
  const items = media.filter(x => x.media_id && !seen.has(x.media_id) && seen.add(x.media_id))
    .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp))).slice(0, 12)
    .map(x => ({ id: x.media_id, caption: x.media_caption, media_type: x.media_type, media_product_type: x.media_product_type,
      media_url: x.media_url, thumbnail_url: x.media_thumbnail_url, permalink: x.media_permalink, timestamp: x.timestamp,
      like_count: x.media_like_count, comments_count: x.media_comments_count,
      insights: { reach: x.media_reach, saved: x.media_saved, shares: x.media_shares, views: x.media_views } }));
  const inter = daily.reduce((s, d) => s + (Number(d.total_interactions) || 0), 0);
  return {
    profile: { username: p.account_name, biography: p.biography, followers_count: p.followers_count, follows_count: p.follows_count, media_count: p.media_count },
    media: items, account28d: daily.length ? { total_interactions: inter } : {}, source: 'windsor',
  };
}

// ---------- Publicación en Instagram ----------
const mediaParams = (m, extra = {}) => (m.type === 'video' ? { video_url: m.url, ...extra } : { image_url: m.url, ...extra });

async function waitContainer(id, tries, gap) {
  for (let i = 0; i < tries; i++) {
    const st = await ig('/' + id, { fields: 'status_code,status' });
    if (st.status_code === 'FINISHED' || st.status_code === 'PUBLISHED') return 'FINISHED';
    if (st.status_code === 'ERROR' || st.status_code === 'EXPIRED') { const e = new Error('Instagram rechazó el archivo: ' + (st.status || st.status_code)); e.reset = true; throw e; }
    if (i < tries - 1) await sleep(gap);
  }
  return 'IN_PROGRESS';
}

function validate(post) {
  const media = Array.isArray(post.media) ? post.media : [];
  if (!media.length) return 'La publicación no tiene imagen ni video.';
  if (post.kind === 'carrusel' && (media.length < 2 || media.length > 10)) return 'El carrusel necesita entre 2 y 10 archivos.';
  if (post.kind === 'reel' && media[0].type !== 'video') return 'Un Reel necesita un video.';
  if ((post.caption || '').length > 2200) return 'El texto supera los 2200 caracteres.';
  if (((post.caption || '').match(/#[\p{L}\p{N}_]+/gu) || []).length > 30) return 'Instagram permite como máximo 30 hashtags.';
  return null;
}

// Avanza la publicación un paso: crea el contenedor en Instagram, espera a que procese y publica.
// save(patch) guarda cambios en mk_posts. Devuelve { state: 'publicado' | 'procesando' | 'error', ... }.
async function publishStep(post, save, { wait = 4, gap = 2000 } = {}) {
  const bad = validate(post);
  if (bad) { await save({ status: 'error', last_error: bad }); return { state: 'error', error: bad }; }
  if (mode() === 'windsor') return windsorPublish(post, save);
  const media = post.media;
  let container = post.ig_container_id;
  try {
    if (!container) {
      const caption = post.caption || '';
      if (post.kind === 'carrusel') {
        const children = [];
        for (const m of media) {
          const c = await ig('/{ig}/media', mediaParams(m, m.type === 'video' ? { media_type: 'VIDEO', is_carousel_item: 'true' } : { is_carousel_item: 'true' }), 'POST');
          children.push(c.id);
        }
        for (const c of children) if ((await waitContainer(c, 12, 2500)) !== 'FINISHED') throw new Error('Los videos del carrusel siguen procesándose en Instagram. Vuelve a intentarlo en unos minutos.');
        container = (await ig('/{ig}/media', { media_type: 'CAROUSEL', children: children.join(','), caption }, 'POST')).id;
      } else if (post.kind === 'story') {
        container = (await ig('/{ig}/media', mediaParams(media[0], { media_type: 'STORIES' }), 'POST')).id;
      } else if (post.kind === 'reel' || media[0].type === 'video') {
        container = (await ig('/{ig}/media', { media_type: 'REELS', video_url: media[0].url, caption, share_to_feed: 'true' }, 'POST')).id;
      } else {
        container = (await ig('/{ig}/media', { image_url: media[0].url, caption }, 'POST')).id;
      }
      await save({ ig_container_id: container, status: 'procesando', last_error: null });
    }
    if ((await waitContainer(container, wait, gap)) !== 'FINISHED') return { state: 'procesando' };
    const pub = await ig('/{ig}/media_publish', { creation_id: container }, 'POST');
    const info = await soft(ig('/' + pub.id, { fields: 'permalink' }));
    const patch = { status: 'publicado', published_at: new Date().toISOString(), ig_media_id: pub.id, ig_permalink: info && info.permalink, last_error: null };
    await save(patch);
    return { state: 'publicado', permalink: patch.ig_permalink };
  } catch (e) {
    const patch = { status: 'error', last_error: String(e.message || e).slice(0, 2000), attempts: (post.attempts || 0) + 1 };
    if (e.reset) patch.ig_container_id = null;
    await save(patch);
    return { state: 'error', error: patch.last_error };
  }
}

module.exports = { graph, ig, soft, sb, send, requireAdmin, publishStep, validate, refreshIgToken, mode, windsorData, windsorInstagram, AD_ACCOUNT };
