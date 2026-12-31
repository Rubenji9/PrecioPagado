// Precios por provincia (/precios-en/madrid y /precios-en/madrid/dentistas).
// Cada trabajo se enseña con el dato más cercano que sea fiable: la provincia si tiene al menos 3 precios,
// si no la comunidad, y si no lo normal en España (las tarifas nacionales valen en todas partes). Siempre se dice cuál es.
// Lo usan la web y el generador de páginas para Google (scripts/paginas.ts), así los números son siempre los mismos.
import { todos, nombreSector, type Punto } from './todo'
import { OPCIONES, analizar, anoDe } from './comprobar'
import { SECTORES, cuantil, redondo } from './datos'
import { PROVINCIAS, CCAA, nombreProvincia, ccaaDeProvincia } from './geo'

export const MINIMO_LUGAR = 3      // precios para dar un número propio de la provincia o la comunidad
export const MIN_INDEXAR = 5       // precios propios para pedir a Google que enseñe la página
const FUERA = new Set(['seguros']) // los seguros no dependen de la provincia: tienen su página

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const slugProvincia = (c: string) => norm(nombreProvincia(c)).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const provinciaDeSlug = (s: string) => PROVINCIAS.find(p => slugProvincia(p.c) === s)?.c ?? ''
export const rutaProvincia = (c: string, sector?: string) => `precios-en/${slugProvincia(c)}${sector ? '/' + sector : ''}`

export type Nivel = 'provincia' | 'comunidad' | 'espana'
export type Fila = {
  sector: string; k: string; nombre: string
  nivel: Nivel; n: number; med: number; lo: number; hi: number; pocos: boolean
  local: number             // precios de la propia provincia
  nacional: number | null   // mediana en España, para comparar
  ratio: number | null      // provincia o comunidad frente a España (solo si el número es propio)
}

// Lo más reciente manda, igual que en el resto de la web: 3 años si hay 5 precios, si no 5 años, si no todos
function recientes(xs: Punto[]) {
  const hoy = new Date().getFullYear()
  for (const a of [3, 5]) { const r = xs.filter(x => (anoDe(x.fe) ?? 0) > hoy - a); if (r.length >= 5) return r }
  return xs
}
function estad(v: number[]) {
  const pocos = v.length < 5
  return { n: v.length, med: cuantil(v, 0.5), lo: pocos ? Math.min(...v) : cuantil(v, 0.25), hi: pocos ? Math.max(...v) : cuantil(v, 0.75), pocos }
}

// Lo normal en España de cada trabajo (una vez)
let memoNac: { n: number; m: Map<string, { med: number; lo: number; hi: number; n: number; pocos: boolean }> } | null = null
function nacionales() {
  const n = todos().length
  if (memoNac?.n === n) return memoNac.m
  const m = new Map<string, { med: number; lo: number; hi: number; n: number; pocos: boolean }>()
  for (const op of OPCIONES) {
    if (FUERA.has(op.sector)) continue
    const s = analizar(op).s
    if (s && s.n >= MINIMO_LUGAR) m.set(op.sector + '/' + op.k, { med: s.med, lo: s.pocos ? s.min : s.p25, hi: s.pocos ? s.max : s.p75, n: s.n, pocos: s.pocos })
  }
  memoNac = { n, m }
  return m
}

function filas(c: string, sector?: string): Fila[] {
  const ccaa = ccaaDeProvincia(c), nac = nacionales()
  const comp = todos().filter(x => x.comparable && !FUERA.has(x.sector) && (!sector || x.sector === sector))
  const porProv = new Map<string, Punto[]>(), porCcaa = new Map<string, Punto[]>()
  for (const x of comp) {
    const id = x.sector + '/' + x.k
    if (x.prov === c) porProv.set(id, [...(porProv.get(id) ?? []), x])
    if (x.ccaa === ccaa) porCcaa.set(id, [...(porCcaa.get(id) ?? []), x])
  }
  const out: Fila[] = []
  for (const op of OPCIONES) {
    if (FUERA.has(op.sector) || (sector && op.sector !== sector)) continue
    const id = op.sector + '/' + op.k, n0 = nac.get(id), lp = recientes(porProv.get(id) ?? []), cp = recientes(porCcaa.get(id) ?? [])
    const base = { sector: op.sector, k: op.k, nombre: op.nombre, local: (porProv.get(id) ?? []).length, nacional: n0?.med ?? null }
    if (lp.length >= MINIMO_LUGAR) { const e = estad(lp.map(x => x.p)); out.push({ ...base, nivel: 'provincia', ...e, ratio: n0 ? e.med / n0.med : null }) }
    else if (cp.length >= MINIMO_LUGAR) { const e = estad(cp.map(x => x.p)); out.push({ ...base, nivel: 'comunidad', ...e, ratio: n0 ? e.med / n0.med : null }) }
    else if (n0) out.push({ ...base, nivel: 'espana', n: n0.n, med: n0.med, lo: n0.lo, hi: n0.hi, pocos: n0.pocos, ratio: null })
  }
  const peso: Record<Nivel, number> = { provincia: 2, comunidad: 1, espana: 0 }
  return out.sort((a, b) => peso[b.nivel] - peso[a.nivel] || b.local - a.local || b.n - a.n)
}

// Cuánto más caro o barato es la provincia frente a España, con los trabajos que tienen número propio
function indice(fs: Fila[]) {
  const xs = fs.filter(f => f.nivel === 'provincia' && f.ratio && f.nacional)
  if (xs.length < 3) return null
  let s = 0, w = 0
  for (const f of xs) { const p = Math.min(f.n, 10); s += Math.log(f.ratio!) * p; w += p }
  return { ratio: Math.exp(s / w), trabajos: xs.length }
}

export type DatosProvincia = {
  c: string; nombre: string; slug: string; ccaa: string; nombreCcaa: string
  total: number; comparables: number; pagados: number; comunidad: number; nacionales: number
  filas: Fila[]; indice: { ratio: number; trabajos: number } | null
  sectores: { k: string; nombre: string; n: number; propias: number; pagina: boolean }[]
  locales: Punto[]   // todos los precios de la provincia, del más reciente al más antiguo
  vecinas: { c: string; nombre: string; n: number }[]
  indexar: boolean
}

let memoProv = new Map<string, DatosProvincia>(), memoN = -1
export function datosProvincia(c: string): DatosProvincia | null {
  if (!nombreProvincia(c)) return null
  const n = todos().length
  if (memoN !== n) { memoProv = new Map(); memoN = n }
  if (memoProv.has(c)) return memoProv.get(c)!
  const xs = todos().filter(x => !FUERA.has(x.sector))
  const locales = xs.filter(x => x.prov === c).sort((a, b) => (b.fe || '').localeCompare(a.fe || ''))
  const comparables = locales.filter(x => x.comparable).length
  const fs = filas(c)
  const sec = new Map<string, { n: number; propias: number }>()
  for (const x of locales) { const e = sec.get(x.sector) ?? { n: 0, propias: 0 }; e.n++; if (x.comparable) e.propias++; sec.set(x.sector, e) }
  const sectores = SECTORES.filter(s => !FUERA.has(s.k)).map(s => ({ k: s.k, nombre: s.nombre, n: sec.get(s.k)?.n ?? 0, propias: sec.get(s.k)?.propias ?? 0, pagina: (sec.get(s.k)?.n ?? 0) > 0 }))
    .sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'))
  const cuenta = new Map<string, number>()
  for (const x of xs) if (x.prov) cuenta.set(x.prov, (cuenta.get(x.prov) ?? 0) + 1)
  const ccaa = ccaaDeProvincia(c)
  const misma = PROVINCIAS.filter(p => p.ccaa === ccaa && p.c !== c)
  const mas = PROVINCIAS.filter(p => p.c !== c && p.ccaa !== ccaa).sort((a, b) => (cuenta.get(b.c) ?? 0) - (cuenta.get(a.c) ?? 0)).slice(0, Math.max(4, 8 - misma.length))
  const d: DatosProvincia = {
    c, nombre: nombreProvincia(c), slug: slugProvincia(c), ccaa, nombreCcaa: CCAA[ccaa] ?? '',
    total: locales.length, comparables, pagados: locales.filter(x => x.pagado).length, comunidad: locales.filter(x => x.com).length,
    nacionales: xs.filter(x => !x.prov && !x.ccaa).length,
    filas: fs, indice: indice(fs), sectores, locales,
    vecinas: [...misma, ...mas].map(p => ({ c: p.c, nombre: p.n, n: cuenta.get(p.c) ?? 0 })),
    indexar: comparables >= MIN_INDEXAR,
  }
  memoProv.set(c, d)
  return d
}

export function datosProvinciaSector(c: string, sector: string) {
  const d = datosProvincia(c), s = SECTORES.find(x => x.k === sector)
  if (!d || !s || FUERA.has(sector)) return null
  const locales = d.locales.filter(x => x.sector === sector)
  const fs = filas(c, sector)
  return { d, sector, nombreSector: s.nombre, ejemplo: s.ejemplo, filas: fs, indice: indice(fs), locales, comparables: locales.filter(x => x.comparable).length, pagados: locales.filter(x => x.pagado).length, indexar: locales.filter(x => x.comparable).length >= MIN_INDEXAR }
}

// Todas las provincias para el listado y el mapa
export function listadoProvincias() {
  return PROVINCIAS.map(p => { const d = datosProvincia(p.c)!; return { c: p.c, nombre: p.n, slug: d.slug, ccaa: p.ccaa, nombreCcaa: CCAA[p.ccaa] ?? '', total: d.total, comparables: d.comparables, pagados: d.pagados, indice: d.indice, indexar: d.indexar } })
}

// ---------- Textos que se reutilizan en la web y en el HTML para Google ----------
const mil = (n: number) => redondo(n).toLocaleString('es-ES', { useGrouping: 'always', maximumFractionDigits: 4 } as Intl.NumberFormatOptions)
export const eur = (n: number) => `${mil(n)} €`
export const rango = (lo: number, hi: number) => redondo(lo) === redondo(hi) ? eur(lo) : `${mil(lo)}–${eur(hi)}`
const entre = (lo: number, hi: number) => redondo(lo) === redondo(hi) ? eur(lo) : `entre ${mil(lo)} y ${eur(hi)}`
export const pct = (r: number) => Math.round(Math.abs(r - 1) * 100)
export function textoIndice(nombre: string, i: { ratio: number } | null) {
  if (!i) return ''
  const p = pct(i.ratio)
  return p < 3 ? `En ${nombre} se paga prácticamente lo mismo que en el resto de España.` : `En ${nombre} se paga de media un ${p} % ${i.ratio > 1 ? 'más' : 'menos'} que en el resto de España.`
}
export const textoNivel = (f: Fila, d: { nombre: string; nombreCcaa: string }) =>
  f.nivel === 'provincia' ? `${f.n} precios de ${d.nombre}` : f.nivel === 'comunidad' ? `${f.n} precios de ${d.nombreCcaa}` : `${f.n} precios de toda España`

// Preguntas frecuentes con datos (para la página y para los resultados de Google)
export function preguntasProvincia(d: DatosProvincia, sector?: string): { p: string; r: string }[] {
  const fs = (sector ? d.filas.filter(f => f.sector === sector) : d.filas).slice(0, 3)
  const q = fs.map(f => ({
    p: `¿Cuánto cuesta ${f.nombre.toLowerCase()} en ${d.nombre}?`,
    r: f.nivel === 'espana'
      ? `Aún no tenemos suficientes precios de ${d.nombre}. En España lo normal es ${entre(f.lo, f.hi)}${f.pocos ? '' : ` (la mitad paga en ese rango; la mediana es ${eur(f.med)})`}, con ${f.n} precios con su fuente.`
      : `Con ${textoNivel(f, d)}, lo normal es ${entre(f.lo, f.hi)}${f.pocos ? '' : ` y la mediana ${eur(f.med)}`}.${f.ratio && pct(f.ratio) >= 3 ? ` Es un ${pct(f.ratio)} % ${f.ratio > 1 ? 'más' : 'menos'} que la mediana de España.` : ''}`,
  }))
  if (!sector && d.indice) q.push({ p: `¿Es más caro ${d.nombre} que el resto de España?`, r: `${textoIndice(d.nombre, d.indice)} Lo calculamos con los ${d.indice.trabajos} trabajos que tienen al menos ${MINIMO_LUGAR} precios en la provincia, comparando cada uno con su mediana en España.` })
  q.push({ p: `¿De dónde salen estos precios?`, r: `De facturas que sube la gente, presupuestos y tarifas publicadas por los propios negocios, cada uno con su fuente. Nunca publicamos nombres ni datos personales, y cada zona junta precios de al menos 3 negocios.` })
  return q
}

// Lo que más se busca de cada sector, para el título de su página por provincia (así coincide con lo que la gente
// escribe en Google: «implantes dentales precio barcelona»). [palabras del título, trabajos para la descripción]
const BUSCADO: Record<string, [string[], string[]]> = {
  dentistas: [['implantes', 'ortodoncia', 'empastes'], ['implante_corona', 'empaste']],
  talleres: [['frenos', 'cambio de aceite', 'neumáticos'], ['frenos', 'aceite']],
  veterinarios: [['consulta', 'vacunas', 'esterilización'], ['consulta', 'vacuna']],
  hogar: [['fontanero por hora', 'desatascos', 'urgencias'], ['hora', 'desatasco']],
  cerrajeros: [['abrir una puerta', 'cambiar el bombín'], ['apertura', 'bombin']],
  reformas: [['reformar el baño', 'pintar', 'contenedor de escombros'], ['reforma_bano', 'pintar_habitacion']],
  climatizacion: [['revisión de la caldera', 'aire acondicionado'], ['revision_caldera', 'split_instalado']],
  electronica: [['pantalla de iPhone', 'batería del móvil'], ['pantalla_iphone', 'bateria_iphone']],
  electrodomesticos: [['reparar la lavadora', 'el frigorífico'], ['reparar_lavadora', 'reparar_frigorifico']],
  mudanzas: [['mudanza', 'guardamuebles'], ['local', 'guardamuebles']],
  peluqueria_canina: [['baño y corte', 'cortar las uñas'], ['corte_mediano', 'unas']],
  salud: [[], ['fisioterapia', 'psicologo']],  // el nombre del sector ya dice fisio, podólogo y psicólogo
  autoescuelas: [['carnet de coche', 'clases prácticas'], ['carnet', 'practica']],
  funerarias: [['entierro', 'incineración'], ['entierro', 'incineracion']],
  opticas: [['gafas graduadas', 'progresivas'], ['gafas_graduadas', 'progresivas']],
  tramites: [['testamento', 'cambiar el coche de nombre'], ['testamento', 'transferencia']],
}
function cabeceraSector(x: NonNullable<ReturnType<typeof datosProvinciaSector>>, d: DatosProvincia) {
  const [palabras, ks] = BUSCADO[x.sector] ?? [[], []]
  const lista = (ws: string[]) => ws.length > 1 ? `${ws.slice(0, -1).join(', ')} y ${ws[ws.length - 1]}` : ws[0]
  let t = `${x.nombreSector} en ${d.nombre}: cuánto se paga de verdad`
  for (let n = palabras.length; n >= 2; n--) { const c = `${x.nombreSector} en ${d.nombre}: precio de ${lista(palabras.slice(0, n))}`; if (c.length <= 70) { t = c; break } }
  // En la descripción, lo normal de los trabajos más buscados, diciendo de dónde sale cada número
  const donde = (f: Fila) => f.nivel === 'provincia' ? `en ${d.nombre}` : f.nivel === 'comunidad' ? `en ${d.nombreCcaa}` : 'en España'
  const fs = ks.map(k => x.filas.find(f => f.k === k)).filter((f): f is Fila => !!f)
  const datos = fs.map(f => `${f.nombre.replace(/\s*\(.*\)$/, '').toLowerCase()}, ${eur(f.med)} ${donde(f)}`).join('; ')
  const dsc = datos ? `Lo normal: ${datos}. ${x.comparables ? `${x.comparables} ${x.comparables === 1 ? 'precio' : 'precios'} de ${d.nombre}` : 'Precios reales'} ${x.comparables === 1 ? 'comparado' : 'comparados'} con el resto de España, cada uno con su fuente.`
    : `Lo que se paga en ${d.nombre} por ${x.ejemplo.toLowerCase()}${x.comparables ? `: ${x.comparables} precios de la provincia` : ''}, comparados con el resto de España. Cada precio con su fuente.`
  return { t, d: dsc }
}

// Título, descripción e indexación de cada dirección /precios-en/…
export function cabeceraProvincia(h: string): { t: string; d: string; indexar: boolean } | null {
  const [a, b, s] = h.split('/')
  if (a !== 'precios-en') return null
  if (!b) return { t: 'Precios por provincia: lo que se paga en cada sitio de España', d: 'Lo que paga la gente en tu provincia por talleres, dentistas, veterinarios, reformas y más, comparado con el resto de España. Cada precio con su fuente.', indexar: true }
  const c = provinciaDeSlug(b), d = c ? datosProvincia(c) : null
  if (!d) return null
  if (s) {
    const x = datosProvinciaSector(c, s)
    if (!x) return null
    return { ...cabeceraSector(x, d), indexar: x.indexar }
  }
  const top = d.filas.filter(f => f.nivel !== 'espana').slice(0, 3).map(f => f.nombre.toLowerCase())
  return {
    t: `Precios en ${d.nombre}: lo que paga la gente de verdad`,
    d: `${d.total ? `${d.total} precios de ${d.nombre}${top.length ? ` (${top.join(', ')}…)` : ''} comparados` : `Lo que se paga en ${d.nombre}, comparado`} con el resto de España. ${textoIndice(d.nombre, d.indice)} Cada precio con su fuente.`.replace(/\s+/g, ' ').trim(),
    indexar: d.indexar,
  }
}

export { nombreSector }
