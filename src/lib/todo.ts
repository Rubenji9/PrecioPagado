// Vista única de todos los precios de todos los sectores, con su ubicación normalizada.
// La usan el mapa, los contadores, la cinta y los "últimos precios" del inicio.
import { REGISTROS, TRABAJOS, CUENTA, PAGADO, SECTORES, TIPO, valor, cuantil } from './datos'
import { FUENTES, gruposDe, grupoDe, esReclamacion } from './fuentes'
import { ubicar, CCAA } from './geo'

export type Punto = {
  sector: string; k: string; trabajo: string; d: string; p: number
  tipo: string           // Pagado, Presupuesto, Tarifa, Con seguro…
  pagado: boolean        // pagado de verdad (no presupuesto, tarifa ni estimación)
  comparable: boolean    // sirve para comparar zonas: pagado, presupuesto o tarifa publicada (nunca seguro, universidad, estudio ni guía)
  l: string; prov: string; ccaa: string; fe: string; fu: string; u: string
  zi: string             // zona aproximada que le ha puesto el servidor (precios de facturas); vacío en los de referencia
  n: string              // nota: en las facturas de la comunidad, el desglose («Incluye: …»)
  com: boolean           // subido por la comunidad (factura en Precio Pagado o recibo leído en Tus seguros)
  // Solo en talleres: variante del trabajo, tipo de taller, coche y desglose (mano de obra, horas, precio hora, piezas)
  sub?: string; taller?: string; coche?: string
  mo?: number | null; h?: number | null; ph?: number | null; pz?: number | null
}
export const DE_COMUNIDAD = /^(Factura subida a Precio Pagado|Recibo leído en Tus seguros)$/


let memo: { n: number; v: Punto[] } | null = null
export function todos(): Punto[] {
  const n = REGISTROS.length + Object.values(FUENTES).reduce((a, s) => a + s.datos.length, 0)
  if (memo?.n === n) return memo.v
  const v: Punto[] = []
  for (const r of REGISTROS) {
    const p = valor(r) ?? r.p
    if (p == null || r.g === 'itv') continue
    const u = ubicar(r.l)
    v.push({ sector: 'talleres', k: r.g, trabajo: TRABAJOS.find(t => t.k === r.g)?.nombre ?? r.g, d: r.d, p, tipo: TIPO[r.tr] ?? 'Referencia', pagado: PAGADO.includes(r.tr), comparable: CUENTA.includes(r.tr) && r.g !== 'hora', l: r.l, prov: u?.prov ?? '', ccaa: u?.ccaa ?? '', fe: r.fe, fu: r.fu, u: r.u, zi: r.zi ?? '', n: r.n ?? '', com: DE_COMUNIDAD.test(r.fu ?? ''), sub: r.t || '', taller: r.tt || '', coche: r.c || '', mo: r.mo, h: r.h, ph: r.ph, pz: r.pz })
  }
  for (const s of Object.values(FUENTES)) for (const x of s.datos) {
    const u = ubicar(x.l)
    v.push({ sector: s.k, k: x.t, trabajo: s.items.find(t => t.k === x.t)?.nombre ?? x.t, d: x.d, p: x.p, tipo: esReclamacion(x.fu) ? 'Reclamación' : x.tp === 'presupuesto' ? 'Presupuesto' : grupoDe(s, x.g).corto, pagado: x.g === 'pagado' && x.tp === 'pagado', comparable: (x.g === 'pagado' || x.g === 'sin') && x.p > 0 && !esReclamacion(x.fu), l: x.l, prov: u?.prov ?? '', ccaa: u?.ccaa ?? '', fe: /^\d{4}/.test(x.f) ? x.f : '', fu: x.fu, u: x.u, zi: x.zi ?? '', n: x.n ?? '', com: DE_COMUNIDAD.test(x.fu ?? '') })
  }
  memo = { n, v }
  return v
}

export const nombreSector = (k: string) => SECTORES.find(s => s.k === k)?.nombre ?? k
export const totales = () => { const t = todos(); return { precios: t.length, pagados: t.filter(x => x.pagado).length, sectores: SECTORES.length } }

// Trabajos de un sector que tienen algún precio comparable con comunidad, de más a menos
export function trabajosConZona(sector: string) {
  const c = new Map<string, { k: string; nombre: string; n: number }>()
  for (const x of todos()) if (x.sector === sector && x.comparable && x.ccaa) {
    const e = c.get(x.k) ?? { k: x.k, nombre: x.trabajo, n: 0 }; e.n++; c.set(x.k, e)
  }
  return [...c.values()].sort((a, b) => b.n - a.n)
}

export type Zona = { ccaa: string; nombre: string; n: number; med: number; ratio: number }
// Mediana por comunidad de un trabajo, comparada con la mediana de toda España (con o sin ubicación)
export function porComunidad(sector: string, k: string) {
  const xs = todos().filter(x => x.sector === sector && x.k === k && x.comparable)
  const nacional = xs.length ? cuantil(xs.map(x => x.p), 0.5) : 0
  const g = new Map<string, number[]>()
  for (const x of xs) if (x.ccaa) g.set(x.ccaa, [...(g.get(x.ccaa) ?? []), x.p])
  const zonas: Zona[] = [...g.entries()].map(([c, v]) => { const med = cuantil(v, 0.5); return { ccaa: c, nombre: CCAA[c], n: v.length, med, ratio: nacional ? med / nacional : 1 } })
  return { nacional, n: xs.length, conZona: zonas.reduce((a, z) => a + z.n, 0), zonas: zonas.sort((a, b) => b.med - a.med) }
}

// Cuántos precios (de cualquier tipo) tenemos de cada comunidad
export function cobertura(sector?: string) {
  const g = new Map<string, number>()
  for (const x of todos()) if (x.ccaa && (!sector || x.sector === sector)) g.set(x.ccaa, (g.get(x.ccaa) ?? 0) + 1)
  return g
}

// El precio pagado más reciente de cualquier sector (para el aviso del inicio)
export const ultimoPagado = () => todos().filter(x => x.fe && (x.pagado || (x.sector === 'talleres' && x.comparable))).sort((a, b) => b.fe.localeCompare(a.fe))[0]

// Brecha "por el mismo trabajo, hay quien paga más": 10% más barato frente a 10% más caro,
// siempre dentro del mismo tipo de precio (nunca se compara un seguro con un pagado).
export type Brecha = { sector: string; k: string; nombre: string; grupo: string; bajo: number; alto: number; veces: number; n: number }
export function brechas(): Brecha[] {
  const out: Brecha[] = []
  const add = (sector: string, k: string, nombre: string, grupo: string, v: number[]) => {
    if (v.length < (sector === 'talleres' ? 5 : 4)) return
    const bajo = cuantil(v, 0.1), alto = cuantil(v, 0.9)
    if (bajo > 0 && alto / bajo >= 1.5) out.push({ sector, k, nombre, grupo, bajo, alto, veces: alto / bajo, n: v.length })
  }
  // En talleres, solo trabajos con unidades comparables (la diagnosis mezcla reparaciones; los neumáticos, ruedas sueltas y juegos)
  for (const t of TRABAJOS) if (!t.porHora && !['itv', 'diagnosis', 'neumaticos'].includes(t.k)) add('talleres', t.k, t.nombre, 'Pagados y presupuestos', REGISTROS.filter(r => r.g === t.k && CUENTA.includes(r.tr) && r.p != null).map(r => r.p!))
  for (const s of Object.values(FUENTES)) for (const it of s.items) for (const g of gruposDe(s)) {
    if (g.k === 'guia' || g.k === 'estudio') continue
    add(s.k, it.k, it.nombre, g.nombre, s.datos.filter(x => x.t === it.k && x.g === g.k && x.tp !== 'presupuesto' && x.p > 0).map(x => x.p))
  }
  // Las 3 más llamativas de talleres y la mejor de cada otro sector
  const tal = out.filter(b => b.sector === 'talleres').sort((a, b) => b.veces - a.veces).slice(0, 3)
  const otros = out.filter(b => b.sector !== 'talleres' && b.veces >= 2)
  const resto = [...new Set(otros.map(b => b.sector))].map(s => otros.filter(b => b.sector === s).sort((a, b) => b.veces - a.veces)[0])
  return [...tal, ...resto].sort((a, b) => b.veces - a.veces)
}
