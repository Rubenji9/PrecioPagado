#!/usr/bin/env python3
"""Revisa las guías de precios (src/data/guias.json): que sus enlaces sigan vivos y que ninguna lleve más de un año
sin revisar. Escribe un informe en markdown y dice si hay algo que mirar (avisar=1). Lo usa .github/workflows/guias.yml
cada tres meses; si hay algo, abre (o actualiza) un aviso en GitHub Issues.

Uso: python3 scripts/revisar_guias.py [informe.md]
"""
import datetime, json, sys, urllib.request, urllib.error
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
datos = json.loads((RAIZ / 'src/data/guias.json').read_text(encoding='utf-8'))
salida = Path(sys.argv[1]) if len(sys.argv) > 1 else None
hoy = datetime.date.today()

# Cada enlace, con las guías o sectores que lo usan
enlaces: dict[str, list[str]] = {}
for k, s in datos['sectores'].items():
    for f in s.get('fuentes', []): enlaces.setdefault(f['u'], []).append(f'sector {k}')
for k, g in datos['trabajos'].items():
    for f in g.get('fuentes', []): enlaces.setdefault(f['u'], []).append(k)

def comprobar(u: str) -> tuple[str, str]:
    """('ok' | 'roto' | 'dudoso', detalle). Algunas webs bloquean robots (403/429): eso es dudoso, no roto."""
    for metodo in ('HEAD', 'GET'):
        try:
            r = urllib.request.Request(u, method=metodo, headers={'User-Agent': 'Mozilla/5.0 (revision de enlaces de preciopagado.es)', 'Accept-Language': 'es-ES'})
            with urllib.request.urlopen(r, timeout=25) as x: return 'ok', str(x.status)
        except urllib.error.HTTPError as e:
            if metodo == 'HEAD' and e.code in (403, 405, 429, 501): continue
            if e.code in (404, 410): return 'roto', f'HTTP {e.code}'
            return 'dudoso', f'HTTP {e.code}'
        except Exception as e:  # noqa: BLE001
            if metodo == 'HEAD': continue
            return 'dudoso', type(e).__name__
    return 'dudoso', 'sin respuesta'

rotos, dudosos = [], []
for u, quien in sorted(enlaces.items()):
    estado, detalle = comprobar(u)
    if estado == 'roto': rotos.append((u, detalle, quien))
    elif estado == 'dudoso': dudosos.append((u, detalle, quien))

viejas = []
for k, g in datos['trabajos'].items():
    a, m = map(int, g['revisado'].split('-'))
    meses = (hoy.year - a) * 12 + hoy.month - m
    if meses >= 12: viejas.append((k, g['revisado'], meses))

avisar = bool(rotos or viejas)
lineas = [f'Revisión automática de las guías de precios ({hoy.isoformat()}): {len(datos["trabajos"])} guías y {len(enlaces)} enlaces.', '']
if rotos:
    lineas += ['**Enlaces rotos** (cámbialos por la página nueva o quítalos):'] + [f'- {u} ({d}) · usado en {", ".join(q)}' for u, d, q in rotos] + ['']
if viejas:
    lineas += ['**Guías con más de un año sin revisar** (léelas, comprueba que las normas siguen igual y cambia `revisado`):'] + [f'- [{k}](https://preciopagado.es/{k}) · revisada en {r} ({n} meses)' for k, r, n in viejas] + ['']
if dudosos:
    lineas += ['Enlaces que no se han podido comprobar (muchas webs bloquean robots; míralos a mano si quieres):'] + [f'- {u} ({d})' for u, d, _ in dudosos] + ['']
if not (rotos or viejas or dudosos): lineas.append('Todo en orden.')
texto = '\n'.join(lineas) + '\n'
if salida: salida.write_text(texto, encoding='utf-8')
print(texto)
print(f'avisar={int(avisar)}')
