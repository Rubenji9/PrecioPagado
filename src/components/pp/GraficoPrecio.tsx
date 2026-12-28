// Gráfico del resultado del comprobador, en el lenguaje LED de la web.
// Con 5 precios o más: una matriz de puntos (cada columna es un tramo de precio y se enciende de abajo arriba),
// la franja de colores alineada con la escala y tu precio como una aguja que se desliza al escribir.
// Con menos: cada precio como un punto con su cifra, sobre el tramo en el que se cobra.
import { useMemo, useState } from 'react'
import { eur } from '@/lib/datos'
import { ZONAS, LED_FUENTE } from './Led'
import { cn } from '@/lib/utils'

type Valor = { v: number; fuerte: boolean }
type Resumen = { n: number; min: number; max: number; med: number; p25: number; p75: number; pocos: boolean }
const red = (v: number) => (v >= 100 ? Math.round(v / 5) * 5 : Math.round(v))

const zonaDe = (v: number, s: Resumen) => (v < s.p25 ? 'bien' : v <= s.p75 ? 'normal' : 'caro') as keyof typeof ZONAS

export function GraficoPrecio({ valores, s, precio, onElegir }: { valores: Valor[]; s: Resumen; precio: number | null; onElegir: (v: number) => void }) {
  // La escala siempre incluye tu precio (si no es disparatado), para que la aguja no se quede pegada al borde
  const conPrecio = precio != null && precio > s.min / 4 && precio < s.max * 4
  const [lo, hi] = useMemo(() => {
    const a = Math.min(s.min, conPrecio ? precio! : s.min), b = Math.max(s.max, conPrecio ? precio! : s.max)
    const m = (b - a || b || 1) * 0.08
    return [Math.max(0, a - m), b + m]
  }, [s.min, s.max, precio, conPrecio])
  const x = (v: number) => Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100))
  return s.pocos
    ? <PocosCasos valores={valores} precio={conPrecio ? precio : null} x={x} onElegir={onElegir} />
    : <Matriz valores={valores} s={s} lo={lo} hi={hi} x={x} precio={conPrecio ? precio : null} onElegir={onElegir} />
}

// Aguja de tu precio: línea luminosa con su cifra encima (la cifra no se sale por los bordes)
function Aguja({ x, precio, color }: { x: number; precio: number; color: string }) {
  return (
    <span className="pointer-events-none absolute inset-y-0 z-10 transition-[left] duration-500 ease-[cubic-bezier(.34,1.4,.5,1)]" style={{ left: `${x}%` }}>
      <span className="absolute inset-y-6 w-[2px] -translate-x-1/2 rounded-full" style={{ background: color, boxShadow: `0 0 14px ${color}, 0 0 4px ${color}` }} />
      <span className="absolute top-0 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[12.5px] font-semibold text-[#131a2e] transition-[transform,background] duration-500" style={{ background: color, transform: `translateX(${-Math.min(88, Math.max(12, x))}%)`, boxShadow: `0 6px 18px -6px ${color}` }}>
        Tú · <span style={LED_FUENTE}>{eur(Math.round(precio))}</span>
      </span>
    </span>)
}

function Matriz({ valores, s, lo, hi, x, precio, onElegir }: { valores: Valor[]; s: Resumen; lo: number; hi: number; x: (v: number) => number; precio: number | null; onElegir: (v: number) => void }) {
  const [activa, setActiva] = useState<number | null>(null)
  // Con pocos precios, menos columnas y menos filas: la matriz no se queda vacía
  const COLS = valores.length < 15 ? 16 : 22
  const { cols, FILAS } = useMemo(() => {
    const w = (hi - lo) / COLS
    const c = Array.from({ length: COLS }, (_, i) => ({ desde: lo + i * w, hasta: lo + (i + 1) * w, v: [] as number[], pagados: 0 }))
    for (const p of valores) { const i = Math.min(COLS - 1, Math.max(0, Math.floor((p.v - lo) / w))); c[i].v.push(p.v); if (p.fuerte) c[i].pagados++ }
    const max = Math.max(1, ...c.map(z => z.v.length)), filas = Math.min(8, Math.max(5, max + 3))
    // La columna más alta llega casi arriba; las de un solo precio se quedan bajas
    return { FILAS: filas, cols: c.map(z => ({ ...z, luces: z.v.length ? Math.max(2, Math.round((z.v.length / max) * (filas - 1))) : 0, zona: zonaDe((z.desde + z.hasta) / 2, s) })) }
  }, [valores, lo, hi, s, COLS])
  const mia = precio != null ? Math.min(COLS - 1, Math.max(0, Math.floor(((precio - lo) / (hi - lo)) * COLS))) : null
  const zonaMia = precio != null ? zonaDe(precio, s) : null
  const leyenda: { z: keyof typeof ZONAS; t: string; r: string }[] = [
    { z: 'bien', t: 'Buen precio', r: `< ${eur(Math.round(s.p25))}` },
    { z: 'normal', t: 'Lo habitual', r: `${eur(Math.round(s.p25)).replace(/\s*€$/, '')}–${eur(Math.round(s.p75))}` },
    { z: 'caro', t: 'Caro', r: `> ${eur(Math.round(s.p75))}` },
  ]
  return (
    <div className="select-none">
      <div className="relative pt-9 pb-1">
        {precio != null && zonaMia && mia != null && (() => { const c = ((mia + 0.5) / COLS) * 100, col = ZONAS[zonaMia]; return (
          <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-9">
            <span className="absolute top-0 transition-[left] duration-500 ease-[cubic-bezier(.34,1.4,.5,1)]" style={{ left: `${c}%` }}>
              <span className="absolute top-0 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[12.5px] font-semibold text-[#131a2e]" style={{ background: col, transform: `translateX(${-Math.min(88, Math.max(12, c))}%)`, boxShadow: `0 6px 18px -6px ${col}` }}>Tú · <span style={LED_FUENTE}>{eur(Math.round(precio))}</span></span>
              <span className="absolute top-[24px] h-[9px] w-[2px] -translate-x-1/2 rounded-full" style={{ background: col, boxShadow: `0 0 8px ${col}` }} />
            </span>
          </span>) })()}
        {activa != null && cols[activa].v.length > 0 && <span className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 whitespace-nowrap rounded-[10px] bg-[#F6F0E6] px-2.5 py-1 text-[12.5px] text-[#131a2e] shadow-lg" style={{ left: `${Math.min(85, Math.max(15, ((activa + 0.5) / COLS) * 100))}%` }}>
          <b>{cols[activa].v.length} {cols[activa].v.length === 1 ? 'precio' : 'precios'}</b> · {red(cols[activa].desde).toLocaleString('es-ES')}–{eur(red(cols[activa].hasta))}{cols[activa].pagados ? ` · ${cols[activa].pagados} ${cols[activa].pagados === 1 ? 'pagado' : 'pagados'}` : ''}
        </span>}
        <div className="grid items-end gap-[3px]" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }} onPointerLeave={() => setActiva(null)}>
          {cols.map((c, i) => {
            const vacia = !c.v.length, color = ZONAS[c.zona], tenue = mia != null && mia !== i
            return (
              <button key={i} type="button" disabled={vacia} tabIndex={vacia ? -1 : 0}
                aria-label={vacia ? undefined : `${c.v.length} ${c.v.length === 1 ? 'precio' : 'precios'} entre ${eur(red(c.desde))} y ${eur(red(c.hasta))}. Probar este precio`}
                onPointerEnter={() => setActiva(i)} onFocus={() => setActiva(i)} onBlur={() => setActiva(null)}
                onClick={() => { const o = [...c.v].sort((a, b) => a - b); onElegir(red(o[Math.floor(o.length / 2)])) }}
                className={cn('group flex flex-col-reverse gap-[3px] rounded-full px-[1px] py-1 outline-none transition-[background,box-shadow] duration-300 focus-visible:ring-2 focus-visible:ring-white/60 enabled:cursor-pointer', mia === i && 'bg-white/[.07]')}
                style={mia === i && zonaMia ? { boxShadow: `inset 0 0 0 1.5px ${ZONAS[zonaMia]}99, 0 0 18px -4px ${ZONAS[zonaMia]}` } : undefined}>
                {Array.from({ length: FILAS }, (_, f) => {
                  const on = f < c.luces
                  return <span key={f} className={cn('mx-auto block aspect-square w-full max-w-[11px] rounded-full transition-[opacity,transform] duration-300', on && 'pp-gp-led', on && 'group-hover:scale-110')}
                    style={on ? { background: color, opacity: tenue ? 0.42 : 1, boxShadow: tenue ? 'none' : `0 0 8px ${color}99`, animationDelay: `${i * 26 + f * 55}ms` } : { background: 'rgba(255,255,255,.06)' }} />
                })}
              </button>)
          })}
        </div>
      </div>
      {/* Escala: la franja de colores está en la misma escala que la matriz */}
      <div className="relative mt-2 h-[6px] overflow-hidden rounded-full bg-white/[.06]">
        <span className="pp-gp-franja absolute inset-y-0 left-0 rounded-l-full" style={{ width: `${x(s.p25)}%`, background: ZONAS.bien, opacity: zonaMia && zonaMia !== 'bien' ? 0.35 : 0.9 }} />
        <span className="pp-gp-franja absolute inset-y-0" style={{ left: `${x(s.p25)}%`, width: `${x(s.p75) - x(s.p25)}%`, background: ZONAS.normal, opacity: zonaMia && zonaMia !== 'normal' ? 0.35 : 0.9, animationDelay: '120ms' }} />
        <span className="pp-gp-franja absolute inset-y-0 right-0 rounded-r-full" style={{ left: `${x(s.p75)}%`, background: ZONAS.caro, opacity: zonaMia && zonaMia !== 'caro' ? 0.35 : 0.9, animationDelay: '240ms' }} />
      </div>
      <div className="relative mt-1.5 h-5 text-[12px] text-white/45" style={LED_FUENTE}>
        <span className="absolute left-0">{eur(red(lo))}</span>
        <span className="absolute -translate-x-1/2 whitespace-nowrap text-white/80" style={{ left: `${Math.min(80, Math.max(20, x(s.med)))}%` }}>▲ {eur(Math.round(s.med))}</span>
        <span className="absolute right-0">{eur(red(hi))}</span>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2">
        {leyenda.map(l => { const yo = zonaMia === l.z; return (
          <li key={l.z} className={cn('rounded-[12px] px-2.5 py-2 transition-[background,box-shadow,opacity] duration-300 sm:px-3', yo ? 'bg-white/[.09] ring-1' : 'bg-white/[.03]', zonaMia && !yo && 'opacity-55')} style={yo ? { ['--tw-ring-color' as string]: `${ZONAS[l.z]}88` } : undefined}>
            <span className="flex items-center gap-1.5 text-[12.5px] font-semibold sm:text-[13px]" style={{ color: ZONAS[l.z] }}><span className={cn('h-2 w-2 shrink-0 rounded-full', yo && 'motion-safe:animate-[respira_1.6s_ease-in-out_infinite]')} style={{ background: ZONAS[l.z] }} />{l.t}</span>
            <span className="mt-0.5 block text-[11.5px] leading-tight text-white/55 sm:text-[12px]">{l.r}</span>
          </li>) })}
      </ul>
      <p className="mt-2 text-center text-[12px] text-white/40">▲ lo que paga la persona del medio · toca una columna para probar ese precio</p>
    </div>)
}

function PocosCasos({ valores, precio, x, onElegir }: { valores: Valor[]; precio: number | null; x: (v: number) => number; onElegir: (v: number) => void }) {
  const orden = [...valores].sort((a, b) => a.v - b.v)
  const min = orden[0].v, max = orden[orden.length - 1].v
  // Cifras arriba y abajo alternas cuando dos puntos están cerca, para que no se pisen
  const abajo = orden.map((p, i) => i > 0 && x(p.v) - x(orden[i - 1].v) < 14 && i % 2 === 1)
  // Con tan pocos casos no juzgamos: la aguja va en el color neutro
  const color = ZONAS.normal
  return (
    <div className="select-none">
      <div className="relative h-[150px]">
        {precio != null && <Aguja x={x(precio)} precio={precio} color={color} />}
        <div className="absolute inset-x-0 top-[88px] h-[3px] -translate-y-1/2 rounded-full bg-white/10" />
        <div className="pp-gp-tramo absolute top-[88px] h-[3px] -translate-y-1/2 rounded-full" style={{ left: `${x(min)}%`, width: `${Math.max(0.5, x(max) - x(min))}%`, background: `linear-gradient(90deg,${ZONAS.bien},${ZONAS.normal},${ZONAS.caro})`, boxShadow: '0 0 12px rgba(240,169,121,.45)' }} />
        {orden.map((p, i) => (
          <button key={i} type="button" onClick={() => onElegir(Math.round(p.v))} aria-label={`${eur(p.v)}, ${p.fuerte ? 'pagado' : 'presupuesto o tarifa'}. Probar este precio`}
            className="group absolute top-[88px] grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/60" style={{ left: `${x(p.v)}%` }}>
            <span className="pp-gp-cae block h-3.5 w-3.5 rounded-full transition-transform group-hover:scale-125" style={{ animationDelay: `${250 + i * 140}ms`, background: p.fuerte ? '#F6F0E6' : '#131a2e', boxShadow: p.fuerte ? '0 0 12px rgba(246,240,230,.85)' : 'inset 0 0 0 2px rgba(246,240,230,.85)' }} />
            <span className={cn('pp-gp-cifra absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[13px] text-white/85', abajo[i] ? 'top-[38px]' : 'bottom-[38px]')} style={{ ...LED_FUENTE, animationDelay: `${450 + i * 140}ms` }}>{eur(Math.round(p.v))}</span>
          </button>))}
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-white/45">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#F6F0E6]" />pagado</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full shadow-[inset_0_0_0_1.5px_rgba(246,240,230,.8)]" />presupuesto o tarifa</span>
        <span>Toca un punto para probar ese precio</span>
      </p>
    </div>)
}
