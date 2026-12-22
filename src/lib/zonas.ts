// Datos del mapa de España: precios de un trabajo por comunidad o provincia, la ITV oficial y cuántos precios hay.
import { todos, nombreSector, type Punto } from './todo'
import { cuantil } from './datos'
import { CCAA, nombreProvincia, ccaaDeProvincia } from './geo'
import ITV from '@/data/itv.json'

export type Nivel = 'ccaa' | 'prov'
export type Celda = { c: string; nombre: string; n: number; med: number; min: number; max: number; puntos: Punto[] }
export const nombreZona = (nivel: Nivel, c: string) => nivel === 'ccaa' ? CCAA[c] ?? c : nombreProvincia(c)

const valido = (x: Punto, todosLosTipos: boolean) => x.p > 0 && (todosLosTipos || x.comparable)

// Trabajos con algún precio que tenga lugar, para el selector (los que más tienen, primero)
export function trabajosConLugar(todosLosTipos: boolean) {
  const m = new Map<string, { sector: string; k: string; nombre: string; conLugar: number; total: number; zonas: Set<string> }>()
  for (const x of todos()) {
    if (!valido(x, todosLosTipos)) continue
    const id = `${x.sector}/${x.k}`
    const e = m.get(id) ?? { sector: x.sector, k: x.k, nombre: x.trabajo, conLugar: 0, total: 0, zonas: new Set<string>() }
    e.total++
    if (x.ccaa) { e.conLugar++; e.zonas.add(x.ccaa) }
    m.set(id, e)
  }
  return [...m.values()].filter(e => e.conLugar > 0).sort((a, b) => b.zonas.size - a.zonas.size || b.conLugar - a.conLugar)
    .map(e => ({ ...e, sectorNombre: nombreSector(e.sector), nZonas: e.zonas.size }))
}

// Precios de un trabajo agrupados por zona, y la mediana de toda España para comparar
export function zonasDeTrabajo(sector: string, k: string, nivel: Nivel, todosLosTipos: boolean) {
  const xs = todos().filter(x => x.sector === sector && x.k === k && valido(x, todosLosTipos))
  const nacional = xs.length ? cuantil(xs.map(x => x.p), 0.5) : 0
  const g = new Map<string, Punto[]>()
  for (const x of xs) { const c = nivel === 'ccaa' ? x.ccaa : x.prov; if (c) g.set(c, [...(g.get(c) ?? []), x]) }
  const celdas = new Map<string, Celda>()
  for (const [c, ps] of g) {
    const v = ps.map(p => p.p)
    celdas.set(c, { c, nombre: nombreZona(nivel, c), n: v.length, med: cuantil(v, 0.5), min: Math.min(...v), max: Math.max(...v), puntos: ps.sort((a, b) => a.p - b.p) })
  }
  return { nacional, total: xs.length, conLugar: [...celdas.values()].reduce((a, z) => a + z.n, 0), celdas }
}

// ITV: precio final de un turismo en cada comunidad (en provincias, el de su comunidad)
export type ItvZona = { g: number; d: number; bg: number | null; bd: number | null; imp: number; tipo: string; nota: string; fuente: string }
const ITVC = (ITV as { ccaa: Record<string, ItvZona> }).ccaa
export const ITV_NOTA = (ITV as { nota: string }).nota
export const ITV_TASA = (ITV as { tasa: number }).tasa
export function itvDe(nivel: Nivel, c: string): ItvZona | undefined { return ITVC[nivel === 'ccaa' ? c : ccaaDeProvincia(c)] }
export function itvMedia(comb: 'g' | 'd') { const v = Object.entries(ITVC).filter(([c]) => !['18', '19'].includes(c)).map(([, z]) => z[comb]); return v.reduce((a, b) => a + b, 0) / v.length }

// Cuántos precios hay en cada zona, por sector
export function coberturaZonas(nivel: Nivel) {
  const m = new Map<string, { n: number; pagados: number; porSector: Record<string, number> }>()
  for (const x of todos()) {
    const c = nivel === 'ccaa' ? x.ccaa : x.prov; if (!c) continue
    const e = m.get(c) ?? { n: 0, pagados: 0, porSector: {} }
    e.n++; if (x.pagado) e.pagados++; e.porSector[x.sector] = (e.porSector[x.sector] ?? 0) + 1
    m.set(c, e)
  }
  return m
}
