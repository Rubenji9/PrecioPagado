// Páginas por provincia: /precios-en (todas), /precios-en/madrid y /precios-en/madrid/dentistas.
// Cada trabajo con el dato más cercano que sea fiable (provincia → comunidad → España), comparado con España,
// las facturas que sube la gente (con el «da para recibir»), preguntas con datos y enlaces a las provincias de al lado.
import { useColor, useTema } from '@/lib/tema'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronRight, ExternalLink, FileUp, MapPin, Search, Receipt, Layers, LockOpen } from 'lucide-react'
import MAPA from '@/data/mapa.json'
import { datosProvincia, datosProvinciaSector, listadoProvincias, rutaProvincia, provinciaDeSlug, preguntasProvincia, textoIndice, textoNivel, rango, eur, pct, MINIMO_LUGAR, type Fila, type DatosProvincia } from '@/lib/provincias'
import { nombreSector, type Punto } from '@/lib/todo'
import { ir, url } from '@/lib/ruta'
import { medir } from '@/lib/medir'
import { ICONOS_SECTOR } from './comun'
import { Cuenta } from './Animados'
import { colorCantidad } from './MapaTodos'
import { DetalleFactura, AvisoAcceso, mesDe } from './Desbloquear'
import { useAcceso, fechaHasta } from '@/lib/acceso'
import { NoEncontrada } from './NoEncontrada'
import { cn } from '@/lib/utils'

type Forma = { c: string; n: string; d: string; x: number; y: number }
const M = MAPA as unknown as { vb: string; prov: Forma[]; limites: string; canarias: string; ceutaMelilla: Forma[] }
const FORMAS = [...M.prov, ...(M.ceutaMelilla ?? [])]
const num = (n: number) => n.toLocaleString('es-ES')
const SITIO = 'https://preciopagado.es'

// Datos estructurados para Google (migas y preguntas), también al navegar dentro de la web
function useJsonLd(datos: object[]) {
  const txt = JSON.stringify(datos)
  useEffect(() => {
    const s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'pp-ld'; s.textContent = txt
    document.getElementById('pp-ld')?.remove(); document.head.appendChild(s)
    return () => s.remove()
  }, [txt])
}
export const ldMigas = (xs: [string, string][]) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: xs.map(([n, h], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `${SITIO}/${h}` })) })
export const ldPreguntas = (qs: { p: string; r: string }[]) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qs.map(q => ({ '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r } })) })

// ---------- Piezas ----------
function Migas({ xs }: { xs: [string, string?][] }) {
  return (
    <nav aria-label="Estás en" className="flex flex-wrap items-center gap-1 text-[13px] text-[#8a7f6e]">
      {xs.map(([t, h], i) => <span key={t} className="flex items-center gap-1">{i > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-50" />}{h !== undefined ? <a href={url(h)} onClick={e => { e.preventDefault(); ir(h) }} className="hover:text-azul hover:underline">{t}</a> : <span className="text-[#4a4538]">{t}</span>}</span>)}
    </nav>
  )
}

// Mapa pequeño: la provincia resaltada con un latido; tocar otra lleva a su página
function MiniMapa({ sel, cuenta, max }: { sel?: string; cuenta: Map<string, number>; max: number }) {
  const [encima, setEncima] = useState<{ n: string; v: number; x: number; y: number } | null>(null)
  const [listo, setListo] = useState(false), col = useColor(), osc = useTema() === 'oscuro'
  useEffect(() => { const id = requestAnimationFrame(() => setListo(true)); return () => cancelAnimationFrame(id) }, [])
  const f = FORMAS.find(x => x.c === sel)
  return (
    <div className="relative" onMouseLeave={() => setEncima(null)}>
      <svg viewBox={M.vb} className="block h-auto w-full select-none" role="img" aria-label={sel ? `Mapa de España con ${f?.n ?? ''} resaltada` : 'Mapa de España por provincias'}>
        {FORMAS.map(x => { const v = cuenta.get(x.c) ?? 0, activa = x.c === sel
          return <path key={x.c} d={x.d} vectorEffect="non-scaling-stroke" className="cursor-pointer transition-[fill,opacity] duration-700"
            style={{ fill: activa ? (osc ? '#B8CAFA' : '#1F2A48') : sel ? (osc ? (listo && v ? '#2A3350' : '#1D2335') : listo ? (v ? '#EADFCB' : '#F4EEE4') : '#F4EEE4') : listo ? colorCantidad(v, max) : col('#F7F2E9'), transitionDelay: sel ? '0ms' : `${Math.round((x.x / 800) * 600)}ms` }}
            stroke="#fff" strokeWidth={activa ? 1.6 : 1}
            onClick={() => { medir('provincia_mapa'); ir(rutaProvincia(x.c)) }}
            onMouseMove={ev => { const b = (ev.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setEncima({ n: x.n, v, x: ev.clientX - b.left, y: ev.clientY - b.top }) }} /> })}
        <path d={M.canarias} fill="none" stroke="#d8cbb3" strokeWidth={1} strokeDasharray="4 5" vectorEffect="non-scaling-stroke" pointerEvents="none" />
        {f && <g pointerEvents="none"><circle cx={f.x} cy={f.y} r={14} fill="none" stroke="#F0A979" strokeWidth={2.5} className="pp-anim origin-center animate-[latido-mapa_2.4s_ease-out_infinite]" style={{ transformBox: 'fill-box' }} /><circle cx={f.x} cy={f.y} r={4.5} fill="#F0A979" /></g>}
      </svg>
      {encima && <div className="pointer-events-none absolute z-10 w-max -translate-x-1/2 -translate-y-[calc(100%+12px)] rounded-[12px] bg-azul px-3 py-2 text-white shadow-[0_14px_30px_-14px_rgba(0,0,0,.6)]" style={{ left: encima.x, top: encima.y }}>
        <p className="text-[13px] font-semibold">{encima.n}</p><p className="text-[12px] text-white/75">{encima.v ? `${num(encima.v)} ${encima.v === 1 ? 'precio' : 'precios'} · ver página` : 'Ver página'}</p>
      </div>}
    </div>
  )
}

function CambiarProvincia({ actual }: { actual?: string }) {
  const l = useMemo(listadoProvincias, [])
  const [q, setQ] = useState(''), [abierto, setAbierto] = useState(false)
  const n = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const r = l.filter(p => p.c !== actual && p.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(n)).slice(0, 7)
  return (
    <div className="relative">
      <label className="flex h-12 items-center gap-2.5 rounded-[16px] bg-white px-4 ring-1 ring-[#E6DCCB] focus-within:ring-2 focus-within:ring-azul">
        <Search className="h-4 w-4 shrink-0 text-[#8a7f6e]" />
        <span className="sr-only">Buscar otra provincia</span>
        <input value={q} onChange={e => { setQ(e.target.value); setAbierto(true) }} onFocus={() => setAbierto(true)} onBlur={() => setTimeout(() => setAbierto(false), 150)}
          onKeyDown={e => { if (e.key === 'Enter' && r[0]) ir(rutaProvincia(r[0].c)) }} placeholder={actual ? 'Ver otra provincia' : 'Busca tu provincia'} className="min-w-0 flex-1 bg-transparent text-[15.5px] outline-none placeholder:text-[#a79c89]" />
      </label>
      {abierto && r.length > 0 && <ul className="absolute inset-x-0 top-full z-30 mt-2 animate-[entra_.25s_cubic-bezier(.16,1,.3,1)_both] overflow-hidden rounded-[16px] bg-white p-1.5 shadow-[0_20px_44px_-20px_rgba(31,42,72,.4)] ring-1 ring-[#E6DCCB]">
        {r.map(p => <li key={p.c}><a href={url(rutaProvincia(p.c))} onClick={e => { e.preventDefault(); ir(rutaProvincia(p.c)) }} className="flex items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 text-[14.5px] hover:bg-[#FBF7F0]"><span>{p.nombre} <span className="text-[12.5px] text-[#a79c89]">{p.nombreCcaa}</span></span><span className="text-[12.5px] tabular-nums text-[#8a7f6e]">{p.total ? num(p.total) : '—'}</span></a></li>)}
      </ul>}
    </div>
  )
}

// El índice frente a España: un marcador que viaja desde el centro (España) hasta la provincia
function Indice({ nombre, i }: { nombre: string; i: { ratio: number; trabajos: number } | null }) {
  const [listo, setListo] = useState(false)
  useEffect(() => { const t = setTimeout(() => setListo(true), 250); return () => clearTimeout(t) }, [])
  if (!i) return (
    <div className="rounded-[22px] bg-white p-5 ring-1 ring-[#EADFCF]">
      <p className="text-[13px] font-medium text-[#8a7f6e]">Frente al resto de España</p>
      <p className="mt-1.5 text-[15.5px] leading-relaxed">Aún no hay bastantes precios de {nombre} para compararla con España (necesitamos {MINIMO_LUGAR} trabajos con al menos {MINIMO_LUGAR} precios cada uno). Mientras, te enseñamos lo normal de la comunidad o de toda España, y lo decimos en cada trabajo.</p>
    </div>
  )
  const p = pct(i.ratio), sube = i.ratio > 1, x = Math.max(-1, Math.min(1, (i.ratio - 1) / 0.3))
  return (
    <div className="rounded-[22px] bg-white p-5 ring-1 ring-[#EADFCF]">
      <p className="text-[13px] font-medium text-[#8a7f6e]">Frente al resto de España</p>
      <p className={cn('mt-1 text-[46px] font-semibold leading-none tracking-tight tabular-nums', p < 3 ? 'text-azul' : sube ? 'text-[#B4552A]' : 'text-[#1F6B48]')}>{p < 3 ? 'Igual' : <>{sube ? '+' : '−'}<Cuenta v={p} />&nbsp;%</>}</p>
      <p className="mt-2 text-[14.5px] leading-snug text-[#4a4538]">{textoIndice(nombre, i)}</p>
      <div className="relative mt-4 h-2 rounded-full bg-[linear-gradient(90deg,#CFE3D3,#F3ECE0_50%,#F2D2BF)]" aria-hidden>
        <span className="absolute left-1/2 top-1/2 h-4 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-[#b3a893]" />
        <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-azul dark:border-[#141824] dark:bg-[#E3E9F9] shadow-[0_4px_12px_-4px_rgba(31,42,72,.6)] transition-[left] duration-[1200ms] ease-[cubic-bezier(.22,1,.36,1)]" style={{ left: `${50 + (listo ? x : 0) * 46}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[11.5px] text-[#a79c89]"><span>Más barato</span><span>España</span><span>Más caro</span></div>
      <p className="mt-2 text-[12px] text-[#a79c89]">Con {i.trabajos} trabajos que tienen al menos {MINIMO_LUGAR} precios en la provincia.</p>
    </div>
  )
}

const NIVEL = { provincia: 'bg-azul text-white', comunidad: 'bg-[#E8DCC6] text-[#4a4538]', espana: 'bg-[#F3ECE0] text-[#8a7f6e]' }
function Diferencia({ r }: { r: number | null }) {
  if (r == null) return <span className="text-[13px] text-[#b3a893]">—</span>
  const p = pct(r)
  if (p < 3) return <span className="inline-flex rounded-full bg-[#F3ECE0] px-2 py-0.5 text-[12px] font-semibold text-[#6b6455]">Igual</span>
  return <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums', r > 1 ? 'bg-[#FBE5D9] text-[#A04620]' : 'bg-[#E3F2EA] text-[#1F6B48]')}>{r > 1 ? '+' : '−'}{p} %</span>
}

function TablaTrabajos({ filas, d, conFiltro = true, inicial = 10 }: { filas: Fila[]; d: DatosProvincia; conFiltro?: boolean; inicial?: number }) {
  const sectores = useMemo(() => [...new Set(filas.map(f => f.sector))], [filas])
  const [filtro, setFiltro] = useState(''), [todos, setTodos] = useState(false)
  const lista = filas.filter(f => !filtro || f.sector === filtro), vis = todos ? lista : lista.slice(0, inicial)
  const propias = lista.filter(f => f.nivel !== 'espana').length
  return (
    <div>
      {conFiltro && sectores.length > 1 && <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="radiogroup" aria-label="Filtrar por sector">
        {['', ...sectores].map(s => { const I = s ? ICONOS_SECTOR[s] : Layers; return (
          <button key={s || 'todos'} role="radio" aria-checked={filtro === s} type="button" onClick={() => { setFiltro(s); setTodos(false) }}
            className={cn('inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium transition-colors', filtro === s ? 'bg-azul text-white' : 'bg-white ring-1 ring-[#E6DCCB] hover:ring-azul/40')}>
            {I && <I className="h-3.5 w-3.5" />}{s ? nombreSector(s) : 'Todos'}</button>) })}
      </div>}
      <div className="mt-3 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#EADFCF]">
        <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_110px_minmax(0,1fr)_20px] gap-4 border-b border-[#F0E8DC] bg-[#FCFAF6] px-5 py-3 text-[12.5px] font-medium text-[#8a7f6e] md:grid"><span>Trabajo</span><span>Lo normal</span><span>Frente a España</span><span>Con qué datos</span><span /></div>
        <ul key={filtro} className="divide-y divide-[#F0E8DC]">
          {vis.map((f, i) => { const I = ICONOS_SECTOR[f.sector]; return (
            <li key={f.sector + f.k} className="animate-[pieza_.45s_cubic-bezier(.22,1,.36,1)_both]" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}>
              <a href={url(`${f.sector}/${f.k}`)} onClick={e => { e.preventDefault(); medir('provincia_trabajo'); ir(`${f.sector}/${f.k}`) }} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3.5 hover:bg-[#FCFAF6] sm:px-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_110px_minmax(0,1fr)_20px]">
                <span className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F6F0E6]">{I && <I className="h-4 w-4" />}</span><span className="min-w-0"><span className="block truncate text-[15px] font-medium group-hover:text-[#b4552a]">{f.nombre}</span>{conFiltro && <span className="block truncate text-[12.5px] text-[#8a7f6e]">{nombreSector(f.sector)}</span>}</span></span>
                <span className="text-right md:text-left"><span className="block text-[15.5px] font-semibold tabular-nums">{f.pocos ? rango(f.lo, f.hi) : eur(f.med)}</span><span className="block text-[12px] text-[#8a7f6e]">{f.pocos ? 'con pocos precios' : `la mitad, ${rango(f.lo, f.hi)}`}</span></span>
                <span className="col-span-2 flex items-center gap-2 md:col-span-1"><Diferencia r={f.ratio} />{f.nacional && f.nivel !== 'espana' && <span className="text-[12px] text-[#a79c89] md:hidden">España: {eur(f.nacional)}</span>}</span>
                <span className="col-span-2 hidden md:col-span-1 md:block"><span className={cn('inline-flex rounded-full px-2 py-0.5 text-[11.5px] font-semibold', NIVEL[f.nivel])}>{f.nivel === 'provincia' ? d.nombre : f.nivel === 'comunidad' ? 'Comunidad' : 'España'}</span><span className="mt-0.5 block text-[12px] text-[#8a7f6e]">{textoNivel(f, d)}</span></span>
                <ChevronRight className="hidden h-4 w-4 text-[#b3a893] transition-transform group-hover:translate-x-0.5 group-hover:text-azul md:block" />
              </a>
            </li>) })}
        </ul>
        {lista.length > inicial && <button type="button" onClick={() => setTodos(v => !v)} aria-expanded={todos} className="flex w-full items-center justify-center gap-1.5 border-t border-[#F0E8DC] py-3.5 text-[14px] font-semibold hover:bg-[#FCFAF6]">{todos ? 'Ver menos' : `Ver los ${lista.length} trabajos`}<ChevronDown className={cn('h-4 w-4 transition-transform duration-300', todos && 'rotate-180')} /></button>}
      </div>
      <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#8a7f6e]">{propias ? `${propias} ${propias === 1 ? 'trabajo tiene' : 'trabajos tienen'} número propio de ${d.nombre} o de su comunidad. ` : ''}Cuando no hay al menos {MINIMO_LUGAR} precios cerca, enseñamos lo normal en España: las tarifas de las cadenas y los estudios nacionales también valen aquí.</p>
    </div>
  )
}

function Preguntas({ qs }: { qs: { p: string; r: string }[] }) {
  const [a, setA] = useState<number | null>(0)
  return (
    <ul className="divide-y divide-[#EADFCF] rounded-[22px] bg-white px-5 ring-1 ring-[#EADFCF] sm:px-6">
      {qs.map((q, i) => <li key={q.p}>
        <button type="button" aria-expanded={a === i} onClick={() => setA(x => x === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15.5px] font-medium">{q.p}<ChevronDown className={cn('h-4 w-4 shrink-0 text-[#8a7f6e] transition-transform duration-300', a === i && 'rotate-180')} /></button>
        <div className={cn('grid transition-[grid-template-rows] duration-300 ease-out', a === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}><div className="overflow-hidden"><p className="pb-4 text-[15px] leading-relaxed text-[#4a4538]">{q.r}</p></div></div>
      </li>)}
    </ul>
  )
}

// Facturas que ha subido la gente de la provincia, con el detalle bloqueado o abierto
function Facturas({ xs, nombre }: { xs: Punto[]; nombre: string }) {
  const a = useAcceso()
  const [todas, setTodas] = useState(false), vis = todas ? xs : xs.slice(0, 6)
  const subir = () => { medir('provincia_subir'); ir('subir') }
  // Sin facturas todavía: una sola tarjeta a todo el ancho
  if (!xs.length) return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-5 rounded-[24px] bg-white p-6 ring-1 ring-[#EADFCF] sm:grid-cols-[64px_minmax(0,1fr)_auto] sm:gap-6 sm:p-8">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-[#F6F0E6]"><Receipt className="h-7 w-7 text-[#b4552a]" /></span>
      <div className="min-w-0">
        <h3 className="text-[19px] font-semibold leading-snug">Aún nadie ha subido una factura de {nombre}</h3>
        <p className="mt-1.5 max-w-[62ch] text-[15px] leading-relaxed text-[#5f594d]">{a.completo ? `Si has pagado algo aquí, súbelo: será la primera factura de ${nombre} y la siguiente persona sabrá si le cobran de más.` : `La tuya sería la primera. Ayuda a quien venga detrás y te abre el detalle de todas las facturas de la comunidad durante un año.`}</p>
        {a.completo && <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#EEF5EF] px-3 py-1.5 text-[13px] text-[#24533b] ring-1 ring-[#CFE3D3]"><LockOpen className="h-3.5 w-3.5" />Tienes acceso completo hasta el {fechaHasta(a.hasta)}</p>}
      </div>
      <button type="button" onClick={subir} className="pildora h-12 w-full gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche sm:w-auto"><FileUp className="h-4 w-4" />Subir una factura de {nombre}</button>
    </div>
  )
  const lista = (dos = false) => (
    <div className="h-full overflow-hidden rounded-[22px] bg-white ring-1 ring-[#EADFCF]">
      <ul className={cn(dos ? 'grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 [&>li]:border-b [&>li]:border-[#F0E8DC] md:[&>li:nth-child(odd)]:border-r' : 'divide-y divide-[#F0E8DC]')}>
        {vis.map((x, i) => { const I = ICONOS_SECTOR[x.sector]; return (
          <li key={i} className="grid grid-cols-[40px_minmax(0,1fr)_auto] gap-3 px-4 py-3.5 sm:px-5">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#EEF5EF] text-[#1F6B48]">{I ? <I className="h-4 w-4" /> : <Receipt className="h-4 w-4" />}</span>
            <span className="min-w-0"><span className="block truncate text-[15px] font-medium">{x.trabajo}</span><DetalleFactura x={x} compacta /></span>
            <span className="text-right text-[16px] font-semibold tabular-nums">{eur(x.p)}</span>
          </li>) })}
      </ul>
      {xs.length > 6 && <button type="button" onClick={() => setTodas(v => !v)} className="flex w-full items-center justify-center gap-1.5 border-t border-[#F0E8DC] py-3 text-[14px] font-semibold hover:bg-[#FCFAF6]">{todas ? 'Ver menos' : `Ver las ${xs.length} facturas`}<ChevronDown className={cn('h-4 w-4 transition-transform', todas && 'rotate-180')} /></button>}
    </div>
  )
  // Con acceso: la lista a todo el ancho y el aviso como una franja encima
  if (a.completo) return <div className="space-y-3"><AvisoAcceso n={xs.length} />{lista(xs.length > 3)}</div>
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-stretch">
      {lista()}
      <AvisoAcceso n={xs.length} donde={nombre} className="h-full" />
    </div>
  )
}

function Seccion({ titulo, sub, children, crema, id }: { titulo: string; sub?: string; children: React.ReactNode; crema?: boolean; id?: string }) {
  return (
    <section id={id} className={cn('scroll-mt-16 border-b border-[#EFE7DA] px-4 py-10 sm:px-6 sm:py-14', crema ? 'bg-[#FCF9F4]' : 'bg-white')}>
      <div className="mx-auto max-w-[1180px]">
        <h2 className="titular text-[28px] sm:text-[36px]">{titulo}</h2>
        {sub && <p className="mt-2 max-w-[70ch] text-[15.5px] leading-relaxed text-[#5f594d]">{sub}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </section>
  )
}

function Llamada({ nombre }: { nombre: string }) {
  return (
    <section className="bg-white px-4 py-12 sm:px-6">
      <div className="mx-auto flex max-w-[1180px] flex-col items-start gap-5 rounded-[28px] bg-[#131a2e] p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-9">
        <div><h2 className="titular text-[26px] sm:text-[32px]">¿Has pagado algo en {nombre}?</h2><p className="mt-2 max-w-[52ch] text-[15.5px] text-white/70">Súbelo y la siguiente persona de {nombre} sabrá si le cobran de más. Tapamos tus datos y nunca publicamos el nombre del negocio.</p></div>
        <button type="button" onClick={() => { medir('provincia_subir'); ir('subir') }} className="pildora h-12 shrink-0 gap-2 bg-melocoton px-6 text-[16px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />Subir mi factura</button>
      </div>
    </section>
  )
}

function Cifras({ xs }: { xs: [number, string][] }) {
  return <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">{xs.map(([v, t], i) => <div key={t} className="animate-[pieza_.5s_cubic-bezier(.22,1,.36,1)_both]" style={{ animationDelay: `${150 + i * 90}ms` }}><dt className="sr-only">{t}</dt><dd className="text-[34px] font-semibold leading-none tracking-tight tabular-nums"><Cuenta v={v} /></dd><dd className="mt-1 text-[13px] text-[#6b6455]">{t}</dd></div>)}</dl>
}

const usaCuenta = () => {
  const l = listadoProvincias()
  return { cuenta: new Map(l.map(p => [p.c, p.total])), max: Math.max(1, ...l.map(p => p.total)) }
}

// ---------- /precios-en/madrid ----------
export function PaginaProvincia({ slug, sector }: { slug: string; sector?: string }) {
  const c = provinciaDeSlug(slug)
  if (!c) return <NoEncontrada />
  return sector ? <ProvinciaSector key={c + sector} c={c} sector={sector} /> : <Provincia key={c} c={c} />
}

function Provincia({ c }: { c: string }) {
  const d = datosProvincia(c)!, { cuenta, max } = useMemo(usaCuenta, [])
  const qs = useMemo(() => preguntasProvincia(d), [d])
  const facturas = d.locales.filter(x => x.com)
  const propios = d.filas.filter(f => f.nivel === 'provincia').length
  useJsonLd([ldMigas([['Precio Pagado', ''], ['Precios por provincia', 'precios-en'], [d.nombre, rutaProvincia(c)]]), ldPreguntas(qs)])
  useEffect(() => { medir('provincia_ver') }, [c])
  return (
    <main>
      <section className="border-b border-[#EFE7DA] bg-[#FBF7F0] px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-10">
        <div className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
          <div>
            <Migas xs={[['Precios por provincia', 'precios-en'], [d.nombreCcaa || d.nombre]]} />
            <h1 className="titular mt-4 text-[42px] leading-[1.02] sm:text-[62px]">Lo que se paga en {d.nombre}</h1>
            <p className="mt-4 max-w-[58ch] text-[17px] leading-relaxed text-[#5f594d]">{d.total ? `${num(d.total)} precios de la provincia, ${d.pagados ? `${num(d.pagados)} pagados de verdad, ` : ''}comparados con lo que se paga en el resto de España.` : `Aún tenemos pocos precios de ${d.nombre}: te enseñamos lo normal de ${d.nombreCcaa || 'la comunidad'} o de toda España, y lo decimos en cada trabajo.`} Más {num(d.nacionales)} tarifas y estudios nacionales que también valen aquí.</p>
            <Cifras xs={[[d.total, `precios de ${d.nombre}`], [propios, 'trabajos con número propio'], [d.pagados, 'pagados de verdad']]} />
            <div className="mt-7 max-w-[420px]"><CambiarProvincia actual={c} /></div>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)]">
            <div className="rounded-[22px] bg-white p-3 ring-1 ring-[#EADFCF]"><MiniMapa sel={c} cuenta={cuenta} max={max} /></div>
            <Indice nombre={d.nombre} i={d.indice} />
          </div>
        </div>
      </section>

      <Seccion titulo={`Cuánto cuesta en ${d.nombre}`} sub="Lo normal de cada trabajo y cómo queda frente a la mediana de España. Toca uno para ver todos sus precios, cada uno con su fuente.">
        <TablaTrabajos filas={d.filas} d={d} />
      </Seccion>

      <Seccion crema titulo={`Facturas de ${d.nombre}`} sub="Lo que han pagado personas de la provincia y han subido a Precio Pagado. Tapamos sus datos y nunca enseñamos el nombre del negocio.">
        <Facturas xs={facturas} nombre={d.nombre} />
      </Seccion>

      <Seccion titulo="Por sector" sub={`Entra en cada sector para ver los precios de ${d.nombre} uno a uno.`}>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {d.sectores.map((s, i) => { const I = ICONOS_SECTOR[s.k], h = s.pagina ? rutaProvincia(c, s.k) : s.k; return (
            <li key={s.k} className="animate-[pieza_.45s_cubic-bezier(.22,1,.36,1)_both]" style={{ animationDelay: `${i * 30}ms` }}>
              <a href={url(h)} onClick={e => { e.preventDefault(); ir(h) }} className={cn('group flex h-full items-center gap-3 rounded-[18px] p-4 ring-1 transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-20px_rgba(31,42,72,.5)]', s.n ? 'bg-white ring-[#EADFCF]' : 'bg-[#FCFAF6] ring-[#F0E8DC]')}>
                <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full', s.n ? 'bg-[#F6F0E6]' : 'bg-[#F3EEE6] text-[#a79c89]')}>{I && <I className="h-5 w-5" />}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{s.nombre}</span><span className="block text-[12.5px] text-[#8a7f6e]">{s.n ? `${num(s.n)} ${s.n === 1 ? 'precio' : 'precios'} en ${d.nombre}` : 'Ver lo normal en España'}</span></span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#b3a893] transition-transform group-hover:translate-x-0.5 group-hover:text-azul" />
              </a>
            </li>) })}
        </ul>
      </Seccion>

      <Seccion crema titulo="Preguntas frecuentes"><Preguntas qs={qs} /></Seccion>

      <Seccion titulo={d.nombreCcaa && d.vecinas.some(v => listadoProvincias().find(p => p.c === v.c)?.ccaa === d.ccaa) ? `Otras provincias de ${d.nombreCcaa} y más` : 'Otras provincias'}>
        <div className="flex flex-wrap gap-2">
          {d.vecinas.map(v => <a key={v.c} href={url(rutaProvincia(v.c))} onClick={e => { e.preventDefault(); ir(rutaProvincia(v.c)) }} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-medium ring-1 ring-[#E6DCCB] hover:ring-azul/40"><MapPin className="h-3.5 w-3.5 text-[#b4552a]" />{v.nombre}{v.n > 0 && <span className="text-[12.5px] tabular-nums text-[#a79c89]">{num(v.n)}</span>}</a>)}
          <a href={url('precios-en')} onClick={e => { e.preventDefault(); ir('precios-en') }} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-azul underline decoration-azul/30 underline-offset-4">Todas las provincias<ArrowRight className="h-4 w-4" /></a>
        </div>
      </Seccion>
      <Llamada nombre={d.nombre} />
    </main>
  )
}

// ---------- /precios-en/madrid/dentistas ----------
function ProvinciaSector({ c, sector }: { c: string; sector: string }) {
  const x = datosProvinciaSector(c, sector)
  const qs = useMemo(() => x ? preguntasProvincia(x.d, sector) : [], [x, sector])
  const { cuenta, max } = useMemo(usaCuenta, [])
  useJsonLd(x ? [ldMigas([['Precio Pagado', ''], ['Precios por provincia', 'precios-en'], [x.d.nombre, rutaProvincia(c)], [x.nombreSector, rutaProvincia(c, sector)]]), ldPreguntas(qs)] : [])
  const [todos, setTodos] = useState(false)
  if (!x) return <NoEncontrada />
  const { d } = x, I = ICONOS_SECTOR[sector]
  const refs = x.locales.filter(p => !p.com), facturas = x.locales.filter(p => p.com), vis = todos ? refs : refs.slice(0, 8)
  const otras = listadoProvincias().filter(p => p.c !== c && datosProvincia(p.c)!.sectores.find(s => s.k === sector)?.n).slice(0, 10)
  return (
    <main>
      <section className="border-b border-[#EFE7DA] bg-[#FBF7F0] px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-10">
        <div className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
          <div>
            <Migas xs={[['Precios por provincia', 'precios-en'], [d.nombre, rutaProvincia(c)], [x.nombreSector]]} />
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-medium ring-1 ring-[#E6DCCB]">{I && <I className="h-4 w-4 text-[#b4552a]" />}{x.nombreSector}</p>
            <h1 className="titular mt-3 text-[40px] leading-[1.02] sm:text-[58px]">{x.nombreSector} en {d.nombre}: lo que se paga</h1>
            <p className="mt-4 max-w-[58ch] text-[17px] leading-relaxed text-[#5f594d]">{x.locales.length ? `${num(x.locales.length)} precios de ${x.ejemplo.toLowerCase()} en ${d.nombre}, cada uno con su fuente, comparados con el resto de España.` : `Aún no hay precios de ${x.nombreSector.toLowerCase()} en ${d.nombre}: te enseñamos lo normal en ${d.nombreCcaa || 'la comunidad'} o en España.`}</p>
            <Cifras xs={[[x.locales.length, `precios en ${d.nombre}`], [x.filas.filter(f => f.nivel === 'provincia').length, 'trabajos con número propio'], [x.pagados, 'pagados de verdad']]} />
            <div className="mt-7 flex flex-wrap gap-2">
              <a href={url(sector)} onClick={e => { e.preventDefault(); ir(sector) }} className="pildora h-11 gap-2 px-5 text-[14.5px] ring-1 ring-[#E1D7C7] hover:ring-azul/50">{x.nombreSector} en toda España<ArrowRight className="h-4 w-4" /></a>
              <a href={url(rutaProvincia(c))} onClick={e => { e.preventDefault(); ir(rutaProvincia(c)) }} className="pildora h-11 gap-2 px-5 text-[14.5px] ring-1 ring-[#E1D7C7] hover:ring-azul/50">Todo {d.nombre}</a>
            </div>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)]">
            <div className="rounded-[22px] bg-white p-3 ring-1 ring-[#EADFCF]"><MiniMapa sel={c} cuenta={cuenta} max={max} /></div>
            <Indice nombre={`${x.nombreSector.toLowerCase()} de ${d.nombre}`} i={x.indice} />
          </div>
        </div>
      </section>

      <Seccion titulo={`Cuánto cuesta cada trabajo`} sub={`Lo normal en ${d.nombre}, o en la comunidad o España cuando aquí aún hay pocos precios.`}>
        <TablaTrabajos filas={x.filas} d={d} conFiltro={false} inicial={14} />
      </Seccion>

      {refs.length > 0 && <Seccion crema titulo="Cada precio, con su fuente" sub="Tarifas publicadas, presupuestos y precios pagados que encontramos en fuentes públicas.">
        <ul className="divide-y divide-[#F0E8DC] rounded-[22px] bg-white ring-1 ring-[#EADFCF]">
          {vis.map((p, i) => (
            <li key={i} className="grid grid-cols-[86px_minmax(0,1fr)] gap-x-3 px-4 py-3.5 sm:px-5">
              <span className="text-[17px] font-semibold tabular-nums">{eur(p.p)}</span>
              <span className="min-w-0"><span className="block text-[14.5px] font-medium leading-snug">{p.d || p.trabajo}</span><span className="mt-0.5 block text-[12.5px] text-[#8a7f6e]">{p.trabajo} · {p.tipo}{p.l ? ` · ${p.l}` : ''}{p.fe ? ` · ${mesDe(p.fe)}` : ''}</span>
                {p.u ? <a href={p.u} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-medium text-azul/80 underline decoration-azul/25 underline-offset-2 hover:text-azul">{p.fu || 'Ver la fuente'}<ExternalLink className="h-3 w-3" /></a> : p.fu ? <span className="mt-1 block text-[12.5px] text-[#6b6455]">{p.fu}</span> : null}</span>
            </li>))}
        </ul>
        {refs.length > 8 && <button type="button" onClick={() => setTodos(v => !v)} className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold underline decoration-azul/25 underline-offset-4">{todos ? 'Ver menos' : `Ver los ${refs.length} precios`}<ChevronDown className={cn('h-4 w-4 transition-transform', todos && 'rotate-180')} /></button>}
      </Seccion>}

      <Seccion crema={!refs.length} titulo={`Facturas de ${x.nombreSector.toLowerCase()} en ${d.nombre}`}>
        <Facturas xs={facturas} nombre={d.nombre} />
      </Seccion>

      <Seccion crema={!!refs.length} titulo="Preguntas frecuentes"><Preguntas qs={qs} /></Seccion>

      {otras.length > 0 && <Seccion titulo={`${x.nombreSector} en otras provincias`}>
        <div className="flex flex-wrap gap-2">{otras.map(p => <a key={p.c} href={url(rutaProvincia(p.c, sector))} onClick={e => { e.preventDefault(); ir(rutaProvincia(p.c, sector)) }} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-medium ring-1 ring-[#E6DCCB] hover:ring-azul/40"><MapPin className="h-3.5 w-3.5 text-[#b4552a]" />{p.nombre}</a>)}</div>
      </Seccion>}
      <Llamada nombre={d.nombre} />
    </main>
  )
}

// ---------- /precios-en ----------
export function ListadoProvincias() {
  const l = useMemo(listadoProvincias, []), { cuenta, max } = useMemo(usaCuenta, [])
  const grupos = useMemo(() => { const g = new Map<string, typeof l>(); for (const p of l) g.set(p.nombreCcaa, [...(g.get(p.nombreCcaa) ?? []), p]); return [...g].sort((a, b) => a[0].localeCompare(b[0], 'es')) }, [l])
  const top = [...l].sort((a, b) => b.total - a.total).slice(0, 5)
  useJsonLd([ldMigas([['Precio Pagado', ''], ['Precios por provincia', 'precios-en']])])
  return (
    <main>
      <section className="border-b border-[#EFE7DA] bg-[#FBF7F0] px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-10">
        <div className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <h1 className="titular text-[42px] leading-[1.02] sm:text-[62px]">Precios por provincia</h1>
            <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed text-[#5f594d]">Lo que paga la gente en cada provincia, comparado con el resto de España. Elige la tuya en el mapa o búscala.</p>
            <div className="mt-6 max-w-[420px]"><CambiarProvincia /></div>
            <p className="mt-6 text-[13px] font-medium text-[#8a7f6e]">Donde más precios hay</p>
            <div className="mt-2 flex flex-wrap gap-2">{top.map(p => <a key={p.c} href={url(rutaProvincia(p.c))} onClick={e => { e.preventDefault(); ir(rutaProvincia(p.c)) }} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-medium ring-1 ring-[#E6DCCB] hover:ring-azul/40">{p.nombre}<span className="text-[12.5px] tabular-nums text-[#a79c89]">{num(p.total)}</span></a>)}</div>
          </div>
          <div className="rounded-[24px] bg-white p-3 ring-1 ring-[#EADFCF]"><MiniMapa cuenta={cuenta} max={max} /></div>
        </div>
      </section>
      <section className="bg-white px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-[1180px] gap-8 sm:columns-2 lg:columns-3">
          {grupos.map(([ccaa, ps]) => (
            <div key={ccaa} className="mb-8 break-inside-avoid">
              <h2 className="text-[13px] font-semibold text-[#8a7f6e]">{ccaa}</h2>
              <ul className="mt-2 divide-y divide-[#F0E8DC] rounded-[18px] bg-white ring-1 ring-[#EADFCF]">
                {ps.map(p => <li key={p.c}><a href={url(rutaProvincia(p.c))} onClick={e => { e.preventDefault(); ir(rutaProvincia(p.c)) }} className="group flex items-center gap-3 px-4 py-3 hover:bg-[#FCFAF6]">
                  <span className="min-w-0 flex-1 truncate text-[15px] font-medium group-hover:text-[#b4552a]">{p.nombre}</span>
                  {p.indice && pct(p.indice.ratio) >= 3 && <Diferencia r={p.indice.ratio} />}
                  <span className={cn('w-12 text-right text-[13px] tabular-nums', p.total ? 'text-[#5f594d]' : 'text-[#c9bfae]')}>{p.total ? num(p.total) : '—'}</span>
                  <ChevronRight className="h-4 w-4 text-[#c9bfae] group-hover:text-azul" />
                </a></li>)}
              </ul>
            </div>))}
        </div>
        <p className="mx-auto mt-2 max-w-[1180px] text-[12.5px] text-[#8a7f6e]">El número es cuántos precios tenemos de cada provincia. La diferencia frente a España sale cuando hay al menos {MINIMO_LUGAR} trabajos con {MINIMO_LUGAR} precios cada uno.</p>
      </section>
      <Llamada nombre="tu provincia" />
    </main>
  )
}
