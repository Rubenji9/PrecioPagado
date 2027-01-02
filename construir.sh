#!/bin/bash
# Genera bundle.html (web entera en un archivo) con la skill web-artifacts-builder
set -e
python3 "$(dirname "$0")/scripts/referencias.py"
python3 "$(dirname "$0")/scripts/datos_videos.py"
python3 "$(dirname "$0")/scripts/lugares.py" && cp "$(dirname "$0")/public/municipios.json" "$(dirname "$0")/functions/municipios.json"
cp "$(dirname "$0")/src/data/guia_seguros.json" "$(dirname "$0")/src/data/aseguradoras.json" "$(dirname "$0")/functions/"
echo "// Fecha de la última actualización de los datos (la escribe construir.sh)
export const ACTUALIZADO = '$(date +%F)'" > "$(dirname "$0")/src/lib/actualizado.ts"
cd "$(dirname "$0")"
rm -rf .parcel-cache dist bundle.html
bash scripts/empaquetar.sh > bundle.log 2>&1 || { tail -30 bundle.log; exit 1; }
python3 - <<'PY'
s=open('bundle.html').read()
s=s.replace('<title>Precio Pagado</title>','<title>Precio Pagado: lo que de verdad paga la gente</title><meta name="description" content="¿Te han dado un presupuesto? Compáralo con lo que otras personas han pagado por lo mismo. Precios reales con su fuente."><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-96.png" sizes="96x96" type="image/png"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Geist:wght@400;500;600;700&family=Doto:wght@600..900&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">',1)
# Vista previa al compartir en WhatsApp, Instagram, X, LinkedIn… (la imagen se sirve desde el dominio publicado)
SITIO='https://preciopagado.es'
T='¿Cuánto cuesta de verdad? Lo que paga la gente | Precio Pagado'
D='Compara tu presupuesto con lo que ha pagado la gente de verdad: talleres, dentistas, veterinarios, reformas, fontanería, cerrajeros, mudanzas, funerarias, autoescuelas, calderas y peluquería canina.'
og=(f'<meta property="og:type" content="website"><meta property="og:site_name" content="Precio Pagado"><meta property="og:locale" content="es_ES">'
    f'<meta property="og:title" content="{T}"><meta property="og:description" content="{D}"><meta property="og:url" content="{SITIO}/">'
    f'<meta property="og:image" content="{SITIO}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
    f'<meta property="og:image:alt" content="Precio Pagado: ¿te están cobrando de más?">'
    f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{T}"><meta name="twitter:description" content="{D}"><meta name="twitter:image" content="{SITIO}/og.jpg">'
    f'<meta name="theme-color" content="#F4EBDD"><link rel="canonical" href="{SITIO}/">'
    f'<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="apple-mobile-web-app-title" content="Precio Pagado">')
s=s.replace('</title>','</title>'+og,1)
s=s.replace('<html lang="en">','<html lang="es">',1)
# Marca para Google: nombre, logo y perfiles de Precio Pagado (va en todas las páginas)
ORG = '''<script type="application/ld+json">{"@context": "https://schema.org", "@type": "Organization", "@id": "https://preciopagado.es/#org", "name": "Precio Pagado", "alternateName": ["PrecioPagado", "preciopagado.es"], "url": "https://preciopagado.es/", "logo": {"@type": "ImageObject", "url": "https://preciopagado.es/icono-512.png", "width": 512, "height": 512}, "email": "hola@preciopagado.es", "sameAs": ["https://www.instagram.com/preciopagado", "https://www.youtube.com/@PrecioPagado", "https://www.tiktok.com/@preciopagado"]}</script><script type="application/ld+json">{"@context": "https://schema.org", "@type": "WebSite", "@id": "https://preciopagado.es/#web", "name": "Precio Pagado", "alternateName": "PrecioPagado", "url": "https://preciopagado.es/", "inLanguage": "es-ES", "publisher": {"@id": "https://preciopagado.es/#org"}}</script>'''
# Tema claro u oscuro antes de pintar nada (mismo criterio que src/lib/tema.ts)
TEMA = "<script>(function(){try{var d=document.documentElement;if(!('CSSScopeRule' in window)||/^\\/(insertar|boletin)/.test(location.pathname))return;var t=localStorage.getItem('pp-tema');if(t==='oscuro'||(t!=='claro'&&matchMedia('(prefers-color-scheme: dark)').matches)){d.classList.add('dark');d.style.colorScheme='dark';var m=document.querySelector('meta[name=theme-color]');if(m)m.content='#10141F'}}catch(e){}})()</script>"
s=s.replace('</head>', TEMA+'</head>',1) if '</head>' in s else s.replace('<body', TEMA+'<body',1)
# Pantalla de carga: va justo al principio del body para que se vea antes de que llegue el JavaScript
import re as _re
m=_re.search(r'<body[^>]*>', s)
if m: s=s[:m.end()]+open('scripts/carga.html').read()+s[m.end():]
if not s.lstrip().lower().startswith('<!doctype'): s='<!DOCTYPE html>'+s
s=s.replace('</title>', '</title>' + ORG, 1)
open('bundle.html','w').write(s)
PY
echo bundle ok
mkdir -p publico && cp bundle.html publico/index.html && cp public/og.jpg public/informe-2026-datos.csv public/municipios.json public/manifest.webmanifest public/sw.js public/icono-*.png public/apple-touch-icon.png public/favicon.ico public/favicon.svg public/favicon-48.png public/favicon-96.png public/*.webp public/dominio.txt public/d2f2f3e9d0fb14f1b454d19409262691.txt publico/ && (cp public/tiktok*.txt publico/ 2>/dev/null || true) && mkdir -p publico/pdfjs && cp public/pdfjs/* publico/pdfjs/ && rm -rf publico/ocr && cp -r public/ocr publico/ocr
# La web en archivos aparte (app-<huella>.js y .css): cada página HTML queda pequeña y el navegador guarda la web una vez
rm -f publico/app-*.js publico/app-*.css
python3 - <<'PY'
import hashlib, re
s = open('publico/index.html').read()
def sacar(s, ini, fin, ext, etiqueta):
    i = s.index(ini); j = s.rindex(fin) if ext == 'js' else s.index(fin, i)
    cuerpo = s[i + len(ini):j]
    if ext == 'css':  # el modo oscuro se genera a partir del CSS compilado
        import sys; sys.path.insert(0, 'scripts'); import oscuro
        cuerpo, islas = oscuro.procesar(cuerpo)
        print('modo oscuro:', len(islas['oscuras']), 'islas oscuras,', len(islas['claras']), 'claras')
    nombre = f"app-{hashlib.md5(cuerpo.encode()).hexdigest()[:10]}.{ext}"
    open('publico/' + nombre, 'w').write(cuerpo)
    return s[:i] + etiqueta.format(nombre) + s[j + len(fin):]
s = sacar(s, '<script type="module">', '</script>', 'js', '<script type="module" src="/{}"></script>')
s = sacar(s, '<style>', '</style>', 'css', '<link rel="stylesheet" href="/{}">')
open('publico/index.html', 'w').write(s)
print('web en archivos aparte; index.html', len(s) // 1024, 'KB')
PY

# Páginas con su HTML para Google (sectores, cada trabajo, ITV y provincias; mismos datos que la web)
python3 - <<'PY'
import json, os
# Se borran las generadas la vez anterior (por si alguna ya no existe)
if os.path.exists('.cache-paginas.json'):
    for p in json.load(open('.cache-paginas.json')):
        f = 'publico/' + p['ruta'] + '.html'
        if os.path.exists(f): os.remove(f)
PY
rm -rf publico/precios-en publico/precios-en.html
npx --yes tsx scripts/validar_esnormal.mts || exit 1
npx --yes tsx scripts/paginas.mts
# Las páginas antiguas de taller (/embrague) redirigen a /talleres/embrague
python3 - <<'PY'
import json
f = json.load(open('firebase.json')); h = f['hosting']
nuevas = json.load(open('.cache-redirecciones.json')); fuentes = {r['source'] for r in nuevas}
h['redirects'] = [r for r in h.get('redirects', []) if r.get('source') not in fuentes] + nuevas
# Solo las direcciones que existen se sirven con la web; el resto devuelve 404.html con estado 404 de verdad
rutas = json.load(open('.cache-rutas.json'))
fijas = [r for r in h.get('rewrites', []) if 'function' in r or r.get('source') == '/panel']
h['rewrites'] = fijas + [{'regex': x, 'destination': '/index.html'} for x in rutas]
open('firebase.json', 'w').write(json.dumps(f, indent=2, ensure_ascii=False) + '\n')
print('redirecciones', len(nuevas), '· rutas de la web', len(rutas))
PY
python3 - <<'PY'
import json, os, re, html, hashlib, datetime
base = open('publico/index.html').read()
SITIO = 'https://preciopagado.es'
# Fecha de última modificación de cada página: solo cambia cuando cambia lo que dice la página (título, descripción,
# contenido y datos estructurados), no en cada build. Se guarda en scripts/fechas-paginas.json, que va en el repo.
HOY = os.environ.get('PP_HOY') or datetime.date.today().isoformat()
try: FECHAS = json.load(open('scripts/fechas-paginas.json'))
except Exception: FECHAS = {}
VISTAS = set()
def fecha_de(ruta, *partes):
    VISTAS.add(ruta)
    h = hashlib.sha1('\x00'.join(partes).encode()).hexdigest()[:16]
    v = FECHAS.get(ruta)
    if v and v.get('h') == h: return v['f']
    FECHAS[ruta] = {'h': h, 'f': HOY}; return HOY
def pon(s, pat, valor):
    n = re.subn(pat, lambda m: m.group(1) + html.escape(valor, quote=True) + m.group(2), s, count=1)
    return n[0]
for p in json.load(open('.cache-paginas.json')):
    t = p['t'] + (' | Precio Pagado' if len(p['t']) <= 48 else ''); u = f"{SITIO}/{p['ruta']}"
    s = base.replace(re.search(r'<title>.*?</title>', base).group(0), f'<title>{html.escape(t)}</title>', 1)
    s = pon(s, r'(<meta name="description" content=")[^"]*(")', p['d'])
    for k in ('og:title', 'twitter:title'): s = pon(s, r'(<meta (?:property|name)="' + k + r'" content=")[^"]*(")', t)
    for k in ('og:description', 'twitter:description'): s = pon(s, r'(<meta (?:property|name)="' + k + r'" content=")[^"]*(")', p['d'])
    s = pon(s, r'(<meta property="og:url" content=")[^"]*(")', u)
    s = pon(s, r'(<link rel="canonical" href=")[^"]*(")', u)
    ldtxt = json.dumps(p['ld'], ensure_ascii=False, sort_keys=True)
    f = fecha_de(p['ruta'], p['t'], p['d'], p['html'], ldtxt)
    ld = ''.join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False).replace('</', '<\\/').replace('"__FECHA__"', json.dumps(f)) + '</script>' for x in p['ld'])
    s = s.replace('</head>', ld + '</head>', 1) if '</head>' in s else s.replace('<body>', ld + '<body>', 1)
    s = s.replace('<div id=root></div>', '<div id=root>' + p['html'] + '</div>', 1)
    destino = 'publico/' + p['ruta'] + '.html'
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    open(destino, 'w').write(s)
# Las páginas sin HTML propio (portada, subir, legales…): su fecha sale del HTML servido, sin los nombres de los ficheros de la app
for r, fich in [('', 'index'), ('subir', 'subir'), ('mapa', 'mapa'), ('lo-que-viene', 'lo-que-viene'), ('indice', 'indice'), ('seguros', 'seguros'), ('seguro-dental', 'seguro-dental'), ('aviso-legal', 'aviso-legal'), ('privacidad', 'privacidad'), ('cookies', 'cookies')]:
    if r in VISTAS: continue
    fecha_de(r, re.sub(r'app-[0-9a-f]+\.(js|css)', 'app', open(f'publico/{fich}.html').read() if os.path.exists(f'publico/{fich}.html') else base))
FECHAS = {k: v for k, v in FECHAS.items() if k in VISTAS}  # fuera las páginas que ya no existen
open('scripts/fechas-paginas.json', 'w').write(json.dumps(dict(sorted(FECHAS.items())), ensure_ascii=False, indent=0) + '\n')
print('páginas escritas', len(json.load(open('.cache-paginas.json'))), '· cambiadas hoy', sum(1 for v in FECHAS.values() if v['f'] == HOY))
# Página 404: la misma web (que pinta «No encontrada»), con estado 404 y sin indexar
s = base
s = re.sub(r'<title>[^<]*</title>', '<title>Página no encontrada | Precio Pagado</title>', s, count=1)
s = s.replace('</title>', '</title><meta name="robots" content="noindex">', 1)
open('publico/404.html', 'w').write(s)
# Calculadoras para insertar en otras webs (/insertar/calculadora/…): la misma web, sin indexar, y la dirección
# buena (canonical) es la de la calculadora. Van como archivos para que no las coja la función de los gráficos.
import shutil
shutil.rmtree('publico/insertar', ignore_errors=True); os.makedirs('publico/insertar/calculadora')
for p in json.load(open('.cache-paginas.json')):
    if not p['ruta'].startswith('calculadoras/'): continue
    slug = p['ruta'].split('/')[1]; t = p['t'] + (' | Precio Pagado' if len(p['t']) <= 48 else '')
    s = re.sub(r'<title>[^<]*</title>', f'<title>{html.escape(t)}</title><meta name="robots" content="noindex">', base, count=1)
    s = pon(s, r'(<link rel="canonical" href=")[^"]*(")', f"{SITIO}/{p['ruta']}")
    open(f'publico/insertar/calculadora/{slug}.html', 'w').write(s)
print('calculadoras para insertar', len(os.listdir('publico/insertar/calculadora')))
# Huella del código con el que se ha construido (GitHub comprueba que coincide antes de publicar)
import subprocess, datetime
open('publico/version.json', 'w').write(json.dumps({'huella': subprocess.run(['python3', 'scripts/huella.py'], capture_output=True, text=True).stdout.strip(), 'fecha': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')}) + '\n')
PY

# Panel privado (página aparte para no cargar el inicio de sesión en la web pública)
rm -rf dist-panel && pnpm exec parcel build panel.html --dist-dir dist-panel --no-source-maps >> bundle.log 2>&1 && pnpm exec html-inline dist-panel/panel.html > publico/panel.html && python3 -c "
p='publico/panel.html'; s=open(p).read()
s=s.replace('</title>','</title><link rel=\"icon\" href=\"/favicon.svg\" type=\"image/svg+xml\">',1)
s=s.replace('</title>','</title><link rel=\"preconnect\" href=\"https://fonts.googleapis.com\"><link href=\"https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Geist:wght@400;500;600;700&family=Doto:wght@600..900&display=swap\" rel=\"stylesheet\">',1)
open(p,'w').write(s)" && python3 scripts/oscuro.py --html publico/panel.html && echo panel ok || { echo 'ERROR: el panel no se ha podido construir (mira bundle.log)'; tail -15 bundle.log; exit 1; }

# Mapa del sitio y robots para Google (direcciones normales, sin #)
python3 - <<'PY'
import re, datetime
SITIO = 'https://preciopagado.es'
d = open('src/lib/datos.ts').read()
sectores = re.findall(r"\{ k: '([a-z_]+)', nombre: '[^']+', ejemplo:", d)
seg = 'SEGUROS_ACTIVO = true' in d
if not seg: sectores = [x for x in sectores if x != 'seguros']
i = d.index('export const TRABAJOS'); j = d.index('\n]', i)
trabajos = re.findall(r"\{ k: '([a-z]+)'", d[i:j])
# Páginas de cada trabajo de los demás sectores, solo si tienen al menos 2 precios (las de 1 no aportan a Google)
import json, collections
ref = json.load(open('functions/referencias.json'))
fichas = [k for k, v in ref['valores'].items() if not k.startswith('talleres/') and len(v) >= 2 and (seg or not k.startswith('seguros/'))]
# Las páginas con HTML propio (sectores, trabajos, ITV, provincias) salen de lo que ha generado scripts/paginas.mts
def prioridad(r):
    if r.startswith('precios-en'): return '0.7' if r.count('/') <= 1 else '0.6'
    return '0.8' if '/' not in r and r != 'itv' else '0.7' if '/' in r else '0.6'
generadas = [(x['ruta'], prioridad(x['ruta'])) for x in json.load(open('.cache-paginas.json'))]
rutas = [('', '1.0'), ('subir', '0.9'), ('mapa', '0.3'), ('lo-que-viene', '0.5'), ('indice', '0.8')] + ([('seguros', '0.8'), ('seguro-dental', '0.7')] if seg else []) + generadas + [(x, '0.2') for x in ('aviso-legal', 'privacidad', 'cookies')]
vistas = set(); rutas = [r for r in rutas if not (r[0] in vistas or vistas.add(r[0]))]
import os
hoy = os.environ.get('PP_HOY') or datetime.date.today().isoformat()
fechas = json.load(open('scripts/fechas-paginas.json'))
xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITIO}/{r}</loc><lastmod>{fechas.get(r, {}).get("f", hoy)}</lastmod><priority>{p}</priority></url>\n' for r, p in rutas) + '</urlset>\n'
open('publico/sitemap.xml', 'w').write(xml)
open('publico/robots.txt', 'w').write(f'User-agent: *\nAllow: /\nDisallow: /mi-factura/\nDisallow: /mis-facturas\nDisallow: /baja/\nDisallow: /panel\n\nSitemap: {SITIO}/sitemap.xml\n')
print('sitemap', len(rutas), 'direcciones')
PY
