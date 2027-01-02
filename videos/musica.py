#!/usr/bin/env python3
# Música propia para los vídeos, hecha aquí con síntesis (sin derechos de nadie): una pista por tipo de serie.
# Batería (bombo, caja, charles), bajo, un piano eléctrico tipo Rhodes con reverb y una melodía de arpegios, con
# el piano «respirando» al ritmo del bombo. Sale siempre igual (semillas fijas).
# Uso: python3 musica.py  →  musica/<pista>.mp3 (unos 60 s, se repiten en bucle debajo de la voz)
import os, subprocess, numpy as np
from scipy.signal import fftconvolve, butter, lfilter

SR = 44100
AQUI = os.path.dirname(os.path.abspath(__file__))
NOTAS = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11, 'Bb': 10, 'Eb': 3}
def hz(n): return 440 * 2 ** ((n - 69) / 12)
def acorde(nombre, oct=4):
    raiz = nombre.rstrip('m7'); menor = nombre[len(raiz):].startswith('m'); r = 12 * (oct + 1) + NOTAS[raiz]
    return r, [r, r + (3 if menor else 4), r + 7, r + (10 if menor else 11)]
def filtro(x, f, tipo='low'): b, a = butter(2, f / (SR / 2), tipo); return lfilter(b, a, x)
def env(n, at, dec):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(at, 1e-4)) * np.exp(-t / dec); return e

def bombo(): t = np.arange(int(.45 * SR)) / SR; f = 45 + 80 * np.exp(-t * 28); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 1.0
def caja(rng):
    n = int(.25 * SR); t = np.arange(n) / SR
    return filtro(rng.standard_normal(n), 1800, 'high') * np.exp(-t * 22) * .35 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * .3
def palmas(rng):
    n = int(.3 * SR); t = np.arange(n) / SR; x = filtro(rng.standard_normal(n), 1200, 'high')
    e = sum(np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0, .011, .022)) * np.exp(-t * 9)
    return x * e * .3
def charles(rng, abierto=False):
    n = int((.18 if abierto else .05) * SR); t = np.arange(n) / SR
    return filtro(rng.standard_normal(n), 7000, 'high') * np.exp(-t * (14 if abierto else 80)) * .1
def rhodes(f, dur, vel=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    idx = 1.6 * np.exp(-t * 5) + .25
    x = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t)) + .25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)
    return x * env(n, .004, .9) * vel * (1 + .05 * np.sin(2 * np.pi * 5 * t))
def pluck(f, dur, brillo=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = 2 * np.abs(2 * ((f * t) % 1) - 1) - 1  # triangular
    x = x + .3 * brillo * np.sign(np.sin(2 * np.pi * f * t)) * np.exp(-t * 18)
    return filtro(x, 5200) * env(n, .002, .22)
def bajo(f, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6)
    return np.tanh(1.6 * x) * env(n, .006, dur * .9) * .8
def reverb(x, seg=1.8, mezcla=.28, seed=3):
    rng = np.random.default_rng(seed); n = int(seg * SR); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t * 4.2 / seg); ir = filtro(ir, 6000); ir /= np.sqrt(np.sum(ir ** 2))
    return x * (1 - mezcla) + fftconvolve(x, ir)[:len(x)] * mezcla * 1.6
def poner(pista, x, t):
    i = int(t * SR)
    if i >= len(pista): return
    j = min(len(pista), i + len(x)); pista[i:j] += x[:j - i]

# Pistas: [nombre, pulsos por minuto, acordes (uno por compás), estilo]
PISTAS = [
    ('curiosidad', 102, ['Am', 'F', 'C', 'G'], dict(palmas=False, arpegio='sube', brillo=.8, swing=.08)),
    ('concurso', 122, ['C', 'G', 'Am', 'F'], dict(palmas=True, arpegio='salta', brillo=1.0, swing=0)),
    ('juicio', 88, ['Dm', 'Bb', 'Gm', 'A'], dict(palmas=False, arpegio='baja', brillo=.5, swing=0)),
    ('datos', 110, ['Em', 'C', 'G', 'D'], dict(palmas=True, arpegio='sube', brillo=.9, swing=.05)),
]

def hacer(nombre, bpm, acordes, o, compases=28):
    import zlib; rng = np.random.default_rng(zlib.crc32(nombre.encode()))
    b = 60 / bpm; total = compases * 4 * b + 2
    n = int(total * SR)
    bat, baj, tec, mel = (np.zeros(n) for _ in range(4))
    K, S, C = bombo(), caja(rng), palmas(rng)
    duck = np.ones(n)  # el piano baja un poco en cada bombo
    for c in range(compases):
        t0 = c * 4 * b
        nombre_ac = acordes[c % len(acordes)]; raiz, notas = acorde(nombre_ac)
        intro = c < 2; final = c >= compases - 2
        # Batería: bombo en 1 y 3 (y una síncopa), caja o palmas en 2 y 4, charles en corcheas con swing
        if not intro:
            for p in ([0, 2, 2.75] if c % 2 else [0, 2]):
                poner(bat, K, t0 + p * b); i = int((t0 + p * b) * SR); duck[i:i + int(.25 * SR)] *= np.linspace(.55, 1, int(.25 * SR))[: max(0, min(int(.25 * SR), n - i))]
            for p in (1, 3): poner(bat, C if o['palmas'] and c % 4 == 3 and p == 3 else S, t0 + p * b)
        for k in range(8):
            sw = o['swing'] * b if k % 2 else 0
            poner(bat, charles(rng, abierto=(k == 7 and c % 4 == 3)) * (.6 if intro else 1), t0 + k * b / 2 + sw)
        # Bajo: la raíz del acorde en negras con un salto de octava
        for p, oc in ((0, 0), (1.5, 0), (2, 12), (3, 0)):
            if intro: break
            poner(baj, bajo(hz(raiz - 24 + oc), b * .9), t0 + p * b)
        # Piano: el acorde en el 1 y un golpe en el «y» del 2
        for p, v in ((0, 1), (2.5, .6)):
            for nt in notas: poner(tec, rhodes(hz(nt), 4 * b - p * b + .5, v * .22), t0 + p * b)
        # Melodía: arpegio de semicorcheas en dos compases de cada cuatro
        if not intro and not final and c % 4 in (1, 3):
            orden = {'sube': [0, 1, 2, 3, 2, 1, 2, 3], 'baja': [3, 2, 1, 0, 1, 2, 1, 0], 'salta': [0, 2, 1, 3, 0, 3, 2, 1]}[o['arpegio']]
            for k in range(16):
                if rng.random() < .18: continue
                nt = notas[orden[k % 8]] + 12
                poner(mel, pluck(hz(nt), b * .5, o['brillo']) * .18, t0 + k * b / 4)
    tec = reverb(tec * duck, 2.2, .32); mel = reverb(mel, 1.4, .25, 5)
    mezcla = bat * .9 + baj * .55 + tec + mel
    # Estéreo: la melodía y el piano un poco abiertos (retardo corto a un lado)
    d = int(.012 * SR)
    izq = mezcla + np.concatenate([np.zeros(d), (tec + mel)[:-d]]) * .15
    der = mezcla + (tec + mel) * .15
    st = np.stack([izq, der], 1)
    # Entrada y salida suaves, y un poco de compresión suave para que suene «lleno» debajo de la voz
    f = np.ones(n); fi, fo = int(1.5 * SR), int(2.5 * SR); f[:fi] = np.linspace(0, 1, fi); f[-fo:] = np.linspace(1, 0, fo)
    st = np.tanh(st * f[:, None] * 1.3) ; st /= np.max(np.abs(st)) / .89
    wav = os.path.join(AQUI, 'musica', f'{nombre}.wav'); mp3 = wav[:-4] + '.mp3'
    import wave
    with wave.open(wav, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-b:a', '160k', mp3], check=True)
    os.remove(wav); print(mp3, f'{total:.0f} s')

if __name__ == '__main__':
    os.makedirs(os.path.join(AQUI, 'musica'), exist_ok=True)
    for x in PISTAS: hacer(*x)
