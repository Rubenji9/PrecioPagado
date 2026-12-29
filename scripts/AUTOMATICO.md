# Tareas automáticas que publican en preciopagado.es

Dos tareas programadas de Claude publican solas en producción. Es la única excepción a la regla de no subir nada a `main` sin PR, y la autorizó Bernu.
Cada cambio publicado se apunta en el doc «Precio Pagado · Cambios automáticos»: https://claude.ai/artifact/SpgPbnJtuamZTqnd2txAkz (id `d11cb2cb-e67a-44b8-ad9e-90b265d30c23`).

## Preparar la copia del repositorio (las dos tareas)

1. Añade el repositorio con acceso de escritura (`add_repo` owner `Rubenji9`, repo `PrecioPagado`, access `push`) y clónalo como indique la herramienta.
2. `pnpm install --frozen-lockfile` (o `npm install` si no hay pnpm). El navegador para pruebas no hace falta.
3. Trabaja directamente sobre `main` actualizado (`git pull --rebase origin main`).

## Comprobaciones obligatorias antes de subir

Todas tienen que pasar. Si alguna falla y no se arregla con el propio cambio, no se sube nada: se deshace todo (`git checkout -- . && git clean -fd`) y se apunta en «Propuestas pendientes» del doc.

```
npx tsc --noEmit -p tsconfig.app.json
bash construir.sh > /tmp/build.log        # se para solo si esnormal.json no cumple
python3 scripts/comprobar_web.py          # tiene que acabar en «✓ Todo en orden»
```

Después: `git add -A`, un commit por tarea con un mensaje que diga qué se añade, `git pull --rebase origin main` (si cambia algo, se vuelve a construir y comprobar) y `git push origin main`.
El push a `main` lanza el flujo «Publicar en preciopagado.es», que comprueba otra vez y publica. A los 10 minutos, abre la página nueva con WebFetch para confirmar que está publicada.

## Tarea 1 · Preguntas «¿Es normal…?» nuevas (día 2 de cada mes)

Objetivo: hasta 5 páginas nuevas en `src/data/esnormal.json` para trabajos con muchas búsquedas.

1. Lista los trabajos que aún no tienen pregunta y que tienen lo habitual calculado con 5 o más precios comparables:
   ```
   ;(globalThis as any).location = { protocol: 'http:', hostname: 'build', hash: '', pathname: '/', search: '' }
   const { SECTORES } = await import('./src/lib/datos.ts'); const { fichas } = await import('./src/lib/catalogo.ts')
   const E = await import('./src/lib/esnormal.ts'); const ya = new Set(E.preguntas().map(e => e.sector + '/' + e.k))
   for (const s of SECTORES) for (const f of fichas(s.k)) if (!ya.has(s.k + '/' + f.k) && f.habitual && !f.habitual.pocos && (f.a.s?.n ?? 0) >= 5) console.log(s.k + '/' + f.k, f.nombre, f.total)
   ```
   (guárdalo en un .mts fuera de la carpeta y ejecútalo con `npx --yes tsx` desde la raíz del repo).
2. Con WebSearch, mira cómo pregunta la gente en España por el precio de cada candidato y elige como mucho 5: los que más se buscan después de pagar. Si un trabajo cobra por hora, por mes o por año, ponlo en la pregunta («al mes», «al año», «la hora»).
3. Escribe cada entrada siguiendo el formato de las que ya hay, con `"auto": "AAAA-MM-DD"` (la fecha de hoy):
   - `slug` corto en minúsculas con guiones; `pregunta` que empiece por «¿Es normal»; `corta`: qué trabajo es, en una frase.
   - `normal`: 2 a 4 motivos por los que es normal que salga más caro. `alarma`: 3 a 5 señales de que han cobrado de más. `faq`: 2 o 3 preguntas con su respuesta. `claves`: 3 a 6 búsquedas en minúsculas.
   - Ningún precio ni importe: los calcula la web. Sin números en la pregunta ni en las listas.
   - Hechos legales solo si ya están en `src/data/guias.json` (derechos del sector) o si los compruebas abriendo la fuente oficial (BOE, ministerio, comunidad). Ante la duda, no lo pongas.
   - No nombres negocios pequeños. Nunca «estafa», «timo» ni «robo»: se dice «cobrar de más». No inventes personas ni casos.
   - Lenguaje sencillo, frases cortas, en español de España.
4. Comprobaciones, commit «Preguntas «¿Es normal…?» automáticas de <mes>: …», push.
5. Apunta en el doc una fila por página publicada (fecha, «Preguntas nuevas», la pregunta, el enlace `https://preciopagado.es/es-normal/<slug>`, el commit). Los candidatos que no hayas publicado porque tienen pocos datos o poca búsqueda, en «Propuestas pendientes».

## Tarea 2 · Datos oficiales (cada miércoles)

Objetivo: que los precios oficiales de la web estén al día y salir los primeros con un dato nuevo.

1. Busca con WebSearch novedades de la última semana sobre precios de nuestros sectores (los de `src/lib/datos.ts`): aranceles y tasas en el BOE o en boletines autonómicos, tarifas oficiales (ITV, notarios, registradores, tasas DGT, agua de un ayuntamiento, hospitales veterinarios de universidades públicas…), notas de OCU, FACUA o consumo, y noticias.
2. Se publica solo lo que cumple TODO esto:
   - La fuente es un organismo público (BOE, boletín oficial, web de un ministerio, comunidad, ayuntamiento o universidad pública) y has abierto el documento con WebFetch para leer el precio tú mismo.
   - Es un trabajo que ya existe en `src/lib/fuentes.ts` (no se crean trabajos ni sectores nuevos).
   - Es un precio para cualquier persona, no un caso concreto.
   Se añade como fila en `src/data/<sector>.json` (en talleres, `src/data/precios.json`, que va compacto: guárdalo con `separators=(',',':')`), copiando el formato de una fila oficial que ya exista (por ejemplo `TRA021` en `tramites.json`): `g` «sin», `tp` «tarifa», `fu` con el organismo y la fecha, `u` con el enlace al documento oficial, `f` con el mes. Si sustituye a un precio oficial anterior del mismo trabajo y la misma fuente, cambia esa fila en lugar de añadir otra.
3. Todo lo demás (noticias, OCU, FACUA, foros, reclamaciones, precios de empresas, trabajos que no tenemos) NO se publica: se apunta en «Propuestas pendientes» con el enlace y una línea de qué aporta.
4. Precio de los carburantes (siempre, cada miércoles): actualiza `src/data/combustible.json`, que usa la calculadora «¿Cuánto te cuesta el coche al año?».
   - Solo vale un dato oficial: el precio medio en España de la gasolina 95 y del gasóleo A del Geoportal de Gasolineras del Ministerio para la Transición Ecológica (o su servicio de datos en sedeaplicaciones.minetur.gob.es), o el Boletín Petrolero de la Comisión Europea. Si solo lo encuentras en una noticia, vale si la noticia dice de forma expresa que el dato es del Geoportal o del Boletín Petrolero, y en `fuente` lo pones así: «Geoportal de Gasolineras del Ministerio (vía Medio)».
   - Campos: `gasolina` y `diesel` en euros por litro con 3 decimales, `fecha` (AAAA-MM-DD del dato, no de hoy), `fuente` y `u` (el enlace que has abierto).
   - Antes de guardar: los dos precios entre 0,9 y 2,6 €; ninguno cambia más de un 15 % respecto al valor anterior (si cambia más, no lo guardes: apúntalo en propuestas para revisarlo); la fecha es de los últimos 14 días.
   - Si no encuentras un dato oficial de los últimos 14 días, no lo toques.
5. Comprobaciones, commit «Datos oficiales: …», push, y una fila por cambio en el registro del doc.
6. Si no hay nada nuevo, no se sube nada y no se apunta nada.

## Al terminar (las dos tareas)

Envía a Bernu un mensaje corto (SendUserMessage si existe): qué se ha publicado con sus enlaces, qué queda en propuestas y el enlace al doc. Máximo 6 líneas. Si no se ha publicado nada, dilo en una línea.
