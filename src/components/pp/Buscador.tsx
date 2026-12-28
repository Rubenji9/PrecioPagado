// Buscador global al estilo Spotlight (inspirado en «Apple Spotlight» de @samitkapoor, 21st.dev), sin librerías:
// se abre con ⌘K / Ctrl+K, «/» o los botones de buscar. La barra se despega con un efecto líquido, los atajos
// salen de ella al pasar el ratón y los resultados (trabajos con su precio, sectores, provincias y páginas) se
// recorren con las flechas.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, FileUp, Map as MapaIcono, CalendarDays, Receipt, ArrowRight, CornerDownLeft, MapPin, FileText, BadgeCheck, X } from 'lucide-react'
import { buscar, type Resultado } from '@/lib/buscador'
import { ir } from '@/lib/ruta'
import { eur } from '@/lib/datos'
import { ICONOS_SECTOR } from '@/components/pp/comun'
import { LED_FUENTE } from '@/components/pp/Led'
import { cn } from '@/lib/utils'

const EJEMPLOS = ['Embrague', 'Empaste', 'Abrir una puerta', 'El kWh de luz', 'Fibra y móvil', 'Castrar a mi perro', 'Pintar un piso', 'Precios en Sevilla', 'embrague 900 €']
const ATAJOS: { t: string; ruta: string; I: typeof Search }[] = [
  { t: 'Subir factura', ruta: 'subir', I: FileUp },
  { t: 'Mapa de precios', ruta: 'mapa', I: MapaIcono },
  { t: 'Índice del mes', ruta: 'indice', I: CalendarDays },
  { t: 'Mis facturas', ruta: 'mis-facturas', I: Receipt },
]
const GRUPOS: Record<Resultado['tipo'], string> = { comprobar: 'Comprobar', trabajo: 'Trabajos', sector: 'Sectores', provincia: 'Provincias', pagina: 'Páginas' }
const conRaton = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches
export const atajoTeclado = () => (typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K')

// El filtro que une las formas como si fueran líquidas (las letras se quedan nítidas encima)
function FiltroLiquido() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="pp-liquido">
        <feGaussianBlur stdDeviation="9" in="SourceGraphic" />
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8" result="gota" />
        <feBlend in="SourceGraphic" in2="gota" />
      </filter>
    </svg>
  )
}

function Icono({ r }: { r: Resultado }) {
  const I = r.tipo === 'comprobar' ? BadgeCheck : r.tipo === 'provincia' ? MapPin : r.tipo === 'pagina' ? FileText : (r.sector && ICONOS_SECTOR[r.sector]) || Search
  return <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-[12px]', r.tipo === 'comprobar' ? 'bg-azul text-white' : 'bg-[#F6F0E6] text-azul')}><I className="h-[18px] w-[18px]" strokeWidth={1.7} /></span>
}

function Panel({ inicial, cerrar }: { inicial: string; cerrar: () => void }) {
  const [q, setQ] = useState(inicial)
  const [activo, setActivo] = useState(0)
  const [encima, setEncima] = useState(false) // ratón sobre la barra: salen los atajos
  const [atajo, setAtajo] = useState<number | null>(null)
  const [ejemplo, setEjemplo] = useState(0)
  const entrada = useRef<HTMLInputElement>(null), lista = useRef<HTMLUListElement>(null)
  const res = useMemo(() => buscar(q), [q])
  const raton = useMemo(conRaton, [])
  useEffect(() => setActivo(0), [q])
  useEffect(() => { entrada.current?.focus() }, [])
  // El texto de ejemplo va cambiando mientras no se escribe nada
  useEffect(() => { if (q) return; const t = setInterval(() => setEjemplo(e => (e + 1) % EJEMPLOS.length), 2400); return () => clearInterval(t) }, [q])
  useEffect(() => { lista.current?.querySelector(`[data-i="${activo}"]`)?.scrollIntoView({ block: 'nearest' }) }, [activo])

  const elegir = (ruta: string) => { cerrar(); setTimeout(() => ir(ruta), 120) }
  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActivo(a => Math.min(a + 1, res.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActivo(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && res[activo]) { e.preventDefault(); elegir(res[activo].ruta) }
  }
  const verAtajos = raton && encima && !q
  const marcador = atajo != null && !q ? ATAJOS[atajo].t : q ? '' : EJEMPLOS[ejemplo]

  return (
    <div className="relative mx-auto w-full max-w-[720px]" onClick={e => e.stopPropagation()}>
      <FiltroLiquido />
      <div className="flex items-start" onMouseEnter={() => setEncima(true)} onMouseLeave={() => { setEncima(false); setAtajo(null) }}
        style={{ filter: res.length ? undefined : 'url(#pp-liquido)' }}>
        {/* La barra, con los resultados debajo */}
        <div className="relative z-10 min-w-0 flex-1 overflow-hidden rounded-[30px] bg-white shadow-[0_24px_60px_-18px_rgba(31,42,72,.45)] ring-1 ring-[#E3D8C6]">
          <div className="flex h-16 items-center gap-3 px-5 sm:h-[68px] sm:px-6">
            <Search className="h-6 w-6 shrink-0 text-azul" strokeWidth={1.6} />
            <div className="relative min-w-0 flex-1">
              {!q && <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center truncate text-[19px] text-[#a89d8b] sm:text-[22px]" aria-hidden>
                <span key={marcador} className="pp-buscar-marcador truncate">{atajo == null && <span className="text-[#c2b7a4]">Busca </span>}{marcador}</span>
              </span>}
              <input ref={entrada} value={q} onChange={e => setQ(e.target.value)} onKeyDown={tecla} aria-label="Buscar trabajos, sectores, provincias o páginas"
                role="combobox" aria-expanded={res.length > 0} aria-controls="pp-buscar-res" aria-activedescendant={res.length ? `pp-r-${activo}` : undefined} autoComplete="off" spellCheck={false}
                className="h-12 w-full bg-transparent text-[19px] text-azul outline-none sm:text-[22px]" />
            </div>
            {q ? <button type="button" onClick={() => { setQ(''); entrada.current?.focus() }} aria-label="Borrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-azul/50 hover:bg-[#F6F0E6] hover:text-azul"><X className="h-4 w-4" /></button>
              : <kbd className="hidden shrink-0 rounded-[8px] bg-[#F6F0E6] px-2 py-1 font-sans text-[12px] text-[#8a7f6e] sm:block">Esc</kbd>}
          </div>

          {q.trim().length >= 2 && <div className="border-t border-[#EFE7DA] bg-[#FCF9F4]">
            {res.length ? <ul ref={lista} id="pp-buscar-res" role="listbox" className="max-h-[min(58vh,480px)] overflow-y-auto overscroll-contain p-2">
              {res.map((r, i) => (
                <li key={r.tipo + r.ruta} role="presentation">
                  {(i === 0 || res[i - 1].tipo !== r.tipo) && <p className="px-3 pb-1 pt-3 text-[12.5px] font-semibold text-[#8a7f6e] first:pt-1">{GRUPOS[r.tipo]}</p>}
                  <button type="button" id={`pp-r-${i}`} data-i={i} role="option" aria-selected={i === activo} onMouseMove={() => setActivo(i)} onClick={() => elegir(r.ruta)}
                    className={cn('pp-buscar-fila flex w-full items-center gap-3 rounded-[16px] px-2.5 py-2 text-left transition-[background-color,box-shadow] duration-150', i === activo && 'bg-white shadow-[0_6px_18px_-8px_rgba(31,42,72,.28)] ring-1 ring-[#EADFCE]')}
                    style={{ ['--i' as string]: Math.min(i, 10) }}>
                    <Icono r={r} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[15.5px] font-semibold text-azul">{r.nombre}</span><span className="block truncate text-[12.5px] text-[#8a7f6e]">{r.detalle}</span></span>
                    {r.precio != null && <span className="shrink-0 text-right"><span className="block text-[11px] text-[#8a7f6e]">lo normal</span><span className="text-[19px] leading-none text-azul" style={LED_FUENTE}>{eur(r.precio)}</span></span>}
                    <ArrowRight className={cn('h-4 w-4 shrink-0 text-azul transition-[opacity,transform] duration-200', i === activo ? 'opacity-100' : '-translate-x-1 opacity-0')} />
                  </button>
                </li>))}
            </ul>
              : <p className="px-6 py-6 text-[14.5px] text-[#5f594d]">No encontramos «{q.trim()}». Prueba con otra palabra o <button type="button" onClick={() => elegir('subir')} className="font-semibold text-azul underline">sube tu factura</button> y será el primer precio.</p>}
            {res.length > 0 && <p className="hidden items-center gap-4 border-t border-[#EFE7DA] px-5 py-2.5 text-[12px] text-[#8a7f6e] sm:flex">
              <span className="inline-flex items-center gap-1.5"><kbd className="rounded bg-white px-1.5 ring-1 ring-[#E3D8C6]">↑</kbd><kbd className="rounded bg-white px-1.5 ring-1 ring-[#E3D8C6]">↓</kbd>moverte</span>
              <span className="inline-flex items-center gap-1.5"><kbd className="grid place-items-center rounded bg-white px-1.5 py-0.5 ring-1 ring-[#E3D8C6]"><CornerDownLeft className="h-3 w-3" /></kbd>abrir</span>
              <span className="ml-auto">Escribe un precio («embrague 900») para comprobarlo</span>
            </p>}
          </div>}
        </div>

        {/* Atajos que salen de la barra (con ratón) */}
        {raton && <div className="flex shrink-0 transition-[width] duration-500 ease-[cubic-bezier(.3,1.25,.5,1)]" style={{ width: verAtajos ? ATAJOS.length * 72 : 0 }}>
          {ATAJOS.map((a, i) => (
            <button key={a.ruta} type="button" tabIndex={verAtajos ? 0 : -1} aria-label={a.t} onMouseEnter={() => setAtajo(i)} onFocus={() => setAtajo(i)} onClick={() => elegir(a.ruta)}
              className="ml-4 mt-1 grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-azul shadow-[0_14px_30px_-14px_rgba(31,42,72,.5)] ring-1 ring-[#E3D8C6] transition-[transform,opacity,background-color] duration-700 ease-[cubic-bezier(.3,1.3,.5,1)] hover:bg-[#F6F0E6]"
              style={{ transform: verAtajos ? 'none' : `translateX(${-(i + 1) * 72}px) scale(.7)`, opacity: verAtajos ? 1 : 0, transitionDelay: verAtajos ? `${i * 55}ms` : `${(ATAJOS.length - i - 1) * 35}ms` }}>
              <a.I className={cn('h-6 w-6 transition-opacity', atajo === i ? 'opacity-100' : 'opacity-45')} strokeWidth={1.5} />
            </button>))}
        </div>}
      </div>

      {/* En el móvil, los atajos van debajo */}
      {!raton && !q && <div className="mt-3 flex flex-wrap gap-2">
        {ATAJOS.map((a, i) => <button key={a.ruta} type="button" onClick={() => elegir(a.ruta)} className="pp-buscar-fila pildora h-11 gap-2 bg-white px-4 text-[14.5px] font-semibold text-azul shadow-sm ring-1 ring-[#E3D8C6]" style={{ ['--i' as string]: i }}><a.I className="h-4 w-4" />{a.t}</button>)}
      </div>}
    </div>
  )
}

// Va montado una vez en la web: escucha ⌘K / Ctrl+K, «/» y el evento pp-buscar
export function Buscador() {
  const [estado, setEstado] = useState<'cerrado' | 'abierto' | 'cerrando'>('cerrado')
  const [inicial, setInicial] = useState('')
  const volverA = useRef<Element | null>(null), actual = useRef(estado)
  actual.current = estado
  const abrir = (t = '') => { if (actual.current === 'abierto') return; volverA.current = document.activeElement; setInicial(t); setEstado('abierto') }
  const cerrar = () => setEstado(e => (e === 'abierto' ? 'cerrando' : e))
  useEffect(() => {
    if (estado !== 'cerrando') return
    const t = setTimeout(() => { setEstado('cerrado'); (volverA.current as HTMLElement | null)?.focus?.({ preventScroll: true }) }, 230)
    return () => clearTimeout(t)
  }, [estado])
  useEffect(() => {
    const ev = (e: Event) => abrir((e as CustomEvent<string>).detail || '')
    const teclas = (e: KeyboardEvent) => {
      const escribiendo = (e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable="true"]')
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (actual.current === 'abierto') cerrar(); else abrir() }
      else if (e.key === '/' && !escribiendo && !e.metaKey && !e.ctrlKey) { e.preventDefault(); abrir() }
      else if (e.key === 'Escape') cerrar()
    }
    addEventListener('pp-buscar', ev); addEventListener('keydown', teclas)
    return () => { removeEventListener('pp-buscar', ev); removeEventListener('keydown', teclas) }
  }, [])
  // Sin scroll detrás mientras está abierto
  useEffect(() => {
    if (estado === 'cerrado') return
    const h = document.documentElement, antes = h.style.overflow
    h.style.overflow = 'hidden'
    return () => { h.style.overflow = antes }
  }, [estado === 'cerrado'])
  if (estado === 'cerrado') return null
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Buscar en Precio Pagado" onClick={cerrar}
      className={cn('fixed inset-0 z-[95] px-3 pt-[max(12px,11vh)] sm:px-6', estado === 'cerrando' ? 'pp-buscar-sale' : 'pp-buscar-entra')}>
      <div className="pp-buscar-velo absolute inset-0 bg-[#1F2A48]/25 backdrop-blur-[6px]" />
      <div className="pp-buscar-caja relative"><Panel inicial={inicial} cerrar={cerrar} /></div>
    </div>,
    document.body,
  )
}

// Barra de buscar «de mentira» para poner en cualquier sitio: al tocarla abre el buscador global
export function BarraBuscar({ texto = 'Busca un trabajo, un sector o una provincia', className, grande, alAbrir }: { texto?: string; className?: string; grande?: boolean; alAbrir?: () => void }) {
  return (
    <button type="button" onClick={() => { alAbrir?.(); abrirBuscadorDesde() }} className={cn('group flex w-full items-center gap-3 rounded-full bg-white text-left text-[#a89d8b] ring-1 ring-[#E3D8C6] transition-[box-shadow,background-color] hover:shadow-[0_10px_26px_-14px_rgba(31,42,72,.45)] hover:ring-azul/30', grande ? 'h-14 px-5 text-[16px]' : 'h-11 px-4 text-[14.5px]', className)}>
      <Search className={cn('shrink-0 text-azul transition-transform group-hover:scale-110', grande ? 'h-5 w-5' : 'h-4 w-4')} />
      <span className="min-w-0 flex-1 truncate">{texto}</span>
      <kbd className="hidden shrink-0 rounded-[7px] bg-[#F6F0E6] px-1.5 py-0.5 font-sans text-[11.5px] text-[#8a7f6e] sm:block">{atajoTeclado()}</kbd>
    </button>
  )
}
const abrirBuscadorDesde = () => dispatchEvent(new CustomEvent('pp-buscar', { detail: '' }))
