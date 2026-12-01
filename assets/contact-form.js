/* Formulario de contacto de Beats2me.
 * Si SUPABASE_URL y SUPABASE_ANON_KEY están configurados, guarda cada solicitud
 * en la tabla `leads` de Supabase (la clave anon es pública: la tabla solo
 * permite insertar, ver supabase/leads.sql). Si no están configurados o el
 * envío falla, abre la app de correo del visitante con el mensaje listo.
 */
(function () {
  const SUPABASE_URL = 'https://dwjnouhaphgbphbxflib.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_ndXe-21AERhBbZcMB9qrwQ_rHQGDDgp'; // clave pública (publishable), solo permite insertar
  const CONTACT_EMAIL = 'David@beats2me.com';

  const form = document.getElementById('contactForm');
  if (!form) return;
  const lang = document.documentElement.lang === 'es' ? 'es' : 'en';
  const status = document.getElementById('formStatus');
  const hint = document.getElementById('formHint');
  const button = form.querySelector('button[type="submit"]');
  const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

  const T = {
    en: {
      hint: 'Your message goes straight to Beats2me. We will reply by email.',
      sending: 'Sending…',
      ok: 'Thank you! Your project was sent. We will get back to you by email.',
      fail: 'We could not send it. Your email app will open so you can send it directly.',
      subject: p => `New Beats2me project: ${p}`,
      body: d => `Hi Beats2me,\n\nMy name is ${d.name}.\nEmail: ${d.email}\nProject: ${d.project}\n\nMy idea:\n${d.message}\n\nI would like to talk about next steps.`
    },
    es: {
      hint: 'Tu mensaje llega directo a Beats2me. Te responderemos por correo.',
      sending: 'Enviando…',
      ok: '¡Gracias! Tu proyecto se envió. Te responderemos por correo.',
      fail: 'No pudimos enviarlo. Se abrirá tu app de correo para que lo envíes directamente.',
      subject: p => `Nuevo proyecto Beats2me: ${p}`,
      body: d => `Hola Beats2me,\n\nMi nombre es ${d.name}.\nCorreo: ${d.email}\nProyecto: ${d.project}\n\nMi idea:\n${d.message}\n\nMe gustaría conversar sobre los siguientes pasos.`
    }
  }[lang];

  if (configured && hint) hint.textContent = T.hint;

  function say(text, ok) {
    if (!status) return;
    status.textContent = text;
    status.dataset.state = ok ? 'ok' : 'error';
  }

  function openMail(d) {
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(T.subject(d.project))}&body=${encodeURIComponent(T.body(d))}`;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const fd = new FormData(form);
    if (fd.get('website')) return; // honeypot: los bots rellenan este campo oculto
    const d = {
      name: String(fd.get('name') || '').trim().slice(0, 200),
      email: String(fd.get('email') || '').trim().slice(0, 320),
      project: String(fd.get('project') || '').slice(0, 100),
      message: String(fd.get('message') || '').trim().slice(0, 5000)
    };
    if (!configured) return openMail(d);

    const label = button ? button.innerHTML : '';
    if (button) { button.disabled = true; button.textContent = T.sending; }
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({ ...d, lang, page: location.pathname.slice(0, 300) })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      say(T.ok, true);
    } catch (err) {
      say(T.fail, false);
      setTimeout(() => openMail(d), 1200);
    } finally {
      if (button) { button.disabled = false; button.innerHTML = label; }
    }
  });
})();
