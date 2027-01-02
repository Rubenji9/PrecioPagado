# Reels diarios de Precio Pagado

Cada día, a su hora, GitHub ejecuta `hacer.mjs` (el flujo está en `.github/workflows/reels.yml`, en la raíz del repositorio):

1. Pide al servidor (`guionVideo`) el guion del día. El servidor elige el tema sin repetir: un precio publicado en las últimas 48 h, cuánto cuesta un trabajo, de lo más barato a lo más caro, una comparación (oficial frente a independiente, universitaria frente a privada…), algo de temporada o una función de la web. Calcula las cifras y la IA escribe el texto. Si la IA se inventa una cifra, se usa un guion de respaldo.
2. Pone la voz (Chirp 3 HD de Google, gratis hasta 1 millón de caracteres al mes; si falla, Edge TTS), monta las escenas con `plantilla.html` y saca el vídeo 1080×1920.
   Desde diciembre de 2026 todos los vídeos usan el **estilo 2** (`estilo: 2` en el guion): fondos lisos que cambian por escena, gancho cinético, juego con cuenta atrás, cifras que giran, nube de precios reales, presupuesto marcado, escalera, duelo y cierre que invita a comentar, con efectos de sonido sintetizados. Con `--revision` saca una foto por escena para revisar el diseño.
3. Lo manda a `publicarVideo`, que lo deja en Firebase Storage (se borra a los 7 días) y lo publica en Instagram como Reel.

## Series nuevas (diciembre de 2026)

Cuatro series más, que se prueban siempre en los turnos 1 y 3 (dos de seis) y en el resto entran con su peso normal; el aprendizaje por vistas decide luego cuánto salen:

- **Factura real nº X**: una factura pagada de verdad (con su desglose de mano de obra y piezas si consta), la nube con lo que pagó el resto, el veredicto, y tres preguntas antes de aceptar.
- **La barata, la normal y la cara**: tres precios reales del mismo trabajo, con su sitio y su año, y cuántas veces más costó la cara.
- **Lo que anuncian y lo que se paga**: las tarifas que publican los negocios frente a lo que cuenta la gente que lo pagó.
- **Antes y ahora**: los precios de hasta 2021 frente a los de 2024 en adelante (solo si hay al menos 4 de cada época).

Ejemplos para probar en `ejemplos/v3-*.json`.

## Cuántos al día

En Firestore, documento `config/videos`:

- `porDia`: de 1 a 6 (por defecto 1). Turnos, en hora de Madrid y por prioridad: 18:07 (turno 0), 21:13 (1), 13:47 (2), 16:09 (3), 09:23 (4) y 22:47 (5). Firebase lanza cada uno 10 minutos antes y el vídeo espera a publicarse a esa hora exacta. Con `porDia` = 3 salen los tres primeros, etc. GitHub los repite 35 minutos después si Firebase no los ha lanzado.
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

## Mundos 3D (enero de 2027)

Todos los vídeos de Paco (las nueve series) se pintan en 3D de verdad con three.js: Paco y los profesionales son muñecos 3D con el mismo contorno azul de los dibujos, y la cámara vuela por el decorado con un corte cada 1,5–2 segundos (más seguidos si el director pone la serie «movida»). Si algún día sale un decorado que aún no tiene mundo, o el navegador no tiene WebGL, ese vídeo sale con el diorama de capas de antes.

Cada decorado tiene su mundo:

- **Historias**: la calle con el portal de Paco (de día, de tarde, con lluvia o de noche; nieve en invierno y guirnaldas en fiestas), el taller con el coche en el elevador, la cocina (con la lavadora que gotea, la nevera abierta o el horno que humea), el salón (caldera o aire acondicionado), la consulta (dentista o veterinario, con el perro en la mesa), la tienda de reparar móviles y el piso (pintura o mudanza). El profesional llega andando con su herramienta (maletín, llave inglesa, rodillo, carpeta…).
- **Series**: el plató del concurso (pantalla gigante, respuestas, cuenta atrás y confeti), la sala del juicio (Paco con toga, el mazo y el sello del veredicto), el mapa de España en relieve con las chinchetas y el cochecito de la ruta, la sala de Rayos X con el escáner, el cartel de oferta frente a la factura real, el ascensor que abre las puertas en cada piso, el túnel de la máquina del tiempo y la pizarra de Paco hace cuentas.
- Los datos (torre de precios con lo normal y lo que le pidieron, y los consejos) salen dentro del mismo mundo de cada vídeo.

Cada vídeo guarda qué mundo ha salido (`mundo` en su documento de `videos`) y el director semanal lo ve junto a las vistas, así que aprende también qué decorados funcionan mejor.

- El código está en `mundo/`: `nucleo.js` (personajes y piezas), `objetos.js` (presupuesto, torre, notas, sellos, rótulo), `motor.js` (el director de cámara y el pintado) y `mundos/` (un archivo por grupo de decorados). Después de cambiarlo, ejecuta `npm run mundo`, que lo empaqueta en `mundo/mundo.js` (eso es lo que carga la plantilla; súbelo también).
- Para revisar unos fotogramas: `node hacer.mjs --guion ejemplos/3d-concurso.json --sin-voz --fotos 2,9,15 --sin-publicar`. Hay un ejemplo por serie en `ejemplos/3d-*.json`.
- Cada fotograma tarda algo más de medio segundo (en GitHub no hay tarjeta gráfica y se pinta con el procesador), así que un vídeo de 40 s tarda unos 10–15 minutos.

## Música

`musica.py` genera una pista propia por tipo de serie (sin derechos de nadie). Sube sola cuando nadie habla y baja debajo de la voz.

## Voz

Voces **Chirp 3 HD** de Google Cloud (proyecto `preciopagado-bc090`, con la cuenta de servicio de Firebase que ya está en los secretos de GitHub). Hace falta tener activada una vez la API «Cloud Text-to-Speech». Si no está o falla, el vídeo sale con Edge TTS como antes.

- `PP_VOZ_CHIRP` (variable de GitHub): la voz, por defecto `es-ES-Chirp3-HD-Puck`. Para oírlas: Actions → «Probar voces».
- `PP_RITMO_CHIRP`: ritmo base (por defecto `1.1`). Cada escena lo ajusta según su tono (intriga más despacio, energía más rápido).
- `PP_MOTOR=edge`: vuelve a la voz de antes (`PP_VOZ`, `PP_RITMO`, `PP_TONO`).

La IA escribe el guion como una historia (gancho, intriga, revelación, porqué, truco y remate), con un tono por escena y `[pausa]` antes de las revelaciones. Ejemplo: `ejemplos/v4-historia.json`.

## Aprender de lo que funciona

Cada vídeo guarda su gancho y su estilo. El servidor da más peso a los tipos de vídeo con más vistas (en cuanto hay 6 vídeos del estilo 2, solo cuentan esos) y le pasa a la IA los ganchos de los vídeos con más vistas para que escriba en esa línea.

## Aprende solo (repaso semanal)

Cada mañana `medirVideos` guarda las vistas de YouTube e Instagram (y, si el token lo permite, alcance, compartidos, guardados y segundos vistos de media), y una foto fija a los 2-3 días (`stats48`) para comparar vídeos de distinta edad.

Cada lunes a las 08:17 `repasoVideos` hace una sola llamada a Claude Haiku con una tabla corta de los vídeos de las últimas 6 semanas (céntimos al mes) y guarda en `config/estrategiaVideos`:
- el peso de cada tipo de vídeo y de cada sector al elegir tema (entre 0,5 y 2, para que todo se siga probando);
- hasta 5 consejos que se añaden al prompt del guionista;
- un resumen que te llega por correo.

Se aplica solo durante 3 semanas; si no hay repaso nuevo, se vuelve al cálculo simple por tipo. Necesita 8 vídeos medidos. En el panel, pestaña Vídeos, «Repasar ahora» lo lanza a mano.
