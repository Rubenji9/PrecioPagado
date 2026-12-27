// Portada: el panel de lo que se viene a hacer (subir la factura / buscar un precio / tus seguros).
// Al cambiar de pestaña, la caja de subir se transforma en la caja del buscador (y al revés):
//   1. el contenido que sobra se desvanece,
//   2. una «forma» con el aspecto de la caja de origen viaja y cambia de tamaño hasta la caja de destino
//      (de crema con borde discontinuo a blanca con borde fino), y su icono vuela y se convierte en el otro,
//   3. el panel cambia de alto a la vez y, al llegar, aparece el contenido nuevo.
// Las dos vistas siguen montadas para que el buscador reciba los avisos de «abrir este resultado».
import { enOscuro, temaActual } from '@/lib/tema'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { FileUp, Search, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Vista = 'subir' | 'comprobar' | 'seguros'
// [vista, icono, en el móvil, en tableta, en ordenador]
const PESTANAS: [Vista, typeof FileUp, string, string, string][] = [
  ['subir', FileUp, 'Subir', 'Subir factura', 'Subir factura o presupuesto'],
  ['comprobar', Search, 'Buscar', 'Buscar precio', 'Buscar un precio'],
  ['seguros', ShieldCheck, 'Seguros', 'Mis seguros', 'Mis seguros'],
]
const ORDEN: Vista[] = PESTANAS.map(p => p[0])
const VIAJE = 1000 // lo que tarda la forma en viajar (ms)
const SALIDA = 140 // lo que espera la forma a que se vaya el contenido de antes
const CURVA = 'cubic-bezier(.65,0,.25,1)'
const ESTILO = {
  subir: { fondo: '#FBF7F0', discontinuo: 1 },
  comprobar: { fondo: '#FFFFFF', discontinuo: 0 },
  seguros: { fondo: '#FFFFFF', discontinuo: 0 },
}

type Caja = { x: number; y: number; w: number; h: number }
const caja = (el: Element | null, base: DOMRect): Caja | null => {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return r.width ? { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height } : null
}

export function PanelAcciones({ vista, cambiar, subir, buscar, seguros }: { vista: Vista; cambiar: (v: Vista) => void; subir: ReactNode; buscar: ReactNode; seguros: ReactNode }) {
  const cont = useRef<HTMLDivElement>(null), forma = useRef<HTMLDivElement>(null), icono = useRef<HTMLDivElement>(null)
  const panes = useRef<Record<Vista, HTMLDivElement | null>>({ subir: null, comprobar: null, seguros: null })
  const [saliendo, setSaliendo] = useState<Vista | null>(null)
  const anterior = useRef(vista), alto = useRef(0), anims = useRef<Animation[]>([])

  // Alto del panel justo antes de cambiar (para animar desde ahí)
  useLayoutEffect(() => {
    const c = cont.current; if (!c) return
    const ro = new ResizeObserver(() => { if (!saliendo) alto.current = c.offsetHeight })
    ro.observe(c); if (!saliendo) alto.current = c.offsetHeight
    return () => ro.disconnect()
  }, [saliendo])

  // 1) Cambia la vista: la de antes se queda visible encima un momento
  useLayoutEffect(() => {
    const de = anterior.current
    if (de === vista) return
    anterior.current = vista
    anims.current.forEach(a => a.cancel()); anims.current = []
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setSaliendo(null); return }
    setSaliendo(de)
  }, [vista])

  // 2) La transformación
  useLayoutEffect(() => {
    if (!saliendo) return
    const c = cont.current, f = forma.current, ic = icono.current, viejo = panes.current[saliendo], nuevo = panes.current[vista]
    if (!c || !f || !ic || !viejo || !nuevo) { setSaliendo(null); return }
    const base = c.getBoundingClientRect()
    const a = caja(viejo.querySelector('[data-forma]'), base), b = caja(nuevo.querySelector('[data-forma]'), base)
    const ia = caja(viejo.querySelector('[data-forma-icono]'), base), ib = caja(nuevo.querySelector('[data-forma-icono]'), base)
    const h0 = alto.current || c.offsetHeight, h1 = nuevo.offsetHeight
    if (!a || !b) { setSaliendo(null); return }
    const de = ESTILO[saliendo], ha = ESTILO[vista]
    const op = (el: Element, k: Keyframe[], o: KeyframeAnimationOptions) => { const x = el.animate(k, { fill: 'both', ...o }); anims.current.push(x); return x }

    // El contenido de antes se va; su caja se oculta al instante porque la forma ocupa su sitio
    viejo.querySelectorAll('[data-forma]').forEach(el => op(el, [{ opacity: 0 }, { opacity: 0 }], { duration: VIAJE + 600 }))
    op(viejo, [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(4px)' }], { duration: 360, easing: 'ease-out' })
    op(nuevo, [{ opacity: 0 }, { opacity: 0 }], { duration: SALIDA + VIAJE })

    // El panel cambia de alto mientras la forma viaja
    op(c, [{ height: `${h0}px` }, { height: `${h1}px` }], { duration: VIAJE, delay: SALIDA, easing: CURVA })

    // La forma: de la caja de origen a la de destino, con un «despegue» (sombra) a mitad de camino
    const rect = (q: Caja, s: typeof de) => ({ transform: `translate(${q.x}px, ${q.y}px)`, width: `${q.w}px`, height: `${q.h}px`, backgroundColor: temaActual() === 'oscuro' ? enOscuro(s.fondo) : s.fondo })
    op(f, [
      { ...rect(a, de), opacity: 1, boxShadow: '0 0 0 0 rgba(31,42,72,0)' },
      { offset: .5, boxShadow: '0 34px 60px -30px rgba(31,42,72,.4)' },
      { ...rect(b, ha), opacity: 1, boxShadow: '0 0 0 0 rgba(31,42,72,0)' },
    ], { duration: VIAJE, delay: SALIDA, easing: CURVA })
    const disc = f.querySelector('.disc')!, fino = f.querySelector('.fino')!
    op(disc, [{ opacity: de.discontinuo }, { opacity: ha.discontinuo }], { duration: VIAJE * .7, delay: SALIDA + VIAJE * .15, easing: 'ease-in-out' })
    op(fino, [{ opacity: 1 - de.discontinuo }, { opacity: 1 - ha.discontinuo }], { duration: VIAJE * .7, delay: SALIDA + VIAJE * .15, easing: 'ease-in-out' })

    // El icono vuela de un sitio a otro y se convierte en el otro icono (la ficha blanca solo existe en «subir»)
    if (ia && ib) {
      const pos = (q: Caja, v: Vista) => ({ transform: `translate(${q.x}px, ${q.y}px)`, width: `${q.w}px`, height: `${q.h}px`, borderRadius: v === 'subir' ? '20px' : '6px' })
      op(ic, [{ ...pos(ia, saliendo), opacity: 1 }, { ...pos(ib, vista), opacity: 1 }], { duration: VIAJE, delay: SALIDA, easing: CURVA })
      op(ic.querySelector('.chip')!, [{ opacity: saliendo === 'subir' ? 1 : 0 }, { opacity: vista === 'subir' ? 1 : 0 }], { duration: VIAJE * .6, delay: SALIDA + VIAJE * .2 })
      const gira = (es: boolean, sale: boolean) => ({ opacity: es ? 1 : 0, transform: `rotate(${es ? 0 : sale ? 90 : -90}deg) scale(${es ? 1 : .4})` })
      ic.querySelectorAll('.ico').forEach((el, k) => {
        const v: Vista = ORDEN[k]
        op(el, [gira(saliendo === v, false), gira(vista === v, true)], { duration: VIAJE * .55, delay: SALIDA + VIAJE * .25, easing: CURVA })
      })
    }

    // Llegada: la forma se funde con la caja real y aparece el resto del contenido, escalonado
    const fin = SALIDA + VIAJE
    const llegada = op(nuevo, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: fin - 40, easing: 'ease-out' })
    nuevo.querySelectorAll('.esc > *:not([data-forma]):not(:has([data-forma])), [data-forma] ~ *').forEach((el, k) => op(el, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: fin + 80 + k * 110, easing: 'cubic-bezier(.22,1,.36,1)' }))
    nuevo.querySelectorAll('[data-forma] > *').forEach((el, k) => op(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 550, delay: fin + k * 70, easing: 'ease-out' }))
    op(f, [{ opacity: 1 }, { opacity: 0 }], { duration: 360, delay: fin + 60 })
    op(ic, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: fin + 40 })

    let vivo = true
    llegada.finished.then(() => setTimeout(() => {
      if (!vivo) return
      anims.current.forEach(x => x.cancel()); anims.current = []
      setSaliendo(null)
      if (vista !== 'subir' && matchMedia('(hover: hover)').matches) (nuevo.querySelector('input, textarea') as HTMLElement | null)?.focus({ preventScroll: true })
    }, 900)).catch(() => { /* se canceló por otro cambio */ })
    return () => { vivo = false }
  }, [saliendo]) // eslint-disable-line react-hooks/exhaustive-deps

  const i = ORDEN.indexOf(vista)
  return (
    <div className="pp-panel">
      <div role="tablist" aria-label="Qué quieres hacer" className="relative mx-auto mb-3 grid max-w-[720px] grid-cols-3 overflow-hidden rounded-[18px] bg-white p-1 ring-1 ring-[#E8E2D8]">
        <span aria-hidden className="pointer-events-none absolute bottom-1 left-1 top-1 w-[calc((100%-8px)/3)] rounded-[14px] bg-azul shadow-[0_8px_18px_-8px_rgba(31,42,72,.7)] transition-transform duration-[1000ms] [transition-timing-function:cubic-bezier(.65,0,.25,1)] motion-reduce:transition-none" style={{ transform: `translateX(${i * 100}%)` }} />
        {PESTANAS.map(([v, I, corto, medio, largo]) => (
          <button key={v} role="tab" type="button" id={`tab-${v}`} aria-controls={`pane-${v}`} aria-selected={vista === v} onClick={() => vista !== v && cambiar(v)}
            className={cn('relative z-10 flex h-12 items-center justify-center gap-2 rounded-[14px] text-[15px] font-medium transition-colors duration-700', vista === v ? 'text-white' : 'text-[#6b6455] hover:text-azul')}>
            <I className="h-[18px] w-[18px] shrink-0" /><span className="sm:hidden">{corto}</span><span className="hidden sm:inline lg:hidden">{medio}</span><span className="hidden lg:inline">{largo}</span>
          </button>))}
      </div>

      <div className="rounded-[30px] bg-white p-3 shadow-[0_24px_48px_-32px_rgba(31,42,72,.28)] ring-1 ring-[#E8E2D8] sm:p-5">
        <div ref={cont} className="relative">
          {PESTANAS.map(([v]) => {
            const on = vista === v, visible = on || saliendo === v
            return (
              <div key={v} ref={el => { panes.current[v] = el }} id={`pane-${v}`} role="tabpanel" aria-labelledby={`tab-${v}`} aria-hidden={!on}
                {...(on ? {} : { inert: '' } as Record<string, string>)}
                className={cn('pp-pane w-full', on ? 'relative' : 'absolute inset-x-0 top-0', !visible && 'invisible opacity-0', saliendo === v && 'pointer-events-none')}>
                {v === 'subir' ? subir : v === 'comprobar' ? buscar : seguros}
              </div>)
          })}
          {/* La forma que viaja y su icono: solo se ven durante el cambio */}
          <div ref={forma} aria-hidden className="pointer-events-none absolute left-0 top-0 z-20 rounded-[22px] opacity-0">
            <span className="disc absolute inset-0 rounded-[22px] border-2 border-dashed border-[#D9C9AE]" />
            <span className="fino absolute inset-0 rounded-[22px] ring-1 ring-[#e4d9c7]" />
          </div>
          <div ref={icono} aria-hidden className="pointer-events-none absolute left-0 top-0 z-30 grid place-items-center opacity-0">
            <span className="chip absolute inset-0 rounded-[inherit] bg-white shadow-[0_10px_24px_-12px_rgba(70,50,20,.45)] ring-1 ring-[#EADBC5]" />
            <FileUp className="ico absolute h-7 w-7 text-azul" />
            <Search className="ico absolute h-5 w-5 text-[#8a7f6e]" />
            <ShieldCheck className="ico absolute h-5 w-5 text-[#8a7f6e]" />
          </div>
        </div>
      </div>
    </div>
  )
}
