// Fabrica un Reel de Precio Pagado y lo manda a publicar.
//   node hacer.mjs                      → pide el guion al servidor (turno 0), hace el vídeo y lo publica
//   node hacer.mjs --turno 1            → segundo vídeo del día (solo si el servidor tiene 2 o más al día)
//   node hacer.mjs --guion g.json       → usa un guion local (para pruebas)
//   node hacer.mjs --sin-publicar       → hace el vídeo y no lo sube
// Variables: PP_URL (https://europe-west1-preciopagado-bc090.cloudfunctions.net), PP_CLAVE (clave de vídeos),
//            PP_WEB (https://preciopagado.es). Voz: ver voz.py (Chirp 3 HD de Google con respaldo a Edge).
//   node hacer.mjs --voz es-ES-Chirp3-HD-Puck → prueba otra voz
import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { youtubeListo, subirYoutube, interactuarYoutube } from './youtube.mjs'
import { xListo, publicarX, textoX } from './x.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const tiene = k => process.argv.includes(k)
const URLF = process.env.PP_URL || 'https://europe-west1-preciopagado-bc090.cloudfunctions.net'
const CLAVE = process.env.PP_CLAVE || ''
const WEB = process.env.PP_WEB || 'https://preciopagado.es'
const FPS = 30
const TMP = join(AQUI, 'salida'); mkdirSync(TMP, { recursive: true })
const log = (...x) => console.log(new Date().toISOString().slice(11, 19), ...x)

// Duración mínima de cada tipo de escena (s): lo que tardan sus animaciones en leerse
const MIN = { gancho: 1.8, precio: 2.6, rango: 3.6, comparar: 3.2, veredicto: 1.8, lista: 3.4, movil: 4.6, factura: 3.6, cierre: 2.6,
  // estilo 2
  pregunta: 2.2, opciones: 5.4, cifra: 2.6, nube: 4.6, presupuesto: 4.8, sello: 1.8, duelo: 5.2, cta: 3.2, puntos: 3.6 }
const minDe = e => e.tipo === 'escalera' ? 0.5 + (e.items?.length || 3) * 0.75 + 1.3 : (MIN[e.tipo] || 3)

async function pedirGuion() {
  if (arg('--guion')) return JSON.parse(readFileSync(arg('--guion'), 'utf8'))
  const r = await fetch(`${URLF}/guionVideo`, { method: 'POST', headers: { 'x-clave': CLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify({ turno: Number(arg('--turno', 0)), aMano: process.env.PP_A_MANO === '1' }) })
  if (r.status === 204) { log('Hoy no toca vídeo en este turno (ya está hecho, no toca hoy o llega fuera de su hora).'); process.exit(0) }
  if (!r.ok) throw new Error(`guionVideo ${r.status}: ${await r.text()}`)
  return r.json()
}

function voz(escenas) {
  writeFileSync(join(TMP, 'voz.json'), JSON.stringify(escenas.map((e, i) => ({ i, texto: e.voz || '', tono: e.tono || '' }))))
  try {
    const py = existsSync(join(AQUI, '.venv/bin/python')) ? join(AQUI, '.venv/bin/python') : 'python3'
    return JSON.parse(execFileSync(py, [join(AQUI, 'voz.py'), join(TMP, 'voz.json'), TMP, ...(arg('--voz') ? [arg('--voz')] : [])], { encoding: 'utf8', maxBuffer: 1e7, stdio: ['ignore', 'pipe', 'inherit'] }))
  } catch (e) { log('Sin voz (sigue sin ella):', String(e.message).split('\n')[0]); return null }
}

// Captura de la web en un móvil para las escenas "movil"
async function capturas(navegador, escenas) {
  for (const e of escenas.filter(x => x.tipo === 'movil' && x.ruta)) {
    try {
      const p = await navegador.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
      await p.goto(WEB + e.ruta, { waitUntil: 'networkidle', timeout: 40000 })
      await p.getByRole('button', { name: /rechazar/i }).first().click({ timeout: 3000 }).catch(() => {})
      await p.waitForTimeout(1500)
      const b = await p.screenshot({ type: 'jpeg', quality: 85, fullPage: true, clip: { x: 0, y: 0, width: 390, height: 2000 } }).catch(() => p.screenshot({ type: 'jpeg', quality: 85 }))
      e.img = `data:image/jpeg;base64,${b.toString('base64')}`
      await p.close()
    } catch (err) { log('No se pudo capturar', e.ruta, err.message) }
  }
  // Si no hay captura, la escena pasa a ser texto (mejor que un móvil en blanco)
  for (const e of escenas) if (e.tipo === 'movil' && !e.img) { e.tipo = 'gancho'; e.texto = e.texto || 'preciopagado.es' }
}

// Efectos de sonido sintetizados con ffmpeg (una vez por ejecución)
const SONIDOS = {
  tic: "aevalsrc='0.6*sin(2*PI*1800*t)*exp(-90*t)':s=44100:d=0.08",
  pop: "aevalsrc='0.55*sin(2*PI*(380+2600*t)*t)*exp(-28*t)':s=44100:d=0.14",
  ding: "aevalsrc='0.35*(sin(2*PI*1318.5*t)+0.6*sin(2*PI*1975.5*t)+0.3*sin(2*PI*2637*t))*exp(-5*t)':s=44100:d=0.9",
  golpe: "aevalsrc='0.9*sin(2*PI*(110-70*t)*t)*exp(-11*t)+0.25*(random(0)*2-1)*exp(-40*t)':s=44100:d=0.45",
  rueda: "aevalsrc='0.35*sin(2*PI*2400*t)*exp(-180*mod(t,0.055))*(1-t)':s=44100:d=1.0",
  raya: "aevalsrc='0.22*(random(0)*2-1)*(0.6+0.4*sin(2*PI*14*t))*exp(-1.5*t)':s=44100:d=0.5",
  whoosh: "anoisesrc=c=pink:a=0.5:r=44100:d=0.4",
}
const hechos = {}
function sonido(s) {
  if (hechos[s] !== undefined) return hechos[s]
  if (!SONIDOS[s]) return (hechos[s] = null)
  const ruta = join(TMP, `sfx-${s}.wav`)
  const extra = s === 'whoosh' ? ['-af', 'highpass=f=500,lowpass=f=5000,afade=t=in:d=0.2:curve=exp,afade=t=out:st=0.2:d=0.2,volume=0.5'] : s === 'raya' ? ['-af', 'bandpass=f=3200:w=1800'] : []
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', SONIDOS[s], ...extra, '-ac', '2', ruta]); return (hechos[s] = ruta) } catch (e) { log('Sin efecto', s, e.message.split('\n')[0]); return (hechos[s] = null) }
}

async function main() {
  const guion = await pedirGuion()
  if ((guion.estilo || 1) >= 2 && guion.escenas.every(e => e.tipo === 'plano') && process.env.PP_ESTILO !== '2') guion.estilo = 3
  const id = guion.id || `prueba-${Date.now()}`
  log('Guion', id, guion.tipo || '', '·', guion.escenas.map(e => e.tipo).join(' → '))

  // 1) Voz y tiempos de cada escena
  const v = tiene('--sin-voz') ? null : voz(guion.escenas)
  let t = 0.1
  const palabras = []
  guion.escenas.forEach((e, i) => {
    const habla = v?.[i]?.dur || (e.voz ? e.voz.replace(/\[pausa(?: larga)?\]/gi, ' ').split(/\s+/).filter(Boolean).length / 2.7 : 0)
    e.ini = t; e.fin = t + Math.max(minDe(e), habla + (guion.estilo >= 3 ? 0.18 : 0.3))
    if (v?.[i]) { e.audio = v[i].audio; v[i].palabras.forEach(p => palabras.push({ t: p.t, ini: e.ini + 0.15 + p.ini, fin: e.ini + 0.15 + p.fin })) }
    else if (e.voz) { // sin voz: subtítulos repartidos en el tiempo de la escena
      const ws = e.voz.replace(/\[pausa(?: larga)?\]/gi, ' ').split(/\s+/).filter(Boolean), paso = (habla || 1) / ws.length
      ws.forEach((w, j) => palabras.push({ t: w, ini: e.ini + 0.15 + j * paso, fin: e.ini + 0.15 + (j + 1) * paso }))
    }
    t = e.fin
  })
  const total = t + 0.2
  log(`Duración ${total.toFixed(1)} s ·`, guion.escenas.map(e => `${e.tipo} ${e.ini.toFixed(1)}`).join(' | '))

  // 2) Fotogramas
  // (--enable-unsafe-swiftshader: WebGL por CPU para los mundos 3D, que en GitHub no hay tarjeta gráfica)
  const GL = { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }
  const navegador = await chromium.launch(process.env.PP_CHROME ? { channel: process.env.PP_CHROME, ...GL } : GL).catch(e => { log('Sin el Chrome del sistema, uso el de Playwright:', e.message.split('\n')[0]); return chromium.launch(GL) })
  await capturas(navegador, guion.escenas)
  const pag = await navegador.newPage({ viewport: { width: 1080, height: 1920 } })
  await pag.goto(pathToFileURL(join(AQUI, 'plantilla.html')).href)
  await pag.evaluate(g => window.preparar(g), { escenas: guion.escenas, palabras, numero: guion.numero || null, serie: guion.serie || null, estilo: guion.estilo || 1 })
  const efectos = await pag.evaluate(() => window.sonidos ? window.sonidos() : [])
  // Qué mundo 3D ha salido (se guarda con el vídeo para que el director aprenda qué decorados funcionan)
  const mundo = await pag.evaluate(() => document.body.classList.contains('mundo') ? `${window.MUNDO.principal(window.MUNDO._R().g)}-${window.MUNDO._R().clima.luz}` : '')
  log(mundo ? `Mundo 3D: ${mundo}` : 'Sin mundo 3D (diorama de capas)')
  await pag.evaluate(() => document.fonts.ready)
  await pag.waitForTimeout(400)
  if (arg('--fotos') || tiene('--revision')) { // revisión rápida: unos fotogramas sueltos en vez del vídeo (--revision: uno por escena, ya animada)
    const ts = tiene('--revision') ? guion.escenas.map(e => +(e.ini + (e.fin - e.ini) * 0.82).toFixed(2)) : arg('--fotos').split(',').map(Number)
    for (const x of ts) { await pag.evaluate(v => window.pintar(v), x); await pag.screenshot({ path: join(TMP, `${id}-${x}.jpg`), type: 'jpeg', quality: 80 }) }
    await navegador.close(); log('Fotos en', TMP); return
  }
  const mudo = join(TMP, `${id}-mudo.mp4`)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), mudo], { stdio: ['pipe', 'inherit', 'inherit'] })
  const n = Math.ceil(total * FPS)
  for (let f = 0; f < n; f++) {
    await pag.evaluate(x => window.pintar(x), f / FPS)
    const img = await pag.screenshot({ type: 'jpeg', quality: 92 })
    if (!ff.stdin.write(img)) await new Promise(r => ff.stdin.once('drain', r))
    if (f % 150 === 0) log(`fotograma ${f}/${n}`)
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r))
  await navegador.close()

  // 3) Audio: voces en su sitio + música de fondo si hay alguna en musica/
  const final = join(TMP, `${id}.mp4`)
  const voces = guion.escenas.map((e, i) => e.audio ? { ruta: e.audio, ms: Math.round((e.ini + 0.15) * 1000) } : null).filter(Boolean)
  const musicas = existsSync(join(AQUI, 'musica')) ? readdirSync(join(AQUI, 'musica')).filter(x => /\.(mp3|m4a|wav)$/i.test(x)) : []
  // La música de la serie (musica.py hace una pista por tipo de serie); si no, una distinta cada día
  const PISTA = { 'Historias': 'curiosidad', 'El concurso': 'concurso', 'El juicio de Paco': 'juicio', 'Paco de viaje': 'curiosidad', 'La máquina del tiempo': 'curiosidad', 'Rayos X': 'datos', 'El ascensor de precios': 'datos', 'Paco hace cuentas': 'datos' }
  const propia = musicas.find(x => x.startsWith(`${PISTA[guion.serie] || 'datos'}.`))
  const musica = propia ? join(AQUI, 'musica', propia) : musicas.length ? join(AQUI, 'musica', musicas[Math.floor(Date.now() / 864e5) % musicas.length]) : null
  if (!voces.length && !musica && !efectos.length) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mudo, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'copy', '-c:a', 'aac', '-movflags', '+faststart', final])
  else {
    const ins = ['-i', mudo], filtros = [], mezcla = []
    voces.forEach((x, i) => { ins.push('-i', x.ruta); filtros.push(`[${i + 1}:a]adelay=${x.ms}|${x.ms},aresample=44100,aformat=channel_layouts=stereo[v${i}]`) })
    // La música suena más alta cuando nadie habla y baja sola debajo de la voz (compresión con la voz como llave)
    if (voces.length) { filtros.push(`${voces.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voces.length}:normalize=0${musica ? ',asplit=2[voz][llave]' : '[voz]'}`); mezcla.push('[voz]') }
    if (musica) {
      ins.push('-stream_loop', '-1', '-i', musica); const k = voces.length + 1
      filtros.push(`[${k}:a]volume=${voces.length ? 0.3 : 0.5},afade=t=in:d=0.4,afade=t=out:st=${(total - 1.2).toFixed(2)}:d=1.2,aresample=44100,aformat=channel_layouts=stereo[mu0]`)
      if (voces.length) { filtros.push('[mu0][llave]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=350:makeup=1[mu]') } else filtros.push('[mu0]anull[mu]')
      mezcla.push('[mu]')
    }
    // Efectos: un «whoosh» en cada cambio de escena (ruido filtrado que barre, generado aquí: sin derechos)
    const cambios = guion.escenas.slice(1).map(e => Math.max(0, Math.round((e.ini - 0.12) * 1000)))
    if (cambios.length && !tiene('--sin-efectos')) {
      const k = ins.filter(x => x === '-i').length
      ins.push('-f', 'lavfi', '-t', '0.35', '-i', 'anoisesrc=c=pink:a=0.5:r=44100')
      filtros.push(`[${k}:a]highpass=f=500,lowpass=f=5000,afade=t=in:d=0.18:curve=exp,afade=t=out:st=0.18:d=0.17,volume=0.22,asplit=${cambios.length}${cambios.map((_, i) => `[w${i}]`).join('')}`)
      cambios.forEach((ms, i) => { filtros.push(`[w${i}]adelay=${ms}|${ms}[wd${i}]`); mezcla.push(`[wd${i}]`) })
    }
    // Efectos del estilo 2 (tic de la cuenta atrás, ding al acertar, golpe del sello…), sintetizados aquí: sin derechos
    if (efectos.length && !tiene('--sin-efectos')) {
      for (const x of efectos) {
        const ruta = sonido(x.s); if (!ruta) continue
        const k = ins.filter(y => y === '-i').length, ms = Math.max(0, Math.round(x.t * 1000))
        ins.push('-i', ruta); filtros.push(`[${k}:a]aresample=44100,aformat=channel_layouts=stereo,volume=${(x.vol ?? 1).toFixed(2)},adelay=${ms}|${ms}[s${k}]`); mezcla.push(`[s${k}]`)
      }
    }
    // Base de silencio de toda la duración: fija los tiempos de la mezcla (sin ella, al acabarse los efectos
    // cortos, ffmpeg pierde las marcas de tiempo y no termina nunca)
    const kb = ins.filter(y => y === '-i').length
    ins.push('-f', 'lavfi', '-t', total.toFixed(2), '-i', 'anullsrc=r=44100:cl=stereo'); mezcla.unshift(`[${kb}:a]`)
    filtros.push(`${mezcla.join('')}amix=inputs=${mezcla.length}:normalize=0:duration=first,aresample=async=1,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]`)  // volumen de redes: igual en todos los vídeos
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins, '-filter_complex', filtros.join(';'), '-map', '0:v', '-map', '[a]', '-t', total.toFixed(2), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', final])
  }
  log('Vídeo listo:', final)

  // 4) Publicar
  if (tiene('--sin-publicar')) { log('Sin publicar (--sin-publicar).'); return }
  // Firebase lanza el vídeo 10 minutos antes de su hora para que esté hecho a tiempo: aquí espera a la hora exacta
  // (como mucho 20 minutos; si va tarde, publica ya)
  const espera = Number(process.env.PP_PUBLICAR_A || 0) - Date.now()
  if (espera > 0 && espera < 20 * 60e3) { log(`Listo antes de hora: espero ${Math.round(espera / 1000)} s para publicar a su hora`); await new Promise(r => setTimeout(r, espera)) }
  let fallos = 0, ytId = '', xId = ''
  // YouTube Shorts (si están los permisos del canal)
  if (youtubeListo() && !tiene('--sin-youtube')) {
    try {
      const gancho = (guion.escenas.find(e => ['gancho', 'pregunta', 'escena', 'plano'].includes(e.tipo) && String(e.texto || '').trim())?.texto || String(guion.caption || '').split(/[.?!]\s/)[0] || 'Precio Pagado').replace(/\*/g, '').trim()
      const cuerpo = String(guion.caption || '').replace(/\n\n#.*$/s, '').trim()
      const tags = [...String(guion.caption || '').matchAll(/#([\p{L}\d]+)/gu)].map(m => m[1])
      const yt = await subirYoutube(final, { titulo: `${gancho.slice(0, 85)} #Shorts`, descripcion: `${cuerpo}\n\n👉 Comprueba tu presupuesto gratis: https://preciopagado.es\n\n${tags.map(t => '#' + t).join(' ')}`, etiquetas: [...tags, 'precios', 'ahorro'] })
      ytId = yt.id
      log('YouTube:', yt.url, yt.privado === 'private' ? '(privado: hasta que aprueben la auditoría de la API)' : '')
      // Like del canal y primer comentario (si falla, no pasa nada: el vídeo ya está subido)
      if (yt.privado !== 'private') try { const x = await interactuarYoutube(yt.id); log('YouTube: like', x.like ? 'sí' : 'no', '· comentario', x.comentario ? 'sí' : 'no', x.aviso ? `(${x.aviso})` : '') } catch (e) { log('YouTube: sin like ni comentario:', e.message) }
    } catch (e) { fallos++; console.error(e.message) }
  }
  // X (Twitter): el mismo vídeo con un texto corto y sin enlaces
  if (xListo() && !tiene('--sin-x')) {
    try { const x = await publicarX(final, textoX(guion)); xId = x.id; log('X:', x.url) } catch (e) { fallos++; console.error(e.message) }
  }
  if (!CLAVE) { log('Sin PP_CLAVE: no se publica en Instagram.'); if (fallos) process.exit(1); return }
  // Portada: el momento con la cifra ya animada (ticket, barra, comparación o veredicto)
  // (estilo 2: la cifra ya girada, el sello estampado, el duelo resuelto o el presupuesto marcado)
  const PORTADA = { cifra: 2.0, sello: 1.0, duelo: 4.8, presupuesto: 3.8, opciones: 4.4, escalera: 3.5 }
  // (series de Paco: el plano marcado como portada, cuando ya ha pasado lo principal: el sello, el mazo, la ruta…)
  const marcada = guion.escenas.find(e => e.portada && e.fin != null) || guion.escenas.find(e => e.tipo === 'plano' && e.tablero && e.fin != null)
  const ep = guion.escenas.find(e => PORTADA[e.tipo] != null) || guion.escenas.find(e => ['precio', 'rango', 'comparar', 'veredicto', 'factura'].includes(e.tipo))
  const portada = marcada ? Math.round((marcada.ini + (marcada.fin - marcada.ini) * 0.7) * 1000) : ep ? Math.round(Math.min(ep.fin - 0.3, ep.ini + (PORTADA[ep.tipo] ?? 2.2)) * 1000) : 1500
  const r = await fetch(`${URLF}/publicarVideo?id=${encodeURIComponent(id)}&portada=${portada}${mundo ? `&mundo=${mundo}` : ''}${ytId ? `&yt=${ytId}` : ''}${xId ? `&x=${xId}` : ''}${xListo() ? '' : '&sinx=1'}`, { method: 'POST', headers: { 'x-clave': CLAVE, 'Content-Type': 'video/mp4' }, body: readFileSync(final) })
  const txt = await r.text()
  if (!r.ok) { fallos++; console.error(`publicarVideo ${r.status}: ${txt}`) } else log('Publicado:', txt)
  if (fallos) process.exit(1)
}

main().catch(e => { console.error(e); process.exit(1) })
