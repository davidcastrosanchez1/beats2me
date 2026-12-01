"""Añade ?v=<hash> a los .js y .css locales en todos los HTML del sitio.
Así, cuando cambia un archivo, el navegador descarga la versión nueva aunque tenga la anterior en caché.
Uso: python3 herramientas/version_assets.py   (ejecutar después de generar_musica.py y antes de cada commit)
"""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"research_notes", "reports", "herramientas", "canciones", "auditorias", "supabase", ".claude", ".git", "node_modules"}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()[:10]


def main():
    cambiados = 0
    for html in ROOT.rglob("*.html"):
        if SKIP.intersection(html.relative_to(ROOT).parts):
            continue
        s = html.read_text(encoding="utf-8")

        def repl(m):
            attr, ruta = m.group(1), m.group(2)
            f = ROOT / ruta.lstrip("/")
            if not f.is_file():
                return m.group(0)
            return f'{attr}="{ruta}?v={digest(f)}"'

        nuevo = re.sub(r'(src|href)="(/assets/[^"?#]+\.(?:js|css))(?:\?v=[0-9a-f]+)?"', repl, s)
        if nuevo != s:
            html.write_text(nuevo, encoding="utf-8")
            cambiados += 1
    print("HTML actualizados:", cambiados)


if __name__ == "__main__":
    main()
