// Tarjetas de sectores (portada y "Qué hacemos"): todas iguales, rectas y con algo útil antes de entrar:
// cuántos precios hay, cuántos pagados de verdad y lo habitual en sus tres trabajos con más precios.
import { useState } from 'react'
import { ArrowRight, Search, SquarePlus, X } from 'lucide-react'
import { fichas, resumenSector, sectoresConPagina, numero } from '@/lib/catalogo'
import { eur } from '@/lib/datos'
import { ir, url } from '@/lib/ruta'
import { ICONOS_SECTOR } from './comun'
import { LED_FUENTE } from './Led'
import { PideSector } from './PideSector'
import { cn } from '@/lib/utils'

const corto = (f: ReturnType<typeof fichas>[number]) => f.habitual
  ? (f.habitual.pocos && Math.round(f.habitual.lo) !== Math.round(f.habitual.hi) ? `${numero(f.habitual.lo)}–${eur(Math.round(f.habitual.hi))}` : eur(Math.round(f.habitual.med)))
  : `${numero(f.orientativo!.lo)}–${eur(Math.round(f.orientativo!.hi))}`

export function TarjetasSectores({ className, conPedir = true, carrusel }: { className?: string; conPedir?: boolean; carrusel?: boolean }) {
  const lista = sectoresConPagina()
  return (<>
    <ul className={cn('grid gap-3 sm:grid-cols-2 lg:grid-cols-3', carrusel && '-mx-4 flex snap-x snap-mandatory overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0', className)} aria-label="Sectores">
      {lista.map(s => {
        const I = ICONOS_SECTOR[s.k], r = resumenSector(s.k), top = fichas(s.k).slice(0, 3)
        return (
          <li key={s.k} className={cn('group flex flex-col rounded-[22px] bg-white ring-1 ring-[#e6d8c2] transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_40px_-26px_rgba(70,50,20,.5)]', carrusel && 'w-[84%] shrink-0 snap-start sm:w-auto')}>
            <button onClick={() => ir(s.k)} className="flex items-start gap-3 px-5 pb-3 pt-5 text-left">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-suave"><I className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold leading-tight">{s.nombre}</span>
                <span className="text-[13px] text-[#8a7f6e]">{r.total} precios · {r.pagados ? <span className="font-medium text-[#b85d24]">{r.pagados} pagados</span> : 'sin pagados aún'}</span>
              </span>
            </button>
            <ul className="mx-5 border-t border-[#f0e7d9]">
              {top.map(f => (
                <li key={f.k}>
                  <button onClick={() => ir(`${s.k}/${f.k}`)} className="flex w-full items-baseline justify-between gap-3 border-b border-dashed border-[#efe5d5] py-2.5 text-left text-[14.5px] hover:text-[#b85d24]">
                    <span className="min-w-0 truncate">{f.nombre}</span>
                    <span className="shrink-0 whitespace-nowrap text-[16px] tracking-[0.02em]" style={LED_FUENTE}>{corto(f)}{f.porHora ? '/h' : ''}</span>
                  </button>
                </li>))}
            </ul>
            <button onClick={() => ir(s.k)} className="mt-auto flex items-center justify-between px-5 pb-4 pt-3 text-[14px] font-medium text-azul/80 hover:text-azul">
              Ver {r.trabajos} trabajos<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </li>)
      })}
      {conPedir && !carrusel && <li className="sm:col-span-2 lg:col-span-3"><PideSector /></li>}
    </ul>
    {conPedir && carrusel && <PideSector className="mt-4" />}
  </>)
}

// Índice de sectores de la portada: una fila compacta por sector (icono, nombre y cuántos precios hay).
// Pensado para crecer: con muchos sectores aparece un filtro y se muestran los primeros con "Ver todos".
const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function IndiceSectores({ className }: { className?: string }) {
  const lista = sectoresConPagina().map(s => ({ ...s, r: resumenSector(s.k) }))
  const [q, setQ] = useState(''), [todos, setTodos] = useState(false), [pedir, setPedir] = useState(false)
  const filtro = sinTildes(q.trim())
  const xs = filtro ? lista.filter(s => sinTildes(s.nombre).includes(filtro) || fichas(s.k).some(f => sinTildes(f.nombre).includes(filtro))) : lista
  const LIMITE = 12, vis = todos || filtro ? xs : xs.slice(0, LIMITE)
  return (
    <div className={className}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-[24px] font-semibold sm:text-[30px]">Busca por sector</h2>
        {lista.length > 8 && <label className="flex h-10 w-full items-center gap-2 rounded-full bg-white px-4 ring-1 ring-[#e3d6c0] focus-within:ring-2 focus-within:ring-azul sm:w-64">
          <Search className="h-4 w-4 shrink-0 text-[#8a7f6e]" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Filtrar sectores" aria-label="Filtrar sectores" className="min-w-0 flex-1 bg-transparent text-[14.5px] outline-none placeholder:text-[#a89c87]" />
          {q && <button type="button" aria-label="Borrar filtro" onClick={() => setQ('')} className="text-azul/50 hover:text-azul"><X className="h-4 w-4" /></button>}
        </label>}
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" aria-label="Sectores">
        {vis.map((s, i) => { const I = ICONOS_SECTOR[s.k]; return (
          <li key={s.k} className={cn(!todos && !filtro && i >= 8 && 'hidden sm:block')}>
            <a href={url(s.k)} onClick={e => { e.preventDefault(); ir(s.k) }} className="group flex h-full items-center gap-2.5 rounded-[16px] bg-white px-3 py-3 sm:gap-3 ring-1 ring-[#e8dcc8] transition-colors hover:ring-azul/35 sm:px-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-suave sm:h-9 sm:w-9 transition-colors group-hover:bg-melocoton/40"><I className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-3 block text-[14px] font-semibold leading-tight sm:line-clamp-2 sm:text-[15px]">{s.nombre}</span>
                <span className="mt-0.5 block text-[12.5px] text-[#8a7f6e]">{s.r.total} precios</span>
              </span>
              <ArrowRight className="hidden h-4 w-4 shrink-0 text-azul/25 transition-transform group-hover:translate-x-0.5 group-hover:text-azul sm:block" />
            </a>
          </li>) })}
        {filtro && !xs.length && <li className="col-span-full rounded-[16px] bg-white px-4 py-3 text-[14.5px] text-[#6b6455] ring-1 ring-[#e8dcc8]">No tenemos ese sector todavía. Pídelo abajo y lo tendremos en cuenta.</li>}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] font-medium">
        {!filtro && !todos && xs.length > 8 && <button type="button" onClick={() => setTodos(true)} className={cn('inline-flex items-center gap-1 underline decoration-azul/25 underline-offset-4 hover:decoration-azul', xs.length <= LIMITE && 'sm:hidden')}>Ver los {xs.length} sectores<ArrowRight className="h-3.5 w-3.5" /></button>}
        <a href={url('precios')} onClick={e => { e.preventDefault(); ir('precios') }} className="inline-flex items-center gap-1 text-azul/75 underline decoration-azul/20 underline-offset-4 hover:text-azul">Todos los precios<ArrowRight className="h-3.5 w-3.5" /></a>
        <button type="button" aria-expanded={pedir} onClick={() => setPedir(v => !v)} className="inline-flex items-center gap-1.5 text-azul/75 hover:text-azul"><SquarePlus className="h-4 w-4" />¿Falta tu sector?</button>
      </div>
      {(pedir || (filtro && !xs.length)) && <PideSector className="mt-4" />}
    </div>
  )
}
