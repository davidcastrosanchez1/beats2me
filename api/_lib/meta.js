// Utilidades compartidas de la pestaña Marketing: Graph API de Meta, Supabase (REST) y publicación en Instagram.
// Los archivos de api/_lib no se publican como funciones (empiezan por «_»).
//
// Dos formas de conectar Instagram (variables de Vercel → Settings → Environment Variables):
//   INSTAGRAM_ACCESS_TOKEN  token de la «API de Instagram con inicio de sesión de Instagram» (no necesita Facebook,
//                           portafolio ni cuenta de anuncios). Dura 60 días: meta-cron lo renueva solo y guarda
//                           la versión vigente en la tabla privada mk_secrets.
//   META_ACCESS_TOKEN       token de usuario del sistema de un portafolio de Meta. Da Instagram + Meta Ads.
//                           Si existe, se usa para todo.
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
const mode = () => (process.env.META_ACCESS_TOKEN ? 'facebook' : process.env.INSTAGRAM_ACCESS_TOKEN ? 'instagram' : null);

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
  if (!m) throw fail('Instagram no está conectado (falta INSTAGRAM_ACCESS_TOKEN en Vercel)', 'no_token');
  const p = path.includes('{ig}') ? path.replace('{ig}', await igId()) : path;
  return m === 'facebook' ? call(FB_GRAPH, process.env.META_ACCESS_TOKEN, p, params, method) : call(IG_GRAPH, await igToken(), p, params, method);
}
const soft = p => p.catch(() => null);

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

module.exports = { graph, ig, soft, sb, send, requireAdmin, publishStep, validate, refreshIgToken, mode, AD_ACCOUNT };
