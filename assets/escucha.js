/* Beats2me Escucha — página privada para que el cliente escuche, comente y apruebe.
 * URL: /escuchar/<código>. Datos vía funciones RPC de Supabase (ver supabase/escucha.sql).
 */
(function () {
  const CFG = window.B2M_SUPABASE;
  const lang = (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';
  const T = {
    es: {
      private: 'Escucha privada', loading: 'Cargando…', nfTitle: 'Enlace no disponible',
      nfBody: 'Este enlace no existe o fue desactivado. Pide uno nuevo a Beats2me.',
      approve: '✅ Aprobar versión', changes: '✏️ Pedir cambios', commentsTitle: 'Comentarios',
      yourName: 'Tu nombre', yourComment: 'Tu comentario', send: 'Enviar comentario', sendChanges: 'Enviar cambios',
      changesHint: 'Cuéntanos qué quieres cambiar. Pon la canción en el momento exacto y marca el minuto.',
      emptyChanges: 'Escribe qué cambios quieres antes de enviar.', changesSent: 'Cambios enviados ✓ Puedes añadir más comentarios.',
      markAt: t => `Marcar en el minuto ${t}`, markNow: 'Marcar en el minuto donde está el reproductor',
      sent: 'Comentario enviado ✓', error: 'No se pudo enviar. Inténtalo de nuevo.',
      noComments: 'Aún no hay comentarios en esta versión.',
      status: { pendiente: 'Pendiente de revisión', aprobada: 'Aprobada', cambios: 'Cambios pedidos' },
      uploaded: d => `Subida el ${d}`, confirmApprove: '¿Aprobar esta versión?',
      done: '¡Gracias! Beats2me ya recibió tu respuesta.', noVersions: 'Todavía no hay canciones en este proyecto.',
      you: 'Cliente', b2m: 'Beats2me', openSC: 'Escucha esta versión directamente en SoundCloud:'
    },
    en: {
      private: 'Private listening', loading: 'Loading…', nfTitle: 'Link not available',
      nfBody: 'This link does not exist or was disabled. Ask Beats2me for a new one.',
      approve: '✅ Approve version', changes: '✏️ Request changes', commentsTitle: 'Comments',
      yourName: 'Your name', yourComment: 'Your comment', send: 'Send comment', sendChanges: 'Send changes',
      changesHint: 'Tell us what you’d like to change. Play the song to the exact moment and pin the time.',
      emptyChanges: 'Write the changes you want before sending.', changesSent: 'Changes sent ✓ You can add more comments.',
      markAt: t => `Pin to ${t}`, markNow: 'Pin to the player’s current time',
      sent: 'Comment sent ✓', error: 'Could not send it. Please try again.',
      noComments: 'No comments on this version yet.',
      status: { pendiente: 'Pending review', aprobada: 'Approved', cambios: 'Changes requested' },
      uploaded: d => `Uploaded ${d}`, confirmApprove: 'Approve this version?',
      done: 'Thank you! Beats2me received your answer.', noVersions: 'There are no songs in this project yet.',
      you: 'Client', b2m: 'Beats2me', openSC: 'Listen to this version directly on SoundCloud:'
    }
  }[lang];

  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(el => { if (typeof T[el.dataset.t] === 'string') el.textContent = T[el.dataset.t]; });
  if (lang === 'en') document.title = 'Private listening | Beats2me';

  const $ = id => document.getElementById(id);
  const parts = location.pathname.split('/').filter(Boolean);
  const code = decodeURIComponent(parts[1] || new URLSearchParams(location.search).get('c') || '').slice(0, 64);

  let data = null, idx = 0, widget = null, pos = 0, maxPos = 0, timer = null;
  const sessions = {};

  async function rpc(fn, args) {
    const r = await fetch(`${CFG.url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: CFG.key, Authorization: `Bearer ${CFG.key}` },
      body: JSON.stringify(args)
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const text = await r.text();
    return text ? JSON.parse(text) : null;
  }

  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const fmtDate = iso => new Date(iso).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' });
  const store = { get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const sid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now());

  function el(tag, attrs, text) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (text != null) n.textContent = text;
    return n;
  }

  function updateTimeLabel() {
    $('useTimeLabel').textContent = pos > 0 ? T.markAt(fmt(pos)) : T.markNow;
  }

  function logPlay() {
    const v = data.versions[idx];
    if (!v || maxPos <= 0) return;
    sessions[v.id] = sessions[v.id] || sid();
    rpc('escucha_play', { p_code: code, p_version: v.id, p_session: sessions[v.id], p_seconds: maxPos }).catch(() => {});
  }

  function seek(sec) {
    if (!widget) return;
    widget.seekTo(sec * 1000);
    widget.play();
  }

  let formOpen = false;
  function setFormOpen(open) {
    formOpen = open;
    const v = data && data.versions[idx];
    $('commentForm').classList.toggle('hidden', !open);
    $('commentsCard').classList.toggle('hidden', !open && !(v && v.comments.length));
    $('changesBtn').setAttribute('aria-expanded', String(open));
    if (!open) { $('commentMsg').textContent = ''; $('commentMsg').className = 'status-msg'; }
  }

  function renderComments() {
    const list = $('comments');
    list.replaceChildren();
    const v = data.versions[idx];
    if (!v.comments.length) { list.append(el('li', { class: 'muted' }, T.noComments)); return; }
    $('commentsCard').classList.remove('hidden');
    v.comments.forEach(c => {
      const li = el('li', { class: `comment ${c.author}` });
      const h = el('header');
      h.append(el('strong', {}, c.author === 'beats2me' ? T.b2m : (c.name || T.you)));
      if (c.at != null) {
        const b = el('button', { class: 'ts', type: 'button', title: fmt(c.at) }, fmt(c.at));
        b.addEventListener('click', () => seek(Number(c.at)));
        h.append(b);
      }
      h.append(el('span', {}, fmtDate(c.created_at)));
      li.append(h, el('p', {}, c.body));
      list.append(li);
    });
  }

  function selectVersion(i) {
    if (widget) { logPlay(); clearInterval(timer); }
    idx = i; pos = 0; maxPos = 0; widget = null;
    const v = data.versions[i];
    document.querySelectorAll('.tab').forEach((t, j) => t.setAttribute('aria-selected', String(j === i)));
    $('vLabel').textContent = v.label;
    $('vStatus').textContent = T.status[v.status];
    $('vStatus').className = `badge ${v.status}`;
    $('vDate').textContent = T.uploaded(fmtDate(v.created_at));
    $('vNotes').textContent = v.notes || '';
    setFormOpen(false);
    $('decisionMsg').textContent = '';
    if (/^https:\/\/on\.soundcloud\.com\//.test(v.url)) {
      showSCFallback(v);
      updateTimeLabel(); renderComments();
      return;
    }
    updateTimeLabel();
    renderComments();
    mountPlayer(v, i);
  }

  function showSCFallback(v) {
    const box = el('div', { class: 'card', style: 'text-align:center' });
    box.append(el('p', { class: 'muted' }, T.openSC), el('a', { class: 'btn btn-gold', href: v.url, target: '_blank', rel: 'noopener' }, 'SoundCloud ↗'));
    $('playerBox').replaceChildren(box);
  }

  async function mountPlayer(v, i) {
    let playUrl = v.url;
    // Las canciones privadas (/s-XXXX) necesitan el formato api.soundcloud.com/tracks/<id>?secret_token=...
    if (/^https:\/\/soundcloud\.com\/[^/]+\/[^/]+\/s-/.test(v.url)) {
      $('playerBox').replaceChildren(el('p', { class: 'muted' }, T.loading));
      try {
        const r = await fetch('/api/soundcloud-resolve?url=' + encodeURIComponent(v.url));
        if (!r.ok) throw new Error('resolve');
        playUrl = (await r.json()).api;
      } catch (e) { if (idx === i) showSCFallback(v); return; }
      if (idx !== i) return;
    }
    const src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(playUrl) +
      '&color=%23d7a648&auto_play=false&hide_related=true&show_comments=false&show_user=false&show_reposts=false&show_teaser=false&visual=false&sharing=false&buying=false&download=false';
    const iframe = el('iframe', { class: 'player', src, title: v.label, allow: 'autoplay; encrypted-media' });
    $('playerBox').replaceChildren(iframe);
    if (window.SC && SC.Widget) {
      widget = SC.Widget(iframe);
      const E = SC.Widget.Events;
      widget.bind(E.PLAY_PROGRESS, e => { pos = e.currentPosition / 1000; maxPos = Math.max(maxPos, pos); updateTimeLabel(); });
      widget.bind(E.PLAY, () => { clearInterval(timer); timer = setInterval(logPlay, 15000); setTimeout(logPlay, 3000); });
      widget.bind(E.PAUSE, () => { clearInterval(timer); logPlay(); });
      widget.bind(E.FINISH, () => { clearInterval(timer); logPlay(); });
    }
  }

  function render() {
    $('loading').classList.add('hidden');
    $('project').classList.remove('hidden');
    $('client').textContent = data.client || 'Beats2me';
    $('title').textContent = data.title;
    $('projectNotes').textContent = data.notes || '';
    document.title = `${data.title} | Beats2me`;
    const tabs = $('tabs');
    tabs.replaceChildren();
    if (!data.versions.length) {
      $('version').classList.add('hidden');
      $('commentsCard').classList.add('hidden');
      tabs.append(el('p', { class: 'muted' }, T.noVersions));
      return;
    }
    data.versions.forEach((v, i) => {
      const b = el('button', { class: 'tab', type: 'button', role: 'tab' }, v.label);
      b.addEventListener('click', () => selectVersion(i));
      tabs.append(b);
    });
    selectVersion(Math.min(idx, data.versions.length - 1));
  }

  async function load() {
    try {
      data = code ? await rpc('escucha_get', { p_code: code }) : null;
    } catch (e) { data = null; }
    if (!data) {
      $('loading').classList.add('hidden');
      $('notFound').classList.remove('hidden');
      return;
    }
    render();
  }

  const form = $('commentForm');
  form.name.value = store.get('b2m_name');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const v = data.versions[idx];
    const body = form.body.value.trim();
    if (!body) { $('commentMsg').textContent = T.emptyChanges; $('commentMsg').className = 'status-msg err'; form.body.focus(); return; }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    store.set('b2m_name', form.name.value.trim());
    try {
      const c = await rpc('escucha_comment', {
        p_code: code, p_version: v.id, p_name: form.name.value, p_body: body,
        p_at: form.useTime.checked && pos > 0 ? Math.round(pos * 10) / 10 : null
      });
      v.comments.push(c);
      if (v.status !== 'cambios') {
        await rpc('escucha_status', { p_code: code, p_version: v.id, p_status: 'cambios', p_name: form.name.value, p_note: null });
        const fresh = await rpc('escucha_get', { p_code: code });
        const fv = fresh && fresh.versions.find(x => x.id === v.id);
        if (fv) { v.status = fv.status; v.comments = fv.comments; }
        $('vStatus').textContent = T.status[v.status];
        $('vStatus').className = `badge ${v.status}`;
      }
      form.body.value = '';
      renderComments();
      $('commentMsg').textContent = T.changesSent; $('commentMsg').className = 'status-msg ok';
    } catch (err) {
      $('commentMsg').textContent = T.error; $('commentMsg').className = 'status-msg err';
    } finally { btn.disabled = false; }
  });

  async function decide(status) {
    const v = data.versions[idx];
    const note = form.body.value.trim();
    if (status === 'aprobada' && !window.confirm(T.confirmApprove)) return;
    store.set('b2m_name', form.name.value.trim());
    try {
      await rpc('escucha_status', { p_code: code, p_version: v.id, p_status: status, p_name: form.name.value, p_note: note || null });
      form.body.value = '';
      data = await rpc('escucha_get', { p_code: code });
      render();
      $('decisionMsg').textContent = T.done; $('decisionMsg').className = 'status-msg ok';
    } catch (err) {
      $('decisionMsg').textContent = T.error; $('decisionMsg').className = 'status-msg err';
    }
  }
  $('approveBtn').addEventListener('click', () => decide('aprobada'));
  $('changesBtn').addEventListener('click', () => {
    setFormOpen(!formOpen);
    if (formOpen) {
      $('commentsCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => form.body.focus({ preventScroll: true }), 400);
    }
  });
  window.addEventListener('pagehide', logPlay);

  load();
})();
