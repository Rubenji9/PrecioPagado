// Vídeos diarios para Instagram: elegir el tema del día, calcular las cifras y escribir el guion.
// Las cifras las calcula siempre el código; la IA solo escribe el texto (y se comprueba que no invente números).
import { readFileSync } from 'node:fs'
const DATOS = JSON.parse(readFileSync(new URL('./videos.json', import.meta.url)))

export const eurV = v => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export function estad(vs) {
  const o = vs.filter(v => v > 0).sort((a, b) => a - b), n = o.length
  if (!n) return null
  const pc = k => o[Math.min(n - 1, Math.max(0, Math.round(k * (n - 1))))]
  return { n, min: o[0], p25: pc(0.25), med: pc(0.5), p75: pc(0.75), max: o[n - 1] }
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
  { id: 'votar', titulo: 'Tú decides lo siguiente', ruta: '/lo-que-viene', puntos: ['Seguros, luz, el banco…', 'Vota lo que quieres comparar', 'Lo construimos en ese orden'] },
  { id: 'misfacturas', titulo: 'Mira a cuánta gente ayudas', ruta: '/mis-facturas', puntos: ['Sube tu factura', 'Se publica sin tus datos', 'Ves cuánta gente compara con tu precio'] },
]

// Elige el tema del día. historial: [{tipo, clave, creado(ms)}] de los últimos vídeos (más reciente primero)
export function elegirTema(o) { return elegirTemas(o)[0] ?? null }
// Series: cada tipo de vídeo pertenece a una serie con su propio número de episodio
export const serieDe = tipo => ({ adivina: '¿Caro o barato?', quiz: '¿Qué es más caro?', ranking: 'Top precios', provincia: '¿Dónde se paga más?', consejos: 'Antes de pagar' })[tipo] || '¿Cuánto cuesta?'
const provinciaDe = l => { const x = String(l || '').split(',').pop().trim(); return /^(no consta|españa|)$/i.test(x) ? '' : x }
// Generador pseudoaleatorio con semilla (cada día y turno sale una muestra distinta, pero repetible)
const azar = semilla => () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648 }

export function elegirTemas({ publicados, recientes, historial, nombres, sectores, provincias, ahora = new Date(), slot = 0, rendimiento = {} }) {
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
    for (const [modo, tres] of [['caros', orden.slice(0, 3)], ['baratos', orden.slice(-3).reverse()]]) {
      const c = `ranking:${sec}:${modo}`
      if (usado(c) < 0) opciones.push({ tipo: 'ranking', clave: c, peso: 2.5, modo, sector: sectorDe(sec), items: tres.map(x => ({ t: x.nombre, v: x.st.med, n: x.st.n, c: x.c })) })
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
  // Se prefiere el tipo que hace más que no sale; dentro, el más pesado; y se varía con el día y el turno
  const semilla = Math.floor(ahora.getTime() / 864e5) * 7 + slot
  // Aprende de las vistas: el peso de cada tipo se multiplica por cómo le ha ido (0,5 a 2; 1 si aún no hay datos)
  const nota = o => o.peso * 10 * (rendimiento[o.tipo] ?? 1) + Math.min(recienteTipo(o.tipo), 6) * 8 + ((semilla * 31 + o.clave.length * 17 + o.clave.charCodeAt(o.clave.length - 1)) % 13)
  return opciones.sort((a, b) => nota(b) - nota(a))
}

// Resumen de una línea de un tema (para que la IA elija entre varios)
export const resumenTema = t => `[${serieDe(t.tipo)}] ${hechos(t).join(' ')}`.slice(0, 400)

// Esqueleto de escenas con las cifras ya puestas. La IA rellena "voz" y "texto".
export function esqueleto(t) {
  const marca = (p, st) => p <= st.p25 ? 'barato' : p >= st.p75 * 1.15 ? 'caro' : 'normal'
  if (t.tipo === 'hoy') return [
    { tipo: 'gancho' },
    { tipo: 'precio', nombre: t.nombre, valor: t.precio, lugar: [t.lugar, t.cuando].filter(Boolean).join(' · '), chip: 'Pagado de verdad' },
    { tipo: 'rango', nombre: t.nombre, ...t.st, marca: t.precio },
    { tipo: 'veredicto', tono: marca(t.precio, t.st) },
    { tipo: 'cierre' },
  ]
  if (t.tipo === 'rango' || t.tipo === 'temporada') return [
    { tipo: 'gancho' },
    { tipo: 'rango', nombre: t.nombre, ...t.st },
    { tipo: 'comparar', items: [{ t: 'Lo más barato', v: t.st.min }, { t: 'Lo normal', v: t.st.med }, { t: 'Lo más caro', v: t.st.max }] },
    { tipo: 'cierre' },
  ]
  if (t.tipo === 'extremos') return [
    { tipo: 'gancho' },
    { tipo: 'comparar', items: [{ t: 'Lo más barato', v: t.st.min }, { t: 'Lo más caro', v: t.st.max }], chip: `×${String(t.veces).replace('.', ',')}` },
    { tipo: 'rango', nombre: t.nombre, ...t.st },
    { tipo: 'cierre' },
  ]
  if (t.tipo === 'comparar') return [
    { tipo: 'gancho' },
    { tipo: 'comparar', items: [t.a, t.b], chip: `+${Math.round((Math.max(t.a.v, t.b.v) / Math.min(t.a.v, t.b.v) - 1) * 100)} %` },
    { tipo: 'lista' },
    { tipo: 'cierre' },
  ]
  if (t.tipo === 'adivina') return [
    { tipo: 'gancho' },
    { tipo: 'precio', nombre: t.nombre, valor: t.precio, lugar: [t.lugar, t.anio].filter(Boolean).join(' · '), chip: t.pagado ? 'Pagado de verdad' : 'Presupuesto real' },
    { tipo: 'rango', nombre: t.nombre, ...t.st, marca: t.precio },
    { tipo: 'veredicto', tono: marca(t.precio, t.st) },
    { tipo: 'cierre' },
  ]
  if (t.tipo === 'quiz') return [
    { tipo: 'gancho' },
    { tipo: 'comparar', items: [{ t: t.b.t, v: t.b.v }, { t: t.a.t, v: t.a.v }], chip: `×${String(t.veces).replace('.', ',')}` },
    { tipo: 'cierre' },
  ]
  if (t.tipo === 'ranking' || t.tipo === 'provincia') return [
    { tipo: 'gancho' },
    { tipo: 'comparar', items: t.items.map(x => ({ t: x.t, v: x.v })) },
    ...(t.st ? [{ tipo: 'rango', nombre: t.nombre, ...t.st }] : []),
    { tipo: 'cierre' },
  ]
  if (t.tipo === 'consejos') return [
    { tipo: 'gancho' },
    { tipo: 'rango', nombre: t.nombre, ...t.st },
    { tipo: 'lista' },
    { tipo: 'cierre' },
  ]
  return [ // función
    { tipo: 'gancho' },
    t.factura ? { tipo: 'factura' } : { tipo: 'movil', ruta: t.ruta },
    { tipo: 'lista', items: t.puntos },
    { tipo: 'cierre' },
  ]
}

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
  if (t.tipo === 'ranking') f.push(`Lo ${t.modo === 'caros' ? 'más caro' : 'más barato'} en ${t.sector}, según lo que paga normalmente la gente: ${t.items.map((x, i) => `${i + 1}) "${x.t}": ${eurV(x.v)}`).join('; ')}.`)
  if (t.tipo === 'provincia') f.push(`Lo normal por "${t.nombre}" según dónde, con los precios que tenemos: ${t.items.map(x => `${x.t}: ${eurV(x.v)} (${x.n} precios)`).join('; ')}.`)
  if (t.tipo === 'consejos') f.push(`Escribe en la escena «lista» 3 consejos prácticos y generales, sin cifras, para no pagar de más por "${t.nombre}" (pedir desglose, comparar, preguntar qué incluye…).`)
  if (t.tipo === 'hoy') { const v = t.precio <= st.p25 ? 'barato' : t.precio >= st.p75 * 1.15 ? 'caro' : 'normal'; f.push(`Veredicto: ese precio es ${v} comparado con el resto.`) }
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
export function guionBase(t) {
  const st = t.st, e = esqueleto(t)
  const C = { voz: 'Compruébalo gratis en precio pagado punto es.', texto: 'Comprueba tu presupuesto' }
  const g = {
    hoy: [`¿${eurV(t.precio)} por ${t.nombre?.toLowerCase()}?`, `Alguien acaba de subir su factura: pagó ${eurV(t.precio)} por ${t.nombre?.toLowerCase()}${t.lugar ? ` en ${t.lugar}` : ''}.`],
    rango: [`¿Cuánto cuesta ${t.nombre?.toLowerCase()}?`, `¿Cuánto cuesta de verdad ${t.nombre?.toLowerCase()}? Lo hemos mirado en ${st?.n} precios reales.`],
    temporada: [t.gancho, `${t.gancho}. ¿Cuánto cuesta ${t.nombre?.toLowerCase()}?`],
    extremos: [`Mismo trabajo, ${String(t.veces).replace('.', ',')} veces más caro`, `Por ${t.nombre?.toLowerCase()} hay quien paga ${eurV(st?.min || 0)} y quien paga ${eurV(st?.max || 0)}.`],
    comparar: [`${t.a?.t} o ${t.b?.t?.toLowerCase()}`, `${t.nombre}: ¿${t.a?.t?.toLowerCase()} o ${t.b?.t?.toLowerCase()}?`],
    funcion: [t.titulo, `${t.titulo}.`],
    adivina: [`¿${eurV(t.precio || 0)} por ${t.nombre?.toLowerCase()}?`, `¿${eurV(t.precio || 0)} por ${t.nombre?.toLowerCase()}? ¿Caro o barato? Piénsalo.`],
    quiz: [`¿Qué es más caro?`, `¿Qué cuesta más: ${t.a?.t?.toLowerCase()} o ${t.b?.t?.toLowerCase()}?`],
    ranking: [`Lo ${t.modo === 'caros' ? 'más caro' : 'más barato'} en ${t.sector?.toLowerCase()}`, `Lo ${t.modo === 'caros' ? 'más caro' : 'más barato'} en ${t.sector?.toLowerCase()}, con precios reales.`],
    provincia: [`¿Dónde se paga más?`, `¿Dónde se paga más por ${t.nombre?.toLowerCase()}?`],
    consejos: [`Antes de pagar ${t.nombre?.toLowerCase()}`, `Antes de pagar ${t.nombre?.toLowerCase()}, mira esto.`],
  }[t.tipo]
  const voces = e.map(x => {
    if (x.tipo === 'gancho') return { voz: g[1], texto: g[0] }
    if (x.tipo === 'precio') return { voz: t.tipo === 'adivina' && !t.pagado ? 'Es un presupuesto real.' : 'Y lo ha pagado de verdad.', texto: t.nombre }
    if (x.tipo === 'rango') return { voz: `La mitad de la gente paga entre ${eurV(x.p25)} y ${eurV(x.p75)}.`, texto: 'Lo que paga la gente' }
    if (x.tipo === 'veredicto') return { voz: { barato: 'Así que le ha salido barato.', normal: 'Así que es un precio normal.', caro: 'Así que ha pagado bastante más de lo normal.' }[x.tono], texto: { barato: 'Barato', normal: 'Normal', caro: 'Caro' }[x.tono] }
    if (x.tipo === 'comparar' && t.tipo === 'quiz') return { voz: `${t.a.t}: ${eurV(t.a.v)}. ${t.b.t}: ${eurV(t.b.v)}.`, texto: 'Lo normal en cada uno' }
    if (x.tipo === 'comparar' && (t.tipo === 'ranking' || t.tipo === 'provincia')) return { voz: t.items.map(y => `${y.t}, ${eurV(y.v)}.`).join(' '), texto: t.tipo === 'provincia' ? 'Lo normal en cada sitio' : 'Lo normal que se paga' }
    if (x.tipo === 'comparar') return t.tipo === 'comparar' ? { voz: `${t.a.t}: ${eurV(t.a.v)}. ${t.b.t}: ${eurV(t.b.v)}.`, texto: 'Lo normal en cada uno' } : { voz: `Lo más barato, ${eurV(x.items[0].v)}. Lo más caro, ${eurV(x.items[x.items.length - 1].v)}.`, texto: 'Mismo trabajo' }
    if (x.tipo === 'lista') return { voz: t.tipo === 'funcion' ? t.puntos.join('. ') + '.' : 'Antes de aceptar un presupuesto, compáralo.', texto: '', items: x.items || ['Pide el desglose por escrito', 'Compara con lo que paga la gente', 'Pregunta qué incluye'] }
    if (x.tipo === 'movil' || x.tipo === 'factura') return { voz: 'Así de fácil.', texto: '' }
    return C
  })
  return { escenas: e.map((x, i) => ({ ...x, ...voces[i] })), caption: `${g[0]}\n\nPrecios reales que ha pagado la gente, sin nombres de negocios. Comprueba el tuyo gratis en preciopagado.es (enlace en el perfil).`, hashtags: ['preciopagado', 'ahorro', 'consumo', 'presupuesto'] }
}

// Herramienta para la IA: un texto por escena + caption
export function herramientaGuion(n) {
  return {
    name: 'guion', description: 'Devuelve el guion del vídeo',
    input_schema: { type: 'object', required: ['escenas', 'caption', 'hashtags'], properties: {
      escenas: { type: 'array', minItems: n, maxItems: n, items: { type: 'object', required: ['voz', 'texto'], properties: {
        voz: { type: 'string', description: 'Lo que dice la voz en esta escena. Máximo 22 palabras. Frases cortas, habladas.' },
        texto: { type: 'string', description: 'Texto grande en pantalla, máximo 6 palabras. Vacío si la escena ya se explica sola.' },
        items: { type: 'array', items: { type: 'string' }, maxItems: 3, description: 'Solo en escenas "lista": 3 puntos de máximo 6 palabras.' },
      } } },
      caption: { type: 'string', description: 'Texto de la publicación: 2-4 frases, primera frase gancho, termina invitando a comprobar su presupuesto en preciopagado.es (enlace en el perfil). Sin hashtags.' },
      hashtags: { type: 'array', items: { type: 'string' }, maxItems: 6, description: 'Sin #, en minúsculas, en español.' },
    } },
  }
}
export function promptGuion(t, e) {
  return `Eres guionista de Reels para Precio Pagado, una web española que enseña lo que de verdad paga la gente por servicios (talleres, dentistas, veterinarios, cerrajeros…) a partir de facturas reales, sin nombres de negocios.

Escribe un Reel de 12 a 20 segundos: cuanto más corto y con más ritmo, mejor. Español de España, con el tono de un creador de contenido de consumo: cercano, con energía y algo de chispa, como si se lo contaras a un amigo. Frases muy cortas, de 4 a 10 palabras, con ritmo; alguna pregunta directa al que mira («¿Tú cuánto pagaste?»). Nada de "¡Hola!" ni "en este vídeo". La primera frase tiene que enganchar en el primer segundo: empieza con la cifra más llamativa de los hechos en forma de pregunta (por ejemplo «¿115 € por abrir una puerta?»), sin nada antes. El texto en pantalla de esa primera escena lleva esa cifra. Sin exagerar ni asustar: los datos hablan solos.

Reglas:
- Usa SOLO estos hechos. No inventes cifras, porcentajes, fechas ni lugares. Si un número no está aquí, no lo pongas.
- Nunca nombres negocios, marcas de talleres, clínicas ni personas.
- La última escena invita a comprobar su presupuesto gratis en preciopagado.es. En la voz, di "precio pagado punto es".
- Escribe las cantidades como en los hechos (por ejemplo "1.200 €").

Hechos:
${hechos(t).map(h => `- ${h}`).join('\n')}

Escenas (en este orden; escribe voz y texto para cada una):
${e.map((x, i) => `${i + 1}. ${x.tipo}${x.tipo === 'rango' ? ' (barra con lo que paga la gente)' : x.tipo === 'comparar' ? ` (barras: ${(x.items || []).map(y => `${y.t} ${eurV(y.v)}`).join(', ')})` : x.tipo === 'veredicto' ? ` (veredicto: ${x.tono})` : x.tipo === 'lista' ? ' (3 puntos cortos)' : x.tipo === 'movil' ? ' (la web en un móvil)' : x.tipo === 'factura' ? ' (una factura que se tapa sola)' : ''}`).join('\n')}`
}

// Cuánto rinde cada tipo de vídeo frente a la media (vistas de YouTube + Instagram a los pocos días).
// Hace falta un mínimo de vídeos para fiarse; se suaviza hacia 1 para que siga probando de todo.
export function rendimientoPorTipo(videos) {
  const con = videos.filter(v => v.stats && v.tipo && v.estado !== 'error')
  if (con.length < 6) return {}
  const vistas = v => (v.stats.yt ?? 0) + (v.stats.ig ?? 0)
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
  if (['rango', 'extremos', 'comparar', 'provincia', 'consejos'].includes(tipo)) trabajos.push(r)
  else if (tipo === 'temporada') trabajos.push(r.split(':')[0])
  else if (tipo === 'adivina') { const [s, k] = r.split('/'); trabajos.push(`${s}/${k}`) }
  else if (tipo === 'par') { const [s, k1, k2] = r.split('/'); trabajos.push(`${s}/${k1}`, `${s}/${k2}`) }
  else if (tipo === 'quiz') trabajos.push(...r.split('|'))
  const sectores = tipo === 'ranking' ? [r.split(':')[0]] : [...new Set(trabajos.map(x => x.split('/')[0]))]
  return { trabajos: trabajos.filter(x => /^[a-z_]+\/[a-z0-9_]+$/.test(x)), sectores: sectores.filter(Boolean) }
}
export function temasDe(t) {
  const base = temasDeClave(t.clave)
  if (t.tipo === 'hoy' && t.s && t.k) return { trabajos: [`${t.s}/${t.k}`], sectores: [t.s] }
  if (t.tipo === 'ranking') return { trabajos: (t.items ?? []).map(x => x.c).filter(Boolean), sectores: base.sectores }
  return base
}
