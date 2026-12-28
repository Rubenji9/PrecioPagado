// Página que no existe (404): un contador de precios que acaba en «404», un ticket que sale de la impresora
// con el sello «No encontrada», sugerencias por si la dirección tenía una errata y un buscador de trabajos.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Search, FileUp, Home, CornerDownLeft } from 'lucide-react'
import { ir, url, rutaActual } from '@/lib/ruta'
import { SECTORES, eur } from '@/lib/datos'
import { fichas } from '@/lib/catalogo'
import { listadoProvincias } from '@/lib/provincias'
import { norm } from '@/lib/municipios'
import { LED_FUENTE } from '@/components/pp/Led'
import { Logo } from '@/components/pp/comun'

type Destino = { ruta: string; nombre: string; detalle: string; claves: string[]; precio?: number }

const sinMovimiento = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Todo lo que se puede visitar: sectores, trabajos y provincias, con las palabras con que se busca cada uno
function destinos(): Destino[] {
  const r: Destino[] = []
  for (const s of SECTORES) {
    r.push({ ruta: s.k, nombre: s.nombre, detalle: 'Sector', claves: [s.k, s.nombre] })
    for (const f of fichas(s.k)) {
      const precio = f.habitual?.med
      r.push({ ruta: `${s.k}/${f.k}`, nombre: f.nombre, detalle: s.nombre, claves: [f.k, f.nombre], precio })
    }
  }
  for (const p of listadoProvincias()) r.push({ ruta: `precios-en/${p.slug}`, nombre: `Precios en ${p.nombre}`, detalle: 'Provincia', claves: [p.slug, p.nombre] })
  return r
}

// Distancia de edición (cuántas letras cambian de una palabra a otra), para las erratas en la dirección
function distancia(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 6) return 99
  let previa = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const fila = [i]
    for (let j = 1; j <= b.length; j++) fila[j] = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    previa = fila
  }
  return previa[b.length]
}
const limpio = (t: string) => norm(t.replace(/[-_/]+/g, ' '))

// «¿Querías decir…?»: lo más parecido a lo último de la dirección
function parecidos(ruta: string, todos: Destino[]): Destino[] {
  const trozos = ruta.split('/').filter(Boolean).map(limpio).filter(t => t.length >= 3)
  if (!trozos.length) return []
  const puntuados = todos.map(d => {
    let mejor = 1
    for (const t of trozos) for (const c of d.claves.map(limpio)) {
      const x = c === t ? 0 : c.includes(t) || t.includes(c) ? 0.15 : distancia(t, c) / Math.max(t.length, c.length)
      if (x < mejor) mejor = x
    }
    // Si el sector de la dirección coincide, el trabajo va primero
    if (d.ruta.includes('/') && trozos.some(t => limpio(d.ruta.split('/')[0]) === t)) mejor -= 0.05
    // Con dirección de dos trozos, lo que se buscaba es lo de dentro, no la portada del sector
    else if (trozos.length > 1 && !d.ruta.includes('/')) mejor += 0.2
    return { d, x: mejor }
  }).filter(p => p.x <= 0.3).sort((a, b) => a.x - b.x)
  const vistos = new Set<string>(), tope = (puntuados[0]?.x ?? 0) + 0.12
  return puntuados.filter(p => p.x <= tope).map(p => p.d).filter(d => !vistos.has(d.ruta) && vistos.add(d.ruta)).slice(0, 3)
}

// Pantalla LED que va pasando precios hasta quedarse en 404
function ContadorLed() {
  const [texto, setTexto] = useState(() => (sinMovimiento() ? '404' : '000'))
  const [fijo, setFijo] = useState(sinMovimiento())
  useEffect(() => {
    if (fijo) return
    const precios = ['85', '1.200', '140', '56', '350', '2.400', '70', '990', '33', '615', '250']
    let n = 0, t = 0
    // Arranca cuando se ha ido la pantalla de carga, a la vez que la impresora
    const html = document.documentElement
    const empezar = () => { t = window.setInterval(paso, 85) }
    const vigia = new MutationObserver(() => { if (!html.classList.contains('cargando')) { vigia.disconnect(); empezar() } })
    if (html.classList.contains('cargando')) vigia.observe(html, { attributes: true, attributeFilter: ['class'] }); else empezar()
    function paso() {
      n++
      if (n < 16) setTexto(precios[n % precios.length])
      else if (n < 22) setTexto(['4__', '4__', '40_', '40_', '404', '404'][n - 16])
      else { setTexto('404'); setFijo(true); clearInterval(t) }
    }
    return () => { vigia.disconnect(); clearInterval(t) }
  }, [])
  return (
    <div className="inline-flex flex-col rounded-[22px] bg-white px-5 py-4 ring-1 ring-[#EADFCE] sm:px-6" aria-hidden>
      <span className="flex items-center gap-2 text-[12.5px] font-medium text-[#8a7f6e]">
        <span className={fijo ? 'h-2 w-2 rounded-full bg-[#D9622B]' : 'h-2 w-2 animate-pulse rounded-full bg-[#4f9a72]'} />
        {fijo ? 'Lo que cuesta esta página' : 'Buscando el precio…'}
      </span>
      <span className="mt-1 flex items-baseline gap-2">
        <span className={'min-w-[3ch] text-[76px] leading-[.9] tabular-nums sm:text-[96px] ' + (fijo ? 'text-[#D9622B] pp-404-fijo' : 'text-azul')} style={LED_FUENTE}>{texto.replace(/_/g, '\u2007')}</span>
        {fijo && <span className="pp-404-aparece text-[15px] font-semibold text-[#D9622B]">no encontrada</span>}
      </span>
    </div>
  )
}

// El ticket que sale de la impresora, con el sello al final
function Ticket({ ruta }: { ruta: string }) {
  const hoy = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const hora = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  const filas: [string, string][] = [['Dirección pedida', `/${ruta}`], ['Facturas revisadas', 'todas'], ['Coincidencias', '0'], ['Precios en esta página', '0']]
  const zigzag = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 16px 100%'
  return (
    <div className="relative mx-auto w-full max-w-[380px]" aria-hidden>
      {/* La impresora */}
      <div className="relative z-10 flex h-14 items-center justify-between rounded-[18px] bg-azul px-5 shadow-[0_14px_30px_-14px_rgba(31,42,72,.6)]">
        <span className="flex items-center gap-2 text-[12px] font-semibold text-white/70"><span className="pp-404-luz h-2 w-2 rounded-full" />Imprimiendo</span>
        <span className="flex gap-1">{[0, 1, 2].map(i => <span key={i} className="h-1.5 w-5 rounded-full bg-white/15" />)}</span>
      </div>
      {/* La ranura y el papel saliendo */}
      <div className="relative mx-4 -mt-2 h-2.5 rounded-b-[6px] bg-noche" />
      <div className="relative mx-4 -mt-1 overflow-hidden px-3 pb-8">
        <div className="pp-404-imprime" style={{ filter: 'drop-shadow(0 14px 22px rgba(31,42,72,.12))' }}>
          <div className="pp-404-golpe relative bg-white px-5 pb-9 pt-5 text-azul" style={{ mask: zigzag, WebkitMask: zigzag }}>
            <div className="flex items-center justify-between border-b border-dashed border-[#DCCFBA] pb-3">
              <span className="flex items-center gap-2 text-azul"><Logo claro={false} texto={0} className="!gap-0" /><b className="text-[15px]">Ticket nº 404</b></span>
              <span className="whitespace-nowrap text-right text-[11.5px] leading-tight text-[#8a7f6e]">{hoy}<br />{hora}</span>
            </div>
            <ul className="space-y-2 py-3.5 text-[13.5px]">
              {filas.map(([a, b]) => (
                <li key={a} className="flex items-baseline gap-2">
                  <span className="shrink-0 text-[#5f594d]">{a}</span>
                  <span className="min-w-[12px] flex-1 translate-y-[-3px] border-b border-dotted border-[#CDBFA8]" />
                  <span className="max-w-[48%] truncate font-semibold tabular-nums">{b}</span>
                </li>))}
            </ul>
            <div className="flex items-baseline justify-between border-t border-dashed border-[#DCCFBA] pt-3">
              <span className="text-[14px] font-semibold">Total a pagar</span>
              <span className="text-[30px] leading-none" style={LED_FUENTE}>0,00 €</span>
            </div>
            <p className="mt-3 text-center text-[12px] text-[#8a7f6e]">Buscar aquí no te cuesta nada. Gracias por comprobar.</p>
            {/* El sello */}
            <span className="pp-404-sello pointer-events-none absolute left-1/2 top-[46%] -ml-[105px] -mt-[30px] grid h-[60px] w-[210px] place-items-center rounded-[12px] border-[3px] border-[#D9622B] text-[19px] font-black uppercase tracking-[.06em] text-[#D9622B] mix-blend-multiply dark:border-[#F2875A] dark:text-[#F2875A] dark:mix-blend-normal">No encontrada</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function NoEncontrada() {
  const ruta = rutaActual().replace(/^\/+|\/+$/g, '')
  const todos = useMemo(destinos, [])
  const quizas = useMemo(() => parecidos(ruta, todos), [ruta, todos])
  const [q, setQ] = useState('')
  const entrada = useRef<HTMLInputElement>(null)
  const resultados = useMemo(() => {
    const t = limpio(q)
    if (t.length < 2) return []
    const palabras = t.split(' ')
    return todos
      .map(d => { const c = limpio(`${d.nombre} ${d.detalle}`); return { d, ok: palabras.every(p => c.includes(p)), pos: c.indexOf(palabras[0]) } })
      .filter(x => x.ok).sort((a, b) => a.pos - b.pos || a.d.nombre.length - b.d.nombre.length).slice(0, 5).map(x => x.d)
  }, [q, todos])
  const [activo, setActivo] = useState(0)
  useEffect(() => setActivo(0), [q])
  const salidas: [typeof Search, string, string][] = [[Search, 'Comprobar un precio', 'comprobar'], [FileUp, 'Subir mi factura', 'subir'], [Home, 'Ir al inicio', '']]

  return (
    <main className="pp-404 bg-suave px-4 pb-24 pt-12 text-azul sm:px-8 sm:pt-20">
      <div className="mx-auto grid max-w-[1040px] grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <ContadorLed />
          <h1 className="display mt-7 text-[36px] leading-[1.02] [text-wrap:balance] sm:text-[50px]">Esta página no existe</h1>
          <p className="mt-4 max-w-lg text-[16.5px] leading-relaxed text-[#5f594d]">Hemos mirado en todas las facturas y no aparece. Puede que el enlace esté mal copiado o que la hayamos movido.</p>
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-4"><Ticket ruta={ruta} /></div>

        <div className="min-w-0">
          {quizas.length > 0 && <div className="pp-404-aparece mb-7">
            <p className="text-[14px] font-semibold text-[#B9562B]">¿Querías decir…?</p>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {quizas.map(d => <li key={d.ruta}><a href={url(d.ruta)} className="pildora h-11 gap-2 bg-white px-4 text-[15px] font-semibold ring-1 ring-[#E3D8C6] hover:bg-[#F6F0E6] hover:ring-azul/30">{d.nombre}<span className="font-normal text-[#8a7f6e]">{d.detalle !== 'Sector' && d.detalle !== 'Provincia' ? d.detalle : ''}</span><ArrowRight className="h-4 w-4" /></a></li>)}
            </ul>
          </div>}

          <form role="search" onSubmit={e => { e.preventDefault(); const d = resultados[activo]; if (d) ir(d.ruta) }} className="max-w-lg">
            <label htmlFor="busca-404" className="text-[14px] font-semibold">Busca lo que querías ver</label>
            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8a7f6e]" />
              <input ref={entrada} id="busca-404" value={q} onChange={e => setQ(e.target.value)} autoComplete="off"
                onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setActivo(a => Math.min(a + 1, resultados.length - 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setActivo(a => Math.max(a - 1, 0)) } }}
                role="combobox" aria-expanded={resultados.length > 0} aria-controls="resultados-404" aria-activedescendant={resultados.length ? `r404-${activo}` : undefined}
                placeholder="Embrague, empaste, abrir una puerta, Sevilla…" className="h-14 w-full rounded-[18px] bg-white pl-12 pr-12 text-[16px] text-azul ring-1 ring-[#E3D8C6] placeholder:text-[#a89d8b] focus:outline-none focus:ring-2 focus:ring-azul/40" />
              {resultados.length > 0 && <CornerDownLeft className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a89d8b]" />}
            </div>
            {resultados.length > 0 && <ul id="resultados-404" role="listbox" className="mt-2 overflow-hidden rounded-[18px] bg-white ring-1 ring-[#E3D8C6]">
              {resultados.map((d, i) => (
                <li key={d.ruta} id={`r404-${i}`} role="option" aria-selected={i === activo}>
                  <a href={url(d.ruta)} onMouseEnter={() => setActivo(i)} className={'pp-404-fila flex items-center justify-between gap-3 px-4 py-3 ' + (i === activo ? 'bg-[#F6F0E6]' : '')} style={{ ['--i' as string]: i }}>
                    <span className="min-w-0"><span className="block truncate text-[15px] font-semibold">{d.nombre}</span><span className="block text-[12.5px] text-[#8a7f6e]">{d.detalle}</span></span>
                    {d.precio != null && <span className="shrink-0 text-right"><span className="block text-[11.5px] text-[#8a7f6e]">lo normal</span><span className="text-[20px] leading-none" style={LED_FUENTE}>{eur(d.precio)}</span></span>}
                  </a>
                </li>))}
            </ul>}
            {q.trim().length >= 2 && !resultados.length && <p className="mt-3 text-[14px] text-[#8a7f6e]">No tenemos ese trabajo todavía. Prueba con otra palabra o <button type="button" onClick={() => ir('subir')} className="font-semibold text-azul underline">sube tu factura</button> y será el primero.</p>}
          </form>

          <ul className="mt-8 flex flex-wrap gap-2">
            {salidas.map(([I, t, h], i) => <li key={t}><button onClick={() => ir(h)} className={'pildora h-12 gap-2 px-5 text-[15px] font-semibold ' + (i === 0 ? 'bg-azul text-white hover:bg-noche' : 'bg-white ring-1 ring-[#E3D8C6] hover:bg-[#F6F0E6]')}><I className="h-4 w-4" />{t}</button></li>)}
          </ul>
        </div>
      </div>
    </main>
  )
}
