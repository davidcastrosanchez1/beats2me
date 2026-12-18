// Campaña «Artistas» (dirección gráfica v2): 5 posts (1080×1350) + 5 historias (1080×1920).
// Uso: node herramientas/campana_artistas.js  → marketing/instagram/campana-artistas/*.png
// Copy y captions: marketing/instagram/campana-artistas.md
const path = require('path');
const fs = require('fs');
const { grain, top, layered, player, eq, FOTO, CUT, renderAll } = require('./disenos_instagram_v2');

const OUT = path.resolve(__dirname, '../marketing/instagram/campana-artistas');
const N = n => `Artistas · ${n}/5`;
const cta = (t = 'Reserva tu sesión ↗', url = 'beats2me.com/artistas') =>
  `<div style="display:flex;align-items:center;justify-content:space-between"><span class="cta">${t}</span><span class="url">${url}</span></div>`;
const swipe = t => `<div style="position:absolute;left:0;right:0;bottom:150px;text-align:center" class="url">↑ ${t}</div>`;
const shade = (a = 45, b = 88, o = .93) => `<div class="shade-b" style="background:linear-gradient(180deg,rgba(8,8,8,0) ${a}%,rgba(8,8,8,${o}) ${b}%)"></div><div class="vig"></div>${grain}`;
const shadeTop = '<div class="L" style="background:linear-gradient(180deg,rgba(8,8,8,.75),rgba(8,8,8,0) 28%)"></div>';
const wave = (n, color, h) => `<div style="display:flex;align-items:center;gap:5px;height:${h}px">${Array.from({ length: n }, (_, i) =>
  `<b style="display:block;width:6px;border-radius:3px;background:${color};height:${Math.round(h * (.25 + .75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .45))))}px"></b>`).join('')}</div>`;
// Portada «tu nombre aquí» para el reproductor.
const COVER_TU = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dfa6"/><stop offset=".5" stop-color="#d7a648"/><stop offset="1" stop-color="#a56a2a"/></linearGradient></defs><rect width="300" height="300" fill="#0d0c0a"/><circle cx="150" cy="150" r="118" fill="none" stroke="url(#g)" stroke-width="3"/><circle cx="150" cy="150" r="88" fill="none" stroke="url(#g)" stroke-width="1.5" opacity=".6"/><text x="150" y="142" font-family="Bebas Neue, sans-serif" font-size="42" fill="url(#g)" text-anchor="middle">TU NOMBRE</text><text x="150" y="190" font-family="Bebas Neue, sans-serif" font-size="40" fill="#f6f4f1" text-anchor="middle">AQUÍ</text></svg>`);

// Foto + respuesta gigante DELANTE del sujeto (cuando el mensaje clave no puede taparse).
const front = ({ id, cls = 'bw', pos, giant, gTop, gSize, left = 64 }) => `
  <img class="ph ${cls}" src="${FOTO(id)}" style="object-position:${pos}"><div class="tint"></div>
  <div class="L" style="background:linear-gradient(90deg,rgba(8,8,8,.55),rgba(8,8,8,0) 70%)"></div>
  <div class="giant gold" style="text-align:left;left:${left}px;top:${gTop}px;font-size:${gSize}px;filter:drop-shadow(0 10px 40px rgba(0,0,0,.6))">${giant}</div>`;

// ---------- 1 · ¿Necesitas una canción? La tenemos. ----------
const p1 = {
  post: `
    ${front({ id: '473', pos: '0% 50%', giant: 'LA<br>TENEMOS.', gTop: 395, gSize: 230 })}
    ${shadeTop}${shade(50, 86)}
    ${top(N(1))}
    <div style="position:absolute;left:64px;right:64px;top:150px"><h2 style="font-size:120px">¿Necesitas<br>una canción?</h2></div>
    <div style="position:absolute;left:64px;right:64px;bottom:72px">
      <p class="lead" style="margin-bottom:34px;max-width:860px">Escoge una de nuestro catálogo de canciones originales o creamos una a la medida de tu voz. Para tu sencillo, tu EP o tu primer lanzamiento.</p>
      ${cta()}
    </div>`,
  story: `
    ${front({ id: '473', pos: '12% 50%', giant: 'LA<br>TENEMOS.', gTop: 640, gSize: 250 })}
    ${shadeTop}${shade(55, 86)}
    ${top('Para artistas')}
    <div style="position:absolute;left:64px;right:64px;top:250px"><h2 style="font-size:150px">¿Necesitas<br>una canción?</h2></div>
    <div style="position:absolute;left:64px;right:64px;bottom:280px"><p class="lead">De nuestro catálogo o hecha a la medida de tu voz.</p></div>
    ${swipe('toca el enlace · cuéntanos tu idea')}`,
};

// ---------- 2 · ¿Ideas o maquetas? Te ayudamos. ----------
const demo = w => `
  <div class="glass" style="width:${w}px;padding:30px 34px">
    <div style="display:flex;align-items:center;gap:22px">
      <div style="width:84px;height:84px;border-radius:20px;background:rgba(255,255,255,.12);display:grid;place-items:center;font-size:40px">🎙️</div>
      <div style="flex:1"><div style="font:400 20px/1 Oswald;letter-spacing:.22em;color:rgba(246,244,241,.6);text-transform:uppercase">Tu idea</div>
        <div style="font:600 34px/1.2 Barlow;margin-top:6px">nota-de-voz.m4a</div></div>
      ${wave(18, 'rgba(246,244,241,.45)', 50)}
    </div>
    <div style="display:flex;align-items:center;gap:16px;margin:20px 0;font:400 22px/1 Oswald;letter-spacing:.24em;color:#d7a648;text-transform:uppercase">
      <span style="flex:1;height:1px;background:rgba(240,211,148,.4)"></span>Letra · arreglos · producción<span style="flex:1;height:1px;background:rgba(240,211,148,.4)"></span></div>
    <div style="display:flex;align-items:center;gap:22px">
      <div style="width:84px;height:84px;border-radius:20px;background:linear-gradient(135deg,#f6dfa6,#d7a648 45%,#a56a2a);display:grid;place-items:center">${eq(4).replace(/#d7a648/g, '#140e05')}</div>
      <div style="flex:1"><div style="font:400 20px/1 Oswald;letter-spacing:.22em;color:#f0d394;text-transform:uppercase">Tu canción</div>
        <div style="font:600 34px/1.2 Barlow;margin-top:6px">Mezclada y masterizada</div></div>
      ${wave(18, 'linear-gradient(#f0d394,#a56a2a)', 50)}
    </div>
  </div>`;
const p2 = {
  post: `
    ${front({ id: '375', cls: 'warm', pos: '75% 40%', giant: 'TE AYUDAMOS.', gTop: 280, gSize: 205 })}
    ${shadeTop}${shade(40, 80)}
    ${top(N(2))}
    <div style="position:absolute;left:64px;right:64px;top:150px"><h2 style="font-size:110px">¿Ideas o maquetas?</h2></div>
    <div style="position:absolute;left:64px;bottom:300px">${demo(952)}</div>
    <div style="position:absolute;left:64px;right:64px;bottom:72px">
      <p class="lead" style="margin-bottom:26px">Un tarareo, una letra a medias o una maqueta: la terminamos contigo.</p>${cta('Cuéntanos tu idea ↗')}
    </div>`,
  story: `
    ${front({ id: '375', cls: 'warm', pos: '72% 40%', giant: 'TE<br>AYUDAMOS.', gTop: 600, gSize: 240 })}
    ${shadeTop}${shade(45, 75)}
    ${top('Para artistas')}
    <div style="position:absolute;left:64px;right:64px;top:250px"><h2 style="font-size:130px">¿Ideas o<br>maquetas?</h2></div>
    <div style="position:absolute;left:64px;bottom:400px">${demo(952)}</div>
    <div style="position:absolute;left:64px;right:64px;bottom:270px"><p class="lead">Cuéntanos de ella y la escuchamos juntos en la sesión.</p></div>
    ${swipe('toca el enlace · cuéntanos de tu maqueta')}`,
};

// ---------- 3 · Conectamos tu talento con productores y estudios ----------
const NET = [['39', 'Productores'], ['1082', 'Compositores'], ['145', 'Músicos'], ['158', 'Estudios y lanzamiento']];
const net = (h, disc) => `
  <div style="position:relative;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;height:${h}px;gap:6px">
    ${NET.map(([id, t], i) => `<div style="position:relative;overflow:hidden">
      <img class="ph" src="${FOTO(id)}" style="filter:grayscale(1) contrast(1.25) brightness(.5)">
      <div style="position:absolute;${i % 2 ? 'right' : 'left'}:24px;${i < 2 ? 'top' : 'bottom'}:22px;font:400 46px/1 'Bebas Neue';letter-spacing:.04em">${t}</div></div>`).join('')}
    <div class="glass" style="position:absolute;left:50%;top:50%;width:${disc}px;height:${disc}px;margin:-${disc / 2}px 0 0 -${disc / 2}px;border-radius:50%;display:grid;place-items:center;text-align:center;background:linear-gradient(135deg,rgba(8,8,8,.55),rgba(8,8,8,.25))">
      <div><div style="font:400 20px/1 Oswald;letter-spacing:.3em;color:#f0d394">BEATS2ME</div>
      <div style="font:400 ${disc * .23}px/.9 'Bebas Neue';margin-top:10px">Tu<br><span class="gold">talento</span></div></div></div>
  </div>`;
const p3 = {
  post: `
    <div class="L" style="background:#080808"></div>${grain}
    ${top(N(3))}
    <div style="position:absolute;left:64px;right:64px;top:140px"><h2 style="font-size:112px">Conectamos<br><span class="gold">tu talento</span></h2>
      <p class="lead" style="margin-top:14px">con los mejores productores, compositores y estudios.</p></div>
    <div style="position:absolute;left:0;right:0;bottom:0">${net(880, 330)}</div>`,
  story: `
    <div class="L" style="background:#080808"></div>${grain}
    ${top('Para artistas')}
    <div style="position:absolute;left:64px;right:64px;top:220px"><h2 style="font-size:140px">Conectamos<br><span class="gold">tu talento</span></h2>
      <p class="lead" style="margin-top:18px">con los mejores productores, compositores y estudios.</p></div>
    <div style="position:absolute;left:0;right:0;top:760px">${net(860, 360)}</div>
    ${swipe('toca el enlace · arma tu equipo')}`,
};

// ---------- 4 · Así de fácil (pasos) — pieza clara para dar ritmo al feed ----------
const STEPS = [['Cuéntanos tu idea', 'Formulario de 2 minutos en beats2me.com/artistas.'], ['Sesión de escucha', 'Revisamos tu idea o maqueta contigo.'],
  ['Creamos tu canción', 'Letra, producción, mezcla y master.'], ['Lánzala', 'Lista para Spotify y todas las plataformas.']];
const steps = fs => `<div style="display:grid;gap:14px">${STEPS.map(([t, d], i) => `
  <div style="display:flex;gap:26px;align-items:center;padding:22px 30px;border-radius:28px;background:rgba(255,255,255,.62);border:1.5px solid rgba(255,255,255,.9);backdrop-filter:blur(18px);box-shadow:0 18px 50px -24px rgba(0,0,0,.45)">
    <div style="font:400 ${fs * 1.9}px/1 'Bebas Neue';color:#a56a2a;width:${fs * 1.6}px">0${i + 1}</div>
    <div><div style="font:600 ${fs}px/1.15 Barlow;color:#0d0c0a">${t}</div><div style="font-size:${fs * .74}px;color:#3b3833;margin-top:4px">${d}</div></div></div>`).join('')}</div>`;
const light = `
  <img class="ph" src="${FOTO('334')}" style="object-position:62% 50%;filter:grayscale(1) contrast(1.05) brightness(1.08)">
  <div class="L" style="background:linear-gradient(180deg,rgba(246,244,241,.55),rgba(246,244,241,0) 40%)"></div>${grain}`;
const topDark = t => top(t).replace('class="top"', 'class="top" style="color:#0d0c0a"').replace('beats2me-logo-white.svg', 'beats2me-logo-white.svg" style="filter:invert(1)');
const p4 = {
  post: `${light}
    ${topDark(N(4))}
    <div style="position:absolute;left:64px;right:64px;top:140px"><h2 style="font-size:150px;color:#0d0c0a">Así de<br><span style="color:#a56a2a">fácil.</span></h2></div>
    <div style="position:absolute;left:64px;right:64px;bottom:64px">${steps(32)}</div>`,
  story: `${light}
    ${topDark('Para artistas')}
    <div style="position:absolute;left:64px;right:64px;top:230px"><h2 style="font-size:190px;color:#0d0c0a">Así de<br><span style="color:#a56a2a">fácil.</span></h2></div>
    <div style="position:absolute;left:64px;right:64px;bottom:250px">${steps(36)}</div>
    <div style="position:absolute;left:0;right:0;bottom:130px;text-align:center"><span class="url" style="color:#0d0c0a;background:rgba(246,244,241,.85);padding:14px 26px;border-radius:999px">↑ toca el enlace · paso 1</span></div>`,
};

// ---------- 5 · Tu próxima canción (cierre con reproductor) ----------
const p5 = {
  post: `
    ${layered({ id: '669', pos: '52% 30%', giant: 'TU CANCIÓN', gTop: 175, gSize: 285 })}
    ${shade(40, 82)}
    ${top(N(5))}
    <div style="position:absolute;left:130px;bottom:300px">${player({ cover: COVER_TU, title: 'Tu próxima canción', artist: 'Tu nombre aquí', progress: .2, t: '0:01' })}</div>
    <div style="position:absolute;left:64px;right:64px;bottom:72px">
      <p class="lead" style="margin-bottom:28px">Tu historia merece sonar así. Empieza hoy.</p>${cta('Reserva tu sesión de escucha ↗')}</div>`,
  story: `
    ${layered({ id: '669', pos: '50% 30%', giant: 'TU CANCIÓN', gTop: 200, gSize: 228 })}
    ${shade(40, 78)}
    ${top('Para artistas')}
    <div style="position:absolute;left:80px;bottom:470px">${player({ cover: COVER_TU, title: 'Tu próxima canción', artist: 'Tu nombre aquí', progress: .2, t: '0:01', w: 920 })}</div>
    <div style="position:absolute;left:0;right:0;bottom:300px;text-align:center"><span class="cta">Reserva tu sesión ↗</span></div>
    ${swipe('beats2me.com/artistas')}`,
};

if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  renderAll([['1-necesitas-una-cancion', p1], ['2-ideas-o-maquetas', p2], ['3-conectamos-tu-talento', p3], ['4-asi-de-facil', p4], ['5-tu-proxima-cancion', p5]], OUT);
}
