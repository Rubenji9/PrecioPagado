// Panel «en directo» de la portada (solo en pantallas grandes): los últimos precios que han entrado,
// pasando de uno en uno, cada uno con su veredicto frente a lo que se suele pagar.
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { eur } from '@/lib/datos'
import { nombreSector } from '@/lib/todo'
import { ultimos, lugar } from './Ultimos'
import { ICONOS_SECTOR } from './comun'
import { LED_FUENTE } from './Led'
import { url } from '@/lib/ruta'
import { cn } from '@/lib/utils'

export function HeroVivo() {
  const { filas } = useMemo(() => ultimos(9), [])
  const [i, setI] = useState(0)
  useEffect(() => {
    if (filas.length < 4 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI(x => (x + 1) % filas.length), 3200)
    return () => clearInterval(t)
  }, [filas.length])
  if (filas.length < 3) return null
  const vista = [0, 1].map(k => filas[(i + k) % filas.length])
  return (
    <aside aria-label="Lo último que ha entrado" className="pointer-events-auto absolute right-0 top-0 hidden w-[330px] animate-[aparece_1s_ease-out_.5s_both] rounded-[26px] bg-white/[.07] p-4 text-suave ring-1 ring-white/15 backdrop-blur-md xl:block">
      <p className="flex items-center gap-2 px-1 text-[13px] text-white/70"><span className="relative grid h-2.5 w-2.5 place-items-center"><span className="absolute h-full w-full animate-ping rounded-full bg-melocoton/60" /><span className="h-2 w-2 rounded-full bg-melocoton" /></span>Lo último que ha entrado</p>
      <ul className="mt-3 space-y-2" aria-live="off">
        {vista.map((x, k) => {
          const I = ICONOS_SECTOR[x.sector], h = x.habitual, r = h ? x.p / h - 1 : 0
          const [t, c] = !h ? ['Nuevo', 'bg-white/10 text-white/70'] : Math.abs(r) <= 0.15 ? ['Lo habitual', 'bg-[#E9D9B8]/20 text-[#f1e4c8]'] : r > 0 ? [`${Math.round(r * 100)} % más caro`, 'bg-[#E2774A]/25 text-[#ffb18c]'] : [`${Math.round(-r * 100)} % más barato`, 'bg-[#4f9a72]/30 text-[#a8e3c1]']
          return (
            <li key={`${x.sector}/${x.k}/${x.p}/${(i + k) % filas.length}`} className={cn('animate-[entra_.6s_cubic-bezier(.16,1,.3,1)_both] rounded-[18px] p-3.5', k === 0 ? 'bg-[#FBF7F0] text-azul' : 'bg-white/[.05]')} style={{ animationDelay: `${k * 70}ms` }}>
              <a href={url(x.sector === 'talleres' ? x.k : `${x.sector}/${x.k}`)} className="block outline-none focus-visible:ring-2 focus-visible:ring-melocoton">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-[12px]', k === 0 ? 'text-[#8a7f6e]' : 'text-white/50')}>{I && <I className="h-3.5 w-3.5 shrink-0" />}<span className="truncate">{nombreSector(x.sector)}{lugar(x.l) ? ` · ${lugar(x.l)}` : ''}</span></span>
                  <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold', k === 0 ? (!h ? 'bg-suave' : Math.abs(r) <= 0.15 ? 'bg-[#efe5d4]' : r > 0 ? 'bg-[#E2774A]/15 text-[#9b3b14]' : 'bg-[#e6f0e8] text-[#2f5d43]') : c)}>{t}</span>
                </div>
                <div className="mt-1.5 flex items-end justify-between gap-3">
                  <span className="min-w-0 truncate text-[15px] font-semibold">{x.trabajo}</span>
                  <span className={cn('shrink-0 text-[24px] leading-none', k === 0 ? 'text-azul' : 'text-melocoton')} style={LED_FUENTE}>{eur(Math.round(x.p))}</span>
                </div>
              </a>
            </li>)
        })}
      </ul>
      <a href={url('precios')} className="mt-3 flex items-center justify-between rounded-full px-2 py-1.5 text-[13px] text-white/70 hover:text-white">Ver todos los precios<ArrowRight className="h-4 w-4" /></a>
    </aside>
  )
}
