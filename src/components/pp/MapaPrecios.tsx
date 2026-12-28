// Mapa de precios (/mapa: todos los precios por provincia; /mapa/talleres/embrague: un trabajo por zonas). Cada zona junta precios de al menos 3 negocios
// distintos: se ve cuánto se paga cerca de ti sin señalar a nadie. Arriba se elige el trabajo y tu municipio;
// el mapa y la ficha de la zona van a la par (misma altura, sin columnas que se queden quietas); debajo, todas las zonas.
import { temaActual, useTema } from '@/lib/tema'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search, MapPin, ShieldCheck, Plus, Minus, RotateCcw, ArrowRight, FileUp, X, Users, Layers, LocateFixed, ExternalLink } from 'lucide-react'
import MAPA from '@/data/mapa.json'
import { trabajosConLugar } from '@/lib/zonas'
import { todos } from '@/lib/todo'
import { preciosPorZona, zonaDeMunicipio, municipios, NIVEL, queEs, MINIMO, type Celda } from '@/lib/zonasPrecios'
import { norm, municipioDe, type Muni } from '@/lib/municipios'
import { MapaTodos, resumenProvincias, colorCantidad } from './MapaTodos'
import { eur, SECTORES } from '@/lib/datos'
import { ccaaDeProvincia, nombreProvincia } from '@/lib/geo'
import { ir, url } from '@/lib/ruta'
import { ICONOS_SECTOR } from './comun'
import { cn } from '@/lib/utils'

type Forma = { c: string; n: string; d: string; x: number; y: number }
const M = MAPA as unknown as { vb: string; prov: Forma[]; limites: string; canarias: string; ceutaMelilla: Forma[] }
const VB = M.vb.split(' ').map(Number) as [number, number, number, number]
const KM = 0.486 // unidades del mapa por km

// Color: verde si se paga menos que en España, melocotón/teja si más; pleno a ±40 %
const mezcla = (a: string, b: string, t: number) => { const h = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const [x, y] = [h(a), h(b)]; return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})` }
const NEUTRO = '#E7D9BF', BARATO = '#2E8B64', CARO = '#D2553A'
// En oscuro el punto medio es un gris azulado y los extremos algo más luminosos
const NEUTRO_OSC = '#3A4256', BARATO_OSC = '#4FB98A', CARO_OSC = '#EE7458'
export const colorRatio = (r: number) => {
  const t = Math.max(-1, Math.min(1, Math.log(r) / Math.log(1.4))), o = temaActual() === 'oscuro'
  return t < 0 ? mezcla(o ? NEUTRO_OSC : NEUTRO, o ? BARATO_OSC : BARATO, Math.pow(-t, 0.75)) : mezcla(o ? NEUTRO_OSC : NEUTRO, o ? CARO_OSC : CARO, Math.pow(t, 0.75))
}
const frente = (r: number) => { const v = Math.round((r - 1) * 100); return Math.abs(v) < 3 ? 'Como en el resto de España' : `${Math.abs(v)} % ${v > 0 ? 'más caro' : 'más barato'} que en España` }

// Zoom animado del mapa (viewBox)
type Caja = [number, number, number, number]
function useVista() {
  const [vb, setVb] = useState<Caja>(VB), act = useRef<Caja>(VB), anim = useRef(0)
  const poner = (v: Caja) => { act.current = v; setVb(v) }
  const ir_ = (dest: Caja) => {
    cancelAnimationFrame(anim.current)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return poner(dest)
    const ini = [...act.current] as Caja, t0 = performance.now()
    const paso = (t: number) => { const k = Math.min(1, (t - t0) / 700), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; poner(ini.map((v, i) => v + (dest[i] - v) * e) as Caja); if (k < 1) anim.current = requestAnimationFrame(paso) }
    anim.current = requestAnimationFrame(paso)
  }
  const centrar = (cx: number, cy: number, w: number) => { const nw = Math.max(VB[2] / 9, Math.min(VB[2], w)), nh = nw * VB[3] / VB[2]; ir_([cx - nw / 2, cy - nh / 2, nw, nh]) }
  const zoom = (f: number) => { const [x, y, w, h] = act.current; centrar(x + w / 2, y + h / 2, w / f) }
  return { vb, centrar, zoom, todo: () => ir_(VB) }
}

type Opcion = ReturnType<typeof trabajosConLugar>[number]
// «Todos los precios»: la primera opción del selector y lo que se ve al entrar en /mapa
const TODOS: Opcion = { sector: 'todos', k: 'todos', nombre: 'Todos los precios', conLugar: 0, total: 0, zonas: new Set<string>(), sectorNombre: 'Todos los sectores', nZonas: 0 }

export function MapaPrecios({ ruta = 'mapa' }: { ruta?: string }) {
  useTema()
  const opciones = useMemo(() => trabajosConLugar(false), [])
  const resumen = useMemo(resumenProvincias, [])
  const [, s0, k0] = ruta.split('/')
  const ini = opciones.find(o => o.sector === s0 && o.k === k0) ?? TODOS
  const [trab, setTrab] = useState(ini)
  const esTodos = trab.sector === 'todos'
  // Si cambia la dirección desde fuera (la barra, un enlace), el mapa la sigue
  useEffect(() => {
    const [, s1, k1] = ruta.split('/'), o = ruta === 'mapa' ? TODOS : opciones.find(x => x.sector === s1 && x.k === k1)
    if (o && (o.sector !== trab.sector || o.k !== trab.k)) setTrab(o)
  }, [ruta]) // eslint-disable-line react-hooks/exhaustive-deps
  const [provSel, setProvSel] = useState<string | null>(null)
  const [datos, setDatos] = useState<Awaited<ReturnType<typeof preciosPorZona>> | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  const [encima, setEncima] = useState<{ c: Celda; x: number; y: number } | null>(null)
  const [aviso, setAviso] = useState('')
  const vista = useVista(), caja = useRef<HTMLDivElement>(null), ficha = useRef<HTMLElement>(null)

  useEffect(() => {
    let vivo = true
    setDatos(null); setSel(null); setProvSel(null); setAviso(''); vista.todo()
    if (trab.sector === 'todos') { if (ruta !== 'mapa') ir('mapa', { arriba: false, reemplazar: true }); return }
    preciosPorZona(trab.sector, trab.k).then(d => { if (vivo) setDatos(d) })
    if (ruta !== `mapa/${trab.sector}/${trab.k}`) ir(`mapa/${trab.sector}/${trab.k}`, { arriba: false, reemplazar: true })
    return () => { vivo = false }
  }, [trab?.sector, trab?.k]) // eslint-disable-line react-hooks/exhaustive-deps

  const celdas = datos?.celdas ?? []
  // Viene del inicio con un municipio escrito: se busca en cuanto están las zonas
  useEffect(() => {
    if (!datos && !esTodos) return
    let m = ''; try { m = sessionStorage.getItem('pp-mapa-municipio') || ''; sessionStorage.removeItem('pp-mapa-municipio') } catch { /* sin almacenamiento */ }
    if (m) buscarMunicipio(m)
  }, [datos, esTodos]) // eslint-disable-line react-hooks/exhaustive-deps
  const elegida = celdas.find(c => c.zona.id === sel) ?? null
  const locales = celdas.filter(c => c.zona.nivel === 'municipio' || c.zona.nivel === 'alrededores')
  const porProv = useMemo(() => {
    // Zonas «resto de la provincia/comunidad»: se pintan sobre la forma de sus provincias
    const m = new Map<string, Celda>()
    for (const c of celdas) {
      if (c.zona.nivel === 'provincia') m.set(c.zona.id.split(':p')[1], c)
      if (c.zona.nivel === 'comunidad') { const cc = c.zona.id.split(':c')[1]; for (const f of M.prov) if (ccaaDeProvincia(f.c) === cc && !m.has(f.c)) m.set(f.c, c) }
    }
    return m
  }, [celdas])
  const elegir = (c: Celda | null, desdeLista = false) => {
    setSel(c?.zona.id ?? null)
    if (!c) return vista.todo()
    if (c.zona.nivel === 'municipio' || c.zona.nivel === 'alrededores') vista.centrar(c.zona.x, c.zona.y, Math.max(90, c.zona.r * KM * 7))
    else if (c.zona.nivel === 'provincia') { const f = M.prov.find(p => p.c === c.zona.id.split(':p')[1]); if (f) vista.centrar(f.x, f.y, 220) }
    else vista.todo()
    if (desdeLista) caja.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    else if (innerWidth < 1024) setTimeout(() => ficha.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350)
  }
  const buscarMunicipio = async (texto: string) => {
    if (esTodos) {
      const m = municipioDe((await municipios()).ix, texto)
      if (!m) return setAviso('No encontramos ese municipio. Prueba con el nombre oficial.')
      const p = resumen.provs.find(x => x.c === m.prov)
      const dePr = nombreProvincia(m.prov), donde = norm(dePr).includes(norm(m.n)) ? `En la provincia de ${dePr}` : `${m.n} está en la provincia de ${dePr}`
      setAviso(p ? `${donde}: ${p.n.toLocaleString('es-ES')} precios. Elige un trabajo para ver cuánto se paga.` : `Aún no hay precios en la provincia de ${dePr}. Tu factura puede ser la primera.`)
      setProvSel(m.prov); vista.centrar(m.x, m.y, 230)
      return
    }
    const r = await zonaDeMunicipio(trab.sector, texto, celdas)
    if (!r) return setAviso('No encontramos ese municipio. Prueba con el nombre oficial.')
    if (!r.celda) return setAviso(`Aún no hay precios de ${trab.nombre.toLowerCase()} cerca de ${r.muni.n}.`)
    setAviso(r.d === 0 ? `${r.muni.n} está en la zona «${r.celda.zona.nombre}».` : r.d > 0 ? `En ${r.muni.n} aún no hay precios. Lo más cercano: «${r.celda.zona.nombre}», a unos ${r.d} km.` : `${r.muni.n} entra en «${r.celda.zona.nombre}».`)
    elegir(r.celda)
  }
  const escala = vista.vb[2] / VB[2]
  const irATrabajo = (sector: string, k: string) => { const o = opciones.find(x => x.sector === sector && x.k === k); if (o) { setTrab(o); scrollTo({ top: 0, behavior: 'smooth' }) } }
  const cifras: [string, string][] = esTodos
    ? [[String(resumen.provs.length), 'provincias'], [resumen.total.toLocaleString('es-ES'), 'precios'], [String(new Set(resumen.provs.flatMap(p => p.sectores.map(x => x[0]))).size), 'sectores']]
    : [[datos ? String(celdas.length) : '—', celdas.length === 1 ? 'zona' : 'zonas'], [datos ? String(datos.total) : '—', 'precios'], [`${MINIMO}+`, 'negocios por zona']]

  return (
    <main className="bg-white">
      {/* Cabecera */}
      <section className="border-b border-[#EFE7DA]">
        <div className="mx-auto max-w-[1320px] px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
          <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="max-w-3xl">
              <h1 className="titular text-[44px] sm:text-[64px]">{esTodos ? 'Dónde se han subido más precios' : 'Lo que se paga cerca de ti'}</h1>
              <p key={String(esTodos)} className="mt-4 max-w-2xl animate-[subtitulo_.6s_cubic-bezier(.22,1,.36,1)_both] text-[17px] leading-relaxed text-[#5f594d]">{esTodos ? 'Todos los precios de todos los sectores, contados por provincia. Elige un trabajo para ver cuánto se paga en cada zona.' : <>Precios reales agrupados por zonas. Cada zona junta precios de al menos {MINIMO} negocios distintos: ves cuánto se paga en tu zona y nadie queda señalado.</>}</p>
            </div>
            <dl className="grid grid-cols-3 gap-3 text-center sm:gap-4">
              {cifras.map(([v, k]) => (
                <div key={k} className="rounded-[18px] bg-[#FBF7F0] px-4 py-3 ring-1 ring-[#EFE6D8] sm:px-6"><dd className="text-[26px] font-semibold tabular-nums tracking-tight">{v}</dd><dt className="text-[12.5px] text-[#8a7f6e]">{k}</dt></div>))}
            </dl>
          </div>
          {/* Qué trabajo y dónde */}
          <div className="mt-8 grid gap-3 rounded-[22px] bg-[#FBF7F0] p-3 ring-1 ring-[#EFE6D8] md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <SelectorTrabajo opciones={opciones} valor={trab} onCambiar={setTrab} />
            <BuscadorMunicipio onElegir={buscarMunicipio} />
          </div>
          {aviso && <p className="mt-3 flex items-center gap-2 text-[14.5px] text-[#4a4538]"><LocateFixed className="h-4 w-4 text-azul" />{aviso}</p>}
        </div>
      </section>

      {esTodos ? <MapaTodos vista={vista} provSel={provSel} setProvSel={setProvSel} onTrabajo={irATrabajo} /> : <>
      {/* Mapa + ficha */}
      <section className="bg-[#FCF9F4]">
        <div ref={caja} className="mx-auto grid max-w-[1320px] scroll-mt-20 grid-cols-[minmax(0,1fr)] items-stretch gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <div className="relative overflow-hidden rounded-[26px] bg-white ring-1 ring-[#EADFCF]">
            <div className="flex items-center justify-between gap-3 border-b border-[#F0E8DC] px-5 py-3.5">
              <p className="min-w-0 truncate text-[14px] font-medium">{trab?.nombre} <span className="font-normal text-[#8a7f6e]">· {trab?.sectorNombre}</span></p>
              <div className="flex shrink-0 gap-1.5">
                {[[Plus, () => vista.zoom(1.8), 'Acercar'], [Minus, () => vista.zoom(1 / 1.8), 'Alejar'], [RotateCcw, () => elegir(null), 'Ver toda España']].map(([I, f, t]) => { const Ic = I as typeof Plus; return <button key={t as string} type="button" onClick={f as () => void} aria-label={t as string} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-[#E6DCCB] hover:bg-[#FBF7F0]"><Ic className="h-4 w-4" /></button> })}
              </div>
            </div>
            <div className="relative" onMouseLeave={() => setEncima(null)}>
              <svg viewBox={vista.vb.join(' ')} className="block h-auto w-full select-none" role="img" aria-label={`Mapa de zonas: ${trab?.nombre}`}>
                <defs>
                  <pattern id="pp-rayas" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#F5EFE4" /><line x1="0" y1="0" x2="0" y2="6" stroke="#ECE3D3" strokeWidth="2" /></pattern>
                </defs>
                {M.prov.map(f => { const c = porProv.get(f.c); return (
                  <path key={f.c} d={f.d} fill={c ? colorRatio(c.ratio) : '#F1EADD'} fillOpacity={c ? (sel && sel !== c.zona.id ? 0.35 : 0.55) : 1} stroke="#fff" strokeWidth={1.1} vectorEffect="non-scaling-stroke"
                    className={c ? 'cursor-pointer' : ''} onClick={() => c && elegir(c)} />) })}
                <path d={M.limites} fill="none" stroke="#fff" strokeWidth={0.6} vectorEffect="non-scaling-stroke" pointerEvents="none" />
                <path d={M.canarias} fill="none" stroke="#d8cbb3" strokeWidth={1} strokeDasharray="4 5" vectorEffect="non-scaling-stroke" pointerEvents="none" />
                {locales.map((c, i) => {
                  const r = Math.max(c.zona.r * KM, 6.5 * escala), activa = sel === c.zona.id, apagada = sel && !activa
                  return (
                    <g key={c.zona.id} className="pp-zona cursor-pointer" style={{ ['--i' as string]: i }} onClick={() => elegir(c)}
                      onMouseMove={ev => { const b = (ev.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setEncima({ c, x: ev.clientX - b.left, y: ev.clientY - b.top }) }}>
                      {activa && <circle cx={c.zona.x} cy={c.zona.y} r={r} fill="none" stroke="#1F2A48" strokeWidth={2} vectorEffect="non-scaling-stroke" className="pp-pulso" />}
                      <circle cx={c.zona.x} cy={c.zona.y} r={r} fill={colorRatio(c.ratio)} fillOpacity={apagada ? 0.35 : 0.9} stroke={activa ? '#1F2A48' : '#fff'} strokeWidth={activa ? 2.5 : 1.5} vectorEffect="non-scaling-stroke" />
                      {r / escala > 11 && <text x={c.zona.x} y={c.zona.y} dy="0.35em" textAnchor="middle" fontSize={11 * escala} fontWeight={700} fill="#fff" pointerEvents="none">{c.n}</text>}
                    </g>)
                })}
              </svg>
              {encima && <div className="pointer-events-none absolute z-10 w-max max-w-[240px] -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-[14px] bg-azul px-3.5 py-2.5 text-white shadow-[0_18px_40px_-18px_rgba(0,0,0,.6)]" style={{ left: encima.x, top: encima.y }}>
                <p className="text-[13.5px] font-semibold">{encima.c.zona.nombre}</p>
                <p className="text-[12.5px] text-white/75">Lo normal: <b className="text-white">{eur(encima.c.med)}</b> · {encima.c.n} {encima.c.n === 1 ? 'precio' : 'precios'}</p>
              </div>}
              {!datos && <div className="absolute inset-0 grid place-items-center bg-white/60 text-[14px] text-[#8a7f6e]">Preparando las zonas…</div>}
              {datos && !celdas.length && <div className="absolute inset-0 grid place-items-center p-6 text-center text-[14.5px] text-[#6b6455]">Aún no hay precios con zona para este trabajo.</div>}
            </div>
            {/* Leyenda */}
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[#F0E8DC] px-5 py-3 text-[12.5px] text-[#6b6455]">
              <span className="flex items-center gap-2 whitespace-nowrap">Más barato<span className="h-2.5 w-14 shrink-0 rounded-full sm:w-24" style={{ background: `linear-gradient(90deg, ${BARATO}, ${NEUTRO}, ${CARO})` }} />Más caro que en España</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#2E8B64]" />Cada zona, al menos {MINIMO} negocios</span>
            </div>
          </div>

          <aside ref={ficha} aria-live="polite" className="scroll-mt-20 rounded-[26px] bg-white ring-1 ring-[#EADFCF]">
            {elegida ? <FichaZona c={elegida} nacional={datos!.nacional} trabajo={trab!} onCerrar={() => elegir(null)} />
              : <Resumen celdas={celdas} nacional={datos?.nacional ?? 0} trabajo={trab?.nombre ?? ''} onElegir={c => elegir(c)} cargando={!datos} />}
          </aside>
        </div>
      </section>

      {/* Todas las zonas */}
      {celdas.length > 0 && <section className="border-y border-[#EFE7DA]">
        <div className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="titular text-[30px] sm:text-[36px]">Todas las zonas</h2>
            <p className="text-[14px] text-[#8a7f6e]">Lo normal en España: <b className="text-azul">{eur(datos!.nacional)}</b> · {datos!.total} precios{datos!.sinZona.length > 0 && ` (${datos!.sinZona.length} sin lugar conocido)`}</p>
          </div>
          <div className="mt-5 overflow-hidden rounded-[22px] ring-1 ring-[#EADFCF]">
            <div className="hidden grid-cols-[minmax(0,1.6fr)_120px_110px_minmax(160px,1fr)_120px] gap-4 bg-[#FCFAF6] px-6 py-3 text-[12.5px] font-medium text-[#8a7f6e] md:grid"><span>Zona</span><span className="text-right">Lo normal</span><span className="text-right">Precios</span><span>Frente a España</span><span /></div>
            <ul className="divide-y divide-[#F0E8DC]">
              {[...celdas].sort((a, b) => a.med - b.med).map(c => (
                <li key={c.zona.id}>
                  <button type="button" onClick={() => elegir(c, true)} className={cn('grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-6 py-3.5 text-left hover:bg-[#FCFAF6] md:grid-cols-[minmax(0,1.6fr)_120px_110px_minmax(160px,1fr)_120px]', sel === c.zona.id && 'bg-[#FBF7F0]')}>
                    <span className="min-w-0"><span className="flex items-center gap-2 text-[15px] font-medium"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colorRatio(c.ratio) }} /><span className="truncate">{c.zona.nombre}</span></span><span className="ml-5 block text-[12.5px] text-[#8a7f6e]">{NIVEL[c.zona.nivel]}</span></span>
                    <span className="text-right"><span className={cn('block text-[16px] font-semibold tabular-nums', c.n < MINIMO && 'text-[#6b6455]')}>{eur(c.med)}</span>{c.n < MINIMO && <span className="block text-[11.5px] text-[#a79c89] md:hidden">{c.n === 1 ? '1 precio' : `${c.n} precios`}, orientativo</span>}</span>
                    <span className="hidden text-right text-[14px] tabular-nums text-[#6b6455] md:block">{c.n}{c.n < MINIMO && <span className="block text-[11.5px] text-[#a79c89]">orientativo</span>}</span>
                    <span className="col-span-2 md:col-span-1"><Comparativa r={c.ratio} /></span>
                    <span className="hidden items-center justify-end gap-1 text-[13.5px] font-medium text-azul md:flex">Ver en el mapa<ArrowRight className="h-3.5 w-3.5" /></span>
                  </button>
                </li>))}
            </ul>
          </div>
          {celdas.some(c => c.n < MINIMO) && <p className="mt-3 text-[13px] text-[#8a7f6e]">Las zonas con menos de {MINIMO} precios de este trabajo salen como orientativas: cada factura nueva las afina.</p>}
        </div>
      </section>}
      </>}

      {/* Cómo hacemos las zonas */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1320px] px-4 py-14 sm:px-6">
          <h2 className="titular max-w-2xl text-[30px] sm:text-[40px]">Saber dónde, sin señalar a nadie</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {[[MapPin, 'Cada factura dice dónde está el negocio', 'Al leer tu factura sabemos en qué municipio está el negocio. Ese dato se queda en nuestro servidor: nunca se publica.'],
              [Users, `Juntamos municipios hasta tener ${MINIMO} negocios`, `Si en tu municipio hay precios de ${MINIMO} negocios o más, es su propia zona. Si no, lo juntamos con los de alrededor, o con el resto de la provincia.`],
              [Layers, 'Solo se publica la zona', 'Todos los precios de una zona llevan el mismo nombre, así que no se puede saber de qué negocio salió cada uno. Ves cuánto se paga cerca de ti, y punto.']].map(([I, t, d], i) => { const Ic = I as typeof MapPin; return (
              <li key={i} className="rounded-[22px] bg-[#FBF7F0] p-6 ring-1 ring-[#EFE6D8]">
                <span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-azul text-[15px] font-bold text-white">{i + 1}</span><Ic className="h-5 w-5 text-[#b4552a]" /></span>
                <h3 className="mt-4 text-[18px] font-semibold leading-snug">{t as string}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">{d as string}</p>
              </li>) })}
          </ol>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => ir('subir')} className="inline-flex h-12 items-center gap-2 rounded-full bg-azul px-6 text-[15px] font-medium text-white hover:bg-noche"><FileUp className="h-4 w-4" />Sube tu factura y suma tu zona</button>
            <span className="text-[14px] text-[#8a7f6e]">Cuantas más facturas, más pequeñas y precisas las zonas.</span>
          </div>
        </div>
      </section>
    </main>
  )
}

export function Comparativa({ r }: { r: number }) {
  const v = Math.max(-60, Math.min(60, Math.round((r - 1) * 100)))
  return (
    <span className="flex items-center gap-3">
      <span className="relative h-2 w-full max-w-[180px] rounded-full bg-[#F1EADD]" aria-hidden>
        <span className="absolute left-1/2 top-[-3px] h-[14px] w-px bg-[#cdbfa6]" />
        <span className="absolute top-0 h-2 rounded-full" style={{ background: colorRatio(r), left: v < 0 ? `${50 + v / 1.2}%` : '50%', width: `${Math.abs(v) / 1.2}%` }} />
      </span>
      <span className={cn('whitespace-nowrap text-[12.5px] font-medium', v < -2 ? 'text-[#1F6B48]' : v > 2 ? 'text-[#B4552A]' : 'text-[#8a7f6e]')}>{Math.abs(v) < 3 ? 'Igual' : `${v > 0 ? '+' : '−'}${Math.abs(v)} %`}</span>
    </span>
  )
}

function FichaZona({ c, nacional, trabajo, onCerrar }: { c: Celda; nacional: number; trabajo: { sector: string; k: string; nombre: string }; onCerrar: () => void }) {
  const lo = Math.min(c.min, nacional) * 0.9, hi = Math.max(c.max, nacional) * 1.05, x = (v: number) => `${((v - lo) / (hi - lo || 1)) * 100}%`
  const ultimos = [...c.puntos].sort((a, b) => (b.fe || '').localeCompare(a.fe || '')).slice(0, 5)
  return (
    <div key={c.zona.id} className="flex h-full animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both] flex-col p-6 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-[#F1EADD] px-3 py-1 text-[12.5px] font-medium">{NIVEL[c.zona.nivel]}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F2EA] px-3 py-1 text-[12.5px] font-medium text-[#1F6B48]"><ShieldCheck className="h-3.5 w-3.5" />{MINIMO}+ negocios</span>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-[#E6DCCB] hover:bg-[#FBF7F0]"><X className="h-4 w-4" /></button>
      </div>
      <h2 className="titular mt-4 text-[30px] sm:text-[34px]">{c.zona.nombre}</h2>
      <p className="mt-1.5 text-[14px] text-[#8a7f6e]">{queEs(c.zona)}</p>
      <div className="mt-6 flex flex-wrap items-end gap-x-5 gap-y-2">
        <div><p className="text-[13px] text-[#8a7f6e]">Lo normal en la zona</p><p className="text-[44px] font-semibold leading-none tracking-tight tabular-nums">{eur(c.med)}</p></div>
        <span className={cn('mb-1 rounded-full px-3 py-1 text-[13px] font-semibold', c.ratio < 0.97 ? 'bg-[#E3F2EA] text-[#1F6B48]' : c.ratio > 1.03 ? 'bg-[#FBE5DB] text-[#9a3d1c]' : 'bg-[#F1EADD] text-[#6b6455]')}>{frente(c.ratio)}</span>
      </div>
      {/* Rango de la zona frente a lo normal en España */}
      {c.n >= 3 ? <><div className="relative mt-7 h-14" aria-hidden>
        <span className="absolute inset-x-0 top-6 h-[5px] rounded-full bg-[#F1EADD]" />
        <span className="absolute top-[18px] h-[13px] rounded-full" style={{ left: x(c.p25), width: `calc(${x(c.p75)} - ${x(c.p25)})`, background: colorRatio(c.ratio), minWidth: 10 }} />
        <span className="absolute top-[14px] h-[21px] w-[3px] -translate-x-1/2 rounded-full bg-azul" style={{ left: x(nacional) }} />
        <span className="absolute top-[38px] -translate-x-1/2 whitespace-nowrap text-[11.5px] text-[#6b6455]" style={{ left: x(nacional) }}>España {eur(nacional)}</span>
        <span className="absolute left-0 top-0 text-[12px] text-[#8a7f6e]">{eur(c.min)}</span><span className="absolute right-0 top-0 text-[12px] text-[#8a7f6e]">{eur(c.max)}</span>
      </div>
      <p className="mt-2 text-[13.5px] text-[#5f594d]">La mitad paga entre <b>{eur(c.p25)}</b> y <b>{eur(c.p75)}</b> · {c.n} precios</p></>
        : <p className="mt-5 rounded-[14px] bg-[#FBF7F0] px-4 py-3 text-[13.5px] text-[#5f594d]">Con {c.n === 1 ? 'un solo precio' : `${c.n} precios`} de este trabajo en la zona. Lo normal en España: <b>{eur(nacional)}</b>. Cada factura nueva lo afina.</p>}
      <h3 className="mt-6 text-[13px] font-medium text-[#8a7f6e]">Últimos precios de la zona</h3>
      <ul className="mt-2 divide-y divide-[#F0E8DC]">
        {ultimos.map((p, i) => (
          <li key={i} className="flex items-baseline justify-between gap-3 py-2.5">
            <span className="min-w-0"><span className="block truncate text-[14px]">{p.d || p.trabajo}</span><span className="block text-[12px] text-[#8a7f6e]">{p.tipo}{p.fe ? ` · ${p.fe.slice(0, 4)}` : ''}{' · '}{p.u ? <a href={p.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 underline decoration-[#8a7f6e]/40 underline-offset-2 hover:text-azul">{p.fu || 'Fuente'}<ExternalLink className="h-3 w-3" /></a> : <span>{p.fu || 'Factura subida a Precio Pagado'}</span>}</span></span>
            <span className="shrink-0 text-[15.5px] font-semibold tabular-nums">{eur(p.p)}</span>
          </li>))}
      </ul>
      <div className="mt-auto flex flex-wrap gap-2 pt-6">
        <button type="button" onClick={() => ir(`${trabajo.sector}/${trabajo.k}`)} className="inline-flex h-11 items-center gap-2 rounded-full bg-azul px-5 text-[14.5px] font-medium text-white hover:bg-noche">Comprobar mi presupuesto<ArrowRight className="h-4 w-4" /></button>
        <button type="button" onClick={() => ir('subir')} className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14.5px] font-medium ring-1 ring-[#E1D7C7] hover:ring-azul/40"><FileUp className="h-4 w-4" />Subir mi factura</button>
      </div>
    </div>
  )
}

function Resumen({ celdas, nacional, trabajo, onElegir, cargando }: { celdas: Celda[]; nacional: number; trabajo: string; onElegir: (c: Celda) => void; cargando: boolean }) {
  const varios = celdas.filter(c => c.n >= 2), pocos = varios.length < 2
  const orden = [...(pocos ? celdas : varios)].sort((a, b) => a.ratio - b.ratio)
  const baratas = orden.slice(0, 3), caras = orden.slice(-3).reverse().filter(c => !baratas.includes(c))
  return (
    <div className="flex h-full flex-col p-6 sm:p-7">
      <p className="text-[13px] text-[#8a7f6e]">{trabajo}</p>
      <h2 className="titular mt-1 text-[30px] sm:text-[34px]">Elige una zona</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-[#5f594d]">Toca un círculo del mapa o escribe tu municipio arriba. {nacional > 0 && <>Lo normal en España es <b className="text-azul">{eur(nacional)}</b>.</>}</p>
      {cargando ? <div className="mt-8 space-y-3">{[0, 1, 2].map(i => <div key={i} className="h-14 animate-pulse rounded-[14px] bg-[#F6F0E6]" />)}</div> : <>
        {[['Donde menos se paga', baratas], ['Donde más se paga', caras]].map(([t, cs]) => (cs as Celda[]).length > 0 && (
          <div key={t as string} className="mt-6">
            <h3 className="text-[13px] font-medium text-[#8a7f6e]">{t as string}{pocos && ' (con pocos precios aún)'}</h3>
            <ul className="mt-2 space-y-2">
              {(cs as Celda[]).map(c => (
                <li key={c.zona.id}><button type="button" onClick={() => onElegir(c)} className="flex w-full items-center justify-between gap-3 rounded-[14px] bg-[#FCFAF6] px-4 py-3 text-left ring-1 ring-[#F0E8DC] hover:ring-azul/30">
                  <span className="flex min-w-0 items-center gap-2.5"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colorRatio(c.ratio) }} /><span className="truncate text-[14.5px] font-medium">{c.zona.nombre}</span></span>
                  <span className="shrink-0 text-right"><span className="block text-[15px] font-semibold tabular-nums">{eur(c.med)}</span><span className={cn('text-[12px]', c.ratio < 1 ? 'text-[#1F6B48]' : 'text-[#B4552A]')}>{frente(c.ratio).replace(' que en España', '')}</span></span>
                </button></li>))}
            </ul>
          </div>))}
      </>}
      <p className="mt-auto flex items-start gap-2 pt-6 text-[13px] leading-relaxed text-[#8a7f6e]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2E8B64]" />No enseñamos negocios ni municipios sueltos: cada zona junta precios de al menos {MINIMO} negocios distintos.</p>
    </div>
  )
}

function SelectorTrabajo({ opciones, valor, onCambiar }: { opciones: Opcion[]; valor?: Opcion; onCambiar: (o: Opcion) => void }) {
  const [abierto, setAbierto] = useState(false), [q, setQ] = useState(''), raiz = useRef<HTMLDivElement>(null)
  useEffect(() => { const f = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) setAbierto(false) }; addEventListener('mousedown', f); return () => removeEventListener('mousedown', f) }, [])
  const filtradas = opciones.filter(o => !q || norm(`${o.nombre} ${o.sectorNombre}`).includes(norm(q)))
  const grupos = SECTORES.map(s => [s, filtradas.filter(o => o.sector === s.k)] as const).filter(([, os]) => os.length)
  const Icono = valor?.sector === 'todos' ? Layers : valor ? ICONOS_SECTOR[valor.sector] : Search
  return (
    <div ref={raiz} className="relative">
      <button type="button" onClick={() => setAbierto(a => !a)} aria-expanded={abierto} className="flex h-14 w-full items-center gap-3 rounded-[16px] bg-white px-4 text-left ring-1 ring-[#E6DCCB] hover:ring-azul/40">
        {Icono && <Icono className="h-5 w-5 shrink-0 text-[#b4552a]" />}
        <span className="min-w-0 flex-1"><span className="block text-[12px] text-[#8a7f6e]">Trabajo</span><span className="block truncate text-[15.5px] font-medium">{valor?.nombre ?? 'Elige un trabajo'}</span></span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform', abierto && 'rotate-180')} />
      </button>
      {abierto && <div className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-[18px] bg-white shadow-[0_30px_70px_-30px_rgba(31,42,72,.45)] ring-1 ring-[#E6DCCB]">
        <div className="flex items-center gap-2 border-b border-[#F0E8DC] px-4"><Search className="h-4 w-4 text-[#8a7f6e]" /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Busca: embrague, empaste, castración…" className="h-12 w-full bg-transparent text-[15px] outline-none" /></div>
        <div className="max-h-[360px] overflow-auto p-2">
          {!q && <button type="button" onClick={() => { onCambiar(TODOS); setAbierto(false) }} className={cn('mb-1 flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[14.5px] hover:bg-[#FBF7F0]', valor?.sector === 'todos' && 'bg-[#F6F0E6] font-medium')}><Layers className="h-4 w-4 text-[#b4552a]" /><span className="min-w-0 flex-1"><span className="block font-medium">Todos los precios</span><span className="block text-[12px] text-[#8a7f6e]">Cuántos hay en cada provincia, de todos los sectores</span></span></button>}
          {grupos.map(([s, os]) => { const I = ICONOS_SECTOR[s.k]; return (
            <div key={s.k} className="py-1">
              <p className="flex items-center gap-2 px-3 py-1.5 text-[12px] font-medium text-[#8a7f6e]">{I && <I className="h-3.5 w-3.5" />}{s.nombre}</p>
              {os.map(o => <button key={o.sector + o.k} type="button" onClick={() => { onCambiar(o); setAbierto(false); setQ('') }} className={cn('flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-[14.5px] hover:bg-[#FBF7F0]', valor?.k === o.k && valor?.sector === o.sector && 'bg-[#F6F0E6] font-medium')}><span className="truncate">{o.nombre}</span><span className="shrink-0 text-[12px] text-[#a79c89]">{o.conLugar}</span></button>)}
            </div>) })}
          {!grupos.length && <p className="px-3 py-6 text-center text-[14px] text-[#8a7f6e]">Nada con ese nombre.</p>}
        </div>
      </div>}
    </div>
  )
}

function BuscadorMunicipio({ onElegir }: { onElegir: (t: string) => void }) {
  const [q, setQ] = useState(''), [ms, setMs] = useState<Muni[]>([]), [abierto, setAbierto] = useState(false)
  useEffect(() => { municipios().then(x => setMs(x.ms)) }, [])
  const sug = useMemo(() => { const k = norm(q); if (k.length < 2) return []; return ms.filter(m => norm(m.n).startsWith(k)).sort((a, b) => a.n.length - b.n.length).slice(0, 6) }, [q, ms])
  const elegir = (m: Muni) => { setQ(m.n); setAbierto(false); onElegir(`${m.n}, ${nombreProvincia(m.prov)}`) }
  return (
    <form className="relative" onSubmit={e => { e.preventDefault(); if (sug[0]) elegir(sug[0]); else if (q.trim()) onElegir(q) }}>
      <label className="flex h-14 items-center gap-3 rounded-[16px] bg-white px-4 ring-1 ring-[#E6DCCB] focus-within:ring-azul/50">
        <MapPin className="h-5 w-5 shrink-0 text-[#b4552a]" />
        <span className="min-w-0 flex-1"><span className="block text-[12px] text-[#8a7f6e]">Tu municipio</span>
          <input value={q} onChange={e => { setQ(e.target.value); setAbierto(true) }} onFocus={() => setAbierto(true)} placeholder="Algete, Getafe, Sevilla…" className="block w-full bg-transparent text-[15.5px] font-medium outline-none placeholder:font-normal placeholder:text-[#b3a790]" /></span>
        <button type="submit" className="h-9 shrink-0 rounded-full bg-azul px-4 text-[13.5px] font-medium text-white hover:bg-noche">Ver mi zona</button>
      </label>
      {abierto && sug.length > 0 && <ul className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-[16px] bg-white p-1.5 shadow-[0_30px_70px_-30px_rgba(31,42,72,.45)] ring-1 ring-[#E6DCCB]">
        {sug.map(m => <li key={m.id}><button type="button" onClick={() => elegir(m)} className="flex w-full items-center justify-between rounded-[12px] px-3 py-2.5 text-left text-[14.5px] hover:bg-[#FBF7F0]"><span>{m.n}</span><span className="text-[12px] text-[#a79c89]">{nombreProvincia(m.prov)}</span></button></li>)}
      </ul>}
    </form>
  )
}

// Mapa pequeño para el inicio: las zonas de un trabajo, sin tocar nada (lleva al mapa grande)
export function MiniMapaZonas({ sector, k, className }: { sector: string; k: string; className?: string }) {
  useTema()
  const [celdas, setCeldas] = useState<Celda[] | null>(null)
  useEffect(() => { let vivo = true; preciosPorZona(sector, k).then(d => { if (vivo) setCeldas(d.celdas) }); return () => { vivo = false } }, [sector, k])
  const porProv = new Map<string, Celda>()
  for (const c of celdas ?? []) if (c.zona.nivel === 'provincia') porProv.set(c.zona.id.split(':p')[1], c)
  return (
    <svg viewBox={M.vb} className={className} role="img" aria-label="Mapa de zonas de precios de España">
      {M.prov.map(f => { const c = porProv.get(f.c); return <path key={f.c} d={f.d} fill={c ? colorRatio(c.ratio) : '#F1EADD'} fillOpacity={c ? 0.55 : 1} stroke="#fff" strokeWidth={1.1} /> })}
      <path d={M.canarias} fill="none" stroke="#d8cbb3" strokeWidth={1} strokeDasharray="4 5" />
      {(celdas ?? []).filter(c => c.zona.nivel === 'municipio' || c.zona.nivel === 'alrededores').map((c, i) => (
        <circle key={c.zona.id} className="pp-zona" style={{ ['--i' as string]: i }} cx={c.zona.x} cy={c.zona.y} r={Math.max(c.zona.r * KM, 10)} fill={colorRatio(c.ratio)} fillOpacity={0.9} stroke="#fff" strokeWidth={2} />))}
    </svg>
  )
}

// Mapa de la portada: primero cuántos precios hay en cada provincia (todo el mapa con color) y después los
// 4 trabajos con más zonas comparables, que van pasando solos (o se eligen) y repintan el mapa con una ola de oeste
// a este. En cada trabajo: provincias y comunidades con zona propia (verde-rojo frente a España), puntos de
// municipios y, en azul suave, donde ya hay precios pero aún no los 3 negocios que hacen falta para comparar.
type Escena = { tipo: 'todos' } | { tipo: 'trabajo'; sector: string; k: string; nombre: string; sectorNombre: string; celdas: Celda[]; conPrecios: Set<string>; zonas: number }
export function MapaPortada({ alElegir }: { alElegir?: (e: { sector: string; k: string } | null) => void }) {
  const tema = useTema(), osc = tema === 'oscuro'
  const resumen = useMemo(() => resumenProvincias(), [])
  const [escenas, setEscenas] = useState<Escena[]>([{ tipo: 'todos' }])
  const [i, setI] = useState(0)
  const [quieto, setQuieto] = useState(false), [fijo, setFijo] = useState(false)
  const [encima, setEncima] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    const candidatos = trabajosConLugar(false).slice(0, 16)
    const lista = todos()
    Promise.all(candidatos.map(async t => {
      const { celdas } = await preciosPorZona(t.sector, t.k)
      const prov = new Set<string>()
      for (const c of celdas) {
        if (c.zona.nivel === 'provincia') prov.add(c.zona.id.split(':p')[1])
        if (c.zona.nivel === 'comunidad') { const cc = c.zona.id.split(':c')[1]; for (const f of M.prov) if (ccaaDeProvincia(f.c) === cc) prov.add(f.c) }
      }
      const locales = celdas.filter(c => c.zona.nivel === 'municipio' || c.zona.nivel === 'alrededores').length
      const conPrecios = new Set(lista.filter(x => x.sector === t.sector && x.k === t.k && x.prov).map(x => x.prov))
      return { tipo: 'trabajo' as const, sector: t.sector, k: t.k, nombre: t.nombre, sectorNombre: t.sectorNombre, celdas, conPrecios, zonas: prov.size + locales * 2 ? prov.size + locales * 2 + conPrecios.size * 0.5 : 0 }
    })).then(xs => {
      if (!vivo) return
      // Los que más zonas pintan, sin repetir sector si se puede
      const orden = xs.filter(x => x.zonas > 0).sort((a, b) => b.zonas - a.zonas)
      const elegidas: typeof orden = [], vistos = new Set<string>()
      for (const x of orden) if (elegidas.length < 4 && !vistos.has(x.sector)) { elegidas.push(x); vistos.add(x.sector) }
      for (const x of orden) if (elegidas.length < 4 && !elegidas.includes(x)) elegidas.push(x)
      setEscenas([{ tipo: 'todos' }, ...elegidas])
    })
    return () => { vivo = false }
  }, [])
  const n = escenas.length
  useEffect(() => {
    if (n < 2 || quieto || fijo || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setI(x => (x + 1) % n), 5200)
    return () => clearTimeout(t)
  }, [i, n, quieto, fijo])
  const e = escenas[i]
  const tr = e.tipo === 'trabajo' ? e : null
  useEffect(() => { alElegir?.(tr ? { sector: tr.sector, k: tr.k } : null) }, [e])
  const pinta = useMemo(() => {
    const m = new Map<string, { c: Celda; propia: boolean }>()
    for (const c of tr?.celdas ?? []) if (c.zona.nivel === 'provincia') m.set(c.zona.id.split(':p')[1], { c, propia: true })
    for (const c of tr?.celdas ?? []) if (c.zona.nivel === 'comunidad') { const cc = c.zona.id.split(':c')[1]; for (const f of M.prov) if (ccaaDeProvincia(f.c) === cc && !m.has(f.c)) m.set(f.c, { c, propia: false }) }
    return m
  }, [e])
  const cuenta = useMemo(() => new Map(resumen.provs.map(p => [p.c, p.n])), [resumen])
  const locales = (tr?.celdas ?? []).filter(c => c.zona.nivel === 'municipio' || c.zona.nivel === 'alrededores')
  const [x0, , w] = M.vb.split(' ').map(Number)
  const base = osc ? '#1D2335' : '#F1EADD', borde = osc ? '#141824' : '#fff', suave = osc ? '#2B3656' : '#DCE3F2'
  const relleno = (c: string): [string, number] => {
    if (!tr) { const k = cuenta.get(c) ?? 0; return [colorCantidad(k, resumen.max), 1] }
    const p = pinta.get(c)
    if (p) return [colorRatio(p.c.ratio), p.propia ? 0.8 : 0.45]
    return tr.conPrecios.has(c) ? [suave, 1] : [base, 1]
  }
  const info = (() => {
    if (!encima) return null
    if (!tr) { const k = cuenta.get(encima) ?? 0; return k ? `${k.toLocaleString('es-ES')} precios con su fuente` : 'Aún sin precios' }
    const p = pinta.get(encima)
    if (p) return `Lo normal: ${eur(p.c.med)} · ${frente(p.c.ratio).toLowerCase()}${p.propia ? '' : ' (zona de la comunidad)'}`
    return tr.conPrecios.has(encima) ? 'Hay precios, aún pocos para comparar' : 'Aún sin precios de este trabajo'
  })()
  const titulo = tr ? tr.nombre : 'Precios con su fuente, por provincia'
  const sub = tr ? `${tr.sectorNombre} · lo normal en cada zona frente a España` : `${resumen.conLugar.toLocaleString('es-ES')} precios en ${resumen.provs.length} provincias`
  const destino = tr ? `mapa/${tr.sector}/${tr.k}` : 'mapa'
  return (
    <div onPointerEnter={() => setQuieto(true)} onPointerLeave={() => { setQuieto(false); setEncima(null) }} onFocus={() => setQuieto(true)} onBlur={() => setQuieto(false)}>
      <div className="flex min-h-[44px] items-start justify-between gap-3">
        <span key={titulo} className="pp-mapa-titulo min-w-0">
          <span className="block truncate text-[15px] font-semibold text-azul">{titulo}</span>
          <span className="block text-[12.5px] text-[#8a7f6e]">{sub}</span>
        </span>
        <a href={url(destino)} onClick={ev => { ev.preventDefault(); ir(destino) }} className="shrink-0 pt-0.5 text-[13px] font-medium text-[#8a7f6e] hover:text-azul">Ver el mapa →</a>
      </div>
      <div className="relative">
        <svg viewBox={M.vb} className="mt-3 h-auto w-full" role="img" aria-label={`Mapa: ${titulo}`}>
          {M.prov.map(f => {
            const [color, op] = relleno(f.c)
            return <path key={f.c} d={f.d} onPointerEnter={() => setEncima(f.c)}
              style={{ fill: color, fillOpacity: op, transition: 'fill .9s ease, fill-opacity .9s ease', transitionDelay: `${Math.round(((f.x - x0) / w) * 520)}ms` }}
              stroke={encima === f.c ? (osc ? '#E3E9F9' : '#1F2A48') : borde} strokeWidth={encima === f.c ? 1.8 : 1.1} />
          })}
          <path d={M.canarias} fill="none" stroke={osc ? '#2A3147' : '#d8cbb3'} strokeWidth={1} strokeDasharray="4 5" />
          <g key={titulo}>
            {locales.map((c, j) => <circle key={c.zona.id} className="pp-zona" style={{ ['--i' as string]: j + 8 }} cx={c.zona.x} cy={c.zona.y} r={Math.max(c.zona.r * KM, 9)} fill={colorRatio(c.ratio)} fillOpacity={0.92} stroke={borde} strokeWidth={2} />)}
          </g>
        </svg>
        {encima && info && <div className="pointer-events-none absolute left-3 top-1 rounded-[12px] bg-white/95 px-3 py-2 text-[12.5px] shadow-[0_10px_24px_-12px_rgba(31,42,72,.45)] ring-1 ring-[#EADFCF]">
          <b className="block text-[13.5px] text-azul">{nombreProvincia(encima)}</b><span className="text-[#5f594d]">{info}</span>
        </div>}
      </div>
      {/* Qué se ve, para elegir; la barrita se llena hasta el siguiente */}
      <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Qué enseña el mapa">
        {escenas.map((x, j) => {
          const I = x.tipo === 'trabajo' ? ICONOS_SECTOR[x.sector] : Layers, si = j === i
          return (
            <button key={x.tipo === 'trabajo' ? x.sector + x.k : 'todos'} type="button" role="tab" aria-selected={si} onClick={() => { setI(j); setFijo(true) }}
              className={cn('relative inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-full px-3 text-[13px] font-medium transition-colors duration-300', si ? 'bg-azul text-white' : 'bg-white text-azul ring-1 ring-[#E3D8C6] hover:bg-[#F6F0E6]')}>
              {I && <I className="h-3.5 w-3.5" />}<span className="max-w-[160px] truncate">{x.tipo === 'trabajo' ? x.nombre : 'Todos los precios'}</span>
              {si && !fijo && n > 1 && <span key={`${i}-${quieto}`} aria-hidden className={cn('pp-mapa-progreso absolute inset-x-0 bottom-0 h-[2px] origin-left bg-melocoton', quieto && '[animation-play-state:paused]')} />}
            </button>)
        })}
      </div>
      <div key={tr ? 'precio' : 'cantidad'} className="pp-mapa-titulo mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-[#6b6455]">
        {tr ? <>
          <span className="inline-flex items-center gap-2">Más barato<span className="h-2.5 w-20 rounded-full bg-[linear-gradient(90deg,#2E8B64,#E7D9BF,#D2553A)]" />Más caro que en España</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: suave }} />Con precios, aún pocos para comparar</span>
        </> : <span className="inline-flex items-center gap-2">Pocos precios<span className="h-2.5 w-24 rounded-full" style={{ background: `linear-gradient(90deg,${colorCantidad(1, 100)},${colorCantidad(10, 100)},${colorCantidad(100, 100)})` }} />Muchos</span>}
      </div>
    </div>
  )
}
