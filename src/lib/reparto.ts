// Una factura puede tener varios trabajos (aceite, paragolpes, neumáticos…).
// Cada trabajo se publica como un precio independiente, con IVA y su parte de los gastos generales.
import { TRABAJOS, REGISTROS, CUENTA, valor, cuantil } from './datos'
import { FUENTES } from './fuentes'

export type TipoLinea = 'pieza' | 'mano_obra' | 'otro'
export type LineaF = { concepto: string; importe: string; tipo: TipoLinea }
export type TrabajoF = { clave: string; subtipo: string; nombre: string; unidades: string; lineas: LineaF[]; precio: string }
export type ComunF = { concepto: string; importe: string }

// Categorías de taller para clasificar cada trabajo. Las que no tienen página todavía
// (chapa, lunas…) se guardan igual y se publicarán cuando haya suficientes precios.
export const CATEGORIAS_TALLER: [string, string][] = [
  ...TRABAJOS.filter(t => t.k !== 'itv' && t.k !== 'hora').map(t => [t.k, t.nombre] as [string, string]),
  ['chapa', 'Chapa y pintura'],
  ['lunas', 'Lunas y cristales'],
  ['direccion', 'Dirección y alineado'],
  ['escape', 'Escape'],
  ['electricidad', 'Luces y electricidad'],
  ['otro', 'Otro'],
]
export const nombreCategoria = (k: string) => CATEGORIAS_TALLER.find(c => c[0] === k)?.[1] ?? ''

export const aNumero = (t: string) => parseFloat(String(t).replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'))
export const aTexto = (n?: number) => typeof n === 'number' && isFinite(n) ? n.toFixed(2).replace('.', ',') : ''
export const euros = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' } as Intl.NumberFormatOptions) + ' €'

const suma = (xs: number[]) => xs.reduce((a, b) => a + (isFinite(b) ? b : 0), 0)

// Precio final de cada trabajo:
//  - Trabajo con líneas: sus líneas + su parte de los gastos generales, ajustado al total de la factura
//    (así se incluye el IVA, descuentos y redondeos sin tener que leerlos aparte).
//  - Trabajo sin líneas: el precio que escribe la persona.
export function repartir(trabajos: TrabajoF[], comunes: ComunF[], totalTexto: string) {
  const total = aNumero(totalTexto)
  const sub = trabajos.map(t => t.lineas.length ? suma(t.lineas.map(l => aNumero(l.importe))) : NaN)
  const manual = trabajos.map(t => t.lineas.length ? NaN : aNumero(t.precio))
  const sumT = suma(sub), sumC = suma(comunes.map(c => aNumero(c.importe))), sumM = suma(manual)
  const sumAll = sumT + sumC
  const hayTotal = total > 0
  const factor = hayTotal && sumAll > 0 ? (total - sumM) / sumAll : 1
  const precios = trabajos.map((t, i) => t.lineas.length
    ? (sumT > 0 ? (sub[i] + sumC * sub[i] / sumT) * factor : NaN)
    : manual[i])
  const sumaPrecios = suma(precios)
  return {
    precios,
    factor,
    sinIva: !hayTotal,
    // Si el ajuste es raro (más de un 60% de subida o un 40% de bajada), algo no cuadra
    raro: sumAll > 0 && hayTotal && (factor > 1.6 || factor < 0.6),
    // Diferencia entre la suma de trabajos y el total (cuando todo es manual)
    descuadre: hayTotal && sumaPrecios > 0 ? total - sumaPrecios : 0,
  }
}

export const trabajoVacio = (): TrabajoF => ({ clave: '', subtipo: '', nombre: '', unidades: '', lineas: [], precio: '' })

// Categorías por sector para el selector de cada trabajo
export const categorias = (sector: string): [string, string][] =>
  sector === 'talleres' ? CATEGORIAS_TALLER : FUENTES[sector] ? [...FUENTES[sector].items.map(t => [t.k, t.nombre] as [string, string]), ['otro', 'Otro']] : []

// Margen de lo razonable para un trabajo (el mismo criterio que usa el servidor).
// Muy generoso: solo frena importes absurdos. Devuelve null si hay pocos datos para opinar.
export function banda(sector: string, clave: string) {
  const v = sector === 'talleres' ? REGISTROS.filter(r => r.g === clave && CUENTA.includes(r.tr)).map(r => valor(r)).filter((x): x is number => x != null && x > 0)
    : FUENTES[sector] ? FUENTES[sector].datos.filter(x => x.t === clave && x.tp !== 'presupuesto' && x.p > 0).map(x => x.p) : []
  if (v.length < 5) return null
  return { lo: cuantil(v, 0.1) / 3, hi: cuantil(v, 0.9) * 3 }
}
