# Genera functions/videos.json: los precios de la web en forma compacta para los vídeos de Instagram.
# Sin nombres de negocio (ni el campo ce): solo sector, trabajo, precio, año, lugar y si fue pagado de verdad.
import json, pathlib, re
raiz = pathlib.Path(__file__).resolve().parent.parent
ref = json.load(open(raiz / 'functions/referencias.json'))
ano = lambda f: int(f[:4]) if isinstance(f, str) and f[:4].isdigit() else None
out = []
for r in json.load(open(raiz / 'src/data/precios.json')):
    v = r['ph'] if r['g'] == 'hora' else r['p']
    if v is None or r['tr'] not in ('presupuesto', 'factura_pagada', 'factura_publicada'): continue
    o = {'s': 'talleres', 'k': r['g'], 'p': round(v, 2), 'a': ano(r.get('fe')), 'l': r.get('l') or '', 'x': r.get('tt') if r.get('tt') in ('oficial', 'independiente', 'cadena') else '', 'pg': r['tr'] != 'presupuesto', 'gr': 'gente'}
    # Desglose (para la «Factura real»): mano de obra, horas y piezas, si constan
    if r['g'] != 'hora':
        for k in ('mo', 'h', 'pz'):
            if r.get(k): o[k] = round(r[k], 2)
    out.append(o)
for s in ref['catalogo']:
    f = raiz / f'src/data/{s}.json'
    if s == 'seguros' or not f.exists(): continue  # seguros: solo informativo
    for r in json.load(open(f)):
        # Los precios por kWh o por día (menos de 1 €) no salen en los vídeos: el vídeo redondea a euros
        if not (r.get('p') or 0) >= 1 or r.get('g') not in ('pagado', 'sin') or re.search(r'reclamaci|laudo|arbitra', r.get('fu') or '', re.I): continue
        c = (r.get('c') or '').lower()
        x = 'universitaria' if 'universitari' in c else 'con seguro' if 'asegurado' in c else ''
        # gr: «tarifa» si es un precio que anuncia el negocio; «gente» si es lo que contó alguien que lo pagó o se lo presupuestaron
        out.append({'s': s, 'k': r['t'], 'p': round(r['p'], 2), 'a': ano(r.get('f')), 'l': r.get('l') or '', 'x': x, 'pg': r.get('tp') == 'pagado', 'gr': 'tarifa' if r.get('g') == 'sin' else 'gente'})
json.dump(out, open(raiz / 'functions/videos.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('videos:', len(out), 'precios')
