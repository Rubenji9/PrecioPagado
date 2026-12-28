import { enlaceCompleto } from './ruta'
// El comprobador: "me piden X por Y, ¿es buen precio?". Es el producto principal.
// Une el catálogo de trabajos de todos los sectores, entiende texto libre y calcula el veredicto.
import { TRABAJOS, REGISTROS, CUENTA, PAGADO, SECTORES, valor, cuantil, veredicto, type Resumen, type Veredicto } from './datos'
import { FUENTES, gruposDe, esReclamacion, GRUPO_RECLAMADO, type InfoGrupo } from './fuentes'

export type Opcion = { sector: string; k: string; nombre: string; claves: string[] }

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// Palabras con las que la gente nombra los trabajos de taller
const CLAVES_TALLER: Record<string, string[]> = {
  embrague: ['embrague', 'bimasa'], distribucion: ['distribucion', 'correa de distribucion', 'kit de distribucion', 'bomba de agua'], aceite: ['aceite', 'revision del coche', 'revision', 'filtro de aceite', 'mantenimiento'],
  frenos: ['freno', 'frenos', 'pastillas', 'discos de freno'], amortiguadores: ['amortiguador', 'amortiguadores', 'suspension'], aire: ['aire acondicionado', 'climatizador', 'gas del aire', 'recarga de aire'],
  neumaticos: ['neumatico', 'neumaticos', 'ruedas', 'rueda'], bateria: ['bateria'], motor: ['turbo', 'inyector', 'inyectores', 'filtro de particulas', 'fap', 'egr'],
  diagnosis: ['diagnosis', 'diagnostico', 'testigo', 'luz del motor'], hora: ['hora de taller', 'mano de obra del taller', 'precio hora taller'], itv: ['itv'],
  lunas: ['parabrisas', 'luna del coche', 'luna delantera', 'luna trasera', 'impacto en la luna', 'cristal del coche'], chapa: ['chapa y pintura', 'pintar el paragolpes', 'pintar paragolpes', 'paragolpes', 'parachoques', 'pintar la puerta del coche', 'aleta', 'capo', 'bollo'],
  electricidad: ['bombilla', 'bombillas', 'faro', 'faros', 'luces led del coche', 'luces del coche', 'luces led', 'reglaje de faros', 'homologar faros'], llaves: ['llave del coche', 'copia de llave', 'mando del coche', 'llave con mando', 'programar llave', 'llave de coche'],
}

export const OPCIONES: Opcion[] = [
  ...TRABAJOS.map(t => ({ sector: 'talleres', k: t.k, nombre: t.nombre, claves: CLAVES_TALLER[t.k] ?? [norm(t.nombre)] })),
  ...Object.values(FUENTES).flatMap(s => s.items.map(i => ({ sector: s.k, k: i.k, nombre: i.nombre, claves: i.claves }))),
]
export const nombreSector = (k: string) => SECTORES.find(s => s.k === k)?.nombre ?? k

const empieza = (t: string, c: string) => new RegExp(`(^|[^a-z0-9])${c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(t)

// Sugerencias mientras se escribe: primero lo que empieza igual, luego lo que contiene
export function sugerir(q: string, sector?: string, max = 7): Opcion[] {
  const t = norm(q).trim()
  const base = sector ? OPCIONES.filter(o => o.sector === sector) : OPCIONES
  if (!t) return []
  const pal = t.split(/\s+/).filter(p => p.length > 1 && !/^\d/.test(p))
  const nota = (o: Opcion) => {
    const n = norm(o.nombre)
    let s = 0
    if (n.startsWith(t)) s += 100
    if (o.claves.some(c => t.includes(c) || c.startsWith(t))) s += 60
    for (const p of pal) { if (empieza(n, p)) s += 20; else if (n.includes(p)) s += 8; if (o.claves.some(c => empieza(c, p))) s += 12 }
    const sec = SECTORES.find(x => x.k === o.sector)
    if (!sector && sec?.claves.some(c => empieza(t, c))) s += 15
    return s
  }
  return base.map(o => ({ o, s: nota(o) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, max).map(x => x.o)
}

// Precio dentro de una frase: "me piden 1.200 € por el embrague"
export function precioEn(q: string): number | null {
  // Un número es precio si lleva € o no lleva otra unidad detrás ("38 años", "80 m2", "2 horas" no son precios)
  const xs = [...norm(q).matchAll(/(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:[.,](\d{1,2}))?\s*(€|eur(?:os?)?\b|anos?\b|años?\b|m2|m²|metros?\b|cv\b|km\b|kg\b|meses\b|mes\b|dias?\b|horas?\b|h\b|%)?/g)]
  const val = (m: RegExpMatchArray) => parseFloat(m[1].replace(/[.\s]/g, '') + (m[2] ? '.' + m[2] : ''))
  const conEuro = xs.find(m => m[3] && /^(€|eur)/.test(m[3]))
  if (conEuro) return val(conEuro)
  const libre = xs.find(m => !m[3])
  return libre ? val(libre) : null
}

// Frase libre → trabajo: el sector con más palabras coincidentes y, dentro, el trabajo más concreto
export function entender(q: string): Opcion | null {
  const t = norm(q)
  const directas = OPCIONES.flatMap(o => o.claves.map(c => ({ o, c }))).filter(x => empieza(t, x.c)).sort((a, b) => b.c.length - a.c.length)
  const sectores = SECTORES.map(s => ({ k: s.k, n: s.claves.filter(c => empieza(t, c)).length })).filter(x => x.n).sort((a, b) => b.n - a.n)
  if (sectores.length) { const d = directas.find(x => x.o.sector === sectores[0].k); if (d) return d.o }
  return directas[0]?.o ?? sugerir(q, undefined, 1)[0] ?? null
}

// Igual que entender(), pero dice si está seguro: solo cuando el texto nombra el trabajo (una de sus palabras clave
// o su nombre). Si no, el buscador pregunta a la IA antes de dar un resultado que no tiene que ver.
export function entenderSeguro(q: string, sector?: string): { op: Opcion | null; fuerte: boolean } {
  const t = norm(q)
  const base = sector ? OPCIONES.filter(o => o.sector === sector) : OPCIONES
  // Qué sector sugieren las palabras sueltas ("coche", "caldera", "perro"…): desempata cuando un mismo nombre existe en dos sectores
  // (el "aire acondicionado" del coche y el de casa)
  const sectores = sector ? [] : SECTORES.map(s => ({ k: s.k, n: s.claves.filter(c => empieza(t, c)).length })).filter(x => x.n).sort((a, b) => b.n - a.n)
  const delSector = <T extends { o: Opcion }>(xs: T[]) => (sectores.length && xs.find(x => x.o.sector === sectores[0].k)) || xs[0]
  const porNombre = base.filter(o => t.includes(norm(o.nombre))).sort((a, b) => b.nombre.length - a.nombre.length).map(o => ({ o }))
  const directas = base.flatMap(o => o.claves.map(c => ({ o, c }))).filter(x => empieza(t, x.c)).sort((a, b) => b.c.length - a.c.length)
  if (porNombre.length) {
    const n = delSector(porNombre)
    // Si el nombre es de otro sector distinto al que piden las palabras, manda una clave de ese sector
    const d = sectores.length && n.o.sector !== sectores[0].k ? directas.find(x => x.o.sector === sectores[0].k) : undefined
    return { op: (d ?? n).o, fuerte: true }
  }
  if (directas.length) return { op: delSector(directas).o, fuerte: true }
  return { op: sector ? sugerir(q, sector, 1)[0] ?? null : entender(q), fuerte: false }
}

// Variantes de un mismo trabajo de taller que cambian mucho el precio. Si el texto nombra una y hay datos
// suficientes, solo se compara con esa ("embrague con bimasa" no se mide contra embragues sin bimasa).
type Variante = { nombre: string; t: string[]; si: RegExp; no?: RegExp }
const SIN_BIMASA = /sin (el )?(volante )?(bimasa|motor)/
const VARIANTES: Record<string, Variante[]> = {
  embrague: [
    { nombre: 'Embrague sin bimasa', t: ['Embrague sin bimasa'], si: SIN_BIMASA },
    { nombre: 'Embrague con bimasa', t: ['Embrague con bimasa'], si: /bimasa|volante motor/, no: SIN_BIMASA },
  ],
  distribucion: [
    { nombre: 'Distribución sin bomba de agua', t: ['Solo correa'], si: /sin (la )?bomba|solo (la )?correa|solo (el )?kit/ },
    { nombre: 'Distribución con bomba de agua', t: ['Correa + bomba de agua'], si: /bomba/, no: /sin (la )?bomba/ },
  ],
  frenos: [
    { nombre: 'Discos y pastillas', t: ['Discos y pastillas', 'Discos y pastillas delanteros'], si: /disco/ },
    { nombre: 'Pastillas de las 4 ruedas', t: ['Pastillas 4 ruedas'], si: /(4|cuatro) ruedas|las (4|cuatro)|delanteras y traseras|traseras y delanteras/, no: /disco/ },
    { nombre: 'Pastillas de un eje', t: ['Pastillas un eje'], si: /pastilla/, no: /disco|(4|cuatro) ruedas|las (4|cuatro)|delanteras y traseras|traseras y delanteras/ },
  ],
  amortiguadores: [
    { nombre: 'Los 4 amortiguadores', t: ['Los 4'], si: /(4|cuatro|todos los) amortiguador/ },
    { nombre: 'Amortiguadores delanteros', t: ['Delanteros'], si: /delanter/ },
    { nombre: 'Amortiguadores traseros', t: ['Traseros'], si: /traser/ },
  ],
  motor: [
    { nombre: 'Turbo', t: ['Turbo'], si: /turbo/ },
    { nombre: 'Inyectores', t: ['Inyectores'], si: /inyector/ },
    { nombre: 'Limpieza del filtro de partículas', t: ['Filtro de partículas: limpieza'], si: /(limpi|regener)\w*.*(fap|dpf|particulas)|(fap|dpf|particulas).*(limpi|regener)/ },
    { nombre: 'Cambio del filtro de partículas', t: ['Filtro de partículas: cambio'], si: /fap|dpf|particulas/ },
  ],
  diagnosis: [
    { nombre: 'Revisión pre-ITV', t: ['Pre-ITV'], si: /pre.?itv/ },
    { nombre: 'Reparación electrónica', t: ['Reparación electrónica'], si: /centralita|reprogram|electronic/ },
  ],
}
const MIN_VARIANTE = 4
export function varianteDe(k: string, texto: string): Variante | null {
  const t = norm(texto)
  return (VARIANTES[k] ?? []).find(v => v.si.test(t) && !(v.no && v.no.test(t))) ?? null
}

export type Rango = { g: InfoGrupo; n: number; min: number; max: number }
export type Analisis = {
  op: Opcion; n: number; s: Resumen | null; valores: { v: number; fuerte: boolean; a: number | null }[]
  rangos: Rango[]; nota: string; preguntas: string[]; porHora: boolean
  // Años de los precios que cuentan para "lo habitual" y cuántos más antiguos se dejan fuera
  periodo: { desde: number | null; hasta: number | null; fuera: number; fueraPagados: number; anos: number | null }
  // Variante pedida en el texto: si se usó para comparar o si había pocos datos y se compara con todo
  variante: { nombre: string; usada: boolean } | null
}

// Lo más reciente manda: si hay al menos 5 precios de los últimos 3 años, solo cuentan esos;
// si no, los de los últimos 5 años; y si tampoco llegan, todos (y se dice desde cuándo son).
const AHORA = new Date().getFullYear()
export const anoDe = (f: string | undefined) => { const m = /^(\d{4})/.exec(f ?? ''); return m ? +m[1] : null }
function recientes<T extends { a: number | null }>(xs: T[]): { usados: T[]; anos: number | null } {
  for (const anos of [3, 5]) { const r = xs.filter(x => x.a != null && x.a > AHORA - anos); if (r.length >= 5) return { usados: r, anos } }
  return { usados: xs, anos: null }
}

// Los datos comparables de un trabajo: en talleres, pagados y presupuestos; en el resto, pagados, presupuestos y tarifas publicadas
export function analizar(op: Opcion, texto = ''): Analisis {
  let variante: Analisis['variante'] = null
  let valores: { v: number; fuerte: boolean; a: number | null }[] = [], rangos: Rango[] = [], nota = '', preguntas: string[] = [], porHora = false
  if (op.sector === 'talleres') {
    const t = TRABAJOS.find(x => x.k === op.k)!
    nota = t.incluye; preguntas = t.preguntas; porHora = !!t.porHora
    const base = REGISTROS.filter(r => r.g === op.k && CUENTA.includes(r.tr) && valor(r) != null)
    const vr = texto ? varianteDe(op.k, texto) : null
    const deVariante = vr ? base.filter(r => vr.t.includes(r.t)) : []
    if (vr) variante = { nombre: vr.nombre, usada: deVariante.length >= MIN_VARIANTE }
    valores = (variante?.usada ? deVariante : base).map(r => ({ v: valor(r)!, fuerte: PAGADO.includes(r.tr), a: anoDe(r.fe) }))
    if (op.k === 'itv') valores = REGISTROS.filter(r => r.g === 'itv' && r.p != null).map(r => ({ v: r.p!, fuerte: false, a: anoDe(r.fe) }))
    // Trabajos nuevos sin facturas todavía: al menos el rango de estudios y precios anunciados
    const refs = op.k === 'itv' || base.length ? [] : REGISTROS.filter(r => r.g === op.k && valor(r) != null)
    if (refs.length) rangos = [{ g: { k: 'estudio', nombre: 'Estudios y precios anunciados', corto: 'Estudio', color: '#B58A2E', texto: 'Aún no hay facturas de este trabajo: son medias de estudios y precios que publican talleres y tiendas.' }, n: refs.length, min: Math.min(...refs.map(r => r.mn ?? valor(r)!)), max: Math.max(...refs.map(r => r.mx ?? valor(r)!)) }]
  } else {
    const s = FUENTES[op.sector], it = s.items.find(i => i.k === op.k)!
    nota = it.nota
    const ps = s.datos.filter(x => x.t === op.k && x.p > 0)
    valores = ps.filter(x => (x.g === 'pagado' || x.g === 'sin') && !esReclamacion(x.fu)).map(x => ({ v: x.p, fuerte: x.g === 'pagado' && x.tp === 'pagado', a: anoDe(x.f) }))
    const rango = (g: InfoGrupo, v: number[]): Rango => ({ g, n: v.length, min: v.length ? Math.min(...v) : 0, max: v.length ? Math.max(...v) : 0 })
    rangos = [...gruposDe(s).map(g => rango(g, ps.filter(x => x.g === g.k && !esReclamacion(x.fu)).map(x => x.p))), rango(GRUPO_RECLAMADO, ps.filter(x => esReclamacion(x.fu)).map(x => x.p))].filter(r => r.n)
  }
  const todosV = valores, rec = recientes(valores)
  valores = rec.usados
  const v = valores.map(x => x.v), anos = valores.map(x => x.a).filter((x): x is number => x != null)
  const periodo = { desde: anos.length ? Math.min(...anos) : null, hasta: anos.length ? Math.max(...anos) : null, fuera: todosV.length - valores.length, fueraPagados: todosV.filter(x => x.fuerte).length - valores.filter(x => x.fuerte).length, anos: rec.anos }
  const s: Resumen | null = v.length ? { n: v.length, pagados: valores.filter(x => x.fuerte).length, min: Math.min(...v), max: Math.max(...v), med: cuantil(v, 0.5), p25: cuantil(v, 0.25), p75: cuantil(v, 0.75), pocos: v.length < 5, valores: v } : null
  return { op, n: v.length, s, valores, rangos, nota, preguntas, porHora, periodo, variante }
}

// Una cifra que no cuadra ni de lejos con lo que se paga (un cero de más, céntimos por euros…)
export const cifraRara = (a: Analisis, precio: number | null) => !!(precio && a.s && a.s.n >= 3 && (precio > a.s.max * 8 || precio < a.s.min / 8))

export function juzgar(a: Analisis, precio: number | null): Veredicto | null {
  return precio && a.s ? veredicto(precio, a.s) : null
}

// Dónde cae un precio frente a un rango de referencia
export const frente = (p: number, r: { min: number; max: number }) => p < r.min ? 'por debajo' : p > r.max ? 'por encima' : 'dentro'

// Para saltar a la página con todos los casos
// La ITV tiene página propia (/itv); el resto, /sector/trabajo (talleres incluido)
export const paginaDe = (op: Opcion) => op.sector === 'talleres' && op.k === 'itv' ? 'itv' : `${op.sector}/${op.k}`

// ---------- Enlaces compartidos: #c=sector.trabajo.precio ----------
export const compartido: { v: { op: Opcion; precio: number | null } | null } = { v: null }
export function leerEnlace(h: string) {
  const m = /^c=([a-z]+)\.([a-z0-9_]+)(?:\.(\d+(?:\.\d{1,2})?))?$/.exec(h)
  const op = m && OPCIONES.find(o => o.sector === m[1] && o.k === m[2])
  return op ? { op, precio: m![3] ? parseFloat(m![3]) : null } : null
}
export const enlaceDe = (op: Opcion, precio: number | null) =>
  enlaceCompleto(`c=${op.sector}.${op.k}${precio ? '.' + Math.round(precio * 100) / 100 : ''}`, 'ref=compartido')

// Abre el resultado de un trabajo en el buscador principal (tarjetas de la portada)
export function abrirResultado(op: Opcion, precio: number | null = null) {
  compartido.v = { op, precio }
  dispatchEvent(new Event('pp-abrir'))
}
// Factura elegida en la portada: la recoge la página de subir
export const facturaPendiente: { f: File | null; resto?: File[]; descartadas?: number } = { f: null }
// Como mucho tantas facturas de golpe (el servidor lee 15 por hora y persona)
export const MAX_LOTE = 10
// Sector ya elegido al ir a subir la factura desde el comprobador o desde un recordatorio
export const sectorPendiente: { s: string } = { s: '' }

// "de 2022 a 2025 (sin contar 7 más antiguos)"
export function textoPeriodo(a: Analisis) {
  const { desde, hasta, fuera, fueraPagados, anos } = a.periodo
  if (!desde) return ''
  const r = desde === hasta ? `de ${desde}` : `de ${desde} a ${hasta}`
  // Se dice cuántos pagados quedan fuera para que cuadre con la ficha del trabajo, que los cuenta todos
  const pag = fueraPagados > 0 ? `, ${fueraPagados === fuera ? (fuera === 1 ? 'pagado' : 'todos pagados') : `${fueraPagados} de ellos ${fueraPagados === 1 ? 'pagado' : 'pagados'}`}` : ''
  return fuera > 0 && anos ? `${r} (sin contar ${fuera} de antes de ${AHORA - anos + 1}${pag}, para que pese lo reciente)` : r
}
export const anoCorte = (a: Analisis) => a.periodo.anos ? AHORA - a.periodo.anos + 1 : null
