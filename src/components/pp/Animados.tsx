// Piezas animadas que se usan en varias páginas: números que suben, la IA pensando, el texto que aparece
// palabra a palabra y un panel lateral para el detalle. Todo respeta «reducir movimiento».
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

const quieto = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Número que sube hasta su valor
export function Cuenta({ v, ms = 900, fmt = (x: number) => x.toLocaleString('es-ES') }: { v: number; ms?: number; fmt?: (x: number) => string }) {
  const [x, setX] = useState(0), desde = useRef(0)
  useEffect(() => {
    if (quieto()) { setX(v); return }
    const a = desde.current, t0 = performance.now(); let id = 0
    const paso = (t: number) => { const k = Math.min(1, (t - t0) / ms), y = Math.round(a + (v - a) * (1 - Math.pow(1 - k, 3))); setX(y); desde.current = y; if (k < 1) id = requestAnimationFrame(paso) }
    id = requestAnimationFrame(paso); return () => cancelAnimationFrame(id)
  }, [v, ms])
  return <>{fmt(x)}</>
}

// La IA pensando: puntos que saltan y frases que van cambiando
export function Pensando({ frases, className }: { frases: string[]; className?: string }) {
  const [i, setI] = useState(0)
  useEffect(() => { if (frases.length < 2) return; const t = setInterval(() => setI(x => (x + 1) % frases.length), 1600); return () => clearInterval(t) }, [frases.length])
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)} role="status">
      <span className="flex items-end gap-[3px]" aria-hidden>
        {[0, 1, 2].map(k => <span key={k} className="pp-anim h-[6px] w-[6px] animate-[puntos_1.1s_ease-in-out_infinite] rounded-full bg-melocoton" style={{ animationDelay: `${k * 0.14}s` }} />)}
      </span>
      <span key={i} className="pp-anim animate-[subtitulo_.5s_cubic-bezier(.22,1,.36,1)_both]">{frases[i]}</span>
    </span>
  )
}

// Líneas de carga con brillo que pasa
export function Esqueleto({ lineas = 3, className }: { lineas?: number; className?: string }) {
  return <div className={cn('space-y-2.5', className)} aria-hidden>{Array.from({ length: lineas }, (_, i) => <div key={i} className="pp-anim h-3.5 animate-[brillo_1.6s_linear_infinite] rounded-full bg-[linear-gradient(90deg,#F3ECE0_0%,#F3ECE0_35%,#FBF7F0_50%,#F3ECE0_65%,#F3ECE0_100%)] bg-[length:300%_100%]" style={{ width: `${[96, 88, 64, 78][i % 4]}%`, animationDelay: `${i * 0.12}s` }} />)}</div>
}

// Texto que aparece palabra a palabra (al llegar la respuesta de la IA)
export function Aparece({ texto, className }: { texto: string; className?: string }) {
  if (quieto()) return <span className={className}>{texto}</span>
  const ps = texto.split(/(\s+)/)
  return <span className={className}>{ps.map((p, i) => /^\s+$/.test(p) ? p : <span key={i} className="inline-block animate-[palabra_.45s_cubic-bezier(.22,1,.36,1)_both]" style={{ animationDelay: `${Math.min(i, 120) * 11}ms` }}>{p}</span>)}</span>
}

// Panel lateral (abajo en el móvil) para ver el detalle sin alargar la página
export function Panel({ abierto, onCerrar, titulo, children, pie }: { abierto: boolean; onCerrar: () => void; titulo: string; children: ReactNode; pie?: ReactNode }) {
  const [montado, setMontado] = useState(abierto), [visible, setVisible] = useState(false), cerrar = useRef<HTMLButtonElement>(null), cuerpo = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (abierto) { setMontado(true); const id = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true))); return () => cancelAnimationFrame(id) }
    setVisible(false); const t = setTimeout(() => setMontado(false), quieto() ? 0 : 380); return () => clearTimeout(t)
  }, [abierto])
  useEffect(() => {
    if (!abierto) return
    const antes = document.activeElement as HTMLElement | null, o = document.body.style.overflow
    document.body.style.overflow = 'hidden'; setTimeout(() => cerrar.current?.focus({ preventScroll: true }), 60)
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar() }
    addEventListener('keydown', f)
    return () => { document.body.style.overflow = o; removeEventListener('keydown', f); antes?.focus?.({ preventScroll: true }) }
  }, [abierto]) // eslint-disable-line react-hooks/exhaustive-deps
  // Al cambiar de contenido dentro del panel, vuelve arriba
  useEffect(() => { cuerpo.current?.scrollTo({ top: 0 }) }, [titulo])
  if (!montado) return null
  return (
    <div className="fixed inset-0 z-[60] print:hidden" role="dialog" aria-modal="true" aria-label={titulo}>
      <div onClick={onCerrar} className={cn('absolute inset-0 bg-[#1F2A48]/30 backdrop-blur-[2px] transition-opacity duration-300', visible ? 'opacity-100' : 'opacity-0')} />
      <div className={cn('absolute flex flex-col bg-white shadow-[0_30px_80px_-20px_rgba(31,42,72,.45)] transition-transform duration-[380ms] ease-[cubic-bezier(.22,1,.36,1)]',
        'inset-x-0 bottom-0 max-h-[90vh] rounded-t-[26px] sm:inset-x-auto sm:bottom-3 sm:right-3 sm:top-3 sm:max-h-none sm:w-[min(620px,calc(100vw-24px))] sm:rounded-[26px]',
        visible ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-x-[calc(100%+24px)] sm:translate-y-0')}>
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[#E6DCCB] sm:hidden" aria-hidden />
        <div className="absolute right-4 top-4 z-10 sm:top-5"><button ref={cerrar} type="button" onClick={onCerrar} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full bg-white ring-1 ring-[#E6DCCB] hover:bg-[#FBF7F0]"><X className="h-4 w-4" /></button></div>
        <div ref={cuerpo} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {pie && <div className="shrink-0 border-t border-[#F0E8DC] px-5 py-3 sm:px-7">{pie}</div>}
      </div>
    </div>
  )
}
