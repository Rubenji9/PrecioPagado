# Comprobaciones antes de publicar (las lanza GitHub en cada PR y antes de subir a preciopagado.es):
#  1. publico/ está construido con el código actual (misma huella que src/).
#  2. Cada dirección del sitemap y cada enlace interno de las páginas existe (fichero, función o ruta de la web).
#  3. Los datos estructurados de las páginas son JSON válido.
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from huella import huella

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
fallos = []

v = json.load(open('publico/version.json')) if os.path.exists('publico/version.json') else {}
if v.get('huella') != huella():
    fallos.append(f'publico/ no está construido con el código actual (huella {v.get("huella")} ≠ {huella()}). Hay que ejecutar construir.sh.')

h = json.load(open('firebase.json'))['hosting']
rx = [re.compile(r['regex']) for r in h['rewrites'] if 'regex' in r]
fuentes = [r['source'] for r in h['rewrites'] if 'source' in r]
redir = {r['source'] for r in h.get('redirects', [])}
def existe(p):
    q = p.strip('/')
    if q == '' or os.path.isfile(f'publico/{q}.html') or os.path.isfile(f'publico/{q}') or os.path.isfile(f'publico/{q}/index.html'): return True
    if p in redir or p.rstrip('/') in redir: return True
    if any(p == g or (g.endswith('/**') and p.startswith(g[:-2])) for g in fuentes): return True
    return any(r.search(p) for r in rx)

urls = re.findall(r'<loc>https://preciopagado\.es(/[^<]*)</loc>', open('publico/sitemap.xml').read())
enlaces, n = set(), 0
for base, _, fs in os.walk('publico'):
    for f in fs:
        if f.endswith('.html') and f not in ('panel.html', '404.html'):
            n += 1
            s = open(os.path.join(base, f), encoding='utf-8').read()
            enlaces |= set(re.findall(r'href="(/[^"#?]*)', s))
            for m in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
                try: json.loads(m)
                except Exception as e: fallos.append(f'{f}: datos estructurados rotos ({e})')
rotos = sorted(u for u in set(urls) | enlaces if not existe(u))
if rotos: fallos.append(f'{len(rotos)} direcciones darían 404: ' + ', '.join(rotos[:15]))

print(f'{n} páginas, {len(urls)} direcciones en el sitemap, {len(enlaces)} enlaces internos')
if fallos:
    print('\n'.join('✗ ' + x for x in fallos)); sys.exit(1)
print('✓ Todo en orden')
