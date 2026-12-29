// Lo primero que ve quien sube una factura o un presupuesto: cada línea frente a lo que paga la gente,
// con un veredicto, la diferencia en euros y qué hacer. Se calcula con lo que hay en el ticket,
// así que si la persona corrige una línea, el análisis cambia con ella.
import { forwardRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { OPCIONES, analizar, paginaDe, type Opcion } from '@/lib/comprobar'
import { GRUPO_RECLAMADO, precioComparable } from '@/lib/fuentes'
import { aNumero, type TrabajoF } from '@/lib/reparto'
import { eur } from '@/lib/datos'
import { LED_FUENTE } from './Led'
import { cn } from '@/lib/utils'
import { ir } from './comun'
import { irCon } from '@/lib/ruta'

export type Nivel = 'bien' | 'normal' | 'caro' | 'muy' | 'pocos' | 'ref' | 'sin'
export type FilaA = { nombre: string; precio: number; op: Opcion | null; nivel: Nivel; med?: number; p25?: number; p75?: number; min?: number; max?: number; n?: number; consejo: string; unidad?: boolean }

export const NIVEL: Record<Nivel, { t: string; c: string }> = {
  bien: { t: 'Buen precio', c: 'bg-[#7FB596]/20 text-[#2f6b4b]' },
  normal: { t: 'Lo habitual', c: 'bg-[#efe5d4] text-azul' },
  caro: { t: 'Caro', c: 'bg-melocoton/35 text-[#8f4517]' },
  muy: { t: 'Muy caro', c: 'bg-[#E2774A]/25 text-[#9b3b14]' },
  pocos: { t: 'Pocos casos', c: 'bg-[#efe5d4] text-[#6b6455]' },
  ref: { t: 'Referencia', c: 'bg-[#efe5d4] text-[#6b6455]' },
  sin: { t: 'Sin datos aún', c: 'bg-[#efe5d4] text-[#8a7f6e]' },
}

const r0 = (x: number) => Math.round(x)

function consejo(nivel: Nivel, presupuesto: boolean, pregunta: string | undefined, f: { med?: number; precio: number }) {
  const dif = f.med != null ? r0(f.precio - f.med) : 0
  switch (nivel) {
    case 'muy': return presupuesto
      ? `Más caro que todo lo que tenemos. Antes de aceptar, pide el desglose por escrito y otro presupuesto.${pregunta ? ` Pregunta: ${pregunta}` : ''}`
      : `Más caro que todo lo que tenemos. Pide el desglose; si te cobraron algo que no aceptaste por escrito, puedes reclamar en consumo.`
    case 'caro': return presupuesto
      ? `Unos ${eur(dif)} por encima de lo habitual. Pide otro presupuesto o negocia.${pregunta ? ` Pregunta: ${pregunta}` : ''}`
      : `Unos ${eur(dif)} por encima de lo habitual. La próxima vez compara al menos dos presupuestos.`
    case 'bien': return presupuesto ? 'Más barato que la mayoría. Confirma qué incluye para que no falte nada.' : 'Más barato que la mayoría de lo que tenemos.'
    case 'normal': return 'Dentro de lo que paga la mitad de la gente.'
    case 'pocos': return 'Aún hay pocos casos: tómalo como orientación.'
    case 'ref': return 'Aún no hay facturas de esto; lo comparamos con tarifas y estudios.'
    default: return 'Todavía no tenemos precios de este trabajo. El tuyo será de los primeros.'
  }
}

export function filasDe(sector: string, trabajos: TrabajoF[], precios: number[], presupuesto: boolean): FilaA[] {
  return trabajos.map((t, i): FilaA => {
    const total = Math.round((precios[i] || 0) * 100) / 100
    const op = OPCIONES.find(o => o.sector === sector && o.k === t.clave) ?? null
    const unidades = aNumero(t.unidades)
    const precio = op ? precioComparable(sector, t.clave, total, unidades) : total
    const unidad = precio !== total
    const nombre = t.nombre.trim() || op?.nombre || 'Trabajo'
    if (!op || !(precio > 0)) return { nombre, precio, op, nivel: 'sin', consejo: consejo('sin', presupuesto, undefined, { precio }) }
    const a = analizar(op, t.nombre)
    const s = a.s, pregunta = a.preguntas[0]
    if (!s) {
      const rs = a.rangos.filter(x => x.g.k !== GRUPO_RECLAMADO.k)
      if (!rs.length) return { nombre, precio, op, nivel: 'sin', unidad, consejo: consejo('sin', presupuesto, pregunta, { precio }) }
      const min = Math.min(...rs.map(x => x.min)), max = Math.max(...rs.map(x => x.max))
      return { nombre, precio, op, nivel: 'ref', min, max, unidad, consejo: precio > max ? `Por encima de las tarifas y estudios que tenemos (${eur(r0(min))}–${eur(r0(max))}). Pide el desglose.` : consejo('ref', presupuesto, pregunta, { precio }) }
    }
    const base = { nombre, precio, op, med: s.med, p25: s.p25, p75: s.p75, min: s.min, max: s.max, n: s.n, unidad }
    const nivel: Nivel = s.pocos ? 'pocos' : precio < s.p25 ? 'bien' : precio <= s.p75 ? 'normal' : precio <= s.max ? 'caro' : 'muy'
    return { ...base, nivel, consejo: consejo(nivel, presupuesto, pregunta, base) }
  })
}

// Banda de lo habitual (verde) con tu precio encima
function Banda({ f }: { f: FilaA }) {
  if (f.min == null || f.max == null) return null
  const lo = Math.min(f.min, f.precio) * 0.9, hi = Math.max(f.max, f.precio) * 1.05
  if (!(hi > lo)) return null
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  const a = f.p25 ?? f.min, b = f.p75 ?? f.max
  return (
    <div className="relative mt-3 h-6" aria-hidden>
      <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#e9dfcf]" />
      <div className={cn('absolute top-1/2 h-[7px] -translate-y-1/2 rounded-full', f.nivel === 'ref' ? 'bg-[#cdbfa6]' : 'bg-[#7FB596]/60')} style={{ left: x(a), width: `calc(${x(b)} - ${x(a)})` }} />
      <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 animate-[aparece_.5s_ease-out_both] rounded-full border-[3px] border-white bg-azul dark:border-[#141824] dark:bg-[#E3E9F9] shadow" style={{ left: x(f.precio) }} />
    </div>
  )
}

export function titularDe(filas: FilaA[], presupuesto: boolean) {
  const comparadas = filas.filter(f => f.med != null && f.nivel !== 'pocos')
  const caros = filas.filter(f => f.nivel === 'caro' || f.nivel === 'muy')
  const dif = r0(comparadas.reduce((a, f) => a + (f.precio - f.med!), 0))
  const quien = presupuesto ? 'Te piden' : 'Has pagado'
  if (!comparadas.length) return { titulo: filas.some(f => f.nivel === 'ref' || f.nivel === 'pocos') ? 'Aún hay pocos casos para comparar' : 'Aún no tenemos precios de esto', texto: 'Te enseñamos lo que hay. Con tu factura, la siguiente persona ya podrá comparar.', tono: 'info' as const }
  if (caros.length && dif > 5) return { titulo: `${quien} unos ${eur(dif)} más de lo habitual`, texto: `${caros.length === 1 ? 'Un trabajo está' : `${caros.length} trabajos están`} por encima de lo que paga la mayoría.`, tono: 'caro' as const }
  if (caros.length) return { titulo: `${caros.length === 1 ? 'Un trabajo está' : `${caros.length} trabajos están`} por encima de lo habitual`, texto: 'En conjunto, cerca de lo que paga la gente.', tono: 'ojo' as const }
  if (dif < -5) return { titulo: `${quien} unos ${eur(-dif)} menos de lo habitual`, texto: 'Buen precio. Comprueba que incluya todo lo que necesitas.', tono: 'bien' as const }
  return { titulo: presupuesto ? 'Tu presupuesto está dentro de lo habitual' : 'Has pagado lo habitual', texto: 'Ninguna línea se sale de lo que paga la mayoría.', tono: 'bien' as const }
}

const TONO = { caro: 'bg-[#E2774A]', ojo: 'bg-melocoton', bien: 'bg-[#7FB596]', info: 'bg-[#cdbfa6]' }

export const AnalisisFactura = forwardRef<HTMLElement, { sector: string; trabajos: TrabajoF[]; precios: number[]; presupuesto: boolean; nombreSector?: string; compacto?: boolean; className?: string }>(
  function AnalisisFactura({ sector, trabajos, precios, presupuesto, nombreSector, compacto, className }, ref) {
    const filas = filasDe(sector, trabajos, precios, presupuesto).filter(f => f.precio > 0)
    if (!filas.length) return null
    const t = titularDe(filas, presupuesto)
    const cuenta = (['bien', 'normal', 'caro', 'muy'] as const).map(k => [k, filas.filter(f => f.nivel === k).length] as const).filter(([, n]) => n)
    return (
      <section ref={ref} aria-label="Comparación de tu factura" className={cn('scroll-mt-24 overflow-hidden rounded-[28px] bg-white shadow-[0_30px_60px_-35px_rgba(70,50,20,.35)]', className)}>
        <div className="flex items-stretch">
          <span aria-hidden className={cn('w-1.5 shrink-0', TONO[t.tono])} />
          <div className="min-w-0 flex-1 p-5 sm:p-7">
            <p className="text-[13.5px] font-medium text-[#8a7f6e]">{nombreSector ? `${nombreSector} · ` : ''}{presupuesto ? 'Presupuesto' : 'Factura'} · {filas.length === 1 ? '1 trabajo' : `${filas.length} trabajos`} comparados</p>
            <h2 className="display mt-2 text-[28px] leading-[1.05] sm:text-[38px]">{t.titulo}</h2>
            <p className="mt-2 text-[15.5px] text-[#5f594d]">{t.texto}</p>
            {!presupuesto && (() => { const c = filas.find(f => (f.nivel === 'caro' || f.nivel === 'muy') && f.op && f.med != null); return c && <button type="button" onClick={() => irCon('reclamar', { s: c.op!.sector, k: c.op!.k, cobrado: Math.round(c.precio), hab: Math.round(c.med!) })} className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-azul underline decoration-azul/25 underline-offset-4 hover:decoration-azul">¿Te han cobrado de más? Mira si puedes reclamar<ArrowRight className="h-4 w-4" /></button> })()}
            {cuenta.length > 1 && <ul className="mt-4 flex flex-wrap gap-2">{cuenta.map(([k, n]) => <li key={k} className={cn('rounded-full px-3 py-1 text-[13px] font-semibold', NIVEL[k].c)}>{n} {NIVEL[k].t.toLowerCase()}</li>)}</ul>}
          </div>
        </div>
        <ul className="divide-y divide-[#f0e7d8] border-t border-[#f0e7d8]">
          {filas.map((f, i) => (
            <li key={i}>
              <button type="button" disabled={!f.op} onClick={() => f.op && ir(paginaDe(f.op))}
                className="group w-full px-5 py-4 text-left enabled:hover:bg-[#fdfaf4] sm:px-7 sm:py-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold leading-snug [overflow-wrap:anywhere]">{f.nombre}</p>
                    <span className={cn('mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold', NIVEL[f.nivel].c)}>{NIVEL[f.nivel].t}</span>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[24px] leading-none" style={LED_FUENTE}>{eur(r0(f.precio))}{f.unidad && <span className="text-[13px]"> /ud</span>}</p>
                    {f.med != null ? <p className="mt-1.5 text-[12.5px] text-[#8a7f6e]">Lo habitual: {eur(r0(f.med))}</p>
                      : f.nivel === 'ref' ? <p className="mt-1.5 text-[12.5px] text-[#8a7f6e]">{eur(r0(f.min!))}–{eur(r0(f.max!))}</p> : null}
                  </div>
                </div>
                {!compacto && <Banda f={f} />}
                <p className="mt-2 text-[14px] leading-snug text-[#5f594d]">{f.consejo}</p>
                {f.op && <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-azul/70 group-hover:text-azul">Ver todos sus precios<ArrowRight className="h-3.5 w-3.5" /></span>}
              </button>
            </li>))}
        </ul>
      </section>
    )
  })
