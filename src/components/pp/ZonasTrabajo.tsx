// «Por zonas»: lo que se paga por un trabajo en cada zona (al menos 3 negocios por zona), con enlace al mapa.
// Va en la ficha de cada trabajo (páginas de sector y de talleres).
import { useTema } from '@/lib/tema'
import { useEffect, useState } from 'react'
import { ArrowRight, Map as MapaIcono, ShieldCheck } from 'lucide-react'
import { preciosPorZona, MINIMO, type Celda } from '@/lib/zonasPrecios'
import { eur } from '@/lib/datos'
import { ir, url } from '@/lib/ruta'
import { colorRatio, Comparativa } from './MapaPrecios'
import { cn } from '@/lib/utils'

export function ZonasTrabajo({ sector, k, compacta, oscura }: { sector: string; k: string; compacta?: boolean; oscura?: boolean }) {
  useTema()
  const [c, setC] = useState<{ celdas: Celda[]; nacional: number } | null>(null)
  useEffect(() => { let vivo = true; setC(null); preciosPorZona(sector, k).then(d => { if (vivo) setC(d) }); return () => { vivo = false } }, [sector, k])
  const zonas = (c?.celdas ?? []).filter(x => x.zona.nivel !== 'pais').sort((a, b) => b.n - a.n).slice(0, compacta ? 4 : 6)
  if (c && !zonas.length) return null
  const enlace = `mapa/${sector}/${k}`
  return (
    <section className={cn(compacta ? 'mt-5' : 'rounded-[24px] bg-white p-6 ring-1 ring-[#EADFCF] sm:p-7', oscura && 'text-azul')}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={cn('font-semibold', compacta ? 'text-[14.5px]' : 'text-[20px]')}>Cuánto se paga por zonas</h3>
        <a href={url(enlace)} onClick={e => { e.preventDefault(); ir(enlace) }} className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-medium text-azul underline decoration-azul/30 underline-offset-4"><MapaIcono className="h-3.5 w-3.5" />Ver en el mapa</a>
      </div>
      {!c ? <div className="mt-3 space-y-2">{[0, 1, 2].map(i => <div key={i} className="h-11 animate-pulse rounded-[12px] bg-[#F6F0E6]" />)}</div> : (
        <ul className="mt-3 divide-y divide-[#F0E8DC]">
          {zonas.map(z => (
            <li key={z.zona.id}>
              <a href={url(enlace)} onClick={e => { e.preventDefault(); ir(enlace) }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2.5 hover:opacity-80">
                <span className="flex min-w-0 items-center gap-2 text-[14.5px] font-medium"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorRatio(z.ratio) }} /><span className="truncate">{z.zona.nombre}</span></span>
                <span className="text-right text-[15px] font-semibold tabular-nums">{eur(z.med)}</span>
                <span className="col-span-2 pl-[18px]"><Comparativa r={z.ratio} /></span>
              </a>
            </li>))}
        </ul>)}
      <p className="mt-3 flex items-start gap-1.5 text-[12.5px] leading-snug text-[#8a7f6e]"><ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-[#2E8B64]" />Cada zona junta precios de al menos {MINIMO} negocios: nunca señalamos a uno.</p>
      {!compacta && <button type="button" onClick={() => ir(enlace)} className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-azul px-4 text-[14px] font-medium text-white hover:bg-noche">Busca tu zona en el mapa<ArrowRight className="h-4 w-4" /></button>}
    </section>
  )
}
