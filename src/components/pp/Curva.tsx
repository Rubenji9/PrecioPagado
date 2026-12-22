import { useEffect, useId, useRef, useState } from 'react'
import { eur } from '@/lib/datos'
import { ZONAS, LED_FUENTE } from './Led'

type Punto = { v: number; fuerte?: boolean }

// Curva luminosa (estilo gráfico de bolsa) con la forma de los precios reales y un cursor en tu precio
// Interactiva: al pasar el dedo o el ratón enseña cada precio y qué parte de la gente pagó menos;
// al tocar (o con las flechas del teclado) prueba ese precio si se pasa onElegir.
export function CurvaLed({ puntos, lo, hi, p25, p75, marcador, alto = 220, mini, etiqueta = true, onElegir }: {
  puntos: Punto[]; lo: number; hi: number; p25: number; p75: number; marcador?: number | null; alto?: number; mini?: boolean; etiqueta?: boolean; onElegir?: (v: number) => void
}) {
  const [sonda, setSonda] = useState<number | null>(null), [arrastrando, setArrastrando] = useState(false)
  const ref = useRef<HTMLDivElement>(null), id = useId().replace(/:/g, '')
  const [W, setW] = useState(600)
  useEffect(() => { const el = ref.current!; const ro = new ResizeObserver(() => setW(el.clientWidth || 600)); ro.observe(el); return () => ro.disconnect() }, [])
  const H = alto, arriba = mini ? 6 : 34, abajo = mini ? 4 : 18
  const N = 140, h = (hi - lo) / (mini ? 11 : 14)
  const ys = Array.from({ length: N + 1 }, (_, i) => { const x = lo + (i / N) * (hi - lo); return puntos.reduce((a, p) => a + (p.fuerte ? 1 : 0.7) * Math.exp(-0.5 * ((x - p.v) / h) ** 2), 0) })
  const m = Math.max(...ys) || 1
  const X = (v: number) => ((v - lo) / (hi - lo)) * W
  const Y = (d: number) => H - abajo - (d / m) * (H - arriba - abajo)
  const pts = ys.map((d, i) => [(i / N) * W, Y(d)] as const)
  const linea = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')
  const area = `${linea}L${W},${H - abajo}L0,${H - abajo}Z`
  const f = (v: number) => Math.min(1, Math.max(0, (v - lo) / (hi - lo)))
  const mk = marcador != null ? Math.min(hi, Math.max(lo, marcador)) : null
  const my = mk != null ? Y(ys[Math.round(f(mk) * N)]) : 0
  const zona = mk == null ? ZONAS.normal : mk < p25 ? ZONAS.bien : mk <= p75 ? ZONAS.normal : ZONAS.caro
  const izq = mk != null && X(mk) > W - 150
  const redondo = (v: number) => v >= 200 ? Math.round(v / 5) * 5 : Math.round(v)
  const desdeX = (cx: number) => { const b = ref.current!.getBoundingClientRect(); return redondo(lo + Math.min(1, Math.max(0, (cx - b.left) / b.width)) * (hi - lo)) }
  const pct = (v: number) => Math.round((puntos.filter(p => p.v < v).length / Math.max(1, puntos.length)) * 100)
  const cerca = (v: number) => { const t = (hi - lo) * 0.012; return puntos.filter(p => Math.abs(p.v - v) <= t).length }
  const sv = sonda != null ? Math.min(hi, Math.max(lo, sonda)) : null
  const sy = sv != null ? Y(ys[Math.round(f(sv) * N)]) : 0
  const sIzq = sv != null && X(sv) > W - 190
  const interactiva = !mini
  const paso = (hi - lo) / 40
  const tecla = (e: React.KeyboardEvent) => {
    const base = sonda ?? marcador ?? (p25 + p75) / 2
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? paso : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -paso : 0
    if (d) { e.preventDefault(); const v = redondo(Math.min(hi, Math.max(lo, base + d))); setSonda(v); onElegir?.(v) }
    if (e.key === 'Escape') setSonda(null)
  }
  return (
    <div ref={ref} className={`relative w-full ${interactiva ? (arrastrando ? 'cursor-grabbing ' : onElegir ? 'cursor-grab ' : 'cursor-crosshair ') + 'touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-[10px]' : ''}`} style={{ height: H }}
      {...(interactiva ? {
        // Arrastrar la bola (o tocar en cualquier punto) mueve tu precio, siempre dentro de los límites
        onPointerDown: (e: React.PointerEvent) => { const v = desdeX(e.clientX); setSonda(v); if (onElegir) { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setArrastrando(true); onElegir(v) } },
        onPointerMove: (e: React.PointerEvent) => { const v = desdeX(e.clientX); setSonda(v); if (arrastrando) onElegir?.(v) },
        onPointerUp: () => setArrastrando(false),
        onPointerCancel: () => setArrastrando(false),
        onPointerLeave: () => { if (!arrastrando) setSonda(null) },
        tabIndex: 0, role: 'slider', onKeyDown: tecla, onBlur: () => setSonda(null),
        'aria-label': onElegir ? 'Precio a comparar. Usa las flechas para probar otro precio' : 'Distribución de precios',
        'aria-valuemin': Math.round(lo), 'aria-valuemax': Math.round(hi), 'aria-valuenow': Math.round(sv ?? mk ?? (p25 + p75) / 2),
        'aria-valuetext': sv != null ? `${eur(sv)}: el ${pct(sv)} % pagó menos` : mk != null ? eur(mk) : undefined,
      } : {})}>
      <svg width={W} height={H} className="absolute inset-0 overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`z${id}`} x1="0" x2={W} y1="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset={f(p25) - 0.03} stopColor={ZONAS.bien} /><stop offset={f(p25) + 0.03} stopColor={ZONAS.normal} />
            <stop offset={f(p75) - 0.03} stopColor={ZONAS.normal} /><stop offset={f(p75) + 0.03} stopColor={ZONAS.caro} />
          </linearGradient>
          <linearGradient id={`v${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <mask id={`m${id}`}><rect width={W} height={H} fill={`url(#v${id})`} /></mask>
          <filter id={`g${id}`} filterUnits="userSpaceOnUse" x={-40} y={-40} width={W + 80} height={H + 80}><feGaussianBlur stdDeviation={mini ? 2 : 4} result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <path d={area} fill={`url(#z${id})`} mask={`url(#m${id})`} className="animate-[aparece_.9s_ease-out_.35s_both]" />
        <path d={linea} fill="none" stroke={`url(#z${id})`} strokeWidth={mini ? 1.6 : 2.2} filter={`url(#g${id})`} strokeLinejoin="round" pathLength={1} strokeDasharray="1" className="animate-[trazo_1.1s_cubic-bezier(.65,0,.35,1)_both]" />
        {!mini && puntos.map((p, i) => <line key={i} x1={X(p.v)} x2={X(p.v)} y1={H - abajo + 6} y2={H - abajo + 14} stroke="#F6F0E6" strokeOpacity={p.fuerte ? 0.75 : 0.3} strokeWidth="1.5" />)}
        {mk != null && <g style={{ transition: 'transform .25s' }}>
          <line x1={X(mk)} x2={X(mk)} y1={0} y2={H - abajo} stroke="#F6F0E6" strokeWidth="1.5" filter={`url(#g${id})`} opacity=".9" />
          <circle cx={X(mk)} cy={my} r={arrastrando ? 8 : 5.5} fill="#fff" filter={`url(#g${id})`} style={{ transition: 'r .2s' }} />
          <circle cx={X(mk)} cy={my} r="11" fill={zona} opacity=".25" />
        </g>}
        {sv != null && <g pointerEvents="none">
          <line x1={X(sv)} x2={X(sv)} y1={arriba - 6} y2={H - abajo} stroke="#F6F0E6" strokeOpacity=".45" strokeDasharray="3 4" />
          <circle cx={X(sv)} cy={sy} r="4" fill="#131a2e" stroke="#F6F0E6" strokeWidth="2" />
        </g>}
      </svg>
      {sv != null && <span className="pointer-events-none absolute z-10 whitespace-nowrap rounded-[10px] bg-[#F6F0E6] px-2.5 py-1.5 text-[12.5px] leading-tight text-azul shadow-[0_8px_24px_-8px_rgba(0,0,0,.6)]" style={{ left: X(sv) + (sIzq ? -10 : 10), top: Math.max(0, sy - 52), transform: sIzq ? 'translateX(-100%)' : undefined }}>
        <b className="text-[14px]" style={LED_FUENTE}>{eur(sv)}</b><br />{pct(sv)} % pagó menos{cerca(sv) ? ` · ${cerca(sv)} ${cerca(sv) === 1 ? 'caso' : 'casos'} aquí` : ''}{onElegir && !arrastrando && <span className="text-azul/60"> · toca o arrastra</span>}
      </span>}
      {mk != null && etiqueta && sv == null && <span className="pointer-events-none absolute top-0 whitespace-nowrap text-[18px] tracking-[0.03em]" style={{ ...LED_FUENTE, color: '#F6F0E6', left: X(mk) + (izq ? -12 : 12), transform: izq ? 'translateX(-100%)' : undefined }}>{eur(marcador ?? mk)}{marcador != null && (marcador > hi || marcador < lo) ? (marcador > hi ? ' →' : ' ←') : ''}</span>}
    </div>
  )
}
