import { GA_ID } from '@/lib/analitica'
import { abrirAvisoCookies } from './AvisoCookies'
import { url } from '@/lib/ruta'
// Cabecera y pie de toda la web.
// Cabecera: se esconde al bajar y vuelve al subir; "Precios" abre un menú con los sectores y sus
// trabajos más buscados (con el precio habitual); en el móvil, un menú a pantalla completa.
// Pie: llamada a la acción, cifras en vivo, enlaces y la marca en grande.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUp, ChevronDown, FileUp, Gavel, Mail, Search, Download, List, Receipt, Sparkles, ArrowUpRight, Scale, CircleHelp, BookOpen, MapPin, TrendingUp, FileText, Workflow, MessageCircleQuestion, Vote, type LucideIcon } from 'lucide-react'
import { BANCO_ACTIVO } from '@/lib/banco'
import { Logo, ir, ICONOS_SECTOR } from './comun'
import { esApp } from '@/lib/app'
import { pedirInstalar, IconoApp } from './InstalarApp'
import { LED_FUENTE } from './Led'
import { SECTORES, SEGUROS_ACTIVO, gruposSector } from '@/lib/datos'
import { totales, todos } from '@/lib/todo'
import { cn } from '@/lib/utils'
import { misEnvios } from '@/lib/firebase'
import { correoCorreccion } from './Confianza'
import { TITULAR } from './Legal'
import { BotonTema, SelectorTema } from './Tema'
import { atajoTeclado } from './Buscador'
import { abrirBuscador } from '@/lib/buscador'


// Cifra que cuenta desde 0 cuando aparece
function Contador({ v, className, style }: { v: number; className?: string; style?: React.CSSProperties }) {
  const [n, setN] = useState(0), ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(v); return }
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect(); const t0 = performance.now()
      const paso = (t: number) => { const k = Math.min(1, (t - t0) / 1100); setN(Math.round(v * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(paso) }
      raf = requestAnimationFrame(paso)
    })
    io.observe(el); return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [v])
  return <span ref={ref} className={className} style={style}>{n.toLocaleString('es-ES')}</span>
}

// Barra: lo principal a la vista y el resto en «Más», para que quepa sin apretarse en cualquier pantalla
const enlaces = [
  { k: 'comprobar', t: 'Comprobar', largo: 'Comprobar presupuesto' },
  { k: 'calculadoras', t: 'Calculadoras', largo: 'Calculadoras' },
  { k: 'mapa', t: 'Mapa', largo: 'Mapa de precios' },
  { k: 'seguros', t: 'Seguros', largo: 'Tus seguros' },
]
// «Más», en dos columnas: lo que ayuda a decidir un pago y lo que cuenta los datos y quién está detrás
const MAS_GRUPOS: { t: string; xs: { k: string; t: string; d: string; I: LucideIcon }[] }[] = [
  { t: 'Antes de pagar', xs: [
    { k: 'comparar-presupuestos', t: 'Comparar presupuestos', d: 'Sube 2 o 3 y te decimos cuál conviene', I: Scale },
    { k: 'es-normal', t: '¿Es normal lo que me han cobrado?', d: 'Respuestas con precios reales', I: CircleHelp },
    { k: 'reclamar', t: 'Reclamar un cobro de más', d: 'Qué dice la norma y el escrito listo', I: Gavel },
    { k: 'guias', t: 'Guías de precios', d: 'Cuánto cuesta cada trabajo y qué preguntar', I: BookOpen },
    { k: 'precios-en', t: 'Precios por provincia', d: 'Tu provincia frente al resto de España', I: MapPin },
  ] },
  { t: 'Los datos', xs: [
    { k: 'indice', t: 'Índice mensual', d: 'Lo que sube y baja cada mes', I: TrendingUp },
    { k: 'informe-2026', t: 'Informe 2026', d: 'Lo que se cobra, y lo que se cobra de más', I: FileText },
    { k: 'como-funciona', t: 'Cómo funciona', d: 'De dónde sale cada precio', I: Workflow },
    { k: 'preguntas', t: 'Preguntas', d: 'Privacidad, fuentes y quién está detrás', I: MessageCircleQuestion },
    { k: 'lo-que-viene', t: 'Lo que viene', d: 'Vota lo próximo que construimos', I: Vote },
  ] },
]
const MAS = MAS_GRUPOS.flatMap(g => g.xs)

export function Nav({ ruta = '' }: { ruta?: string }) {
  const [movil, setMovil] = useState(false), [menu, setMenu] = useState<'' | 'precios' | 'mas'>('')
  const caja = useRef<HTMLDivElement>(null), cajaMas = useRef<HTMLDivElement>(null), cierre = useRef<number | undefined>(undefined)
  const yaApp = typeof window !== 'undefined' && esApp()
  const [pastilla, setPastilla] = useState<{ x: number; w: number } | null>(null)
  const nav = useRef<HTMLElement>(null)
  const t = totales()
  const h = ruta
  // Cuántas facturas ha subido desde este navegador (se recalcula al cambiar de página)
  const nMias = useMemo(() => (typeof window === 'undefined' ? 0 : misEnvios().length), [ruta])

  useEffect(() => { setMovil(false); setMenu('') }, [h])
  // La barra está siempre visible: las barras pegajosas de cada página se colocan justo debajo
  useEffect(() => { document.documentElement.style.setProperty('--nav-alto', '64px') }, [])
  // El desplegable se cierra al pulsar fuera
  useEffect(() => {
    if (!menu) return
    const f = (e: MouseEvent) => { if (!caja.current?.contains(e.target as Node) && !cajaMas.current?.contains(e.target as Node)) setMenu('') }
    document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f)
  }, [menu])
  const abrir = (m: 'precios' | 'mas') => () => { clearTimeout(cierre.current); setMenu(m) }
  const cerrarLuego = () => { cierre.current = window.setTimeout(() => setMenu(''), 180) }
  useEffect(() => { document.documentElement.style.overflow = movil ? 'hidden' : ''; return () => { document.documentElement.style.overflow = '' } }, [movil])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMovil(false); setMenu('') } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])

  // Pastilla que sigue al ratón entre los enlaces
  const sobre = (e: React.PointerEvent | React.FocusEvent) => {
    const a = (e.currentTarget as HTMLElement).getBoundingClientRect(), b = nav.current!.getBoundingClientRect()
    setPastilla({ x: a.left - b.left, w: a.width })
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/[.86] text-azul shadow-[0_1px_0_rgba(20,26,46,.07)]"
        style={{ backdropFilter: 'saturate(1.6) blur(14px)', WebkitBackdropFilter: 'saturate(1.6) blur(14px)' }}>
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-8">
          <a href={url('')} aria-label="Precio Pagado, inicio" className="mr-2 shrink-0 sm:mr-3"><Logo claro={false} /></a>

          <nav ref={nav} aria-label="Principal" className="relative hidden items-center lg:flex" onPointerLeave={() => setPastilla(null)}>
            <span aria-hidden className="absolute top-1/2 h-9 -translate-y-1/2 rounded-full bg-azul/[.07] transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ left: pastilla?.x ?? 0, width: pastilla?.w ?? 0, opacity: pastilla ? 1 : 0 }} />
            <div ref={caja} className="relative" onPointerEnter={abrir('precios')} onPointerLeave={cerrarLuego}>
              <button type="button" aria-expanded={menu === 'precios'} aria-controls="menu-precios" onPointerEnter={sobre} onFocus={sobre} onClick={() => setMenu(m => m === 'precios' ? '' : 'precios')}
                className={cn('relative inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[14.5px] font-medium xl:px-4', h === 'precios' && 'after:absolute after:inset-x-4 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-melocoton')}>
                Precios<ChevronDown className={cn('h-4 w-4 transition-transform duration-200', menu === 'precios' && 'rotate-180')} />
              </button>
              {menu === 'precios' && <MenuPrecios />}
            </div>
            {enlaces.map(x => (
              <a key={x.k} href={url(x.k)} onPointerEnter={sobre} onFocus={sobre} className={cn('relative inline-flex h-9 items-center whitespace-nowrap rounded-full px-3 text-[14.5px] font-medium xl:px-3.5', (h === x.k || h.startsWith(x.k + '/')) && 'text-azul after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-melocoton')}>
                {x.t}
              </a>
            ))}
            <div ref={cajaMas} className="relative" onPointerEnter={abrir('mas')} onPointerLeave={cerrarLuego}>
              <button type="button" aria-expanded={menu === 'mas'} aria-controls="menu-mas" onPointerEnter={sobre} onFocus={sobre} onClick={() => setMenu(m => m === 'mas' ? '' : 'mas')}
                className={cn('relative inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[14.5px] font-medium xl:px-3.5', MAS.some(x => x.k === h || h.startsWith(x.k + '/')) && 'after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-melocoton')}>
                Más<ChevronDown className={cn('h-4 w-4 transition-transform duration-200', menu === 'mas' && 'rotate-180')} />
              </button>
              {menu === 'mas' && <div id="menu-mas" className="absolute right-0 top-full z-50 pt-2">
                <div className="w-[640px] animate-[entra_.25s_cubic-bezier(.16,1,.3,1)_both] rounded-[22px] bg-white p-2 shadow-[0_24px_50px_-20px_rgba(31,42,72,.35)] ring-1 ring-[#e8dcc8]">
                  <div className="grid grid-cols-2 gap-1">{MAS_GRUPOS.map(g => (
                    <div key={g.t} className="p-1">
                      <p className="px-3 pb-1.5 pt-2 text-[12.5px] font-semibold text-[#8a7f6e]">{g.t}</p>
                      {g.xs.map(x => <a key={x.k} href={url(x.k)} className={cn('flex items-start gap-3 rounded-[14px] px-3 py-2.5 hover:bg-[#FBF7F0]', h === x.k && 'bg-[#FBF7F0]')}>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[#FBF1E4] text-[#9A4F1C]"><x.I aria-hidden className="h-4 w-4" /></span>
                        <span className="min-w-0"><span className="block text-[14.5px] font-semibold leading-snug">{x.t}</span><span className="block text-[13px] leading-snug text-[#8a7f6e]">{x.d}</span></span>
                      </a>)}
                    </div>))}
                  </div>
                  <a href={url('precios')} className="mt-1 flex items-center gap-2 rounded-[14px] border-t border-[#efe6d8] px-3.5 py-3 text-[13.5px] font-medium hover:bg-[#FBF7F0]">
                    <span className="h-2 w-2 animate-[latido_2.2s_ease-out_infinite] rounded-full bg-[#7FB596]" /><b className="tabular-nums">{t.precios.toLocaleString('es-ES')}</b> precios con su fuente<ArrowRight className="ml-auto h-4 w-4 opacity-50" />
                  </a>
                </div>
              </div>}
            </div>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
            {/* Buscador: un campo relleno (no un botón más) que abre el buscador global */}
            <button type="button" onClick={() => abrirBuscador()} aria-label={`Buscar (${atajoTeclado()})`} title={`Buscar (${atajoTeclado()})`}
              className="group inline-flex h-10 w-10 shrink-0 items-center justify-center gap-2.5 rounded-full bg-[#F3EDE3] text-azul transition-[background-color,box-shadow] duration-200 hover:bg-[#EDE4D6] hover:shadow-[inset_0_0_0_1px_rgba(31,42,72,.12)] xl:w-[232px] xl:justify-start xl:pl-4 xl:pr-2">
              <Search className="h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:scale-110" strokeWidth={2.1} />
              <span className="hidden min-w-0 flex-1 truncate text-left text-[14px] text-[#8a7f6e] xl:block">Buscar un precio…</span>
              <kbd className="hidden shrink-0 whitespace-nowrap rounded-[8px] bg-white px-1.5 py-[3px] font-sans text-[11.5px] font-medium leading-none text-[#8a7f6e] shadow-[0_1px_0_rgba(31,42,72,.08)] xl:block">{atajoTeclado()}</kbd>
            </button>
            {/* Tema y Mis facturas, juntos en una sola cápsula */}
            <div className="hidden h-10 shrink-0 items-center rounded-full p-[3px] ring-1 ring-azul/[.13] sm:flex">
              <BotonTema className="h-[34px] w-[34px] ring-0 hover:bg-[#F3EDE3] hover:ring-0" />
              <span aria-hidden className="mx-0.5 h-4 w-px bg-azul/15" />
              <a href={url('mis-facturas')} onClick={e => { e.preventDefault(); ir('mis-facturas') }} title="Mis facturas" aria-label={nMias ? `Mis facturas (${nMias})` : 'Mis facturas'}
                className={cn('relative grid h-[34px] w-[34px] place-items-center rounded-full transition-colors hover:bg-[#F3EDE3]', h === 'mis-facturas' && 'bg-[#F3EDE3]')}>
                <Receipt className="h-[17px] w-[17px]" strokeWidth={2} />
                {nMias > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-melocoton px-1 text-[10.5px] font-bold leading-none text-azul ring-2 ring-white">{nMias}</span>}
              </a>
            </div>
            <button onClick={() => ir('subir')} className="pildora h-10 gap-2 whitespace-nowrap bg-azul px-4 text-[14px] text-white hover:bg-noche sm:px-5"><FileUp className="h-4 w-4" /><span className="hidden sm:inline lg:hidden xl:inline">Subir factura</span><span className="sm:hidden lg:inline xl:hidden">Subir</span></button>
            <button type="button" onClick={() => setMovil(m => !m)} aria-expanded={movil} aria-controls="menu-movil" aria-label={movil ? 'Cerrar menú' : 'Abrir menú'} className="relative grid h-10 w-10 place-items-center rounded-full ring-1 ring-azul/20 lg:hidden">
              <span aria-hidden className="relative block h-3.5 w-[18px]">
                <span className={cn('absolute left-0 top-0 h-[2px] w-full rounded-full bg-current transition-transform duration-300', movil && 'translate-y-[6px] rotate-45')} />
                <span className={cn('absolute left-0 top-[6px] h-[2px] w-full rounded-full bg-current transition-opacity duration-200', movil && 'opacity-0')} />
                <span className={cn('absolute left-0 top-[12px] h-[2px] w-full rounded-full bg-current transition-transform duration-300', movil && '-translate-y-[6px] -rotate-45')} />
              </span>
            </button>
          </div>
        </div>

      </header>

      {/* Menú del móvil, a pantalla completa */}
      <div id="menu-movil" role={movil ? "dialog" : undefined} aria-modal={movil || undefined} aria-label="Menú" aria-hidden={!movil}
        className={cn('fixed inset-x-0 bottom-0 top-16 z-30 overflow-y-auto bg-[#F6F0E6] px-5 pb-10 pt-4 text-azul transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] lg:hidden', movil ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-3 opacity-0')}>
        {movil && <>
          <ul className="divide-y divide-azul/10 border-b border-azul/10">
            {[{ k: 'comprobar', t: 'Comprobar presupuesto' }, { k: 'calculadoras', t: 'Calculadoras' }, { k: 'comparar-presupuestos', t: 'Comparar presupuestos' }, { k: 'subir', t: 'Subir factura' }, { k: 'mapa', t: 'Mapa de precios' }, { k: 'seguros', t: 'Tus seguros' }, { k: 'mis-facturas', t: 'Mis facturas' }, { k: 'es-normal', t: '¿Es normal lo que me han cobrado?' }, { k: 'guias', t: 'Guías de precios' }, { k: 'precios-en', t: 'Precios por provincia' }, { k: 'indice', t: 'Índice mensual' }, { k: 'como-funciona', t: 'Cómo funciona' }, { k: 'precios', t: 'Todos los precios' }, { k: 'lo-que-viene', t: 'Lo que viene: vota' }].map((x, i) => (
              <li key={x.k} className="animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both]" style={{ animationDelay: `${40 + i * 40}ms` }}>
                <a href={url(x.k)} className="flex items-center justify-between py-4 font-ancha text-[24px] font-semibold" style={{ fontStretch: '112%', letterSpacing: '-0.02em' }}>{x.t}<ArrowRight className="h-5 w-5 opacity-40" /></a>
              </li>))}
          </ul>
          {!yaApp && <button type="button" onClick={() => { setMovil(false); void pedirInstalar() }} className="mt-6 flex w-full items-center gap-3 rounded-[18px] bg-azul p-4 text-left text-white animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both]" style={{ animationDelay: '260ms' }}>
            <IconoApp className="h-12 w-12 shrink-0" /><span className="min-w-0 flex-1"><b className="block text-[16px]">Instalar la app</b><span className="text-[13px] text-white/70">Gratis. Y comparte presupuestos desde WhatsApp</span></span><Download className="h-5 w-5 shrink-0 text-melocoton" />
          </button>}
          <p className="mt-8 text-[13px] font-semibold text-[#8a7f6e]">Sectores</p>
          <div className="mt-3 space-y-4">
            {gruposSector().map((g, i) => (
              <div key={g.k} className="animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both]" style={{ animationDelay: `${280 + i * 60}ms` }}>
                <p className="text-[12.5px] text-[#8a7f6e]">{g.nombre}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {g.sectores.map(sec => { const I = ICONOS_SECTOR[sec.k]; return (
                    <button key={sec.k} type="button" onClick={() => ir(sec.k)} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-3.5 text-[14px] font-medium ring-1 ring-[#eadfce]">{I && <I className="h-4 w-4 text-[#8a7f6e]" />}{sec.nombre}</button>) })}
                </div>
              </div>))}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3 rounded-[18px] bg-white p-3 pl-4 ring-1 ring-[#eadfce]">
            <span><b className="block text-[15px] font-semibold">Tema de la web</b><span className="text-[13px] text-[#8a7f6e]">Claro u oscuro, como prefieras</span></span>
            <BotonTema />
          </div>
          <a href={`mailto:${TITULAR.email}`} className="mt-8 inline-flex items-center gap-2 text-[14.5px] text-[#5f594d]"><Mail className="h-4 w-4" />{TITULAR.email}</a>
        </>}
      </div>
    </>
  )
}

// Desplegable de "Precios": los sectores agrupados (Casa, Coche, Salud…) en columnas que se reparten solas,
// así caben muchos más sin que crezca hacia abajo. Se monta solo al abrirlo.
function MenuPrecios() {
  const grupos = useMemo(gruposSector, [])
  // «Facturas de casa» va destacado a la izquierda; el resto se reparte en dos columnas parejas
  const destacado = grupos.find(g => g.k === 'facturas'), resto = grupos.filter(g => g !== destacado)
  const alto = (gs: typeof resto) => gs.reduce((a, g) => a + g.sectores.length + 1.4, 0)
  const corte = resto.reduce((m, _, k) => Math.abs(alto(resto.slice(0, k)) - alto(resto.slice(k))) < Math.abs(alto(resto.slice(0, m)) - alto(resto.slice(m))) ? k : m, 1)
  const cols = [resto.slice(0, corte), resto.slice(corte)]
  const enlace = (sec: (typeof resto)[number]['sectores'][number]) => { const I = ICONOS_SECTOR[sec.k]; return (
    <li key={sec.k}><a href={url(sec.k)} className="group flex items-center gap-2.5 rounded-[10px] px-2 py-[7px] text-[14px] font-medium hover:bg-[#FBF7F0]">
      {I && <I className="h-4 w-4 shrink-0 text-[#a3977f] transition-colors group-hover:text-azul" />}<span className="min-w-0 leading-snug">{sec.nombre}</span>
    </a></li>) }
  return (
    <div id="menu-precios" className="absolute left-0 top-full z-50 pt-2">
      <div className="w-[min(880px,calc(100vw-250px))] animate-[entra_.25s_cubic-bezier(.16,1,.3,1)_both] rounded-[22px] bg-white p-2.5 shadow-[0_24px_50px_-20px_rgba(31,42,72,.35)] ring-1 ring-[#e8dcc8]">
        <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2">
          {destacado && <div className="flex flex-col rounded-[16px] bg-[#FBF7F0] p-3">
            <p className="px-1.5 text-[12.5px] font-semibold text-azul">{destacado.nombre}</p>
            <p className="px-1.5 text-[12px] text-[#8a7f6e]">Lo que pagas cada mes en casa</p>
            <ul className="mt-2.5 space-y-1.5">
              {destacado.sectores.map(sec => { const I = ICONOS_SECTOR[sec.k]; return (
                <li key={sec.k}><a href={url(sec.k)} className="group flex items-center gap-3 rounded-[12px] bg-white px-2.5 py-2 ring-1 ring-[#efe5d4] transition-[box-shadow,transform] hover:-translate-y-px hover:shadow-[0_8px_18px_-12px_rgba(31,42,72,.45)] hover:ring-[#e3d6c0]">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[#F6F0E6] text-azul transition-colors group-hover:bg-azul group-hover:text-white">{I && <I className="h-4 w-4" />}</span>
                  <span className="min-w-0"><span className="block text-[14px] font-semibold leading-tight">{sec.nombre}</span><span className="block truncate text-[12px] text-[#8a7f6e]">{sec.ejemplo}</span></span>
                </a></li>) })}
            </ul>
            <a href={url('subir')} onClick={e => { e.preventDefault(); ir('subir') }} className="group mt-auto flex items-center gap-2 rounded-[12px] px-2 pb-0.5 pt-3 text-[13px] leading-snug text-[#5f594d] hover:text-azul">
              <FileUp className="h-4 w-4 shrink-0 text-melocoton" /><span><b className="font-semibold text-azul">¿Tienes una factura de casa?</b> Súbela y mira si pagas de más</span><ArrowRight className="ml-auto h-4 w-4 shrink-0 opacity-50" />
            </a>
          </div>}
          {cols.map((c, i) => (
            <div key={i} className="space-y-3 px-2 py-3">
              {c.map(g => (
                <div key={g.k}>
                  <p className="px-2 text-[12.5px] font-medium text-[#8a7f6e]">{g.nombre}</p>
                  <ul className="mt-1">{g.sectores.map(enlace)}</ul>
                </div>))}
            </div>))}
        </div>
        <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#efe6d8] px-2 pt-2.5 pb-1">
          <a href={url('precios')} className="inline-flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-[14px] font-semibold hover:bg-[#FBF7F0]"><List className="h-4 w-4" />Todos los precios<span className="font-normal text-[#8a7f6e]">· {SECTORES.length} sectores</span></a>
          <a href={url('lo-que-viene')} className="inline-flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-[14px] font-medium hover:bg-[#FBF7F0]"><Sparkles className="h-4 w-4 text-melocoton" />Lo que viene</a>
        </div>
      </div>
    </div>
  )
}

export function Pie() {
  const masUsados = useMemo(() => [...SECTORES].map(s => ({ ...s, n: todos().filter(x => x.sector === s.k).length })).sort((a, b) => b.n - a.n).slice(0, 7), [])
  const t = totales()
  const provincias = useMemo(() => new Set(todos().filter(x => x.prov).map(x => x.prov)).size, [])
  const marca = useRef<HTMLDivElement>(null), [ver, setVer] = useState(false)
  useEffect(() => {
    const el = marca.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVer(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(el); return () => io.disconnect()
  }, [])
  // La marca grande ocupa justo el ancho de la pantalla, sea cual sea la tipografía que cargue el navegador
  const [tam, setTam] = useState(120)
  useEffect(() => {
    const el = marca.current, txt = el?.firstElementChild as HTMLElement | null; if (!el || !txt) return
    const ajustar = () => {
      const disponible = el.clientWidth - 24
      const antes = txt.style.fontSize
      txt.style.fontSize = '100px'
      const ancho = txt.getBoundingClientRect().width
      txt.style.fontSize = antes
      if (ancho > 0) setTam(Math.floor((100 * disponible) / ancho))
    }
    ajustar()
    const ro = new ResizeObserver(ajustar); ro.observe(el)
    document.fonts?.ready.then(ajustar).catch(() => {})
    return () => ro.disconnect()
  }, [])
  const col = 'space-y-3 text-[14.5px]'
  const enl = 'text-white/65 transition-colors hover:text-white'
  const titulo = 'mb-4 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-melocoton'
  return (
    <footer className="relative overflow-hidden bg-[#131a2e] text-suave">
      {/* Llamada a la acción */}
      <div className="mx-auto max-w-[1400px] px-5 pt-16 sm:px-8 sm:pt-20">
        <div className="flex flex-col gap-8 border-b border-white/10 pb-14 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="titular max-w-2xl text-[40px] sm:text-[60px]">¿Tienes una factura o un presupuesto delante?</h2>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => ir('subir')} className="pildora h-14 gap-2 bg-white px-7 text-[16px] font-semibold text-[#141A2E] hover:bg-[#EEF0F4]"><FileUp className="h-5 w-5" />Subir y comparar</button>
            <button onClick={() => ir('comprobar')} className="pildora h-14 gap-2 px-7 text-[16px] text-white ring-1 ring-white/25 hover:bg-white/10"><Search className="h-5 w-5" />Buscar un precio</button>
          </div>
        </div>

        {/* Cifras en vivo */}
        <dl className="grid grid-cols-2 gap-6 border-b border-white/10 py-10 md:grid-cols-4">
          {[[t.precios, 'precios con su fuente'], [t.pagados, 'pagados de verdad'], [t.sectores, 'sectores'], [provincias, 'provincias con datos']].map(([v, l]) => (
            <div key={l as string}>
              <dt className="sr-only">{l as string}</dt>
              <dd><Contador v={v as number} className="block text-[44px] leading-none text-melocoton sm:text-[56px]" style={LED_FUENTE} /><span className="mt-2 block text-[14px] text-white/60">{l as string}</span></dd>
            </div>))}
        </dl>

        {/* Enlaces */}
        <div className="grid grid-cols-2 gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Logo grande />
            <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-white/65">Lo que de verdad paga la gente por arreglar el coche, reformar la casa, ir al dentista o al veterinario y mucho más. Cada precio, con su fuente.</p>
            <a href={`mailto:${TITULAR.email}`} className="mt-6 inline-flex items-center gap-2 text-[14.5px] text-white/80 underline decoration-white/25 underline-offset-4 hover:text-white"><Mail className="h-4 w-4" />{TITULAR.email}</a>
          </div>
          <nav aria-label="Producto"><p className={titulo}>Producto</p><ul className={col}>
            <li><a className={enl} href={url('comprobar')}>Comprobar presupuesto</a></li>
            <li><a className={enl} href={url('subir')}>Subir factura</a></li>
            <li><a className={enl} href={url('mis-facturas')}>Mis facturas</a></li>
            <li><a className={enl} href={correoCorreccion()}>¿Ves un error? Escríbenos</a></li>
            <li><a className={enl} href={url('precios')}>Todos los precios</a></li>
            <li><a className={enl} href={url('mapa')}>Mapa de precios por zonas</a></li>
            <li><a className={enl} href={url('precios-en')}>Precios por provincia</a></li>
            <li><a className={enl} href={url('guias')}>Guías de precios</a></li>
            <li><a className={enl} href={url('es-normal')}>¿Es normal lo que me han cobrado?</a></li>
            <li><a className={enl} href={url('calculadoras')}>Calculadoras</a></li>
            <li><a className={enl} href={url('informe-2026')}>Informe 2026</a></li>
            <li><a className={enl} href={url('como-funciona')}>Cómo funciona</a></li>
            <li><a className={enl} href={url('indice')}>Índice mensual de precios</a></li>
            {SEGUROS_ACTIVO && <li><a className={enl} href={url('seguros')}>Tus seguros, según tu vida</a></li>}
            {SEGUROS_ACTIVO && <li><a className={enl} href={url('seguros') + '#renovacion'}>¿Te han subido el seguro?</a></li>}
            {BANCO_ACTIVO && <li><a className={enl} href={url('banco')}>¿Cuánto te cobra tu banco?</a></li>}
            <li><a className={enl} href={url('lo-que-viene')}>Lo que viene: vota</a></li>
            {SEGUROS_ACTIVO && <li><a className={enl} href={url('seguro-dental')}>¿Te compensa un seguro dental?</a></li>}
            <li><a className={enl} href={url('preguntas')}>Preguntas y quién está detrás</a></li>
            <li><button type="button" className={cn(enl, 'inline-flex items-center gap-2 text-melocoton')} onClick={() => void pedirInstalar()}><Download className="h-4 w-4" />Instalar la app</button></li>
          </ul></nav>
          <nav aria-label="Sectores"><p className={titulo}>Sectores</p><ul className={col}>
            {masUsados.map(x => <li key={x.k}><button className={enl} onClick={() => ir(x.k)}>{x.nombre}</button></li>)}
            <li><a className={cn(enl, 'inline-flex items-center gap-1.5 font-medium text-white')} href={url('precios')}>Ver los {SECTORES.length} sectores<ArrowRight className="h-4 w-4" /></a></li>
          </ul></nav>
          <nav aria-label="Legal"><p className={titulo}>Legal</p><ul className={col}>
            <li><a className={enl} href={url('aviso-legal')}>Aviso legal</a></li><li><a className={enl} href={url('privacidad')}>Privacidad</a></li><li><a className={enl} href={url('cookies')}>Cookies</a></li>
          </ul>
            <p className={cn(titulo, 'mb-0 mt-7')}>Síguenos</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {([['TikTok', 'https://www.tiktok.com/@preciopagado'], ['Instagram', 'https://www.instagram.com/preciopagado'], ['YouTube', 'https://www.youtube.com/@PrecioPagado']] as const).map(([t, h]) => (
                <li key={t}><a href={h} target="_blank" rel="noopener noreferrer me" className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[.07] px-3.5 text-[13.5px] font-medium text-white/90 ring-1 ring-white/10 transition-colors hover:bg-white/[.12]">
                  {t}<ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:-translate-y-px group-hover:translate-x-px" /></a></li>))}
            </ul>
            <p className="mb-2.5 mt-8 text-[13px] font-medium text-white/60">Tema</p>
            <SelectorTema />
            <p className="mt-8 text-[13px] leading-relaxed text-white/45">{GA_ID ? 'Sin publicidad.' : 'Sin cookies, sin publicidad.'} Las facturas se borran a los 30 días.</p>
            {GA_ID && <button type="button" onClick={abrirAvisoCookies} className="mt-3 text-[13px] text-white/65 underline underline-offset-4 hover:text-white">Configurar cookies</button>}
          </nav>
        </div>
      </div>

      {/* La marca en grande */}
      <div ref={marca} aria-hidden className="pointer-events-none select-none overflow-hidden px-3 text-center">
        <span className="inline-block whitespace-nowrap pb-[0.06em] font-ancha font-extrabold leading-[0.9] text-transparent" style={{ fontSize: tam, fontStretch: '125%', letterSpacing: '-0.05em', backgroundImage: 'linear-gradient(180deg, rgba(246,240,230,.24) 0%, rgba(246,240,230,.03) 88%)', WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>
          {'precio pagado'.split('').map((c, i) => (
            <span key={i} className="inline-block transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)]" style={{ transform: ver ? 'none' : 'translateY(60%)', opacity: ver ? 1 : 0, transitionDelay: `${i * 40}ms` }}>{c === ' ' ? '\u00a0' : c}</span>
          ))}
        </span>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-5 py-6 text-[13px] text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© 2026 Precio Pagado · Hecho en España</p>
          <button onClick={() => scrollTo({ top: 0, behavior: 'smooth' })} className="group inline-flex items-center gap-2 self-start text-white/60 hover:text-white sm:self-auto">Volver arriba<span className="grid h-8 w-8 place-items-center rounded-full ring-1 ring-white/20 transition-transform group-hover:-translate-y-1"><ArrowUp className="h-4 w-4" /></span></button>
        </div>
      </div>
    </footer>
  )
}
