// Página de un sector (la misma para todos, talleres incluido): pestañas para cambiar de sector,
// lista compacta de trabajos con lo habitual y, al elegir uno, su detalle (fijo al lado en ordenador,
// hoja que sube desde abajo en el móvil). Cada trabajo tiene su dirección: /dentistas/empaste.
import { calculadoraDe } from '@/lib/calculadoras'
import { BarraBuscar } from './Buscador'
import { colorGrupo, useColor, useTema } from '@/lib/tema'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BotonInsertar } from '@/components/pp/Insertar'
import { ArrowRight, Check, ChevronDown, ExternalLink, FileUp, Map as MapaIcono, Share2, X, CircleHelp, Scale } from 'lucide-react'
import { fichas, resumenSector, sectoresConPagina, numero, type Ficha } from '@/lib/catalogo'
import { FUENTES } from '@/lib/fuentes'
import { eur, SEGUROS_ACTIVO, cuantil, redondo } from '@/lib/datos'
import type { Punto } from '@/lib/todo'
import { textoPeriodo, anoCorte, anoDe } from '@/lib/comprobar'
import { enlaceCompleto, ir, rutaActual } from '@/lib/ruta'
import { medir } from '@/lib/medir'
import { ICONOS_SECTOR } from './comun'
import { LED_FUENTE } from './Led'
import { Comprobador, Resultado } from './Comprobador'
import { cn } from '@/lib/utils'
import { ZonasTrabajo } from './ZonasTrabajo'
import { DetalleFactura, AvisoAcceso } from './Desbloquear'
import { GuiaTrabajo } from './Guia'
import { guiaDe, respuesta, tituloGuia } from '@/lib/guias'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fecha = (f: string) => { const m = /^(\d{4})(?:-(\d{2}))?/.exec(f); return m ? (m[2] ? `${MESES[+m[2] - 1]} ${m[1]}` : m[1]) : '' }
const techo = (v: number) => { const paso = v > 2000 ? 1000 : v > 600 ? 200 : v > 200 ? 100 : v > 60 ? 20 : v > 10 ? 10 : v > 1 ? 1 : v > 0.2 ? 0.1 : 0.05; return Math.round(Math.ceil(v / paso - 1e-9) * paso * 100) / 100 }
const rango = (lo: number, hi: number) => redondo(lo) === redondo(hi) ? eur(redondo(lo)) : `${numero(lo)}–${eur(redondo(hi))}`
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const num = (t: string) => { const v = parseFloat(t.replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(v) && v > 0 ? v : null }

function useAncho() {
  const q = '(min-width: 1024px)'
  const [a, setA] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => setA(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return a
}

type Orden = 'precios' | 'caro' | 'barato' | 'az'
const ORDENES: [Orden, string][] = [['precios', 'Más precios'], ['caro', 'Más caros'], ['barato', 'Más baratos'], ['az', 'A–Z']]
const valorDe = (f: Ficha) => f.habitual?.med ?? ((f.orientativo!.lo + f.orientativo!.hi) / 2)

export function PaginaSector({ k, t }: { k: string; t?: string }) {
  const lista = fichas(k), info = resumenSector(k)
  const sector = sectoresConPagina().find(s => s.k === k)!
  const ancho = useAncho()
  const [orden, setOrden] = useState<Orden>('precios')
  const [sel, setSel] = useState<string | null>(t ?? null)
  // Si el trabajo tiene guía, en el móvil se lee la guía (la hoja con el detalle solo sale al tocar un trabajo)
  const [hoja, setHoja] = useState(() => !(t && guiaDe(k, t)))
  const porLista = useRef(false)
  useEffect(() => { setSel(t ?? null); if (!porLista.current) setHoja(!(t && guiaDe(k, t))); porLista.current = false }, [t, k])
  const fichaGuia = t ? lista.find(f => f.k === t) : undefined
  const guia = fichaGuia ? guiaDe(k, fichaGuia.k) : null
  const otrasGuias = guia ? lista.filter(f => f.k !== t && guiaDe(k, f.k)).map(f => ({ k: f.k, nombre: f.nombre })) : []
  const ordenada = useMemo(() => [...lista].sort((a, b) => orden === 'precios' ? b.total - a.total : orden === 'az' ? a.nombre.localeCompare(b.nombre, 'es') : orden === 'caro' ? valorDe(b) - valorDe(a) : valorDe(a) - valorDe(b)), [lista, orden])
  // En ordenador siempre hay uno abierto; en el móvil solo si se elige
  const activa = lista.find(f => f.k === sel) ?? (ancho ? ordenada[0] : undefined)
  const elegir = (f: Ficha) => { porLista.current = true; setSel(f.k); setHoja(true); ir(`${k}/${f.k}`, { arriba: false, reemplazar: true }) }
  const cerrarHoja = () => { setSel(null); setHoja(false); porLista.current = true; if (rutaActual() !== k) ir(k, { arriba: false, reemplazar: true }) }
  const cta = FUENTES[k]?.cta ?? '¿Has pasado por el taller hace poco?'

  return (
    <main className="bg-suave text-azul">
      <section className="bg-[linear-gradient(180deg,#F4EBDD_0%,#EADBC5_100%)]">
        <div className="mx-auto max-w-[1200px] px-4 pb-10 pt-8 sm:px-8 sm:pt-12">
          {guia && fichaGuia ? <>
            <p className="text-[14px] font-medium text-[#8a7f6e]"><a href={`/${k}`} className="underline decoration-[#8a7f6e]/40 underline-offset-4 hover:text-azul">{sector.nombre}</a> · Guía de precios</p>
            <h1 className="display mt-2 max-w-[900px] text-[36px] leading-[1.05] sm:text-[54px]">{tituloGuia(guia, fichaGuia)}</h1>
            <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed text-[#4a4538]">{respuesta(fichaGuia)}</p>
          </> : <>
          <h1 className="display text-[42px] leading-[1] sm:text-[64px]">{sector.nombre}</h1>
          <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">
            {plural(info.total, 'precio', 'precios')} de {plural(info.trabajos, 'trabajo', 'trabajos')}
            {info.pagados ? <>, <b className="font-semibold text-[#b85d24]">{info.pagados} {info.pagados === 1 ? 'pagado' : 'pagados'} de verdad</b>.</> : '. Aún sin facturas pagadas: son tarifas, estudios y guías.'} Cada precio con su fuente.
          </p></>}
          <div className="mt-6"><Comprobador sector={k} ejemplosMovil={false} /></div>
        </div>
      </section>

      <Pestanas activo={k} />

      {guia && fichaGuia && <GuiaTrabajo key={fichaGuia.k} g={guia} sector={k} k={fichaGuia.k} nombre={fichaGuia.nombre} otras={otrasGuias} />}

      <div id="todos-los-precios" className="mx-auto grid max-w-[1200px] scroll-mt-28 gap-6 px-4 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:items-start">
        <section aria-label="Trabajos">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[17px] font-semibold">{guia ? `Todos los precios de ${sector.nombre.toLowerCase()}` : plural(lista.length, 'trabajo', 'trabajos')}</h2>
            <div role="radiogroup" aria-label="Ordenar" className="-mx-1 flex gap-1 overflow-x-auto rounded-full bg-white p-1 ring-1 ring-[#e3d6c0]">
              {ORDENES.map(([o, n]) => <button key={o} role="radio" aria-checked={orden === o} onClick={() => setOrden(o)} className={cn('h-8 shrink-0 rounded-full px-3 text-[13px] font-medium', orden === o ? 'bg-azul text-white' : 'hover:bg-suave')}>{n}</button>)}
            </div>
          </div>
          {k === 'seguros' && <button onClick={() => ir('seguros')} className="mt-3 flex w-full items-center gap-3 rounded-[18px] bg-azul px-4 py-3.5 text-left text-suave hover:bg-noche sm:px-5">
            <span className="min-w-0 flex-1"><b className="block text-[15.5px]">¿Qué seguros necesitas tú?</b><span className="text-[13.5px] text-suave/70">Cuéntanos cómo vives y te decimos cuáles te tocan, cuáles te sobran y dónde pagas de más</span></span><ArrowRight className="h-5 w-5 shrink-0 text-melocoton" />
          </button>}
          {k === 'dentistas' && SEGUROS_ACTIVO && <button onClick={() => ir('seguro-dental')} className="mt-3 flex w-full items-center gap-3 rounded-[18px] bg-azul px-4 py-3.5 text-left text-suave hover:bg-noche sm:px-5">
            <span className="min-w-0 flex-1"><b className="block text-[15.5px]">¿Te compensa un seguro dental?</b><span className="text-[13.5px] text-suave/70">Marca lo que vas a necesitar y compara con Línea Directa, DKV y Sanitas</span></span><ArrowRight className="h-5 w-5 shrink-0 text-melocoton" />
          </button>}
          {(() => { const c = calculadoraDe(({ autoescuelas: 'carnet-de-conducir', veterinarios: 'seguro-mascota', electrodomesticos: 'reparar-o-comprar', electronica: 'garantia', luz: 'factura-luz', telecos: 'fibra-movil', talleres: 'coste-coche', funerarias: 'seguro-decesos', peluqueria_canina: 'coste-mascota' } as Record<string, string>)[k] ?? '')
            return c && <button onClick={() => ir(`calculadoras/${c.slug}`)} className="mt-3 flex w-full items-center gap-3 rounded-[18px] bg-azul px-4 py-3.5 text-left text-suave hover:bg-noche sm:px-5">
              <span className="min-w-0 flex-1"><b className="block text-[15.5px]">{c.t}</b><span className="text-[13.5px] text-suave/70">{c.d}</span></span><ArrowRight className="h-5 w-5 shrink-0 text-melocoton" />
            </button> })()}
          <ul className="mt-3 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#e8dcc8]">
            {ordenada.map(f => <Fila key={f.k} f={f} activa={activa?.k === f.k} elegir={() => elegir(f)} />)}
            {k === 'talleres' && <li className="border-t border-[#f0e7d9]">
              <button onClick={() => ir('itv')} className="flex w-full items-center gap-4 px-4 py-4 text-left hover:bg-[#fcf8f1] sm:px-5">
                <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">ITV</span><span className="text-[13px] text-[#8a7f6e]">Precio oficial de cada comunidad</span></span>
                <span className="text-[19px] tracking-[0.02em]" style={LED_FUENTE}>25–58 €</span><MapaIcono className="h-5 w-5 shrink-0 text-[#8a7f6e]" />
              </button>
            </li>}
          </ul>
          <div className="mt-6 flex flex-col items-start gap-4 rounded-[22px] bg-azul p-6 text-suave sm:flex-row sm:items-center sm:justify-between">
            <span><b className="block text-[18px]">{cta}</b><span className="text-[14px] text-suave/70">Cada factura que subes convierte una estimación en un precio real.</span></span>
            <button onClick={() => ir('subir')} className="pildora h-11 shrink-0 gap-2 bg-melocoton px-5 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />Subir mi factura</button>
          </div>
        </section>

        {ancho && activa && <aside className="sticky self-start transition-[top] duration-500" style={{ top: 'calc(var(--nav-alto, 64px) + 72px)' }}>
          <Detalle key={activa.k} f={activa} />
        </aside>}
      </div>
      {!ancho && activa && hoja && <Hoja cerrar={cerrarHoja}><Detalle key={activa.k} f={activa} enHoja /></Hoja>}
    </main>
  )
}

// Selector de sector, pegado debajo de la barra de arriba: "Precios › Mudanzas ▾" y un menú con todos los sectores.
// Ocupa lo mismo con 12 sectores que con 50 (con muchos aparece un filtro).
const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
function Pestanas({ activo }: { activo: string }) {
  const [abierto, setAbierto] = useState(false), [q, setQ] = useState('')
  const caja = useRef<HTMLDivElement>(null)
  const todos = sectoresConPagina(), actual = todos.find(s => s.k === activo)
  const Icono = actual ? ICONOS_SECTOR[actual.k] : null
  const f = sinTildes(q.trim())
  const lista = f ? todos.filter(s => sinTildes(s.nombre).includes(f) || fichas(s.k).some(x => sinTildes(x.nombre).includes(f))) : todos
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierto(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('mousedown', fuera); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', esc) }
  }, [abierto])
  useEffect(() => { setAbierto(false); setQ('') }, [activo])
  return (
    <nav aria-label="Sectores" className="sticky z-30 border-b border-azul/[.07] bg-[#F6F0E6] transition-[top] duration-500" style={{ top: 'var(--nav-alto, 64px)' }}>
      <div ref={caja} className="relative mx-auto flex max-w-[1200px] items-center gap-1.5 px-4 py-2 sm:px-8">
        <button type="button" onClick={() => ir('precios')} className="rounded-full px-2 py-1.5 text-[14px] text-azul/60 hover:text-azul">Precios</button>
        <span aria-hidden className="text-azul/30">/</span>
        <button type="button" aria-expanded={abierto} aria-haspopup="true" onClick={() => setAbierto(v => !v)}
          className={cn('inline-flex h-10 items-center gap-2 rounded-full pl-3 pr-2.5 text-[15px] font-semibold transition-colors', abierto ? 'bg-azul text-white' : 'bg-white ring-1 ring-[#e3d6c0] hover:ring-azul/40')}>
          {Icono && <Icono className="h-4 w-4" />}{actual?.nombre ?? 'Sectores'}<ChevronDown className={cn('h-4 w-4 transition-transform', abierto && 'rotate-180')} />
        </button>
        <span className="ml-auto hidden text-[13px] text-[#8a7f6e] sm:block">{todos.length} sectores</span>
        {abierto && <div className="absolute left-4 right-4 top-full mt-2 max-h-[min(70vh,560px)] overflow-y-auto rounded-[22px] bg-white p-3 shadow-[0_30px_60px_-20px_rgba(31,42,72,.35)] ring-1 ring-[#e3d6c0] sm:left-8 sm:right-auto sm:w-[620px]">
          {todos.length > 10 && <BarraBuscar texto="Busca un sector o un trabajo" className="mb-2 bg-suave ring-0" alAbrir={() => setAbierto(false)} />}
          <ul className="grid gap-1 sm:grid-cols-2">
            {lista.map(s => { const I = ICONOS_SECTOR[s.k], a = s.k === activo; return (
              <li key={s.k}><button type="button" aria-current={a ? 'page' : undefined} onClick={() => { setAbierto(false); if (!a) ir(s.k) }}
                className={cn('flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left transition-colors', a ? 'bg-azul text-white' : 'hover:bg-suave')}>
                <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full', a ? 'bg-white/15' : 'bg-suave')}><I className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-semibold">{s.nombre}</span><span className={cn('block text-[12.5px]', a ? 'text-white/70' : 'text-[#8a7f6e]')}>{resumenSector(s.k).total} precios</span></span>
                {a && <Check className="h-4 w-4 shrink-0" />}
              </button></li>) })}
            {!lista.length && <li className="px-3 py-2 text-[14px] text-[#6b6455]">No tenemos ese sector todavía.</li>}
          </ul>
        </div>}
      </div>
    </nav>
  )
}

// Una fila de la lista: nombre, lo habitual y cómo se reparten los precios
function Fila({ f, activa, elegir }: { f: Ficha; activa: boolean; elegir: () => void }) {
  const tema = useTema()
  const lo = Math.min(...f.puntos.map(p => p.p)), hi = Math.max(...f.puntos.map(p => p.p)), anchoR = hi - lo || 1
  return (
    <li className="border-t border-[#f0e7d9] first:border-t-0">
      <button onClick={elegir} aria-current={activa || undefined}
        className={cn('relative grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-4 text-left transition-colors sm:px-5', activa ? 'bg-[#fbf3e6]' : 'hover:bg-[#fcf8f1]')}>
        {activa && <span aria-hidden className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-melocoton" />}
        <span className="min-w-0">
          <span className="block truncate text-[16px] font-semibold">{f.nombre}</span>
          <span className="text-[13px] text-[#8a7f6e]">{plural(f.total, 'precio', 'precios')} · {f.pagados ? <span className="font-medium text-[#b85d24]">{plural(f.pagados, 'pagado', 'pagados')}</span> : 'ninguno pagado aún'}{f.a.periodo.hasta ? ` · hasta ${f.a.periodo.hasta}` : ''}</span>
        </span>
        <span className="text-right">
          <span className="block whitespace-nowrap text-[20px] leading-none tracking-[0.02em]" style={LED_FUENTE}>{f.habitual ? eur(redondo(f.habitual.med)) : rango(f.orientativo!.lo, f.orientativo!.hi)}{f.porHora ? '/h' : ''}</span>
          <span className="mt-1 block text-[12px] text-[#8a7f6e]">{f.habitual ? (f.habitual.pocos ? 'pocos casos' : 'lo habitual') : f.orientativo?.soloReclamaciones ? 'solo reclamaciones' : 'orientativo'}</span>
        </span>
        <span aria-hidden className="relative col-span-2 h-3">
          <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#f1e9dc]" />
          {f.habitual && !f.habitual.pocos && <span className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-melocoton/45" style={{ left: `${((f.habitual.lo - lo) / anchoR) * 100}%`, width: `${Math.max(1.5, ((f.habitual.hi - f.habitual.lo) / anchoR) * 100)}%` }} />}
          {f.puntos.map((p, i) => <span key={i} className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${((p.p - lo) / anchoR) * 100}%`, background: p.pagado ? '#D9622B' : tema === 'oscuro' ? '#6b7283' : '#b9ad99' }} />)}
        </span>
      </button>
    </li>
  )
}

// Talleres: filtrar por variante (con o sin bimasa…) y tipo de taller, con lo habitual recalculado
const TALLER_CORTO: Record<string, string> = { oficial: 'Oficial', independiente: 'Independiente', cadena: 'Cadena' }
function habitualDe(ps: Punto[]) {
  const v = ps.filter(p => p.comparable).map(p => p.p)
  if (v.length >= 5) return { med: cuantil(v, 0.5), lo: cuantil(v, 0.25), hi: cuantil(v, 0.75), pocos: false, n: v.length }
  if (v.length >= 3) return { med: cuantil(v, 0.5), lo: Math.min(...v), hi: Math.max(...v), pocos: true, n: v.length }
  return null
}
// Mano de obra, horas y piezas de un precio de taller, en una línea
const desglose = (p: Punto) => [p.mo != null && `Mano de obra ${eur(p.mo)}`, p.h != null && `${String(p.h).replace('.', ',')} h`, p.ph != null && `${eur(p.ph)}/h`, p.pz != null && `Piezas ${eur(p.pz)}`].filter(Boolean).join(' · ')
function Chips<T extends string>({ valor, opciones, cambiar, etiqueta }: { valor: T; opciones: [T, string][]; cambiar: (v: T) => void; etiqueta: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex flex-wrap gap-1.5">
      {opciones.map(([v, n]) => <button key={v || 'todo'} type="button" role="radio" aria-checked={valor === v} onClick={() => cambiar(v)} className={cn('h-8 rounded-full px-3 text-[13px] font-medium transition-colors', valor === v ? 'bg-azul text-white' : 'bg-suave hover:bg-[#efe5d4]')}>{n}</button>)}
    </div>
  )
}

// El detalle de un trabajo
function Detalle({ f, enHoja }: { f: Ficha; enHoja?: boolean }) {
  const tema = useTema(), col = useColor()
  const [todosVer, setTodosVer] = useState(false), [ptxt, setPtxt] = useState(''), [res, setRes] = useState<number | null | undefined>(undefined)
  const [copiado, setCopiado] = useState(false)
  const max = techo(Math.max(...f.puntos.map(p => p.p)))
  const pos = (v: number) => `${Math.max(1, Math.min(99, (v / max) * 100))}%`
  const [porFecha, setPorFecha] = useState(true)
  const corte = anoCorte(f.a)
  const subs = [...new Set(f.puntos.map(p => p.sub || '').filter(Boolean))], talleres = [...new Set(f.puntos.map(p => p.taller || '').filter(t => TALLER_CORTO[t]))]
  const [fSub, setFSub] = useState(''), [fTaller, setFTaller] = useState('')
  const filtro = !!(fSub || fTaller), filtrados = filtro ? f.puntos.filter(p => (!fSub || p.sub === fSub) && (!fTaller || p.taller === fTaller)) : f.puntos
  const hab = filtro ? habitualDe(filtrados) : null
  const ordenados = porFecha ? [...filtrados].sort((x, y) => (y.fe || '0').localeCompare(x.fe || '0')) : filtrados
  const visibles = todosVer ? ordenados : ordenados.slice(0, 5)
  const compartir = async () => {
    const u = enlaceCompleto(`${f.sector}/${f.k}`, 'ref=compartido')
    medir('compartir', { sector: f.sector, k: f.k })
    try { if (navigator.share && matchMedia('(max-width: 768px)').matches) await navigator.share({ title: `${f.nombre}: lo que paga la gente`, url: u }); else { await navigator.clipboard.writeText(u); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } } catch { /* cancelado */ }
  }
  return (
    <article className={cn('text-azul', !enHoja && 'max-h-[calc(100vh-var(--nav-alto,64px)-96px)] overflow-y-auto rounded-[26px] bg-white p-5 ring-1 ring-[#e8dcc8] [scrollbar-width:thin] sm:p-6')}>
      <h2 className="pr-10 text-[24px] font-semibold leading-tight">{f.nombre}</h2>
      <p className="mt-1 text-[13.5px] text-[#8a7f6e]">{plural(f.total, 'precio', 'precios')} · {f.pagados ? plural(f.pagados, 'pagado de verdad', 'pagados de verdad') : 'ninguno pagado aún'}</p>

      {(subs.length > 1 || talleres.length > 1) && <div className="mt-4 space-y-2">
        {subs.length > 1 && <Chips etiqueta="Variante" valor={fSub} cambiar={setFSub} opciones={[['', 'Todo'], ...subs.map(x => [x, x] as [string, string])]} />}
        {talleres.length > 1 && <Chips etiqueta="Tipo de taller" valor={fTaller} cambiar={setFTaller} opciones={[['', 'Cualquier taller'], ...talleres.map(x => [x, TALLER_CORTO[x]] as [string, string])]} />}
      </div>}

      {/* Lo habitual (con el filtro, recalculado con esos precios) */}
      {filtro ? <div key={fSub + fTaller} className="mt-4 animate-[entra_.35s_cubic-bezier(.16,1,.3,1)_both] rounded-[20px] bg-[#131a2e] p-5 text-suave">
        <p className="text-[13px] font-medium text-white/60">{[fSub, fTaller && TALLER_CORTO[fTaller]].filter(Boolean).join(' · ')}{hab ? ` · ${plural(hab.n, 'caso', 'casos')}` : ''}</p>
        {hab ? <>
          <p className="mt-1.5 text-[40px] leading-none text-melocoton" style={{ ...LED_FUENTE, textShadow: '0 0 22px rgba(240,169,121,.45)' }}>{hab.pocos ? rango(hab.lo, hab.hi) : eur(redondo(hab.med))}{f.porHora ? '/h' : ''}</p>
          <p className="mt-2 text-[14px] text-white/70">{hab.pocos ? 'Con pocos casos: es el rango de lo pagado' : `La mitad paga entre ${rango(hab.lo, hab.hi)}`}</p>
        </> : <p className="mt-2 text-[15px] text-white/80">{filtrados.length ? `Con este filtro hay ${plural(filtrados.length, 'precio', 'precios')}: pocos para dar lo habitual. Míralos uno a uno abajo.` : 'No hay precios con este filtro.'}</p>}
        <button type="button" onClick={() => { setFSub(''); setFTaller('') }} className="mt-3 text-[13px] font-medium text-white/70 underline decoration-white/30 underline-offset-4 hover:text-white">Quitar el filtro</button>
      </div> : <div className="mt-4 rounded-[20px] bg-[#131a2e] p-5 text-suave">
        <p className="text-[13px] font-medium text-white/60">{f.habitual ? (f.habitual.pocos ? `Con ${plural(f.a.n, 'caso', 'casos')} se ha pagado` : 'Lo habitual') : f.orientativo?.soloReclamaciones ? 'Solo hay reclamaciones (casos caros, no lo habitual)' : 'Referencias (sin precios pagados aún)'}</p>
        <p className="mt-1.5 text-[40px] leading-none text-melocoton" style={{ ...LED_FUENTE, textShadow: '0 0 22px rgba(240,169,121,.45)' }}>
          {f.habitual ? (f.habitual.pocos ? rango(f.habitual.lo, f.habitual.hi) : eur(redondo(f.habitual.med))) : rango(f.orientativo!.lo, f.orientativo!.hi)}{f.porHora ? '/h' : ''}
        </p>
        {f.habitual && !f.habitual.pocos && <p className="mt-2 text-[14px] text-white/70">La mitad paga entre {rango(f.habitual.lo, f.habitual.hi)}</p>}
        {f.habitual && textoPeriodo(f.a) && <p className="mt-1 text-[12.5px] text-white/50">Con precios {textoPeriodo(f.a)}</p>}
        <form onSubmit={e => { e.preventDefault(); setRes(num(ptxt)) }} className="mt-4 flex gap-2">
          <label className="relative min-w-0 flex-1"><span className="sr-only">Cuánto te piden</span>
            <input inputMode="decimal" value={ptxt} onChange={e => setPtxt(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="¿Cuánto te piden?" className="h-11 w-full rounded-[14px] bg-white/10 pl-3.5 pr-8 text-[15px] text-white outline-none placeholder:text-white/45 focus:ring-2 focus:ring-melocoton" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50">€</span>
          </label>
          <button className="pildora h-11 shrink-0 bg-melocoton px-4 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]">Comprobar</button>
        </form>
      </div>}

      <ZonasTrabajo sector={f.sector} k={f.k} compacta />

      {/* Cómo se reparten, por tipo de precio */}
      <div className="mt-5">
        <h3 className="text-[14.5px] font-semibold">Cada tipo de precio, por separado</h3>
        <div className="mt-3 space-y-3">
          {f.habitual && !f.habitual.pocos && <div className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-3">
            <span className="text-[12.5px] font-semibold">Lo normal</span>
            <span className="relative h-5 rounded-full bg-[#f6f0e6]">
              <span className="absolute inset-y-0.5 rounded-full bg-melocoton/45" style={{ left: pos(f.habitual.lo), width: `calc(${pos(f.habitual.hi)} - ${pos(f.habitual.lo)})` }} />
              <span className="absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full bg-azul dark:bg-[#E3E9F9]" style={{ left: pos(f.habitual.med) }} title={`Mediana: ${eur(redondo(f.habitual.med))}`} />
            </span>
          </div>}
          {f.tipos.map(t => (
            <div key={t.nombre} className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-3 gap-y-1">
              <span className="truncate text-[12.5px] font-medium" style={{ color: colorGrupo(t.color, tema) }}>{t.nombre}</span>
              <span className="relative h-5 rounded-full bg-[#f6f0e6]">
                {t.valores.map((v, i) => <span key={i} title={eur(v)} className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: pos(v), background: t.nombre === 'Presupuesto' ? col('#fff') : colorGrupo(t.color, tema), boxShadow: t.nombre === 'Presupuesto' ? `inset 0 0 0 2px ${colorGrupo(t.color, tema)}` : `0 0 0 2px ${col('#fff')}` }} />)}
              </span>
              <span className="col-start-2 text-[12.5px] tabular-nums text-[#6b6455]">{rango(Math.min(...t.valores), Math.max(...t.valores))} · {plural(t.valores.length, 'precio', 'precios')}</span>
            </div>))}
          <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 text-[11px] tabular-nums text-[#a89d8a]"><span /><span className="flex justify-between"><span>0 €</span><span>{eur(max / 2)}</span><span>{eur(max)}</span></span></div>
        </div>
      </div>

      {(f.nota || f.preguntas.length > 0) && <div className="mt-5 space-y-3">
        {f.nota && <div className="rounded-[16px] bg-[#f7f1e7] p-4"><h3 className="text-[14px] font-semibold">Qué suele incluir</h3><p className="mt-1 text-[14px] leading-relaxed text-[#5f594d]">{f.nota}</p></div>}
        {f.preguntas.length > 0 && <div className="rounded-[16px] bg-[#f7f1e7] p-4"><h3 className="flex items-center gap-1.5 text-[14px] font-semibold"><CircleHelp className="h-4 w-4" />Pregunta antes de aceptar</h3><ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14px] leading-snug text-[#5f594d]">{f.preguntas.map(p => <li key={p}>{p}</li>)}</ul></div>}
        {f.sector === 'talleres' && <div className="rounded-[16px] bg-[#f7f1e7] p-4"><h3 className="flex items-center gap-1.5 text-[14px] font-semibold"><Scale className="h-4 w-4" />Tus derechos en el taller</h3><ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14px] leading-snug text-[#5f594d]"><li>Puedes pedir un presupuesto por escrito antes de que toquen el coche.</li><li>La reparación tiene garantía de 3 meses o 2.000 km.</li></ul></div>}
      </div>}

      {/* Cada precio con su fuente */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14.5px] font-semibold">Cada precio, con su fuente{filtro ? <span className="font-normal text-[#8a7f6e]"> · {filtrados.length} con el filtro</span> : null}</h3>
          <div role="radiogroup" aria-label="Ordenar precios" className="flex gap-1 rounded-full bg-suave p-0.5 text-[12.5px]">
            {([[true, 'Más recientes'], [false, 'Por precio']] as const).map(([v, n]) => <button key={n} role="radio" aria-checked={porFecha === v} onClick={() => setPorFecha(v)} className={cn('h-7 rounded-full px-2.5 font-medium', porFecha === v ? 'bg-white shadow-sm' : 'text-[#6b6455]')}>{n}</button>)}
          </div>
        </div>
        <ul className="mt-2 divide-y divide-[#f0e7d9]">
          {visibles.map((p, i) => (
            <li key={i} className="grid grid-cols-[86px_minmax(0,1fr)] gap-x-3 py-3">
              <span><span className="block text-[17px] leading-tight tracking-[0.02em]" style={LED_FUENTE}>{eur(p.p)}</span>{anoDe(p.fe) && <span className={cn('mt-1 inline-block rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums', corte && p.comparable && anoDe(p.fe)! < corte ? 'bg-[#f1ebe0] text-[#a89d8a]' : 'bg-azul/[.07] text-azul')}>{anoDe(p.fe)}</span>}</span>
              <span className="min-w-0">
                <span className="block text-[14px] font-medium leading-snug">{p.d}</span>
                {!p.com && desglose(p) && <span className="mt-1 block rounded-[8px] bg-suave px-2 py-1 text-[12.5px] tabular-nums text-[#4a4538]">{desglose(p)}</span>}
                {p.com ? <><span className="mt-0.5 block text-[12.5px] leading-snug text-[#8a7f6e]">{p.tipo} · subida a Precio Pagado</span><DetalleFactura x={p} compacta /></> : <><span className="mt-0.5 block text-[12.5px] leading-snug text-[#8a7f6e]">{p.tipo}{TALLER_CORTO[p.taller || ''] ? ` · ${TALLER_CORTO[p.taller!].toLowerCase()}` : ''}{p.coche ? ` · ${/^\d{4}$/.test(p.coche) ? `coche de ${p.coche}` : p.coche}` : ''}{p.l && !/^(No consta|España)$/.test(p.l) ? ` · ${p.l}` : ''}{fecha(p.fe) ? ` · ${fecha(p.fe)}` : ''}{corte && p.comparable && (anoDe(p.fe) ?? 0) < corte ? (anoDe(p.fe) ? ' · no cuenta para lo habitual: es antiguo' : ' · no cuenta para lo habitual: sin fecha') : ''}</span>
                {p.u ? <a href={p.u} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-medium text-azul/80 underline decoration-azul/25 underline-offset-2 hover:text-azul">{p.fu || 'Ver la fuente'}<ExternalLink className="h-3 w-3" /></a> : p.fu ? <span className="mt-1 block text-[12.5px] text-[#6b6455]">{p.fu}</span> : null}</>}
              </span>
            </li>))}
        </ul>
        {f.puntos.some(p => p.com) && <AvisoAcceso compacta n={f.puntos.filter(p => p.com).length} className="mt-3" />}
        {filtrados.length > 5 && <button onClick={() => setTodosVer(v => !v)} aria-expanded={todosVer} className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-semibold underline decoration-azul/25 underline-offset-4">{todosVer ? 'Ver menos' : `Ver los ${filtrados.length} precios`}<ChevronDown className={cn('h-4 w-4 transition-transform', todosVer && 'rotate-180')} /></button>}
      </div>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-[#f0e7d9] pt-4">
        <button onClick={compartir} className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave">{copiado ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}{copiado ? 'Enlace copiado' : 'Compartir'}</button>
        <button onClick={() => ir('subir')} className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave"><FileUp className="h-4 w-4" />¿Lo has pagado? Súbelo</button>
        {f.total >= 3 && <BotonInsertar sector={f.sector} k={f.k} nombre={f.nombre} />}
      </div>
      {res !== undefined && <Resultado a={f.a} precio={res} setPrecio={setRes} cerrar={() => setRes(undefined)} />}
    </article>
  )
}

// Hoja que sube desde abajo (móvil)
function Hoja({ children, cerrar }: { children: React.ReactNode; cerrar: () => void }) {
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden'
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }
    addEventListener('keydown', f)
    return () => { document.documentElement.style.overflow = ''; removeEventListener('keydown', f) }
  }, [cerrar])
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end bg-[#131a2e]/55" role="dialog" aria-modal="true" onClick={e => { if (e.target === e.currentTarget) cerrar() }}>
      <div className="relative max-h-[90vh] w-full animate-[entra_.4s_cubic-bezier(.16,1,.3,1)_both] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-8 pt-3">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#e3d6c0]" />
        <div className="absolute right-4 top-4"><button onClick={cerrar} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full bg-white ring-1 ring-azul/15 hover:bg-suave"><X className="h-4 w-4" /></button></div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
