// "Lo último que ha entrado": los precios más recientes de todos los sectores, cada uno comparado
// con lo que se suele pagar por ese trabajo. Un toque lleva a la página del trabajo.
import { useMemo } from 'react'
import { ArrowRight, FileUp } from 'lucide-react'
import { eur } from '@/lib/datos'
import { todos, nombreSector, type Punto } from '@/lib/todo'
import { OPCIONES, analizar } from '@/lib/comprobar'
import { ICONOS_SECTOR, ir } from './comun'
import { url } from '@/lib/ruta'
import { cn } from '@/lib/utils'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fecha = (fe: string) => { const [a, m] = fe.split('-'); return m ? `${MESES[+m - 1]} ${a}` : a }
export const lugar = (l: string) => l && !['No consta', 'España'].includes(l) ? l.split(/[,(]/)[0].trim() : ''

// Qué es cada precio, dicho para cualquiera
function clase(x: Punto): { t: string; c: string } | null {
  if (x.tipo === 'Reclamación') return { t: 'Reclamación', c: 'bg-[#B4552A]/12 text-[#9a4520]' }
  if (x.pagado) return { t: 'Factura pagada', c: 'bg-[#2F7D58]/12 text-[#25674a]' }
  if (x.tipo === 'Presupuesto') return { t: 'Presupuesto', c: 'bg-melocoton/30 text-[#8a4a1c]' }
  if (x.comparable) return { t: 'Tarifa publicada', c: 'bg-azul/[.07] text-azul/75' }
  return null // guías, estudios y seguros no entran: no son lo que alguien paga
}

export type Fila = Punto & { clase: { t: string; c: string }; habitual: number | null }

export function ultimos(cuantos = 6): { filas: Fila[]; nuevos: number; sectores: number } {
  const hab = new Map<string, number | null>()
  const habitual = (x: Punto) => {
    const id = `${x.sector}/${x.k}`
    if (!hab.has(id)) { const op = OPCIONES.find(o => o.sector === x.sector && o.k === x.k); const s = op ? analizar(op).s : null; hab.set(id, s && !s.pocos ? s.med : null) }
    return hab.get(id)!
  }
  const xs = todos().filter(x => x.fe && x.p > 0 && clase(x)).sort((a, b) => b.fe.localeCompare(a.fe) || Number(b.pagado) - Number(a.pagado))
  // Variedad: como mucho uno por sector y por trabajo; y siempre que se pueda, las 2 facturas pagadas más recientes
  const elegidos: Punto[] = [], usados = new Set<string>(), sect = new Map<string, number>()
  const meter = (x: Punto, max: number) => {
    const id = `${x.sector}/${x.k}`
    if (usados.has(id) || (sect.get(x.sector) ?? 0) >= max || elegidos.length >= cuantos) return
    elegidos.push(x); usados.add(id); sect.set(x.sector, (sect.get(x.sector) ?? 0) + 1)
  }
  xs.filter(x => x.pagado).slice(0, 2).forEach(x => meter(x, 1))
  // Primero los que se pueden comparar con lo habitual (es lo que da valor a la lista); luego el resto
  for (const max of [1, 2]) for (const x of xs) if (habitual(x)) meter(x, max)
  for (const x of xs) meter(x, 2)
  // Cuántos han entrado en los últimos 3 meses
  const d = new Date(); d.setMonth(d.getMonth() - 3)
  const corte = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  const recientes = xs.filter(x => x.fe.length >= 7 ? x.fe >= corte : false)
  return {
    filas: elegidos.sort((a, b) => b.fe.localeCompare(a.fe)).map(x => ({ ...x, clase: clase(x)!, habitual: habitual(x) })),
    nuevos: recientes.length, sectores: new Set(recientes.map(x => x.sector)).size,
  }
}

function Veredicto({ p, habitual }: { p: number; habitual: number | null }) {
  if (!habitual) return <span className="text-[12.5px] text-[#8a7f6e]">Aún sin precio habitual</span>
  const r = p / habitual - 1, v = Math.round(Math.abs(r) * 100)
  const [t, c] = Math.abs(r) <= 0.15 ? ['En lo habitual', 'text-[#6b6455]'] : r > 0 ? [`${v} % más caro`, 'text-[#b9542b]'] : [`${v} % más barato`, 'text-[#2F7D58]']
  return <span className="text-[12.5px]"><span className={cn('font-semibold', c)}>{t}</span><span className="text-[#8a7f6e]"> · se suele pagar {eur(Math.round(habitual))}</span></span>
}

export function Ultimos({ alSubir }: { alSubir: () => void }) {
  const { filas, nuevos, sectores } = useMemo(() => ultimos(), [])
  if (filas.length < 3) return null
  return (
    <section className="bg-white px-4 py-14 sm:px-8 sm:py-20 [contain-intrinsic-size:auto_900px] [content-visibility:auto]">
      <div className="mx-auto max-w-[1040px]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 className="text-[24px] font-semibold sm:text-[30px]">Lo último que ha entrado</h2>
            <p className="mt-1.5 text-[15px] text-[#6b6455]">Facturas, presupuestos y tarifas recién añadidos, cada uno comparado con lo que se suele pagar.</p>
          </div>
          {nuevos > 0 && <p className="text-[14px] text-[#6b6455]"><b className="font-semibold text-azul">{nuevos} precios nuevos</b> en los últimos 3 meses, de {sectores} {sectores === 1 ? 'sector' : 'sectores'}</p>}
        </div>
        <ul className="mt-6 divide-y divide-[#efe6d8] border-y border-[#efe6d8]">
          {filas.map((x, i) => { const I = ICONOS_SECTOR[x.sector]; const destino = x.sector === 'talleres' ? x.k : `${x.sector}/${x.k}`; const l = lugar(x.l); return (
            <li key={i}>
              <a href={url(destino)} onClick={e => { e.preventDefault(); ir(destino) }} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[40px_minmax(0,1fr)_auto] gap-y-1 py-4 hover:bg-suave/60 sm:px-2">
                <span className="hidden h-10 w-10 place-items-center rounded-full bg-suave text-azul sm:grid">{I && <I className="h-[18px] w-[18px]" />}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-semibold">{x.trabajo}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#8a7f6e]">
                    <span className={cn('rounded-full px-2 py-0.5 text-[12px] font-medium', x.clase.c)}>{x.clase.t}</span>
                    <span>{nombreSector(x.sector)}{l ? ` · ${l}` : ''} · {fecha(x.fe)}</span>
                  </span>
                  <span className="mt-1 block sm:hidden"><Veredicto p={x.p} habitual={x.habitual} /></span>
                </span>
                <span className="flex flex-col items-end gap-1 text-right">
                  <span className="inline-flex items-center gap-1.5 text-[18px] font-semibold tabular-nums">{eur(Math.round(x.p))}<ArrowRight className="h-4 w-4 text-azul/30 transition-transform group-hover:translate-x-0.5 group-hover:text-azul" /></span>
                  <span className="hidden sm:block"><Veredicto p={x.p} habitual={x.habitual} /></span>
                </span>
              </a>
            </li>) })}
        </ul>
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-[20px] bg-suave p-5 sm:flex-row sm:items-center">
          <p className="text-[15px] leading-snug"><b className="font-semibold">¿Has pagado algo hace poco?</b> <span className="text-[#5f594d]">Súbelo y aparecerá aquí, sin tu nombre ni el del negocio.</span></p>
          <button onClick={alSubir} className="pildora h-11 shrink-0 gap-2 bg-azul px-5 text-[14.5px] text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir mi factura</button>
        </div>
      </div>
    </section>
  )
}
