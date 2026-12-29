// Páginas «¿Es normal lo que me han cobrado por…?»: la pregunta tal y como la hace la gente (a Google o a una IA)
// y, en la primera frase, la respuesta con la cifra, el año y de dónde sale. El texto fijo (cuándo es normal que
// salga más caro, cuándo no, preguntas) está en src/data/esnormal.json y no lleva precios escritos a mano: todas
// las cifras se calculan aquí con los datos del momento, como en las guías.
import datos from '@/data/esnormal.json'
import { eur, redondo, SECTORES } from './datos'
import { fichas, numero, type Ficha } from './catalogo'
import { respuesta } from './guias'
import type { Punto } from './todo'

export type EsNormal = {
  slug: string; sector: string; k: string
  pregunta: string          // «¿Es normal lo que me ha cobrado el cerrajero por abrir la puerta?»
  corta: string             // de qué trabajo hablamos, en una frase
  normal: [string, string][] // cuándo es normal que salga más caro (motivo y explicación)
  alarma: string[]          // cuándo no es normal: señales de que te han cobrado de más
  faq: { p: string; r: string }[]
  claves: string[]          // cómo lo escribe la gente (para el buscador de la web)
}
const D = datos as unknown as EsNormal[]

export const preguntas = () => D
export const preguntaDe = (slug: string) => D.find(x => x.slug === slug) ?? null
export const preguntaDeTrabajo = (sector: string, k: string) => D.find(x => x.sector === sector && x.k === k) ?? null
export const fichaDe = (e: EsNormal): Ficha | null => fichas(e.sector).find(f => f.k === e.k) ?? null
export const nombreSectorDe = (e: EsNormal) => SECTORES.find(s => s.k === e.sector)?.nombre ?? e.sector

export const eurExacto = (v: number) => v >= 100 ? eur(redondo(v)) : v.toLocaleString('es-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'
const esRecl = (p: Punto) => p.tipo === 'Reclamación'
// Casos que se enseñan: lo que alguien pagó o le pidieron, o un precio publicado (no estimaciones, seguros ni universidades)
const REALES = /^(Pagado|Factura publicada|Presupuesto|Tarifa|Sin seguro|Oficial|Tarifa oficial|Precio anunciado)$/

// El año solo sale si hay precios de este año
export const anoDatos = (f: Ficha | null, ano = new Date().getFullYear()) => f?.a.periodo.hasta === ano ? ano : null

// Lo que hay que saber en pocas frases, todo calculado: la respuesta, a partir de cuánto es caro y lo que sale en reclamaciones
export type Veredicto = {
  respuesta: string            // primera frase: cifra, cuántos precios y de cuándo
  umbrales: string[]           // a partir de cuánto pagas más que la mayoría y cuándo pedir el desglose
  reclamaciones: { n: number; lo: number; hi: number } | null
  casos: Punto[]               // casos reales para enseñar, repartidos por todo el rango
  hora: string                 // « la hora» si el precio es por hora
  oficial: number | null       // si el único precio de referencia es una tarifa oficial (arancel, tasa)
}
export function veredicto(f: Ficha): Veredicto {
  const h = f.habitual, hora = f.porHora ? ' la hora' : ''
  const umbrales: string[] = []
  if (h && !h.pocos) {
    if (h.hi > h.med * 2.5) {
      // Franja muy abierta (unos pocos casos muy caros): no se puede decir que «hasta el máximo es normal»
      umbrales.push(`Por encima de ${eur(redondo(h.med))}${hora} ya pagas más que la mitad de la gente.`)
      umbrales.push(`Hay casos mucho más caros, de hasta ${eur(redondo(h.hi))}${hora} o más. Casi siempre es porque el trabajo era más largo o más difícil: pide que te detallen las horas y lo que se hizo.`)
    } else {
      umbrales.push(`Hasta ${eur(redondo(h.hi))}${hora} es normal: 3 de cada 4 precios que tenemos están en esa cifra o por debajo.`)
      umbrales.push(`Por encima de ${eur(redondo(h.hi))}${hora} has pagado más que la mayoría. Puede estar justificado (mira abajo cuándo), pero pide que te lo expliquen.`)
      umbrales.push(`Si pasa de ${eur(redondo(h.med * 2))}${hora}, el doble de lo habitual, pide la factura desglosada: o no es lo mismo que lo que comparamos o hay algo cobrado de más.`)
    }
  } else if (h || f.orientativo) {
    const r = h ?? f.orientativo!
    umbrales.push(`Todavía no hay bastantes precios para decir con seguridad qué es caro. Si te han cobrado bastante más de ${eur(redondo(r.hi))}${hora}, pide que te expliquen cada concepto.`)
  }
  const rec = f.puntos.filter(esRecl)
  const reclamaciones = rec.length ? { n: rec.length, lo: Math.min(...rec.map(p => p.p)), hi: Math.max(...rec.map(p => p.p)) } : null
  // Casos: primero los que no son reclamaciones (pagados antes), y repartidos de barato a caro
  const base = f.puntos.filter(p => p.p > 0 && REALES.test(p.tipo)).sort((a, b) => a.p - b.p)
  const n = Math.min(6, base.length)
  const casos = n <= 1 ? base : Array.from({ length: n }, (_, i) => base[Math.round(i * (base.length - 1) / (n - 1))])
  // Precio fijado por ley (arancel o tasa): la respuesta es ese precio, no «lo habitual»
  const of = base.length > 0 && base.every(p => /^(Oficial|Tarifa oficial)$/.test(p.tipo)) && new Set(base.map(p => p.p)).size === 1 ? base[0] : null
  if (of) {
    const ano = /^\d{4}/.exec(of.fe)?.[0]
    return { respuesta: `El precio oficial es ${eurExacto(of.p)}${hora}${ano ? ` en ${ano}` : ''}, fijado por ${of.fu || 'tarifa oficial'}.`, reclamaciones, casos: base, hora, oficial: of.p,
      umbrales: [`Si te han cobrado más, has pagado algo más que el precio oficial (un intermediario o un servicio añadido). Mira qué conceptos hay en la factura.`] }
  }
  return { respuesta: respuesta(f), umbrales, reclamaciones, casos: [...new Set(casos)], hora, oficial: null }
}

export const textoReclamaciones = (r: { n: number; lo: number; hi: number }, hora = '') =>
  r.n === 1 ? `En una reclamación pública de consumo se denuncia un cobro de ${eur(redondo(r.lo))}${hora}.`
    : `En ${r.n} reclamaciones públicas de consumo se denuncian cobros de entre ${numero(r.lo)} y ${eur(redondo(r.hi))}${hora}.`

// Lo que hacer si ya lo has pagado y crees que te han cobrado de más (igual para todos los sectores)
export const SI_YA_PAGASTE: [string, string][] = [
  ['Pide la factura desglosada', 'Tiene que decir cada concepto por separado: desplazamiento, horas, precio de la hora, piezas o material e IVA. Sin desglose no se puede saber qué se ha cobrado de más.'],
  ['Pide la hoja de reclamaciones', 'Todos los negocios que atienden al público tienen que tenerla. Rellénala allí mismo o pide que te la den; quédate con tu copia.'],
  ['Reclama en consumo', 'Con la factura y tu copia de la hoja, reclama en la oficina de consumo de tu ayuntamiento (OMIC) o de tu comunidad. Es gratis.'],
  ['Mira si está adherido al arbitraje de consumo', 'Si el negocio está adherido (suele verse en un distintivo), el arbitraje es gratis y su decisión es obligatoria para los dos.'],
]
