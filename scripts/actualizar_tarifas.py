# Aplica a los datos de la web las tarifas reguladas que devuelve la función tarifasReguladas:
#   - PVPC (luz): una entrada nueva por mes, con la media del mes de Red Eléctrica.
#   - TUR de gas: cuatro entradas nuevas (TUR 1 y 2, variable y fijo) cuando sale una resolución nueva.
#   - Butano: una entrada nueva cuando cambia el precio máximo.
# Nunca borra ni cambia lo que ya había: añade el dato nuevo con su fecha y su enlace, así se ve la evolución.
# Uso: python3 scripts/actualizar_tarifas.py tarifas.json informe.md   → escribe «cambios=N» en la salida
import json, os, sys

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
def mes_txt(m): a, n = m.split('-'); return f'{MESES[int(n) - 1]} de {a}'

def cargar(nombre):
    ruta = os.path.join(RAIZ, 'src', 'data', f'{nombre}.json')
    return ruta, json.load(open(ruta, encoding='utf-8'))

def siguiente_id(datos, pre):
    return f"{pre}{max(int(x['id'][len(pre):]) for x in datos if x['id'].startswith(pre)) + 1:03d}"

def ultima(datos, cond):
    xs = [x for x in datos if cond(x)]
    return max(xs, key=lambda x: x.get('f', '')) if xs else None

def main():
    t = json.load(open(sys.argv[1], encoding='utf-8'))
    informe, cambios = [], 0
    luz_ruta, luz = cargar('luz')
    gas_ruta, gas = cargar('gas')

    # Luz: PVPC, media del mes
    p = t.get('pvpc')
    if p and p.get('valor'):
        ya = ultima(luz, lambda x: x['t'] == 'kwh_luz' and 'PVPC' in x['d'] and x.get('f') == p['mes'] and 'media de' in x['d'] and 'REData' in x.get('fu', ''))
        if not ya:
            antes = ultima(luz, lambda x: x['t'] == 'kwh_luz' and 'PVPC' in x['d'])
            luz.append({'id': siguiente_id(luz, 'LUZ'), 't': 'kwh_luz', 'd': f"Tarifa regulada PVPC: media de {mes_txt(p['mes'])}", 'p': p['valor'], 'g': 'docente', 'tp': 'tarifa',
                        'c': 'sin seguro', 'l': 'No consta', 'ce': 'Comercializadoras de referencia (PVPC)', 'f': p['mes'], 'fu': 'Red Eléctrica (REData, media mensual del PVPC)',
                        'u': p.get('url') or 'https://www.ree.es/es/datos/mercados/precios-mercados-tiempo-real', 'n': f"Media de {p.get('dias', '')} días. Cambia cada hora"})
            cambios += 1
            var = f" ({(p['valor'] / antes['p'] - 1) * 100:+.1f} % frente a {antes['p']} de {antes.get('f', '')})" if antes and antes.get('p') else ''
            informe.append(f"- **Luz, PVPC**: media de {mes_txt(p['mes'])}: **{str(p['valor']).replace('.', ',')} €/kWh**{var}. Fuente: [Red Eléctrica]({p.get('url', '')})")

    # Gas: TUR (cuatro entradas por resolución)
    r = t.get('tur')
    if r:
        antes = ultima(gas, lambda x: x['t'] == 'kwh_gas' and 'TUR 1' in x['d'])
        if not antes or r['desde'] > antes.get('f', ''):
            fu = f"BOE (resolución de la TUR de gas, {mes_txt(r['desde'])})"
            filas = [
                ('kwh_gas', 'Tarifa regulada de gas TUR 1 (hasta 5.000 kWh al año), por kWh, sin impuestos', r['tur1_kwh'], 'Para quien usa el gas para cocinar y el agua caliente'),
                ('fijo_gas', 'Término fijo de la tarifa regulada TUR 1 (hasta 5.000 kWh al año), al mes, sin impuestos', round(r['tur1_fijo'], 2), ''),
                ('kwh_gas', 'Tarifa regulada de gas TUR 2 (de 5.000 a 15.000 kWh al año), por kWh, sin impuestos', r['tur2_kwh'], 'Para quien también tiene calefacción de gas'),
                ('fijo_gas', 'Término fijo de la tarifa regulada TUR 2 (de 5.000 a 15.000 kWh al año), al mes, sin impuestos', round(r['tur2_fijo'], 2), ''),
            ]
            for tt, d, v, n in filas:
                gas.append({'id': siguiente_id(gas, 'GAS'), 't': tt, 'd': d, 'p': v, 'g': 'docente', 'tp': 'tarifa', 'c': 'sin seguro', 'l': 'No consta', 'ce': 'Tarifa de último recurso (TUR)',
                            'f': r['desde'], 'fu': fu, 'u': r['url'], 'n': n})
            cambios += 4
            var = f" (antes {antes['p']} desde {antes.get('f', '')}, {(r['tur1_kwh'] / antes['p'] - 1) * 100:+.1f} %)" if antes else ''
            informe.append(f"- **Gas, TUR** desde {mes_txt(r['desde'])}: TUR 1 **{r['tur1_kwh']} €/kWh** y {r['tur1_fijo']:.2f} €/mes{var}; TUR 2 **{r['tur2_kwh']} €/kWh** y {r['tur2_fijo']:.2f} €/mes. Fuente: [BOE]({r['url']})")

    # Butano
    b = t.get('butano')
    if b:
        antes = ultima(gas, lambda x: x['t'] == 'butano')
        if not antes or (b['desde'] > antes.get('f', '') and abs(b['precio'] - antes['p']) >= 0.01):
            gas.append({'id': siguiente_id(gas, 'GAS'), 't': 'butano', 'd': 'Bombona de butano de 12,5 kg: precio máximo con impuestos (Península y Baleares)', 'p': round(b['precio'], 2),
                        'g': 'docente', 'tp': 'tarifa', 'c': 'sin seguro', 'l': 'No consta', 'ce': 'Precio regulado (BOE)', 'f': b['desde'], 'fu': f"BOE (precio máximo del butano, {mes_txt(b['desde'])})", 'u': b['url'], 'n': ''})
            cambios += 1
            var = f" (antes {str(antes['p']).replace('.', ',')} €, {(b['precio'] / antes['p'] - 1) * 100:+.1f} %)" if antes else ''
            informe.append(f"- **Butano** desde {mes_txt(b['desde'])}: **{b['precio']:.2f} €** la bombona{var}. Fuente: [oficial]({b['url']})")

    if cambios:
        for ruta, datos in ((luz_ruta, luz), (gas_ruta, gas)):
            fin = '\n' if open(ruta, encoding='utf-8').read().endswith('\n') else ''
            open(ruta, 'w', encoding='utf-8').write(json.dumps(datos, ensure_ascii=False, indent=1) + fin)
    avisos = t.get('avisos') or []
    with open(sys.argv[2], 'w', encoding='utf-8') as f:
        f.write('Revisión automática de las tarifas reguladas. Cada dato viene de una fuente oficial: compruébalo con su enlace antes de aceptar.\n\n')
        f.write('\n'.join(informe) if informe else 'Sin cambios: las tarifas que tenemos siguen vigentes.')
        if avisos: f.write('\n\n**Avisos** (lo que no se ha podido comprobar este mes):\n' + '\n'.join(f'- {a}' for a in avisos))
        f.write('\n')
    print(f'cambios={cambios}')

if __name__ == '__main__':
    main()
