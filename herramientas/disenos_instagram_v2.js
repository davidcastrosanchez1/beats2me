// Dirección gráfica v2 para Instagram de Beats2me: fotografía protagonista, tipografía gigante detrás
// del sujeto, reproductor «glass» y movimiento. 5 posts (1080×1350) + 5 historias (1080×1920).
// Uso: node herramientas/disenos_instagram_v2.js  → marketing/instagram/disenos-v2/*.png
// Fotos y recortes en marketing/instagram/fotos/ (ver CREDITOS.md).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'marketing/instagram/disenos-v2');
const f = p => pathToFileURL(path.join(ROOT, p)).href;
const FOTO = id => f(`marketing/instagram/fotos/p${id}.jpg`);
const CUT = id => f(`marketing/instagram/fotos/cut${id}.png`);
const LOGO = f('beats2me-logo-white.svg');
const COVER = { luz: f('assets/covers/luz-de-la-navidad.jpg'), nav: f('assets/covers/ya-es-navidad.jpg'), pv: f('assets/covers/el-pura-vida-se-siente.jpg') };

const font = (fam, w, file) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(${f('marketing/instagram/fuentes/' + file)}) format('woff2')}`;
const CSS = [font('Bebas Neue', 400, 'BebasNeue-400.woff2'), font('Oswald', 400, 'Oswald-400.woff2'), font('Oswald', 600, 'Oswald-600.woff2'),
  font('Barlow', 400, 'Barlow-400.woff2'), font('Barlow', 600, 'Barlow-600.woff2')].join('') + `
*{box-sizing:border-box;margin:0;padding:0}
body{width:var(--w);height:var(--h);background:#080808;color:#f6f4f1;font-family:Barlow,sans-serif;overflow:hidden;position:relative}
.L{position:absolute;inset:0}
.ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.bw{filter:grayscale(1) contrast(1.25) brightness(.78)}
.warm{filter:grayscale(.35) sepia(.35) contrast(1.15) brightness(.72) saturate(1.1)}
.tint{position:absolute;inset:0;background:linear-gradient(160deg,rgba(215,166,72,.0) 30%,rgba(165,106,42,.45));mix-blend-mode:soft-light}
.shade-b{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,8,8,0) 45%,rgba(8,8,8,.92) 88%)}
.shade-t{position:absolute;inset:0;background:linear-gradient(0deg,rgba(8,8,8,0) 70%,rgba(8,8,8,.7))}
.vig{position:absolute;inset:0;box-shadow:inset 0 0 260px 40px rgba(0,0,0,.75)}
.grain{position:absolute;inset:-50%;opacity:.13;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23n)'/%3E%3C/svg%3E")}
.giant{position:absolute;left:0;right:0;padding-top:.16em;margin-top:-.16em;font-family:'Bebas Neue';text-transform:uppercase;line-height:.8;text-align:center;letter-spacing:-.01em;white-space:nowrap}
.gold{background:linear-gradient(135deg,#f6dfa6,#d7a648 45%,#a56a2a);-webkit-background-clip:text;background-clip:text;color:transparent}
.outline{color:transparent;-webkit-text-stroke:3px rgba(240,211,148,.85)}
.top{position:absolute;left:64px;right:64px;top:56px;display:flex;justify-content:space-between;align-items:center;font:400 22px/1 Oswald;letter-spacing:.28em;text-transform:uppercase;color:#e9e4db}
.top img{height:46px}
.tag{display:flex;align-items:center;gap:12px}
.tag:before{content:"";width:10px;height:10px;border-radius:50%;background:#d7a648;box-shadow:0 0 14px #d7a648}
.side{position:absolute;right:52px;top:50%;transform:translateY(-50%) rotate(90deg);transform-origin:center;font:400 20px/1 Oswald;letter-spacing:.4em;color:rgba(246,244,241,.6);white-space:nowrap}
h2{font-family:'Bebas Neue';font-weight:400;text-transform:uppercase;line-height:.88}
.lead{font-size:34px;line-height:1.3;color:#e2ddd4}
.cta{display:inline-flex;align-items:center;gap:16px;font:600 30px/1 Barlow;padding:24px 38px;border-radius:999px;background:linear-gradient(135deg,#f6dfa6,#d7a648 45%,#a56a2a);color:#140e05;box-shadow:0 18px 50px -16px rgba(215,166,72,.75)}
.cta.ghost{background:rgba(255,255,255,.08);color:#f6f4f1;border:1.5px solid rgba(255,255,255,.35);box-shadow:none;backdrop-filter:blur(14px)}
.url{font:400 22px/1 Oswald;letter-spacing:.24em;color:rgba(246,244,241,.7);text-transform:uppercase}
.glass{background:linear-gradient(135deg,rgba(255,255,255,.18),rgba(255,255,255,.05));border:1.5px solid rgba(255,255,255,.28);backdrop-filter:blur(26px) saturate(1.3);-webkit-backdrop-filter:blur(26px) saturate(1.3);border-radius:40px;box-shadow:0 30px 80px -20px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.35)}
.bar{height:8px;border-radius:4px;background:rgba(255,255,255,.22);position:relative;overflow:hidden}
.bar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,#f0d394,#d7a648)}
.ctrl{display:flex;justify-content:space-between;align-items:center}
.ctrl svg{fill:#f6f4f1}
.eq{display:flex;gap:5px;align-items:flex-end;height:30px}.eq b{width:6px;border-radius:3px;background:#d7a648}
.chip{font:400 22px/1 Oswald;letter-spacing:.2em;text-transform:uppercase;padding:14px 22px;border-radius:999px;border:1.5px solid rgba(240,211,148,.6);color:#f0d394;background:rgba(8,8,8,.35);backdrop-filter:blur(10px)}
`;

const ICON = {
  prev: '<svg width="46" height="46" viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>',
  next: '<svg width="46" height="46" viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/></svg>',
  pause: '<svg width="64" height="64" viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
  heart: '<svg width="40" height="40" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-10-9.3C.3 8.4 2.3 4.5 6 4.5c2.1 0 3.4 1.1 4 2.2.6-1.1 1.9-2.2 4-2.2 3.7 0 5.7 3.9 4 7.2C19.5 16.4 12 21 12 21z"/></svg>',
  list: '<svg width="40" height="40" viewBox="0 0 24 24"><path d="M3 6h14v2H3zm0 5h14v2H3zm0 5h9v2H3zm16-1V7h2v8a3 3 0 1 1-2-2.8z"/></svg>',
};
const eq = n => `<div class="eq">${Array.from({ length: n }, (_, i) => `<b style="height:${[40, 85, 60, 100, 70, 45, 90, 55][i % 8]}%"></b>`).join('')}</div>`;
const grain = '<div class="grain"></div>';
const top = (left, right) => `<div class="top"><span class="tag">${left}</span>${right || `<img src="${LOGO}" alt="">`}</div>`;
// Foto + texto gigante detrás del sujeto (el recorte va encima del texto).
const layered = ({ id, cls = 'bw', pos = '50% 50%', giant, gTop, gSize, gCls = 'gold', extra = '' }) => `
  <img class="ph ${cls}" src="${FOTO(id)}" style="object-position:${pos}">
  <div class="tint"></div>
  <div class="giant ${gCls}" style="top:${gTop}px;font-size:${gSize}px">${giant}</div>
  ${extra}
  <img class="ph ${cls}" src="${CUT(id)}" style="object-position:${pos}">`;

const player = ({ cover, title, artist, progress = 0.38, w = 820, t = '1:12' }) => `
  <div class="glass" style="width:${w}px;padding:34px 38px">
    <div style="display:flex;gap:28px;align-items:center">
      <img src="${cover}" style="width:150px;height:150px;border-radius:22px;object-fit:cover;box-shadow:0 14px 40px rgba(0,0,0,.5)">
      <div style="flex:1;min-width:0">
        <div style="font:400 20px/1 Oswald;letter-spacing:.24em;color:#f0d394;text-transform:uppercase;margin-bottom:12px">Sonando ahora</div>
        <div style="font:600 44px/1.05 Barlow;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</div>
        <div style="font-size:28px;color:rgba(246,244,241,.7);margin-top:8px">${artist}</div>
      </div>
      ${eq(5)}
    </div>
    <div style="display:flex;align-items:center;gap:18px;margin:32px 0 26px;font:400 22px/1 Oswald;color:rgba(246,244,241,.75)">
      <span>${t}</span><div class="bar" style="flex:1"><i style="width:${progress * 100}%"></i></div><span>B2M</span></div>
    <div class="ctrl" style="padding:0 20px">${ICON.heart}${ICON.prev}${ICON.pause}${ICON.next}${ICON.list}</div>
  </div>`;

// ---------- 1 · Artistas: «TU VOZ» ----------
const artistas = {
  post: `
    ${layered({ id: '669', pos: '52% 30%', giant: 'TU VOZ', gTop: 175, gSize: 500 })}
    <div class="shade-b"></div><div class="vig"></div>${grain}
    ${top('Para artistas · 01')}
    <div class="side">STUDIO SESSION — CR</div>
    <div style="position:absolute;left:64px;right:64px;bottom:72px">
      <h2 style="font-size:118px">Nosotros<br><span class="gold">la canción.</span></h2>
      <p class="lead" style="margin:22px 0 34px;max-width:760px">Llegas con una idea, un tarareo o una historia. Sales con una canción lista para lanzar.</p>
      <div style="display:flex;align-items:center;justify-content:space-between"><span class="cta">Reserva tu sesión ↗</span><span class="url">beats2me.com/artistas</span></div>
    </div>`,
  story: `
    ${layered({ id: '669', pos: '50% 30%', giant: 'TU VOZ', gTop: 150, gSize: 400 })}
    <div class="shade-b" style="background:linear-gradient(180deg,rgba(8,8,8,0) 50%,rgba(8,8,8,.95) 86%)"></div><div class="vig"></div>${grain}
    ${top('Para artistas')}
    <div style="position:absolute;left:64px;right:64px;bottom:300px">
      <h2 style="font-size:132px">Nosotros<br><span class="gold">la canción.</span></h2>
      <p class="lead" style="margin:24px 0 0">De tu idea a una canción lista para Spotify.</p>
    </div>
    <div style="position:absolute;left:0;right:0;bottom:150px;text-align:center" class="url">↑ toca el enlace · reserva tu sesión</div>`,
};

// ---------- 2 · Marcas: movimiento / RGB ----------
const rgb = (id, pos) => `
  <img class="ph" src="${FOTO(id)}" style="object-position:${pos};filter:grayscale(1) contrast(1.6) brightness(.5)">
  <img class="ph" src="${FOTO(id)}" style="object-position:${pos};mix-blend-mode:screen;opacity:.8;transform:translateX(-34px) scale(1.05);filter:grayscale(1) contrast(1.6) brightness(.5) sepia(1) saturate(4) hue-rotate(-4deg) blur(1.5px)">
  <img class="ph" src="${FOTO(id)}" style="object-position:${pos};mix-blend-mode:screen;opacity:.35;transform:translateX(40px) scale(1.07);filter:grayscale(1) contrast(1.6) brightness(.3) sepia(1) saturate(3) hue-rotate(195deg) blur(4px)">
  <div class="L" style="background:repeating-linear-gradient(90deg,rgba(0,0,0,.0) 0 6px,rgba(0,0,0,.18) 6px 7px);mix-blend-mode:multiply"></div>`;
const marcas = {
  post: `
    ${rgb('452', '50% 40%')}
    <div class="shade-b" style="background:linear-gradient(180deg,rgba(8,8,8,.15) 0%,rgba(8,8,8,0) 30%,rgba(8,8,8,.9) 82%)"></div><div class="vig"></div>${grain}
    ${top('Para marcas · 02')}
    <div style="position:absolute;left:64px;right:64px;top:170px">
      <h2 style="font-size:190px;letter-spacing:-.005em">Tu marca<br><span class="outline">tiene un</span><br><span class="gold">sonido.</span></h2>
    </div>
    <div style="position:absolute;left:64px;right:64px;bottom:72px">
      <div style="display:flex;gap:14px;margin-bottom:30px"><span class="chip">Jingles</span><span class="chip">Campañas</span><span class="chip">Eventos</span></div>
      <p class="lead" style="margin-bottom:34px;max-width:820px">Hacemos que la gente reconozca tu marca con los ojos cerrados.</p>
      <div style="display:flex;align-items:center;justify-content:space-between"><span class="cta">Cotiza por WhatsApp ↗</span><span class="url">beats2me.com</span></div>
    </div>`,
  story: `
    ${rgb('158', '50% 40%')}
    <div class="shade-b" style="background:linear-gradient(180deg,rgba(8,8,8,.3),rgba(8,8,8,0) 30%,rgba(8,8,8,.92) 80%)"></div><div class="vig"></div>${grain}
    ${top('Para marcas')}
    <div style="position:absolute;left:64px;right:64px;top:300px"><h2 style="font-size:210px">Que te<br>reconozcan<br><span class="gold">a ciegas.</span></h2></div>
    <div style="position:absolute;left:64px;right:64px;bottom:300px">
      <div style="display:flex;gap:14px;margin-bottom:26px"><span class="chip">Jingles</span><span class="chip">Campañas</span><span class="chip">Eventos</span></div>
      <p class="lead">Música original para tu marca, lista para radio, redes y eventos.</p>
    </div>
    <div style="position:absolute;left:0;right:0;bottom:150px;text-align:center" class="url">↑ escríbenos · cotización sin compromiso</div>`,
};

// ---------- 3 · El Pura Vida Se Siente: reproductor glass ----------
const puravida = {
  post: `
    ${layered({ id: '1005', cls: 'warm', pos: '55% 35%', giant: 'PURA VIDA', gTop: 150, gSize: 330, gCls: 'gold' })}
    <div class="shade-b" style="background:linear-gradient(180deg,rgba(8,8,8,0) 50%,rgba(8,8,8,.85) 90%)"></div><div class="vig"></div>${grain}
    ${top('Nueva música · 03')}
    <div style="position:absolute;left:130px;bottom:150px">${player({ cover: COVER.pv, title: 'El Pura Vida Se Siente', artist: 'Beats2me', progress: .42 })}</div>
    <div style="position:absolute;left:64px;right:64px;bottom:62px;display:flex;justify-content:space-between" class="url"><span>Spotify · YouTube</span><span>Hecho en Costa Rica</span></div>`,
  story: `
    ${layered({ id: '1005', cls: 'warm', pos: '58% 35%', giant: 'PURA VIDA', gTop: 150, gSize: 268 })}
    <div class="shade-b" style="background:linear-gradient(180deg,rgba(8,8,8,0) 55%,rgba(8,8,8,.9) 90%)"></div><div class="vig"></div>${grain}
    ${top('Nueva música')}
    <div style="position:absolute;left:80px;bottom:420px">${player({ cover: COVER.pv, title: 'El Pura Vida Se Siente', artist: 'Beats2me', progress: .42, w: 920 })}</div>
    <div style="position:absolute;left:0;right:0;bottom:290px;text-align:center"><span class="cta">Escúchala en Spotify ↗</span></div>
    <div style="position:absolute;left:0;right:0;bottom:150px;text-align:center" class="url">Videoclip oficial en YouTube</div>`,
};

// ---------- 4 · Proceso: «De tarareo a canción» (editorial + tira de 4) ----------
const tiles = [['1079', '01', 'Idea'], ['145', '02', 'Letra'], ['39', '03', 'Producción'], ['158', '04', 'Lanzamiento']];
const strip = (h, size) => `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0;height:${h}px;border-top:1px solid rgba(255,255,255,.15)">${tiles.map(([id, n, t], i) => `
  <div style="position:relative;overflow:hidden;${i ? 'border-left:1px solid rgba(255,255,255,.15)' : ''}">
    <img class="ph bw" src="${FOTO(id)}" style="filter:grayscale(1) contrast(1.2) brightness(.55)">
    <div style="position:absolute;left:18px;right:18px;bottom:18px"><div style="font:400 ${size * .55}px/1 Oswald;color:#d7a648;letter-spacing:.2em">${n}</div>
    <div style="font:400 ${size}px/1 'Bebas Neue';margin-top:6px;letter-spacing:.04em">${t}</div></div></div>`).join('')}</div>`;
const proceso = {
  post: `
    <div style="position:absolute;left:0;right:0;top:0;height:930px;overflow:hidden">
      <img class="ph bw" src="${FOTO('1082')}" style="object-position:50% 70%">
      <div class="shade-b" style="background:linear-gradient(180deg,rgba(8,8,8,.55),rgba(8,8,8,.1) 35%,rgba(8,8,8,.85))"></div>
      <div style="position:absolute;left:64px;bottom:60px"><h2 style="font-size:176px">De tarareo<br><span class="gold">a canción.</span></h2></div>
      <div style="position:absolute;right:64px;bottom:70px;text-align:right" class="url">Así trabajamos<br><br>Desliza →</div>
    </div>${grain}
    ${top('El proceso · 04')}
    <div style="position:absolute;left:0;right:0;bottom:0">${strip(420, 44)}</div>`,
  story: `
    <div style="position:absolute;left:0;right:0;top:0;height:1180px;overflow:hidden">
      <img class="ph bw" src="${FOTO('1082')}" style="object-position:40% 70%">
      <div class="shade-b" style="background:linear-gradient(180deg,rgba(8,8,8,.6),rgba(8,8,8,.1) 35%,rgba(8,8,8,.9))"></div>
      <div style="position:absolute;left:64px;bottom:60px"><h2 style="font-size:190px">De tarareo<br><span class="gold">a canción.</span></h2>
      <p class="lead" style="margin-top:18px">4 pasos. Tú solo traes la idea.</p></div>
    </div>${grain}
    ${top('El proceso')}
    <div style="position:absolute;left:0;right:0;top:1180px">${strip(520, 40)}</div>
    <div style="position:absolute;left:0;right:0;bottom:110px;text-align:center" class="url">↑ toca el enlace · empieza la tuya</div>`,
};

// ---------- 5 · Navidad: carrusel de portadas + lista ----------
const covers = (big, sm, gap) => `<div style="display:flex;align-items:center;justify-content:center;gap:${gap}px">
  <img src="${COVER.nav}" style="width:${sm}px;height:${sm}px;border-radius:24px;object-fit:cover;opacity:.75;transform:perspective(900px) rotateY(22deg);box-shadow:0 20px 60px rgba(0,0,0,.6)">
  <div class="glass" style="padding:18px;border-radius:34px"><img src="${COVER.luz}" style="display:block;width:${big}px;height:${big}px;border-radius:22px;object-fit:cover"></div>
  <img src="${COVER.pv}" style="width:${sm}px;height:${sm}px;border-radius:24px;object-fit:cover;opacity:.75;transform:perspective(900px) rotateY(-22deg);box-shadow:0 20px 60px rgba(0,0,0,.6)"></div>`;
const tracks = (rows, fs) => `<div class="glass" style="padding:14px 30px;border-radius:30px">${rows.map(([t, a, on], i) => `
  <div style="display:flex;align-items:center;gap:22px;padding:18px 0;${i ? 'border-top:1px solid rgba(255,255,255,.12)' : ''}">
    <span style="font:400 ${fs * .8}px/1 Oswald;color:${on ? '#d7a648' : 'rgba(246,244,241,.5)'};width:34px">${on ? '▶' : '0' + (i + 1)}</span>
    <div style="flex:1"><div style="font:600 ${fs}px/1.1 Barlow;color:${on ? '#f0d394' : '#f6f4f1'}">${t}</div><div style="font-size:${fs * .7}px;color:rgba(246,244,241,.6);margin-top:4px">${a}</div></div>
    ${on ? eq(4) : ''}</div>`).join('')}</div>`;
const LIST = [['Luz', 'Luz de la navidad · Beats2me', true], ['Celebremos', 'Luz de la navidad · Beats2me'], ['Ya es Navidad', 'Sencillo · Beats2me']];
const navidad = {
  post: `
    <img class="ph warm" src="${FOTO('117')}" style="object-position:50% 60%;filter:sepia(.5) contrast(1.15) brightness(.6) saturate(1.2)">
    <div class="L" style="background:radial-gradient(700px 500px at 50% 35%,rgba(215,166,72,.25),transparent 70%),linear-gradient(180deg,rgba(8,8,8,.35),rgba(8,8,8,.55) 60%,rgba(8,8,8,.9))"></div>${grain}
    ${top('Navidad · 05')}
    <div style="position:absolute;left:0;right:0;top:150px">${covers(400, 250, 30)}</div>
    <div style="position:absolute;left:0;right:0;top:640px;text-align:center"><h2 style="font-size:120px">Luz de la <span class="gold">Navidad</span></h2>
      <div class="url" style="margin-top:12px">El álbum navideño de Beats2me</div></div>
    <div style="position:absolute;left:110px;right:110px;bottom:72px">${tracks(LIST, 34)}</div>`,
  story: `
    <img class="ph warm" src="${FOTO('117')}" style="object-position:50% 60%;filter:sepia(.5) contrast(1.15) brightness(.6) saturate(1.2)">
    <div class="L" style="background:radial-gradient(800px 700px at 50% 30%,rgba(215,166,72,.28),transparent 70%),linear-gradient(180deg,rgba(8,8,8,.35),rgba(8,8,8,.55) 55%,rgba(8,8,8,.92))"></div>${grain}
    ${top('Navidad')}
    <div style="position:absolute;left:0;right:0;top:240px">${covers(500, 280, 26)}</div>
    <div style="position:absolute;left:0;right:0;top:860px;text-align:center"><h2 style="font-size:150px">Luz de la<br><span class="gold">Navidad</span></h2></div>
    <div style="position:absolute;left:90px;right:90px;top:1240px">${tracks(LIST, 38)}</div>
    <div style="position:absolute;left:0;right:0;bottom:120px;text-align:center" class="url">↑ escúchala en Spotify</div>`,
};

const PIECES = [['1-artistas', artistas], ['2-marcas', marcas], ['3-pura-vida', puravida], ['4-proceso', proceso], ['5-navidad', navidad]];

// Renderiza piezas {nombre: {post, story}} en dir. Lo usan también otras campañas (p. ej. campana_artistas.js).
async function renderAll(pieces, dir) {
  const tmp = path.join(dir, '.tmp');
  fs.mkdirSync(tmp, { recursive: true });
  const browser = await chromium.launch();
  for (const [name, piece] of pieces) {
    for (const [kind, w, h] of [['post', 1080, 1350], ['story', 1080, 1920]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const file = path.join(tmp, `${name}-${kind}.html`);
      fs.writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body style="--w:${w}px;--h:${h}px">${piece[kind]}</body></html>`);
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(dir, `${name}-${kind}.png`) });
      await page.close();
      console.log('✓', `${name}-${kind}.png`);
    }
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}

module.exports = { CSS, ICON, eq, grain, top, layered, player, FOTO, CUT, LOGO, COVER, f, renderAll };
if (require.main === module) renderAll(PIECES, OUT);
