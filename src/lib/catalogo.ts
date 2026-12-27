// Catálogo común de todos los sectores (talleres incluido) para las páginas de sector y las tarjetas:
// cada trabajo con lo habitual, sus precios agrupados por tipo y cada precio con su fuente.
import { SECTORES, TRABAJOS, cuantil, redondo } from './datos'
import { FUENTES } from './fuentes'
import { todos, type Punto } from './todo'
import { OPCIONES, analizar, type Opcion, type Analisis } from './comprobar'

export type Tipo = { nombre: string; color: string; orden: number; valores: number[]; presupuestos: number }
export type Ficha = {
  sector: string; k: string; nombre: string; nota: string; preguntas: string[]; porHora: boolean
  op: Opcion; a: Analisis
  puntos: Punto[]; total: number; pagados: number
  habitual: { med: number; lo: number; hi: number; pocos: boolean } | null // de los precios comparables
  orientativo: { lo: number; hi: number; soloReclamaciones: boolean } | null // si no hay comparables: rango de lo que hay (sin reclamaciones, si hay otra cosa)
  tipos: Tipo[]
}

// Color y orden de cada tipo de precio (los mismos que en el resto de la web)
const TIPOS: [RegExp, string, number][] = [
  [/^(Pagado|Factura publicada)$/, '#E8894F', 0], [/^Presupuesto$/, '#E8894F', 1], [/^Reclamación$/, '#B4552A', 1.5],
  [/^(Tarifa|Sin seguro|Oficial|Tarifa oficial|Precio anunciado|Contrato público)$/, '#1F2A48', 2],
  [/^Con seguro$/, '#7C8FC4', 3], [/^Universidad$/, '#4F9A72', 4], [/^Estudio$/, '#B58A2E', 5], [/./, '#9A9283', 6],
]
const tipoDe = (t: string) => { const x = TIPOS.find(([re]) => re.test(t))!; return { color: x[1], orden: x[2] } }

const NOTA_ITV = TRABAJOS.find(t => t.k === 'itv')!

function ficha(sector: string, k: string): Ficha | null {
  const op = OPCIONES.find(o => o.sector === sector && o.k === k)
  if (!op) return null
  const puntos = todos().filter(x => x.sector === sector && x.k === k).sort((a, b) => a.p - b.p)
  if (!puntos.length) return null
  const a = analizar(op)
  const t = sector === 'talleres' ? TRABAJOS.find(x => x.k === k) : undefined
  const it = FUENTES[sector]?.items.find(x => x.k === k)
  const g = new Map<string, Tipo>()
  for (const p of puntos) {
    const e = g.get(p.tipo) ?? { nombre: p.tipo, ...tipoDe(p.tipo), valores: [], presupuestos: 0 }
    e.valores.push(p.p); if (p.tipo === 'Presupuesto') e.presupuestos++
    g.set(p.tipo, e)
  }
  const s = a.s
  const noRecl = puntos.filter(p => p.tipo !== 'Reclamación'), v = (noRecl.length ? noRecl : puntos).map(p => p.p)
  return {
    sector, k, nombre: op.nombre, nota: t?.incluye ?? it?.nota ?? a.nota, preguntas: t?.preguntas ?? a.preguntas, porHora: a.porHora,
    op, a, puntos, total: puntos.length, pagados: puntos.filter(p => p.pagado).length,
    // Con menos de 3 precios comparables no hay «habitual»: se enseña el rango de todo lo que hay
    habitual: s && s.n >= 3 ? { med: s.med, lo: s.pocos ? s.min : s.p25, hi: s.pocos ? s.max : s.p75, pocos: s.pocos } : null,
    orientativo: s && s.n >= 3 ? null : { lo: Math.min(...v), hi: Math.max(...v), soloReclamaciones: !noRecl.length },
    tipos: [...g.values()].sort((x, y) => x.orden - y.orden),
  }
}

const memo = new Map<string, Ficha[]>()
// Trabajos de un sector con algún precio, de más a menos precios
export function fichas(sector: string): Ficha[] {
  const n = todos().length, clave = `${sector}:${n}`
  if (memo.has(clave)) return memo.get(clave)!
  const ks = sector === 'talleres' ? TRABAJOS.filter(t => t.k !== 'itv').map(t => t.k) : FUENTES[sector]?.items.map(i => i.k) ?? []
  const r = ks.map(k => ficha(sector, k)).filter((x): x is Ficha => !!x).sort((a, b) => b.total - a.total)
  memo.set(clave, r)
  return r
}

export function resumenSector(sector: string) {
  const xs = todos().filter(x => x.sector === sector)
  return { total: xs.length, pagados: xs.filter(x => x.pagado).length, trabajos: fichas(sector).length }
}

export const sectoresConPagina = () => SECTORES.filter(s => s.k === 'talleres' || FUENTES[s.k])
export const ITV_FICHA = { nombre: 'ITV', nota: NOTA_ITV.incluye }
export const mediana = (v: number[]) => cuantil(v, 0.5)

const miles = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4, useGrouping: 'always' } as Intl.NumberFormatOptions)
export const numero = (v: number) => miles.format(redondo(v))
