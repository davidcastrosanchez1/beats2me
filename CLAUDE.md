# Beats2me — instrucciones para Claude

## Flujo de Git / Pull Requests
- Al terminar cualquier cambio: commit, push a la rama de trabajo y **abrir el PR automáticamente** contra `main` (sin preguntar).
- Después de abrir el PR: revisar el diff (code review) y comprobar que el sitio carga sin errores.
- Si la revisión no encuentra problemas, **hacer merge del PR a `main`** (squash) sin pedir confirmación.
- Si la revisión encuentra problemas, corregirlos primero; si algo necesita decisión del dueño, avisar y no hacer merge.

## Sitio web
- Sitio estático servido por Vercel desde la raíz del repo (`vercel.json`).
- Idiomas: `index.html` = portada en **inglés** (`/`, principal); `es/index.html` = versión **toda en español** (`/es`). Cualquier cambio de contenido se hace en ambas y se mantienen los `hreflang`.
- Música: `musica.html` y `musica/*.html` (en español) se generan con `python3 herramientas/generar_musica.py`, que también regenera `sitemap.xml`.
- Formulario de contacto: `assets/contact-form.js` (compartido por `/` y `/es`). Guarda en la tabla `leads` de Supabase (`supabase/leads.sql`: la clave anon solo puede insertar). Si `SUPABASE_URL`/`SUPABASE_ANON_KEY` están vacíos o falla el envío, abre `mailto:`. Nunca poner la clave `service_role` en el sitio.
- Artistas: `/artistas` (`artistas.html` + `assets/artistas.js/.css`, ES por defecto, `?lang=en` o navegador en inglés). Formulario de 5 pasos que guarda en `artist_requests` (`supabase/artistas.sql`, anon solo inserta) y luego muestra el botón de citas de Google Calendar si `bookingUrl` está en `assets/supabase-config.js`. Sección «Para artistas» en `/` y `/es` (antes del Portal). Pestaña **Artistas** en `/admin`: estado, notas internas, enlaces a redes y «Crear proyecto en el Portal».
- Portal: `/portal` (`portal.html`, ES/EN automático) es la entrada pública: el cliente pega su enlace o código → `/escuchar/<código>`; botón al panel `/admin`. Enlazado en el menú y pie de `/` y `/es` y en las páginas de música.
- Escucha privada de clientes (estilo SoundCloud): `/escuchar/<código>` (`escuchar.html` + `assets/escucha.js`, rewrite en `vercel.json`) y panel `/admin` (`admin.html` + `assets/admin.js`, login Supabase). Audio en SoundCloud (enlaces privados); datos en Supabase (`supabase/escucha.sql`: el cliente solo usa funciones `escucha_*` con el código; admins en `public.admins`). Config pública en `assets/supabase-config.js`. Las canciones privadas (`/s-XXXX`) se convierten al formato del reproductor (`api.soundcloud.com/tracks/<id>?secret_token=`) con la función de Vercel `api/soundcloud-resolve.js`. Ambas páginas son `noindex` y están bloqueadas en `robots.txt`.
- Marketing: pestaña **Marketing** en `/admin` (`assets/marketing.js/.css`): Resumen, Calendario (tablero/mes/lista de publicaciones en `mk_posts`, archivos en el bucket público `marketing`; `supabase/marketing.sql`), Instagram, Anuncios (Meta Ads: ver y pausar/activar) y Conexión (estado + guía). Meta se llama solo desde el servidor: `api/meta.js` (exige JWT de admin) y `api/meta-cron.js` (publicación programada, llamada cada 15 min por `.github/workflows/publicar-instagram.yml` con `CRON_SECRET`). Variables de Vercel: `META_ACCESS_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` (y `CRON_SECRET` también en GitHub Secrets). Plan, copy y diseños de campañas en `marketing/instagram/` (no se publica).
- Caché: los `.js`/`.css` de `/assets` se revalidan siempre y los HTML los enlazan con `?v=<hash>`. **Después de cambiar cualquier JS/CSS (o regenerar música) ejecutar `python3 herramientas/version_assets.py`.**
- Lo interno (`research_notes`, `reports`, `herramientas`, `canciones`, `auditorias`, `supabase`, `.claude`) no se publica: está en `.vercelignore`.
- Al cambiar contenido visible, mantener al día `sitemap.xml` (lastmod), `llms.txt` y el JSON-LD de `index.html`.
