# Genera functions/lugares.json: dónde es cada precio de referencia de la web ([sector, lugar]),
# para que el servidor haga las zonas con todos los precios (los de la web y los de las facturas).
import json, pathlib
raiz = pathlib.Path(__file__).resolve().parent.parent
out = [['talleres', r.get('l') or ''] for r in json.load(open(raiz / 'src/data/precios.json')) if r.get('g') != 'itv' and r.get('l')]
for f in sorted((raiz / 'src/data').glob('*.json')):
    if f.stem in ('precios', 'mapa', 'itv', 'seguros_dentales'): continue
    d = json.load(open(f))
    if isinstance(d, list): out += [[f.stem, r.get('l') or ''] for r in d if isinstance(r, dict) and r.get('l')]
json.dump(out, open(raiz / 'functions/lugares.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('lugares:', len(out))
