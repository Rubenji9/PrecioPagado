// Piezas comunes de las calculadoras: campos, tique, sello, fuentes, preguntas, compartir, el selector para pasar
// de una a otra y lo que se guarda en la dirección.
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { ArrowRight, Calculator, Car, Dog, Check, ChevronDown, CreditCard, ExternalLink, FileUp, Hammer, Minus, Plus, Share2, ShieldCheck, type LucideIcon } from 'lucide-react'
import { CALCULADORAS, calculadoraDe, textoReferencia, type Fuente, type Pregunta, type Referencia } from '@/lib/calculadoras'
import { SEGUROS_ACTIVO } from '@/lib/datos'
import { conRutas, ir, rutaActual, url } from '@/lib/ruta'
import { medir } from '@/lib/medir'
import { cn } from '@/lib/utils'
import { ICONOS_SECTOR } from './comun'
import { LED_FUENTE } from './Led'
import { InsertarCalculadora } from './Insertar'

// Dentro de otra web (/insertar/calculadora/…): solo la calculadora, sin preguntas, ni otras calculadoras, ni compartir
export const EnInsertada = createContext(false)
export const useInsertada = () => useContext(EnInsertada)
// Lo que solo sale en preciopagado.es, no dentro de otra web (los avisos por email, por ejemplo)
export const SoloWeb = ({ children }: { children: React.ReactNode }) => useInsertada() ? null : <>{children}</>

export const ZIGZAG = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 16px 100%'
export const hoyLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
// «1.500» son mil quinientos; «4.6» o «0.149», decimales; con coma, la coma es el decimal
export const num = (s: string) => {
  let x = s
  if (x.includes(',')) x = x.replace(/\./g, '').replace(',', '.')
  else if ((x.match(/\./g) ?? []).length === 1) { const [a, b] = x.split('.'); if (a !== '0' && a !== '' && b.length === 3) x = a + b }
  else x = x.replace(/\./g, '')
  const n = parseFloat(x); return Number.isFinite(n) ? n : 0
}

// Lo que eliges vive en la dirección (?m=60&c=33…): se lee al entrar y se reescribe al cambiar, sin recargar
export function useEnDireccion<T extends Record<string, unknown>>(inicial: T, leer: (q: URLSearchParams, base: T) => T, escribir: (v: T) => Record<string, string | number>) {
  const [v, setV] = useState<T>(() => { try { return leer(new URLSearchParams(location.search), inicial) } catch { return inicial } })
  const primera = useRef(true), usada = useRef(false)
  useEffect(() => {
    if (primera.current) { primera.current = false; return }
    if (!usada.current) { usada.current = true; contar('uso') } // una vez por visita: alguien ha usado la calculadora
    const q = new URLSearchParams(Object.entries(escribir(v)).map(([k, x]) => [k, String(x)]))
    try { history.replaceState(history.state, '', `${location.pathname}?${q}${location.hash}`) } catch { /* sin historial */ }
  }, [v])
  return [v, setV] as const
}
// Uso de cada calculadora (anónimo, como el resto de la medición): para el panel
export const contar = (accion: 'uso' | 'compartir') => { const m = /^(?:calculadoras|insertar\/calculadora)\/([a-z-]+)/.exec(rutaActual()); if (m) medir('calculadora', { sector: m[1], k: accion }) }
export const entero = (q: URLSearchParams, k: string, def: number, min = 0, max = 1e6) => { const x = q.get(k); const n = x == null ? NaN : Number(x); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def }

// Todas las calculadoras, también la del seguro dental (que vive en /seguro-dental)
export const TODAS = () => [...CALCULADORAS.map(c => ({ h: `calculadoras/${c.slug}`, t: c.t, d: c.d, sector: c.sector, corto: c.corto, grupo: c.grupo as string })),
  ...(SEGUROS_ACTIVO ? [{ h: 'seguro-dental', t: '¿Te compensa un seguro dental?', d: 'Marca los tratamientos y compara la cuota con lo que pagarías sin seguro.', sector: 'dentistas', corto: 'Seguro dental', grupo: 'Dinero' }] : [])]

// Icono de cada calculadora: el de su sector, salvo las que tienen uno propio
const PROPIOS: Record<string, LucideIcon> = { 'calculadoras/financiar': CreditCard, 'calculadoras/garantia': ShieldCheck, 'calculadoras/reparar-o-comprar': Hammer, 'calculadoras/coste-coche': Car, 'calculadoras/coste-mascota': Dog }
export const iconoDe = (c: { h: string; sector: string }): LucideIcon => PROPIOS[c.h] ?? ICONOS_SECTOR[c.sector] ?? Calculator

// Para pasar de una calculadora a otra sin volver atrás
export function CambiarCalculadora({ actual }: { actual: string }) {
  const caja = useRef<HTMLElement>(null)
  // En el móvil la lista se desliza: deja a la vista la calculadora en la que estás
  useEffect(() => {
    const c = caja.current, a = c?.querySelector<HTMLElement>('[aria-current="page"]')
    if (c && a && c.scrollWidth > c.clientWidth) c.scrollLeft = a.offsetLeft - (c.clientWidth - a.offsetWidth) / 2
  }, [actual])
  return (
    <nav ref={caja} aria-label="Calculadoras" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      <ul className="flex w-max gap-1 rounded-full bg-white p-1 ring-1 ring-[#e3d6c0] sm:w-auto sm:flex-wrap sm:rounded-[22px]">
        <li><a href={url('calculadoras')} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium text-[#6b6455] hover:bg-suave hover:text-azul"><Calculator aria-hidden className="h-4 w-4" />Todas</a></li>
        {TODAS().map(c => { const I = iconoDe(c), si = c.h === actual; return (
          <li key={c.h}><a href={url(c.h)} aria-current={si ? 'page' : undefined} className={cn('inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-medium', si ? 'bg-azul text-white' : 'hover:bg-suave')}><I aria-hidden className={cn('h-4 w-4', si && 'text-melocoton')} />{c.corto}</a></li>) })}
      </ul>
    </nav>
  )
}

// ───────── Piezas comunes ─────────
export function Cabecera({ titulo, intro, actual }: { titulo: string; intro: string; actual: string }) {
  if (useInsertada()) return (
    <section className="mx-auto max-w-[1200px] px-4 pt-4 sm:px-8">
      <h1 className="display max-w-[900px] text-[28px] leading-[1.06] sm:text-[34px]">{titulo}</h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#5f594d]">{intro}</p>
    </section>
  )
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-8 sm:pt-10">
      <CambiarCalculadora actual={actual} />
      <h1 className="display mt-6 max-w-[900px] text-[34px] leading-[1.04] sm:text-[52px]">{titulo}</h1>
      <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">{intro}</p>
    </section>
  )
}
export const H2 = ({ children, id }: { children: React.ReactNode; id?: string }) => <h2 id={id} className="text-[22px] font-semibold leading-tight sm:text-[24px]">{children}</h2>
export const Tarjeta = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cn('rounded-[24px] bg-white p-5 ring-1 ring-[#e8dcc8] sm:p-6', className)}>{children}</div>

export function Campo({ id, etiqueta, ayuda, children }: { id: string; etiqueta: string; ayuda?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="border-t border-dashed border-[#e8dcc8] py-4 first:border-t-0 first:pt-0 last:pb-0">
      <label htmlFor={id} className="block text-[15px] font-semibold">{etiqueta}</label>
      <div className="mt-2">{children}</div>
      {ayuda && <p className="mt-1.5 text-[13px] leading-snug text-[#8a7f6e]">{ayuda}</p>}
    </div>
  )
}
export function Euros({ id, v, cambia, max = 100000, unidad = '€' }: { id: string; v: number; cambia: (n: number) => void; max?: number; unidad?: string }) {
  const [t, setT] = useState(String(v).replace('.', ','))
  useEffect(() => { if (num(t) !== v) setT(String(v).replace('.', ',')) }, [v])
  return (
    <div className="relative w-full max-w-[220px]">
      <input id={id} inputMode="decimal" autoComplete="off" value={t} onChange={e => { const s = e.target.value.replace(/[^\d.,]/g, ''); setT(s); cambia(Math.min(max, num(s))) }}
        className="h-12 w-full rounded-full bg-suave pl-5 pr-10 text-[18px] tabular-nums outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul" style={LED_FUENTE} />
      <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[16px] text-[#8a7f6e]">{unidad}</span>
    </div>
  )
}
export function Pasos({ v, cambia, etiqueta, min = 0, max = 60, sufijo }: { v: number; cambia: (n: number) => void; etiqueta: string; min?: number; max?: number; sufijo?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <button type="button" onClick={() => cambia(Math.max(min, v - 1))} disabled={v <= min} aria-label={`Quitar: ${etiqueta}`} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-azul/15 hover:bg-suave disabled:opacity-30"><Minus className="h-4 w-4" /></button>
      <span className={cn('min-w-[2.4rem] text-center text-[19px] tabular-nums', v > 0 ? 'text-azul' : 'text-[#b9ad99]')} style={LED_FUENTE} aria-live="polite">{v}</span>
      <button type="button" onClick={() => cambia(Math.min(max, v + 1))} disabled={v >= max} aria-label={`Añadir: ${etiqueta}`} className="grid h-9 w-9 place-items-center rounded-full bg-azul text-white hover:bg-noche disabled:opacity-30"><Plus className="h-4 w-4" /></button>
      {sufijo && <span className="ml-1 text-[13.5px] text-[#6b6455]">{sufijo}</span>}
    </span>
  )
}
export function Elegir<T extends string | number>({ v, cambia, opciones, etiqueta }: { v: T; cambia: (x: T) => void; opciones: [T, string][]; etiqueta: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex flex-wrap gap-1.5">
      {opciones.map(([k, t]) => <button key={String(k)} type="button" role="radio" aria-checked={v === k} onClick={() => cambia(k)}
        className={cn('min-h-10 rounded-full px-4 py-2 text-left text-[14.5px] font-medium ring-1', v === k ? 'bg-azul text-white ring-azul' : 'bg-white ring-[#e3d6c0] hover:bg-suave')}>{t}</button>)}
    </div>
  )
}
export function Sello({ texto, tono }: { texto: string; tono: 'verde' | 'naranja' | 'rojo' }) {
  const c = tono === 'verde' ? 'border-[#7FB596] text-[#7FB596]' : tono === 'naranja' ? 'border-melocoton text-melocoton' : 'border-[#F2875A] text-[#F2875A]'
  return <span className={cn('pp-cmp-sello inline-block whitespace-nowrap rounded-[10px] border-[3px] px-2.5 py-1 text-[15px] font-black uppercase tracking-[.06em]', c)} style={{ animationDelay: '150ms' }}>{texto}</span>
}
export function Fuentes({ xs }: { xs: Fuente[] }) {
  if (useInsertada()) return (
    <details className="group mt-2"><summary className="flex cursor-pointer list-none items-center gap-1.5 text-[14px] font-semibold">Fuentes ({xs.length})<ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" /></summary>
      <ul className="mt-2 space-y-1.5">{xs.map(f => <li key={f.u}><a href={f.u} target="_blank" rel="noopener noreferrer" className="text-[13.5px] leading-snug underline decoration-azul/25 underline-offset-2">{f.t}</a></li>)}</ul>
    </details>
  )
  return (
    <div className="mt-10"><H2>Fuentes</H2>
      <ul className="mt-3 space-y-2">{xs.map(f => <li key={f.u}><a href={f.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 text-[14.5px] leading-snug underline decoration-azul/25 underline-offset-2 hover:decoration-azul">{f.t}<ExternalLink aria-hidden className="mt-1 h-3.5 w-3.5 shrink-0" /></a></li>)}</ul>
    </div>
  )
}
export function Preguntas({ qs }: { qs: Pregunta[] }) {
  if (useInsertada()) return null
  return (
    <div className="mt-10"><H2>Preguntas frecuentes</H2>
      <div className="mt-4 divide-y divide-[#eadfce] overflow-hidden rounded-[22px] bg-white ring-1 ring-[#eadfce]">{qs.map(q => (
        <details key={q.p} className="group px-5 py-4">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[16px] font-semibold"><span>{q.p}</span><ChevronDown aria-hidden className="mt-0.5 h-5 w-5 shrink-0 transition-transform group-open:rotate-180" /></summary>
          <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">{q.r}</p>
        </details>))}
      </div>
    </div>
  )
}
// Al compartir, el enlace lleva la cifra (/r/calculadora/cifra?…): así la vista previa de WhatsApp o X enseña
// el resultado. Al abrirlo, la web pasa a /calculadoras/calculadora con lo mismo elegido.
export function Compartir({ texto, cifra }: { texto: string; cifra?: string }) {
  const [hecho, setHecho] = useState(false)
  if (useInsertada()) return null
  const f = async () => {
    contar('compartir')
    const h = rutaActual(), q = new URLSearchParams(location.search); q.set('ref', 'compartido')
    const u = conRutas && cifra && h.startsWith('calculadoras/') ? `${location.origin}/r/${h.slice(13)}/${encodeURIComponent(cifra)}?${q}` : location.href
    try { if (navigator.share) { await navigator.share({ title: 'Precio Pagado', text: texto, url: u }); return } } catch (e) { if ((e as Error)?.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(u); setHecho(true); setTimeout(() => setHecho(false), 2200) } catch { /* sin portapapeles */ }
  }
  return <button type="button" onClick={f} className="pildora h-11 gap-2 bg-melocoton px-5 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]">{hecho ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}{hecho ? 'Enlace copiado' : 'Compartir el resultado'}</button>
}
export function Subir({ titulo, texto }: { titulo: string; texto: string }) {
  if (useInsertada()) return null
  return (
    <button onClick={() => ir('subir')} className="mt-10 flex w-full items-center gap-4 rounded-[22px] bg-azul px-5 py-5 text-left text-suave hover:bg-noche sm:px-6">
      <FileUp aria-hidden className="h-7 w-7 shrink-0 text-melocoton" />
      <span className="min-w-0 flex-1"><b className="block text-[16.5px]">{titulo}</b><span className="text-[14px] text-suave/70">{texto}</span></span>
      <ArrowRight className="h-5 w-5 shrink-0 text-melocoton" />
    </button>
  )
}
export function Otras({ actual }: { actual: string }) {
  const c = calculadoraDe(actual.replace(/^calculadoras\//, ''))
  if (useInsertada()) return null
  return (
    <>
    {c && <div className="mt-10 flex flex-col gap-3 rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <span className="min-w-0"><b className="block text-[16px]">¿Tienes una web o escribes en un medio?</b><span className="text-[14px] leading-snug text-[#6b6455]">Pon esta calculadora en tu artículo, gratis. Se actualiza sola con los precios nuevos.</span></span>
      <InsertarCalculadora slug={c.slug} titulo={c.t} className="pildora h-11 shrink-0 gap-2 bg-azul px-5 text-[14.5px] font-semibold text-white hover:bg-noche" />
    </div>}
    <div className="mt-10"><H2>Otras calculadoras</H2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">{TODAS().filter(c => c.h !== actual).map(c => { const I = iconoDe(c); return (
        <li key={c.h}><a href={url(c.h)} className="flex h-full flex-col gap-2 rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce] hover:bg-[#fffdf8]"><I aria-hidden className="h-5 w-5 text-[#8a7f6e]" /><b className="text-[15px] leading-snug">{c.t}</b></a></li>) })}
      </ul>
    </div>
    </>
  )
}
export const Ref = ({ r }: { r: Referencia | null }) => r ? <>{textoReferencia(r)} · <a href={url(r.ruta)} className="underline decoration-azul/25 underline-offset-2 hover:text-azul">{r.n} precios</a></> : null
// Ticket de papel con el borde de abajo en zigzag
export function Ticket({ titulo, children, className }: { titulo: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('relative bg-white px-5 pb-10 pt-5 text-azul shadow-[0_18px_40px_-28px_rgba(31,42,72,.55)] dark:bg-[#1F2535] sm:px-6', className)} style={{ mask: ZIGZAG, WebkitMask: ZIGZAG, borderRadius: '20px 20px 0 0' }}>
      <p className="text-center text-[12.5px] font-semibold tracking-[.18em] text-[#8a7f6e]">{titulo}</p>
      <div className="mt-3 border-t border-dashed border-[#d9ccb6]" />
      {children}
    </div>
  )
}

