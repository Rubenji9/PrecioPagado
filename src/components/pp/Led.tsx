import { useTema } from '@/lib/tema'
import { cn } from '@/lib/utils'

export const ZONAS = { bien: '#7FB596', normal: '#F6F0E6', caro: '#F0A979' }
export const LED_FUENTE = { fontFamily: 'Doto, "JetBrains Mono", monospace', fontWeight: 800 } as const

type Punto = { v: number; fuerte?: boolean }

// Matriz de puntos tipo LED: cada columna es una franja de precio y cada punto encendido, un caso real
export function LedMatriz({ puntos, lo, hi, cols = 36, filas = 8, marcador, color, oscuro = true, className }: {
  puntos: Punto[]; lo: number; hi: number; cols?: number; filas?: number; marcador?: number | null; color: (v: number) => string; oscuro?: boolean; className?: string
}) {
  const tema = useTema()
  oscuro = oscuro || tema === 'oscuro'
  const ancho = (hi - lo) / cols || 1
  const col = (v: number) => Math.min(cols - 1, Math.max(0, Math.floor((v - lo) / ancho)))
  const pilas: Punto[][] = Array.from({ length: cols }, () => [])
  ;[...puntos].sort((a, b) => Number(b.fuerte ?? 0) - Number(a.fuerte ?? 0)).forEach(p => pilas[col(p.v)].push(p))
  const mc = marcador != null ? col(marcador) : -1
  const apagado = oscuro ? 'rgba(246,240,230,.09)' : 'rgba(31,42,72,.08)'
  return (
    <div className={cn('grid gap-[3px] sm:gap-1', className)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} role="img" aria-label={`${puntos.length} casos entre ${Math.round(lo)} y ${Math.round(hi)} euros`}>
      {Array.from({ length: filas }).flatMap((_, f) => pilas.map((pila, c) => {
        const nivel = filas - 1 - f, p = pila[nivel], centro = lo + (c + 0.5) * ancho
        const encendido = !!p, cursor = c === mc && !encendido
        const k = color(centro)
        return <span key={`${f}-${c}`} className="aspect-square rounded-full transition-[background-color,box-shadow,opacity] duration-300"
          style={{ background: encendido ? k : cursor ? (oscuro ? 'rgba(246,240,230,.35)' : 'rgba(31,42,72,.3)') : apagado, opacity: encendido && !p.fuerte ? 0.55 : 1, boxShadow: encendido && oscuro ? `0 0 8px ${k}99` : undefined }} />
      }))}
    </div>
  )
}

// Barra de segmentos encendidos hasta un valor
export function LedBarra({ valor, max, segmentos = 32, color, oscuro: oscuroPedido, className }: { valor: number; max: number; segmentos?: number; color: string | ((i: number) => string); oscuro?: boolean; className?: string }) {
  const tema = useTema(), oscuro = oscuroPedido || tema === 'oscuro'
  const n = Math.round((valor / max) * segmentos)
  return (
    <div className={cn('flex gap-[3px]', className)} aria-hidden>
      {Array.from({ length: segmentos }).map((_, i) => {
        const k = typeof color === 'function' ? color(i) : color
        return <span key={i} className="h-3 flex-1 rounded-[3px] transition-colors duration-300" style={{ background: i < n ? k : oscuro ? 'rgba(246,240,230,.09)' : 'rgba(31,42,72,.08)', boxShadow: i < n && oscuro ? `0 0 6px ${k}80` : undefined }} />
      })}
    </div>
  )
}
