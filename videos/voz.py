# Voz de los vídeos. Lee un JSON [{"i":0,"texto":"...","tono":"intriga"}] y deja por cada escena voz-<i>.mp3
# y la lista de palabras con su momento (para los subtítulos).
#
# Motor principal: Google Cloud Text-to-Speech, voces Chirp 3 HD (gratis hasta 1 millón de caracteres al mes;
# usamos unos 100.000). Necesita GOOGLE_APPLICATION_CREDENTIALS (la cuenta de servicio de Firebase que ya está en
# GitHub) y la API «Cloud Text-to-Speech» activada en el proyecto. Si algo falla, usa Edge TTS como antes.
#
# En el texto, «[pausa]» marca un silencio corto antes de una revelación (se quita de los subtítulos).
# El tono de cada escena cambia el ritmo: Chirp no admite instrucciones de actuación, pero el ritmo sí.
#
# Motor en pruebas: Gemini TTS (PP_MOTOR=gemini, necesita GEMINI_API_KEY de Google AI Studio, plan gratuito).
# Actúa: cada escena con su tono (intriga, sorpresa…) como indicación de actuación. Todo el vídeo va en UNA sola
# petición (el plan gratuito da unas 10 al día) y luego se corta por los silencios entre escenas. Si algo no cuadra
# o Gemini dice que no (cupo, error), se hace con Chirp como siempre.
#
# Uso: python3 voz.py entrada.json carpeta_salida [voz]
#   PP_MOTOR=chirp|edge (por defecto chirp si hay credenciales) · PP_VOZ_CHIRP=es-ES-Chirp3-HD-Puck
#   PP_RITMO_CHIRP=1.1 (ritmo base) · PP_VOZ / PP_RITMO / PP_TONO para Edge
import asyncio, json, os, re, subprocess, sys

PAUSA = re.compile(r'\s*\[pausa(?: larga)?\]\s*', re.I)
RITMO_TONO = {'intriga': 0.94, 'sorpresa': 1.0, 'explica': 1.04, 'complice': 0.98, 'energia': 1.1, 'cierre': 1.0}

def limpio(texto):
    return re.sub(r'\s+', ' ', PAUSA.sub(' ', texto)).strip()

def duracion(ruta):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ruta]).decode().strip())

def tramos_de_voz(ruta, dur):
    # Trozos con voz (entre silencios), para colocar los subtítulos sin marcas de tiempo del motor
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', ruta, '-af', 'silencedetect=noise=-34dB:d=0.16', '-f', 'null', '-'], capture_output=True, text=True).stderr
    ini = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]
    fin = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    tramos, t = [], 0.0
    for a, b in zip(ini, fin + [dur] * (len(ini) - len(fin))):
        if a - t > 0.08: tramos.append([t, a])
        t = b
    if dur - t > 0.08: tramos.append([t, dur])
    return tramos or [[0.0, dur]]

def repartir(texto, tramos):
    # Frases separadas por [pausa] o por puntuación fuerte; si cuadran con los tramos de voz, cada una en el suyo.
    # Si no, todas las palabras repartidas por letras a lo largo del tiempo con voz.
    frases = [f for f in re.split(r'\[pausa(?: larga)?\]|(?<=[.?!…])\s+', texto, flags=re.I) if limpio(f)]
    grupos = [limpio(f).split() for f in frases]
    if len(grupos) != len(tramos):
        todas = [w for g in grupos for w in g]
        total = sum(b - a for a, b in tramos)
        letras = sum(len(w) + 1 for w in todas) or 1
        palabras, pos = [], 0
        for w in todas:
            ini = pos / letras * total; pos += len(w) + 1; fin = pos / letras * total
            palabras.append({'t': w, 'ini': a_real(ini, tramos), 'fin': a_real(fin, tramos)})
        return palabras
    palabras = []
    for ws, (a, b) in zip(grupos, tramos):
        letras = sum(len(w) + 1 for w in ws) or 1
        pos = 0
        for w in ws:
            ini = a + pos / letras * (b - a); pos += len(w) + 1
            palabras.append({'t': w, 'ini': ini, 'fin': a + pos / letras * (b - a)})
    return palabras

def a_real(x, tramos):
    # Pasa un instante del «tiempo con voz» (sin silencios) al tiempo real del audio
    for a, b in tramos:
        if x <= b - a: return a + x
        x -= b - a
    return tramos[-1][1]

def chirp_cliente():
    from google.cloud import texttospeech
    return texttospeech, texttospeech.TextToSpeechClient()

def una_chirp(tts, cliente, texto, tono, ruta, voz):
    marcado = PAUSA.sub(lambda m: ' [pause long] ' if 'larga' in m.group(0).lower() else ' [pause short] ', texto).strip()
    ritmo = float(os.environ.get('PP_RITMO_CHIRP') or 1.1) * RITMO_TONO.get(tono or '', 1.0)
    r = cliente.synthesize_speech(
        input=tts.SynthesisInput(markup=marcado),
        voice=tts.VoiceSelectionParams(language_code=voz[:5], name=voz),
        audio_config=tts.AudioConfig(audio_encoding=tts.AudioEncoding.MP3, speaking_rate=round(ritmo, 2), sample_rate_hertz=44100),
    )
    with open(ruta, 'wb') as f: f.write(r.audio_content)
    dur = duracion(ruta)
    return {'audio': ruta, 'dur': dur, 'palabras': repartir(texto, tramos_de_voz(ruta, dur))}

async def una_edge(texto, ruta, voz):
    import edge_tts
    com = edge_tts.Communicate(PAUSA.sub(', ', texto).strip(' ,'), voz, rate=os.environ.get('PP_RITMO') or '+25%', pitch=os.environ.get('PP_TONO') or '+2Hz', boundary='WordBoundary')
    palabras = []
    with open(ruta, 'wb') as f:
        async for c in com.stream():
            if c['type'] == 'audio': f.write(c['data'])
            elif c['type'] == 'WordBoundary':
                palabras.append({'t': c['text'], 'ini': c['offset'] / 1e7, 'fin': (c['offset'] + c['duration']) / 1e7})
    return {'audio': ruta, 'dur': duracion(ruta), 'palabras': palabras}

# ---------- Gemini TTS ----------
ACTUA = {'intriga': 'con intriga, bajando un poco la voz', 'sorpresa': 'sorprendido de verdad', 'explica': 'tranquilo, explicándolo claro',
         'complice': 'cómplice, como un amigo que te da un consejo', 'energia': 'con energía', 'cierre': 'cercano, para despedirse'}

def gemini_prompt(partes):
    guion = '\n\n'.join(f"[{ACTUA.get(t or '', 'natural')}] " + PAUSA.sub(lambda m: ' [long pause] ' if 'larga' in m.group(0).lower() else ' [short pause] ', x).strip() for x, t in partes)
    return ('# PERFIL\nPaco, el personaje de dibujos animados de Precio Pagado: un chico joven de España, simpático, expresivo y '
            'con gracia, que cuenta lo que de verdad cuesta cada cosa. Habla en español de España, natural, nada de locutor.\n\n'
            '# NOTAS DEL DIRECTOR\nEs un vídeo corto para redes: ritmo ágil pero claro, que se entienda cada número. Actúa cada '
            'párrafo según la indicación entre corchetes del principio (no la leas en voz alta). Entre un párrafo y el '
            'siguiente deja SIEMPRE un silencio claro de un segundo.\n\n# GUION\n' + guion)

def gemini_audio(prompt, ruta_wav):
    import base64, urllib.request, urllib.error
    clave = os.environ.get('GEMINI_API_KEY', '').strip()
    if not clave: raise RuntimeError('sin GEMINI_API_KEY')
    voz = os.environ.get('PP_VOZ_GEMINI') or 'Puck'
    cuerpo = json.dumps({'contents': [{'parts': [{'text': prompt}]}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voz}}}}}).encode()
    ultimo = None
    for modelo in [m for m in [os.environ.get('PP_GEMINI_MODELO'), 'gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'] if m]:
        req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent', data=cuerpo, headers={'Content-Type': 'application/json', 'x-goog-api-key': clave})
        try:
            d = json.load(urllib.request.urlopen(req, timeout=180))
        except urllib.error.HTTPError as e:
            ultimo = f'{modelo}: {e.code} {e.read()[:200]!r}'
            if e.code == 404: continue  # ese modelo no existe con esta clave: prueba el siguiente
            raise RuntimeError(ultimo)
        datos = d['candidates'][0]['content']['parts'][0]['inlineData']['data']
        pcm = ruta_wav + '.pcm'
        with open(pcm, 'wb') as f: f.write(base64.b64decode(datos))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', pcm, ruta_wav], check=True)
        print(f'Gemini TTS: {modelo}, voz {voz}', file=sys.stderr)
        return
    raise RuntimeError(ultimo or 'ningún modelo')

def silencios(ruta, minimo):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', ruta, '-af', f'silencedetect=noise=-38dB:d={minimo}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return list(zip([float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)], [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]))

def con_gemini(escenas, salida):
    # Una petición para todo el vídeo; después se corta en las N-1 pausas más largas y se comprueba que cada trozo
    # dura más o menos lo que le toca por su número de letras (si no, mejor Chirp que subtítulos descolocados).
    con = [e for e in escenas if limpio(e.get('texto') or '')]
    if not con: return None
    todo = os.path.join(salida, 'voz-gemini.wav')
    gemini_audio(gemini_prompt([(e['texto'], e.get('tono')) for e in con]), todo)
    dur = duracion(todo)
    # Dónde debería acabar cada escena según sus letras; para cada una, la pausa más cercana a ese punto (las
    # pausas dentro de una frase, como «[pausa]», también salen como silencio, así que no vale coger las más largas)
    sil = [(a, b) for a, b in silencios(todo, 0.25) if a > 0.3 and b < dur - 0.3]
    print(f'Gemini: {dur:.1f} s de audio; pausas: ' + ', '.join(f'{a:.1f}-{b:.1f}' for a, b in sil), file=sys.stderr)
    letras = [len(limpio(e['texto'])) for e in con]
    acum, cortes, desde = 0, [], 0.0
    for n in letras[:-1]:
        acum += n
        meta = dur * acum / sum(letras)
        cand = [x for x in sil if x[0] > desde + 0.4 and x not in cortes]
        if not cand: raise RuntimeError(f'Gemini: faltan pausas ({len(sil)} para {len(con)} escenas)')
        # la más cercana, prefiriendo las largas (una pausa de 1 s pesa más que una de 0,3 s)
        mejor = min(cand, key=lambda x: abs((x[0] + x[1]) / 2 - meta) - 1.5 * (x[1] - x[0]))
        if abs((mejor[0] + mejor[1]) / 2 - meta) > 0.22 * dur: raise RuntimeError('Gemini: una escena no cuadra con su pausa')
        cortes.append(mejor); desde = mejor[1]
    bordes = [0.0] + [x for a, b in cortes for x in (a + 0.12, b - 0.06)] + [dur]
    trozos = [(bordes[2 * k], bordes[2 * k + 1]) for k in range(len(con))]
    hablado = sum(b - a for a, b in trozos)
    for (a, b), n in zip(trozos, letras):
        r = (b - a) / (hablado * n / sum(letras))
        if not 0.33 < r < 3: raise RuntimeError(f'Gemini: un trozo no cuadra con su texto ({r:.2f})')
    tempo = float(os.environ.get('PP_RITMO_GEMINI') or 1.0)
    out = {}
    for e, (a, b) in zip(con, trozos):
        ruta = os.path.join(salida, f"voz-{e['i']}.mp3")
        filtro = ['-af', f'atempo={tempo}'] if abs(tempo - 1) > 0.01 else []
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{max(0, a - 0.04):.3f}', '-to', f'{b:.3f}', '-i', todo, *filtro, '-ar', '44100', '-ac', '1', '-b:a', '160k', ruta], check=True)
        d = duracion(ruta)
        out[e['i']] = {'audio': ruta, 'dur': d, 'palabras': repartir(e['texto'], tramos_de_voz(ruta, d))}
    return [{'i': e['i'], **out[e['i']]} if e['i'] in out else {'i': e['i'], 'audio': None, 'dur': 0, 'palabras': []} for e in escenas]

async def main():
    entrada, salida = sys.argv[1], sys.argv[2]
    voz_edge = sys.argv[3] if len(sys.argv) > 3 and 'Chirp' not in sys.argv[3] else (os.environ.get('PP_VOZ') or 'es-ES-AlvaroNeural')
    voz_chirp = sys.argv[3] if len(sys.argv) > 3 and 'Chirp' in sys.argv[3] else (os.environ.get('PP_VOZ_CHIRP') or 'es-ES-Chirp3-HD-Puck')
    motor = os.environ.get('PP_MOTOR') or ('chirp' if os.environ.get('GOOGLE_APPLICATION_CREDENTIALS') else 'edge')
    os.makedirs(salida, exist_ok=True)
    escenas = json.load(open(entrada))
    if motor == 'gemini':
        try:
            r = con_gemini(escenas, salida)
            if r: print(json.dumps(r, ensure_ascii=False)); return
        except Exception as err:
            print(f'Gemini TTS no ha ido ({str(err)[:240]}); uso Chirp', file=sys.stderr)
        motor = 'chirp' if os.environ.get('GOOGLE_APPLICATION_CREDENTIALS') else 'edge'
    cliente = None
    if motor == 'chirp':
        try: cliente = chirp_cliente()
        except Exception as e: print(f'Chirp no disponible ({e}); uso Edge', file=sys.stderr)
    out = []
    for e in escenas:
        texto, ruta = (e.get('texto') or '').strip(), os.path.join(salida, f"voz-{e['i']}.mp3")
        if not limpio(texto): out.append({'i': e['i'], 'audio': None, 'dur': 0, 'palabras': []}); continue
        r = None
        if cliente:
            try: r = una_chirp(*cliente, texto, e.get('tono'), ruta, voz_chirp)
            except Exception as err:
                print(f'Chirp falló en la escena {e["i"]} ({str(err)[:160]}); uso Edge desde aquí', file=sys.stderr)
                cliente = None  # misma voz en todo el vídeo: si falla una, el resto también con Edge
                out = [{'i': x['i'], **(await una_edge(x['texto'], os.path.join(salida, f"voz-{x['i']}.mp3"), voz_edge))} if limpio(x.get('texto') or '') else {'i': x['i'], 'audio': None, 'dur': 0, 'palabras': []} for x in escenas[:len(out)]]
        if r is None: r = await una_edge(texto, ruta, voz_edge)
        out.append({'i': e['i'], **r})
    print(json.dumps(out, ensure_ascii=False))

asyncio.run(main())
