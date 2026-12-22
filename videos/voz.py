# Voz de los vídeos con Edge TTS (gratis). Lee un JSON [{"i":0,"texto":"..."}] y deja por cada escena
# voz-<i>.mp3 y una lista de palabras con su momento, para los subtítulos.
# Uso: python3 voz.py entrada.json carpeta_salida [voz]
import asyncio, json, sys, os, subprocess
import edge_tts

async def una(texto, ruta, voz):
    # Ritmo y tono configurables (variables PP_RITMO y PP_TONO en GitHub)
    com = edge_tts.Communicate(texto, voz, rate=os.environ.get('PP_RITMO') or '+18%', pitch=os.environ.get('PP_TONO') or '+2Hz', boundary='WordBoundary')
    palabras = []
    with open(ruta, 'wb') as f:
        async for c in com.stream():
            if c['type'] == 'audio': f.write(c['data'])
            elif c['type'] == 'WordBoundary':
                palabras.append({'t': c['text'], 'ini': c['offset'] / 1e7, 'fin': (c['offset'] + c['duration']) / 1e7})
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ruta]).decode().strip())
    return {'audio': ruta, 'dur': dur, 'palabras': palabras}

async def main():
    entrada, salida = sys.argv[1], sys.argv[2]
    voz = sys.argv[3] if len(sys.argv) > 3 else 'es-ES-ElviraNeural'
    os.makedirs(salida, exist_ok=True)
    out = []
    for e in json.load(open(entrada)):
        out.append({'i': e['i'], **(await una(e['texto'], os.path.join(salida, f"voz-{e['i']}.mp3"), voz))} if e['texto'].strip() else {'i': e['i'], 'audio': None, 'dur': 0, 'palabras': []})
    print(json.dumps(out, ensure_ascii=False))

asyncio.run(main())
