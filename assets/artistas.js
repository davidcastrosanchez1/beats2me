/* Formulario por pasos para artistas (/artistas). Guarda en Supabase (tabla artist_requests, solo inserción)
 * y después ofrece reservar la sesión en la página de citas de Google Calendar (B2M_SUPABASE.bookingUrl). */
(function () {
  const CFG = window.B2M_SUPABASE;
  const params = new URLSearchParams(location.search);
  const lang = params.get('lang') === 'en' || (!params.get('lang') && !(navigator.language || 'es').toLowerCase().startsWith('es')) ? 'en' : 'es';
  const GENRES = [
    ['pop', 'Pop', 'Pop'], ['balada', 'Balada', 'Ballad'], ['reggaeton', 'Reggaetón', 'Reggaeton'], ['urbano', 'Urbano / trap', 'Urban / trap'],
    ['bachata', 'Bachata', 'Bachata'], ['salsa', 'Salsa', 'Salsa'], ['cumbia', 'Cumbia', 'Cumbia'], ['regional-mexicano', 'Regional mexicano', 'Regional Mexican'],
    ['rock', 'Rock', 'Rock'], ['indie', 'Indie / alternativo', 'Indie / alternative'], ['cristiano', 'Cristiano / worship', 'Christian / worship'],
    ['tropical', 'Tropical / fusión', 'Tropical / fusion'], ['rnb', 'R&B / soul', 'R&B / soul'], ['electronica', 'Electrónica', 'Electronic'], ['otro', 'Otro', 'Other']
  ];
  const EN = {
    skip: 'Skip to content', copy: '© 2026 Beats2me. All rights reserved.', navMusic: 'Music', eyebrow: 'For artists', title: 'Your next song starts with a listening session.',
    lead: 'Tell us who you are and what you are looking for. We review your profile, book a session and show you songs or ideas made for your voice.',
    s1: 'Fill in the form', s2: 'Book your session', s3: 'Listen and comment in the Portal', formTitle: 'Artist form',
    st1: 'Who are you?', artistName: 'Artist name *', contactName: 'Your name', email: 'Email *', whatsapp: 'WhatsApp', country: 'Country',
    artistType: 'You are…', tSolo: 'Solo artist', tBand: 'Band or group', tProducer: 'Producer', tOther: 'Other',
    st2: 'Your socials', st2help: 'They help us understand your sound and audience. Use your handle or the link.',
    st3: 'Your sound', genresLabel: 'Music styles (pick as many as you like)', energyLabel: 'What rhythm are you after?',
    eSlow: 'Slow / ballad', eMid: 'Mid-tempo', eDance: 'Danceable / high energy', eAny: 'A mix',
    refs: 'Reference artists or songs', refsPh: 'E.g. something between Morat and Camilo',
    st4: 'What are you looking for?', mCat: '🎧 A song from our catalog', mCatD: 'Listen to original Beats2me songs to record or license.',
    mCo: '✍️ Write together', mCoD: 'We create the song with you, from your story and your voice.',
    mKey: '🎙️ Turnkey song', mKeyD: 'A complete song recorded in the studio with professional musicians.',
    mNo: '🤔 Not sure yet', mNoD: 'We will figure it out together in the session.',
    songWish: 'What kind of song are you looking for?', songWishPh: 'Theme, emotion, what it is for (release, contest, event…)',
    timing: 'When do you need it?', tNone: 'Rather not say', tSoon: 'As soon as possible', t13: 'In 1–3 months', t36: 'In 3–6 months', tNoDate: 'No set date',
    st5: 'Your listening session', online: '🖥️ Online (video call)', inperson: '🎚️ In person at the studio', message: 'Anything else we should know?',
    privacy: 'We only use your details to contact you about your project.', back: '← Back', next: 'Next →', send: 'Send request ↗',
    doneTitle: 'We got your request! 🎶', doneBody: 'We will review your profile and contact you by email or WhatsApp to book the session.',
    doneBook: 'Now pick a day and time for your listening session:', book: '📅 Pick a day and time ↗',
    step: (a, b) => `Step ${a} of ${b}`, required: 'Please fill in your artist name and a valid email.', needMode: 'Choose what you are looking for.',
    error: 'We could not send it. Please try again or write to david@beats2me.com.', sending: 'Sending…'
  };
  const ES = {
    doneBook: 'Ahora elige el día y la hora de tu sesión de escucha:', step: (a, b) => `Paso ${a} de ${b}`,
    required: 'Escribe tu nombre artístico y un correo válido.', needMode: 'Elige qué estás buscando.',
    error: 'No pudimos enviarlo. Inténtalo de nuevo o escribe a david@beats2me.com.', sending: 'Enviando…'
  };
  const T = lang === 'en' ? EN : ES;
  const $ = id => document.getElementById(id);

  // Idioma
  if (lang === 'en') {
    document.documentElement.lang = 'en';
    document.title = 'For artists: original songs, co-writing and production | Beats2me';
    document.querySelectorAll('[data-t]').forEach(el => { if (typeof T[el.dataset.t] === 'string') el.textContent = T[el.dataset.t]; });
    document.querySelectorAll('[data-tp]').forEach(el => { if (T[el.dataset.tp]) el.placeholder = T[el.dataset.tp]; });
    $('langSwitch').innerHTML = '<span class="flag flag-es" aria-hidden="true"></span>ES'; $('langSwitch').href = '?lang=es'; $('langSwitch').lang = 'es'; $('langSwitch').setAttribute('aria-label', 'Versión en español');
    $('homeLink').href = '/'; $('footHome').href = '/';
  }

  // Géneros
  const gbox = $('genres');
  GENRES.forEach(([v, es, en]) => {
    const l = document.createElement('label');
    const i = document.createElement('input'); i.type = 'checkbox'; i.name = 'genres'; i.value = v;
    const s = document.createElement('span'); s.textContent = lang === 'en' ? en : es;
    l.append(i, s); gbox.append(l);
  });

  const form = $('artistForm');
  const steps = [...form.querySelectorAll('.step')];
  let cur = 0;
  const msg = t => { $('formMsg').textContent = t || ''; };

  function show(i, initial) {
    cur = i;
    steps.forEach((s, j) => { s.hidden = j !== i; });
    $('progressBar').style.width = `${((i + 1) / steps.length) * 100}%`;
    $('stepCount').textContent = T.step(i + 1, steps.length);
    $('backBtn').style.visibility = i === 0 ? 'hidden' : 'visible';
    $('nextBtn').hidden = i === steps.length - 1;
    $('sendBtn').hidden = i !== steps.length - 1;
    msg('');
    const first = steps[i].querySelector('input:not([type=hidden]),select,textarea');
    if (first && i > 0) first.focus({ preventScroll: true });
    if (!initial) form.closest('.card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function valid(i) {
    if (i === 0) {
      const n = form.artist_name, e = form.email;
      const okN = n.value.trim().length > 0, okE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.value.trim());
      n.setAttribute('aria-invalid', String(!okN)); e.setAttribute('aria-invalid', String(!okE));
      if (!okN || !okE) { msg(T.required); (okN ? e : n).focus(); return false; }
    }
    if (i === 3 && !form.querySelector('input[name=mode]:checked')) { msg(T.needMode); return false; }
    return true;
  }

  $('nextBtn').addEventListener('click', () => { if (valid(cur)) show(cur + 1); });
  $('backBtn').addEventListener('click', () => show(Math.max(0, cur - 1)));
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && cur < steps.length - 1) { e.preventDefault(); $('nextBtn').click(); }
  });

  const val = name => { const v = (form[name] && form[name].value || '').trim(); return v || null; };
  const radio = name => { const r = form.querySelector(`input[name="${name}"]:checked`); return r ? r.value : null; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.website.value) return; // honeypot
    for (let i = 0; i < steps.length; i++) if (!valid(i)) { show(i); valid(i); return; }
    const body = {
      artist_name: val('artist_name'), contact_name: val('contact_name'), email: val('email'), whatsapp: val('whatsapp'),
      country: val('country'), artist_type: val('artist_type'), instagram: val('instagram'), tiktok: val('tiktok'),
      spotify: val('spotify'), youtube: val('youtube'),
      genres: [...form.querySelectorAll('input[name=genres]:checked')].map(i => i.value),
      energy: radio('energy'), refs: val('refs'), mode: radio('mode'), song_wish: val('song_wish'),
      session_type: radio('session_type'), timing: val('timing'), message: val('message'), lang
    };
    const btn = $('sendBtn'); const label = btn.textContent;
    btn.disabled = true; btn.textContent = T.sending;
    try {
      const r = await fetch(`${CFG.url}/rest/v1/artist_requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: CFG.key, Authorization: `Bearer ${CFG.key}`, Prefer: 'return=minimal' },
        body: JSON.stringify(body)
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      form.hidden = true;
      document.querySelector('.progress').hidden = true; $('stepCount').hidden = true;
      $('done').hidden = false;
      if (CFG.bookingUrl) {
        $('doneBody').textContent = T.doneBook;
        $('bookBtn').href = CFG.bookingUrl; $('bookBtn').hidden = false;
      }
      $('done').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      msg(T.error);
    } finally { btn.disabled = false; btn.textContent = label; }
  });

  show(0, true);
})();
