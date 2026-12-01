/* Panel privado de Beats2me Escucha (/admin). Requiere login de Supabase y estar en public.admins. */
(function () {
  const CFG = window.B2M_SUPABASE;
  const sb = window.supabase.createClient(CFG.url, CFG.key);
  const SITE = 'https://www.beats2me.com';
  const $ = id => document.getElementById(id);
  const views = ['loading', 'loginView', 'deniedView', 'listView', 'detailView'];
  const show = v => views.forEach(id => $(id).classList.toggle('hidden', id !== v));
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const fmtDate = iso => iso ? new Date(iso).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
  const STATUS = { pendiente: 'Pendiente', aprobada: 'Aprobada', cambios: 'Cambios pedidos' };
  let projects = [], current = null, ready = false;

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
    await loadProjects();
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
    const p = projects.find(x => x.id === id);
    if (p) renderDetail(p); else renderList();
  }

  async function refresh() { await loadProjects(); route(); }

  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.currentTarget;
    // Usuario sin @ (p. ej. "david") = cuenta de administrador david@admin.beats2me.com
    const id = f.email.value.trim().toLowerCase();
    const email = id.includes('@') ? id : `${id}@admin.beats2me.com`;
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

  boot();
})();
