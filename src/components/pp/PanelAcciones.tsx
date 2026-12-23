// Portada: el panel de lo que se viene a hacer. Dos pestañas (subir la factura / buscar un precio) con
// una píldora que se desliza y se estira, el panel que cambia de alto con suavidad y el contenido que
// entra por el lado hacia el que vas, desenfocándose el que sale. Las dos vistas siguen montadas para
// que el buscador reciba los avisos de «abrir este resultado» aunque no se vea.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { FileUp, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Vista = 'subir' | 'comprobar'
const PESTANAS: [Vista, typeof FileUp, string, string][] = [
  ['subir', FileUp, 'Subir factura', 'Subir mi factura o presupuesto'],
  ['comprobar', Search, 'Buscar precio', 'Buscar un precio'],
]
const DURA = 560

export function PanelAcciones({ vista, cambiar, subir, buscar }: { vista: Vista; cambiar: (v: Vista) => void; subir: ReactNode; buscar: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null), panes = useRef<Record<Vista, HTMLDivElement | null>>({ subir: null, comprobar: null })
  const [alto, setAlto] = useState<number | null>(null), [moviendo, setMoviendo] = useState(false), [tirón, setTirón] = useState(0)
  const anterior = useRef(vista)

  // Al cambiar: se fija el alto de antes, se cambia y se anima hasta el alto del nuevo; luego vuelve a «auto»
  useLayoutEffect(() => {
    if (anterior.current === vista) return
    anterior.current = vista
    const c = caja.current, nuevo = panes.current[vista]
    if (!c || !nuevo) return
    setAlto(c.offsetHeight); setMoviendo(true); setTirón(t => t + 1)
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setAlto(nuevo.offsetHeight)))
    const t = setTimeout(() => { setAlto(null); setMoviendo(false) }, DURA + 40)
    // En ordenador, el buscador queda listo para escribir
    if (vista === 'comprobar' && matchMedia('(hover: hover)').matches) setTimeout(() => nuevo.querySelector('input')?.focus({ preventScroll: true }), DURA - 120)
    return () => { cancelAnimationFrame(r); clearTimeout(t) }
  }, [vista])
  useEffect(() => () => setMoviendo(false), [])

  const i = vista === 'subir' ? 0 : 1
  return (
    <div className="pp-panel">
      <div role="tablist" aria-label="Qué quieres hacer" className="relative mx-auto mb-3 grid max-w-[580px] grid-cols-2 overflow-hidden rounded-[18px] bg-white p-1 shadow-[0_10px_30px_-22px_rgba(31,42,72,.5)] ring-1 ring-[#E7DCCB]">
        {/* La píldora: se desliza con un pequeño rebote y se estira a mitad de camino */}
        <span aria-hidden className="pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] transition-transform duration-[560ms] [transition-timing-function:cubic-bezier(.34,1.12,.5,1)] motion-reduce:transition-none" style={{ transform: `translateX(${i * 100}%)` }}>
          <span key={tirón} className="block h-full w-full rounded-[14px] bg-azul shadow-[0_8px_18px_-8px_rgba(31,42,72,.7)] [animation:pp-estira_.56s_cubic-bezier(.3,.7,.4,1)] motion-reduce:animate-none" style={{ transformOrigin: i ? 'right center' : 'left center' }} />
        </span>
        {PESTANAS.map(([v, I, corto, largo]) => (
          <button key={v} role="tab" type="button" id={`tab-${v}`} aria-controls={`pane-${v}`} aria-selected={vista === v} onClick={() => cambiar(v)}
            className={cn('relative z-10 flex h-12 items-center justify-center gap-2 rounded-[14px] text-[15px] font-medium transition-colors duration-300', vista === v ? 'text-white' : 'text-[#6b6455] hover:text-azul')}>
            <I className={cn('h-[18px] w-[18px] transition-transform duration-500', vista === v && 'scale-110')} /><span className="sm:hidden">{corto}</span><span className="hidden sm:inline">{largo}</span>
          </button>))}
      </div>

      <div className="rounded-[30px] bg-white p-3 shadow-[0_1px_0_rgba(31,42,72,.04),0_40px_80px_-40px_rgba(70,50,20,.35)] ring-1 ring-[#E7DCCB] sm:p-5">
        <div ref={caja} className={cn('relative transition-[height] duration-[560ms] [transition-timing-function:cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none', moviendo && 'overflow-hidden')} style={alto != null ? { height: alto } : undefined}>
          {PESTANAS.map(([v], k) => {
            const on = vista === v
            return (
              <div key={v} ref={el => { panes.current[v] = el }} id={`pane-${v}`} role="tabpanel" aria-labelledby={`tab-${v}`} aria-hidden={!on} {...(on ? {} : { inert: '' } as Record<string, string>)}
                data-on={on ? '1' : '0'}
                className={cn('pp-pane w-full transition-[opacity,transform,filter,visibility] duration-[560ms] [transition-timing-function:cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none',
                  on ? 'relative visible opacity-100 [filter:blur(0)]' : 'invisible absolute inset-x-0 top-0 opacity-0 [filter:blur(8px)]')}
                style={{ transform: on ? 'none' : `translateX(${k === 0 ? -48 : 48}px) scale(.98)` }}>
                {v === 'subir' ? subir : buscar}
              </div>)
          })}
        </div>
      </div>
    </div>
  )
}
