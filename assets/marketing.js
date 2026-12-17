/* Pestaña Marketing del panel /admin: calendario de contenido, publicación en Instagram, anuncios de Meta y conexiones.
   La usa assets/admin.js (init + render). Los datos de Meta pasan por /api/meta (el token nunca llega al navegador). */
(function () {
  let sb = null, posts = null, postsError = null, statusCache = null;
  let calView = localStorage.getItem('mk.calView') || 'tablero';
  let month = new Date(); month.setDate(1);
  let filterCampaign = '';
  let adsPreset = 'last_7d';
  let renderSeq = 0;

  const KIND = { post: 'Post', carrusel: 'Carrusel', story: 'Story', reel: 'Reel' };
  const STATUS = { idea: 'Idea', borrador: 'Borrador', aprobado: 'Aprobado', programado: 'Programado', procesando: 'Procesando', publicado: 'Publicado', error: 'Error' };
  const COLS = ['idea', 'borrador', 'aprobado', 'programado', 'publicado'];
  const CAMPAIGNS = ['Artistas', 'Marcas', 'Navidad', 'Marca / alcance', 'Lanzamiento', 'Otra'];
  const SUBS = [['resumen', 'Resumen'], ['calendario', 'Calendario'], ['instagram', 'Instagram'], ['anuncios', 'Anuncios'], ['conexion', 'Conexión']];
  const REQUIRED_PERMS = ['instagram_basic', 'instagram_content_publish', 'instagram_manage_insights', 'pages_show_list', 'pages_read_engagement', 'ads_read', 'ads_management', 'business_management'];
  const PRESETS = { today: 'Hoy', yesterday: 'Ayer', last_7d: 'Últimos 7 días', last_30d: 'Últimos 30 días', this_month: 'Este mes', last_month: 'Mes pasado', maximum: 'Todo' };
  const nf = new Intl.NumberFormat('es-CR');

  // ---------- utilidades ----------
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else if (k === 'class') n.className = v;
      else n.setAttribute(k, v === true ? '' : v);
    });
    kids.flat(Infinity).forEach(c => { if (c != null && c !== false) n.append(c instanceof Node ? c : document.createTextNode(String(c))); });
    return n;
  }
  const root = () => document.getElementById('mk');
  const pad = n => String(n).padStart(2, '0');
  const toLocalInput = iso => { if (!iso) return ''; const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const fmtWhen = iso => iso ? new Date(iso).toLocaleString('es-CR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Sin fecha';
  const num = v => (v == null || v === '' || isNaN(v)) ? '—' : nf.format(Math.round(Number(v) * 100) / 100);
  const money = (v, cur) => (v == null || isNaN(v)) ? '—' : new Intl.NumberFormat('es-CR', { style: 'currency', currency: cur || 'USD', maximumFractionDigits: 2 }).format(Number(v));
  const hashtags = t => ((t || '').match(/#[\p{L}\p{N}_]+/gu) || []).length;
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const postDate = p => p.published_at || p.scheduled_at;
  // Modo manual: sin conexión con Instagram, David descarga los archivos, copia el texto y publica desde la app.
  const isAuto = st => !!(st && !st.error && st.mode);
  const slug = t => (t || 'publicacion').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'publicacion';
  const endOfToday = () => { const d = new Date(); d.setHours(23, 59, 59, 999); return d; };
  const isDue = p => ['aprobado', 'programado', 'error'].includes(p.status) && p.scheduled_at && new Date(p.scheduled_at) <= endOfToday();

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = text; document.body.append(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      t.remove(); return ok;
    }
  }
  async function mediaFiles(p) {
    const media = p.media || [], base = slug(p.title);
    return Promise.all(media.map(async (m, i) => {
      const r = await fetch(m.url); if (!r.ok) throw new Error('No se pudo descargar el archivo ' + (i + 1) + ' (' + r.status + ').');
      const blob = await r.blob();
      const found = /\.([a-z0-9]{2,4})$/i.exec((m.path || m.url).split('?')[0]);
      const ext = found ? found[1].toLowerCase() : m.type === 'video' ? 'mp4' : 'jpg';
      return new File([blob], `${base}-${pad(i + 1)}.${ext}`, { type: blob.type || (m.type === 'video' ? 'video/mp4' : 'image/jpeg') });
    }));
  }
  function downloadFiles(files) {
    files.forEach((file, i) => setTimeout(() => {
      const url = URL.createObjectURL(file);
      const a = h('a', { href: url, download: file.name }); document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60e3);
    }, i * 400));
  }
  const canShareFiles = files => !!(navigator.canShare && matchMedia('(pointer: coarse)').matches && files.length && navigator.canShare({ files }));

  async function api(action, { method = 'GET', body, query = '' } = {}) {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch('/api/meta' + (method === 'GET' ? `?action=${action}${query}` : ''), {
      method,
      headers: { Authorization: 'Bearer ' + (session ? session.access_token : ''), 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify({ action, ...body }),
    });
    const j = await r.json().catch(() => ({ error: 'Respuesta no válida del servidor (' + r.status + ')' }));
    if (!r.ok) { const e = new Error(j.error || 'Error ' + r.status); e.status = r.status; throw e; }
    return j;
  }

  async function loadPosts() {
    const { data, error } = await sb.from('mk_posts').select('*').order('scheduled_at', { ascending: true, nullsFirst: false });
    posts = error ? null : data; postsError = error ? error.message : null;
  }
  async function getStatus(force) {
    if (!statusCache || force) statusCache = api('status').catch(e => ({ error: e.message }));
    return statusCache;
  }

  function header(active) {
    const nav = h('nav', { class: 'mk-sub', 'aria-label': 'Marketing' },
      SUBS.map(([k, label]) => h('a', { href: '#marketing/' + k, 'aria-current': k === active ? 'page' : null }, label)));
    return h('div', { class: 'mk-head' },
      h('div', {}, h('span', { class: 'eyebrow' }, 'Beats2me · Marketing'), h('h1', {}, SUBS.find(s => s[0] === active)[1])),
      h('button', { class: 'btn btn-gold', type: 'button', onclick: () => openEditor(null) }, '＋ Nueva publicación'),
      nav);
  }
  const notice = (text, kind) => h('p', { class: 'mk-notice ' + (kind || '') }, text);
  const loading = () => h('p', { class: 'muted' }, 'Cargando…');
  function kpi(label, value, hint) { return h('div', { class: 'mk-kpi' }, h('small', {}, label), h('b', {}, value), hint ? h('span', {}, hint) : null); }

  // ---------- render principal ----------
  async function render(sub) {
    if (!SUBS.some(s => s[0] === sub)) sub = 'resumen';
    const seq = ++renderSeq;
    const box = h('div');
    root().replaceChildren(header(sub), box);
    box.append(loading());
    const done = node => { if (seq === renderSeq) box.replaceChildren(...[node].flat(Infinity).filter(Boolean)); };
    try {
      if (sub === 'resumen') done(await viewResumen());
      if (sub === 'calendario') { await loadPosts(); done(viewCalendario()); }
      if (sub === 'instagram') done(await viewInstagram());
      if (sub === 'anuncios') done(await viewAnuncios());
      if (sub === 'conexion') done(await viewConexion());
    } catch (e) { done(notice('Error: ' + e.message, 'err')); }
  }
  const rerender = () => { const id = location.hash.slice(1); if (/^marketing/.test(id)) render(id.split('/')[1] || 'resumen'); };

  function needSql() {
    return notice('Falta crear las tablas de Marketing en Supabase: abre Supabase → SQL Editor, pega el archivo supabase/marketing.sql del repositorio y pulsa Run. Detalle: ' + postsError, 'err');
  }
  function connBanner(st) {
    if (!isAuto(st) || !(st.ig && st.ig.error)) return null;
    return h('p', { class: 'mk-notice warn' }, 'La conexión automática con Instagram está fallando: ' + st.ig.error + ' Revisa la ', h('a', { href: '#marketing/conexion' }, 'pestaña Conexión'), '.');
  }

  // ---------- Resumen ----------
  async function viewResumen() {
    const since30 = new Date(Date.now() - 30 * 86400e3).toISOString();
    const [st, , artists, leads] = await Promise.all([
      getStatus(),
      loadPosts(),
      sb.from('artist_requests').select('id', { count: 'exact', head: true }).gte('created_at', since30),
      sb.from('leads').select('id', { count: 'exact', head: true }).gte('created_at', since30),
    ]);
    const adsData = st && st.env && st.env.meta_token ? await api('ads', { query: '&preset=last_7d' }).catch(() => null) : null;
    const out = [];
    const banner = connBanner(st); if (banner) out.push(banner);
    if (!posts) out.push(needSql());
    const list = posts || [];
    const now = new Date(), week = new Date(Date.now() + 7 * 86400e3);
    const due = isAuto(st) ? [] : list.filter(isDue);
    const upcoming = list.filter(p => ['programado', 'procesando', 'aprobado'].includes(p.status) && p.scheduled_at && new Date(p.scheduled_at) >= now && !due.includes(p)).slice(0, 6);
    const thisMonth = list.filter(p => p.status === 'publicado' && p.published_at && new Date(p.published_at).getMonth() === now.getMonth() && new Date(p.published_at).getFullYear() === now.getFullYear());
    const cur = adsData && adsData.account ? adsData.account.currency : 'USD';
    out.push(h('div', { class: 'mk-kpis' },
      kpi('Seguidores Instagram', st && st.ig && st.ig.followers_count != null ? num(st.ig.followers_count) : '—', st && st.ig && st.ig.username ? '@' + st.ig.username : 'sin conectar'),
      kpi('Programadas 7 días', String(list.filter(p => p.status === 'programado' && p.scheduled_at && new Date(p.scheduled_at) <= week && new Date(p.scheduled_at) >= now).length)),
      kpi('Ideas y borradores', String(list.filter(p => ['idea', 'borrador'].includes(p.status)).length)),
      kpi('Publicadas este mes', String(thisMonth.length)),
      kpi('Gasto en anuncios 7 días', adsData && adsData.totals ? money(adsData.totals.spend, cur) : adsData ? money(0, cur) : '—', adsData ? null : 'Meta Ads sin conectar'),
      kpi('Solicitudes artistas 30 días', artists.error ? '—' : String(artists.count), h('a', { href: '#artistas' }, 'Ver →')),
      kpi('Contactos web 30 días', leads.error ? '—' : String(leads.count)),
    ));
    const errs = list.filter(p => p.status === 'error');
    if (errs.length) out.push(notice(`⚠️ ${errs.length} publicación(es) con error. Ábrelas en el Calendario para ver el motivo.`, 'err'));

    if (due.length) {
      const today = h('div', { class: 'card mk-today' }, h('h3', { style: 'margin-top:0' }, '📲 Para publicar hoy'),
        h('p', { class: 'muted', style: 'margin-top:0' }, 'Ábrela, pulsa «Preparar para Instagram» (copia el texto y descarga los archivos), publícala desde la app y luego «Marcar como publicada».'));
      due.forEach(p => today.append(postRow(p, new Date(p.scheduled_at) < new Date(now.getFullYear(), now.getMonth(), now.getDate()) ? 'Atrasada' : null)));
      out.push(today);
    }
    const up = h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Próximas publicaciones'));
    if (!upcoming.length) up.append(h('p', { class: 'muted' }, 'No hay nada programado. Crea una publicación o pásale tus ideas a Claude.'));
    upcoming.forEach(p => up.append(postRow(p)));
    out.push(up);

    const f = h('form', { class: 'card grid', onsubmit: async e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const { error } = await sb.from('mk_posts').insert({ title: fd.get('title').trim(), notes: fd.get('notes').trim() || null, campaign: fd.get('campaign') || null, status: 'idea' });
      if (error) return alert(error.message);
      rerender();
    } },
      h('h3', { style: 'margin:0' }, '💡 Apunta una idea'),
      h('label', {}, 'Idea', h('input', { name: 'title', required: true, maxlength: '200', placeholder: 'Reel: de tarareo a canción con un cliente real' })),
      h('label', {}, 'Detalles (opcional)', h('textarea', { name: 'notes', rows: '2', maxlength: '5000', placeholder: 'Qué se ve, qué se oye, qué texto lleva…' })),
      h('label', {}, 'Campaña', h('select', { name: 'campaign' }, h('option', { value: '' }, '—'), CAMPAIGNS.map(c => h('option', {}, c)))),
      h('button', { class: 'btn btn-ghost', type: 'submit' }, 'Guardar idea'));
    out.push(f);
    return out;
  }

  function thumb(p, cls) {
    const m = (p.media || [])[0];
    if (!m) return h('div', { class: 'mk-thumb empty ' + (cls || '') }, KIND[p.kind] || 'Post');
    if (m.type === 'video') return h('video', { class: 'mk-thumb ' + (cls || ''), src: m.url + '#t=0.5', muted: true, preload: 'metadata' });
    return h('img', { class: 'mk-thumb ' + (cls || ''), src: m.url, alt: '', loading: 'lazy' });
  }
  function postRow(p, flag) {
    return h('button', { class: 'item', type: 'button', onclick: () => openEditor(p) },
      h('span', { class: 'row', style: 'flex-wrap:nowrap' }, thumb(p, 'sm'),
        h('span', {}, h('strong', {}, p.title), h('small', {}, `${KIND[p.kind]} · ${fmtWhen(p.scheduled_at)}${p.campaign ? ' · ' + p.campaign : ''}`))),
      h('span', { class: 'mk-badge ' + (flag ? 'error' : p.status) }, flag || STATUS[p.status]));
  }

  // ---------- Calendario ----------
  // ---------- Campañas listas para cargar (assets/campanas/<id>/campana.json, ver herramientas/exportar_campana.py) ----------
  const PACKS = ['artistas'];
  const packTag = id => `[campaña:${id}]`;
  const nextMonday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return d; };
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function packCard(id) {
    const box = h('div');
    if (posts.some(p => (p.notes || '').includes(packTag(id)))) return box;
    fetch(`/assets/campanas/${id}/campana.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(pack => {
      if (!pack) return;
      const start = h('input', { type: 'date', value: ymd(nextMonday()), style: 'width:auto' });
      const when = it => { const [y, m, d] = start.value.split('-').map(Number); const [hh, mm] = it.time.split(':').map(Number); return new Date(y, m - 1, d + it.day, hh, mm); };
      const list = h('ul', { class: 'mk-pack-list' });
      const paint = () => list.replaceChildren(...pack.items.filter(it => it.kind === 'post').map(it =>
        h('li', {}, h('b', {}, when(it).toLocaleDateString('es-CR', { weekday: 'short', day: 'numeric', month: 'short' })), ' · ', it.title.replace(/^.*?· /, ''))));
      start.addEventListener('change', paint); paint();
      const msg = h('p', { class: 'status-msg' });
      const go = h('button', { class: 'btn btn-gold', type: 'button', onclick: async () => {
        if (!start.value) return;
        go.disabled = true;
        try {
          for (const [i, it] of pack.items.entries()) {
            msg.className = 'status-msg ok'; msg.textContent = `Cargando ${i + 1}/${pack.items.length}: ${it.title}…`;
            const blob = await (await fetch(`/assets/campanas/${id}/${it.file}`)).blob();
            const path = `posts/campana-${id}/${Date.now()}-${it.file}`;
            const up = await sb.storage.from('marketing').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
            if (up.error) throw new Error(up.error.message);
            const url = sb.storage.from('marketing').getPublicUrl(path).data.publicUrl;
            const { error } = await sb.from('mk_posts').insert({ title: it.title, kind: it.kind, status: 'aprobado', campaign: pack.campaign,
              caption: it.caption || '', media: [{ url, path, type: 'image', w: it.w, h: it.h }], scheduled_at: when(it).toISOString(),
              notes: [it.notes, packTag(id)].filter(Boolean).join('\n') });
            if (error) throw new Error(error.message);
          }
          msg.textContent = '¡Listo! ✓ ' + pack.items.length + ' publicaciones en el calendario.';
          setTimeout(rerender, 900);
        } catch (e) { msg.className = 'status-msg err'; msg.textContent = 'No se pudo terminar: ' + e.message + ' (lo ya cargado quedó en el calendario).'; go.disabled = false; }
      } }, `Cargar ${pack.items.length} publicaciones`);
      box.replaceChildren(h('div', { class: 'card mk-pack' },
        h('h3', { style: 'margin-top:0' }, '📦 ' + pack.name + ' lista para cargar'),
        h('p', { class: 'muted', style: 'margin-top:0' }, `${pack.items.filter(i => i.kind === 'post').length} posts + ${pack.items.filter(i => i.kind === 'story').length} historias con imagen y texto. ${pack.note} Quedan como «Aprobado» con su fecha: ese día salen en «Para publicar hoy».`),
        h('label', { class: 'row', style: 'gap:10px' }, 'Empieza el', start), list, h('div', { class: 'row' }, go), msg));
    }).catch(() => {});
    return box;
  }

  function viewCalendario() {
    if (!posts) return needSql();
    const list = posts.filter(p => !filterCampaign || p.campaign === filterCampaign);
    const bar = h('div', { class: 'row mk-toolbar' },
      h('div', { class: 'mk-seg' }, [['tablero', 'Tablero'], ['mes', 'Mes'], ['lista', 'Lista']].map(([k, l]) =>
        h('button', { type: 'button', 'aria-pressed': String(calView === k), onclick: () => { calView = k; localStorage.setItem('mk.calView', k); rerender(); } }, l))),
      h('select', { style: 'width:auto', onchange: e => { filterCampaign = e.target.value; rerender(); } },
        h('option', { value: '' }, 'Todas las campañas'), CAMPAIGNS.map(c => h('option', { selected: c === filterCampaign }, c))));
    const packs = PACKS.map(packCard);
    if (calView === 'mes') return [packs, bar, monthGrid(list)];
    if (calView === 'lista') {
      const box = h('div', { class: 'list' });
      if (!list.length) box.append(h('p', { class: 'muted' }, 'Aún no hay publicaciones.'));
      list.slice().sort((a, b) => String(postDate(b) || b.created_at).localeCompare(String(postDate(a) || a.created_at))).forEach(p => box.append(postRow(p)));
      return [packs, bar, box];
    }
    return [packs, bar, board(list)];
  }

  function board(list) {
    const colOf = p => (p.status === 'procesando' || p.status === 'error') ? 'programado' : p.status;
    return h('div', { class: 'mk-board' }, COLS.map(col => {
      const items = list.filter(p => colOf(p) === col);
      const c = h('section', { class: 'mk-col', 'data-col': col,
        ondragover: e => { e.preventDefault(); c.classList.add('over'); },
        ondragleave: () => c.classList.remove('over'),
        ondrop: async e => {
          e.preventDefault(); c.classList.remove('over');
          const p = posts.find(x => x.id === e.dataTransfer.getData('text/plain'));
          if (!p || colOf(p) === col) return;
          if (col === 'publicado') return alert('Abre la tarjeta y pulsa «Marcar como publicada» (o «Publicar ahora» si hay conexión automática).');
          if (p.status === 'publicado') return alert('Esta publicación ya está en Instagram.');
          if (col === 'programado') { const why = scheduleProblem(p); if (why) return alert(why); }
          const { error } = await sb.from('mk_posts').update({ status: col }).eq('id', p.id);
          if (error) return alert(error.message);
          rerender();
        } },
      h('header', {}, h('span', {}, STATUS[col]), h('small', {}, String(items.length))),
      col === 'idea' ? h('button', { class: 'mk-add', type: 'button', onclick: () => openEditor(null, { status: 'idea' }) }, '＋ Idea') : null,
      items.map(p => h('article', { class: 'mk-card', draggable: 'true', ondragstart: e => e.dataTransfer.setData('text/plain', p.id), onclick: () => openEditor(p) },
        (p.media || []).length ? thumb(p) : null,
        h('div', { class: 'mk-card-b' },
          h('div', { class: 'row', style: 'gap:6px' }, h('span', { class: 'mk-chip' }, KIND[p.kind]), p.campaign ? h('span', { class: 'mk-chip ghost' }, p.campaign) : null,
            ['procesando', 'error'].includes(p.status) ? h('span', { class: 'mk-badge ' + p.status }, STATUS[p.status]) : null),
          h('strong', {}, p.title),
          h('small', { class: 'muted' }, fmtWhen(postDate(p)))))));
      return c;
    }));
  }

  function monthGrid(list) {
    const y = month.getFullYear(), m = month.getMonth();
    const first = new Date(y, m, 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
    const head = h('div', { class: 'row mk-monthbar' },
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { month = new Date(y, m - 1, 1); rerender(); } }, '‹'),
      h('strong', {}, (t => t.charAt(0).toUpperCase() + t.slice(1))(first.toLocaleDateString('es-CR', { month: 'long', year: 'numeric' }))),
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { month = new Date(y, m + 1, 1); rerender(); } }, '›'),
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { month = new Date(); month.setDate(1); rerender(); } }, 'Hoy'));
    const grid = h('div', { class: 'mk-month' }, ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => h('div', { class: 'mk-dow' }, d)));
    const today = new Date();
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      if (i >= 35 && d.getMonth() !== m) break;
      const dayPosts = list.filter(p => postDate(p) && sameDay(new Date(postDate(p)), d));
      grid.append(h('div', { class: 'mk-day' + (d.getMonth() !== m ? ' out' : '') + (sameDay(d, today) ? ' today' : ''),
        onclick: e => { if (e.target === e.currentTarget || e.target.classList.contains('mk-dnum')) { const at = new Date(d); at.setHours(18, 0, 0, 0); openEditor(null, { scheduled_at: at.toISOString(), status: 'borrador' }); } } },
        h('span', { class: 'mk-dnum' }, String(d.getDate())),
        dayPosts.map(p => h('button', { type: 'button', class: 'mk-ev ' + p.status, title: p.title, onclick: () => openEditor(p) },
          new Date(postDate(p)).toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' }) + ' ' + p.title))));
    }
    return [head, grid, h('p', { class: 'muted', style: 'font-size:.85rem' }, 'Toca un día vacío para crear una publicación a las 18:00.')];
  }

  function scheduleProblem(p) {
    if (!p.scheduled_at) return 'Ponle fecha y hora antes de programarla.';
    if (new Date(p.scheduled_at) < new Date(Date.now() - 60e3)) return 'La fecha ya pasó. Elige una fecha futura.';
    return mediaProblem(p);
  }
  function mediaProblem(p) {
    const media = p.media || [];
    if (!media.length) return 'Sube al menos una imagen o video.';
    if (p.kind === 'carrusel' && (media.length < 2 || media.length > 10)) return 'El carrusel necesita entre 2 y 10 archivos.';
    if (p.kind === 'reel' && media[0].type !== 'video') return 'Un Reel necesita un video.';
    if (p.kind !== 'carrusel' && media.length > 1) return `Un ${KIND[p.kind]} lleva un solo archivo (para varios, elige «Carrusel»).`;
    if ((p.caption || '').length > 2200) return 'El texto supera los 2200 caracteres.';
    if (hashtags(p.caption) > 30) return 'Máximo 30 hashtags.';
    if (p.kind === 'post' || p.kind === 'carrusel') {
      const bad = media.find(x => x.type === 'image' && x.w && x.h && (x.w / x.h < 0.79 || x.w / x.h > 1.92));
      if (bad) return 'En el feed las imágenes deben ir entre 4:5 (vertical) y 1.91:1 (horizontal). Para 9:16 usa «Story».';
    }
    return null;
  }

  // ---------- Editor ----------
  let dlg = null;
  function openEditor(post, defaults) {
    const p = post ? JSON.parse(JSON.stringify(post)) : { title: '', kind: 'post', status: 'borrador', campaign: '', caption: '', media: [], scheduled_at: null, notes: '', ...defaults };
    const folder = p.id || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
    const locked = p.status === 'publicado';
    if (!dlg) { dlg = h('dialog', { class: 'mk-dlg' }); document.body.append(dlg); dlg.addEventListener('close', () => dlg.replaceChildren()); }

    const msgEl = h('p', { class: 'status-msg' });
    const say = (t, ok) => { msgEl.textContent = t; msgEl.className = 'status-msg ' + (ok ? 'ok' : 'err'); };
    const f = {
      title: h('input', { maxlength: '200', required: true, value: p.title, placeholder: 'Ej.: Carrusel «Cómo nace un jingle»' }),
      kind: h('select', {}, Object.entries(KIND).map(([k, l]) => h('option', { value: k, selected: k === p.kind }, l))),
      campaign: h('select', {}, h('option', { value: '' }, '—'), CAMPAIGNS.map(c => h('option', { selected: c === p.campaign }, c))),
      status: h('select', { disabled: locked }, ['idea', 'borrador', 'aprobado'].concat(['programado', 'procesando', 'publicado', 'error'].includes(p.status) ? [p.status] : [])
        .map(k => h('option', { value: k, selected: k === p.status }, STATUS[k]))),
      when: h('input', { type: 'datetime-local', value: toLocalInput(p.scheduled_at) }),
      caption: h('textarea', { rows: '8', maxlength: '2200', placeholder: 'Texto de la publicación, con emojis, llamada a la acción y hashtags…' }),
      notes: h('textarea', { rows: '2', maxlength: '5000', placeholder: 'Notas internas: idea, referencias, qué grabar…' }),
    };
    f.caption.value = p.caption || ''; f.notes.value = p.notes || '';
    const counter = h('small', { class: 'muted' });
    const mediaBox = h('div', { class: 'mk-media' });
    const preview = h('div', { class: 'mk-phone' });

    const collect = () => ({ title: f.title.value.trim(), kind: f.kind.value, campaign: f.campaign.value || null, status: f.status.value,
      scheduled_at: f.when.value ? new Date(f.when.value).toISOString() : null, caption: f.caption.value, media: p.media, notes: f.notes.value.trim() || null });

    function paintCounter() {
      const n = f.caption.value.length, t = hashtags(f.caption.value);
      counter.textContent = `${n}/2200 caracteres · ${t}/30 hashtags`;
      counter.style.color = n > 2200 || t > 30 ? '#f08f8f' : '';
    }
    function paintPreview() {
      const m = p.media[0], tall = f.kind.value === 'story' || f.kind.value === 'reel';
      preview.className = 'mk-phone' + (tall ? ' tall' : '');
      const media = !m ? h('div', { class: 'mk-ph-empty' }, 'Sin imagen') : m.type === 'video'
        ? h('video', { src: m.url, muted: true, loop: true, autoplay: true, playsinline: true }) : h('img', { src: m.url, alt: '' });
      preview.replaceChildren(
        h('div', { class: 'mk-ph-top' }, h('span', { class: 'mk-ph-av' }), h('b', {}, 'beats2me'), p.media.length > 1 ? h('small', {}, `1/${p.media.length}`) : null),
        h('div', { class: 'mk-ph-media' }, media),
        tall ? null : h('p', { class: 'mk-ph-cap' }, h('b', {}, 'beats2me '), (f.caption.value || '').slice(0, 220) + ((f.caption.value || '').length > 220 ? '… más' : '')));
    }
    function paintMedia() {
      mediaBox.replaceChildren(...p.media.map((m, i) => h('figure', {},
        m.type === 'video' ? h('video', { src: m.url, muted: true, preload: 'metadata' }) : h('img', { src: m.url, alt: '' }),
        h('figcaption', {}, m.w ? `${m.w}×${m.h}` : (m.type === 'video' ? 'video' : '')),
        locked ? null : h('div', { class: 'mk-media-act' },
          i > 0 ? h('button', { type: 'button', title: 'Mover a la izquierda', onclick: () => { p.media.splice(i - 1, 0, p.media.splice(i, 1)[0]); paintMedia(); } }, '←') : null,
          h('button', { type: 'button', title: 'Quitar', onclick: () => { p.media.splice(i, 1); paintMedia(); } }, '✕')))),
        locked ? '' : h('label', { class: 'mk-drop' }, '＋ Subir imagen o video', h('small', {}, 'JPG/PNG (se convierte a JPG) o MP4 · máx. 50 MB'),
          h('input', { type: 'file', accept: 'image/jpeg,image/png,video/mp4,video/quicktime', multiple: true, onchange: e => upload([...e.target.files]) })));
      paintPreview();
    }
    async function upload(files) {
      for (const file of files) {
        try {
          say('Subiendo ' + file.name + '…', true);
          let blob = file, ext = 'jpg', meta = { type: 'image' };
          if (file.type.startsWith('video/')) {
            if (file.size > 50 * 1024 * 1024) throw new Error('El video pesa más de 50 MB.');
            ext = file.type === 'video/quicktime' ? 'mov' : 'mp4'; meta = { type: 'video' };
          } else {
            const r = await toJpeg(file); blob = r.blob; meta = { type: 'image', w: r.w, h: r.h };
          }
          const path = `posts/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error } = await sb.storage.from('marketing').upload(path, blob, { contentType: meta.type === 'video' ? file.type : 'image/jpeg', upsert: false });
          if (error) throw new Error(error.message);
          const { data } = sb.storage.from('marketing').getPublicUrl(path);
          p.media.push({ url: data.publicUrl, path, ...meta });
          paintMedia();
          say('Archivo subido ✓', true);
        } catch (e) { say('No se pudo subir: ' + e.message, false); }
      }
    }
    async function save(extra) {
      const data = { ...collect(), ...extra };
      if (!data.title) { say('Ponle un título.', false); return null; }
      let res;
      if (p.id) res = await sb.from('mk_posts').update(data).eq('id', p.id).select('*').single();
      else res = await sb.from('mk_posts').insert(data).select('*').single();
      if (res.error) { say(res.error.message, false); return null; }
      Object.assign(p, res.data);
      return res.data;
    }

    const btn = (label, cls, fn) => h('button', { class: 'btn ' + cls, type: 'button', onclick: async e => { const b = e.currentTarget; b.disabled = true; try { await fn(); } finally { b.disabled = false; } } }, label);
    const actions = h('div', { class: 'row' });
    const manualBox = h('div');
    const autoActions = () => [
      btn('📅 Programar', 'btn-gold', async () => {
        const why = scheduleProblem(collect()); if (why) return say(why, false);
        if (await save({ status: 'programado', last_error: null })) { say('Programada ✓ Se publicará sola a esa hora (se revisa cada 15 min).', true); rerender(); }
      }),
      btn('🚀 Publicar ahora', 'btn-ok', async () => {
        const why = mediaProblem(collect()); if (why) return say(why, false);
        if (!confirm('¿Publicar AHORA en Instagram @beats2me? Se verá públicamente.')) return;
        const saved = await save(); if (!saved) return;
        say('Publicando en Instagram…', true);
        try {
          const r = await api('publish', { method: 'POST', body: { id: saved.id } });
          if (r.state === 'publicado') { say('¡Publicado! ✓', true); if (r.permalink) window.open(r.permalink, '_blank', 'noopener'); }
          else if (r.state === 'procesando') say('Instagram está procesando el video. Se publicará solo en los próximos minutos.', true);
          else say('Instagram devolvió un error: ' + r.error, false);
        } catch (e) { say(e.message, false); }
        rerender();
      })];
    const manualActions = () => [
      btn('📅 Agendar', 'btn-ghost', async () => {
        const why = scheduleProblem(collect()); if (why) return say(why, false);
        if (await save({ status: 'programado', last_error: null })) { say('Agendada ✓ Ese día aparecerá en «Para publicar hoy» del Resumen.', true); rerender(); }
      }),
      btn('📲 Preparar para Instagram', 'btn-gold', async () => {
        const c = collect(), why = mediaProblem(c); if (why) return say(why, false);
        const copied = c.caption.trim() ? await copyText(c.caption) : false;
        say('Preparando archivos…', true);
        let files;
        try { files = await mediaFiles(c); } catch (e) { return say(e.message, false); }
        const txt = (copied ? 'Texto copiado ✓ ' : c.caption.trim() ? 'No se pudo copiar el texto: usa «Copiar texto». ' : '');
        if (canShareFiles(files)) {
          manualBox.replaceChildren(h('button', { class: 'btn btn-gold', type: 'button', onclick: async () => {
            try { await navigator.share({ files }); say('Listo ✓ Abre Instagram, crea la publicación con esos archivos en ese orden y pega el texto.', true); }
            catch (e) { if (e.name !== 'AbortError') { downloadFiles(files); say('Descargando ' + files.length + ' archivo(s)…', true); } }
          } }, `⬇️ Guardar / compartir ${files.length} archivo(s)`));
          say(txt + 'Ahora pulsa «Guardar / compartir» para guardarlos en Fotos o mandarlos a Instagram.', true);
        } else {
          downloadFiles(files);
          say(txt + `Descargando ${files.length} archivo(s) en orden (${files.map(x => x.name).join(', ')}). Súbelos a Instagram en ese orden y pega el texto.`, true);
        }
      }),
      btn('📋 Copiar texto', 'btn-ghost', async () => {
        const t = f.caption.value; if (!t.trim()) return say('No hay texto para copiar.', false);
        say(await copyText(t) ? 'Texto copiado ✓' : 'No se pudo copiar: selecciona el texto y cópialo a mano.', true);
      }),
      p.id ? btn('✅ Marcar como publicada', 'btn-ok', async () => {
        const link = prompt('¿Ya está en Instagram? Pega el enlace de la publicación (opcional; déjalo vacío si no lo tienes):', '');
        if (link === null) return;
        const url = link.trim();
        if (url && !/^https:\/\/(www\.)?instagram\.com\//i.test(url)) return say('El enlace debe ser de instagram.com.', false);
        if (await save({ status: 'publicado', published_at: new Date().toISOString(), ig_permalink: url || null, last_error: null })) { say('Marcada como publicada ✓', true); dlg.close(); rerender(); }
      }) : null];
    if (!locked) {
      actions.append(btn('Guardar', 'btn-ghost', async () => { if (await save()) { say('Guardado ✓', true); rerender(); } }));
      const slot = h('span', { class: 'row', style: 'display:contents' });
      actions.append(slot);
      getStatus().then(st => slot.replaceChildren(...(isAuto(st) ? autoActions() : manualActions()).filter(Boolean)));
    }
    actions.append(
      btn('Duplicar', 'btn-ghost', async () => {
        const c = collect();
        const { error } = await sb.from('mk_posts').insert({ ...c, title: c.title + ' (copia)', status: 'borrador', scheduled_at: null });
        if (error) return say(error.message, false);
        dlg.close(); rerender();
      }),
      p.id ? btn('Borrar', 'btn-danger', async () => {
        if (!confirm(locked ? '¿Borrar del calendario? (En Instagram seguirá publicada.)' : '¿Borrar esta publicación y sus archivos?')) return;
        if (!locked && p.media.length) await sb.storage.from('marketing').remove(p.media.map(m => m.path).filter(Boolean));
        await sb.from('mk_posts').delete().eq('id', p.id);
        dlg.close(); rerender();
      }) : null,
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => dlg.close() }, 'Cerrar'));

    dlg.replaceChildren(h('div', { class: 'mk-dlg-in' },
      h('div', { class: 'mk-dlg-form grid' },
        h('div', { class: 'row', style: 'justify-content:space-between' }, h('h2', { style: 'margin:0' }, p.id ? 'Editar publicación' : 'Nueva publicación'),
          h('span', { class: 'mk-badge ' + p.status }, STATUS[p.status])),
        p.status === 'error' && p.last_error ? notice('Último error: ' + p.last_error, 'err') : null,
        locked && p.ig_permalink ? h('a', { class: 'btn btn-ghost', href: p.ig_permalink, target: '_blank', rel: 'noopener' }, 'Ver en Instagram ↗') : null,
        h('label', {}, 'Título interno', f.title),
        h('div', { class: 'mk-3' }, h('label', {}, 'Formato', f.kind), h('label', {}, 'Campaña', f.campaign), h('label', {}, 'Estado', f.status)),
        h('label', {}, 'Fecha y hora de publicación', f.when),
        h('div', {}, h('label', {}, 'Imágenes / video'), mediaBox),
        h('label', {}, 'Texto (caption)', f.caption), counter,
        h('label', {}, 'Notas internas', f.notes),
        msgEl, manualBox, actions),
      h('aside', {}, h('small', { class: 'muted' }, 'Vista previa'), preview)));
    f.caption.addEventListener('input', () => { paintCounter(); paintPreview(); });
    f.kind.addEventListener('change', paintPreview);
    paintCounter(); paintMedia();
    dlg.showModal();
  }

  function toJpeg(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, 1440 / img.naturalWidth);
        const w = Math.round(img.naturalWidth * scale), hh = Math.round(img.naturalHeight * scale);
        const c = document.createElement('canvas'); c.width = w; c.height = hh;
        const ctx = c.getContext('2d'); ctx.fillStyle = '#080808'; ctx.fillRect(0, 0, w, hh); ctx.drawImage(img, 0, 0, w, hh);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? resolve({ blob: b, w, h: hh }) : reject(new Error('no se pudo convertir la imagen')), 'image/jpeg', 0.92);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('imagen no válida')); };
      img.src = url;
    });
  }

  // ---------- Instagram ----------
  async function viewInstagram() {
    const st = await getStatus();
    if (!isAuto(st)) return [notice('Modo manual: el panel no está conectado a Instagram, así que las estadísticas se ven en la app de Instagram → Panel profesional. Aquí preparas y marcas las publicaciones.', ''),
      h('a', { class: 'btn btn-ghost', href: 'https://www.instagram.com/beats2me/', target: '_blank', rel: 'noopener' }, 'Abrir @beats2me ↗')];
    let d;
    try { d = await api('instagram'); } catch (e) { return [notice('No se pudo leer Instagram: ' + e.message, 'err'), h('a', { class: 'btn btn-ghost', href: '#marketing/conexion' }, 'Revisar conexión →')]; }
    const pr = d.profile, a = d.account28d || {};
    const out = [h('div', { class: 'card mk-profile' },
      pr.profile_picture_url ? h('img', { src: pr.profile_picture_url, alt: '' }) : null,
      h('div', {}, h('h3', { style: 'margin:0' }, '@' + pr.username), h('p', { class: 'muted', style: 'margin:4px 0' }, pr.biography || ''),
        h('a', { href: 'https://www.instagram.com/' + pr.username + '/', target: '_blank', rel: 'noopener' }, 'Abrir perfil ↗')))];
    out.push(h('div', { class: 'mk-kpis' },
      kpi('Seguidores', num(pr.followers_count)), kpi('Siguiendo', num(pr.follows_count)), kpi('Publicaciones', num(pr.media_count)),
      kpi('Alcance 28 días', num(a.reach)), kpi('Interacciones 28 días', num(a.total_interactions)), kpi('Visitas al perfil 28 días', num(a.profile_views)), kpi('Clics al sitio 28 días', num(a.website_clicks))));
    const grid = h('div', { class: 'mk-grid' });
    (d.media || []).forEach(m => {
      const src = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url;
      const i = m.insights || {};
      grid.append(h('a', { class: 'mk-ig', href: m.permalink, target: '_blank', rel: 'noopener' },
        src ? h('img', { src, alt: '', loading: 'lazy' }) : h('div', { class: 'mk-thumb empty' }, m.media_type),
        h('div', { class: 'mk-ig-b' },
          h('small', { class: 'muted' }, new Date(m.timestamp).toLocaleDateString('es-CR', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + (m.media_product_type === 'REELS' ? 'Reel' : m.media_type === 'CAROUSEL_ALBUM' ? 'Carrusel' : 'Post')),
          h('div', { class: 'stats' }, h('span', {}, '♥ ', h('b', {}, num(m.like_count))), h('span', {}, '💬 ', h('b', {}, num(m.comments_count))),
            i.reach != null ? h('span', {}, 'Alcance ', h('b', {}, num(i.reach))) : null, i.saved != null ? h('span', {}, 'Guardados ', h('b', {}, num(i.saved))) : null,
            i.shares != null ? h('span', {}, 'Compartidos ', h('b', {}, num(i.shares))) : null))));
    });
    out.push(h('h3', {}, 'Últimas publicaciones'), grid);
    return out;
  }

  // ---------- Anuncios ----------
  const actionVal = (ins, types) => { if (!ins || !ins.actions) return null; const a = ins.actions.find(x => types.includes(x.action_type)); return a ? Number(a.value) : null; };
  const LEAD = ['lead', 'onsite_conversion.lead_grouped', 'offsite_conversion.fb_pixel_lead'];
  const MSG = ['onsite_conversion.messaging_conversation_started_7d'];
  const OBJ = { OUTCOME_LEADS: 'Clientes potenciales', OUTCOME_ENGAGEMENT: 'Interacción', OUTCOME_TRAFFIC: 'Tráfico', OUTCOME_AWARENESS: 'Reconocimiento', OUTCOME_SALES: 'Ventas', OUTCOME_APP_PROMOTION: 'App' };

  async function viewAnuncios() {
    const presetSel = h('select', { style: 'width:auto', onchange: e => { adsPreset = e.target.value; rerender(); } },
      Object.entries(PRESETS).map(([k, l]) => h('option', { value: k, selected: k === adsPreset }, l)));
    let d;
    try { d = await api('ads', { query: '&preset=' + adsPreset }); } catch (e) {
      if (e.status === 503) return [notice('Meta Ads no está conectado. Tu cuenta publicitaria está restringida por Meta; cuando la habiliten, se conecta en la pestaña Conexión. Mientras tanto, el calendario y la publicación en Instagram funcionan con normalidad.', 'warn'),
        h('a', { class: 'btn btn-ghost', href: 'https://www.facebook.com/accountquality', target: '_blank', rel: 'noopener' }, 'Ver estado de la cuenta en Meta ↗')];
      return [notice('No se pudieron leer los anuncios: ' + e.message, 'err'), h('a', { class: 'btn btn-ghost', href: '#marketing/conexion' }, 'Revisar conexión →')];
    }
    const cur = d.account.currency, t = d.totals || {};
    const manager = 'https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=' + (d.account.id || '').replace('act_', '');
    const leads = actionVal(t, LEAD), msgs = actionVal(t, MSG);
    const out = [h('div', { class: 'row mk-toolbar' }, presetSel,
      h('a', { class: 'btn btn-ghost', href: manager, target: '_blank', rel: 'noopener' }, 'Abrir Administrador de anuncios ↗'),
      h('span', { class: 'muted' }, `${d.account.name} · ${cur}${d.account.account_status !== 1 ? ' · ⚠️ cuenta no activa' : ''}`))];
    out.push(h('div', { class: 'mk-kpis' },
      kpi('Gasto', money(t.spend || 0, cur)), kpi('Alcance', num(t.reach)), kpi('Impresiones', num(t.impressions)),
      kpi('Clics en enlace', num(t.inline_link_clicks)), kpi('CTR', t.ctr ? num(t.ctr) + ' %' : '—'), kpi('CPC', t.cpc ? money(t.cpc, cur) : '—'),
      kpi('Leads', num(leads), leads ? money(t.spend / leads, cur) + ' c/u' : null), kpi('Conversaciones', num(msgs), msgs ? money(t.spend / msgs, cur) + ' c/u' : null)));

    const table = h('table', { class: 'mk-table' }, h('thead', {}, h('tr', {}, ['Campaña', 'Estado', 'Presupuesto', 'Gasto', 'Resultados', 'CTR', ''].map(x => h('th', {}, x)))));
    const tb = h('tbody');
    if (!d.campaigns.length) tb.append(h('tr', {}, h('td', { colspan: '7', class: 'muted' }, 'Aún no hay campañas. Claude puede crearlas en pausa para que las revises, o créalas en el Administrador de anuncios.')));
    d.campaigns.forEach(c => {
      const i = c.insights || {}, res = actionVal(i, LEAD) ?? actionVal(i, MSG) ?? (i.inline_link_clicks != null ? Number(i.inline_link_clicks) : null);
      const active = c.status === 'ACTIVE';
      const budget = c.daily_budget ? money(c.daily_budget / 100, cur) + '/día' : c.lifetime_budget ? money(c.lifetime_budget / 100, cur) + ' total' : 'En conjuntos';
      tb.append(h('tr', {},
        h('td', {}, h('strong', {}, c.name), h('small', { class: 'muted', style: 'display:block' }, OBJ[c.objective] || c.objective)),
        h('td', {}, h('span', { class: 'mk-badge ' + (c.effective_status === 'ACTIVE' ? 'publicado' : 'borrador') }, (c.effective_status || c.status).replace(/_/g, ' ').toLowerCase())),
        h('td', {}, budget), h('td', {}, money(i.spend || 0, cur)),
        h('td', {}, num(res), res && i.spend ? h('small', { class: 'muted', style: 'display:block' }, money(i.spend / res, cur) + ' c/u') : null),
        h('td', {}, i.ctr ? num(i.ctr) + ' %' : '—'),
        h('td', {}, h('button', { class: 'btn ' + (active ? 'btn-warn' : 'btn-ok'), type: 'button', onclick: async e => {
          if (!active && !confirm(`¿Activar «${c.name}»? Empezará a gastar dinero según su presupuesto.`)) return;
          e.currentTarget.disabled = true;
          try { await api('campaign', { method: 'POST', body: { id: c.id, status: active ? 'PAUSED' : 'ACTIVE' } }); } catch (err) { alert(err.message); }
          rerender();
        } }, active ? 'Pausar' : 'Activar'))));
    });
    table.append(tb);
    out.push(h('div', { class: 'card', style: 'overflow:auto' }, table));
    return out;
  }

  // ---------- Conexión ----------
  async function viewConexion() {
    const [st] = await Promise.all([getStatus(true), loadPosts()]);
    const ok = (good, label, detail, optional) => h('li', { class: good ? 'ok' : optional ? 'opt' : 'no' }, h('b', {}, (good ? '✓ ' : optional ? '○ ' : '✗ ') + label), detail ? h('span', {}, detail) : null);
    const env = (st && st.env) || {};
    const perms = st.permissions || [];
    const missing = REQUIRED_PERMS.filter(x => !perms.includes(x));
    const igOk = !!(st.ig && st.ig.username), auto = isAuto(st);
    const checks = h('ul', { class: 'mk-checks' },
      ok(!!posts, 'Base de datos de Marketing (Supabase)', posts ? 'Tablas y archivos listos.' : 'Ejecuta supabase/marketing.sql en Supabase → SQL Editor.'),
      auto ? null : ok(true, 'Modo manual activo', 'Preparas la publicación aquí («Preparar para Instagram» copia el texto y descarga los archivos), la subes desde la app de Instagram y pulsas «Marcar como publicada». Sin costos ni conexiones.'),
      auto ? ok(igOk, 'Instagram', igOk ? `@${st.ig.username} · ${num(st.ig.followers_count)} seguidores · ${{ facebook: 'vía portafolio de Meta', instagram: 'vía inicio de sesión de Instagram', windsor: 'vía Windsor.ai' }[st.mode]}` : (st.ig && st.ig.error) || '')
        : ok(false, 'Instagram automático (opcional)', 'Sin conectar. No hace falta para usar el panel.', true),
      auto ? ok(env.service && env.cron, 'Publicación automática (Vercel + GitHub)', env.service && env.cron ? 'Vercel listo. Comprueba que CRON_SECRET también esté en GitHub.' : 'Falta ' + [!env.service && 'SUPABASE_SERVICE_ROLE_KEY', !env.cron && 'CRON_SECRET'].filter(Boolean).join(' y ') + ' en Vercel.') : null,
      env.meta_token
        ? ok(!!(st.ads && st.ads.name) && !missing.length, 'Meta Ads', st.ads && st.ads.name ? `${st.ads.name} · ${st.ads.currency}${missing.length ? ' · faltan permisos: ' + missing.join(', ') : ''}` : (st.ads && st.ads.error) || '')
        : ok(false, 'Meta Ads (opcional)', 'Sin conectar: la cuenta publicitaria está restringida por Meta. El resto del panel funciona igual.', true));
    if (st.error) checks.prepend(h('li', { class: 'no' }, h('b', {}, '✗ API del panel'), h('span', {}, st.error)));

    const secretOut = h('input', { readonly: true, placeholder: 'Pulsa «Generar» y copia el valor' });
    const gen = h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => {
      const a = new Uint8Array(30); crypto.getRandomValues(a);
      secretOut.value = Array.from(a, b => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 56]).join('');
      secretOut.select();
    } }, 'Generar');
    const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);

    const cronSteps = [
      h('li', {}, h('b', {}, 'Vercel: guardar las claves. '), link('https://vercel.com/dashboard', 'Vercel'), ' → proyecto beats2me → Settings → Environment Variables (Production):',
        h('ul', {},
          h('li', {}, h('code', {}, 'WINDSOR_API_KEY'), ' = la clave del paso 2.'),
          h('li', {}, h('code', {}, 'SUPABASE_SERVICE_ROLE_KEY'), ' = Supabase → Project Settings → API Keys → clave secreta (secret / service_role). Solo vive en Vercel, nunca en la web.'),
          h('li', {}, h('code', {}, 'CRON_SECRET'), ' = una contraseña larga. Genérala aquí: ', h('span', { class: 'linkbox', style: 'margin-top:6px' }, secretOut, gen))),
        'Después: Deployments → el último → «⋯» → «Redeploy» para que tome las claves.'),
      h('li', {}, h('b', {}, 'GitHub: activar la publicación automática. '), link('https://github.com/davidcastrosanchez1/beats2me/settings/secrets/actions/new', 'GitHub → Settings → Secrets → Actions → New secret'),
        ': nombre ', h('code', {}, 'CRON_SECRET'), ', el mismo valor que en Vercel. GitHub revisará cada 15 minutos lo que esté «Programado» y lo publicará.'),
      h('li', {}, h('b', {}, 'Probar. '), 'Pulsa «Volver a comprobar»: todo debe salir en verde (Meta Ads puede quedar en gris). Luego crea una publicación de prueba y pulsa «Publicar ahora».')];

    const steps = h('ol', { class: 'mk-steps' },
      h('li', {}, h('b', {}, 'Supabase: crear las tablas. '), 'SQL Editor → pega el contenido de ', link('https://raw.githubusercontent.com/davidcastrosanchez1/beats2me/main/supabase/marketing.sql', 'supabase/marketing.sql'), ' → Run. (Si ya lo hiciste, no hace falta repetirlo.)'),
      h('li', {}, h('b', {}, 'Windsor.ai: clave y permiso para publicar. '),
        h('ol', {},
          h('li', {}, 'En ', link('https://onboard.windsor.ai/app/team-management', 'Windsor → Settings → API Access'), ' copia tu ', h('b', {}, 'API key'), '. No la pegues en ningún chat, solo en Vercel.'),
          h('li', {}, 'En esa misma sección activa ', h('b', {}, '«Enable write actions for Claude, ChatGPT & API»'), ': sin eso, el panel puede leer pero no publicar.'),
          h('li', {}, 'Comprueba en Windsor que la cuenta de Instagram @beats2me sigue conectada. El plan gratuito permite 1 fuente; si quieres más fuentes (Google Ads, etc.) hace falta un plan de pago.'))),
      ...cronSteps);

    const igAppGuide = h('details', { class: 'card' }, h('summary', { style: 'cursor:pointer;font-weight:800' }, 'Alternativa: app propia de Instagram (requiere portafolio de Meta sin restricciones)'),
      h('ol', { class: 'mk-steps' },
        h('li', {}, 'En ', link('https://developers.facebook.com/apps', 'developers.facebook.com/apps'), ' crea una app con el caso de uso «Administrar mensajes y contenido en Instagram» y vincúlala a un portafolio.'),
        h('li', {}, 'Instagram API → «API setup with Unified login» → «Generate access tokens» → agrega @beats2me y genera el token (permisos ', h('code', {}, 'instagram_business_basic, instagram_business_content_publish, instagram_business_manage_insights'), ').'),
        h('li', {}, 'Guárdalo en Vercel como ', h('code', {}, 'INSTAGRAM_ACCESS_TOKEN'), ' y vuelve a desplegar. Tiene prioridad sobre Windsor y el panel lo renueva solo cada semana.')));

    const adsGuide = h('details', { class: 'card' }, h('summary', { style: 'cursor:pointer;font-weight:800' }, 'Meta Ads: cuando Meta habilite la publicidad'),
      h('p', { class: 'muted' }, 'Requiere un portafolio de Meta sin restricciones. En Configuración del negocio → Usuarios del sistema: crea «Beats2me Panel» (Administrador), asígnale la Página, @beats2me y la cuenta publicitaria con control total, y genera un token sin caducidad con estos permisos:'),
      h('p', {}, h('code', {}, REQUIRED_PERMS.join(', '))),
      h('p', { class: 'muted' }, 'Guárdalo en Vercel como META_ACCESS_TOKEN (y META_AD_ACCOUNT_ID si la cuenta de anuncios es nueva) y vuelve a desplegar. Con ese token el panel usa el portafolio para todo: Instagram y anuncios.'));

    const manualGuide = h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Cómo publicar (modo manual)'),
      h('ol', { class: 'mk-steps' },
        h('li', {}, h('b', {}, 'Crea o abre la publicación '), 'en el Calendario: imágenes o video, texto y fecha. «📅 Agendar» la deja en el calendario para ese día.'),
        h('li', {}, h('b', {}, 'El día que toca, '), 'aparece en el Resumen como «Para publicar hoy». Ábrela y pulsa «📲 Preparar para Instagram»: copia el texto y descarga los archivos en orden (en el celular te deja guardarlos en Fotos o mandarlos a Instagram).'),
        h('li', {}, h('b', {}, 'En Instagram '), 'crea la publicación con esos archivos, pega el texto y publica.'),
        h('li', {}, h('b', {}, 'De vuelta aquí, '), 'pulsa «✅ Marcar como publicada» (puedes pegar el enlace del post). Pasa a la columna «Publicado».')));
    const autoGuide = h('details', { class: 'card' }, h('summary', { style: 'cursor:pointer;font-weight:800' }, 'Opcional: publicación automática con Windsor.ai (de pago después de 30 días)'), steps);
    return [h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Estado'), checks,
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: rerender }, 'Volver a comprobar')),
      auto ? h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Publicación automática con Windsor.ai'), steps) : manualGuide,
      auto ? null : autoGuide, igAppGuide, adsGuide];
  }

  window.B2MMarketing = { init(ctx) { sb = ctx.sb; }, render };
})();
