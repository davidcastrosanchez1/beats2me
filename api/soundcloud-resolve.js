// Convierte el enlace de una canción de SoundCloud (incluidas las privadas /s-XXXX)
// al formato que acepta el reproductor incrustado: api.soundcloud.com/tracks/<id>?secret_token=...
// Solo consulta páginas de soundcloud.com.
module.exports = async (req, res) => {
  const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
  let u;
  try { u = new URL(String((req.query && req.query.url) || '')); } catch (e) { return send(400, { error: 'enlace no válido' }); }
  if (u.protocol !== 'https:' || u.hostname !== 'soundcloud.com') return send(400, { error: 'solo enlaces de soundcloud.com' });
  const parts = u.pathname.split('/').filter(Boolean);
  if (parts.length < 2 || parts.length > 3 || parts.some(p => !/^[\w-]+$/.test(p))) return send(400, { error: 'no es el enlace de una canción' });

  let html;
  try {
    const r = await fetch('https://soundcloud.com/' + parts.join('/'), { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Beats2me/1.0)' } });
    if (!r.ok) return send(404, { error: 'SoundCloud no encontró la canción' });
    html = await r.text();
  } catch (e) { return send(502, { error: 'no se pudo consultar SoundCloud' }); }

  // Busca el objeto "track" cuyo permalink coincide con el enlace.
  const permalink = parts[1];
  const tracks = [...html.matchAll(/"id":(\d+),"kind":"track"/g)];
  let id = null;
  for (let i = 0; i < tracks.length; i++) {
    const start = tracks[i].index, end = i + 1 < tracks.length ? tracks[i + 1].index : start + 4000;
    if (html.slice(start, end).includes(`"permalink":"${permalink}"`)) { id = tracks[i][1]; break; }
  }
  if (!id) return send(404, { error: 'no se encontró la canción en la página' });

  let secret = parts[2] && parts[2].startsWith('s-') ? parts[2] : null;
  if (!secret) { const m = html.match(/"secret_token":"(s-[\w-]+)"/); if (m && parts.length === 3) secret = m[1]; }
  const api = `https://api.soundcloud.com/tracks/${id}` + (secret ? `?secret_token=${secret}` : '');

  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  return send(200, { api, id });
};
