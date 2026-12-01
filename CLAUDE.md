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
- Lo interno (`research_notes`, `reports`, `herramientas`, `canciones`, `auditorias`, `.claude`) no se publica: está en `.vercelignore`.
- Al cambiar contenido visible, mantener al día `sitemap.xml` (lastmod), `llms.txt` y el JSON-LD de `index.html`.
