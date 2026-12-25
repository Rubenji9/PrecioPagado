# Reels diarios de Precio Pagado

Cada día, a su hora, GitHub ejecuta `hacer.mjs` (el flujo está en `.github/workflows/reels.yml`, en la raíz del repositorio):

1. Pide al servidor (`guionVideo`) el guion del día. El servidor elige el tema sin repetir: un precio publicado en las últimas 48 h, cuánto cuesta un trabajo, de lo más barato a lo más caro, una comparación (oficial frente a independiente, universitaria frente a privada…), algo de temporada o una función de la web. Calcula las cifras y la IA escribe el texto. Si la IA se inventa una cifra, se usa un guion de respaldo.
2. Pone la voz (Edge TTS, gratis), monta las escenas con `plantilla.html` y saca el vídeo 1080×1920.
   Desde diciembre de 2026 todos los vídeos usan el **estilo 2** (`estilo: 2` en el guion): fondos lisos que cambian por escena, gancho cinético, juego con cuenta atrás, cifras que giran, nube de precios reales, presupuesto marcado, escalera, duelo y cierre que invita a comentar, con efectos de sonido sintetizados. Con `--revision` saca una foto por escena para revisar el diseño.
3. Lo manda a `publicarVideo`, que lo deja en Firebase Storage (se borra a los 7 días) y lo publica en Instagram como Reel.

## Cuántos al día

En Firestore, documento `config/videos`:

- `porDia`: 1, 2 o 3 (por defecto 1). Los turnos son a las 13:17 (turno 0), 20:47 (turno 1) y 17:23 (turno 2, de reserva), en hora de invierno de Madrid.
- `pausa`: true para parar sin tocar nada más.

Cada vídeo queda en la colección `videos` con su estado (`guion`, `subido`, `publicado`, `error`), el texto y el enlace a Instagram.

## Probarlo en tu ordenador

```
npm install
npx playwright install chromium
pip install edge-tts
node hacer.mjs --guion ejemplos/cerrajero.json --sin-publicar
```

El vídeo sale en `salida/`. Con `--sin-voz` no usa la voz, y con `--fotos 2,5,8` saca solo unas fotos sueltas para revisar el diseño.

## Música

Si pones `.mp3` libres de derechos en `musica/`, suenan bajitos debajo de la voz (uno distinto cada día).

## Voz

Por defecto, `es-ES-ElviraNeural`. Para cambiarla, crea en GitHub la variable `PP_VOZ` (por ejemplo `es-ES-AlvaroNeural`) y añádela en el `env` del paso «Hacer y publicar el reel».

## Aprender de lo que funciona

Cada vídeo guarda su gancho y su estilo. El servidor da más peso a los tipos de vídeo con más vistas (en cuanto hay 6 vídeos del estilo 2, solo cuentan esos) y le pasa a la IA los ganchos de los vídeos con más vistas para que escriba en esa línea.
