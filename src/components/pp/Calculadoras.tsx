// Calculadoras: índice, coste del carnet de conducir, «¿me lo tienen que arreglar gratis?» y «¿te compensa el seguro
// de mascota?». Las cuentas y las normas están en src/lib/calculadoras.ts. Lo que eliges se guarda en la dirección,
// para que el enlace que compartes enseñe el mismo resultado.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Calculator, Check, ChevronDown, Copy, ExternalLink, FileUp, Info, Minus, Plus, Share2, ShieldCheck } from 'lucide-react'
import {
  avisosCarnet, calcularCarnet, calcularMascota, CALCULADORAS, carnetInicial, cartaGarantia, datosCarnet, duracion, ESTUDIOS_CARNET, eurC, fechaLarga,
  FUENTES_CARNET, FUENTES_GARANTIA, FUENTES_MASCOTA, garantia, garantiaInicial, GASTOS_MASCOTA, MERCADO_MASCOTA, mascotaInicial, precioArreglo, preciosMascota,
  PREGUNTAS_CARNET, PREGUNTAS_GARANTIA, PREGUNTAS_MASCOTA, PRODUCTOS_GARANTIA, RC_MASCOTA, TASA_DGT, textoReferencia, tiempo,
  type EntradaCarnet, type EntradaGarantia, type EntradaMascota, type Fuente, type Pregunta, type Referencia,
} from '@/lib/calculadoras'
import { eur, redondo } from '@/lib/datos'
import { ir, url } from '@/lib/ruta'
import { cn } from '@/lib/utils'
import { ICONOS_SECTOR } from './comun'
import { LED_FUENTE } from './Led'
import { NoEncontrada } from './NoEncontrada'
import DENTALES from '@/data/seguros_dentales.json'
import { SEGUROS_ACTIVO } from '@/lib/datos'

const ZIGZAG = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 16px 100%'
const hoyLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const num = (s: string) => { const n = parseFloat(s.replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0 }

// Lo que eliges vive en la dirección (?m=60&c=33…): se lee al entrar y se reescribe al cambiar, sin recargar
function useEnDireccion<T extends Record<string, unknown>>(inicial: T, leer: (q: URLSearchParams, base: T) => T, escribir: (v: T) => Record<string, string | number>) {
  const [v, setV] = useState<T>(() => { try { return leer(new URLSearchParams(location.search), inicial) } catch { return inicial } })
  const primera = useRef(true)
  useEffect(() => {
    if (primera.current) { primera.current = false; return }
    const q = new URLSearchParams(Object.entries(escribir(v)).map(([k, x]) => [k, String(x)]))
    try { history.replaceState(history.state, '', `${location.pathname}?${q}${location.hash}`) } catch { /* sin historial */ }
  }, [v])
  return [v, setV] as const
}
const entero = (q: URLSearchParams, k: string, def: number, min = 0, max = 1e6) => { const x = q.get(k); const n = x == null ? NaN : Number(x); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def }

// Todas las calculadoras, también la del seguro dental (que vive en /seguro-dental)
const TODAS = () => [...CALCULADORAS.map(c => ({ h: `calculadoras/${c.slug}`, t: c.t, d: c.d, sector: c.sector as string, corto: c.slug === 'carnet-de-conducir' ? 'Carnet de conducir' : c.slug === 'garantia' ? 'Garantía' : 'Seguro de mascota' })),
  ...(SEGUROS_ACTIVO ? [{ h: 'seguro-dental', t: '¿Te compensa un seguro dental?', d: 'Marca los tratamientos y compara la cuota con lo que pagarías sin seguro.', sector: 'dentistas', corto: 'Seguro dental' }] : [])]

// Para pasar de una calculadora a otra sin volver atrás
export function CambiarCalculadora({ actual }: { actual: string }) {
  const caja = useRef<HTMLElement>(null)
  // En el móvil la lista se desliza: deja a la vista la calculadora en la que estás
  useEffect(() => {
    const c = caja.current, a = c?.querySelector<HTMLElement>('[aria-current="page"]')
    if (c && a && c.scrollWidth > c.clientWidth) c.scrollLeft = a.offsetLeft - (c.clientWidth - a.offsetWidth) / 2
  }, [actual])
  return (
    <nav ref={caja} aria-label="Calculadoras" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
      <ul className="flex w-max gap-1.5 rounded-full bg-white p-1 ring-1 ring-[#e3d6c0]">
        <li><a href={url('calculadoras')} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium text-[#6b6455] hover:bg-suave hover:text-azul"><Calculator aria-hidden className="h-4 w-4" />Todas</a></li>
        {TODAS().map(c => { const I = ICONOS_SECTOR[c.sector] ?? Calculator, si = c.h === actual; return (
          <li key={c.h}><a href={url(c.h)} aria-current={si ? 'page' : undefined} className={cn('inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-medium', si ? 'bg-azul text-white' : 'hover:bg-suave')}><I aria-hidden className={cn('h-4 w-4', si && 'text-melocoton')} />{c.corto}</a></li>) })}
      </ul>
    </nav>
  )
}

// Bloque de la portada: cada calculadora como un tique con una cifra de verdad
export function SeccionCalculadoras() {
  const cifras = useMemo(() => {
    const carnet = calcularCarnet(carnetInicial()).total, mascota = calcularMascota(mascotaInicial()).necesario
    return {
      'calculadoras/carnet-de-conducir': [eur(Math.round(carnet)), 'con 20 clases y aprobando a la primera'],
      'calculadoras/garantia': ['3 años', 'de garantía en lo que compras nuevo. ¿Cuánto te queda?'],
      'calculadoras/seguro-mascota': [eur(Math.round(mascota)), 'al año en el veterinario para que compense un seguro de 25 € al mes'],
      'seguro-dental': [`${(DENTALES as unknown[]).length} seguros`, 'frente a lo que pagarías sin seguro, tratamiento a tratamiento'],
    } as Record<string, [string, string]>
  }, [])
  return (
    <section className="bg-azul px-4 py-20 text-suave sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1120px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[14px] font-medium text-melocoton">Calculadoras</p>
            <h2 className="titular mt-3 text-[36px] sm:text-[54px]">Haz la cuenta antes de pagar</h2>
            <p className="mt-4 text-[16.5px] leading-relaxed text-suave/75">Con los precios que paga la gente y las normas oficiales enlazadas. Cambia lo que quieras y comparte el resultado.</p>
          </div>
          <a href={url('calculadoras')} className="pildora h-12 gap-2 bg-suave/10 px-6 text-[15px] text-suave ring-1 ring-suave/20 hover:bg-suave/15">Ver todas<ArrowRight className="h-4 w-4" /></a>
        </div>
        <ul className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {TODAS().map(c => { const I = ICONOS_SECTOR[c.sector] ?? Calculator, [v, d] = cifras[c.h] ?? ['', '']; return (
            <li key={c.h} className="w-[78%] shrink-0 snap-start sm:w-auto">
              <a href={url(c.h)} className="group flex h-full flex-col bg-white px-5 pb-10 pt-5 text-azul transition-transform hover:-translate-y-1" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG, borderRadius: '20px 20px 0 0' }}>
                <span className="flex items-center gap-2 text-[13px] font-semibold text-[#8a7f6e]"><I aria-hidden className="h-4 w-4" />{c.corto}</span>
                <b className="mt-3 block text-[19px] leading-snug">{c.t}</b>
                <span className="mt-5 border-t border-dashed border-[#d9ccb6] pt-4">
                  <span className="block whitespace-nowrap text-[34px] leading-none" style={LED_FUENTE}>{v}</span>
                  <span className="mt-2 block text-[13.5px] leading-snug text-[#6b6455]">{d}</span>
                </span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[14.5px] font-semibold">Calcular<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
              </a>
            </li>) })}
        </ul>
      </div>
    </section>
  )
}

// ───────── Piezas comunes ─────────
function Cabecera({ titulo, intro, actual }: { titulo: string; intro: string; actual: string }) {
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-8 sm:pt-10">
      <CambiarCalculadora actual={actual} />
      <h1 className="display mt-6 max-w-[900px] text-[34px] leading-[1.04] sm:text-[52px]">{titulo}</h1>
      <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">{intro}</p>
    </section>
  )
}
const H2 = ({ children, id }: { children: React.ReactNode; id?: string }) => <h2 id={id} className="text-[22px] font-semibold leading-tight sm:text-[24px]">{children}</h2>
const Tarjeta = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cn('rounded-[24px] bg-white p-5 ring-1 ring-[#e8dcc8] sm:p-6', className)}>{children}</div>

function Campo({ id, etiqueta, ayuda, children }: { id: string; etiqueta: string; ayuda?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="border-t border-dashed border-[#e8dcc8] py-4 first:border-t-0 first:pt-0 last:pb-0">
      <label htmlFor={id} className="block text-[15px] font-semibold">{etiqueta}</label>
      <div className="mt-2">{children}</div>
      {ayuda && <p className="mt-1.5 text-[13px] leading-snug text-[#8a7f6e]">{ayuda}</p>}
    </div>
  )
}
function Euros({ id, v, cambia, max = 100000, unidad = '€' }: { id: string; v: number; cambia: (n: number) => void; max?: number; unidad?: string }) {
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
function Pasos({ v, cambia, etiqueta, min = 0, max = 60, sufijo }: { v: number; cambia: (n: number) => void; etiqueta: string; min?: number; max?: number; sufijo?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <button type="button" onClick={() => cambia(Math.max(min, v - 1))} disabled={v <= min} aria-label={`Quitar: ${etiqueta}`} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-azul/15 hover:bg-suave disabled:opacity-30"><Minus className="h-4 w-4" /></button>
      <span className={cn('min-w-[2.4rem] text-center text-[19px] tabular-nums', v > 0 ? 'text-azul' : 'text-[#b9ad99]')} style={LED_FUENTE} aria-live="polite">{v}</span>
      <button type="button" onClick={() => cambia(Math.min(max, v + 1))} disabled={v >= max} aria-label={`Añadir: ${etiqueta}`} className="grid h-9 w-9 place-items-center rounded-full bg-azul text-white hover:bg-noche disabled:opacity-30"><Plus className="h-4 w-4" /></button>
      {sufijo && <span className="ml-1 text-[13.5px] text-[#6b6455]">{sufijo}</span>}
    </span>
  )
}
function Elegir<T extends string | number>({ v, cambia, opciones, etiqueta }: { v: T; cambia: (x: T) => void; opciones: [T, string][]; etiqueta: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex flex-wrap gap-1.5">
      {opciones.map(([k, t]) => <button key={String(k)} type="button" role="radio" aria-checked={v === k} onClick={() => cambia(k)}
        className={cn('min-h-10 rounded-full px-4 py-2 text-left text-[14.5px] font-medium ring-1', v === k ? 'bg-azul text-white ring-azul' : 'bg-white ring-[#e3d6c0] hover:bg-suave')}>{t}</button>)}
    </div>
  )
}
function Sello({ texto, tono }: { texto: string; tono: 'verde' | 'naranja' | 'rojo' }) {
  const c = tono === 'verde' ? 'border-[#7FB596] text-[#7FB596]' : tono === 'naranja' ? 'border-melocoton text-melocoton' : 'border-[#F2875A] text-[#F2875A]'
  return <span className={cn('pp-cmp-sello inline-block whitespace-nowrap rounded-[10px] border-[3px] px-2.5 py-1 text-[15px] font-black uppercase tracking-[.06em]', c)} style={{ animationDelay: '150ms' }}>{texto}</span>
}
function Fuentes({ xs }: { xs: Fuente[] }) {
  return (
    <div className="mt-10"><H2>Fuentes</H2>
      <ul className="mt-3 space-y-2">{xs.map(f => <li key={f.u}><a href={f.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 text-[14.5px] leading-snug underline decoration-azul/25 underline-offset-2 hover:decoration-azul">{f.t}<ExternalLink aria-hidden className="mt-1 h-3.5 w-3.5 shrink-0" /></a></li>)}</ul>
    </div>
  )
}
function Preguntas({ qs }: { qs: Pregunta[] }) {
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
function Compartir({ texto }: { texto: string }) {
  const [hecho, setHecho] = useState(false)
  const f = async () => {
    const u = location.href
    try { if (navigator.share) { await navigator.share({ title: 'Precio Pagado', text: texto, url: u }); return } } catch (e) { if ((e as Error)?.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(u); setHecho(true); setTimeout(() => setHecho(false), 2200) } catch { /* sin portapapeles */ }
  }
  return <button type="button" onClick={f} className="pildora h-11 gap-2 bg-melocoton px-5 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]">{hecho ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}{hecho ? 'Enlace copiado' : 'Compartir el resultado'}</button>
}
function Subir({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <button onClick={() => ir('subir')} className="mt-10 flex w-full items-center gap-4 rounded-[22px] bg-azul px-5 py-5 text-left text-suave hover:bg-noche sm:px-6">
      <FileUp aria-hidden className="h-7 w-7 shrink-0 text-melocoton" />
      <span className="min-w-0 flex-1"><b className="block text-[16.5px]">{titulo}</b><span className="text-[14px] text-suave/70">{texto}</span></span>
      <ArrowRight className="h-5 w-5 shrink-0 text-melocoton" />
    </button>
  )
}
function Otras({ actual }: { actual: string }) {
  return (
    <div className="mt-10"><H2>Otras calculadoras</H2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">{TODAS().filter(c => c.h !== actual).map(c => { const I = ICONOS_SECTOR[c.sector] ?? Calculator; return (
        <li key={c.h}><a href={url(c.h)} className="flex h-full flex-col gap-2 rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce] hover:bg-[#fffdf8]"><I aria-hidden className="h-5 w-5 text-[#8a7f6e]" /><b className="text-[15px] leading-snug">{c.t}</b></a></li>) })}
      </ul>
    </div>
  )
}
const Ref = ({ r }: { r: Referencia | null }) => r ? <>{textoReferencia(r)} · <a href={url(r.ruta)} className="underline decoration-azul/25 underline-offset-2 hover:text-azul">{r.n} precios</a></> : null
// Ticket de papel con el borde de abajo en zigzag
function Ticket({ titulo, children, className }: { titulo: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('relative bg-white px-5 pb-10 pt-5 text-azul shadow-[0_18px_40px_-28px_rgba(31,42,72,.55)] dark:bg-[#1F2535] sm:px-6', className)} style={{ mask: ZIGZAG, WebkitMask: ZIGZAG, borderRadius: '20px 20px 0 0' }}>
      <p className="text-center text-[12.5px] font-semibold tracking-[.18em] text-[#8a7f6e]">{titulo}</p>
      <div className="mt-3 border-t border-dashed border-[#d9ccb6]" />
      {children}
    </div>
  )
}

// ───────── Índice ─────────
export function IndiceCalculadoras() {
  const todas = TODAS()
  return (
    <main className="bg-suave text-azul">
      <section className="mx-auto max-w-[1200px] px-4 pb-20 pt-8 sm:px-8 sm:pt-12">
        <h1 className="display text-[38px] leading-[1] sm:text-[58px]">Calculadoras</h1>
        <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">Cuentas que se hacen antes de pagar, con los precios que paga la gente y las normas oficiales enlazadas.</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">{todas.map(c => { const I = ICONOS_SECTOR[c.sector] ?? Calculator; return (
          <li key={c.h}><a href={url(c.h)} className="flex h-full items-start gap-4 rounded-[24px] bg-white p-5 ring-1 ring-[#e8dcc8] hover:bg-[#fffdf8] sm:p-6">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-azul text-melocoton"><I aria-hidden className="h-6 w-6" /></span>
            <span className="min-w-0 flex-1"><b className="block text-[18px] leading-snug">{c.t}</b><span className="mt-1 block text-[14.5px] leading-relaxed text-[#6b6455]">{c.d}</span></span>
            <ArrowRight aria-hidden className="mt-1 h-5 w-5 shrink-0" />
          </a></li>) })}
        </ul>
      </section>
    </main>
  )
}

export function PaginaCalculadora({ slug }: { slug: string }) {
  if (slug === 'carnet-de-conducir') return <Carnet />
  if (slug === 'garantia') return <Garantia />
  if (slug === 'seguro-mascota' && CALCULADORAS.some(c => c.slug === slug)) return <Mascota />
  return <NoEncontrada />
}

// ───────── Carnet ─────────
function Carnet() {
  const d = useMemo(datosCarnet, []), base = useMemo(carnetInicial, [])
  const [e, setE] = useEnDireccion<EntradaCarnet>(base,
    (q, b) => ({ m: entero(q, 'm', b.m, 0, 5000), c: entero(q, 'c', b.c, 0, 500), n: entero(q, 'n', b.n, 0, 120), p: entero(q, 'p', b.p, 0, 1000), st: entero(q, 'st', 0, 0, 10), sp: entero(q, 'sp', 0, 0, 10), x: entero(q, 'x', b.x, 0, 20) }),
    v => v)
  const r = calcularCarnet(e), avisos = avisosCarnet(e)
  const pon = (k: keyof EntradaCarnet) => (n: number) => setE(x => ({ ...x, [k]: n }))
  // Cada examen, en orden, y qué tasa lo paga (una tasa nueva tras cada dos suspensos)
  const examenes = [...Array(e.st).fill(['Teórico', false]), ['Teórico', true], ...Array(e.sp).fill(['Práctico', false]), ['Práctico', true]] as [string, boolean][]
  let fallos = 0
  const conTasa = examenes.map(([t, ok]) => { const tasa = 1 + Math.floor(fallos / 2); if (!ok) fallos++; return { t, ok, tasa } })
  return (
    <main className="bg-suave text-azul">
      <Cabecera titulo="¿Cuánto me va a costar el carnet?" actual="calculadoras/carnet-de-conducir" intro={`Pon lo que te cobra tu autoescuela, o deja lo habitual, y cuántas clases crees que vas a necesitar. Sumamos la matrícula, las clases, la presentación al examen y la tasa de Tráfico (${eurC(TASA_DGT)}). Y lo que te cuesta cada suspenso.`} />
      <section className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
          <div className="space-y-5">
            <Tarjeta>
              <h2 className="text-[17px] font-semibold">Lo que cobra la autoescuela</h2>
              <div className="mt-4">
                <Campo id="cn-m" etiqueta="Matrícula y teórico" ayuda={<Ref r={d.matricula} />}><Euros id="cn-m" v={e.m} cambia={pon('m')} /></Campo>
                <Campo id="cn-c" etiqueta="Cada clase práctica" ayuda={<Ref r={d.practica} />}><Euros id="cn-c" v={e.c} cambia={pon('c')} /></Campo>
                <Campo id="cn-p" etiqueta="Presentación al examen práctico" ayuda={<>Lo que cobra por llevarte al examen con su coche. <Ref r={d.presentacion} /></>}><Euros id="cn-p" v={e.p} cambia={pon('p')} /></Campo>
              </div>
            </Tarjeta>
            <Tarjeta>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-semibold">Clases prácticas</h2>
                <Pasos v={e.n} cambia={pon('n')} etiqueta="clases prácticas" max={120} sufijo="clases" />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{[15, 20, 30, 35].map(n => <button key={n} type="button" onClick={() => pon('n')(n)} className={cn('h-9 rounded-full px-3.5 text-[13.5px] font-medium ring-1', e.n === n ? 'bg-azul text-white ring-azul' : 'ring-[#e3d6c0] hover:bg-suave')}>{n}</button>)}</div>
              <p className="mt-2 text-[13px] leading-snug text-[#8a7f6e]">No hay un número fijo: depende de ti. El estudio de OCU calculaba el precio con 15, 20 y 35 clases.</p>
            </Tarjeta>
            <Tarjeta>
              <h2 className="text-[17px] font-semibold">¿Y si suspendes?</h2>
              <ul className="mt-2 divide-y divide-dashed divide-[#e8dcc8]">
                <li className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="text-[15px]">Suspensos del teórico</span><Pasos v={e.st} cambia={pon('st')} etiqueta="suspensos del teórico" max={10} /></li>
                <li className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="text-[15px]">Suspensos del práctico</span><Pasos v={e.sp} cambia={pon('sp')} etiqueta="suspensos del práctico" max={10} /></li>
                <li className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="text-[15px]">Clases de repaso antes de repetir el práctico</span><Pasos v={e.x} cambia={pon('x')} etiqueta="clases de repaso" max={20} sufijo="por suspenso" /></li>
              </ul>
            </Tarjeta>
          </div>

          <div aria-live="polite">
            <Ticket titulo="TU CARNET B">
              <ul className="mt-1">{r.lineas.map(l => (
                <li key={l.k} className="flex items-start justify-between gap-4 border-b border-dashed border-[#e8dcc8] py-3">
                  <span className="min-w-0"><span className="block text-[15px] font-medium">{l.t}</span><span className="text-[12.5px] leading-snug text-[#8a7f6e]">{l.d}</span></span>
                  <span className="shrink-0 text-[18px] tabular-nums" style={LED_FUENTE}>{eurC(redondo(l.v))}</span>
                </li>))}
              </ul>
              <div className="mt-4 flex items-end justify-between gap-3">
                <span className="text-[14px] font-semibold">Total</span>
                <span className="text-[44px] leading-none text-azul" style={LED_FUENTE}>{eur(Math.round(r.total))}</span>
              </div>
              {r.suspender > 0 && <p className="mt-3 rounded-[12px] bg-[#fbf1e6] px-3 py-2 text-[13.5px] leading-snug dark:bg-[#2a2219]">Los suspensos suman <b>{eur(Math.round(r.suspender))}</b>: {r.tasas > 1 ? `${r.tasas - 1} ${r.tasas === 2 ? 'tasa' : 'tasas'} más, ` : ''}{e.sp ? `${e.sp} ${e.sp === 1 ? 'presentación' : 'presentaciones'} y ${e.sp * e.x} clases de repaso` : 'ninguna clase extra'}.</p>}
            </Ticket>
            {avisos.length > 0 && <ul className="mt-4 space-y-2">{avisos.map(a => <li key={a} className="flex gap-2.5 rounded-[14px] bg-[#fbf1e6] px-4 py-3 text-[14px] leading-relaxed dark:bg-[#2a2219]"><Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#c0702f]" />{a}</li>)}</ul>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Compartir texto={`El carnet me sale por ${eur(Math.round(r.total))}. Calcula el tuyo:`} />
              <a href={url(`c=autoescuelas.practica.${e.c}`)} className="pildora h-11 gap-2 bg-white px-5 text-[14.5px] font-semibold ring-1 ring-[#e3d6c0] hover:bg-[#fffdf8]">Comprobar el precio de la clase</a>
            </div>
          </div>
        </div>

        <article className="mt-12 max-w-[760px]">
          <H2>Cómo funciona la tasa de Tráfico</H2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f594d]">La tasa cuesta {eurC(TASA_DGT)} y da derecho a dos convocatorias. Si suspendes dos veces, en la misma prueba o en pruebas distintas, tienes que pagar otra. No presentarte también gasta una convocatoria. Con lo que has elegido, así van tus exámenes:</p>
          <ol className="mt-4 flex flex-wrap gap-2">{conTasa.map((x, i) => (
            <li key={i} className={cn('flex items-center gap-2 rounded-full px-3.5 py-2 text-[14px] ring-1', x.ok ? 'bg-[#7FB596]/15 ring-[#7FB596]/60' : 'bg-[#fbf1e6] ring-[#f0c9a6] dark:bg-[#2a2219]')}>
              <span aria-hidden>{x.ok ? '✓' : '✗'}</span><span>{x.t} {x.ok ? 'aprobado' : 'suspendido'}</span><span className="text-[12.5px] text-[#8a7f6e]">tasa {x.tasa}</span>
            </li>))}
          </ol>
          <p className="mt-3 text-[14px] leading-relaxed text-[#6b6455]">El aprobado de cada prueba vale dos años, y entre dos convocatorias no pueden pasar más de seis meses.</p>

          <div className="mt-10"><H2>Lo que dicen los estudios</H2>
            <ul className="mt-4 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#eadfce]">{ESTUDIOS_CARNET.map(x => (
              <li key={x.u} className="flex items-start gap-4 border-t border-dashed border-[#e3d8c6] px-5 py-4 first:border-t-0">
                <span className="w-[86px] shrink-0 whitespace-nowrap text-[20px] leading-tight" style={LED_FUENTE}>{eur(x.p)}</span>
                <span className="min-w-0 flex-1 text-[14.5px] leading-snug">{x.t}<a href={x.u} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1 text-[13.5px] text-[#8a7f6e] underline decoration-azul/20 underline-offset-2">{x.fu}<ExternalLink aria-hidden className="h-3 w-3" /></a></span>
              </li>))}
            </ul>
          </div>
          <Preguntas qs={PREGUNTAS_CARNET} />
          <Subir titulo="¿Tienes el presupuesto o la factura de tu autoescuela?" texto="Súbelo y te decimos si cada cosa está en lo normal. Ayudas a que el próximo sepa cuánto cuesta." />
          <Otras actual="calculadoras/carnet-de-conducir" />
          <Fuentes xs={FUENTES_CARNET} />
        </article>
      </section>
    </main>
  )
}

// ───────── Garantía ─────────
function Garantia() {
  const hoy = useMemo(hoyLocal, []), base = useMemo(() => garantiaInicial(hoy), [hoy])
  const [e, setE] = useEnDireccion<EntradaGarantia>(base,
    (q, b) => ({
      caso: q.get('caso') === 'reparacion' ? 'reparacion' : 'compra', quien: q.get('quien') === 'particular' ? 'particular' : 'tienda', estado: q.get('estado') === 'usado' ? 'usado' : 'nuevo',
      fecha: /^\d{4}-\d{2}-\d{2}$/.test(q.get('fecha') ?? '') ? q.get('fecha')! : b.fecha, pacto: ([0, 12, 24] as const).find(x => x === Number(q.get('pacto'))) ?? 0,
      uso: (['no', 'si', 'nose'] as const).find(x => x === q.get('uso')) ?? 'no', rep: q.get('rep') === 'coche' ? 'coche' : 'casa', km: entero(q, 'km', 0, 0, 1e6),
    }), v => v)
  const [que, setQue] = useState(''), [fallo, setFallo] = useState(''), [copiado, setCopiado] = useState(false)
  const [prod, setProd] = useState(PRODUCTOS_GARANTIA[0].k)
  const v = garantia(e, hoy)
  const pon = <K extends keyof EntradaGarantia>(k: K) => (x: EntradaGarantia[K]) => setE(o => ({ ...o, [k]: x }))
  const tono = v.nivel === 'gratis' ? 'verde' : v.nivel === 'probar' || v.nivel === 'ocultos' ? 'naranja' : 'rojo'
  const carta = (v.nivel === 'gratis' || v.nivel === 'probar') ? cartaGarantia(e, que, fallo) : ''
  const arreglo = precioArreglo(PRODUCTOS_GARANTIA.find(p => p.k === prod)!.ficha)
  // Línea del tiempo: de la entrega al fin de la garantía, con el tramo en que la tienda tiene que demostrar y el día de hoy
  const total = v.fin ? Math.max(1, (new Date(v.fin).getTime() - new Date(e.fecha).getTime()) / 864e5) : 0
  const pos = (f?: string) => f ? Math.min(100, Math.max(0, ((new Date(f).getTime() - new Date(e.fecha).getTime()) / 864e5) / total * 100)) : 0
  const copiar = async () => { try { await navigator.clipboard.writeText(carta); setCopiado(true); setTimeout(() => setCopiado(false), 2200) } catch { /* sin portapapeles */ } }
  return (
    <main className="bg-suave text-azul">
      <Cabecera titulo="¿Me lo tienen que arreglar gratis?" actual="calculadoras/garantia" intro="Contesta cuatro preguntas y te decimos si sigue en garantía, cuánto te queda, a quién reclamar y qué escribirle. Vale para electrodomésticos, móviles, ordenadores, muebles, coches y cualquier cosa que compres." />
      <section className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start">
          <Tarjeta>
            <Campo id="gr-caso" etiqueta="¿Qué ha pasado?"><Elegir etiqueta="Qué ha pasado" v={e.caso} cambia={pon('caso')} opciones={[['compra', 'Se ha roto algo que compré'], ['reparacion', 'Me lo repararon y vuelve a fallar']]} /></Campo>
            {e.caso === 'compra' ? <>
              <Campo id="gr-quien" etiqueta="¿A quién se lo compraste?"><Elegir etiqueta="A quién se lo compraste" v={e.quien} cambia={pon('quien')} opciones={[['tienda', 'A una tienda o empresa (también por internet)'], ['particular', 'A otra persona (Wallapop, Vinted…)']]} /></Campo>
              {e.quien === 'tienda' && <Campo id="gr-estado" etiqueta="¿Cómo era?"><Elegir etiqueta="Cómo era" v={e.estado} cambia={pon('estado')} opciones={[['nuevo', 'Nuevo'], ['usado', 'De segunda mano o reacondicionado']]} /></Campo>}
              {e.quien === 'tienda' && e.estado === 'usado' && <Campo id="gr-pacto" etiqueta="¿Te dieron por escrito una garantía más corta?" ayuda="En segunda mano se puede pactar menos de 3 años, pero nunca menos de 1."><Elegir etiqueta="Garantía pactada" v={e.pacto} cambia={pon('pacto')} opciones={[[0, 'No, o no lo sé'], [12, 'Sí, 1 año'], [24, 'Sí, 2 años']]} /></Campo>}
            </> : <>
              <Campo id="gr-rep" etiqueta="¿Qué te arreglaron?"><Elegir etiqueta="Qué te arreglaron" v={e.rep} cambia={pon('rep')} opciones={[['casa', 'Un aparato (lavadora, móvil, caldera…)'], ['coche', 'El coche o la moto, en un taller']]} /></Campo>
            </>}
            <Campo id="gr-fecha" etiqueta={e.caso === 'compra' ? '¿Cuándo te lo entregaron?' : '¿Cuándo te lo devolvieron reparado?'} ayuda="Mira la fecha en el tique, la factura o el correo del pedido.">
              <input id="gr-fecha" type="date" max={hoy} value={e.fecha} onChange={x => x.target.value && pon('fecha')(x.target.value)} className="h-12 w-full max-w-[240px] rounded-full bg-suave px-5 text-[16px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul" />
            </Campo>
            {e.caso === 'reparacion' && e.rep === 'coche' && <Campo id="gr-km" etiqueta="Kilómetros desde la reparación"><Euros id="gr-km" v={e.km} cambia={n => pon('km')(Math.round(n))} max={1e6} unidad="km" /></Campo>}
            <Campo id="gr-uso" etiqueta="¿Se rompió por un golpe, agua o un mal uso?"><Elegir etiqueta="Golpe o mal uso" v={e.uso} cambia={pon('uso')} opciones={[['no', 'No'], ['nose', 'No lo sé'], ['si', 'Sí']]} /></Campo>
          </Tarjeta>

          <div aria-live="polite" className="rounded-[28px] bg-azul p-6 text-suave sm:p-7">
            <Sello texto={v.sello} tono={tono} />
            <p className="mt-4 text-[21px] font-semibold leading-snug">{v.titulo}</p>
            <p className="mt-3 text-[15px] leading-relaxed text-suave/80">{v.texto}</p>
            {v.fin && v.quedan != null && <div className="mt-6">
              {v.quedan >= 0 && v.nivel !== 'no' && <><p className="text-[13.5px] text-suave/60">Te quedan</p><p className="mt-1 text-[44px] leading-none text-melocoton" style={LED_FUENTE}>{tiempo(v.quedan)}</p></>}
              <div className="relative mt-5 h-3 rounded-full bg-white/10" aria-hidden>
                {v.presuncion ? <>
                  <span className="absolute inset-y-0 left-0 rounded-full bg-[#7FB596]/70" style={{ width: `${pos(v.presuncion)}%` }} />
                  <span className="absolute inset-y-0 rounded-r-full bg-melocoton/45" style={{ left: `${pos(v.presuncion)}%`, width: `${100 - pos(v.presuncion)}%` }} />
                </> : <span className={cn('absolute inset-0 rounded-full', v.nivel === 'gratis' ? 'bg-[#7FB596]/70' : 'bg-melocoton/45')} />}
                <span className="absolute -top-1.5 h-6 w-[3px] -translate-x-1/2 rounded bg-white" style={{ left: `${pos(hoy)}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[12px] text-suave/55"><span>{fechaLarga(e.fecha)}</span><span>{fechaLarga(v.fin)}</span></div>
              {v.presuncion && v.mesesPresuncion! < v.meses! && <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-suave/65">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-full bg-[#7FB596]/70" />Primeros {duracion(v.mesesPresuncion!)}: lo demuestra la tienda</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-full bg-melocoton/60" />Después: te puede tocar a ti</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-3 w-[3px] rounded bg-white" />Hoy</span>
              </p>}
            </div>}
            {v.pasos.length > 0 && <ol className="mt-6 space-y-2.5 border-t border-dashed border-suave/20 pt-5">{v.pasos.map((p, i) => (
              <li key={p} className="flex gap-3 text-[14.5px] leading-relaxed text-suave/85"><span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-suave/10 text-[13px]" style={LED_FUENTE}>{i + 1}</span>{p}</li>))}
            </ol>}
            <div className="mt-6"><Compartir texto="¿Te lo tienen que arreglar gratis? Compruébalo:" /></div>
          </div>
        </div>

        <article className="mt-12 max-w-[760px]">
          {carta && <div><H2>Lo que puedes escribirles</H2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Mándalo por correo o por el formulario de la tienda, para que quede por escrito. Rellena los dos huecos:</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-[14px] font-medium">¿Qué es?<input value={que} onChange={x => setQue(x.target.value)} placeholder="la lavadora" className="mt-1.5 h-11 w-full rounded-full bg-white px-4 text-[15px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul" /></label>
              <label className="text-[14px] font-medium">¿Qué le pasa?<input value={fallo} onChange={x => setFallo(x.target.value)} placeholder="no centrifuga y hace ruido" className="mt-1.5 h-11 w-full rounded-full bg-white px-4 text-[15px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul" /></label>
            </div>
            <pre className="mt-4 whitespace-pre-wrap rounded-[20px] bg-white p-5 font-sans text-[14.5px] leading-relaxed ring-1 ring-[#eadfce]">{carta}</pre>
            <button type="button" onClick={copiar} className="pildora mt-3 h-11 gap-2 bg-azul px-5 text-[14.5px] font-semibold text-white hover:bg-noche">{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? 'Copiado' : 'Copiar el texto'}</button>
          </div>}

          <div className={carta ? 'mt-10' : ''}><H2>{v.nivel === 'no' ? 'Lo que cuesta arreglarlo sin garantía' : 'Si al final te toca pagar la reparación'}</H2>
            <div className="mt-4 flex flex-wrap gap-1.5">{PRODUCTOS_GARANTIA.map(p => <button key={p.k} type="button" onClick={() => setProd(p.k)} aria-pressed={prod === p.k} className={cn('h-9 rounded-full px-3.5 text-[13.5px] font-medium ring-1', prod === p.k ? 'bg-azul text-white ring-azul' : 'bg-white ring-[#e3d6c0] hover:bg-suave')}>{p.t}</button>)}</div>
            {arreglo && <a href={url(arreglo.ruta)} className="mt-4 flex items-center gap-4 rounded-[20px] bg-white p-5 ring-1 ring-[#eadfce] hover:bg-[#fffdf8]">
              <span className="whitespace-nowrap text-[28px] leading-none" style={LED_FUENTE}>{arreglo.pocos ? `${arreglo.lo}–${eur(arreglo.hi)}` : eur(arreglo.v)}</span>
              <span className="min-w-0 flex-1 text-[14px] leading-snug text-[#5f594d]"><b className="block text-azul">{arreglo.nombre}</b>{arreglo.pocos ? 'Aún tenemos pocos precios' : `Lo habitual; la mitad paga entre ${arreglo.lo} y ${eur(arreglo.hi)}`}. Ver los {arreglo.n} precios</span>
              <ArrowRight aria-hidden className="h-5 w-5 shrink-0" />
            </a>}
          </div>
          <Preguntas qs={PREGUNTAS_GARANTIA} />
          <Subir titulo="¿Te han dado un presupuesto de reparación?" texto="Súbelo y te decimos si es lo normal, línea a línea." />
          <Otras actual="calculadoras/garantia" />
          <Fuentes xs={FUENTES_GARANTIA} />
          <p className="mt-6 text-[13px] leading-relaxed text-[#8a7f6e]">Es información general sobre la ley española para consumidores, no asesoramiento legal. Para contenidos y servicios digitales (aplicaciones, suscripciones) los plazos son otros.</p>
        </article>
      </section>
    </main>
  )
}

// ───────── Seguro de mascota ─────────
function Mascota() {
  const pr = useMemo(preciosMascota, []), base = useMemo(mascotaInicial, [])
  const [e, setE] = useEnDireccion<EntradaMascota>(base,
    (q, b) => ({ esp: q.get('esp') === 'gato' ? 'gato' : 'perro', cuota: entero(q, 'cuota', b.cuota, 0, 500), pct: entero(q, 'pct', b.pct, 0, 100), copago: entero(q, 'copago', b.copago, 0, 2000), limite: entero(q, 'limite', b.limite, 0, 1e5),
      rutina: q.get('rutina') === '1', problemas: entero(q, 'prob', b.problemas, 1, 10), grande: entero(q, 'grande', 0, 0, 1e5), n: Object.fromEntries(GASTOS_MASCOTA.map(g => [g.k, entero(q, g.k, b.n[g.k], 0, 60)])) }),
    v => ({ esp: v.esp, cuota: v.cuota, pct: v.pct, copago: v.copago, limite: v.limite, rutina: v.rutina ? 1 : 0, prob: v.problemas, grande: v.grande, ...v.n }))
  const r = calcularMascota(e)
  const pon = <K extends keyof EntradaMascota>(k: K) => (x: EntradaMascota[K]) => setE(o => ({ ...o, [k]: x }))
  const ponN = (k: string) => (x: number) => setE(o => ({ ...o, n: { ...o.n, [k]: x } }))
  const compensa = r.ahorro > 0, max = Math.max(r.sin, r.con, 1)
  const preset = (n: Record<string, number>) => setE(o => ({ ...o, n: { ...Object.fromEntries(GASTOS_MASCOTA.map(g => [g.k, 0])), ...n }, grande: 0, problemas: 1 }))
  const fila = (g: typeof GASTOS_MASCOTA[number]) => (
    <li key={g.k} className="flex flex-wrap items-center gap-3 py-3">
      <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{g.t}</span><span className="text-[12.5px] text-[#8a7f6e]">{pr[g.k] ? <><a href={url(pr[g.k]!.ruta)} className="underline decoration-azul/20 underline-offset-2 hover:text-azul">{pr[g.k]!.pocos ? 'unos' : 'lo habitual,'} {eur(pr[g.k]!.v)}</a>{g.unidad ? ' por día' : ''}</> : 'sin precio aún'}</span></span>
      <Pasos v={e.n[g.k] ?? 0} cambia={ponN(g.k)} etiqueta={g.t} max={60} />
    </li>)
  return (
    <main className="bg-suave text-azul">
      <Cabecera titulo="¿Te compensa el seguro de tu mascota?" actual="calculadoras/seguro-mascota" intro="Pon la cuota del seguro que miras y lo que crees que gastarás en el veterinario en un año. Comparamos lo que pagarías con seguro y sin él, con los precios que paga la gente en las clínicas." />
      <section className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
          <div className="space-y-5">
            <Tarjeta>
              <h2 className="text-[17px] font-semibold">El seguro que miras</h2>
              <div className="mt-4">
                <Campo id="ms-esp" etiqueta="Tu mascota"><Elegir etiqueta="Tu mascota" v={e.esp} cambia={pon('esp')} opciones={[['perro', 'Perro'], ['gato', 'Gato']]} /></Campo>
                <Campo id="ms-cuota" etiqueta="Cuota al mes" ayuda="La que te den al pedir precio. Abajo tienes las de algunas aseguradoras."><Euros id="ms-cuota" v={e.cuota} cambia={pon('cuota')} max={500} /></Campo>
                <Campo id="ms-pct" etiqueta="De cada factura te devuelve"><Elegir etiqueta="Porcentaje que devuelve" v={e.pct} cambia={pon('pct')} opciones={[[50, '50 %'], [70, '70 %'], [80, '80 %'], [90, '90 %'], [100, '100 %']]} /></Campo>
                <Campo id="ms-lim" etiqueta="Límite al año"><Euros id="ms-lim" v={e.limite} cambia={pon('limite')} /></Campo>
                <Campo id="ms-cop" etiqueta="Copago o franquicia por cada enfermedad o accidente"><Euros id="ms-cop" v={e.copago} cambia={pon('copago')} max={2000} /></Campo>
                <Campo id="ms-rut" etiqueta="¿Incluye revisión y vacunas?"><Elegir etiqueta="Incluye revisión y vacunas" v={e.rutina ? 1 : 0} cambia={x => pon('rutina')(x === 1)} opciones={[[0, 'No'], [1, 'Sí']]} /></Campo>
              </div>
            </Tarjeta>
            <Tarjeta>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[17px] font-semibold">Un año en el veterinario</h2>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => preset({ revision: 1, vacuna: 2 })} className="h-9 rounded-full px-3.5 text-[13.5px] font-medium ring-1 ring-[#e3d6c0] hover:bg-suave">Año tranquilo</button>
                  <button type="button" onClick={() => preset({ revision: 1, vacuna: 2, consulta: 2, analitica: 1, radiografia: 1, ecografia: 1, urgencia: 1, hospital: 2 })} className="h-9 rounded-full px-3.5 text-[13.5px] font-medium ring-1 ring-[#e3d6c0] hover:bg-suave">Año con un susto</button>
                </div>
              </div>
              <p className="mt-3 text-[13px] font-semibold tracking-[.04em] text-[#8a7f6e]">Lo de cada año</p>
              <ul className="divide-y divide-dashed divide-[#e8dcc8]">{GASTOS_MASCOTA.filter(g => g.grupo === 'rutina').map(fila)}</ul>
              <p className="mt-4 text-[13px] font-semibold tracking-[.04em] text-[#8a7f6e]">Si enferma o tiene un accidente</p>
              <ul className="divide-y divide-dashed divide-[#e8dcc8]">{GASTOS_MASCOTA.filter(g => g.grupo === 'problema').map(fila)}</ul>
              <div className="mt-2 border-t border-dashed border-[#e8dcc8] pt-4">
                <Campo id="ms-gr" etiqueta="Otra factura grande (una operación, por ejemplo)" ayuda="Si te han dado un presupuesto, ponlo aquí."><Euros id="ms-gr" v={e.grande} cambia={pon('grande')} /></Campo>
              </div>
              {e.copago > 0 && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#e8dcc8] pt-4"><span className="text-[15px]">Enfermedades o accidentes distintos</span><Pasos v={e.problemas} cambia={pon('problemas')} etiqueta="enfermedades distintas" min={1} max={10} /></div>}
            </Tarjeta>
          </div>

          <div aria-live="polite" className="rounded-[28px] bg-azul p-6 text-suave sm:p-7">
            <Sello texto={compensa ? 'Te compensa' : 'No te compensa'} tono={compensa ? 'verde' : 'rojo'} />
            <p className="mt-4 text-[13.5px] text-suave/60">{compensa ? 'Con seguro ahorrarías en el año' : 'Con seguro pagarías de más en el año'}</p>
            <p className="mt-1 text-[48px] leading-none text-melocoton" style={LED_FUENTE}>{eur(Math.round(Math.abs(r.ahorro)))}</p>
            <ul className="mt-6 space-y-3">{[{ t: 'Sin seguro', v: r.sin, d: 'Lo que pagarías al veterinario' }, { t: 'Con seguro', v: r.con, d: `${eur(Math.round(r.anual))} de cuota + ${eur(Math.round(r.sin - r.devuelve))} que no te devuelven` }].map(x => (
              <li key={x.t}>
                <div className="flex items-baseline justify-between gap-3 text-[14.5px]"><span className="font-medium">{x.t}</span><b className="tabular-nums" style={LED_FUENTE}>{eur(Math.round(x.v))}</b></div>
                <span className="mt-1 block h-2 rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${(x.v / max) * 100}%`, background: (x.t === 'Sin seguro') === !compensa ? '#F0A979' : 'rgba(246,240,230,.45)' }} /></span>
                <span className="mt-1 block text-[12.5px] text-suave/55">{x.d}</span>
              </li>))}
            </ul>
            <p className="mt-6 border-t border-dashed border-suave/20 pt-5 text-[15px] leading-relaxed text-suave/85">{r.alcanzable
              ? r.necesario > 0 ? <>Para que te compense, en un año tendrías que gastarte más de <b className="text-melocoton">{eur(Math.round(r.necesario))}</b> en enfermedades o accidentes que cubra.</> : <>Lo que te incluye ya vale más que la cuota.</>
              : <>Con este límite al año, el seguro no llega a devolverte lo que pagas de cuota.</>}</p>
            <div className="mt-5"><Compartir texto={compensa ? `Con seguro ahorraría ${eur(Math.round(r.ahorro))} al año en el veterinario. Calcula el tuyo:` : '¿Te compensa el seguro de tu mascota? Calcúlalo:'} /></div>
          </div>
        </div>

        <article className="mt-12 max-w-[760px]">
          <H2>Lo que cuestan algunos seguros</H2>
          <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Cuotas al mes publicadas por comparadores. Las «desde» son el precio más bajo; para un perro de edad y tamaño medios suele ser más. Pulsa una para probarla arriba.</p>
          <ul className="mt-4 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#eadfce]">{MERCADO_MASCOTA.map(m => (
            <li key={m.t + m.p} className="flex items-start gap-4 border-t border-dashed border-[#e3d8c6] px-5 py-4 first:border-t-0">
              <span className="w-[84px] shrink-0 whitespace-nowrap text-[19px] leading-tight" style={LED_FUENTE}>{eurC(m.p)}</span>
              <span className="min-w-0 flex-1 text-[14.5px] leading-snug"><b className="block">{m.t}</b><span className="text-[13.5px] text-[#6b6455]">{m.d}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                  <button type="button" onClick={() => { setE(o => ({ ...o, cuota: m.p, ...(m.pct != null ? { pct: m.pct } : {}), ...(m.limite != null ? { limite: m.limite } : {}), copago: m.copago ?? 0, rutina: !!m.rutina })); scrollTo({ top: 0, behavior: 'smooth' }) }} className="font-semibold underline underline-offset-2">Probar esta cuota</button>
                  <a href={m.u} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-[#8a7f6e] underline decoration-azul/20 underline-offset-2">{m.fu}<ExternalLink aria-hidden className="h-3 w-3" /></a>
                </span>
              </span>
            </li>))}
          </ul>
          <p className="mt-2 text-[13px] text-[#8a7f6e]">Los precios de referencia son de perros. No vendemos seguros ni cobramos de ninguna aseguradora.</p>

          {e.esp === 'perro' && <div className="mt-10"><H2>El otro seguro: responsabilidad civil</H2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f594d]">Es el que paga si tu perro le hace daño a alguien o rompe algo. La Ley 7/2023 lo exige para todos los perros, pero no se aplica mientras no se apruebe el reglamento que fija sus condiciones. Sí es obligatorio para los perros potencialmente peligrosos y, en algunas comunidades, para todos. Es barato, y muchos seguros de hogar ya lo incluyen: pregunta en el tuyo.</p>
            <ul className="mt-4 space-y-2">{RC_MASCOTA.map(x => <li key={x.u} className="flex items-start gap-2.5 text-[14.5px]"><ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[#7FB596]" /><span>{x.t}. <a href={x.u} target="_blank" rel="noopener noreferrer nofollow" className="text-[#8a7f6e] underline decoration-azul/20 underline-offset-2">{x.fu}</a></span></li>)}</ul>
          </div>}

          <div className="mt-10"><H2>Antes de contratar, mira</H2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">{[
              ['La carencia', 'Los días desde que contratas hasta que cubre. Suele ser de unos 15 para accidentes y 30 para enfermedades.'],
              ['Lo que ya tenía', 'Las enfermedades de antes de contratar no se cubren. Haz el seguro cuando está sano.'],
              ['La edad', 'Muchos solo se contratan hasta cierta edad, y la cuota sube con los años.'],
              ['Reembolso o cuadro', 'Con reembolso vas a tu veterinario y te devuelven un porcentaje. Con cuadro vas a sus clínicas a precio pactado.'],
            ].map(([t, d]) => <li key={t} className="rounded-[18px] bg-white p-4 ring-1 ring-[#eadfce]"><b className="block text-[15.5px]">{t}</b><span className="mt-1 block text-[14.5px] leading-relaxed text-[#5f594d]">{d}</span></li>)}</ul>
          </div>
          <Preguntas qs={PREGUNTAS_MASCOTA} />
          <Subir titulo="¿Tienes una factura del veterinario?" texto="Súbela y te decimos si pagaste lo normal. Con cada factura, los precios de esta calculadora son más exactos." />
          <Otras actual="calculadoras/seguro-mascota" />
          <Fuentes xs={[...FUENTES_MASCOTA, ...MERCADO_MASCOTA.filter((m, i, xs) => xs.findIndex(y => y.u === m.u) === i).map(m => ({ t: `${m.fu}: ${m.t}`, u: m.u }))]} />
        </article>
      </section>
    </main>
  )
}
