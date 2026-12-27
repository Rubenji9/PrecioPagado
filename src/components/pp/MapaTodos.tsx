// Mapa «Todos los precios»: cuántos precios hay en cada provincia, de todos los sectores. Sirve para ver de un
// vistazo dónde se ha subido más y saltar a cualquier trabajo. Solo cuenta precios: no enseña negocios ni municipios.
import { temaActual, useColor } from '@/lib/tema'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Minus, RotateCcw, ArrowRight, X, FileUp, Receipt, BookOpen, MapPin } from 'lucide-react'
import MAPA from '@/data/mapa.json'
import { todos, nombreSector } from '@/lib/todo'
import { nombreProvincia, ccaaDeProvincia, CCAA } from '@/lib/geo'
import { ir } from '@/lib/ruta'
import { ICONOS_SECTOR } from './comun'
import { cn } from '@/lib/utils'
import { Cuenta } from './Animados'
import { rutaProvincia } from '@/lib/provincias'

type Forma = { c: string; n: string; d: string; x: number; y: number }
const M = MAPA as unknown as { vb: string; prov: Forma[]; limites: string; canarias: string; ceutaMelilla: Forma[] }
const VB = M.vb.split(' ').map(Number) as [number, number, number, number]
const FORMAS = [...M.prov, ...(M.ceutaMelilla ?? [])]
const num = (n: number) => n.toLocaleString('es-ES')

export type Prov = { c: string; nombre: string; ccaa: string; n: number; pagados: number; sectores: [string, number][]; trabajos: { sector: string; k: string; nombre: string; n: number }[] }

// Todo agrupado por provincia (se calcula una vez)
export function resumenProvincias() {
  const g = new Map<string, { n: number; pagados: number; s: Map<string, number>; t: Map<string, { sector: string; k: string; nombre: string; n: number }> }>()
  let sinLugar = 0
  const xs = todos()
  for (const x of xs) {
    if (!x.prov) { sinLugar++; continue }
    const e = g.get(x.prov) ?? { n: 0, pagados: 0, s: new Map(), t: new Map() }
    e.n++; if (x.pagado) e.pagados++
    e.s.set(x.sector, (e.s.get(x.sector) ?? 0) + 1)
    const id = `${x.sector}/${x.k}`, t = e.t.get(id) ?? { sector: x.sector, k: x.k, nombre: x.trabajo, n: 0 }; t.n++; e.t.set(id, t)
    g.set(x.prov, e)
  }
  const provs: Prov[] = [...g].map(([c, e]) => ({ c, nombre: nombreProvincia(c) || c, ccaa: CCAA[ccaaDeProvincia(c)] ?? '', n: e.n, pagados: e.pagados, sectores: [...e.s].sort((a, b) => b[1] - a[1]), trabajos: [...e.t.values()].sort((a, b) => b.n - a.n) })).sort((a, b) => b.n - a.n)
  return { provs, total: xs.length, conLugar: xs.length - sinLugar, sinLugar, max: provs[0]?.n ?? 1, pagados: xs.filter(x => x.pagado).length }
}

// Escala de crema a azul de la marca, en logaritmo (Madrid no se come al resto)
// En oscuro va al revés: de la noche a un azul claro que brilla donde hay más precios
const PARADAS = ['#F4ECDF', '#D6DDEE', '#9DAAD0', '#55669A', '#1F2A48']
const PARADAS_OSCURO = ['#1D2436', '#26345A', '#3B5296', '#6A86D6', '#B8CAFA']
const hex = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
export function colorCantidad(n: number, max: number) {
  const osc = temaActual() === 'oscuro', P = osc ? PARADAS_OSCURO : PARADAS
  if (!n) return osc ? '#181D2A' : '#F7F2E9'
  const t = Math.min(1, Math.log1p(n) / Math.log1p(max)) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(t)), f = t - i
  const [a, b] = [hex(P[i]), hex(P[i + 1])]
  return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * f)).join(',')})`
}

type Vista = { vb: [number, number, number, number]; centrar: (x: number, y: number, w: number) => void; zoom: (f: number) => void; todo: () => void }

export function MapaTodos({ vista, provSel, setProvSel, onTrabajo }: { vista: Vista; provSel: string | null; setProvSel: (c: string | null) => void; onTrabajo: (sector: string, k: string) => void }) {
  const r = useMemo(resumenProvincias, [])
  const col = useColor()
  const porC = useMemo(() => new Map(r.provs.map(p => [p.c, p])), [r])
  const [encima, setEncima] = useState<{ p: Prov | null; n: string; x: number; y: number } | null>(null)
  const [lleno, setLleno] = useState(false)
  const ficha = useRef<HTMLElement>(null)
  useEffect(() => { const id = requestAnimationFrame(() => setLleno(true)); return () => cancelAnimationFrame(id) }, [])
  const elegida = provSel ? porC.get(provSel) ?? null : null
  const elegir = (c: string | null) => {
    setProvSel(c)
    if (!c) return vista.todo()
    const f = FORMAS.find(x => x.c === c); if (f) vista.centrar(f.x, f.y, c === '51' || c === '52' ? 60 : 230)
    if (innerWidth < 1024) setTimeout(() => ficha.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350)
  }
  const top = r.provs.slice(0, 5).map(p => p.c)
  const escala = vista.vb[2] / VB[2]

  return (
    <>
      <section className="bg-[#FCF9F4]">
        <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)] items-stretch gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <div className="relative flex flex-col overflow-hidden rounded-[26px] bg-white ring-1 ring-[#EADFCF]">
            <div className="flex items-center justify-between gap-3 border-b border-[#F0E8DC] px-5 py-3.5">
              <p className="min-w-0 truncate text-[14px] font-medium">Todos los precios <span className="font-normal text-[#8a7f6e]">· por provincia</span></p>
              <div className="flex shrink-0 gap-1.5">
                {([[Plus, () => vista.zoom(1.8), 'Acercar'], [Minus, () => vista.zoom(1 / 1.8), 'Alejar'], [RotateCcw, () => elegir(null), 'Ver toda España']] as const).map(([I, f, t]) => <button key={t} type="button" onClick={f} aria-label={t} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-[#E6DCCB] hover:bg-[#FBF7F0]"><I className="h-4 w-4" /></button>)}
              </div>
            </div>
            <div className="relative flex flex-1 items-center" onMouseLeave={() => setEncima(null)}>
              <svg viewBox={vista.vb.join(' ')} className="block h-auto w-full select-none" role="img" aria-label="Mapa de España con el número de precios de cada provincia">
                {FORMAS.map(f => {
                  const p = porC.get(f.c), activa = provSel === f.c, apagada = !!provSel && !activa
                  return (
                    <path key={f.c} d={f.d} vectorEffect="non-scaling-stroke" className="cursor-pointer"
                      style={{ fill: lleno ? colorCantidad(p?.n ?? 0, r.max) : col('#F7F2E9'), opacity: apagada ? 0.45 : 1, transition: 'fill .9s cubic-bezier(.22,1,.36,1), opacity .5s ease', transitionDelay: lleno && !provSel ? `${Math.round(((f.x - VB[0]) / VB[2]) * 700)}ms` : '0ms' }}
                      stroke={activa ? col('#1F2A48', 'texto') : col('#fff', 'borde')} strokeWidth={activa ? 2.4 : 1.1}
                      onClick={() => elegir(activa ? null : f.c)}
                      onMouseMove={ev => { const b = (ev.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setEncima({ p: p ?? null, n: p?.nombre ?? (nombreProvincia(f.c) || f.n), x: ev.clientX - b.left, y: ev.clientY - b.top }) }} />)
                })}
                <path d={M.limites} fill="none" stroke="#fff" strokeWidth={0.6} vectorEffect="non-scaling-stroke" pointerEvents="none" />
                <path d={M.canarias} fill="none" stroke="#d8cbb3" strokeWidth={1} strokeDasharray="4 5" vectorEffect="non-scaling-stroke" pointerEvents="none" />
                {/* Las cinco provincias con más precios llevan su número encima */}
                {lleno && FORMAS.filter(f => top.includes(f.c)).map(f => { const p = porC.get(f.c)!, i = top.indexOf(f.c); return (
                  <g key={`n${f.c}`} pointerEvents="none" className="animate-[pieza_.6s_cubic-bezier(.22,1,.36,1)_both]" style={{ animationDelay: `${900 + i * 120}ms`, transformBox: 'fill-box', transformOrigin: 'center' }}>
                    <rect x={f.x - 19 * escala} y={f.y - 10 * escala} width={38 * escala} height={20 * escala} rx={10 * escala} fill="#fff" opacity={0.95} />
                    <text x={f.x} y={f.y} dy="0.35em" textAnchor="middle" fontSize={11.5 * escala} fontWeight={700} fill="#1F2A48">{num(p.n)}</text>
                  </g>) })}
              </svg>
              {encima && <div className="pointer-events-none absolute z-10 w-max max-w-[240px] -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-[14px] bg-azul px-3.5 py-2.5 text-white shadow-[0_18px_40px_-18px_rgba(0,0,0,.6)]" style={{ left: encima.x, top: encima.y }}>
                <p className="text-[13.5px] font-semibold">{encima.n}</p>
                <p className="text-[12.5px] text-white/75">{encima.p ? <><b className="text-white">{num(encima.p.n)}</b> {encima.p.n === 1 ? 'precio' : 'precios'} · {encima.p.trabajos.length} {encima.p.trabajos.length === 1 ? 'trabajo' : 'trabajos'}</> : 'Aún sin precios: sube el primero'}</p>
              </div>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[#F0E8DC] px-5 py-3 text-[12.5px] text-[#6b6455]">
              <span className="flex items-center gap-2 whitespace-nowrap">Menos precios<span className="h-2.5 w-14 shrink-0 rounded-full sm:w-24" style={{ background: `linear-gradient(90deg, ${PARADAS.join(', ')})` }} />Más precios</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-[#b4552a]" />{num(r.conLugar)} de {num(r.total)} precios tienen provincia</span>
            </div>
          </div>

          <aside ref={ficha} aria-live="polite" className="scroll-mt-20 rounded-[26px] bg-white ring-1 ring-[#EADFCF]">
            {elegida ? <FichaProvincia p={elegida} max={r.max} onCerrar={() => elegir(null)} onTrabajo={onTrabajo} />
              : provSel ? <SinPrecios c={provSel} onCerrar={() => elegir(null)} />
              : <ResumenTodos r={r} onElegir={c => elegir(c)} onTrabajo={onTrabajo} />}
          </aside>
        </div>
      </section>

      {/* Todas las provincias */}
      <section className="border-y border-[#EFE7DA]">
        <div className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="titular text-[30px] sm:text-[36px]">Todas las provincias</h2>
            <p className="text-[14px] text-[#8a7f6e]">{num(r.total)} precios en total · {num(r.pagados)} pagados de verdad</p>
          </div>
          <div className="mt-5 overflow-hidden rounded-[22px] ring-1 ring-[#EADFCF]">
            <div className="hidden grid-cols-[44px_minmax(0,1.2fr)_minmax(180px,1.4fr)_100px_110px_minmax(0,1fr)] gap-4 bg-[#FCFAF6] px-6 py-3 text-[12.5px] font-medium text-[#8a7f6e] md:grid"><span>#</span><span>Provincia</span><span /><span className="text-right">Precios</span><span className="text-right">Pagados</span><span>Lo que más hay</span></div>
            <ul className="divide-y divide-[#F0E8DC]">
              {r.provs.map((p, i) => { const I = ICONOS_SECTOR[p.sectores[0]?.[0]]; return (
                <li key={p.c}>
                  <button type="button" onClick={() => { elegir(p.c); scrollTo({ top: 0, behavior: 'smooth' }) }} className={cn('grid w-full grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-5 py-3.5 text-left hover:bg-[#FCFAF6] md:grid-cols-[44px_minmax(0,1.2fr)_minmax(180px,1.4fr)_100px_110px_minmax(0,1fr)] md:gap-x-4 md:px-6', provSel === p.c && 'bg-[#FBF7F0]')}>
                    <span className="text-[13px] tabular-nums text-[#a79c89]">{i + 1}</span>
                    <span className="min-w-0"><span className="block truncate text-[15px] font-medium">{p.nombre}</span><span className="block truncate text-[12.5px] text-[#8a7f6e]">{p.ccaa}</span></span>
                    <span className="text-right text-[16px] font-semibold tabular-nums md:hidden">{num(p.n)}</span>
                    <span className="col-span-3 md:col-span-1"><span className="block h-2 rounded-full bg-[#F1EADD]"><span className="block h-2 rounded-full" style={{ width: `${Math.max(2, Math.log1p(p.n) / Math.log1p(r.max) * 100)}%`, background: colorCantidad(p.n, r.max) }} /></span></span>
                    <span className="hidden text-right text-[16px] font-semibold tabular-nums md:block">{num(p.n)}</span>
                    <span className="hidden text-right text-[14px] tabular-nums text-[#6b6455] md:block">{num(p.pagados)}</span>
                    <span className="hidden min-w-0 items-center gap-2 text-[14px] text-[#5f594d] md:flex">{I && <I className="h-4 w-4 shrink-0 text-[#b4552a]" />}<span className="truncate">{nombreSector(p.sectores[0]?.[0] ?? '')}</span></span>
                  </button>
                </li>) })}
            </ul>
          </div>
          {r.sinLugar > 0 && <p className="mt-3 text-[13px] text-[#8a7f6e]">Además hay {num(r.sinLugar)} precios sin provincia conocida (tarifas nacionales, estudios y guías): cuentan para lo normal en España, pero no salen en el mapa.</p>}
        </div>
      </section>
    </>
  )
}

function FichaProvincia({ p, max, onCerrar, onTrabajo }: { p: Prov; max: number; onCerrar: () => void; onTrabajo: (sector: string, k: string) => void }) {
  const ref = p.n - p.pagados, maxS = p.sectores[0]?.[1] ?? 1
  return (
    <div key={p.c} className="flex h-full animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both] flex-col p-6 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-[#F1EADD] px-3 py-1 text-[12.5px] font-medium">{p.ccaa || 'Provincia'}</span>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-[#E6DCCB] hover:bg-[#FBF7F0]"><X className="h-4 w-4" /></button>
      </div>
      <h2 className="titular mt-4 text-[30px] sm:text-[34px]">{p.nombre}</h2>
      <div className="mt-5 flex items-end gap-3">
        <p className="text-[52px] font-semibold leading-none tracking-tight tabular-nums"><Cuenta v={p.n} /></p>
        <p className="mb-1.5 text-[15px] text-[#6b6455]">{p.n === 1 ? 'precio' : 'precios'} en {p.trabajos.length} {p.trabajos.length === 1 ? 'trabajo' : 'trabajos'}</p>
      </div>
      {/* Facturas reales frente a referencias */}
      <div className="mt-5">
        <div className="flex h-3 overflow-hidden rounded-full bg-[#F1EADD]" aria-hidden>
          <span className="h-full origin-left animate-[barrido_.9s_cubic-bezier(.22,1,.36,1)_both] bg-[#2E8B64]" style={{ width: `${(p.pagados / p.n) * 100}%` }} />
          <span className="h-full origin-left animate-[barrido_.9s_cubic-bezier(.22,1,.36,1)_.15s_both] bg-[#C9B48E]" style={{ width: `${(ref / p.n) * 100}%` }} />
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[#5f594d]">
          <span className="flex items-center gap-1.5"><Receipt className="h-3.5 w-3.5 text-[#2E8B64]" /><b>{num(p.pagados)}</b> pagados de verdad</span>
          <span className="flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-[#9a8256]" /><b>{num(ref)}</b> presupuestos, tarifas y referencias</span>
        </p>
      </div>
      <h3 className="mt-6 text-[13px] font-medium text-[#8a7f6e]">Por sector</h3>
      <ul className="mt-2 space-y-2">
        {p.sectores.slice(0, 5).map(([s, n], i) => { const I = ICONOS_SECTOR[s]; return (
          <li key={s} className="grid grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)_auto] items-center gap-3 text-[14px]">
            <span className="flex min-w-0 items-center gap-2">{I && <I className="h-4 w-4 shrink-0 text-[#b4552a]" />}<span className="truncate">{nombreSector(s)}</span></span>
            <span className="h-2 rounded-full bg-[#F1EADD]"><span className="block h-2 origin-left animate-[barrido_.8s_cubic-bezier(.22,1,.36,1)_both] rounded-full bg-azul" style={{ width: `${(n / maxS) * 100}%`, animationDelay: `${150 + i * 80}ms` }} /></span>
            <span className="text-right font-semibold tabular-nums">{num(n)}</span>
          </li>) })}
      </ul>
      <h3 className="mt-6 text-[13px] font-medium text-[#8a7f6e]">Los trabajos con más precios aquí</h3>
      <ul className="mt-2 divide-y divide-[#F0E8DC]">
        {p.trabajos.slice(0, 5).map(t => (
          <li key={t.sector + t.k}><button type="button" onClick={() => onTrabajo(t.sector, t.k)} className="group flex w-full items-center justify-between gap-3 py-2.5 text-left">
            <span className="min-w-0"><span className="block truncate text-[14.5px] font-medium group-hover:text-[#b4552a]">{t.nombre}</span><span className="block text-[12px] text-[#8a7f6e]">{nombreSector(t.sector)}</span></span>
            <span className="flex shrink-0 items-center gap-2 text-[14px] tabular-nums text-[#5f594d]">{num(t.n)}<ArrowRight className="h-3.5 w-3.5 opacity-40 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" /></span>
          </button></li>))}
      </ul>
      <p className="mt-2 text-[12.5px] text-[#a79c89]">Toca un trabajo para ver sus precios por zonas.</p>
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
        <button type="button" onClick={() => ir(rutaProvincia(p.c))} className="inline-flex h-11 items-center gap-2 rounded-full bg-azul px-5 text-[14.5px] font-medium text-white hover:bg-noche">Ver {p.nombre} a fondo<ArrowRight className="h-4 w-4" /></button>
        <button type="button" onClick={() => ir('subir')} className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-[14.5px] font-medium ring-1 ring-[#E6DCCB] hover:ring-azul/40"><FileUp className="h-4 w-4" />Suma tu factura</button>
        <span className="text-[12.5px] text-[#8a7f6e]">{Math.round((p.n / max) * 100) >= 100 ? 'La provincia con más precios' : `${Math.round((p.n / max) * 100)} % de la que más tiene`}</span>
      </div>
    </div>
  )
}

function SinPrecios({ c, onCerrar }: { c: string; onCerrar: () => void }) {
  return (
    <div key={c} className="flex h-full animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both] flex-col p-6 sm:p-7">
      <div className="flex justify-end"><button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-[#E6DCCB] hover:bg-[#FBF7F0]"><X className="h-4 w-4" /></button></div>
      <h2 className="titular mt-2 text-[30px] sm:text-[34px]">{nombreProvincia(c)}</h2>
      <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f594d]">Aún no tenemos precios con su lugar en esta provincia. Si has pagado un trabajo aquí, tu factura será la primera.</p>
      <button type="button" onClick={() => ir('subir')} className="mt-6 inline-flex h-11 w-max items-center gap-2 rounded-full bg-azul px-5 text-[14.5px] font-medium text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir mi factura</button>
    </div>
  )
}

function ResumenTodos({ r, onElegir, onTrabajo }: { r: ReturnType<typeof resumenProvincias>; onElegir: (c: string) => void; onTrabajo: (sector: string, k: string) => void }) {
  const trabajos = useMemo(() => { const m = new Map<string, { sector: string; k: string; nombre: string; n: number }>(); for (const p of r.provs) for (const t of p.trabajos) { const id = t.sector + '/' + t.k, e = m.get(id) ?? { ...t, n: 0 }; e.n += t.n; m.set(id, e) } return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 4) }, [r])
  return (
    <div className="flex h-full flex-col p-6 sm:p-7">
      <p className="text-[13px] text-[#8a7f6e]">Todos los sectores</p>
      <h2 className="titular mt-1 text-[30px] sm:text-[34px]">Dónde hay más precios</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Cuanto más azul, más precios se han subido y recogido en esa provincia. Toca una para ver qué hay.</p>
      <ul className="mt-5 space-y-2">
        {r.provs.slice(0, 6).map((p, i) => (
          <li key={p.c}><button type="button" onClick={() => onElegir(p.c)} className="grid w-full grid-cols-[22px_minmax(0,8.5rem)_minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-2 py-2 text-left hover:bg-[#FCFAF6]">
            <span className="text-[12.5px] tabular-nums text-[#a79c89]">{i + 1}</span>
            <span className="truncate text-[14.5px] font-medium">{p.nombre}</span>
            <span className="h-2 rounded-full bg-[#F1EADD]"><span className="block h-2 origin-left animate-[barrido_.9s_cubic-bezier(.22,1,.36,1)_both] rounded-full" style={{ width: `${(p.n / r.max) * 100}%`, background: colorCantidad(p.n, r.max), animationDelay: `${300 + i * 90}ms` }} /></span>
            <span className="text-right text-[14.5px] font-semibold tabular-nums">{num(p.n)}</span>
          </button></li>))}
      </ul>
      <h3 className="mt-6 text-[13px] font-medium text-[#8a7f6e]">Los trabajos con más precios</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {trabajos.map(t => { const I = ICONOS_SECTOR[t.sector]; return <button key={t.sector + t.k} type="button" onClick={() => onTrabajo(t.sector, t.k)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#FBF7F0] px-3.5 text-[13.5px] font-medium ring-1 ring-[#EFE6D8] hover:ring-azul/40">{I && <I className="h-3.5 w-3.5 text-[#b4552a]" />}{t.nombre}<span className="text-[#a79c89]">{num(t.n)}</span></button> })}
      </div>
      <p className="mt-auto flex items-start gap-2 pt-6 text-[13px] leading-relaxed text-[#8a7f6e]"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#b4552a]" />Aquí solo contamos precios. Para ver cuánto se paga, elige un trabajo arriba: lo verás por zonas de al menos 3 negocios.</p>
    </div>
  )
}
