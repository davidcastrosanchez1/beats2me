/* Beats2me · portada y preguntas frecuentes (/, /es, /faq, /es/faq).
 * Tocadiscos con audio real, consola, piano, onda del Portal y menú móvil.
 * Cada bloque comprueba que su sección exista, así sirve en todas las páginas.
 */
(function () {
  const es = document.documentElement.lang === 'es';
  const T = es ? {
    play: 'Poner la aguja y escuchar', stop: 'Levantar la aguja',
    idle: 'PON LA AGUJA ▸', playing: 'SONANDO · NO ESPERES QUE CAMBIE',
    open: 'Abrir menú', close: 'Cerrar menú',
    notes: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
  } : {
    play: 'Drop the needle and listen', stop: 'Lift the needle',
    idle: 'DROP THE NEEDLE ▸', playing: 'NOW PLAYING · NO ESPERES QUE CAMBIE',
    open: 'Open menu', close: 'Close menu',
    notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B']
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);

  /* ---------- Menú móvil ---------- */
  const burger = $('burger'), mnav = $('mnav');
  if (burger && mnav) {
    const setMenu = open => {
      mnav.hidden = !open;
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? T.close : T.open);
    };
    burger.addEventListener('click', () => setMenu(mnav.hidden));
    mnav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !mnav.hidden) setMenu(false); });
  }
  const year = $('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Audio compartido (Web Audio) ---------- */
  let ctx = null, master = null, analyser = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = .55;
      const comp = ctx.createDynamicsCompressor();
      analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
      master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* Nota tipo piano eléctrico */
  function keyNote(midi, when, dur, vel) {
    const c = audio(); if (!c) return;
    const t = when ?? c.currentTime, v = vel ?? .32, d = dur || 1.6;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008);
    g.gain.exponentialRampToValueAtTime(v * .35, t + .35); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    const f = c.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(900, t + .8);
    [[1, 'sine', 1], [2, 'triangle', .25], [3.01, 'sine', .08]].forEach(([mul, type, amp]) => {
      const o = c.createOscillator(); o.type = type; o.frequency.value = hz(midi) * mul;
      const og = c.createGain(); og.gain.value = amp;
      o.connect(og); og.connect(f); o.start(t); o.stop(t + d + .05);
    });
    f.connect(g); g.connect(master);
  }

  function sizeCanvas(cv) {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr);
  }

  /* ---------- Tocadiscos ---------- */
  const deck = $('deck');
  let playing = false;
  if (deck) {
    const playBtn = $('play'), glow = $('glow'), label = $('scope-label'), track = $('track');
    let crackle = null, trackNode = null;
    function startCrackle() {
      const c = audio(); if (!c) return;
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() < .0009 ? (Math.random() * 2 - 1) * .9 : 0) + (Math.random() * 2 - 1) * .012;
      const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
      const g = c.createGain(); g.gain.value = .35;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      s.connect(hp); hp.connect(g); g.connect(master); s.start(); crackle = s;
    }
    function stopCrackle() { if (crackle) { try { crackle.stop(); } catch (e) {} crackle = null; } }
    function setPlaying(on) {
      playing = on; deck.classList.toggle('playing', on);
      playBtn.setAttribute('aria-label', on ? T.stop : T.play);
      label.textContent = on ? T.playing : T.idle;
    }
    playBtn.addEventListener('click', () => {
      if (!audio()) return;
      if (!track.src) track.src = track.dataset.src;
      if (!trackNode) { trackNode = ctx.createMediaElementSource(track); trackNode.connect(master); }
      if (!playing) {
        setPlaying(true); startCrackle();
        setTimeout(() => { if (playing) track.play().catch(() => { setPlaying(false); stopCrackle(); }); }, 900);
      } else {
        setPlaying(false); track.pause(); stopCrackle();
      }
    });

    /* Osciloscopio + brillo que sigue la música */
    const scope = $('scope'), sc = scope.getContext('2d'), data = new Uint8Array(1024);
    sizeCanvas(scope);
    let tt = 0;
    (function drawScope() {
      const w = scope.width, h = scope.height; sc.clearRect(0, 0, w, h);
      const grad = sc.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(165,106,42,.2)'); grad.addColorStop(.5, '#f0d394'); grad.addColorStop(1, 'rgba(165,106,42,.2)');
      sc.strokeStyle = grad; sc.lineWidth = Math.max(1.5, h / 30); sc.beginPath();
      let lvl = 0;
      if (playing && analyser) {
        analyser.getByteTimeDomainData(data);
        for (let i = 0; i < w; i += 2) { const v = (data[Math.floor(i / w * data.length)] - 128) / 128; lvl = Math.max(lvl, Math.abs(v)); const y = h / 2 + v * h * .9; i ? sc.lineTo(i, y) : sc.moveTo(i, y); }
      } else {
        for (let i = 0; i < w; i += 2) { const y = h / 2 + Math.sin(i / w * Math.PI * 6 + tt) * h * .06 * Math.sin(i / w * Math.PI); i ? sc.lineTo(i, y) : sc.moveTo(i, y); }
      }
      sc.stroke(); tt += .04;
      glow.style.setProperty('--lvl', Math.min(1, lvl * 1.6).toFixed(3));
      requestAnimationFrame(drawScope);
    })();
    addEventListener('resize', () => sizeCanvas(scope));
  }

  /* ---------- Polvo dorado en la luz del inicio ---------- */
  const dust = $('dust');
  if (dust) {
    const dc = dust.getContext('2d'); let motes = [];
    const init = () => {
      sizeCanvas(dust);
      const n = Math.min(120, Math.round(dust.width * dust.height / 26000));
      motes = Array.from({ length: n }, () => ({ x: Math.random() * dust.width, y: Math.random() * dust.height, r: Math.random() * 1.8 + .4, s: Math.random() * .25 + .05, a: Math.random() * Math.PI * 2 }));
    };
    const draw = () => {
      dc.clearRect(0, 0, dust.width, dust.height);
      const boost = playing ? 1.8 : 1;
      motes.forEach(m => {
        m.y -= m.s * boost; m.x += Math.sin(m.a += .01) * .25;
        if (m.y < -5) { m.y = dust.height + 5; m.x = Math.random() * dust.width; }
        const dist = Math.hypot(m.x - dust.width * .7, m.y - dust.height * .4) / (dust.width * .6);
        const al = Math.max(0, .75 - dist) * (.6 + .4 * Math.sin(m.a * 3));
        dc.fillStyle = `rgba(240,211,148,${al.toFixed(3)})`;
        dc.beginPath(); dc.arc(m.x, m.y, m.r * (devicePixelRatio > 1 ? 1.6 : 1), 0, 7); dc.fill();
      });
      if (!reduce) requestAnimationFrame(draw);
    };
    init(); draw();
    addEventListener('resize', () => { init(); if (reduce) draw(); });
  }

  /* ---------- Consola de servicios ---------- */
  const strips = [...document.querySelectorAll('.ch')];
  if (strips.length) {
    strips.forEach(ch => { const m = ch.querySelector('.meter'); for (let i = 0; i < 14; i++) m.appendChild(document.createElement('i')); });
    strips.forEach((ch, idx) => ch.addEventListener('click', () => {
      strips.forEach(o => o.setAttribute('aria-pressed', String(o === ch)));
      const root = [60, 65, 57, 67][idx] || 60;
      [0, 4, 7, 11].forEach((s, i) => keyNote(root + s, (audio()?.currentTime || 0) + i * .07, 1.4, .16));
    }));
    let mt = 0;
    (function meters() {
      mt += 1;
      strips.forEach((ch, ci) => {
        const on = ch.getAttribute('aria-pressed') === 'true';
        const lv = Math.round(Math.min(14, on ? 7 + Math.sin(mt * .21 + ci) * 3 + Math.random() * 4 : 1.5 + Math.random() * 1.5));
        ch.querySelectorAll('.meter i').forEach((b, i) => { b.classList.toggle('on', i < lv); b.classList.toggle('hot', i >= 11); });
      });
      if (!reduce) setTimeout(meters, 110);
    })();
  }

  /* ---------- Piano para tocar ---------- */
  const piano = $('piano');
  if (piano) {
    const wide = matchMedia('(min-width:700px)').matches;
    const start = wide ? 48 : 60, octaves = wide ? 3 : 2;
    const whiteSteps = [0, 2, 4, 5, 7, 9, 11], blackAfter = { 0: 1, 1: 3, 3: 6, 4: 8, 5: 10 };
    const totalWhite = octaves * 7 + 1, w = 100 / totalWhite;
    const keys = [];
    for (let o = 0; o < octaves; o++) whiteSteps.forEach((s, i) => keys.push({ midi: start + o * 12 + s, label: T.notes[i] }));
    keys.push({ midi: start + octaves * 12, label: T.notes[0] });
    keys.forEach(k => { const el = document.createElement('div'); el.className = 'wk'; el.dataset.midi = k.midi; el.innerHTML = `<span>${k.label}</span>`; piano.appendChild(el); });
    for (let o = 0; o < octaves; o++) Object.entries(blackAfter).forEach(([wi, semi]) => {
      const idx = o * 7 + Number(wi), el = document.createElement('div');
      el.className = 'bk'; el.dataset.midi = start + o * 12 + semi;
      el.style.left = `calc(${(idx + 1) * w}% - ${w * .32}%)`; el.style.width = `${w * .64}%`;
      piano.appendChild(el);
    });
    let down = false, lastKey = null;
    const hit = (el, x) => {
      if (!el || !el.dataset.midi || el === lastKey) return; lastKey = el;
      keyNote(Number(el.dataset.midi)); el.classList.add('down'); setTimeout(() => el.classList.remove('down'), 220);
      const p = document.createElement('span'); p.className = 'note-pop'; p.textContent = '♪';
      p.style.left = (x - piano.getBoundingClientRect().left - 6) + 'px'; p.style.top = '20%';
      piano.appendChild(p); setTimeout(() => p.remove(), 1000);
    };
    piano.addEventListener('pointerdown', e => { down = true; lastKey = null; hit(document.elementFromPoint(e.clientX, e.clientY), e.clientX); });
    piano.addEventListener('pointermove', e => { if (down || (e.pointerType === 'mouse' && ctx)) hit(document.elementFromPoint(e.clientX, e.clientY), e.clientX); });
    addEventListener('pointerup', () => { down = false; lastKey = null; });
    piano.addEventListener('pointerleave', () => { lastKey = null; });
  }

  /* ---------- Portal: onda con cabezal que avanza ---------- */
  const wave = $('wave'), tnow = $('t-now');
  if (wave && tnow) {
    const N = 56, bars = [], total = 144; let pos = .58;
    for (let i = 0; i < N; i++) {
      const b = document.createElement('i');
      const v = .25 + Math.abs(Math.sin(i * .55) * .5 + Math.sin(i * 1.7) * .25) + (i > 18 && i < 40 ? .15 : 0);
      b.style.height = Math.min(100, v * 100) + '%'; wave.appendChild(b); bars.push(b);
    }
    const paint = () => {
      const n = Math.round(pos * N); bars.forEach((b, i) => b.classList.toggle('past', i < n));
      const s = Math.round(pos * total); tnow.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };
    paint();
    if (!reduce) setInterval(() => { pos += .006; if (pos > 1) pos = 0; paint(); }, 120);
  }
})();
