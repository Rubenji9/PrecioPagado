#!/usr/bin/env python3
"""Genera el modo oscuro de la web a partir del CSS ya compilado.

Uso: python3 scripts/oscuro.py archivo.css        (modifica el archivo)
     python3 scripts/oscuro.py --html panel.html  (procesa los <style> de un HTML)
     python3 scripts/oscuro.py --tabla archivo.css (enseña cómo queda cada color)

Cada regla que pone un color se copia dentro de
    @scope (html.dark) to (<islas claras>, <islas oscuras> > *) { … }
con el color pasado a su versión oscura según el papel que cumple (fondo, texto,
borde o sombra). Así cada clase de Tailwind tiene su versión oscura sin tocar los
componentes, y se respeta el orden original entre utilidades.

Islas: lo que ya es oscuro en el tema claro (secciones «noche», botones azules…)
se deja como está por dentro; y lo que lleva un color de acento de fondo
(melocotón, verde…) se queda igual con su texto, porque ya se lee bien sobre oscuro.
Las reglas escritas a mano para el tema oscuro (las que llevan .dark) no se tocan.
"""
import math, re, sys

try:
    import tinycss2
except ImportError:  # pragma: no cover
    import subprocess
    subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'tinycss2'])
    import tinycss2

# ---------------------------------------------------------------- color
def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def _gam(c):
    c = min(max(c, 0.0), 1.0)
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055

def a_oklch(r, g, b):
    r, g, b = _lin(r / 255), _lin(g / 255), _lin(b / 255)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(A, B), math.degrees(math.atan2(B, A)) % 360

def _rgb(L, C, H):
    A, B = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
    l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
    m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
    s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3
    return (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)

def de_oklch(L, C, H):
    L = min(max(L, 0), 1)
    # Si se sale de la gama sRGB, se baja el croma hasta que quepa
    for _ in range(30):
        r, g, b = _rgb(L, C, H)
        if all(-0.0005 <= v <= 1.0005 for v in (r, g, b)):
            break
        C *= 0.9
    return tuple(round(_gam(v) * 255) for v in _rgb(L, C, H))

# Tono de la noche de la marca (#1F2A48): los grises del tema oscuro tiran a este azul
TONO_NOCHE = a_oklch(31, 42, 72)[2]

def _neutro(L, C, H, croma=0.02):
    return de_oklch(L, croma, TONO_NOCHE)

def fondo(r, g, b, a=1.0, hover=False):
    L, C, H = a_oklch(r, g, b)
    if a < 0.35:  # velos y tintes suaves
        if L < 0.5:
            return texto(r, g, b), a  # un tinte oscuro sobre claro pasa a tinte claro sobre oscuro
        return (r, g, b), a
    if L >= 0.86:  # superficies claras: blanco, crema, tintes pastel
        if C < 0.04:
            nl = 0.212 + (1 - L) * 0.55
            return _neutro(nl, C, H, 0.024 + (1 - L) * 0.05), a
        return de_oklch(0.27 + (1 - L) * 0.5, min(C * 0.7, 0.055), H), a
    if L <= 0.38:  # oscuros
        if a < 1 and L < 0.2:  # telones (bg-black/50)
            return (r, g, b), a
        if hover:
            return de_oklch(0.47, min(C * 1.3 + 0.01, 0.12), H), a
        if L >= 0.27:  # botones y piezas azules: se levantan un poco
            return de_oklch(L + 0.115, min(C * 1.3, 0.12), H), a
        return de_oklch(0.155 + (L - 0.2) * 0.3, min(C * 0.75, 0.035), H), a  # secciones «noche»: más hondas
    # Acentos (melocotón, verde, naranja…): se quedan, un pelo más contenidos
    if C < 0.04:  # grises medios (barras, separadores)
        return _neutro(0.34 + (0.86 - L) * 0.25, C, H, 0.02), a
    return de_oklch(L - 0.02, C * 0.96, H), a

def texto(r, g, b, a=1.0):
    L, C, H = a_oklch(r, g, b)
    if L >= 0.86:
        return (r, g, b)
    if C < 0.075:  # tinta y grises: se invierten guardando la jerarquía
        nl = min(max(0.935 - 0.8 * (L - 0.29), 0.56), 0.955)
        return de_oklch(nl, min(C, 0.022) if C > 0.04 else min(C * 0.6, 0.016), TONO_NOCHE if C < 0.04 else H)
    nl = 0.8 + max(0, 0.6 - L) * 0.12 if L < 0.8 else L
    return de_oklch(nl, C, H)

def borde(r, g, b, a=1.0):
    L, C, H = a_oklch(r, g, b)
    if a < 0.5:
        return (texto(r, g, b) if L < 0.5 else (r, g, b)), a
    if L >= 0.8:
        if C < 0.05:
            return _neutro(0.29 + (1 - L) * 0.35, C, H, 0.025), a
        return de_oklch(0.36 + (1 - L) * 0.4, min(C * 0.8, 0.07), H), a
    return texto(r, g, b), a

ROL = {
    'background-color': 'fondo', 'background': 'fondo', 'background-image': 'fondo',
    '--tw-gradient-from': 'fondo', '--tw-gradient-to': 'fondo', '--tw-gradient-stops': 'fondo', '--tw-gradient-via': 'fondo',
    'color': 'texto', 'fill': 'texto', 'stroke': 'texto', 'caret-color': 'texto', 'accent-color': 'texto',
    'text-decoration-color': 'borde', '-webkit-text-decoration-color': 'borde',
    'border-color': 'borde', 'border': 'borde', 'border-top': 'borde', 'border-bottom': 'borde',
    'border-top-color': 'borde', 'border-bottom-color': 'borde', 'border-left-color': 'borde', 'border-right-color': 'borde',
    'border-left': 'borde', 'border-right': 'borde', 'outline': 'borde', 'outline-color': 'borde',
    '--tw-ring-color': 'borde', '--tw-ring-offset-color': 'fondo', '--tw-divide-color': 'borde',
    'box-shadow': 'sombra', '--tw-shadow': 'sombra', '--tw-shadow-color': 'sombra', '--tw-drop-shadow': 'sombra',
    'text-shadow': 'sombra', '--tw-ring-offset-shadow': 'sombra', '--tw-ring-shadow': 'sombra', '--tw-shadow-colored': 'sombra',
}

NOMBRES = {'white': (255, 255, 255, 1.0), 'black': (0, 0, 0, 1.0)}
COLOR_RE = re.compile(
    r'rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*([^)]+?))?\s*\)'
    r'|#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b'
    r'|\b(white|black)\b')

def _alfa(t):
    if t is None: return 1.0
    t = t.strip()
    if t.startswith('var('):
        m = re.search(r',\s*([\d.]+)\s*\)', t)
        return float(m.group(1)) if m else 1.0
    try:
        return float(t[:-1]) / 100 if t.endswith('%') else float(t)
    except ValueError:
        return 1.0

def _leer(m):
    if m.group(1):
        return int(m.group(1)), int(m.group(2)), int(m.group(3)), _alfa(m.group(4)), m.group(4)
    if m.group(5):
        h = m.group(5)
        if len(h) in (3, 4): h = ''.join(c * 2 for c in h)
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
        return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a, None
    r, g, b, a = NOMBRES[m.group(6)]
    return r, g, b, a, None

def _fmt(rgb, a, alfa_txt):
    r, g, b = rgb
    if alfa_txt is not None and alfa_txt.strip().startswith('var('):
        return f'rgb({r} {g} {b}/{alfa_txt.strip()})'
    if a >= 0.999:
        return f'#{r:02x}{g:02x}{b:02x}'
    return f'rgb({r} {g} {b}/{round(a, 3):g})'

def convertir(valor, rol, hover=False):
    def cambio(m):
        r, g, b, a, at = _leer(m)
        if a <= 0: return m.group(0)
        if rol == 'fondo':
            rgb, a2 = fondo(r, g, b, a, hover)
        elif rol == 'texto':
            rgb, a2 = texto(r, g, b, a), a
        elif rol == 'borde':
            rgb, a2 = borde(r, g, b, a)
        else:  # sombra: las grises pasan a negras y algo más marcadas; las de color se quedan
            L, C, H = a_oklch(r, g, b)
            if C < 0.07 and a > 0:
                rgb, a2 = (0, 0, 0), min(a * 1.6, 0.75)
            else:
                rgb, a2 = (r, g, b), a
        return _fmt(rgb, a2, at if (a2 == a) else None)
    return COLOR_RE.sub(cambio, valor)

# ---------------------------------------------------------------- CSS
UNA_CLASE = re.compile(r'\.(?:\\.|[^\s:>+~,.\\\[])+')
HOVER_RE = re.compile(r':(hover|focus|focus-visible|focus-within|active)\b')

def _decls(regla):
    return [d for d in tinycss2.parse_blocks_contents(regla.content, skip_whitespace=True, skip_comments=True)
            if d.type == 'declaration']

def _tiene_color(v):
    return bool(COLOR_RE.search(v)) or 'transparent' in v or 'currentColor' in v.lower() or 'currentcolor' in v

def _sobra(sel):
    return '.dark' in sel or 'pp-carga' in sel or sel.startswith('@')

def _nuevas(reglas, islas, en_media=False):
    """Copia oscura de las reglas con color, en el mismo orden."""
    salida = []
    for r in reglas:
        if r.type == 'qualified-rule':
            sel = tinycss2.serialize(r.prelude).strip()
            if _sobra(sel): continue
            hover = bool(HOVER_RE.search(sel))
            partes = []
            for d in _decls(r):
                rol = ROL.get(d.name.lower())
                if not rol: continue
                v = tinycss2.serialize(d.value).strip()
                if not _tiene_color(v): continue
                if rol == 'fondo' and d.name == 'background' and 'url(' in v: continue
                imp = '!important' if d.important else ''
                partes.append(f'{d.name}:{convertir(v, rol, hover)}{imp}')
                if en_media is False and d.name == 'background-color' and UNA_CLASE.fullmatch(sel):
                    islas_de(sel, v, islas)
                if en_media is False and d.name == 'background-image' and UNA_CLASE.fullmatch(sel):
                    islas_de(sel, v, islas, degradado=True)
            if partes:
                salida.append(f'{sel}{{{";".join(partes)}}}')
        elif r.type == 'at-rule' and r.lower_at_keyword in ('media', 'supports') and r.content:
            cond = tinycss2.serialize(r.prelude).strip()
            if 'print' in cond: continue
            dentro = _nuevas(tinycss2.parse_rule_list(r.content, skip_whitespace=True, skip_comments=True), islas, True)
            if dentro:
                salida.append(('@' + r.lower_at_keyword + ' ' + cond, dentro))
    return salida

def islas_de(sel, v, islas, degradado=False):
    cols = [_leer(m) for m in COLOR_RE.finditer(v)]
    if not cols: return
    if any(c[3] < 0.999 for c in cols): return
    ls = [a_oklch(*c[:3]) for c in cols]
    if all(L < 0.3 for L, C, H in ls):
        islas['oscuras'].append(sel)
    elif not degradado and all(0.45 < L < 0.86 and C >= 0.07 for L, C, H in ls):
        islas['claras'].append(sel)

def _bloque(items, limite, sangria=''):
    out = []
    pendientes = []
    def vaciar():
        if pendientes:
            out.append(f'@scope (html.dark) to ({limite}){{' + ''.join(pendientes) + '}')
            pendientes.clear()
    for it in items:
        if isinstance(it, tuple):
            vaciar()
            out.append(f'{it[0]}{{' + ''.join(_bloque(it[1], limite)) + '}')
        else:
            pendientes.append(it)
    vaciar()
    return out

MARCA = '/*pp-oscuro*/'

def atributos_svg(carpeta='src'):
    """Colores escritos como atributos SVG en los componentes (fill="#fff", stroke=…): reglas por atributo."""
    import glob, os
    vistos = set()
    for f in glob.glob(os.path.join(carpeta, '**', '*.tsx'), recursive=True):
        for m in re.finditer(r'\b(fill|stroke|stopColor)="(#[0-9A-Fa-f]{3,6})"', open(f).read()):
            vistos.add((m.group(1), m.group(2)))
    reglas = []
    for attr, col in sorted(vistos):
        r, g, b, a, _ = _leer(COLOR_RE.search(col))
        L, C, H = a_oklch(r, g, b)
        if C >= 0.04 and 0.38 < L < 0.86: continue  # acentos: se quedan
        if attr == 'stroke':
            nuevo = convertir(col, 'borde')
        elif attr == 'stopColor':
            nuevo = convertir(col, 'fondo')
        else:
            nuevo = convertir(col, 'texto' if L < 0.5 else 'fondo')
        if nuevo.lower() == col.lower(): continue
        nombre = 'stop-color' if attr == 'stopColor' else attr
        reglas.append(f'[{nombre}="{col}"]:not(mask *){{{"stop-color" if attr == "stopColor" else attr}:{nuevo}}}')
    return reglas

def procesar(css):
    if MARCA in css:
        css = css[:css.index(MARCA)]
    reglas = tinycss2.parse_stylesheet(css, skip_whitespace=True, skip_comments=True)
    islas = {'oscuras': [], 'claras': []}
    nuevas = _nuevas(reglas, islas)
    import os
    if os.path.isdir('src'): nuevas = atributos_svg('src') + nuevas  # antes, para que las clases les ganen
    oscuras = [s for s in dict.fromkeys(islas['oscuras'])]
    claras = [s for s in dict.fromkeys(islas['claras'])]
    lim = []
    if claras: lim.append(':is(' + ','.join(claras) + ')')
    if oscuras: lim.append(':is(' + ','.join(oscuras) + ')>*')
    # Las piezas marcadas a mano con data-tema-fijo no cambian nunca (tarjetas para compartir, vídeos…)
    lim.append('[data-tema-fijo]')
    limite = ','.join(lim)
    extra = ''.join(_bloque(nuevas, limite))
    return css + MARCA + extra, islas

def tabla(css):
    vistos = {}
    for m in re.finditer(r'(background-color|color|--tw-ring-color|border-color):(rgb\([^)]*\)|#[0-9a-fA-F]{3,8})', css):
        vistos.setdefault((m.group(1), m.group(2)), 0)
        vistos[(m.group(1), m.group(2))] += 1
    rol = {'background-color': 'fondo', 'color': 'texto', '--tw-ring-color': 'borde', 'border-color': 'borde'}
    for (p, v), n in sorted(vistos.items(), key=lambda x: -x[1]):
        print(f'{n:4d} {p:18s} {v:40s} -> {convertir(v, rol[p])}')

if __name__ == '__main__':
    args = sys.argv[1:]
    if args[0] == '--tabla':
        tabla(open(args[1]).read()); sys.exit()
    if args[0] == '--html':
        p = args[1]; s = open(p).read()
        def cada(m):
            nuevo, _ = procesar(m.group(2))
            return m.group(1) + nuevo + m.group(3)
        s = re.sub(r'(<style[^>]*>)(.*?)(</style>)', cada, s, flags=re.S)
        open(p, 'w').write(s); print('oscuro en', p); sys.exit()
    p = args[0]
    nuevo, islas = procesar(open(p).read())
    open(p, 'w').write(nuevo)
    print(f'oscuro: {len(nuevo) // 1024} KB; islas oscuras {len(islas["oscuras"])}, claras {len(islas["claras"])}')
