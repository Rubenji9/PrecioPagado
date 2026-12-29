// Vídeos diarios para Instagram: elegir el tema del día, calcular las cifras y escribir el guion.
// Las cifras las calcula siempre el código; la IA solo escribe el texto (y se comprueba que no invente números).
import { readFileSync } from 'node:fs'
const DATOS = JSON.parse(readFileSync(new URL('./videos.json', import.meta.url)))
import { SITUACIONES, momentosDe, NORMA_GIRO, luzDe } from './historias.js'

export const eurV = v => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export function estad(vs) {
  const o = vs.filter(v => v > 0).sort((a, b) => a - b), n = o.length
  if (!n) return null
  const pc = k => o[Math.min(n - 1, Math.max(0, Math.round(k * (n - 1))))]
  return { n, min: o[0], p25: pc(0.25), med: pc(0.5), p75: pc(0.75), max: o[n - 1], vs: o }
}

// Precios por trabajo: los de la web + los publicados en Firestore
function porTrabajo(publicados) {
  const m = new Map()
  const add = (s, k, p, x = '', pg = false) => { const c = `${s}/${k}`; if (!m.has(c)) m.set(c, { s, k, vs: [], xs: [], pg: 0 }); const e = m.get(c); e.vs.push(p); e.xs.push(x); if (pg) e.pg++ }
  for (const d of DATOS) add(d.s, d.k, d.p, d.x, d.pg)
  for (const p of publicados) if (p.sector && p.clave && p.precio > 0) add(p.sector, p.clave, p.precio, p.tipoTaller || '', true)
  return m
}

// Temporada: qué apetece contar cada mes
const TEMPORADA = {
  0: [['climatizacion', 'revision_caldera', 'En pleno invierno, la caldera'], ['talleres', 'bateria', 'Con el frío fallan las baterías']],
  1: [['climatizacion', 'mantenimiento_caldera', 'Antes de que acabe el frío'], ['talleres', 'neumaticos', 'Ruedas para el invierno']],
  2: [['talleres', 'itv', 'La ITV de primavera'], ['reformas', 'pintar_piso', 'Pintar la casa en primavera']],
  3: [['talleres', 'aire', 'Antes del calor, el aire del coche'], ['reformas', 'pintar_piso', 'Pintar la casa en primavera']],
  4: [['climatizacion', 'split_instalado', 'Instalar aire antes del verano'], ['talleres', 'aire', 'Recargar el aire del coche']],
  5: [['climatizacion', 'split_instalado', 'Primer calor del año'], ['peluqueria_canina', 'corte_mediano', 'Pelar al perro para el verano']],
  6: [['climatizacion', 'split_instalado', 'Ola de calor'], ['talleres', 'neumaticos', 'Antes de salir de vacaciones']],
  7: [['talleres', 'aceite', 'Revisión antes del viaje'], ['peluqueria_canina', 'corte_mediano', 'Agosto y el perro con calor']],
  8: [['mudanzas', 'local', 'Septiembre, mes de mudanzas'], ['autoescuelas', 'carnet', 'Vuelta al cole… y a la autoescuela']],
  9: [['climatizacion', 'revision_caldera', 'Antes de encender la calefacción'], ['mudanzas', 'local', 'Mudanzas de otoño']],
  10: [['funerarias', 'incineracion', 'Todos los Santos'], ['climatizacion', 'revision_caldera', 'Primeros fríos']],
  11: [['talleres', 'bateria', 'Diciembre y el coche no arranca'], ['cerrajeros', 'apertura', 'Te dejas las llaves dentro en Navidad']],
}
// Comparaciones que tienen sentido
const PARES = [
  ['cerrajeros', 'apertura', 'apertura_urgencia', 'Abrir una puerta', 'Abrir de urgencia'],
  ['hogar', 'hora', 'urgencia', 'Fontanero normal', 'Fontanero de urgencia'],
  ['funerarias', 'entierro', 'incineracion', 'Entierro', 'Incineración'],
  ['dentistas', 'implante', 'implante_corona', 'Solo el implante', 'Implante con corona'],
]
// Funciones de la web (rota entre ellas)
const FUNCIONES = [
  { id: 'comprobar', titulo: 'Comprueba un presupuesto en 10 segundos', ruta: '/comprobar', puntos: ['Escribe el trabajo y el precio', 'Lo comparamos con lo que paga la gente', 'Te decimos si es normal o caro'] },
  { id: 'tapar', titulo: 'Tu factura, sin tus datos', factura: true, puntos: ['Sube una foto o el PDF', 'Tapamos nombre, DNI y negocio', 'Solo se publica el trabajo y el precio'] },
  { id: 'alertas', titulo: 'Te avisamos si alguien paga menos', ruta: '/comprobar', puntos: ['Pon el trabajo y tu precio', 'Elige cuánto quieres pagar', 'Te escribimos cuando alguien lo pague'] },
  { id: 'votar', titulo: 'Tú decides lo siguiente', ruta: '/lo-que-viene', puntos: ['El banco, la comunidad, reclamar…', 'Vota lo que quieres comparar', 'Lo construimos en ese orden'] },
  { id: 'misfacturas', titulo: 'Mira a cuánta gente ayudas', ruta: '/mis-facturas', puntos: ['Sube tu factura', 'Se publica sin tus datos', 'Ves cuánta gente compara con tu precio'] },
]

// Elige el tema del día. historial: [{tipo, clave, creado(ms)}] de los últimos vídeos (más reciente primero)
export function elegirTema(o) { return elegirTemas(o)[0] ?? null }
// Series: cada tipo de vídeo pertenece a una serie con su propio número de episodio
export const serieDe = tipo => ({ adivina: '¿Caro o barato?', quiz: '¿Qué es más caro?', ranking: 'Top precios', provincia: '¿Dónde se paga más?', consejos: 'Antes de pagar', factura: 'Factura real', trio: 'La barata, la normal y la cara', esnormal: '¿Es normal?', calculadora: 'Calculadora', reclamar: '¿Puedes reclamar?', historia: 'Historias', anuncio: 'Lo que anuncian y lo que se paga', antes: 'Antes y ahora' })[tipo] || '¿Cuánto cuesta?'
// Series nuevas (dic. 2026): se prueban siempre en dos de los seis turnos, y en el resto entran con su peso normal
export const SERIES_NUEVAS = ['factura', 'trio', 'anuncio', 'antes', 'esnormal', 'calculadora', 'reclamar', 'historia']
const provinciaDe = l => { const x = String(l || '').split(',').pop().trim(); return /^(no consta|españa|)$/i.test(x) ? '' : x }
// Generador pseudoaleatorio con semilla (cada día y turno sale una muestra distinta, pero repetible)
const azar = semilla => () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648 }

export function elegirTemas({ publicados, recientes, historial, nombres, sectores, provincias, ahora = new Date(), slot = 0, rendimiento = {}, pesoSectores = {}, esnormal = [], calculadoras = [], reclamar = [], gustoH = {} }) {
  const trab = porTrabajo(publicados)
  const nombre = (s, k) => nombres?.[s]?.[k] || k
  const usado = c => historial.findIndex(h => h.clave === c) // -1 si no
  const recienteTipo = t => { const i = historial.findIndex(h => h.tipo === t); return i < 0 ? 999 : i }
  const lugar = l => String(l || '').split(/[,(]/)[0].trim()
  const opciones = []

  // 1) Precios de verdad publicados en las últimas 48 h
  for (const p of recientes) {
    const e = trab.get(`${p.sector}/${p.clave}`); const st = e && estad(e.vs)
    if (!st || st.n < 5 || usado(`hoy:${p.id}`) >= 0) continue
    opciones.push({ tipo: 'hoy', clave: `hoy:${p.id}`, peso: 6, s: p.sector, k: p.clave, nombre: nombre(p.sector, p.clave), precio: p.precio, lugar: provincias?.[p.provincia]?.nombre || '', cuando: MESES[+p.mes - 1] ? `${MESES[+p.mes - 1]} ${p.anio || ''}`.trim() : '', st })
  }
  // 2) Rango y extremos de trabajos con suficientes precios
  for (const [c, e] of trab) {
    const st = estad(e.vs); if (!st || st.n < 6) continue
    if (usado(`rango:${c}`) < 0 || usado(`rango:${c}`) > 40) opciones.push({ tipo: 'rango', clave: `rango:${c}`, peso: 2, s: e.s, k: e.k, nombre: nombre(e.s, e.k), sector: sectores?.[e.s] || e.s, st, pagados: e.pg })
    if (st.n >= 8 && st.max / st.min >= 2.5 && st.max / st.min <= 6 && (usado(`extremos:${c}`) < 0 || usado(`extremos:${c}`) > 40)) opciones.push({ tipo: 'extremos', clave: `extremos:${c}`, peso: 2, s: e.s, k: e.k, nombre: nombre(e.s, e.k), st, veces: Math.round(st.max / st.min * 10) / 10 })
    // Talleres: oficial vs independiente
    if (e.s === 'talleres') {
      const of = estad(e.vs.filter((_, i) => e.xs[i] === 'oficial')), ind = estad(e.vs.filter((_, i) => e.xs[i] === 'independiente'))
      if (of && ind && of.n >= 3 && ind.n >= 3 && of.med > ind.med * 1.2 && usado(`comparar:${c}`) < 0) opciones.push({ tipo: 'comparar', clave: `comparar:${c}`, peso: 3, nombre: nombre(e.s, e.k), a: { t: 'Taller oficial', v: of.med, n: of.n }, b: { t: 'Taller independiente', v: ind.med, n: ind.n } })
    }
    // Universitaria vs privada (dentistas, veterinarios)
    if (['dentistas', 'veterinarios'].includes(e.s)) {
      const uni = estad(e.vs.filter((_, i) => e.xs[i] === 'universitaria')), pri = estad(e.vs.filter((_, i) => !e.xs[i]))
      if (uni && pri && uni.n >= 3 && pri.n >= 3 && pri.med > uni.med * 1.15 && usado(`comparar:${c}`) < 0) opciones.push({ tipo: 'comparar', clave: `comparar:${c}`, peso: 3, nombre: nombre(e.s, e.k), a: { t: e.s === 'dentistas' ? 'Clínica privada' : 'Clínica privada', v: pri.med, n: pri.n }, b: { t: e.s === 'dentistas' ? 'Clínica universitaria' : 'Hospital universitario', v: uni.med, n: uni.n } })
    }
  }
  for (const [s, k1, k2, t1, t2] of PARES) {
    const a = trab.get(`${s}/${k1}`), b = trab.get(`${s}/${k2}`), sa = a && estad(a.vs), sb = b && estad(b.vs)
    if (sa && sb && sa.n >= 3 && sb.n >= 3 && usado(`par:${s}/${k1}/${k2}`) < 0) opciones.push({ tipo: 'comparar', clave: `par:${s}/${k1}/${k2}`, peso: 3, nombre: sectores?.[s] || s, a: { t: t1, v: sa.med, n: sa.n }, b: { t: t2, v: sb.med, n: sb.n } })
  }
  // 3) Temporada
  for (const [s, k, gancho] of TEMPORADA[ahora.getMonth()] ?? []) {
    const e = trab.get(`${s}/${k}`), st = e && estad(e.vs), c = `temporada:${s}/${k}:${ahora.getFullYear()}-${ahora.getMonth()}`
    if (st && st.n >= 4 && usado(c) < 0) opciones.push({ tipo: 'temporada', clave: c, peso: 4, s, k, nombre: nombre(s, k), gancho, st })
  }
  // 4) Funciones de la web
  for (const f of FUNCIONES) { const i = usado(`funcion:${f.id}`); if (i < 0 || i > 60) opciones.push({ tipo: 'funcion', clave: `funcion:${f.id}`, peso: 2, ...f }) }

  // 5) Temas casi infinitos, siempre con cifras reales (lo usado en los últimos 80 vídeos no se repite)
  const rnd = azar(Math.floor(ahora.getTime() / 864e5) * 13 + slot * 7 + 1)
  const conN = [...trab].map(([c, e]) => ({ c, e, st: estad(e.vs), nombre: nombre(e.s, e.k) })).filter(x => x.st && x.st.n >= 3)
  const sectorDe = s => sectores?.[s] || s
  // ¿Caro o barato?: un precio real concreto (la serie diaria del primer turno)
  const porPrecio = DATOS.map((d, i) => ({ d, i })).filter(({ d }) => { const st = estad(trab.get(`${d.s}/${d.k}`)?.vs ?? []); return st && st.n >= 5 })
  for (let j = 0; j < 40 && porPrecio.length; j++) {
    const { d, i } = porPrecio[Math.floor(rnd() * porPrecio.length)], c = `adivina:${d.s}/${d.k}/${i}`
    if (usado(c) >= 0 || opciones.some(o => o.clave === c)) continue
    opciones.push({ tipo: 'adivina', clave: c, peso: slot === 0 ? 50 : 2, s: d.s, k: d.k, nombre: nombre(d.s, d.k), precio: d.p, pagado: d.pg, lugar: lugar(d.l), anio: d.a, st: estad(trab.get(`${d.s}/${d.k}`).vs) })
  }
  // ¿Qué es más caro?: dos trabajos de sectores distintos
  for (let j = 0; j < 40 && conN.length > 1; j++) {
    const a = conN[Math.floor(rnd() * conN.length)], b = conN[Math.floor(rnd() * conN.length)]
    if (a.e.s === b.e.s) continue
    const [x, y] = a.st.med >= b.st.med ? [a, b] : [b, a], veces = Math.round(x.st.med / y.st.med * 10) / 10
    const c = `quiz:${[a.c, b.c].sort().join('|')}`
    if (veces < 1.2 || veces > 8 || usado(c) >= 0 || opciones.some(o => o.clave === c)) continue
    opciones.push({ tipo: 'quiz', clave: c, peso: 3, a: { t: x.nombre, v: x.st.med, n: x.st.n, sector: sectorDe(x.e.s) }, b: { t: y.nombre, v: y.st.med, n: y.st.n, sector: sectorDe(y.e.s) }, veces })
  }
  // Top precios: lo más caro y lo más barato de cada sector
  const porSector = new Map()
  for (const x of conN) porSector.set(x.e.s, [...(porSector.get(x.e.s) ?? []), x])
  for (const [sec, xs] of porSector) {
    if (xs.length < 4) continue
    const orden = [...xs].sort((p, q) => q.st.med - p.st.med)
    // Escalera: 5 trabajos repartidos de lo más barato a lo más caro del sector (cuanto más salto, mejor) y los 5 más caros
    const sub = orden.length >= 5 ? [0, 0.25, 0.5, 0.75, 1].map(q => orden[Math.round(q * (orden.length - 1))]) : orden
    const escalera = [...new Map(sub.map(x => [x.c, x])).values()].reverse()
    for (const [modo, cinco] of [['escalera', escalera], ['caros', orden.slice(0, 5).reverse()]]) {
      const c = `ranking:${sec}:${modo}`
      if (cinco.length >= 3 && usado(c) < 0) opciones.push({ tipo: 'ranking', clave: c, peso: 2.5, modo, sector: sectorDe(sec), items: cinco.map(x => ({ t: x.nombre, v: x.st.med, n: x.st.n, c: x.c })) })
    }
  }
  // ¿Dónde se paga más?: el mismo trabajo en distintas provincias (con al menos 2 precios en cada una)
  for (const x of conN) {
    const pv = new Map()
    DATOS.filter(d => `${d.s}/${d.k}` === x.c).forEach(d => { const pr = provinciaDe(d.l); if (pr) pv.set(pr, [...(pv.get(pr) ?? []), d.p]) })
    const zonas = [...pv].filter(([, vs]) => vs.length >= 2).map(([t, vs]) => ({ t, v: estad(vs).med, n: vs.length })).sort((p, q) => q.v - p.v).slice(0, 3)
    const c = `provincia:${x.c}`
    if (zonas.length >= 2 && zonas[0].v > zonas[zonas.length - 1].v * 1.1 && usado(c) < 0) opciones.push({ tipo: 'provincia', clave: c, peso: 3, nombre: x.nombre, items: zonas, st: x.st })
  }
  // Antes de pagar: consejos prácticos con el rango real del trabajo
  for (const x of conN.filter(y => y.st.n >= 5)) { const c = `consejos:${x.c}`; if (usado(c) < 0) opciones.push({ tipo: 'consejos', clave: c, peso: 1.5, s: x.e.s, k: x.e.k, nombre: x.nombre, st: x.st }) }
  // ---------- Series nuevas ----------
  const nuevas = slot === 1 || slot === 3 ? 8 : 1
  const sitio = l => /no consta|españa/i.test(String(l || '')) ? '' : lugar(l)
  const filas = c => DATOS.map((d, i) => ({ d, i })).filter(({ d }) => `${d.s}/${d.k}` === c)
  // Factura real nº X: una factura pagada de verdad, con su desglose si lo hay, frente a lo que paga el resto
  const pagadas = DATOS.map((d, i) => ({ d, i })).filter(({ d }) => d.pg && (estad(trab.get(`${d.s}/${d.k}`)?.vs ?? [])?.n ?? 0) >= 6)
  for (let j = 0; j < 30 && pagadas.length; j++) {
    const { d, i } = pagadas[Math.floor(rnd() * pagadas.length)], c = `factura:${d.s}/${d.k}/${i}`
    if (usado(c) >= 0 || opciones.some(o => o.clave === c)) continue
    opciones.push({ tipo: 'factura', clave: c, peso: 2.5 * nuevas, s: d.s, k: d.k, nombre: nombre(d.s, d.k), precio: d.p, lugar: sitio(d.l), anio: d.a, mo: d.mo, h: d.h, pz: d.pz, st: estad(trab.get(`${d.s}/${d.k}`).vs) })
  }
  for (const x of conN) {
    const fs = filas(x.c)
    // La barata, la normal y la cara: tres precios reales del mismo trabajo, cada uno con su sitio y su año
    if (fs.length >= 6) {
      const o = [...fs].sort((a, b) => a.d.p - b.d.p), med = estad(o.map(f => f.d.p)).med
      const normal = o.reduce((m, f) => Math.abs(f.d.p - med) < Math.abs(m.d.p - med) ? f : m, o[0])
      const tres = [o[0], normal, o[o.length - 1]], veces = Math.round(tres[2].d.p / Math.max(1, tres[0].d.p) * 10) / 10, c = `trio:${x.c}`
      if (veces >= 1.5 && veces <= 12 && new Set(tres.map(f => f.i)).size === 3 && usado(c) < 0)
        opciones.push({ tipo: 'trio', clave: c, peso: 2.5 * nuevas, nombre: x.nombre, st: x.st, veces, items: tres.map((f, k) => ({ t: ['La barata', 'La normal', 'La cara'][k], v: Math.round(f.d.p), lugar: sitio(f.d.l), anio: f.d.a, pagado: f.d.pg })) })
    }
    // Lo que anuncian y lo que se paga: tarifas publicadas frente a lo que cuenta la gente que lo pagó
    const tar = estad(fs.filter(f => f.d.gr === 'tarifa').map(f => f.d.p)), gen = estad(fs.filter(f => f.d.gr === 'gente').map(f => f.d.p))
    if (tar && gen && tar.n >= 3 && gen.n >= 3 && Math.abs(gen.med / tar.med - 1) >= 0.15 && usado(`anuncio:${x.c}`) < 0)
      opciones.push({ tipo: 'anuncio', clave: `anuncio:${x.c}`, peso: 2.5 * nuevas, nombre: x.nombre, st: x.st, tar, gen })
    // Antes y ahora: los precios de hasta 2021 frente a los de 2024 en adelante
    const viejo = estad(fs.filter(f => f.d.a && f.d.a <= 2021).map(f => f.d.p)), nuevo = estad(fs.filter(f => f.d.a && f.d.a >= 2024).map(f => f.d.p))
    if (viejo && nuevo && viejo.n >= 4 && nuevo.n >= 4 && nuevo.med / viejo.med >= 1.15 && usado(`antes:${x.c}`) < 0) {
      const desde = Math.min(...fs.filter(f => f.d.a && f.d.a <= 2021).map(f => f.d.a))
      opciones.push({ tipo: 'antes', clave: `antes:${x.c}`, peso: 2 * nuevas, nombre: x.nombre, st: x.st, viejo, nuevo, desde })
    }
  }
  // ¿Es normal?: la pregunta que se hace la gente después de pagar, con las mismas cifras que su página de la web
  for (const q of esnormal) {
    if (q.porHora || !(q.n >= 5) || !(q.med > 0)) continue
    const c = `esnormal:${q.s}/${q.k}`, i = usado(c)
    if (i < 0 || i > 80) opciones.push({ tipo: 'esnormal', clave: c, peso: 2.5 * nuevas, s: q.s, k: q.k, nombre: q.nombre, q, st: { n: q.n, min: q.min, p25: q.p25, med: q.med, p75: q.p75, max: q.max, vs: q.vs } })
  }
  // Calculadora: un caso de ejemplo hecho con una calculadora de la web. De vez en cuando: si ha salido uno en los
  // últimos 15 vídeos (unos dos o tres días), no entra; y cada caso, una sola vez
  if (!historial.slice(0, 15).some(h => h.tipo === 'calculadora')) for (const q of calculadoras) {
    if (!q?.clave || !Array.isArray(q.lineas) || !(q.total > 0) || usado(q.clave) >= 0) continue
    opciones.push({ tipo: 'calculadora', clave: q.clave, peso: 2 * nuevas, nombre: q.titulo, sector: q.sector, q })
  }
  // ¿Puedes reclamar?: un caso con lo que dice la norma. Como mucho uno cada 12 vídeos, y cada caso una sola vez
  if (!historial.slice(0, 12).some(h => h.tipo === 'reclamar')) for (const q of reclamar) {
    if (!q?.clave || !q.gancho || !Array.isArray(q.dice) || !Array.isArray(q.pide) || !Array.isArray(q.hechos) || usado(q.clave) >= 0) continue
    opciones.push({ tipo: 'reclamar', clave: q.clave, peso: 2 * nuevas, nombre: q.titulo, sector: q.sector, q })
  }
  // Historias: una situación contada en segunda persona con los precios reales del trabajo. Como mucho una cada 5
  // vídeos (una al día); cada combinación de situación, momento y trabajo, una sola vez. Las del momento del año pesan más.
  if (!historial.slice(0, 5).some(h => h.tipo === 'historia')) {
    const mes = ahora.getMonth() + 1
    for (const sit of SITUACIONES) for (const c of sit.trabajos) {
      const st = estad(trab.get(c)?.vs ?? [])
      if (!st || st.n < 5 || !(st.p75 > st.p25)) continue
      const [s, k] = c.split('/')
      // Lo alto es real: una fila de verdad por encima de lo que paga 3 de cada 4 (con su sitio y año)
      const altos = [...filas(c).filter(({ d }) => d.gr === 'gente'), ...publicados.filter(p => `${p.sector}/${p.clave}` === c && p.precio > 0).map(p => ({ d: { p: p.precio, l: p.provincia || p.zona || '', a: p.creado?.toDate?.().getFullYear?.() || '', pg: true } }))]
        .filter(({ d }) => d.p >= st.p75 && d.p > st.med * 1.15)
      if (!altos.length) continue
      for (const m of momentosDe(sit, mes)) {
        const clave = `historia:${sit.k}:${m.k}:${c}`
        if (usado(clave) >= 0) continue
        const { d } = altos[hash(clave) % altos.length]
        opciones.push({ tipo: 'historia', clave, peso: 3 * nuevas * (m.meses.length ? 1.6 : 1) * (gustoH[sit.k] ?? 1), s, k, nombre: nombre(s, k), sit, mom: m, alto: { p: d.p, lugar: sitio(d.l), anio: d.a, pagado: !!d.pg }, st })
      }
    }
  }
  // Último recurso (no debería pasar): un precio real cualquiera aunque ya haya salido
  if (!opciones.length && DATOS.length) { const d = DATOS[Math.floor(rnd() * DATOS.length)], st = estad(trab.get(`${d.s}/${d.k}`)?.vs ?? []); if (st) opciones.push({ tipo: 'adivina', clave: `adivina:${d.s}/${d.k}/r${Date.now()}`, peso: 1, s: d.s, k: d.k, nombre: nombre(d.s, d.k), precio: d.p, pagado: d.pg, lugar: lugar(d.l), anio: d.a, st }) }
  if (!opciones.length) return []
  // No repetir de qué trata un vídeo: ningún trabajo que haya salido en los últimos 50 vídeos (sea cual sea el tipo),
  // y nada del mismo sector que los 5 últimos. Si con eso no queda nada (pocos datos), se relaja poco a poco.
  const temasH = historial.map(h => h.temas?.length || h.sectores?.length ? { trabajos: h.temas ?? [], sectores: h.sectores ?? [] } : temasDeClave(h.clave))
  const elegibles = (ventana, sectoresAtras) => {
    // Un vídeo de un solo trabajo «gasta» ese trabajo para 50 vídeos; uno que cruza varios (ranking, ¿qué es más caro?), para 15
    const usadosT = new Set([...temasH.slice(0, ventana).filter(x => x.trabajos.length === 1), ...temasH.slice(0, Math.min(ventana, 15))].flatMap(x => x.trabajos))
    const usadosS = new Set(temasH.slice(0, sectoresAtras).flatMap(x => x.sectores))
    const usadosHoy = new Set(temasH.slice(0, Math.min(ventana, 10)).flatMap(x => x.trabajos))
    return opciones.filter(o => { const t = temasDe(o); return !t.trabajos.some(x => (o.tipo === 'hoy' ? usadosHoy : usadosT).has(x)) && !t.sectores.some(x => usadosS.has(x)) })
  }
  const filtradas = [[50, 5], [50, 3], [30, 2], [15, 1], [8, 0]].map(([v, sa]) => elegibles(v, sa)).find(x => x.length) ?? opciones
  opciones.length = 0; opciones.push(...filtradas)
  // Cuántas facturas pagadas hay del trabajo del vídeo: si son pocas, el remate pide que suban la suya
  for (const o of opciones) { const t = temasDe(o).trabajos; if (t.length === 1) o.pagadas = trab.get(t[0])?.pg ?? 0 }
  // Se prefiere el tipo que hace más que no sale; dentro, el más pesado; y se varía con el día y el turno
  const semilla = Math.floor(ahora.getTime() / 864e5) * 7 + slot
  // Aprende de las vistas: el peso de cada tipo se multiplica por cómo le ha ido (0,5 a 2; 1 si aún no hay datos)
  // y, si el repaso semanal de la IA lo ha visto claro, por cómo funciona su sector
  const pesoSec = o => { const xs = temasDe(o).sectores.map(x => pesoSectores[x]).filter(Number.isFinite); return xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 1 }
  const nota = o => o.peso * 10 * (rendimiento[o.tipo] ?? 1) * pesoSec(o) + Math.min(recienteTipo(o.tipo), 6) * 8 + ((semilla * 31 + o.clave.length * 17 + o.clave.charCodeAt(o.clave.length - 1)) % 13)
  return opciones.sort((a, b) => nota(b) - nota(a))
}

// Resumen de una línea de un tema (para que la IA elija entre varios)
export const resumenTema = t => `[${serieDe(t.tipo)}] ${hechos(t).join(' ')}`.slice(0, 400)

// ---------- Estilo 2 (desde dic. 2026): todos los vídeos con escenas cinéticas ----------
// Cifras «redondas» para las respuestas falsas del juego
const redondo = v => v < 100 ? Math.max(5, Math.round(v / 5) * 5) : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 50) * 50
// Cuánto más caro es lo último que lo primero: «×5,5» si es más del doble y si no «+59 %»
export const saltoDe = items => { const k = items[items.length - 1].v / Math.max(1, items[0].v); return { pct: Math.round((k - 1) * 100), veces: k >= 2 ? Math.round(k * 10) / 10 : 0 } }
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const tonoDe = (p, st) => p <= st.p25 ? 'barato' : p >= st.p75 * 1.15 ? 'caro' : 'normal'
// Muestra de precios para la nube (como mucho 36 puntos, repartidos por todo el rango)
const muestra = (vs = [], n = 36) => vs.length <= n ? vs : Array.from({ length: n }, (_, i) => vs[Math.round(i * (vs.length - 1) / (n - 1))])
// Tres respuestas para «adivina el precio»: la buena es lo normal; las otras, muy por debajo y muy por encima
export function opcionesPrecio(t) {
  const med = Math.round(t.st.med), malas = [redondo(med * 0.45), redondo(med * 2.1)].filter(v => v !== med)
  const pos = hash(t.clave) % 3, items = [...malas]
  items.splice(pos, 0, med)
  return { items: items.slice(0, 3), correcta: pos }
}
const SELLO = { barato: { texto: 'BARATO', fondo: 'verde' }, normal: { texto: 'NORMAL', fondo: 'melo' }, caro: { texto: 'CARO', fondo: 'crema', color: '#D9503C' } }
const nube = (t, texto = 'Lo que ha pagado la gente') => ({ tipo: 'nube', nombre: t.nombre, texto, vs: muestra(t.st.vs), n: t.st.n, p25: t.st.p25, med: t.st.med, p75: t.st.p75 })
const normal = t => ({ tipo: 'cifra', arriba: 'Lo normal', valor: t.st.med, abajo: `La mitad paga entre ${eurV(t.st.p25)} y ${eurV(t.st.p75)}`, fondo: 'verde' })
const cta = (escribe = 'Yo pagué…') => ({ tipo: 'cta', escribe })

// Esqueleto de escenas con las cifras ya puestas. La IA escribe la voz de cada escena y los textos de
// «pregunta» (el gancho), «opciones» (el título) y «cta» (la invitación a comentar).
export function esqueleto(t) {
  const st = t.st
  if (t.tipo === 'hoy') {
    const tono = tonoDe(t.precio, st), dif = Math.round(t.precio - st.med)
    return [
      { tipo: 'pregunta', chip: 'Factura real' },
      { tipo: 'presupuesto', cabecera: 'FACTURA', lugar: [t.lugar, t.cuando].filter(Boolean).join(' · '), lineas: [{ t: t.nombre, v: Math.round(t.precio) }], total: Math.round(t.precio), pega: `Lo normal: ${eurV(st.med)}` },
      ...(tono === 'caro' && dif > 0 ? [{ tipo: 'cifra', arriba: 'Pagó de más', pre: '+', valor: dif, abajo: 'respecto a lo normal', fondo: 'rojo', golpe: true }] : [nube(t)]),
      { tipo: 'sello', arriba: 'Veredicto', ...SELLO[tono], abajo: `La mitad paga entre ${eurV(st.p25)} y ${eurV(st.p75)}` },
      cta(),
    ]
  }
  if (t.tipo === 'factura') {
    const tono = tonoDe(t.precio, st), dif = Math.round(t.precio - st.med)
    const lineas = t.mo && t.pz ? [{ t: t.h ? `Mano de obra (${String(t.h).replace('.', ',')} h)` : 'Mano de obra', v: Math.round(t.mo) }, { t: 'Piezas', v: Math.round(t.pz) }]
      : t.mo && t.mo < t.precio ? [{ t: t.h ? `Mano de obra (${String(t.h).replace('.', ',')} h)` : 'Mano de obra', v: Math.round(t.mo) }, { t: 'Piezas y resto', v: Math.round(t.precio - t.mo) }]
      : [{ t: t.nombre, v: Math.round(t.precio) }]
    return [
      { tipo: 'pregunta', chip: 'Factura real', sub: '¿Caro o normal? Piénsalo' },
      { tipo: 'presupuesto', cabecera: 'FACTURA REAL', lugar: [t.lugar, t.anio].filter(Boolean).join(' · '), lineas, total: Math.round(t.precio), pega: '¿Caro o normal?' },
      nube(t, 'Lo que pagó el resto'),
      { tipo: 'sello', arriba: 'Veredicto', ...SELLO[tono], abajo: `Si te piden más de ${eurV(st.p75)}, pregunta por qué` },
      ...(tono === 'caro' && dif > 0 ? [{ tipo: 'cifra', arriba: 'Pagó de más', pre: '+', valor: dif, abajo: 'respecto a lo normal', fondo: 'rojo', golpe: true }]
        : tono === 'barato' && dif < 0 ? [{ tipo: 'cifra', arriba: 'Se ahorró', valor: -dif, abajo: 'frente a lo normal', fondo: 'verde' }] : []),
      { tipo: 'puntos', texto: 'Antes de aceptar, pregunta' },
      cta('Yo pagué…'),
    ]
  }
  if (t.tipo === 'calculadora') { const q = t.q; return [
    { tipo: 'pregunta', chip: 'Calculadora', sub: `Ejemplo: ${q.caso}` },
    { tipo: 'presupuesto', cabecera: 'EJEMPLO', lugar: 'precios reales', lineas: q.lineas.slice(0, 4), total: q.total, pega: q.totalTxt },
    { tipo: 'cifra', arriba: q.cifra.arriba, valor: q.cifra.valor, abajo: q.cifra.abajo, fondo: 'verde' },
    { tipo: 'puntos', texto: 'Antes de pagar', items: q.puntos.slice(0, 3) },
    { tipo: 'cta', escribe: 'Hazla con tus números' },
  ] }
  if (t.tipo === 'historia') return historiaBase(t).escenas
  if (t.tipo === 'reclamar') { const q = t.q, si = q.puedes === 'si'; return [
    { tipo: 'pregunta', chip: '¿Puedes reclamar?' },
    { tipo: 'sello', arriba: 'La respuesta', texto: si ? 'SÍ' : 'DEPENDE', abajo: q.base === 'lo que aceptaste' ? 'Lo que aceptaste es lo que pagas' : `Lo dice el ${q.base}`.replace('el Ley', 'la Ley'), fondo: si ? 'verde' : 'melo' },
    { tipo: 'puntos', texto: q.base === 'lo que aceptaste' ? 'La regla' : 'Lo que dice la norma', items: q.dice.slice(0, 3) },
    { tipo: 'puntos', texto: 'Qué pedir', items: q.pide.slice(0, 3) },
    { tipo: 'cta', escribe: 'A mí me pasó…', abajo: 'El escrito, listo para mandar' },
  ] }
  if (t.tipo === 'esnormal') return [
    { tipo: 'pregunta', chip: '¿Es normal?', sub: 'Con precios reales' },
    nube(t, 'Lo que paga la gente'),
    normal(t),
    { tipo: 'cifra', arriba: 'Si te cobran más de', valor: st.p75, abajo: 'pagas más que la mayoría', fondo: 'rojo', golpe: true },
    { tipo: 'puntos', texto: 'Cuándo no es normal' },
    cta('A mí me cobraron…'),
  ]
  if (t.tipo === 'trio') return [
    { tipo: 'pregunta', chip: 'La barata, la normal y la cara' },
    { tipo: 'escalera', texto: `3 precios reales: ${t.nombre}`, items: t.items.map(x => ({ t: [x.t, x.lugar, x.anio].filter(Boolean).join(' · '), v: x.v })) },
    { tipo: 'cifra', arriba: 'La cara costó', pre: '×', valor: t.veces, dec: t.veces % 1 ? 1 : 0, suf: '', abajo: 'lo que la barata', fondo: 'rojo', golpe: true },
    nube(t),
    cta('Yo pagué…'),
  ]
  if (t.tipo === 'anuncio') {
    const sube = t.gen.med > t.tar.med, pct = Math.round(Math.abs(t.gen.med / t.tar.med - 1) * 100), dif = Math.round(Math.abs(t.gen.med - t.tar.med))
    return [
      { tipo: 'pregunta', chip: 'Lo que anuncian' },
      { tipo: 'duelo', items: [{ t: 'Lo que anuncian', v: Math.round(t.tar.med) }, { t: 'Lo que paga la gente', v: Math.round(t.gen.med) }], chip: `${sube ? '+' : '−'}${pct} %` },
      { tipo: 'cifra', arriba: sube ? 'Al final se paga' : 'Preguntando, se paga', pre: sube ? '+' : '−', valor: dif, abajo: 'frente a la tarifa', fondo: sube ? 'rojo' : 'verde', golpe: sube },
      { tipo: 'puntos', texto: sube ? 'Lo que suele subir la factura' : 'Cómo pagar menos que la tarifa' },
      cta(sube ? 'A mí me cobraron…' : 'Yo conseguí…'),
    ]
  }
  if (t.tipo === 'antes') {
    const pct = Math.round((t.nuevo.med / t.viejo.med - 1) * 100)
    return [
      { tipo: 'pregunta', chip: 'Antes y ahora' },
      { tipo: 'duelo', items: [{ t: `Entre ${t.desde} y 2021`, v: Math.round(t.viejo.med) }, { t: 'Desde 2024', v: Math.round(t.nuevo.med) }], chip: `+${pct} %` },
      { tipo: 'cifra', arriba: 'Hoy se paga', pre: '+', valor: Math.round(t.nuevo.med - t.viejo.med), abajo: 'más que antes', fondo: 'rojo', golpe: true },
      cta('Yo lo pagué a…'),
    ]
  }
  if (t.tipo === 'adivina') {
    const tono = tonoDe(t.precio, st)
    return [
      { tipo: 'pregunta', chip: '¿Caro o barato?', sub: t.pagado ? 'Pagado de verdad' : 'Presupuesto real' },
      { tipo: 'opciones', items: ['Barato', 'Normal', 'Caro'], correcta: ['barato', 'normal', 'caro'].indexOf(tono) },
      normal(t),
      nube(t),
      cta('Yo diría…'),
    ]
  }
  if (t.tipo === 'rango' || t.tipo === 'temporada') {
    const o = opcionesPrecio(t)
    return [
      { tipo: 'pregunta', chip: t.tipo === 'temporada' ? 'De temporada' : 'Adivina el precio' },
      { tipo: 'opciones', items: o.items, correcta: o.correcta },
      normal(t),
      nube(t),
      { tipo: 'cifra', arriba: 'Y hay quien pagó', valor: st.max, abajo: 'por el mismo trabajo', fondo: 'rojo', golpe: true },
      cta(),
    ]
  }
  if (t.tipo === 'extremos') return [
    { tipo: 'pregunta', chip: 'Mismo trabajo' },
    { tipo: 'duelo', items: [{ t: 'El que pagó más', v: st.max }, { t: 'El que pagó menos', v: st.min }], chip: `×${String(t.veces).replace('.', ',')}` },
    nube(t),
    cta(),
  ]
  if (t.tipo === 'comparar' || t.tipo === 'quiz') {
    const [A, B] = t.tipo === 'quiz' ? [t.a, t.b] : [t.a, t.b], mayor = A.v >= B.v ? A : B, menor = mayor === A ? B : A
    const dif = Math.round(mayor.v - menor.v), pct = Math.round((mayor.v / menor.v - 1) * 100)
    return [
      { tipo: 'pregunta', chip: t.tipo === 'quiz' ? '¿Qué es más caro?' : 'Cara a cara', sub: 'Piénsalo antes de que acabe la cuenta' },
      { tipo: 'duelo', items: [{ t: A.t, v: A.v }, { t: B.t, v: B.v }], chip: t.tipo === 'quiz' ? `×${String(t.veces).replace('.', ',')}` : `+${pct} %` },
      { tipo: 'cifra', arriba: `${mayor.t} sale`, pre: '+', valor: dif, abajo: 'más cara de normal', fondo: 'melo' },
      cta(t.tipo === 'quiz' ? 'Yo pensaba que…' : 'Yo pagué…'),
    ]
  }
  if (t.tipo === 'ranking' || t.tipo === 'provincia') {
    const items = [...t.items].sort((p, q) => p.v - q.v).map(x => ({ t: x.t, v: Math.round(x.v) }))
    const sal = saltoDe(items), menor = t.tipo === 'provincia' ? items[0].t : items[0].t.charAt(0).toLowerCase() + items[0].t.slice(1)
    return [
      { tipo: 'pregunta', chip: t.tipo === 'provincia' ? '¿Dónde se paga más?' : 'Top precios' },
      { tipo: 'escalera', texto: t.tipo === 'provincia' ? 'Lo normal en cada sitio' : 'Lo normal que paga la gente', items },
      ...(sal.pct >= 15 ? [sal.veces ? { tipo: 'cifra', arriba: `${items[items.length - 1].t} cuesta`, pre: '×', valor: sal.veces, dec: sal.veces < 10 && sal.veces % 1 ? 1 : 0, suf: '', abajo: `lo que ${menor}`, fondo: 'rojo', golpe: true }
        : { tipo: 'cifra', arriba: `${items[items.length - 1].t} sale`, pre: '+', valor: sal.pct, suf: ' %', abajo: `más caro que ${menor}`, fondo: 'rojo', golpe: true }] : []),
      cta(t.tipo === 'provincia' ? 'En mi zona…' : 'A mí el…'),
    ]
  }
  if (t.tipo === 'consejos') return [
    { tipo: 'pregunta', chip: 'Antes de pagar' },
    normal(t),
    { tipo: 'puntos' },
    cta('A mí me pasó…'),
  ]
  return [ // función de la web
    { tipo: 'pregunta', chip: 'Precio Pagado' },
    t.factura ? { tipo: 'factura' } : { tipo: 'movil', ruta: t.ruta },
    { tipo: 'puntos', items: t.puntos },
    { tipo: 'cta', texto: '¿Lo has *probado*?', escribe: 'Yo lo usé para…', abajo: 'Gratis en preciopagado.es' },
  ]
}
// Escenas en las que la IA escribe el texto de pantalla (en el resto lo pone el código con las cifras)
export const TEXTO_IA = new Set(['pregunta', 'opciones', 'cta'])

// Hechos que la IA puede usar (y los únicos números permitidos)
export function hechos(t) {
  const f = []
  const st = t.st
  if (t.tipo === 'hoy') f.push(`Alguien acaba de publicar su factura: pagó ${eurV(t.precio)} por "${t.nombre}"${t.lugar ? ` en ${t.lugar}` : ''}${t.cuando ? ` (${t.cuando})` : ''}.`)
  if (t.tipo === 'temporada') f.push(`Tema de temporada: ${t.gancho}.`)
  if (st) f.push(`"${t.nombre}": ${st.n} precios. La mitad de la gente paga entre ${eurV(st.p25)} y ${eurV(st.p75)}. Lo normal (mediana) son ${eurV(st.med)}. El más barato: ${eurV(st.min)}. El más caro: ${eurV(st.max)}.`)
  if (t.tipo === 'extremos') f.push(`El más caro pagó ${String(t.veces).replace('.', ',')} veces más que el más barato por lo mismo.`)
  if (t.tipo === 'comparar') f.push(`${t.nombre}: ${t.a.t} sale de normal por ${eurV(t.a.v)} (${t.a.n} precios); ${t.b.t}, por ${eurV(t.b.v)} (${t.b.n} precios). ${(t.a.v >= t.b.v ? t.a : t.b).t} cuesta un ${Math.round((Math.max(t.a.v, t.b.v) / Math.min(t.a.v, t.b.v) - 1) * 100)} % más.`)
  if (t.tipo === 'funcion') f.push(`Función de la web: ${t.titulo}. Pasos: ${t.puntos.join('; ')}.`)
  if (t.tipo === 'adivina') { const v = t.precio <= st.p25 ? 'barato' : t.precio >= st.p75 * 1.15 ? 'caro' : 'normal'; f.push(`Serie «¿Caro o barato?»: se enseña un precio real y se pregunta al que mira si es caro o barato. ${t.pagado ? 'Alguien pagó' : 'A alguien le presupuestaron'} ${eurV(t.precio)} por "${t.nombre}"${t.lugar ? ` en ${t.lugar}` : ''}${t.anio ? ` (${t.anio})` : ''}. Respuesta: es ${v}.`) }
  if (t.tipo === 'quiz') f.push(`Serie «¿Qué es más caro?»: pregunta al que mira qué cuesta más, "${t.a.t}" (${t.a.sector}) o "${t.b.t}" (${t.b.sector}). Respuesta: "${t.a.t}" sale de normal por ${eurV(t.a.v)} (${t.a.n} precios) y "${t.b.t}" por ${eurV(t.b.v)} (${t.b.n} precios): ${String(t.veces).replace('.', ',')} veces más.`)
  if (t.tipo === 'ranking') f.push(`${t.modo === 'caros' ? 'Lo más caro' : t.modo === 'escalera' ? 'Del más barato al más caro' : 'Lo más barato'} en ${t.sector}, según lo que paga normalmente la gente: ${[...t.items].sort((p, q) => p.v - q.v).map((x, i) => `${i + 1}) "${x.t}": ${eurV(x.v)}`).join('; ')}.`)
  if (t.tipo === 'provincia') f.push(`Lo normal por "${t.nombre}" según dónde, con los precios que tenemos: ${t.items.map(x => `${x.t}: ${eurV(x.v)} (${x.n} precios)`).join('; ')}.`)
  if (t.tipo === 'consejos') f.push(`Escribe en la escena «lista» 3 consejos prácticos y generales, sin cifras, para no pagar de más por "${t.nombre}" (pedir desglose, comparar, preguntar qué incluye…).`)
  if (t.tipo === 'factura') {
    const v = tonoDe(t.precio, st)
    f.push(`Serie «Factura real»: una factura pagada de verdad${t.lugar ? ` en ${t.lugar}` : ''}${t.anio ? ` (${t.anio})` : ''}: ${eurV(t.precio)} por "${t.nombre}".${t.mo ? ` De ellos, ${eurV(t.mo)} de mano de obra${t.h ? ` (${String(t.h).replace('.', ',')} horas)` : ''}${t.pz ? ` y ${eurV(t.pz)} de piezas` : ''}.` : ''} Veredicto: es ${v} comparado con el resto.`)
    if (v === 'caro') f.push(`Pagó ${eurV(t.precio - st.med)} más de lo normal.`)
    if (v === 'barato') f.push(`Se ahorró ${eurV(st.med - t.precio)} frente a lo normal.`)
    f.push(`Consejo del sello: si te piden más de ${eurV(st.p75)}, pregunta por qué. En la escena «puntos» escribe 3 preguntas cortas, sin cifras, que hacer antes de aceptar un presupuesto de "${t.nombre}".`)
  }
  if (t.tipo === 'historia') {
    const { sit, mom, alto } = t, norma = NORMA_GIRO[sit.giro]?.[sit.negocio]
    f.push(`Serie «Historias»: dibujos animados protagonizados por ${PERSONAJE}, el personaje de Precio Pagado (un dibujo, no una persona real). Al ${PERSONAJE} le pasa lo que le podría pasar a cualquiera. No metas a otras personas con nombre, edad ni ciudad: el profesional es solo «el ${ROL_TXT[sit.rol] || 'técnico'}».`)
    f.push(`La situación de partida: es ${mom.t}, a las ${mom.hora}, y ${sit.paco}. ${sit.llamaPaco}. (Puedes contarlo a tu manera, con algún detalle o giro tuyo.)`)
    f.push(`Lo real (el giro de la historia): ${alto.pagado ? 'hay quien ha pagado' : 'a alguien le pidieron'} ${eurV(alto.p)} por "${t.nombre}"${alto.lugar ? ` en ${alto.lugar}` : ''}${alto.anio ? ` (${alto.anio})` : ''}. En la historia, eso es lo que le cobran o le piden al ${PERSONAJE}.`)
    f.push(`Pero lo normal son ${eurV(t.st.med)}: la mitad de los ${t.st.n} precios que tenemos (facturas, presupuestos y tarifas publicadas) está entre ${eurV(t.st.p25)} y ${eurV(t.st.p75)}.`)
    if (norma) f.push(`Lo que dice la norma: ${norma}.`)
    f.push(`Para que no le pase a nadie: ${sit.consejos.join('; ')}.`)
  }
  if (t.tipo === 'reclamar') f.push(...t.q.hechos, `En pantalla salen estos puntos de la norma: ${t.q.dice.join('; ')}. Y de qué pedir: ${t.q.pide.join('; ')}.`)
  if (t.tipo === 'calculadora') {
    const q = t.q
    f.push(...q.hechos)
    f.push(`Ejemplo: ${q.caso}. ${q.lineas.map(l => `${l.t}: ${eurV(l.v)}`).join('; ')}. ${q.totalTxt}: ${eurV(q.total)}. ${q.cifra.arriba} ${eurV(q.cifra.valor)} ${q.cifra.abajo}.`)
    f.push(`Es un ejemplo hecho con la calculadora «${q.titulo}» de la web, no la factura de nadie: no digas que alguien lo pagó. En el remate, invita a hacer la cuenta con sus propios números en precio pagado punto es.`)
  }
  if (t.tipo === 'esnormal') {
    const q = t.q, cuando = q.desde && q.hasta ? (q.desde === q.hasta ? ` de ${q.desde}` : ` de ${q.desde} a ${q.hasta}`) : ''
    f.push(`Serie «¿Es normal?»: responde a la duda que tiene mucha gente después de pagar: «${q.pregunta}» (${q.corta})`)
    f.push(`Son ${q.n} precios comparables${cuando}, los mismos que enseña la web. Si te cobran más de ${eurV(q.p75)}, ya pagas más que la mayoría (3 de cada 4 pagan eso o menos).`)
    if (q.reclamaciones?.n) f.push(`En ${q.reclamaciones.n} reclamaciones públicas de consumo hay gente que denuncia cobros de ${q.reclamaciones.n === 1 ? eurV(q.reclamaciones.hi) : `hasta ${eurV(q.reclamaciones.hi)}`} por esto. No cuentan para lo normal.`)
    f.push(`Cuándo es normal que salga más caro: ${q.normal.join('; ')}.`)
    f.push(`Cuándo no es normal (señales de que te cobran de más): ${q.alarma.join(' ')} En la escena «puntos» resume 3 de estas señales en máximo 6 palabras cada una.`)
    f.push(`En el remate, di que la respuesta completa, con qué hacer si ya lo has pagado, está en precio pagado punto es.`)
  }
  if (t.tipo === 'trio') f.push(`Serie «La barata, la normal y la cara»: tres precios reales de "${t.nombre}". ${t.items.map(x => `${x.t}: ${eurV(x.v)}${x.lugar ? ` en ${x.lugar}` : ''}${x.anio ? ` (${x.anio})` : ''}${x.pagado ? ', pagado de verdad' : ''}`).join('; ')}. La cara costó ${String(t.veces).replace('.', ',')} veces lo que la barata.`)
  if (t.tipo === 'anuncio') { const sube = t.gen.med > t.tar.med; f.push(`Serie «Lo que anuncian y lo que se paga»: por "${t.nombre}", las tarifas que publican los negocios dicen de normal ${eurV(t.tar.med)} (${t.tar.n} tarifas) y lo que cuenta la gente que lo pagó o se lo presupuestaron son ${eurV(t.gen.med)} (${t.gen.n} casos): ${eurV(Math.abs(t.gen.med - t.tar.med))} ${sube ? 'más' : 'menos'}, un ${Math.round(Math.abs(t.gen.med / t.tar.med - 1) * 100)} % ${sube ? 'más' : 'menos'}. En la escena «puntos» escribe 3 ideas cortas, sin cifras, ${sube ? 'de lo que suele encarecer la factura (extras, urgencia, piezas…)' : 'de cómo conseguir pagar menos que la tarifa (pedir varios presupuestos, preguntar por ofertas…)'}.`) }
  if (t.tipo === 'antes') f.push(`Serie «Antes y ahora»: por "${t.nombre}", lo normal en los precios que tenemos de ${t.desde} a 2021 era ${eurV(t.viejo.med)} (${t.viejo.n} precios) y desde 2024 es ${eurV(t.nuevo.med)} (${t.nuevo.n} precios): ${eurV(t.nuevo.med - t.viejo.med)} más, un ${Math.round((t.nuevo.med / t.viejo.med - 1) * 100)} % más. No digas que es la subida oficial ni la inflación: son los precios que ha contado la gente.`)
  if (t.pagadas != null && t.pagadas < 5 && t.tipo !== 'funcion') f.push(`Aún tenemos pocas facturas pagadas de verdad de "${t.nombre}" (${t.pagadas}). En el remate, además de preguntar cuánto pagó el que mira, pídele que, si ya lo ha pagado, suba su factura en precio pagado punto es (sin sus datos) para que el siguiente sepa lo que es justo.`)
  if (t.tipo === 'hoy') { const v = t.precio <= st.p25 ? 'barato' : t.precio >= st.p75 * 1.15 ? 'caro' : 'normal'; f.push(`Veredicto: ese precio es ${v} comparado con el resto.`); if (v === 'caro') f.push(`Pagó ${eurV(t.precio - st.med)} más de lo normal.`) }
  if (t.tipo === 'rango' || t.tipo === 'temporada') { const o = opcionesPrecio(t); f.push(`Juego del vídeo: el que mira tiene que adivinar lo normal entre ${o.items.map(eurV).join(', ')}. La buena es ${eurV(o.items[o.correcta])}.`) }
  if (t.tipo === 'comparar' || t.tipo === 'quiz') { const [M, m] = t.a.v >= t.b.v ? [t.a, t.b] : [t.b, t.a]; f.push(`Diferencia: ${M.t} sale de normal ${eurV(M.v - m.v)} más cara (un ${Math.round((M.v / m.v - 1) * 100)} % más).`) }
  if ((t.tipo === 'ranking' || t.tipo === 'provincia') && t.items?.length > 1) { const o = [...t.items].sort((p, q) => p.v - q.v).map(x => ({ ...x, v: Math.round(x.v) })), k = saltoDe(o); if (k.pct >= 15) f.push(k.veces ? `${o[o.length - 1].t} cuesta ${String(k.veces).replace('.', ',')} veces lo que ${o[0].t}.` : `${o[o.length - 1].t} sale un ${k.pct} % más caro que ${o[0].t}.`) }
  return f
}

// Números que pueden salir en el texto: los de los hechos y del 1 al 10
export function numerosPermitidos(t) {
  const s = new Set(Array.from({ length: 11 }, (_, i) => String(i)))
  for (const h of hechos(t)) for (const m of h.matchAll(/\d[\d.,]*/g)) { s.add(m[0].replace(/[.,]$/, '')); s.add(m[0].replace(/\./g, '').replace(/[.,]$/, '')) }
  s.add(String(new Date().getFullYear()))
  return s
}
export function inventaNumeros(textos, t) {
  const ok = numerosPermitidos(t)
  return textos.some(x => [...String(x || '').matchAll(/\d[\d.,]*/g)].some(m => { const v = m[0].replace(/[.,]$/, ''); return !ok.has(v) && !ok.has(v.replace(/\./g, '')) }))
}

// Guion de respaldo (sin IA o si la IA falla)
// ---------- Historias con nuestro personaje ----------
export const PERSONAJE = 'Paco'
const ROL_TXT = { cerrajero: 'cerrajero', mecanico: 'mecánico', tecnico: 'técnico', bata: 'dentista', vet: 'veterinario', pintor: 'pintor', repartidor: 'de la mudanza' }
const ACCIONES = ['quieto', 'saluda', 'cabeza', 'telefono', 'señala', 'sostiene', 'encoge', 'pensando', 'llama', 'explica']
const EXPRESIONES = ['normal', 'contento', 'sorpresa', 'preocupado', 'enfadado', 'pensando']
const GRITOS = ['¡NO!', '¿QUÉ?', '¡AY!', '¡UF!', '¿EH?', '¡OH!']
const CAMARAS = ['general', 'medio', 'cerca']
const PAPELES = ['historia', 'factura', 'datos', 'consejos', 'cierre']
// Un plano de la historia a partir de lo que decide la IA (o el respaldo). Las cifras las pone siempre la web.
export function planoHistoria(t, x) {
  const { sit, mom, alto, st } = t
  const base = { tipo: 'plano', set: sit.set, ...(sit.variante ? { variante: sit.variante } : {}), luz: luzDe(mom), camara: CAMARAS.includes(x.camara) ? x.camara : 'general', texto: x.texto || '', voz: x.voz, ...(x.tono ? { tono: x.tono } : {}) }
  const acc = ACCIONES.includes(x.accion) ? x.accion : 'quieto', ex = EXPRESIONES.includes(x.expresion) ? x.expresion : 'normal'
  if (x.papel === 'factura') return { ...base, camara: base.camara === 'cerca' ? 'medio' : base.camara, objeto: 'factura', cifra: Math.round(alto.p), titulo: alto.pagado ? 'PAGADO' : 'PRESUPUESTO', quien: { accion: 'sostiene', expresion: ['sorpresa', 'enfadado', 'preocupado'].includes(ex) ? ex : 'sorpresa' }, otro: { rol: sit.rol, accion: ACCIONES.includes(x.otro_accion) ? x.otro_accion : 'explica' } }
  if (x.papel === 'datos') return { ...base, set: 'tablero', camara: 'general', quien: { accion: 'señala', expresion: ['enfadado', 'sorpresa', 'pensando'].includes(ex) ? ex : 'enfadado' },
    tablero: { titulo: `Lo normal por ${String(t.nombre).toLowerCase()}`, valor: Math.round(st.med), lo: st.p25, hi: st.p75, min: Math.max(0, Math.round(Math.min(st.min, st.p25 * 0.5))), max: Math.round(Math.max(st.p75 * 1.6, alto.p * 1.12)), tuyo: Math.round(alto.p), pie: `${st.n} precios reales` } }
  if (x.papel === 'consejos') return { ...base, set: 'tablero', camara: 'general', quien: { accion: 'explica', expresion: 'contento' }, notas: sit.consejos.slice(0, 3) }
  if (x.papel === 'cierre') return { ...base, quien: { accion: 'saluda', expresion: 'contento' }, texto: x.texto || '¿Te ha *pasado*?' }
  return { ...base, quien: { accion: acc, expresion: ex, ...(GRITOS.includes(x.grita) ? { grita: x.grita } : {}) }, ...(x.otro ? { otro: { rol: sit.rol, accion: ACCIONES.includes(x.otro_accion) ? x.otro_accion : 'quieto', ...(x.entra ? { entra: 'der' } : {}) } } : {}), ...(x.golpe ? { efecto: 'golpe' } : {}) }
}
// La historia de respaldo (sin IA o si la de la IA no pasa los controles)
export function historiaBase(t) {
  const { sit, mom, alto, st } = t, norma = NORMA_GIRO[sit.giro]?.[sit.negocio], may = x => x[0].toUpperCase() + x.slice(1), P = PERSONAJE, rol = ROL_TXT[sit.rol] || 'técnico'
  const pasa = sit.paco
  const piezas = [
    { papel: 'historia', camara: 'general', accion: 'cabeza', expresion: 'preocupado', grita: '¡NO!', golpe: sit.set === 'portal', texto: ganchoHistoria(t), voz: `${may(mom.t)}. Y de repente, ${pasa}.` },
    { papel: 'historia', camara: 'medio', accion: 'telefono', expresion: 'preocupado', texto: 'Hay que *llamar*', voz: `${sit.llamaPaco}. [pausa] ¿Sabes cuánto le pueden cobrar?` },
    { papel: 'factura', camara: 'general', expresion: 'sorpresa', texto: `¿*${fmtV(alto.p)}* euros?`, voz: `${alto.pagado ? 'Hay quien ha pagado' : 'A alguien le pidieron'} ${eurV(alto.p)} por esto.` },
    { papel: 'datos', expresion: 'enfadado', texto: 'Lo *normal*', voz: `Pero lo normal son ${eurV(st.med)}. La mitad de los precios que tenemos está entre ${eurV(st.p25)} y ${eurV(st.p75)}.` },
    { papel: 'consejos', texto: '', voz: `${norma ? `Y ojo: ${norma}. ` : ''}${sit.consejos[0]}.` },
    { papel: 'cierre', camara: 'medio', texto: '¿Te ha *pasado*?', voz: '¿Te ha pasado? Cuéntalo en los comentarios, y compáralo en precio pagado punto es.' },
  ]
  return { escenas: piezas.map(x => planoHistoria(t, x)), caption: `${may(mom.t)}: a ${P} le pasa esto. ¿Sabes cuánto te pueden cobrar por ${String(t.nombre).toLowerCase()}?\n\nLos precios son reales. ¿Te ha pasado? Compara tu presupuesto gratis en preciopagado.es (enlace en el perfil).`, hashtags: ['preciopagado', 'historias', 'consumo', 'ahorro'] }
}
const fmtV = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
// Lo que escribe la IA: la historia entera, plano a plano, con piezas cerradas (decorado, cámara, gestos) y la voz
export function herramientaHistoria() {
  return {
    name: 'historia', description: 'Devuelve la historia del vídeo, plano a plano',
    input_schema: { type: 'object', required: ['escenas', 'caption', 'hashtags', 'resumen'], properties: {
      resumen: { type: 'string', description: 'La historia en una frase (para no repetirla otro día)' },
      escenas: { type: 'array', minItems: 5, maxItems: 8, items: { type: 'object', required: ['papel', 'voz'], properties: {
        papel: { type: 'string', enum: PAPELES, description: 'historia: un momento de la historia; factura: le enseñan lo que le cobran (la cifra la pone la web); datos: el tablero con lo normal (lo pone la web); consejos: tres notas con los consejos (las pone la web); cierre: el final' },
        camara: { type: 'string', enum: CAMARAS, description: 'general: se ve todo; medio: de cintura para arriba; cerca: primer plano de la cara (para emociones fuertes)' },
        accion: { type: 'string', enum: ACCIONES, description: `Lo que hace ${PERSONAJE}: cabeza = manos a la cabeza, telefono = hablando por teléfono, sostiene = sujeta algo delante, llama = llama a una puerta, explica = habla gesticulando` },
        expresion: { type: 'string', enum: EXPRESIONES },
        grita: { type: 'string', enum: ['', ...GRITOS], description: 'Bocadillo con un grito corto (como mucho en dos planos)' },
        otro: { type: 'boolean', description: 'Si sale el profesional en el plano' },
        otro_accion: { type: 'string', enum: ACCIONES },
        entra: { type: 'boolean', description: 'El profesional entra andando en este plano' },
        golpe: { type: 'boolean', description: 'Golpe de cámara en el momento del susto (como mucho una vez)' },
        texto: { type: 'string', description: 'Rótulo en pantalla: máximo 6 palabras, con 1 palabra clave entre *asteriscos*. Vacío en «consejos».' },
        voz: { type: 'string', description: 'Lo que cuenta el narrador en este plano: frases cortas y habladas, de 6 a 24 palabras. Puedes poner [pausa] antes de una sorpresa.' },
        tono: { type: 'string', enum: ['intriga', 'sorpresa', 'explica', 'complice', 'energia', 'cierre'] },
      } } },
      caption: { type: 'string', description: 'Texto de la publicación: 2-4 frases, la primera engancha, una pregunta para que comenten, y termina invitando a comparar su presupuesto en preciopagado.es (enlace en el perfil). Sin hashtags.' },
      hashtags: { type: 'array', items: { type: 'string' }, maxItems: 6 },
    } },
  }
}
// recientes: [{resumen, gancho}] de las últimas historias; gustan: [{resumen, vistas}] de las que mejor y peor han ido
export function promptHistoria(t, recientes = [], gustan = []) {
  const { sit } = t
  return `Eres el guionista de las «Historias» de Precio Pagado: Shorts y Reels de dibujos animados que cuentan una historia corta, con tensión y humor, como los canales de animación que más se ven ahora. El protagonista es siempre ${PERSONAJE}, el personaje de Precio Pagado: un chico de dibujos con sudadera melocotón. El narrador cuenta lo que le pasa en tercera persona («${PERSONAJE} abre la puerta y…»), con frases cortas, ritmo y algún giro. Español de España, cercano.

Arco (puedes variar los planos de historia, pero el orden de las piezas es este):
1. Uno o dos planos de «historia» que enganchan desde la primera frase: el momento, lo que pasa, la tensión. Nada de saludos.
2. Uno o dos planos de «historia» más con lo que hace ${PERSONAJE} (llama, espera, discute, duda…), si ayuda a la historia.
3. Un plano «factura»: le enseñan lo que le cobran o le piden. La voz cuenta la sorpresa.
4. Un plano «datos»: lo normal, con los precios reales.
5. Un plano «consejos»: cómo evitarlo (y la norma si la hay).
6. Un plano «cierre»: pregunta si les ha pasado y di «precio pagado punto es».
Entre 5 y 8 planos en total, unos 90-120 palabras de voz. Usa la cámara para dar ritmo: «cerca» en los sustos, «general» para situar.

Reglas (si no se cumplen, la historia se descarta):
- Usa SOLO las cifras de los hechos. No inventes precios, porcentajes, plazos ni fechas.
- ${PERSONAJE} es un dibujo: no digas que es un caso real. Lo real son los precios. No metas a otras personas con nombre, edad ni ciudad; el profesional es solo «el ${ROL_TXT[sit.rol] || 'técnico'}».
- Nunca nombres negocios ni marcas. Nunca digas «estafa», «timo» ni «robo»: di «cobrar de más».
- No repitas en la voz lo que pone el rótulo palabra por palabra.
${recientes.length ? `
Historias recientes (no repitas el planteamiento, el chiste ni las frases):
${recientes.map(r => `- ${r.resumen || r.gancho}`).join('\n')}
` : ''}${gustan.length ? `
Cómo han ido las historias (aprende qué engancha más y haz algo en esa línea, sin copiarlo):
${gustan.map(g => `- ${g.resumen} (${g.vistas} vistas)`).join('\n')}
` : ''}
Hechos:
${hechos(t).map(h => `- ${h}`).join('\n')}`
}
// Comprueba lo que devuelve la IA y lo convierte en planos. null si no vale (se usa el respaldo).
export function sanearHistoria(x, t) {
  const es = Array.isArray(x?.escenas) ? x.escenas : []
  if (es.length < 5 || es.length > 8 || es[0]?.papel !== 'historia' || es[es.length - 1]?.papel !== 'cierre') return null
  for (const p of ['factura', 'datos', 'consejos']) if (es.filter(z => z.papel === p).length !== 1) return null
  const orden = es.map(z => PAPELES.indexOf(z.papel)); if (orden.some(i => i < 0) || es.findIndex(z => z.papel === 'factura') > es.findIndex(z => z.papel === 'datos') || es.findIndex(z => z.papel === 'datos') > es.findIndex(z => z.papel === 'consejos')) return null
  const palabras = v => String(v || '').replace(/\[pausa(?: larga)?\]/gi, ' ').split(/\s+/).filter(Boolean).length
  if (es.some(z => !z.voz || palabras(z.voz) > 30 || palabras(z.texto) > 7)) return null
  const textos = [...es.flatMap(z => [z.voz, z.texto]), x.caption]
  if (inventaNumeros(textos, t) || /\b(estaf|tim[oa]|timar|timaron|rob[oa]r?)\w*/i.test(textos.join(' '))) return null
  if (es.filter(z => z.golpe).length > 1) es.forEach((z, i) => { if (i) z.golpe = false })
  return {
    escenas: es.map(z => planoHistoria(t, { ...z, texto: String(z.texto || '').slice(0, 60), voz: String(z.voz).slice(0, 260) })),
    caption: String(x.caption || '').slice(0, 1800), hashtags: (x.hashtags ?? []).map(h => String(h).replace(/[^a-záéíóúñü0-9]/gi, '').toLowerCase()).filter(Boolean).slice(0, 6),
    resumen: String(x.resumen || '').slice(0, 200),
  }
}
// Cómo le va a cada situación: vistas medias de sus historias frente a las del resto (0,5 a 2)
export function gustoHistorias(videos) {
  const hs = videos.filter(v => v.tipo === 'historia' && v.stats && v.estado !== 'error')
  if (hs.length < 3) return {}
  const media = hs.reduce((a, v) => a + vistasDe(v), 0) / hs.length || 1, por = {}
  for (const v of hs) (por[String(v.clave).split(':')[1]] ??= []).push(vistasDe(v))
  return Object.fromEntries(Object.entries(por).map(([k, xs]) => [k, Math.max(0.5, Math.min(2, (xs.reduce((a, x) => a + x, 0) + media * 2) / (xs.length + 2) / media))]))
}

// Rótulo de la primera escena de una historia: corto, con la palabra clave marcada
const GANCHOS = { puerta: 'Las llaves, *dentro*', coche: 'Y el coche dice *basta*', lavadora: 'Agua por *todas partes*', nevera: 'La nevera, *caliente*', horno: 'El horno, *frío*', caldera: 'La casa, *helada*', aire: 'No se puede *dormir*', muela: 'Ese *dolor* de muelas', perro: 'Tu perro, *malo*', movil: 'Pantalla en *mil trozos*', pintura: 'Toca *pintar*', camion: 'Día de *mudanza*' }
export const ganchoHistoria = t => `${t.mom.t[0].toUpperCase()}${t.mom.t.slice(1)}. ${GANCHOS[t.sit.dibujo] || 'Y entonces *pasa*'}`
export function guionBase(t) {
  const st = t.st, e = esqueleto(t), n = (t.nombre || '').toLowerCase()
  if (t.tipo === 'historia') return historiaBase(t)
  if (t.tipo === 'reclamar') {
    const q = t.q, si = q.puedes === 'si', punto = xs => xs.map(x => x.replace(/[.,]$/, '')).join('. ') + '.'
    // En la voz, el decreto por su nombre corto: «mil cuatrocientos cincuenta y siete barra…» no se entiende
    const quien = { 'Real Decreto 1457/1986': 'el decreto que regula los talleres', 'Real Decreto 58/1988': 'el decreto de reparaciones de aparatos de casa', 'Ley de Consumidores': 'la Ley de Consumidores', 'lo que aceptaste': 'el presupuesto que aceptaste' }[q.base] || q.base
    const voces = [
      { voz: `${q.gancho.replace(/\*/g, '')} ¿Puedes reclamar?`, texto: q.gancho, tono: 'intriga' },
      { voz: si ? `Sí. Y no es una opinión: lo dice ${quien}.` : 'Depende. Pero en muchos casos, sí.', tono: 'sorpresa' },
      { voz: punto(q.dice), tono: 'explica' },
      { voz: `Pide esto. ${punto(q.pide)} Y siempre por escrito.`, tono: 'complice' },
      { voz: '¿Te ha pasado? El escrito, listo para mandar, en precio pagado punto es.', texto: '¿Te ha *pasado*?', tono: 'cierre' },
    ]
    return { escenas: e.map((x, i) => ({ ...x, ...voces[i] })), caption: `${q.titulo}. ¿Puedes reclamar?\n\nQué dice la norma, qué pedir y el escrito listo para mandar, gratis, en preciopagado.es (enlace en el perfil). ¿Te ha pasado alguna vez?`, hashtags: ['preciopagado', 'consumo', 'reclamar', 'derechos'] }
  }
  const g = {
    hoy: [`¿*${eurV(t.precio)}* por ${n}?`, `¿${eurV(t.precio)} por ${n}? Alguien acaba de subir su factura.`],
    rango: [`¿Cuánto cuesta *${n}*?`, `¿Cuánto cuesta ${n}? Adivina.`],
    temporada: [`${t.gancho}: ¿cuánto *cuesta*?`, `${t.gancho}. ¿Cuánto cuesta ${n}?`],
    extremos: [`Mismo trabajo, *${String(t.veces).replace('.', ',')} veces* más caro`, `Por ${n} hay quien paga ${String(t.veces).replace('.', ',')} veces más.`],
    comparar: [`*${t.a?.t}* o ${t.b?.t?.toLowerCase()}`, `${t.a?.t} o ${t.b?.t?.toLowerCase()}. ¿Cuál sale más caro?`],
    funcion: [t.titulo, `${t.titulo}.`],
    adivina: [`¿*${eurV(t.precio || 0)}* por ${n}?`, `¿${eurV(t.precio || 0)} por ${n}? ¿Caro o barato?`],
    quiz: [`¿*${t.a?.t}* o ${t.b?.t?.toLowerCase()}?`, `¿Qué cuesta más: ${t.a?.t?.toLowerCase()} o ${t.b?.t?.toLowerCase()}?`],
    ranking: t.modo === 'escalera' ? [`${t.items?.length} precios de ${t.sector?.toLowerCase()}, del más *barato* al más caro`, `${t.items?.length} precios de ${t.sector?.toLowerCase()}, del más barato al más caro.`] : [`Lo *más ${t.modo === 'caros' ? 'caro' : 'barato'}* en ${t.sector?.toLowerCase()}`, `Lo más ${t.modo === 'caros' ? 'caro' : 'barato'} en ${t.sector?.toLowerCase()}.`],
    provincia: [`¿Dónde se paga más por *${n}*?`, `¿Dónde se paga más por ${n}?`],
    consejos: [`Antes de pagar *${n}*`, `Antes de pagar ${n}, mira esto.`],
    factura: [`¿*${eurV(t.precio || 0)}* por ${n}?`, `Factura real: ${eurV(t.precio || 0)} por ${n}. ¿Caro o normal?`],
    trio: [`${t.nombre}: la *barata*, la normal y la cara`, `Tres precios reales de ${n}: la barata, la normal y la cara.`],
    anuncio: [`Lo que *anuncian* y lo que se paga: ${n}`, `${t.nombre}: lo que anuncian y lo que acaba pagando la gente.`],
    antes: [`${t.nombre}: ¿cuánto ha *subido*?`, `${t.nombre}. ¿Cuánto ha subido?`],
    calculadora: [t.q?.titulo?.replace(/(\S+)\?$/, '*$1*?') || 'Haz la *cuenta*', `${t.q?.titulo || 'Haz la cuenta'} Vamos a hacer la cuenta con precios reales.`],
    esnormal: [`¿Es *normal* lo que te cobran por ${n}?`, `${t.q?.pregunta || `¿Es normal lo que te cobran por ${n}?`} Vamos a verlo con precios reales.`],
  }[t.tipo] ?? ['Precios reales', 'Precios reales.']
  const voces = e.map(x => {
    if (x.tipo === 'pregunta') return { voz: g[1], texto: g[0] }
    if (x.tipo === 'opciones') return typeof x.items[0] === 'number' ? { voz: `¿${x.items.map(eurV).join(', ')}?`, texto: 'Lo normal en España' } : { voz: '¿Caro, normal o barato?', texto: '¿Tú qué dices?' }
    if (x.tipo === 'cifra' && t.tipo === 'calculadora') return { voz: `${x.arriba} ${eurV(x.valor)}, ${x.abajo}.` }
    if (x.tipo === 'cifra') return { voz: x.golpe && x.arriba === 'Y hay quien pagó' ? `Y hay quien pagó ${eurV(x.valor)}.` : x.arriba === 'Lo normal' ? `Lo normal: ${eurV(x.valor)}.` : x.pre === '×' ? `${x.arriba} ${String(x.valor).replace('.', ',')} veces ${x.abajo}.` : x.suf === ' %' ? `${x.arriba} un ${x.valor} % ${x.abajo}.` : `${x.arriba} ${x.pre || ''}${eurV(x.valor)} ${x.abajo || ''}.`.replace(' .', '.') }
    if (x.tipo === 'nube') return { voz: `Con ${st.n} precios reales, la mitad paga entre ${eurV(st.p25)} y ${eurV(st.p75)}.` }
    if (x.tipo === 'presupuesto') return { voz: t.tipo === 'calculadora' ? `Un ejemplo: ${t.q.caso}. ${t.q.totalTxt}, ${eurV(t.q.total)}.` : `Lo normal son ${eurV(st.med)}.` }
    if (x.tipo === 'sello') return { voz: { BARATO: 'Le ha salido barato.', NORMAL: 'Es un precio normal.', CARO: 'Ha pagado bastante más de lo normal.' }[x.texto] }
    if (x.tipo === 'duelo') return { voz: `${x.items[0].t}: ${eurV(x.items[0].v)}. ${x.items[1].t}: ${eurV(x.items[1].v)}.` }
    if (x.tipo === 'escalera') return { voz: x.items.map(y => `${y.t}, ${eurV(y.v)}.`).join(' ') }
    if (x.tipo === 'puntos' && t.tipo === 'calculadora') return { voz: 'Y antes de pagar, mira esto.', items: x.items }
    if (x.tipo === 'puntos') return { voz: t.tipo === 'funcion' ? t.puntos.join('. ') + '.' : t.tipo === 'esnormal' ? 'Y ojo, porque esto no es normal.' : 'Antes de aceptar, haz esto.', items: x.items || (t.tipo === 'esnormal' ? ['Un precio que no te dijeron', 'Factura sin desglose', 'Extras que no pediste'] : t.tipo === 'anuncio' && t.gen.med > t.tar.med ? ['Pregunta qué no incluye', 'Ojo con la urgencia', 'Pide el total por escrito'] : ['Pide el desglose por escrito', 'Pregunta qué incluye', 'Compara con lo que paga la gente']) }
    if (x.tipo === 'movil' || x.tipo === 'factura') return { voz: 'Así de fácil.' }
    if (t.tipo === 'calculadora') return { voz: 'Hazla con tus números en precio pagado punto es.', texto: 'Hazla con *tus números*' }
    return { voz: '¿Y tú cuánto pagaste? Compáralo en precio pagado punto es.', texto: x.texto || '¿Cuánto pagaste *tú*?' }
  })
  if (t.tipo === 'calculadora') return { escenas: e.map((x, i) => ({ ...x, ...voces[i], texto: voces[i].texto ?? x.texto })), caption: `${g[0].replace(/\*/g, '')}\n\nUn ejemplo hecho con la calculadora de Precio Pagado, con precios reales. Hazla con tus números, gratis, en preciopagado.es (enlace en el perfil).`, hashtags: ['preciopagado', 'ahorro', 'consumo', 'calculadora'] }
  return { escenas: e.map((x, i) => ({ ...x, ...voces[i], texto: voces[i].texto ?? x.texto })), caption: `${g[0].replace(/\*/g, '')}\n\nPrecios reales que ha pagado la gente, sin nombres de negocios. ¿Cuánto pagaste tú? Compara tu presupuesto gratis en preciopagado.es (enlace en el perfil).`, hashtags: ['preciopagado', 'ahorro', 'consumo', 'presupuesto'] }
}

// Qué se ve en cada escena (para que la IA escriba la voz que le va)
const QUE_SE_VE = {
  pregunta: x => `gancho en letras enormes${x.chip ? ` con la etiqueta «${x.chip}»` : ''}. Escribe tú el texto de pantalla`,
  opciones: x => `juego: ${typeof x.items[0] === 'number' ? `tres respuestas (${x.items.map(eurV).join(', ')})` : 'tres botones Barato / Normal / Caro'}, cuenta atrás de 3 segundos y se marca la buena. Escribe tú un título corto`,
  cifra: x => `una cifra gigante que gira: «${x.arriba} ${x.pre || ''}${x.suf === ' €' || x.suf == null ? eurV(x.valor) : String(x.valor).replace('.', ',') + (x.suf || '')}»${x.abajo ? `, debajo «${x.abajo}»` : ''}`,
  nube: x => `los ${x.n} precios reales cayendo uno a uno sobre una regla, la franja de la mitad (${eurV(x.p25)}–${eurV(x.p75)}) y lo normal (${eurV(x.med)})`,
  presupuesto: x => `la factura en papel con ${x.lineas.map(l => `${l.t} ${eurV(l.v)}`).join(', ')}; se rodea el total y se pega «${x.pega}»`,
  plano: x => `dibujo animado (${x.set}, cámara ${x.camara})`,
  escena: x => x.dibujo === 'llamada' ? `dibujo animado: un móvil que suena, con el rótulo «${x.texto}»` : `dibujo animado de la situación (${x.dibujo}, ${x.cuando}, reloj a las ${x.hora}) con el rótulo «${x.texto.replace(/\*/g, '')}»`,
  sello: x => `sello estampado «${x.texto}»${x.abajo ? `, debajo «${x.abajo}»` : ''}`,
  duelo: x => `pantalla partida ${x.items.map(y => `${y.t} ${eurV(y.v)}`).join(' contra ')}, cuenta atrás de 2 segundos, giran las cifras y sale «${x.chip}»`,
  escalera: x => `barras de menos a más: ${x.items.map(y => `${y.t} ${eurV(y.v)}`).join(', ')}`,
  puntos: x => x.items ? `tres puntos: ${x.items.join('; ')}` : 'tres consejos cortos (escríbelos tú en items)',
  factura: () => 'una factura real que se tapa sola',
  movil: () => 'la web en un móvil',
  cta: () => 'cierre que invita a comentar cuánto pagó el que mira, con la web debajo. Escribe tú el texto de pantalla',
}

// Herramienta para la IA: voz por escena, textos de pantalla del gancho, el juego y el cierre, y caption
export function herramientaGuion(n) {
  return {
    name: 'guion', description: 'Devuelve el guion del vídeo',
    input_schema: { type: 'object', required: ['escenas', 'caption', 'hashtags'], properties: {
      escenas: { type: 'array', minItems: n, maxItems: n, items: { type: 'object', required: ['voz', 'texto'], properties: {
        voz: { type: 'string', description: 'Lo que cuenta la voz en esta escena: frases cortas y habladas, de 6 a 22 palabras (en la nube o la escalera, hasta 28). Puedes poner [pausa] justo antes de una revelación (como mucho una por escena).' },
        tono: { type: 'string', enum: ['intriga', 'sorpresa', 'explica', 'complice', 'energia', 'cierre'], description: 'Cómo se dice: intriga (gancho, misterio), sorpresa (revelación), explica (el porqué), complice (consejo de amigo), energia (ritmo alto), cierre.' },
        texto: { type: 'string', description: 'Solo en «pregunta» (el gancho en pantalla, máximo 9 palabras, con 1 o 2 palabras clave entre *asteriscos*), «opciones» (título de máximo 5 palabras) y «cta» (pregunta para que comenten, máximo 6 palabras, con 1 palabra entre *asteriscos*). En el resto, vacío.' },
        items: { type: 'array', items: { type: 'string' }, maxItems: 3, description: 'Solo en escenas «puntos» sin puntos ya puestos: 3 consejos de máximo 6 palabras.' },
      } } },
      caption: { type: 'string', description: 'Texto de la publicación: 2-4 frases, primera frase gancho, una pregunta para que comenten y termina invitando a comprobar su presupuesto en preciopagado.es (enlace en el perfil). Sin hashtags.' },
      hashtags: { type: 'array', items: { type: 'string' }, maxItems: 6, description: 'Sin #, en minúsculas, en español.' },
    } },
  }
}
// mejores: ganchos de los vídeos que más han funcionado [{gancho, vistas, serie}]
export function promptGuion(t, e, mejores = [], consejos = []) {
  return `Eres el guionista de Precio Pagado, una web española que enseña lo que de verdad paga la gente por servicios (talleres, dentistas, veterinarios, cerrajeros, luz, fibra…) a partir de facturas reales, sin nombres de negocios. Escribes vídeos cortos (TikTok, Reels, Shorts) que se cuentan como una HISTORIA, al estilo de los canales que explican cosas curiosas: un narrador cercano que engancha, crea intriga y al final te deja algo útil. Nada de leer datos en fila.

Cada escena ya tiene su animación y sus cifras en pantalla. Tú escribes lo que cuenta la voz en cada una, con este arco a lo largo del vídeo:
1. GANCHO (primera escena): contraste o pregunta que choca, sin saludo ni «en este vídeo». Ej.: «Dos personas pagan por los frenos. Una, 81 euros. La otra… [pausa] 656.» o «¿950 euros por cambiar una correa?».
2. INTRIGA: deja una pregunta abierta para que se quede hasta el final («¿Cuál es lo normal? Ahora lo vemos», «¿Le cobraron de más? No tan rápido»).
3. REVELACIÓN: los datos reales, contados como un descubrimiento («Hemos juntado nueve facturas reales… y la mitad pagó entre 180 y 400»).
4. EL PORQUÉ: en una o dos frases, de qué suele depender el precio de ese trabajo (qué piezas entran, la urgencia, el material, la zona, qué incluye…). Conocimiento general y prudente («suele», «depende de»), sin cifras nuevas.
5. TRUCO: una cosa concreta que hacer antes de pagar, dicha como un amigo («pide que te guarden la pieza vieja»).
6. REMATE: pregunta directa para que comenten y di "precio pagado punto es". Si puedes, que conecte con el gancho.

Voz: español de España, frases cortas que se dicen de un tirón, ritmo de conversación, preguntas retóricas, alguna exclamación. Unas 80-110 palabras en total. Usa [pausa] antes de las revelaciones (como mucho una por escena). Marca en cada escena el tono con el que se dice.
${mejores.length ? `
Ganchos que mejor han funcionado hasta ahora (aprende de su tono y su estructura, no los copies):
${mejores.map(m => `- «${m.gancho}» (${m.serie}, ${m.vistas} vistas)`).join('\n')}
` : ''}${consejos.length ? `
Lo que hemos aprendido de las vistas de nuestros vídeos (aplícalo si encaja con este tema):
${consejos.map(c => `- ${c}`).join('\n')}
` : ''}
Reglas (si no se cumplen, el guion se descarta):
- Usa SOLO las cifras de estos hechos. No inventes cifras, porcentajes, fechas, lugares ni personas. Nada de «Juan» ni «una señora de Zaragoza»: como mucho «alguien» o «una persona».
- Nunca nombres negocios, marcas de talleres, clínicas ni compañías.
- Nunca digas «estafa», «timo», «timar» ni «robo». Di «cobrar de más», «pagar de más», «se fue de precio».
- Escribe las cantidades como en los hechos (por ejemplo "1.200 €" o "81 euros").
- No repitas en la voz lo que ya pone la pantalla palabra por palabra: cuéntalo.

Hechos:
${hechos(t).map(h => `- ${h}`).join('\n')}

Escenas (en este orden; escribe voz y tono para todas y texto solo donde se indica):
${e.map((x, i) => `${i + 1}. ${x.tipo}: ${(QUE_SE_VE[x.tipo] ?? (() => ''))(x)}`).join('\n')}`
}
// Vistas comparables entre vídeos: las que tenía a los 2-3 días (stats48, se guardan una vez) si ya están; si no, las de ahora
export const vistasDe = v => { const x = v.stats48 || v.stats || {}; return (x.yt ?? 0) + (x.ig ?? 0) }

// Los vídeos que mejor han funcionado, para que la IA aprenda de sus ganchos
export function mejoresGanchos(videos, n = 6) {
  const vistas = vistasDe
  return videos.filter(v => v.stats && v.estado !== 'error' && (v.gancho || v.caption) && vistas(v) > 0)
    .sort((a, b) => vistas(b) - vistas(a)).slice(0, n)
    .map(v => ({ gancho: String(v.gancho || String(v.caption).split('\n')[0]).replace(/\*/g, '').slice(0, 90), vistas: vistas(v), serie: v.serie || serieDe(v.tipo) }))
}

// Cuánto rinde cada tipo de vídeo frente a la media (vistas de YouTube + Instagram a los pocos días).
// Hace falta un mínimo de vídeos para fiarse; se suaviza hacia 1 para que siga probando de todo.
export function rendimientoPorTipo(videos) {
  // Con el diseño nuevo, en cuanto haya bastantes vídeos suyos, se aprende solo de ellos
  const todos = videos.filter(v => v.stats && v.tipo && v.estado !== 'error'), nuevos = todos.filter(v => v.estilo === 2)
  const con = nuevos.length >= 6 ? nuevos : todos
  if (con.length < 6) return {}
  const vistas = vistasDe
  const media = con.reduce((a, v) => a + vistas(v), 0) / con.length || 1
  const por = {}
  for (const v of con) (por[v.tipo] ??= []).push(vistas(v))
  const r = {}
  for (const [t, xs] of Object.entries(por)) {
    const m = xs.reduce((a, x) => a + x, 0) / xs.length, k = 3 // con pocos vídeos de un tipo pesa más la media general
    r[t] = Math.max(0.5, Math.min(2, (m * xs.length + media * k) / (xs.length + k) / media))
  }
  return r
}

// De qué trata un vídeo: los trabajos ("sector/clave") y los sectores que salen en él.
// Se guarda en cada vídeo (temas, sectores); para los antiguos se deduce de su clave.
export function temasDeClave(clave = '') {
  const [tipo, ...resto] = String(clave).split(':'), r = resto.join(':')
  const trabajos = []
  if (['rango', 'extremos', 'comparar', 'provincia', 'consejos', 'trio', 'anuncio', 'antes', 'esnormal'].includes(tipo)) trabajos.push(r)
  else if (tipo === 'temporada') trabajos.push(r.split(':')[0])
  else if (tipo === 'historia') trabajos.push(r.split(':').pop())
  else if (tipo === 'adivina' || tipo === 'factura') { const [s, k] = r.split('/'); trabajos.push(`${s}/${k}`) }
  else if (tipo === 'par') { const [s, k1, k2] = r.split('/'); trabajos.push(`${s}/${k1}`, `${s}/${k2}`) }
  else if (tipo === 'quiz') trabajos.push(...r.split('|'))
  const sectores = tipo === 'ranking' ? [r.split(':')[0]] : [...new Set(trabajos.map(x => x.split('/')[0]))]
  return { trabajos: trabajos.filter(x => /^[a-z_]+\/[a-z0-9_]+$/.test(x)), sectores: sectores.filter(Boolean) }
}
export function temasDe(t) {
  const base = temasDeClave(t.clave)
  if (t.tipo === 'calculadora' || t.tipo === 'reclamar') return { trabajos: [], sectores: t.sector ? [t.sector] : [] }
  if (t.tipo === 'historia') return { trabajos: [`${t.s}/${t.k}`], sectores: [t.s] }
  if (t.tipo === 'hoy' && t.s && t.k) return { trabajos: [`${t.s}/${t.k}`], sectores: [t.s] }
  if (t.tipo === 'ranking') return { trabajos: (t.items ?? []).map(x => x.c).filter(Boolean), sectores: base.sectores }
  return base
}

// ---------- Repaso semanal: la IA mira cómo ha ido cada vídeo y decide qué hacer más ----------
// Una sola llamada barata a la semana con una tabla corta (un vídeo por línea); lo que decide se guarda en config/estrategiaVideos
export const TIPOS_VIDEO = ['adivina', 'quiz', 'ranking', 'provincia', 'consejos', 'temporada', 'rango', 'extremos', 'comparar', 'par', 'hoy', 'factura', 'trio', 'anuncio', 'antes', 'esnormal', 'calculadora', 'reclamar', 'historia']
const horaMadrid = d => d ? d.toLocaleString('es-ES', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }) : '?'
export function filasEstratega(videos, ahora = Date.now()) {
  return videos.filter(v => v.stats && v.tipo && v.estado !== 'error').map(v => {
    const c = v.creado?.toDate?.() ?? null, dias = c ? (ahora - c.getTime()) / 864e5 : 0
    const x = v.stats48 || v.stats, cuando = v.stats48 ? 'a 2-3 días' : `a ${Math.round(dias)} días`
    const extra = [x.igAlcance != null && `alcance IG ${x.igAlcance}`, x.igCompartidos != null && `compartido ${x.igCompartidos}`, x.igGuardados != null && `guardado ${x.igGuardados}`, x.igSegundos != null && `visto de media ${x.igSegundos} s`, x.ytMegusta != null && `me gusta YT ${x.ytMegusta}`, x.ytComentarios != null && `coment. YT ${x.ytComentarios}`].filter(Boolean).join(', ')
    return `- ${horaMadrid(c)} | ${v.tipo} (${v.serie || serieDe(v.tipo)}) | ${(v.sectores ?? []).join('+') || '-'} | «${String(v.gancho || String(v.caption || '').split('\n')[0]).replace(/\*/g, '').slice(0, 80)}» | YouTube ${x.yt ?? 0}, Instagram ${x.ig ?? 0} vistas ${cuando}${extra ? ` (${extra})` : ''}`
  })
}
export const herramientaEstrategia = {
  name: 'estrategia', description: 'Lo que hay que hacer más y menos en los próximos vídeos',
  input_schema: { type: 'object', required: ['pesos', 'sectores', 'consejos', 'resumen'], properties: {
    pesos: { type: 'object', description: 'Peso de cada tipo de vídeo al elegir tema: 1 = normal, entre 0.5 y 2. Pon solo los tipos de los que haya datos.', additionalProperties: { type: 'number' } },
    sectores: { type: 'object', description: 'Peso por sector (clave del sector, p. ej. talleres), entre 0.6 y 1.6. Solo si se ve claro; si no, vacío.', additionalProperties: { type: 'number' } },
    consejos: { type: 'array', maxItems: 5, items: { type: 'string' }, description: 'Hasta 5 instrucciones concretas para el guionista (tipo de gancho, ritmo, qué contar primero…), de menos de 140 caracteres' },
    horas: { type: 'string', description: 'Qué horas o días funcionan mejor, en una frase, o «aún pocos datos»' },
    resumen: { type: 'string', description: 'Para el dueño, 3 o 4 frases sencillas sin jerga: qué funciona, qué no y qué se va a hacer distinto esta semana' },
  } },
}
export function promptEstrategia(filas, actual) {
  return `Eres el responsable de crecimiento de los vídeos cortos de Precio Pagado (precios reales de servicios en España, a partir de facturas) en YouTube Shorts, Instagram Reels y TikTok. Se publica solo, varias veces al día, con estos tipos de vídeo: ${TIPOS_VIDEO.map(t => `${t} (${serieDe(t)})`).join(', ')}.

Mira cómo le ha ido a cada vídeo y decide qué hacer más y qué menos. Las vistas no salen siempre a la misma edad: compáralas teniendo en cuenta los días. Lo más fiable es el tiempo visto y lo que se comparte o guarda; las vistas sueltas de un vídeo pueden ser suerte.

Sé prudente: con pocos vídeos de un tipo, deja su peso cerca de 1 para que se siga probando, y nunca bajes nada de 0,5 (todo tiene que seguir saliendo de vez en cuando). Los consejos tienen que ser cosas que un guionista pueda aplicar (no «haz vídeos mejores») y no pueden pedir inventar cifras, nombrar negocios ni hablar de «estafas».
${actual ? `\nLo que se decidió la semana pasada (corrígelo si los datos dicen otra cosa):\n${actual}\n` : ''}
Vídeos (fecha y hora de Madrid | tipo | sector | gancho | resultados):
${filas.join('\n')}`
}
export function sanearEstrategia(x) {
  const num = (v, a, b) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : null
  const pesos = Object.fromEntries(Object.entries(x?.pesos ?? {}).filter(([k]) => TIPOS_VIDEO.includes(k)).map(([k, v]) => [k, num(v, 0.5, 2)]).filter(([, v]) => v != null))
  const sectores = Object.fromEntries(Object.entries(x?.sectores ?? {}).filter(([k]) => /^[a-z_]{2,30}$/.test(k)).map(([k, v]) => [k, num(v, 0.6, 1.6)]).filter(([, v]) => v != null))
  const consejos = (x?.consejos ?? []).map(c => String(c).replace(/\s+/g, ' ').trim().slice(0, 160)).filter(c => c && !/\b(estaf|tim[oa]|rob[oa])/i.test(c)).slice(0, 5)
  return { pesos, sectores, consejos, horas: String(x?.horas || '').slice(0, 200), resumen: String(x?.resumen || '').slice(0, 700) }
}
