// Botón para cambiar entre tema claro y oscuro, y selector de tres opciones para el pie.
import { useId } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { alternarTema, ponerTema, temaDisponible, usePreferenciaTema, useTema, type Preferencia } from '@/lib/tema'
import { cn } from '@/lib/utils'

const centro = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }

export function BotonTema({ className }: { className?: string }) {
  const t = useTema(), id = useId().replace(/:/g, '')
  if (!temaDisponible()) return null
  const osc = t === 'oscuro'
  return (
    <button type="button" onClick={e => alternarTema(centro(e.currentTarget))}
      aria-label={osc ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} title={osc ? 'Tema claro' : 'Tema oscuro'}
      className={cn('pp-tema relative grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 ring-azul/15 hover:ring-azul/35', className)}>
      <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] overflow-visible transition-[rotate] duration-500" aria-hidden>
        <mask id={`luna${id}`}>
          <rect x="-4" y="-4" width="32" height="32" fill="#fff" />
          <circle className="sombra" r="7" fill="#000" style={{ cx: osc ? 17 : 32, cy: osc ? 7 : -8 } as React.CSSProperties} />
        </mask>
        <circle className="astro" cx="12" cy="12" fill="currentColor" mask={`url(#luna${id})`} style={{ r: osc ? 8.5 : 4.6 } as React.CSSProperties} />
        <g className="rayos" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a)
            return <line key={i} x1={12 + c * 7.6} y1={12 + s * 7.6} x2={12 + c * 10.2} y2={12 + s * 10.2} />
          })}
        </g>
      </svg>
    </button>
  )
}

const OPCIONES: { k: Preferencia; t: string; I: typeof Sun }[] = [
  { k: 'claro', t: 'Claro', I: Sun },
  { k: 'oscuro', t: 'Oscuro', I: Moon },
  { k: 'auto', t: 'Automático', I: Monitor },
]

// Para el pie (que siempre es oscuro): claro, oscuro o el del sistema
export function SelectorTema() {
  const p = usePreferenciaTema()
  if (!temaDisponible()) return null
  const i = OPCIONES.findIndex(o => o.k === p)
  return (
    <div role="radiogroup" aria-label="Tema de la web" className="relative inline-grid grid-cols-3 rounded-full bg-white/[.07] p-1 ring-1 ring-white/10">
      <span aria-hidden className="absolute bottom-1 top-1 w-[calc((100%-8px)/3)] rounded-full bg-white/[.14] transition-transform duration-500 ease-[cubic-bezier(.34,1.56,.64,1)]" style={{ left: 4, transform: `translateX(${i * 100}%)` }} />
      {OPCIONES.map(o => (
        <button key={o.k} type="button" role="radio" aria-checked={p === o.k} onClick={e => ponerTema(o.k, centro(e.currentTarget))}
          className={cn('relative z-10 inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium', p === o.k ? 'text-white' : 'text-white/60 hover:text-white')}>
          <o.I className="h-3.5 w-3.5" />{o.t}
        </button>
      ))}
    </div>
  )
}
