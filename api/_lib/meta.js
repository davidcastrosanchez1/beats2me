// Utilidades compartidas de la pestaña Marketing: Graph API de Meta, Supabase (REST) y publicación en Instagram.
// Los archivos de api/_lib no se publican como funciones (empiezan por «_»).
// Variables de entorno (Vercel → Settings → Environment Variables):
//   META_ACCESS_TOKEN           token del usuario del sistema de Meta (secreto)
//   SUPABASE_SERVICE_ROLE_KEY   clave secreta de Supabase, SOLO para la publicación programada (secreto)
//   CRON_SECRET                 contraseña larga inventada; la misma va en GitHub → Secrets (secreto)
//   META_IG_USER_ID, META_AD_ACCOUNT_ID, META_GRAPH_VERSION   opcionales (hay valores por defecto)

const GRAPH = 'https://graph.facebook.com/' + (process.env.META_GRAPH_VERSION || 'v24.0');
const SB_URL = process.env.SUPABASE_URL || 'https://dwjnouhaphgbphbxflib.supabase.co';
const SB_ANON = process.env.SUPABASE_ANON_KEY || 'sb_publishable_ndXe-21AERhBbZcMB9qrwQ_rHQGDDgp';
const IG_ID = process.env.META_IG_USER_ID || '17841478041602091';
const AD_ACCOUNT = String(process.env.META_AD_ACCOUNT_ID || '1017313691811228').replace(/^act_/, '');

const sleep = ms => new Promise(r => setTimeout(r, ms));

function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

// ---------- Meta Graph API ----------
async function graph(path, params = {}, method = 'GET') {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) { const e = new Error('Falta META_ACCESS_TOKEN en Vercel'); e.code = 'no_token'; throw e; }
  const qs = new URLSearchParams({ ...params, access_token: token });
  const url = GRAPH + path + (method === 'GET' ? '?' + qs : '');
  const r = await fetch(url, method === 'GET' ? {} : { method, body: qs });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) {
    const m = j.error || {};
    const e = new Error(m.error_user_msg || m.message || `Meta respondió ${r.status}`);
    e.code = m.code; e.subcode = m.error_subcode;
    throw e;
  }
  return j;
}
// Igual que graph() pero devuelve null en vez de fallar (métricas que no existen para algún tipo de contenido).
const graphSoft = (...a) => graph(...a).catch(() => null);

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

// ---------- Publicación en Instagram ----------
const mediaParams = (m, extra = {}) => (m.type === 'video' ? { video_url: m.url, ...extra } : { image_url: m.url, ...extra });

async function waitContainer(id, tries, gap) {
  for (let i = 0; i < tries; i++) {
    const st = await graph('/' + id, { fields: 'status_code,status' });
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
          const c = await graph(`/${IG_ID}/media`, mediaParams(m, m.type === 'video' ? { media_type: 'VIDEO', is_carousel_item: 'true' } : { is_carousel_item: 'true' }), 'POST');
          children.push(c.id);
        }
        for (const c of children) if ((await waitContainer(c, 12, 2500)) !== 'FINISHED') throw new Error('Los videos del carrusel siguen procesándose en Instagram. Vuelve a intentarlo en unos minutos.');
        container = (await graph(`/${IG_ID}/media`, { media_type: 'CAROUSEL', children: children.join(','), caption }, 'POST')).id;
      } else if (post.kind === 'story') {
        container = (await graph(`/${IG_ID}/media`, mediaParams(media[0], { media_type: 'STORIES' }), 'POST')).id;
      } else if (post.kind === 'reel' || media[0].type === 'video') {
        container = (await graph(`/${IG_ID}/media`, { media_type: 'REELS', video_url: media[0].url, caption, share_to_feed: 'true' }, 'POST')).id;
      } else {
        container = (await graph(`/${IG_ID}/media`, { image_url: media[0].url, caption }, 'POST')).id;
      }
      await save({ ig_container_id: container, status: 'procesando', last_error: null });
    }
    if ((await waitContainer(container, wait, gap)) !== 'FINISHED') return { state: 'procesando' };
    const pub = await graph(`/${IG_ID}/media_publish`, { creation_id: container }, 'POST');
    const info = await graphSoft('/' + pub.id, { fields: 'permalink' });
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

module.exports = { graph, graphSoft, sb, send, requireAdmin, publishStep, validate, IG_ID, AD_ACCOUNT };
