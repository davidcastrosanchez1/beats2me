"""Genera las páginas de música de beats2me.com (/musica y /musica/<cancion>).

Uso:  python3 herramientas/generar_musica.py
Para añadir una canción: agrega un diccionario a CANCIONES y vuelve a ejecutar.
Después actualiza sitemap.xml (el script lo hace) y llms.txt si cambia algo relevante.
"""
import html
import json
from pathlib import Path

SITE = "https://www.beats2me.com"
ROOT = Path(__file__).resolve().parent.parent

CANCIONES = [
    {
        "slug": "el-pura-vida-se-siente",
        "titulo": "El Pura Vida Se Siente",
        "fecha": "2025-11-16",
        "formato": "Sencillo",
        "album": None,
        "portada": "/assets/covers/el-pura-vida-se-siente.jpg",
        "spotify": "3cG5fb2ihT2s3eNgci54r3",
        "youtube": "lHrfB8QlJGI",
        "descripcion": "Una canción que convierte una identidad colectiva en una experiencia llena de energía, emoción y pertenencia. Disponible en Spotify y con videoclip oficial en YouTube.",
        "resumen": "Canción de Beats2me sobre el espíritu «pura vida», con videoclip oficial en YouTube.",
    },
    {
        "slug": "ya-es-navidad",
        "titulo": "Ya es Navidad",
        "fecha": "2025-12-03",
        "formato": "Sencillo",
        "album": None,
        "portada": "/assets/covers/ya-es-navidad.jpg",
        "spotify": "4fgOSX1wzWY97jx2caXa1t",
        "youtube": None,
        "descripcion": "Una canción navideña de Beats2me para celebrar que la Navidad ya llegó.",
        "resumen": "Canción navideña de Beats2me, disponible en Spotify.",
    },
    {
        "slug": "celebremos",
        "titulo": "Celebremos",
        "fecha": "2026-10-28",
        "formato": "Álbum",
        "album": "Luz de la navidad",
        "album_spotify": "6lCHTOlkbZyQ19RBvdiQqm",
        "portada": "/assets/covers/luz-de-la-navidad.jpg",
        "spotify": "73xtj3WPtL1B071eDmQaYb",
        "youtube": None,
        "descripcion": "Una canción de celebración incluida en el álbum navideño «Luz de la navidad» de Beats2me.",
        "resumen": "Canción del álbum «Luz de la navidad» de Beats2me.",
    },
    {
        "slug": "luz",
        "titulo": "Luz",
        "fecha": "2026-10-28",
        "formato": "Álbum",
        "album": "Luz de la navidad",
        "album_spotify": "6lCHTOlkbZyQ19RBvdiQqm",
        "portada": "/assets/covers/luz-de-la-navidad.jpg",
        "spotify": "0txpCBRl6PWA7MYMX1EC06",
        "youtube": None,
        "descripcion": "Canción del álbum navideño «Luz de la navidad» de Beats2me.",
        "resumen": "Canción principal del álbum «Luz de la navidad» de Beats2me.",
    },
]

MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
         "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


def fecha_larga(iso):
    a, m, d = iso.split("-")
    return f"{int(d)} de {MESES[int(m) - 1]} de {a}"


def e(texto):
    return html.escape(texto, quote=True)


HEAD = """<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="{url}">
  <meta name="theme-color" content="#080808">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <meta property="og:site_name" content="Beats2me">
  <meta property="og:locale" content="es_ES">
  <meta property="og:type" content="{og_type}">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{og_title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:image" content="{image}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{og_title}">
  <meta name="twitter:description" content="{desc}">
  <meta name="twitter:image" content="{image}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;700;800&amp;family=Space+Grotesk:wght@500;700&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/page.css">
  <script type="application/ld+json">
{jsonld}
  </script>
</head>
<body>
  <a class="skip-link" href="#main">Saltar al contenido</a>
  <header class="site-header">
    <div class="container nav">
      <a class="brand" href="/es" aria-label="Beats2me, inicio"><img src="/assets/beats2me-logo.png" width="1042" height="501" alt="Beats2me Music + Innovation"></a>
      <nav aria-label="Navegación principal">
        <a href="/es#servicios">Servicios</a>
        <a href="/musica">Música</a>
        <a href="/portal">Portal</a>
        <a href="/" class="lang-switch" hreflang="en" lang="en" aria-label="English version"><span class="flag flag-us" aria-hidden="true"></span>EN</a>
        <a href="/es#contacto" class="nav-cta">Empieza un proyecto</a>
      </nav>
    </div>
  </header>
  <main id="main" class="container">
"""

FOOT = """  </main>
  <footer class="container">
    <span>© 2026 Beats2me. Todos los derechos reservados.</span>
    <a href="/es">beats2me.com</a>
  </footer>
</body>
</html>
"""

ORG = {"@type": "MusicGroup", "@id": f"{SITE}/#artist", "name": "Beats2me", "url": f"{SITE}/", "sameAs": ["https://open.spotify.com/artist/4IpmqgkxqqO1cE5fhNRosH", "https://www.youtube.com/@Beats2me", "https://www.instagram.com/beats2me/"]}


def ld(obj):
    return "  " + json.dumps(obj, ensure_ascii=False, indent=2).replace("\n", "\n  ")


def breadcrumb(items):
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": u}
            for i, (n, u) in enumerate(items)
        ],
    }


def recording(c):
    rec = {
        "@type": "MusicRecording",
        "@id": f"{SITE}/musica/{c['slug']}#recording",
        "name": c["titulo"],
        "url": f"{SITE}/musica/{c['slug']}",
        "byArtist": ORG,
        "datePublished": c["fecha"],
        "image": SITE + c["portada"],
        "description": c["descripcion"],
        "inLanguage": "es",
        "sameAs": [f"https://open.spotify.com/track/{c['spotify']}"],
    }
    if c["youtube"]:
        rec["sameAs"].append(f"https://www.youtube.com/watch?v={c['youtube']}")
    if c["album"]:
        rec["inAlbum"] = {
            "@type": "MusicAlbum",
            "name": c["album"],
            "url": f"https://open.spotify.com/album/{c['album_spotify']}",
            "byArtist": ORG,
        }
    return rec


def pagina_cancion(c):
    url = f"{SITE}/musica/{c['slug']}"
    otras = [o for o in CANCIONES if o["slug"] != c["slug"]]
    origen = f"del álbum «{c['album']}»" if c["album"] else "sencillo"
    title = f"{c['titulo']} — Beats2me | Canción ({c['fecha'][:4]})"
    graph = {"@context": "https://schema.org", "@graph": [
        recording(c),
        breadcrumb([("Beats2me", f"{SITE}/es"), ("Música", f"{SITE}/musica"), (c["titulo"], url)]),
    ]}
    if c["youtube"]:
        graph["@graph"].append({
            "@type": "VideoObject",
            "name": f"{c['titulo']} — Video oficial",
            "description": c["descripcion"],
            "thumbnailUrl": f"https://i.ytimg.com/vi/{c['youtube']}/hqdefault.jpg",
            "uploadDate": c["fecha"],
            "embedUrl": f"https://www.youtube-nocookie.com/embed/{c['youtube']}",
            "contentUrl": f"https://www.youtube.com/watch?v={c['youtube']}",
        })
    out = HEAD.format(
        title=e(title), desc=e(c["resumen"] + " " + c["descripcion"])[:300], url=url,
        og_type="music.song", og_title=e(f"{c['titulo']} — Beats2me"),
        image=SITE + c["portada"], jsonld=ld(graph),
    )
    video = ""
    if c["youtube"]:
        video = f"""
      <div class="video">
        <iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/{c['youtube']}" title="{e(c['titulo'])} — video oficial de Beats2me" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
      </div>"""
    album_row = f"<div><dt>Álbum</dt><dd><a href=\"https://open.spotify.com/album/{c['album_spotify']}\" target=\"_blank\" rel=\"noopener\">{e(c['album'])}</a></dd></div>" if c["album"] else "<div><dt>Formato</dt><dd>Sencillo</dd></div>"
    links = f'<a class="button button-gold" href="https://open.spotify.com/track/{c["spotify"]}" target="_blank" rel="noopener">Escuchar en Spotify ↗</a>'
    if c["youtube"]:
        links += f'\n          <a class="button button-ghost" href="https://www.youtube.com/watch?v={c["youtube"]}" target="_blank" rel="noopener">Ver en YouTube ↗</a>'
    otras_html = "\n".join(
        f'        <li><a href="/musica/{o["slug"]}"><img src="{o["portada"]}" alt="Portada de {e(o["titulo"])}" width="64" height="64" loading="lazy"><span><strong>{e(o["titulo"])}</strong><small>{o["fecha"][:4]}</small></span></a></li>'
        for o in otras
    )
    out += f"""    <nav class="breadcrumb" aria-label="Ruta"><a href="/es">Inicio</a> / <a href="/musica">Música</a> / <span>{e(c['titulo'])}</span></nav>
    <article class="song">
      <img class="cover" src="{c['portada']}" alt="Portada de {e(c['titulo'])} de Beats2me" width="640" height="640">
      <div class="song-copy">
        <span class="eyebrow">Beats2me · {origen} · {c['fecha'][:4]}</span>
        <h1>{e(c['titulo'])}</h1>
        <p class="lead">{e(c['descripcion'])}</p>
        <div class="actions">
          {links}
        </div>
        <dl class="facts">
          <div><dt>Artista</dt><dd>Beats2me</dd></div>
          <div><dt>Lanzamiento</dt><dd><time datetime="{c['fecha']}">{fecha_larga(c['fecha'])}</time></dd></div>
          {album_row}
        </dl>
      </div>
    </article>
    <section class="player" aria-label="Reproductor">
      <iframe loading="lazy" src="https://open.spotify.com/embed/track/{c['spotify']}" title="Escuchar {e(c['titulo'])} en Spotify" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>{video}
    </section>
    <section class="cta">
      <h2>¿Quieres una canción así para tu historia o tu marca?</h2>
      <p>Beats2me compone y produce canciones originales, jingles e identidades sonoras.</p>
      <a class="button button-gold" href="/es#contacto">Empieza tu proyecto ↗</a>
    </section>
    <section class="more">
      <h2>Más música de Beats2me</h2>
      <ul class="song-list">
{otras_html}
      </ul>
    </section>
"""
    return out + FOOT


def pagina_indice():
    url = f"{SITE}/musica"
    graph = {"@context": "https://schema.org", "@graph": [
        {
            "@type": "CollectionPage",
            "name": "Música de Beats2me",
            "url": url,
            "inLanguage": "es",
            "mainEntity": {
                "@type": "ItemList",
                "itemListElement": [
                    {"@type": "ListItem", "position": i + 1, "url": f"{SITE}/musica/{c['slug']}", "name": c["titulo"]}
                    for i, c in enumerate(CANCIONES)
                ],
            },
        },
        breadcrumb([("Beats2me", f"{SITE}/es"), ("Música", url)]),
    ]}
    out = HEAD.format(
        title="Música de Beats2me | Canciones originales y lanzamientos",
        desc="Escucha las canciones de Beats2me: El Pura Vida Se Siente, Ya es Navidad y el álbum navideño Luz de la navidad (Celebremos, Luz). Composición y producción originales.",
        url=url, og_type="website", og_title="Música de Beats2me",
        image=f"{SITE}/assets/og-image.png", jsonld=ld(graph),
    )
    items = "\n".join(
        f'        <li><a href="/musica/{c["slug"]}"><img src="{c["portada"]}" alt="Portada de {e(c["titulo"])}" width="64" height="64" loading="lazy"><span><strong>{e(c["titulo"])}</strong><small>{e(c["album"] or "Sencillo")} · {c["fecha"][:4]}</small></span></a></li>'
        for c in CANCIONES
    )
    out += f"""    <nav class="breadcrumb" aria-label="Ruta"><a href="/es">Inicio</a> / <span>Música</span></nav>
    <section class="intro">
      <span class="eyebrow">Música seleccionada</span>
      <h1>Música de Beats2me</h1>
      <p class="lead">Canciones originales compuestas y producidas por Beats2me: sencillos, videoclips y el álbum navideño «Luz de la navidad».</p>
    </section>
    <ul class="song-list big">
{items}
    </ul>
    <section class="cta">
      <h2>Tu próxima canción puede empezar aquí.</h2>
      <a class="button button-gold" href="/es#contacto">Cuéntanos tu idea ↗</a>
    </section>
"""
    return out + FOOT


def _archivo_de(url):
    """Archivo HTML que sirve cada URL limpia."""
    if url == "/":
        return ROOT / "index.html"
    ruta = ROOT / url.strip("/")
    return ruta / "index.html" if (ruta / "index.html").exists() else ruta.with_suffix(".html")


def _lastmod(archivo):
    """Fecha real del último cambio: hoy si el archivo tiene cambios sin guardar en git,
    si no, la fecha del último commit que lo modificó."""
    import subprocess
    from datetime import date
    rel = str(archivo.relative_to(ROOT))
    try:
        sucio = subprocess.run(["git", "status", "--porcelain", "--", rel], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        if not sucio:
            fecha = subprocess.run(["git", "log", "-1", "--format=%cs", "--", rel], cwd=ROOT, capture_output=True, text=True).stdout.strip()
            if fecha:
                return fecha
    except OSError:
        pass
    return date.today().isoformat()


# Pares de idioma (inglés, español) para las etiquetas hreflang del sitemap.
PARES_IDIOMA = [("/", "/es"), ("/faq", "/es/faq")]


def actualizar_sitemap():
    urls = [("/", "1.0"), ("/es", "0.9"), ("/faq", "0.7"), ("/es/faq", "0.7"), ("/artistas", "0.8"), ("/musica", "0.8")] + [(f"/musica/{c['slug']}", "0.7") for c in CANCIONES]
    alternos = {}
    for en, es in PARES_IDIOMA:
        enlaces = (f'    <xhtml:link rel="alternate" hreflang="en" href="{SITE}{en}"/>\n'
                   f'    <xhtml:link rel="alternate" hreflang="es" href="{SITE}{es}"/>\n'
                   f'    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{en}"/>\n')
        alternos[en] = alternos[es] = enlaces
    filas = "\n".join(
        f"  <url>\n    <loc>{SITE}{u}</loc>\n{alternos.get(u, '')}    <lastmod>{_lastmod(_archivo_de(u))}</lastmod>\n    <priority>{p}</priority>\n  </url>"
        for u, p in urls
    )
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        f"{filas}\n</urlset>\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    carpeta = ROOT / "musica"
    carpeta.mkdir(exist_ok=True)
    (ROOT / "musica.html").write_text(pagina_indice(), encoding="utf-8")
    for c in CANCIONES:
        (carpeta / f"{c['slug']}.html").write_text(pagina_cancion(c), encoding="utf-8")
    # Versiona CSS/JS antes del sitemap para que las páginas sin cambios reales conserven su fecha.
    import importlib.util
    spec = importlib.util.spec_from_file_location("version_assets", ROOT / "herramientas" / "version_assets.py")
    va = importlib.util.module_from_spec(spec); spec.loader.exec_module(va); va.main()
    actualizar_sitemap()
    print("Páginas generadas:", 1 + len(CANCIONES))
