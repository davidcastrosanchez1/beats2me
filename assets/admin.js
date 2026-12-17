/* Panel privado de Beats2me Escucha (/admin). Requiere login de Supabase y estar en public.admins. */
(function () {
  const CFG = window.B2M_SUPABASE;
  const sb = window.supabase.createClient(CFG.url, CFG.key);
  const SITE = 'https://www.beats2me.com';
  const $ = id => document.getElementById(id);
  const views = ['loading', 'loginView', 'deniedView', 'listView', 'detailView', 'artistsView', 'marketingView'];
  const show = v => views.forEach(id => $(id).classList.toggle('hidden', id !== v));
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const fmtDate = iso => iso ? new Date(iso).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
  const STATUS = { pendiente: 'Pendiente', aprobada: 'Aprobada', cambios: 'Cambios pedidos' };
  let projects = [], current = null, ready = false, artists = null;

  function el(tag, attrs, text) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (text != null) n.textContent = text;
    return n;
  }
  function msg(id, text, ok) { $(id).textContent = text; $(id).className = `status-msg ${ok ? 'ok' : 'err'}`; }

  const SHORT_HELP = 'Ese es un enlace corto (on.soundcloud.com) y el reproductor no lo acepta. Ábrelo en Safari, espera a que cargue la canción y copia la dirección completa de la barra (soundcloud.com/…/s-XXXX).';
  function cleanSC(raw) {
    let u;
    try { u = new URL(String(raw || '').trim()); } catch (e) { return { err: 'Pega un enlace de soundcloud.com' }; }
    if (u.hostname === 'on.soundcloud.com') return { err: SHORT_HELP };
    if (u.hostname === 'm.soundcloud.com' || u.hostname === 'www.soundcloud.com') u.hostname = 'soundcloud.com';
    if (u.hostname !== 'soundcloud.com' || u.pathname.split('/').filter(Boolean).length < 2) return { err: 'Pega el enlace de una canción de soundcloud.com' };
    const secret = u.searchParams.get('secret_token');
    return { url: 'https://soundcloud.com' + u.pathname.replace(/\/$/, '') + (secret ? '?secret_token=' + encodeURIComponent(secret) : '') };
  }

  async function checkSC(url) {
    try {
      const r = await fetch('/api/soundcloud-resolve?url=' + encodeURIComponent(url));
      if (r.ok) return null;
      const j = await r.json().catch(() => ({}));
      return 'SoundCloud: ' + (j.error || 'no se pudo leer la canción') + '. Revisa que el enlace sea de una canción tuya.';
    } catch (e) { return null; }
  }

  async function boot() {
    const { data: { session } } = await sb.auth.getSession();
    $('logoutBtn').classList.toggle('hidden', !session);
    if (!session) return show('loginView');
    const { data: isAdmin, error } = await sb.rpc('is_admin');
    if (error || !isAdmin) {
      // No es administrador: se cierra la sesión para que no quede abierta.
      await sb.auth.signOut();
      $('logoutBtn').classList.add('hidden');
      msg('loginMsg', 'Esta cuenta no es administradora de Beats2me.', false);
      return show('loginView');
    }
    ready = true;
    window.B2MMarketing.init({ sb, el });
    await Promise.all([loadProjects(), loadArtists()]);
    route();
  }

  async function loadProjects() {
    const { data, error } = await sb.from('projects')
      .select('id,created_at,title,client_name,notes,share_code,active,versions(id,created_at,label,soundcloud_url,notes,status,status_at,comments(id,created_at,author,name,body,at_seconds),plays(session,started_at,updated_at,max_seconds))')
      .order('created_at', { ascending: false });
    if (error) { alert('Error al cargar: ' + error.message); return; }
    projects = data.map(p => ({ ...p, versions: p.versions.sort((a, b) => b.created_at.localeCompare(a.created_at)) }));
  }

  function lastActivity(p) {
    const dates = [p.created_at];
    p.versions.forEach(v => { dates.push(v.created_at, v.status_at); v.comments.forEach(c => dates.push(c.created_at)); v.plays.forEach(x => dates.push(x.updated_at)); });
    return dates.filter(Boolean).sort().pop();
  }

  function renderList() {
    const box = $('projects');
    box.replaceChildren();
    if (!projects.length) { box.append(el('p', { class: 'muted' }, 'Aún no hay proyectos. Crea el primero arriba.')); }
    projects.forEach(p => {
      const b = el('button', { class: 'item', type: 'button' });
      const left = el('span');
      left.append(el('strong', {}, p.title), el('small', {}, `${p.client_name || 'Sin cliente'} · ${p.versions.length} versión(es)${p.active ? '' : ' · enlace desactivado'}`));
      const right = el('span', { style: 'text-align:right' });
      const v = p.versions[0];
      if (v) { const s = el('span', { class: `badge ${v.status}` }, STATUS[v.status]); right.append(s); }
      right.append(el('small', {}, 'Actividad: ' + fmtDate(lastActivity(p))));
      b.append(left, right);
      b.addEventListener('click', () => { location.hash = p.id; });
      box.append(b);
    });
    show('listView');
  }

  function renderDetail(p) {
    current = p;
    $('dClient').textContent = p.client_name || 'Sin cliente';
    $('dTitle').textContent = p.title;
    const link = `${SITE}/escuchar/${p.share_code}`;
    $('shareLink').value = link;
    $('openBtn').href = link;
    $('waBtn').href = 'https://wa.me/?text=' + encodeURIComponent(`Hola${p.client_name ? ' ' + p.client_name : ''}, aquí puedes escuchar «${p.title}» y dejarme tus comentarios: ${link}`);
    $('activeChk').checked = p.active;
    $('notesForm').notes.value = p.notes || '';
    $('versionForm').label.placeholder = `Demo ${p.versions.length + 1}`;

    const box = $('versions');
    box.replaceChildren();
    p.versions.forEach(v => {
      const card = el('article', { class: 'card' });
      const head = el('div', { class: 'row', style: 'justify-content:space-between' });
      head.append(el('h3', { style: 'margin:0' }, v.label), el('span', { class: `badge ${v.status}` }, STATUS[v.status]));
      card.append(head, el('p', { class: 'muted', style: 'margin:4px 0' }, 'Subida: ' + fmtDate(v.created_at)));
      if (v.notes) card.append(el('p', { class: 'notes' }, v.notes));
      const a = el('a', { href: v.soundcloud_url, target: '_blank', rel: 'noopener' }, 'Abrir en SoundCloud ↗');
      card.append(a);
      if (/^https:\/\/on\.soundcloud\.com\//.test(v.soundcloud_url)) card.append(el('p', { class: 'status-msg err' }, '⚠️ ' + SHORT_HELP + ' Usa «Cambiar enlace».'));

      const plays = v.plays || [];
      const stats = el('div', { class: 'stats', style: 'margin:12px 0' });
      const last = plays.map(x => x.updated_at).sort().pop();
      const maxS = plays.reduce((m, x) => Math.max(m, Number(x.max_seconds)), 0);
      [['Escuchas', String(plays.length)], ['Última', fmtDate(last)], ['Llegó hasta', plays.length ? fmt(maxS) : '—']].forEach(([k, val]) => {
        const s = el('span'); s.append(document.createTextNode(k + ': '), el('b', {}, val)); stats.append(s);
      });
      card.append(stats);

      const list = el('ul', { class: 'comments' });
      if (!v.comments.length) list.append(el('li', { class: 'muted' }, 'Sin comentarios todavía.'));
      v.comments.sort((x, y) => x.created_at.localeCompare(y.created_at)).forEach(c => {
        const li = el('li', { class: `comment ${c.author}` });
        const h = el('header');
        h.append(el('strong', {}, c.author === 'beats2me' ? 'Beats2me' : (c.name || 'Cliente')));
        if (c.at_seconds != null) h.append(el('span', { class: 'ts' }, fmt(c.at_seconds)));
        h.append(el('span', {}, fmtDate(c.created_at)));
        li.append(h, el('p', {}, c.body));
        list.append(li);
      });
      card.append(list);

      const reply = el('form', { class: 'grid', style: 'margin-top:12px' });
      const ta = el('textarea', { name: 'body', rows: '2', maxlength: '3000', required: '', placeholder: 'Responder como Beats2me…' });
      const send = el('button', { class: 'btn btn-ghost', type: 'submit' }, 'Responder');
      reply.append(ta, send);
      reply.addEventListener('submit', async e => {
        e.preventDefault();
        const { error } = await sb.from('comments').insert({ version_id: v.id, author: 'beats2me', name: 'Beats2me', body: ta.value.trim() });
        if (error) return alert(error.message);
        await refresh();
      });
      card.append(reply);

      const actions = el('div', { class: 'row', style: 'margin-top:12px' });
      const reset = el('button', { class: 'btn btn-ghost', type: 'button' }, 'Marcar pendiente');
      reset.addEventListener('click', async () => { await sb.from('versions').update({ status: 'pendiente', status_at: null }).eq('id', v.id); await refresh(); });
      const del = el('button', { class: 'btn btn-danger', type: 'button' }, 'Borrar versión');
      del.addEventListener('click', async () => {
        if (!confirm(`¿Borrar «${v.label}» con sus comentarios? (La canción sigue en SoundCloud)`)) return;
        await sb.from('versions').delete().eq('id', v.id); await refresh();
      });
      const edit = el('button', { class: 'btn btn-ghost', type: 'button' }, 'Cambiar enlace');
      edit.addEventListener('click', async () => {
        const raw = prompt('Pega el enlace completo de SoundCloud (soundcloud.com/…/s-XXXX):', v.soundcloud_url);
        if (raw == null) return;
        const c = cleanSC(raw);
        if (c.err) return alert(c.err);
        const bad = await checkSC(c.url);
        if (bad) return alert(bad);
        const { error } = await sb.from('versions').update({ soundcloud_url: c.url }).eq('id', v.id);
        if (error) return alert(error.message);
        await refresh();
      });
      actions.append(edit, reset, del);
      card.append(actions);
      box.append(card);
    });
    show('detailView');
  }

  function route() {
    if (!ready) return;
    const id = location.hash.slice(1);
    const tab = id === 'artistas' ? 'artists' : /^marketing(\/|$)/.test(id) ? 'marketing' : 'list';
    document.querySelectorAll('[data-tab]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
    if (id === 'artistas') return renderArtists();
    if (tab === 'marketing') { show('marketingView'); return window.B2MMarketing.render(id.split('/')[1] || 'resumen'); }
    const p = projects.find(x => x.id === id);
    if (p) renderDetail(p); else renderList();
  }

  async function refresh() { await Promise.all([loadProjects(), loadArtists()]); route(); }

  // ---------- Solicitudes de artistas ----------
  const MODE = { catalogo: '🎧 Canción del catálogo', cocomposicion: '✍️ Componer juntos', 'llave-en-mano': '🎙️ Llave en mano', 'no-se': '🤔 Aún no lo sabe' };
  const ENERGY = { lenta: 'Lenta / balada', media: 'Media', bailable: 'Bailable', varias: 'Varias' };
  const TIMING = { pronto: 'Lo antes posible', '1-3': '1–3 meses', '3-6': '3–6 meses', 'sin-fecha': 'Sin fecha' };
  const ASTATUS = { nuevo: 'Nueva', agendado: 'Agendada', 'en-proceso': 'En proceso', cerrado: 'Cerrada', descartado: 'Descartada' };

  async function loadArtists() {
    const { data, error } = await sb.from('artist_requests').select('*').order('created_at', { ascending: false });
    artists = error ? null : data;
    const n = artists ? artists.filter(a => a.status === 'nuevo').length : 0;
    document.querySelectorAll('.art-badge').forEach(b => { b.textContent = n ? `(${n})` : ''; });
  }

  function socialUrl(kind, v) {
    if (!v) return null;
    v = v.trim();
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w.-]+\.[a-z]{2,}\//i.test(v)) return 'https://' + v;
    const h = v.replace(/^@/, '');
    return { instagram: `https://instagram.com/${h}`, tiktok: `https://www.tiktok.com/@${h}`, youtube: `https://www.youtube.com/@${h}`, spotify: null }[kind];
  }

  function renderArtists() {
    const box = $('artists');
    box.replaceChildren();
    $('artMsg').textContent = '';
    if (artists === null) {
      $('artMsg').textContent = 'No se pudieron cargar las solicitudes. ¿Ejecutaste supabase/artistas.sql en Supabase?';
      return show('artistsView');
    }
    const f = $('artFilter').value;
    const list = artists.filter(a => f === 'todas' ? true : f === 'activas' ? !['cerrado', 'descartado'].includes(a.status) : a.status === f);
    if (!list.length) box.append(el('p', { class: 'muted' }, 'No hay solicitudes en esta vista.'));
    list.forEach(a => {
      const card = el('article', { class: 'card' });
      const head = el('div', { class: 'row', style: 'justify-content:space-between' });
      const title = el('div');
      title.append(el('h3', { style: 'margin:0' }, a.artist_name), el('small', { class: 'muted' }, [a.contact_name, a.artist_type, a.country, fmtDate(a.created_at)].filter(Boolean).join(' · ')));
      const sel = el('select', { style: 'width:auto' });
      Object.entries(ASTATUS).forEach(([k, v]) => { const o = el('option', { value: k }, v); if (k === a.status) o.selected = true; sel.append(o); });
      sel.addEventListener('change', async () => { await sb.from('artist_requests').update({ status: sel.value }).eq('id', a.id); await refresh(); });
      head.append(title, sel);
      card.append(head);

      const info = el('div', { class: 'stats', style: 'margin:12px 0;display:grid;gap:6px' });
      const line = (k, v) => { if (!v) return; const s = el('span'); s.append(document.createTextNode(k + ': '), el('b', {}, v)); info.append(s); };
      line('Busca', MODE[a.mode]);
      line('Estilos', (a.genres || []).join(', '));
      line('Ritmo', ENERGY[a.energy]);
      line('Referencias', a.refs);
      line('Canción que busca', a.song_wish);
      line('Para cuándo', TIMING[a.timing]);
      line('Sesión', a.session_type === 'presencial' ? 'Presencial en el estudio' : a.session_type === 'online' ? 'Online' : null);
      line('Mensaje', a.message);
      line('Idioma', a.lang === 'en' ? 'Inglés' : 'Español');
      card.append(info);

      const links = el('div', { class: 'row' });
      links.append(el('a', { class: 'btn btn-ghost', href: `mailto:${a.email}` }, '✉️ ' + a.email));
      const wa = (a.whatsapp || '').replace(/[^\d]/g, '');
      if (wa) links.append(el('a', { class: 'btn btn-ghost', href: `https://wa.me/${wa}`, target: '_blank', rel: 'noopener' }, '💬 WhatsApp'));
      [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['spotify', 'Spotify'], ['youtube', 'YouTube']].forEach(([k, label]) => {
        const u = socialUrl(k, a[k]);
        if (u) links.append(el('a', { class: 'btn btn-ghost', href: u, target: '_blank', rel: 'noopener' }, label + ' ↗'));
        else if (a[k]) links.append(el('span', { class: 'muted' }, `${label}: ${a[k]}`));
      });
      card.append(links);

      const notes = el('form', { class: 'grid', style: 'margin-top:14px' });
      const ta = el('textarea', { name: 'notes', rows: '2', maxlength: '5000', placeholder: 'Notas internas (solo las ves tú)…' });
      ta.value = a.admin_notes || '';
      const actions = el('div', { class: 'row' });
      const save = el('button', { class: 'btn btn-ghost', type: 'submit' }, 'Guardar notas');
      const toPortal = el('button', { class: 'btn btn-gold', type: 'button' }, '🎧 Crear proyecto en el Portal');
      toPortal.addEventListener('click', async () => {
        const { data, error } = await sb.from('projects').insert({ title: `${a.artist_name} — sesión de escucha`, client_name: a.artist_name }).select('id').single();
        if (error) return alert(error.message);
        if (a.status === 'nuevo') await sb.from('artist_requests').update({ status: 'agendado' }).eq('id', a.id);
        await refresh();
        location.hash = data.id;
      });
      const del = el('button', { class: 'btn btn-danger', type: 'button' }, 'Borrar');
      del.addEventListener('click', async () => { if (!confirm(`¿Borrar la solicitud de ${a.artist_name}?`)) return; await sb.from('artist_requests').delete().eq('id', a.id); await refresh(); });
      actions.append(save, toPortal, del);
      notes.append(ta, actions);
      notes.addEventListener('submit', async e => {
        e.preventDefault();
        const { error } = await sb.from('artist_requests').update({ admin_notes: ta.value.trim() || null }).eq('id', a.id);
        save.textContent = error ? 'Error' : 'Guardado ✓';
        setTimeout(() => { save.textContent = 'Guardar notas'; }, 1500);
      });
      card.append(notes);
      box.append(card);
    });
    show('artistsView');
  }

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.currentTarget;
    // Usuario sin @ (p. ej. "david") = cuenta de administrador david@beats2me.com
    const id = f.email.value.trim().toLowerCase();
    const email = id.includes('@') ? id : `${id}@beats2me.com`;
    const { error } = await sb.auth.signInWithPassword({ email, password: f.password.value });
    if (error) return msg('loginMsg', 'Usuario o contraseña incorrectos.', false);
    f.password.value = '';
    boot();
  });
  $('logoutBtn').addEventListener('click', async () => { ready = false; await sb.auth.signOut(); location.hash = ''; boot(); });

  $('projectForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.currentTarget;
    const { data, error } = await sb.from('projects')
      .insert({ title: f.title.value.trim(), client_name: f.client.value.trim() || null, notes: f.notes.value.trim() || null })
      .select('id').single();
    if (error) return msg('projectMsg', error.message, false);
    f.reset(); $('newProject').open = false;
    await loadProjects();
    location.hash = data.id;
  });

  $('versionForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.currentTarget;
    const c = cleanSC(f.url.value);
    if (c.err) return msg('versionMsg', c.err, false);
    msg('versionMsg', 'Comprobando enlace…', true);
    const bad = await checkSC(c.url);
    if (bad) return msg('versionMsg', bad, false);
    const { error } = await sb.from('versions').insert({ project_id: current.id, label: f.label.value.trim(), soundcloud_url: c.url, notes: f.notes.value.trim() || null });
    if (error) return msg('versionMsg', error.message, false);
    f.reset();
    msg('versionMsg', 'Versión añadida ✓', true);
    await refresh();
  });

  $('notesForm').addEventListener('submit', async e => {
    e.preventDefault();
    const { error } = await sb.from('projects').update({ notes: e.currentTarget.notes.value.trim() || null }).eq('id', current.id);
    msg('notesMsg', error ? error.message : 'Guardado ✓', !error);
    if (!error) await loadProjects();
  });

  $('activeChk').addEventListener('change', async e => {
    await sb.from('projects').update({ active: e.target.checked }).eq('id', current.id);
    await refresh();
  });

  $('copyBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('shareLink').value); $('copyBtn').textContent = 'Copiado ✓'; }
    catch (err) { $('shareLink').select(); }
    setTimeout(() => { $('copyBtn').textContent = 'Copiar'; }, 2000);
  });

  $('deleteProjectBtn').addEventListener('click', async () => {
    if (!confirm(`¿Borrar el proyecto «${current.title}» con todas sus versiones y comentarios?`)) return;
    await sb.from('projects').delete().eq('id', current.id);
    location.hash = '';
    await refresh();
  });

  $('backBtn').addEventListener('click', () => { location.hash = ''; });
  window.addEventListener('hashchange', route);
  $('artFilter').addEventListener('change', renderArtists);

  boot();
})();
