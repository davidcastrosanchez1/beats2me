// Genera las piezas de Instagram de Beats2me (PNG) con Playwright.
// Uso: node herramientas/disenos_instagram.js  → marketing/instagram/disenos/*.png
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'marketing/instagram/disenos');
const asset = (p) => 'data:' + (p.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg') + ';base64,' +
  fs.readFileSync(path.join(ROOT, p)).toString('base64');
const LOGO = asset('beats2me-logo-white.svg');
const COVER_LUZ = asset('assets/covers/luz-de-la-navidad.jpg');
const COVER_NAV = asset('assets/covers/ya-es-navidad.jpg');

const font = (fam, w, file) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${
  fs.readFileSync(path.join(ROOT, 'marketing/instagram/fuentes', file)).toString('base64')}) format('woff2')}`;
const CSS = [font('Bebas Neue', 400, 'BebasNeue-400.woff2'), font('Oswald', 400, 'Oswald-400.woff2'),
  font('Oswald', 600, 'Oswald-600.woff2'), font('Barlow', 400, 'Barlow-400.woff2'), font('Barlow', 600, 'Barlow-600.woff2')].join('') + `
*{box-sizing:border-box;margin:0;padding:0}
body{width:var(--w);height:var(--h);background:#080808;color:#f6f4f1;font-family:Barlow,sans-serif;overflow:hidden;position:relative}
.bg{position:absolute;inset:0;background:
  radial-gradient(900px 700px at 85% 10%,rgba(215,166,72,.22),transparent 60%),
  radial-gradient(700px 600px at 0% 100%,rgba(165,106,42,.25),transparent 60%),#080808}
.grain{position:absolute;inset:0;opacity:.07;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E")}
.pad{position:absolute;inset:0;padding:84px 80px;display:flex;flex-direction:column}
.logo{height:62px;width:auto}
.eyebrow{font-family:Oswald;font-size:26px;letter-spacing:.24em;text-transform:uppercase;color:#d7a648;display:flex;align-items:center;gap:16px}
.eyebrow:before{content:"";width:14px;height:14px;border-radius:50%;background:#d7a648;box-shadow:0 0 18px #d7a648}
h1{font-family:'Bebas Neue';font-weight:400;text-transform:uppercase;line-height:.9;letter-spacing:.005em}
.gold{background:linear-gradient(135deg,#f0d394,#d7a648 45%,#a56a2a);-webkit-background-clip:text;color:transparent}
p.sub{font-size:40px;line-height:1.3;color:#d9d4cc;max-width:880px}
.cta{display:inline-flex;align-items:center;gap:18px;align-self:flex-start;font:600 34px/1 Barlow;padding:30px 46px;border-radius:999px;background:linear-gradient(135deg,#f0d394,#d7a648 45%,#a56a2a);color:#140e05;box-shadow:0 20px 60px -20px rgba(215,166,72,.7)}
.url{font-family:Oswald;font-size:26px;letter-spacing:.18em;color:#9f9a91;text-transform:uppercase}
.vinyl{position:absolute;border-radius:50%;background:
  radial-gradient(circle,#d7a648 0 9%,#080808 9.5% 11%,transparent 11.5%),
  repeating-radial-gradient(circle,#141312 0 3px,#1d1b18 3px 5px);
  box-shadow:0 40px 120px rgba(0,0,0,.8),inset 0 0 0 2px rgba(215,166,72,.25)}
.vinyl:after{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 30deg,transparent 0 20%,rgba(255,255,255,.07) 25%,transparent 30% 70%,rgba(255,255,255,.05) 75%,transparent 80%)}
.wave{display:flex;align-items:center;gap:9px;height:140px}
.wave i{display:block;width:12px;border-radius:6px;background:linear-gradient(#f0d394,#a56a2a)}
.chip{font-family:Oswald;font-size:26px;letter-spacing:.12em;text-transform:uppercase;border:1px solid rgba(215,166,72,.45);color:#f0d394;padding:14px 24px;border-radius:999px}
.row{display:flex;gap:16px;flex-wrap:wrap}
.spacer{flex:1}
.num{font-family:'Bebas Neue';font-size:300px;line-height:.8;color:transparent;-webkit-text-stroke:2px rgba(215,166,72,.55)}
.card{background:#151514;border:1px solid rgba(215,166,72,.2);border-radius:36px;padding:44px}
`;

const wave = (n, seed = 3) => {
  let s = seed, out = '';
  for (let i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; const h = 20 + Math.round((s / 233280) * 120 * Math.sin((i / n) * Math.PI) + 10); out += `<i style="height:${h}px"></i>`; }
  return `<div class="wave">${out}</div>`;
};
const page = (w, h, body) => `<!doctype html><html><head><meta charset="utf-8"><style>:root{--w:${w}px;--h:${h}px}${CSS}</style></head>
<body><div class="bg"></div><div class="grain"></div>${body}</body></html>`;
const F = (b) => page(1080, 1350, b);
const S = (b) => page(1080, 1920, b);

const pieces = {
  // ---------- A. ARTISTAS ----------
  'A1-artistas-feed': F(`
    <div class="vinyl" style="width:820px;height:820px;right:-300px;top:330px"></div>
    <div class="pad">
      <img class="logo" src="${LOGO}">
      <div style="height:90px"></div>
      <div class="eyebrow">Para cantantes y bandas</div>
      <h1 style="font-size:168px;margin-top:28px">Tienes la voz.<br><span class="gold">Nosotros<br>la canción.</span></h1>
      <p class="sub" style="margin-top:36px;max-width:640px">Reserva una sesión de escucha y llegamos con canciones e ideas hechas para tu voz.</p>
      <div class="spacer"></div>
      <div class="cta">Reserva tu sesión ↗</div>
      <div class="url" style="margin-top:28px">beats2me.com/artistas</div>
    </div>`),
  'A2-artistas-story': S(`
    <div class="vinyl" style="width:1000px;height:1000px;left:40px;top:930px"></div>
    <div class="pad" style="padding:260px 80px 360px">
      <div class="eyebrow">Sesión de escucha · gratis</div>
      <h1 style="font-size:190px;margin-top:30px">¿Buscas tu<br><span class="gold">próxima<br>canción?</span></h1>
      <div class="row" style="margin-top:44px">
        <span class="chip">Del catálogo</span><span class="chip">Co-escritura</span><span class="chip">Llave en mano</span>
      </div>
      <div class="spacer"></div>
      <div class="cta">Desliza y reserva ↑</div>
    </div>`),

  // ---------- B. MARCAS ----------
  'B1-marcas-feed': F(`
    <div class="pad">
      <img class="logo" src="${LOGO}">
      <div style="height:80px"></div>
      <div class="eyebrow">Música para marcas</div>
      <h1 style="font-size:176px;margin-top:28px">Tu marca<br>tiene logo.<br><span class="gold">¿Tiene sonido?</span></h1>
      <div style="margin-top:46px">${wave(62, 7)}</div>
      <p class="sub" style="margin-top:30px">Jingles, canciones de campaña e identidad sonora que la gente tararea.</p>
      <div class="spacer"></div>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div class="cta">Escríbenos por WhatsApp</div>
        <div class="url">Costa Rica · ES/EN</div>
      </div>
    </div>`),
  'B2-marcas-story': S(`
    <div class="pad" style="padding:260px 80px 360px">
      <div class="eyebrow">Jingles · Identidad sonora</div>
      <h1 style="font-size:200px;margin-top:30px">Que te<br>reconozcan<br><span class="gold">con los ojos<br>cerrados.</span></h1>
      <div style="margin-top:60px">${wave(64, 11)}</div>
      <div class="spacer"></div>
      <p class="sub" style="margin-bottom:40px">Composición, producción y voces reales. Apruebas cada versión desde tu teléfono.</p>
      <div class="cta">Cotiza tu jingle →</div>
    </div>`),

  // ---------- C. CARRUSEL: cómo se hace un jingle ----------
  'C1-carrusel-portada': F(`
    <div class="vinyl" style="width:700px;height:700px;right:-220px;bottom:-160px"></div>
    <div class="pad">
      <img class="logo" src="${LOGO}">
      <div class="spacer"></div>
      <div class="eyebrow">Carrusel · Desliza →</div>
      <h1 style="font-size:200px;margin-top:24px">Cómo nace<br><span class="gold">un jingle</span><br>que no se<br>olvida</h1>
      <div class="spacer"></div>
      <div class="url">4 pasos · De la idea al máster</div>
    </div>`),
  'C2-carrusel-paso1': F(`
    <div class="pad"><div class="num">01</div>
      <h1 style="font-size:130px;margin-top:40px">Nos cuentas<br><span class="gold">tu historia</span></h1>
      <p class="sub" style="margin-top:36px">Qué vendes, a quién le hablas y qué quieres que sientan. Una nota de voz basta.</p>
      <div class="spacer"></div><div class="url">Paso 1 de 4 →</div></div>`),
  'C3-carrusel-paso2': F(`
    <div class="pad"><div class="num">02</div>
      <h1 style="font-size:130px;margin-top:40px">Escribimos<br><span class="gold">el gancho</span></h1>
      <p class="sub" style="margin-top:36px">Letra, melodía y una frase que se queda pegada. Tu marca dentro de la canción, sin sonar a anuncio.</p>
      <div style="margin-top:40px">${wave(60, 5)}</div>
      <div class="spacer"></div><div class="url">Paso 2 de 4 →</div></div>`),
  'C4-carrusel-paso3': F(`
    <div class="pad"><div class="num">03</div>
      <h1 style="font-size:130px;margin-top:40px">Escuchas y<br><span class="gold">comentas</span></h1>
      <div class="card" style="margin-top:44px">
        <div class="eyebrow" style="font-size:22px">Beats2me Portal · privado</div>
        <div style="font:600 40px Barlow;margin-top:20px">Jingle — Demo 2</div>
        <div style="margin-top:22px;height:10px;border-radius:6px;background:linear-gradient(90deg,#d7a648 58%,#2a2724 58%)"></div>
        <div style="margin-top:26px;font-size:32px;color:#d9d4cc"><b style="color:#f0d394">0:14</b> ¿Podemos subir un poco la voz aquí?</div>
      </div>
      <div class="spacer"></div><div class="url">Paso 3 de 4 →</div></div>`),
  'C5-carrusel-paso4': F(`
    <div class="pad"><div class="num">04</div>
      <h1 style="font-size:130px;margin-top:40px">Apruebas y<br><span class="gold">suena en todas partes</span></h1>
      <div class="row" style="margin-top:44px"><span class="chip">Radio</span><span class="chip">Reels</span><span class="chip">TikTok</span><span class="chip">Tienda</span><span class="chip">Eventos</span></div>
      <div class="spacer"></div>
      <div class="cta">Cotiza por WhatsApp →</div>
      <div class="url" style="margin-top:28px">Link en la bio · beats2me.com</div></div>`),

  // ---------- D. NAVIDAD: Luz de la navidad ----------
  'D1-navidad-feed': F(`
    <div class="pad" style="align-items:center;text-align:center">
      <div class="eyebrow">Ya disponible en Spotify</div>
      <img src="${COVER_LUZ}" style="width:640px;height:640px;border-radius:24px;margin-top:44px;box-shadow:0 50px 120px -30px rgba(215,166,72,.55)">
      <h1 style="font-size:130px;margin-top:50px"><span class="gold">Luz de la navidad</span></h1>
      <p class="sub" style="margin-top:14px">El álbum navideño de Beats2me. Para poner en la cena del 24.</p>
      <div class="spacer"></div>
      <div class="cta" style="align-self:center">Escúchalo ahora ▸</div>
    </div>`),
  'D2-navidad-story': S(`
    <div class="pad" style="padding:260px 80px 360px;align-items:center;text-align:center">
      <div class="eyebrow">Navidad 2026</div>
      <img src="${COVER_NAV}" style="width:820px;height:820px;border-radius:28px;margin-top:50px;box-shadow:0 50px 140px -30px rgba(215,166,72,.6)">
      <h1 style="font-size:150px;margin-top:60px">Pon la <span class="gold">aguja.</span></h1>
      <p class="sub" style="margin-top:10px">La música navideña de Beats2me, en Spotify.</p>
      <div class="spacer"></div>
      <div class="cta" style="align-self:center">Desliza y escucha ↑</div>
    </div>`),

  // ---------- E. MARCA / ALCANCE ----------
  'E1-manifiesto-feed': F(`
    <div class="vinyl" style="width:900px;height:900px;left:90px;top:-560px;opacity:.6"></div>
    <div class="pad" style="justify-content:center;align-items:center;text-align:center">
      <h1 style="font-size:150px">No producimos<br>canciones.<br><span class="gold">Creamos<br>emociones.</span></h1>
      <img class="logo" src="${LOGO}" style="margin-top:70px;height:70px">
    </div>`),
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const [name, html] of Object.entries(pieces)) {
    const story = html.includes('--h:1920px');
    const p = await browser.newPage({ viewport: { width: 1080, height: story ? 1920 : 1350 }, deviceScaleFactor: 1 });
    await p.setContent(html, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, name + '.png') });
    await p.close();
    console.log('✓', name);
  }
  await browser.close();
})();
