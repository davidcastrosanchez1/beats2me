"""Exporta una campaña de marketing/instagram/ a assets/campanas/<id>/ para cargarla desde /admin → Marketing.
Uso: python3 herramientas/exportar_campana.py artistas
Lee campana-<id>.md (secciones «## N · Título», bloque **Caption** e línea **Historia:**) y las imágenes de campana-<id>/."""
import json, re, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
cid = sys.argv[1] if len(sys.argv) > 1 else 'artistas'
SRC, OUT = ROOT / 'marketing/instagram' / f'campana-{cid}', ROOT / 'assets/campanas' / cid
md = (ROOT / 'marketing/instagram' / f'campana-{cid}.md').read_text()
OUT.mkdir(parents=True, exist_ok=True)

secs = re.findall(r'^## (\d) · (.+?)\n(.*?)(?=^## |\Z)', md, re.S | re.M)
files = sorted(p.name for p in SRC.glob('*-post.png'))
DAYS = [0, 2, 4, 7, 9]  # lun, mié, vie, lun, mié desde la fecha de inicio
items = []
for (n, title, body), post in zip(secs, files):
    caption = re.search(r'\*\*Caption\*\*\n\n(.*?)\n\n\*\*Historia', body, re.S).group(1).strip()
    story_note = re.search(r'\*\*Historia:\*\* (.+)', body).group(1).strip()
    for kind, png, minute, cap, note in [('post', post, 30, caption, None), ('story', post.replace('-post', '-story'), 35, '', 'En la app: ' + story_note)]:
        jpg = png.replace('.png', '.jpg')
        im = Image.open(SRC / png).convert('RGB'); im.save(OUT / jpg, quality=90, optimize=True)
        items.append({'title': f'Artistas {n}/5 · {title}' + (' (historia)' if kind == 'story' else ''), 'kind': kind, 'file': jpg,
                      'w': im.width, 'h': im.height, 'day': DAYS[int(n) - 1], 'time': f'18:{minute}', 'caption': cap, 'notes': note})
assert len(items) == 10, len(items)
(OUT / 'campana.json').write_text(json.dumps({'id': cid, 'name': 'Campaña Artistas', 'campaign': 'Artistas',
    'note': 'Lunes, miércoles y viernes a las 6:30 p. m. (post) y 6:35 p. m. (historia).', 'items': items}, ensure_ascii=False, indent=1))
print(len(items), 'piezas →', OUT.relative_to(ROOT))
