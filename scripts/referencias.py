# Genera functions/referencias.json a partir de los datos de la web:
# precios de referencia por sector/trabajo (para detectar importes absurdos),
# subtipos de talleres y catálogo de trabajos de cada sector (para la lectura con IA).
import json, collections, pathlib, re
raiz = pathlib.Path(__file__).resolve().parent.parent
talleres = json.load(open(raiz / 'src/data/precios.json'))
CUENTA = {'presupuesto', 'factura_pagada', 'factura_publicada'}
valores, subtipos, comparables = collections.defaultdict(list), collections.defaultdict(list), collections.defaultdict(list)
ano = lambda f: int(f[:4]) if isinstance(f, str) and f[:4].isdigit() else None  # año del precio, para que pese lo reciente
for r in talleres:
    v = r['ph'] if r['g'] == 'hora' else r['p']
    if r['tr'] in CUENTA and v is not None: valores[f"talleres/{r['g']}"].append(v)
    if (r['tr'] in CUENTA and v is not None) or (r['g'] == 'itv' and r['p'] is not None): comparables[f"talleres/{r['g']}"].append([v if r['g'] != 'itv' else r['p'], ano(r.get('fe'))])
    if r['t'] not in subtipos[r['g']] and r['g'] not in ('itv', 'hora'): subtipos[r['g']].append(r['t'])

# Catálogo de cada sector leído de src/lib/fuentes.ts (bloques "  sector: {" con sus items)
ts = (raiz / 'src/lib/fuentes.ts').read_text()
catalogo = {}
por_unidad = []
for m in re.finditer(r"^  (\w+): \{\n    k: '\w+'.*?\n    \],\n  \},", ts, re.S | re.M):
    sector = m.group(1)
    catalogo[sector] = {k: n for k, n in re.findall(r"\{ k: '(\w+)', nombre: '([^']+)'", m.group(0))}
    por_unidad += [f'{sector}/{k}' for k in re.findall(r"\{ k: '(\w+)', nombre: [^\n]*porUnidad: true", m.group(0))]
    for r in json.load(open(raiz / f'src/data/{sector}.json')):
        if r['tp'] != 'presupuesto' and r['p'] > 0: valores[f"{sector}/{r['t']}"].append(r['p'])
        if r['g'] in ('pagado', 'sin') and r['p'] > 0 and not re.search(r'reclamaci|laudo|arbitra', r.get('fu') or '', re.I): comparables[f"{sector}/{r['t']}"].append([r['p'], ano(r.get('f'))])  # lo mismo que compara la web
# Nombres de los trabajos de taller (src/lib/datos.ts) para las imágenes de compartir
dts = (raiz / 'src/lib/datos.ts').read_text()
i = dts.index('export const TRABAJOS'); j = dts.index('\n]', i)
catalogo_talleres = {k: n for k, n in re.findall(r"\{ k: '(\w+)', nombre: '([^']+)'", dts[i:j])}
# Nombres de los sectores (src/lib/datos.ts): así las funciones conocen los sectores nuevos sin tocarlas
i = dts.index('const TODOS_SECTORES'); j = dts.index('\n]', i)
sectores = dict(re.findall(r"\{ k: '(\w+)', nombre: '([^']+)'", dts[i:j]))
# Seguros aparcado: las funciones no lo ofrecen al leer facturas
if 'SEGUROS_ACTIVO = true' not in dts:
    sectores.pop('seguros', None); catalogo.pop('seguros', None)
geo = (raiz / 'src/lib/geo.ts').read_text()
provincias = {c: {'nombre': n, 'ccaa': a} for c, n, a in re.findall(r"\['(\d\d)', '([^']+)', '(\d\d)'", geo)}
json.dump({'valores': valores, 'subtipos': subtipos, 'catalogo': catalogo, 'nombres': {'talleres': catalogo_talleres, **catalogo}, 'comparables': comparables, 'provincias': provincias, 'sectores': sectores, 'porUnidad': por_unidad}, open(raiz / 'functions/referencias.json', 'w'), ensure_ascii=False, indent=1)
print('referencias:', len(valores), 'trabajos;', len(sectores), 'sectores;', len(provincias), 'provincias;', {k: len(v) for k, v in catalogo.items()})
