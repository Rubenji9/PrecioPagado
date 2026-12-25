// Precios por zona aproximada. Cada zona junta precios de al menos 3 negocios distintos del sector, así se sabe
// cuánto se paga cerca de ti sin señalar a nadie. Las zonas las calcula el servidor (functions/zonas.js) con
// todos los precios, también los de las facturas, cuyo municipio exacto nunca sale de allí.
// Si no hay servidor (vista previa), se calculan aquí igual, solo con los precios de referencia.
import { cargarMunicipios, indice, municipioDe, km, type Muni } from './municipios'
import { todos, type Punto } from './todo'
import { cuantil } from './datos'
import { firebaseActivo, leerZonas } from './firebase'
import { conRutas } from './ruta'
import { CCAA, nombreProvincia, ccaaDeProvincia } from './geo'

export type Nivel = 'municipio' | 'alrededores' | 'provincia' | 'comunidad' | 'pais'
export type ZonaP = { id: string; nombre: string; nivel: Nivel; prov: string; lon: number; lat: number; x: number; y: number; r: number; munis: string[]; negocios: number; precios: number }
export type Celda = { zona: ZonaP; n: number; med: number; p25: number; p75: number; min: number; max: number; ratio: number; puntos: Punto[] }

export const MINIMO = 3
const RADIO = 30, RADIO_UNIR = 40, PESO_REF = 0.5

// ---------- Partición (igual que functions/zonas.js, solo con precios de referencia) ----------
function particion(sector: string, ms: Muni[], provs: string[], todosMunis: Muni[]): ZonaP[] {
  const porMuni = new Map<string, { m: Muni; refs: number; soloProv?: boolean }>()
  for (const m of ms) { const e = porMuni.get(m.id) ?? { m, refs: 0 }; e.refs++; porMuni.set(m.id, e) }
  type E = { m: Muni; refs: number; soloProv?: boolean }
  const peso = (es: E[]) => es.reduce((a, e) => a + e.refs, 0) * PESO_REF
  const zonas: { id: string; nombre: string; nivel: Nivel; es: E[] }[] = [], libres = new Set(porMuni.keys())
  const nueva = (es: E[], nombre: string, id: string, nivel: Nivel) => { zonas.push({ id, nombre, nivel, es }); es.forEach(e => libres.delete(e.m.id)) }
  const orden = [...porMuni.values()].sort((a, b) => b.refs - a.refs || a.m.n.localeCompare(b.m.n))
  for (const e of orden) if (peso([e]) >= MINIMO) nueva([e], e.m.n, `${sector}:m${e.m.id}`, 'municipio')
  for (const e of orden) {
    if (!libres.has(e.m.id)) continue
    const cerca = [...libres].filter(id => id !== e.m.id).map(id => porMuni.get(id)!).map(x => ({ x, d: km(e.m, x.m) })).filter(c => c.d <= RADIO).sort((a, b) => a.d - b.d)
    const g = [e]; for (const c of cerca) { if (peso(g) >= MINIMO) break; g.push(c.x) }
    if (peso(g) >= MINIMO) nueva(g, `${e.m.n} y alrededores`, `${sector}:a${e.m.id}`, 'alrededores')
  }
  for (const id of [...libres]) {
    const e = porMuni.get(id)!; let mejor: { z: typeof zonas[number]; d: number } | null = null
    for (const z of zonas) for (const x of z.es) { const d = km(e.m, x.m); if (d <= RADIO_UNIR && (!mejor || d < mejor.d)) mejor = { z, d } }
    if (mejor) { mejor.z.es.push(e); libres.delete(id) }
  }
  const resto = (clave: (e: E) => string, nombre: (c: string) => string, id: (c: string) => string, nivel: Nivel) => {
    const g = new Map<string, E[]>()
    for (const i of libres) { const e = porMuni.get(i)!, c = clave(e); if (c) g.set(c, [...(g.get(c) ?? []), e]) }
    for (const [c, es] of g) if (peso(es) >= MINIMO) nueva(es, nombre(c), id(c), nivel)
  }
  // Precios de los que solo se sabe la provincia: cuentan para el resto de su provincia
  for (const c of new Set(provs)) {
    const n = provs.filter(x => x === c).length, del = todosMunis.filter(m => m.prov === c), k = del.length || 1, f = (q: 'lon' | 'lat' | 'x' | 'y') => del.reduce((a, m) => a + m[q], 0) / k
    const id = `p${c}`; porMuni.set(id, { m: { id, n: '', o: '', prov: c, lon: f('lon'), lat: f('lat'), x: f('x'), y: f('y') }, refs: n, soloProv: true }); libres.add(id)
  }
  resto(e => e.m.prov, c => `Resto de ${nombreProvincia(c)}`, c => `${sector}:p${c}`, 'provincia')
  resto(e => ccaaDeProvincia(e.m.prov), c => `Resto de ${CCAA[c] ?? 'la comunidad'}`, c => `${sector}:c${c}`, 'comunidad')
  if (libres.size) nueva([...libres].map(i => porMuni.get(i)!), zonas.length ? 'Resto de España' : 'España', `${sector}:es`, 'pais')
  return zonas.map(z => {
    const tot = z.es.reduce((a, e) => a + e.refs, 0), med = (f: (e: E) => number) => z.es.reduce((a, e) => a + f(e) * e.refs, 0) / tot
    const lon = med(e => e.m.lon), lat = med(e => e.m.lat), provs = [...new Set(z.es.map(e => e.m.prov))]
    return { id: z.id, nombre: z.nombre, nivel: z.nivel, prov: provs.length === 1 ? provs[0] : '', lon, lat, x: med(e => e.m.x), y: med(e => e.m.y), r: Math.round(Math.max(4, ...z.es.filter(e => !e.soloProv).map(e => km({ lon, lat } as Muni, e.m))) + 3), munis: z.es.filter(e => !e.soloProv).map(e => e.m.id), negocios: Math.floor(peso(z.es)), precios: tot }
  })
}

// ---------- Carga ----------
let munis: Promise<{ ms: Muni[]; ix: Map<string, Muni[]>; porId: Map<string, Muni> }> | null = null
export function municipios() {
  munis ??= cargarMunicipios().then(ms => ({ ms, ix: indice(ms), porId: new Map(ms.map(m => [m.id, m])) }))
  return munis
}
const memo = new Map<string, Promise<ZonaP[]>>()
export function zonasDe(sector: string): Promise<ZonaP[]> {
  if (!memo.has(sector)) memo.set(sector, (async () => {
    const { ix } = await municipios()
    if (firebaseActivo && conRutas) {
      try { const z = await leerZonas(sector); if (z?.length) return z as ZonaP[] } catch { /* sin conexión: se calculan aquí */ }
    }
    const { ms: todosMunis } = await municipios()
    const xs = todos().filter(x => x.sector === sector && !x.zi).map(x => ({ x, m: municipioDe(ix, x.l, x.prov) }))
    return particion(sector, xs.filter(y => y.m).map(y => y.m!), xs.filter(y => !y.m && y.x.prov).map(y => y.x.prov), todosMunis)
  })())
  return memo.get(sector)!
}

// La zona de un precio: la que le puso el servidor; si no, la de su municipio; si no, la más cercana (25 km);
// si no, el resto de su provincia, de su comunidad o de España
export function zonaDePunto(x: Punto, zonas: ZonaP[], ix: Map<string, Muni[]>, porMuni: Map<string, ZonaP>): ZonaP | null {
  if (x.zi) return zonas.find(z => z.id === x.zi) ?? null
  const m = municipioDe(ix, x.l, x.prov)
  if (m) {
    const z = porMuni.get(m.id); if (z) return z
    let mejor: { z: ZonaP; d: number } | null = null
    for (const z2 of zonas) if (z2.nivel === 'municipio' || z2.nivel === 'alrededores') { const d = km(m, { lon: z2.lon, lat: z2.lat } as Muni) - z2.r; if (d <= 25 && (!mejor || d < mejor.d)) mejor = { z: z2, d } }
    if (mejor) return mejor.z
  }
  const prov = m?.prov || x.prov
  return zonas.find(z => z.nivel === 'provincia' && z.id.endsWith(`:p${prov}`))
    ?? zonas.find(z => z.nivel === 'comunidad' && z.id.endsWith(`:c${ccaaDeProvincia(prov)}`))
    ?? (prov || x.ccaa ? zonas.find(z => z.nivel === 'pais') ?? null : null)
}

// Lo que se paga por un trabajo en cada zona, comparado con lo normal en toda España
export async function preciosPorZona(sector: string, k: string) {
  const [zonas, { ix }] = await Promise.all([zonasDe(sector), municipios()])
  const porMuni = new Map(zonas.flatMap(z => z.munis.map(m => [m, z] as const)))
  const xs = todos().filter(x => x.sector === sector && x.k === k && x.comparable && x.p > 0)
  const nacional = xs.length ? cuantil(xs.map(x => x.p), 0.5) : 0
  const g = new Map<string, Punto[]>(), sinZona: Punto[] = []
  for (const x of xs) { const z = zonaDePunto(x, zonas, ix, porMuni); if (z) g.set(z.id, [...(g.get(z.id) ?? []), x]); else sinZona.push(x) }
  const celdas: Celda[] = [...g].map(([id, ps]) => {
    const v = ps.map(p => p.p), med = cuantil(v, 0.5)
    return { zona: zonas.find(z => z.id === id)!, n: v.length, med, p25: cuantil(v, 0.25), p75: cuantil(v, 0.75), min: Math.min(...v), max: Math.max(...v), ratio: nacional ? med / nacional : 1, puntos: ps.sort((a, b) => a.p - b.p) }
  }).sort((a, b) => b.n - a.n)
  return { zonas, celdas, nacional, total: xs.length, sinZona }
}

// La zona de un municipio que escribe la persona (o la más cercana con precios de ese trabajo)
export async function zonaDeMunicipio(sector: string, texto: string, celdas: Celda[]) {
  const { ix } = await municipios()
  const m = municipioDe(ix, texto)
  if (!m) return null
  const zonas = await zonasDe(sector)
  const dentro = zonas.find(z => z.munis.includes(m.id))
  const conPrecios = celdas.find(c => c.zona.id === dentro?.id)
  if (conPrecios) return { muni: m, celda: conPrecios, d: 0 }
  const locales = celdas.filter(c => c.zona.nivel === 'municipio' || c.zona.nivel === 'alrededores').map(c => ({ c, d: Math.max(0, km(m, { lon: c.zona.lon, lat: c.zona.lat } as Muni) - c.zona.r) })).sort((a, b) => a.d - b.d)
  if (locales[0] && locales[0].d <= 60) return { muni: m, celda: locales[0].c, d: Math.round(locales[0].d) }
  const resto = celdas.find(c => c.zona.id.endsWith(`:p${m.prov}`)) ?? celdas.find(c => c.zona.id.endsWith(`:c${ccaaDeProvincia(m.prov)}`)) ?? celdas.find(c => c.zona.nivel === 'pais')
  return resto ? { muni: m, celda: resto, d: -1 } : { muni: m, celda: null, d: -1 }
}

export const NIVEL: Record<Nivel, string> = { municipio: 'Municipio', alrededores: 'Varios municipios', provincia: 'Resto de la provincia', comunidad: 'Resto de la comunidad', pais: 'Resto de España' }
export const queEs = (z: ZonaP) => z.nivel === 'municipio' ? `${z.nombre} y su término municipal` : z.nivel === 'alrededores' ? `Municipios en unos ${z.r} km alrededor de ${z.nombre.replace(/ y alrededores$/, '')}` : z.nivel === 'pais' ? 'Precios sueltos de otros sitios, juntos para no señalar a nadie' : `Municipios de ${z.nombre.replace(/^Resto de /, '')} sin precios suficientes para tener zona propia`
