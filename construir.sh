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
bash /home/claude/skills-oficiales/skills/web-artifacts-builder/scripts/bundle-artifact.sh > bundle.log 2>&1 || { tail -30 bundle.log; exit 1; }
python3 - <<'PY'
s=open('bundle.html').read()
s=s.replace('<title>Precio Pagado</title>','<title>Precio Pagado: lo que de verdad paga la gente</title><meta name="description" content="¿Te han dado un presupuesto? Compáralo con lo que otras personas han pagado por lo mismo. Precios reales con su fuente."><link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2040%2040%27%3E%3Cg%20transform=%27rotate%28-8%2020%2020%29%27%3E%3Cpath%20d=%27M11%204.5%20L33%204.5%20Q37%204.5%2037%208.5%20L37%2031.5%20Q37%2035.5%2033%2035.5%20L11%2035.5%20L3.5%2026.5%20L3.5%2013.5%20Z%27%20fill=%27%231F2A48%27/%3E%3Ccircle%20cx=%2710.2%27%20cy=%2712.4%27%20r=%272.3%27%20fill=%27%23F6F0E6%27/%3E%3Cpath%20d=%27M14.5%2021.5%20L19.5%2026.5%20L29%2015%27%20fill=%27none%27%20stroke=%27%23F0A979%27%20stroke-width=%273.6%27%20stroke-linecap=%27round%27%20stroke-linejoin=%27round%27/%3E%3C/g%3E%3C/svg%3E"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Geist:wght@400;500;600;700&family=Doto:wght@600..900&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">',1)
# Vista previa al compartir en WhatsApp, Instagram, X, LinkedIn… (la imagen se sirve desde el dominio publicado)
SITIO='https://preciopagado.es'
T='¿Te están cobrando de más? | Precio Pagado'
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
# Pantalla de carga: va justo al principio del body para que se vea antes de que llegue el JavaScript
import re as _re
m=_re.search(r'<body[^>]*>', s)
if m: s=s[:m.end()]+open('scripts/carga.html').read()+s[m.end():]
if not s.lstrip().lower().startswith('<!doctype'): s='<!DOCTYPE html>'+s
open('bundle.html','w').write(s)
PY
echo bundle ok
mkdir -p publico && cp bundle.html publico/index.html && cp public/og.jpg public/municipios.json public/manifest.webmanifest public/sw.js public/icono-*.png public/apple-touch-icon.png public/*.webp public/dominio.txt publico/ && (cp public/tiktok*.txt publico/ 2>/dev/null || true) && mkdir -p publico/pdfjs && cp public/pdfjs/* publico/pdfjs/ && rm -rf publico/ocr && cp -r public/ocr publico/ocr
# Panel privado (página aparte para no cargar el inicio de sesión en la web pública)
rm -rf dist-panel && pnpm exec parcel build panel.html --dist-dir dist-panel --no-source-maps >> bundle.log 2>&1 && pnpm exec html-inline dist-panel/panel.html > publico/panel.html && python3 -c "
p='publico/panel.html'; s=open(p).read()
s=s.replace('</title>','</title><link rel=\"preconnect\" href=\"https://fonts.googleapis.com\"><link href=\"https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Geist:wght@400;500;600;700&family=Doto:wght@600..900&display=swap\" rel=\"stylesheet\">',1)
open(p,'w').write(s)" && echo panel ok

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
rutas = [('', '1.0'), ('subir', '0.9'), ('mapa', '0.3'), ('lo-que-viene', '0.5'), ('indice', '0.8')] + ([('seguro-dental', '0.7')] if seg else []) + [(s, '0.8') for s in sectores] + [(t, '0.7') for t in trabajos] + [(x, '0.6') for x in sorted(fichas)] + [(x, '0.2') for x in ('aviso-legal', 'privacidad', 'cookies')]
hoy = datetime.date.today().isoformat()
xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITIO}/{r}</loc><lastmod>{hoy}</lastmod><priority>{p}</priority></url>\n' for r, p in rutas) + '</urlset>\n'
open('publico/sitemap.xml', 'w').write(xml)
open('publico/robots.txt', 'w').write(f'User-agent: *\nAllow: /\nDisallow: /mi-factura/\nDisallow: /mis-facturas\nDisallow: /baja/\nDisallow: /panel\n\nSitemap: {SITIO}/sitemap.xml\n')
print('sitemap', len(rutas), 'direcciones')
PY
