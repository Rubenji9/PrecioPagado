// El mapa de España en grande: cuánto se paga en cada comunidad o provincia.
// Se elige un trabajo de cualquier sector (la ITV oficial es uno más, dentro de Talleres) o se ve cuántos precios hay.
// Se puede filtrar, acercar a una zona, ver cada precio con su fuente y descargar la imagen.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Minus, Plus, RotateCcw, Download, FileUp, ExternalLink, Layers, Info, Search, MousePointer2 } from 'lucide-react'
import MAPA from '@/data/mapa.json'
import { CCAA, nombreProvincia, ccaaDeProvincia } from '@/lib/geo'
import { eur, cuantil } from '@/lib/datos'
import { nombreSector, todos, type Punto } from '@/lib/todo'
import { cargarMunicipios, indice, municipioDe, km, norm, type Muni } from '@/lib/municipios'
import { trabajosConLugar, zonasDeTrabajo, itvDe, itvMedia, coberturaZonas, nombreZona, ITV_NOTA, ITV_TASA, type Nivel, type Celda } from '@/lib/zonas'
import { ir } from '@/lib/ruta'
import { LED_FUENTE } from './Led'
import { ICONOS_SECTOR } from './comun'
import { SECTORES } from '@/lib/datos'
import { cn } from '@/lib/utils'

type Forma = { c: string; n: string; d: string; x: number; y: number }
const M = MAPA as { vb: string; ccaa: Forma[]; prov: Forma[]; ceutaMelilla: Forma[]; limites: string; bordesCcaa: string; costa: string; canarias: string }
const VB = M.vb.split(' ').map(Number) as [number, number, number, number]

type Capa = 'trabajo' | 'itv' | 'cobertura'
const mezcla = (a: string, b: string, t: number) => {
  const h = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))
  const [x, y] = [h(a), h(b)]
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`
}
const NEUTRO = '#EADFCB', BARATO = '#2F7D58', CARO = '#D9622B', SIN = '#F4EEE3'
// Verde si es más barato que la media de España, naranja si es más caro; pleno a ±40 %
const colorRatio = (r: number) => { const t = Math.max(-1, Math.min(1, Math.log(r) / Math.log(1.4))); return t < 0 ? mezcla(NEUTRO, BARATO, Math.pow(-t, 0.8)) : mezcla(NEUTRO, CARO, Math.pow(t, 0.8)) }
const pct = (r: number) => { const v = Math.round((r - 1) * 100); return v === 0 ? 'igual que la media de España' : `${Math.abs(v)} % ${v > 0 ? 'más caro' : 'más barato'} que la media de España` }
const eur2 = (v: number) => `${v.toLocaleString('es-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`

// Zoom del mapa (viewBox): animado con los botones y al elegir una zona; directo con la rueda y al arrastrar.
// Nunca se aleja más que España entera ni deja el centro fuera del mapa.
type Caja = [number, number, number, number]
const MIN_W = VB[2] / 8
const limitar = ([x, y, w]: number[]): Caja => {
  const R = VB[3] / VB[2], nw = Math.min(VB[2], Math.max(MIN_W, w)), nh = nw * R
  if (nw >= VB[2] - 0.5) return [...VB] as Caja
  const cx = Math.min(VB[0] + VB[2], Math.max(VB[0], x + w / 2)), cy = Math.min(VB[1] + VB[3], Math.max(VB[1], y + (w * R) / 2))
  return [cx - nw / 2, cy - nh / 2, nw, nh]
}
function useVista() {
  const [vb, setVbS] = useState<Caja>(VB)
  const actual = useRef<Caja>(VB), anim = useRef(0)
  const poner = (v: Caja) => { actual.current = v; setVbS(v) }
  const ir_ = (dest: Caja) => {
    cancelAnimationFrame(anim.current)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { poner(dest); return }
    const ini = [...actual.current] as Caja, t0 = performance.now()
    const paso = (t: number) => { const k = Math.min(1, (t - t0) / 550), e = 1 - Math.pow(1 - k, 3); poner(ini.map((v, i) => v + (dest[i] - v) * e) as Caja); if (k < 1) anim.current = requestAnimationFrame(paso) }
    anim.current = requestAnimationFrame(paso)
  }
  // Acercar o alejar manteniendo quieto el punto (px, py) del mapa: el que está bajo el ratón
  const zoomEn = (f: number, px: number, py: number) => {
    cancelAnimationFrame(anim.current)
    const [x, y, w, h] = actual.current, nw = Math.min(VB[2], Math.max(MIN_W, w / f)), r = nw / w
    poner(limitar([px - (px - x) * r, py - (py - y) * r, nw, h * r]))
  }
  const zoom = (f: number) => { const [x, y, w, h] = actual.current, nw = Math.min(VB[2], Math.max(MIN_W, w / f)); ir_(limitar([x + (w - nw) / 2, y + (h - nw * (VB[3] / VB[2])) / 2, nw])) }
  const mover = (x: number, y: number) => { const [, , w, h] = actual.current; poner(limitar([x, y, w, h])) }
  const enfocar = (b: DOMRect | SVGRect) => { const pad = Math.max(b.width, b.height) * 0.6 + 20, w = Math.max(b.width + pad, VB[2] / 3.2), h = w * (VB[3] / VB[2]); ir_(limitar([b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w])) }
  return { vb, actual, zoom, zoomEn, mover, enfocar, reset: () => ir_([...VB] as Caja), acercado: vb[2] < VB[2] - 1 }
}

// El trabajo que se enseña de primeras: el que tiene precios comparables en más comunidades
// (lo pagado y las tarifas publicadas, lo mismo que cuenta para "lo habitual")
export const ITV_ID = 'talleres/itv'
export function trabajoInicial() {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('t') : null
  const l = trabajosConLugar(false)
  if (q && (q === ITV_ID || l.some(x => `${x.sector}/${x.k}` === q))) return q
  return l[0] ? `${l[0].sector}/${l[0].k}` : ITV_ID
}

export function MapaEspana() {
  const [capaBase, setCapa] = useState<'trabajo' | 'cobertura'>('trabajo')
  // Se compara por comunidades: con los precios que hay, las provincias quedarían casi todas vacías.
  // Al tocar una comunidad, el panel separa sus precios por provincia.
  const nivel: Nivel = 'ccaa'
  const [todosTipos, setTodosTipos] = useState(false)
  const [comb, setComb] = useState<'g' | 'd'>('g')
  const lista = useMemo(() => trabajosConLugar(todosTipos), [todosTipos])
  const [trabajo, setTrabajo] = useState(trabajoInicial)
  // La ITV no es un precio que pague la gente sino la tarifa oficial de cada comunidad: va con su propia capa
  const capa: Capa = capaBase === 'cobertura' ? 'cobertura' : trabajo === ITV_ID ? 'itv' : 'trabajo'
  const [sectorSel, setSectorSel] = useState(() => trabajo.split('/')[0])
  const [busca, setBusca] = useState('')
  const [sel, setSel] = useState(''), [encima, setEncima] = useState<{ c: string; x: number; y: number } | null>(null)
  // Municipios: se cargan aparte y, con ellos, cada precio con lugar se coloca en su municipio
  const [munis, setMunis] = useState<Muni[]>([])
  useEffect(() => { void cargarMunicipios().then(setMunis) }, [])
  const ix = useMemo(() => indice(munis), [munis])
  const [selMun, setSelMun] = useState(''), [buscaMun, setBuscaMun] = useState('')
  const vista = useVista()
  const svg = useRef<SVGSVGElement>(null), caja = useRef<HTMLDivElement>(null)
  const arrastre = useRef<{ x: number; y: number; vb: number[] } | null>(null)

  const vistaRef = useRef(vista); vistaRef.current = vista
  // Rueda del ratón (o dos dedos en el trackpad): acerca hacia donde apunta el ratón.
  // Con el mapa entero, girar hacia abajo deja bajar la página en vez de quedarse atrapado.
  useEffect(() => {
    const el = caja.current; if (!el) return
    const rueda = (e: WheelEvent) => {
      const s = svg.current, v = vistaRef.current; if (!s) return
      const [x, y, w, h] = v.actual.current
      const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.06 : e.ctrlKey ? 0.01 : 0.0022))
      if (f < 1 && w >= VB[2] - 0.5) return
      e.preventDefault()
      const r = s.getBoundingClientRect()
      v.zoomEn(f, x + ((e.clientX - r.left) / r.width) * w, y + ((e.clientY - r.top) / r.height) * h)
    }
    el.addEventListener('wheel', rueda, { passive: false })
    return () => el.removeEventListener('wheel', rueda)
  }, [])
  const t = trabajo === ITV_ID ? undefined : lista.find(x => `${x.sector}/${x.k}` === trabajo) ?? lista[0]
  const datos = useMemo(() => t ? zonasDeTrabajo(t.sector, t.k, nivel, todosTipos) : null, [t, nivel, todosTipos])
  const cob = useMemo(() => coberturaZonas(nivel), [nivel])
  type MunZona = { m: Muni; puntos: Punto[]; n: number; med: number; min: number; max: number }
  const porMun = useMemo(() => {
    const r = new Map<string, MunZona>()
    if (!ix.size || capa === 'itv') return r
    const ps = capa === 'trabajo' ? [...(datos?.celdas.values() ?? [])].flatMap(c => c.puntos) : todos().filter(x => x.l)
    const g = new Map<string, { m: Muni; puntos: Punto[] }>()
    for (const x of ps) { const m = municipioDe(ix, x.l, x.prov || undefined); if (!m) continue; const e = g.get(m.id) ?? { m, puntos: [] }; e.puntos.push(x); g.set(m.id, e) }
    for (const [id, e] of g) { const v = e.puntos.map(x => x.p); r.set(id, { ...e, n: v.length, med: cuantil(v, 0.5), min: Math.min(...v), max: Math.max(...v) }) }
    return r
  }, [ix, capa, datos])
  const munSel = munis.find(m => m.id === selMun)
  // Lo que hay cerca de un municipio (con precios), del más barato al más caro
  const cerca = (m: Muni, radio = 40): (MunZona & { d: number })[] => { const l = [...porMun.values()].filter(z => z.m.id !== m.id).map(z => ({ ...z, d: km(m, z.m) })).filter(z => z.d <= radio).sort((a, b) => capa === 'cobertura' ? a.d - b.d : a.med - b.med); return l.length || radio > 40 ? l : cerca(m, 90) }
  const elegirMun = (m: Muni) => {
    setSelMun(m.id); setBuscaMun(''); setSel(ccaaDeProvincia(m.prov) ?? '')
    vista.enfocar({ x: m.x - 12, y: m.y - 12, width: 24, height: 24 } as DOMRect)
  }
  const sugeridos = buscaMun.trim().length >= 2 ? munis.filter(m => norm(m.o).includes(norm(buscaMun))).sort((a, b) => Number(!norm(a.o).startsWith(norm(buscaMun))) - Number(!norm(b.o).startsWith(norm(buscaMun))) || (porMun.has(b.id) ? 1 : 0) - (porMun.has(a.id) ? 1 : 0) || a.n.length - b.n.length).slice(0, 7) : []
  const maxCob = Math.max(1, ...[...cob.values()].map(v => v.n))
  const mediaItv = itvMedia(comb)
  const formas = M.ccaa.filter(f => !['18', '19'].includes(f.c))
  const cobProv = useMemo(() => coberturaZonas('prov'), [])
  const pocos = (c: string) => capa === 'trabajo' && (datos?.celdas.get(c)?.n ?? 9) < 3

  // Valor, color y texto de cada zona según la capa
  const valor = (c: string): number | null => {
    if (capa === 'itv') return itvDe(nivel, c)?.[comb] ?? null
    if (capa === 'cobertura') return cob.get(c)?.n ?? null
    return datos?.celdas.get(c)?.med ?? null
  }
  const color = (c: string) => {
    const v = valor(c); if (v == null) return SIN
    if (capa === 'cobertura') return mezcla('#E6D7BE', '#1F2A48', Math.sqrt(v / maxCob))
    return colorRatio(v / (capa === 'itv' ? mediaItv : datos?.nacional || v))
  }
  const etiqueta = (c: string) => { const v = valor(c); if (v == null) return ''; return capa === 'cobertura' ? String(v) : eur(Math.round(v)) }
  const nombreDe = (c: string) => nombreZona(nivel, c)

  // Ranking de zonas con dato
  const ranking = formas.map(f => ({ c: f.c, v: valor(f.c) })).filter((x): x is { c: string; v: number } => x.v != null).sort((a, b) => b.v - a.v)
  const maxR = Math.max(1, ...ranking.map(r => r.v))
  const elegir = (c: string) => {
    setSel(c)
    const p = svg.current?.querySelector<SVGPathElement>(`[data-c="${c}"]`)
    if (p) vista.enfocar(p.getBBox())
  }

  const titulo = capa === 'itv' ? `Cuánto cuesta la ITV de un coche ${comb === 'g' ? 'de gasolina' : 'diésel'}` : capa === 'cobertura' ? 'Cuántos precios tenemos de cada zona' : `${t?.nombre ?? ''}: lo que se paga en cada comunidad`
  // Selector: primero el sector y luego el trabajo; si se escribe, se busca en todos
  const conItv = [...lista, { sector: 'talleres', k: 'itv', nombre: 'ITV (precio oficial)', sectorNombre: nombreSector('talleres'), nZonas: 17, conLugar: 0, total: 0 }]
  const sectoresMapa = SECTORES.filter(s => conItv.some(x => x.sector === s.k))
  const filtrados = busca ? conItv.filter(x => norm(x.nombre + ' ' + x.sectorNombre).includes(norm(busca))) : conItv.filter(x => x.sector === sectorSel)
  const elegirTrabajo = (id: string) => { setTrabajo(id); setCapa('trabajo'); setSel(''); setSelMun(''); vista.reset() }
  const elegirSector = (k: string) => { setSectorSel(k); setBusca(''); const p = conItv.find(x => x.sector === k && `${x.sector}/${x.k}` !== ITV_ID) ?? conItv.find(x => x.sector === k); if (p) elegirTrabajo(`${p.sector}/${p.k}`) }

  // Descargar el mapa como imagen (para redes)
  const descargar = async () => {
    const s = svg.current; if (!s) return
    const copia = s.cloneNode(true) as SVGSVGElement
    copia.setAttribute('viewBox', M.vb); copia.setAttribute('width', '1600'); copia.setAttribute('height', String(Math.round(1600 * VB[3] / VB[2])))
    copia.querySelectorAll('text').forEach(x => { x.setAttribute('font-family', 'Doto, monospace'); x.setAttribute('font-weight', '800'); x.style.fontSize = '19px'; x.style.strokeWidth = '4px' })
    copia.querySelectorAll('[stroke="#1F2A48"]').forEach(x => x.remove())
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copia)], { type: 'image/svg+xml' }))
    const img = new Image(); img.src = url; await img.decode().catch(() => {})
    const W = 1800, H = 1640, cv = document.createElement('canvas'); cv.width = W; cv.height = H
    const g = cv.getContext('2d')!
    g.fillStyle = '#F6F0E6'; g.fillRect(0, 0, W, H)
    g.fillStyle = '#1F2A48'; g.font = '800 64px Archivo, sans-serif'; g.fillText(titulo.length > 46 ? titulo.slice(0, 45) + '…' : titulo, 90, 140)
    g.font = '400 30px Geist, sans-serif'; g.fillStyle = '#6b6455'
    g.fillText(capa === 'itv' ? 'Precio final con impuestos y tasa de Tráfico' : capa === 'cobertura' ? 'Precios con lugar, de todos los sectores' : 'Mediana de lo que se paga, comparada con la media de España', 90, 196)
    g.drawImage(img, 100, 250, 1600, 1600 * VB[3] / VB[2])
    // Leyenda y fuente
    const ly = H - 175, grad = g.createLinearGradient(90, 0, 450, 0)
    if (capa === 'cobertura') { grad.addColorStop(0, '#E6D7BE'); grad.addColorStop(1, '#1F2A48') } else { grad.addColorStop(0, BARATO); grad.addColorStop(0.5, NEUTRO); grad.addColorStop(1, CARO) }
    g.fillStyle = grad; g.fillRect(90, ly, 360, 18)
    g.fillStyle = '#6b6455'; g.font = '400 24px Geist, sans-serif'
    g.fillText(capa === 'cobertura' ? 'Menos precios — más precios' : `Más barato — más caro que la media${capa === 'itv' ? ` (${eur2(Math.round(mediaItv * 100) / 100)})` : datos?.nacional ? ` (${eur(Math.round(datos.nacional))})` : ''}`, 470, ly + 17)
    if (capa === 'itv') g.fillText('Precio final con IVA y tasa de Tráfico. Fuentes: AECA-ITV (RACE) y FACUA 2026.', 90, ly + 60)
    g.fillStyle = '#1F2A48'; g.font = '600 30px Geist, sans-serif'; g.fillText('Precio Pagado · ¿Te están cobrando de más?', 90, H - 50)
    URL.revokeObjectURL(url)
    const a = document.createElement('a'); a.download = `precio-pagado-mapa-${capa}.png`; a.href = cv.toDataURL('image/png'); a.click()
  }

  // Arrastrar para mover cuando está acercado
  const abajo = (e: React.PointerEvent) => { if (!vista.acercado) return; arrastre.current = { x: e.clientX, y: e.clientY, vb: [...vista.actual.current] } }
  const mover = (e: React.PointerEvent) => {
    const r = caja.current?.getBoundingClientRect()
    if (arrastre.current && r) {
      const k = a_w() / r.width, a = arrastre.current
      vista.mover(a.vb[0] - (e.clientX - a.x) * k, a.vb[1] - (e.clientY - a.y) * k)
    }
  }
  const a_w = () => vista.actual.current[2]
  const arriba = () => { arrastre.current = null }

  const selCelda: Celda | undefined = capa === 'trabajo' && sel ? datos?.celdas.get(sel) : undefined
  const chip = (activo: boolean) => cn('inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors', activo ? 'bg-azul text-white' : 'bg-white text-azul ring-1 ring-[#e3d6c0] hover:ring-azul/40')

  return (
    <main className="bg-[#F6F0E6] text-azul">
      <div className="mx-auto max-w-[1400px] px-4 pb-20 pt-8 sm:px-8">
        <button onClick={() => ir('')} className="inline-flex items-center gap-1.5 text-[14px] text-azul/60 hover:text-azul"><ArrowLeft className="h-4 w-4" />Inicio</button>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="display text-[38px] leading-[1] sm:text-[60px]">Dónde se paga más</h1>
            <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">El mismo trabajo no cuesta lo mismo en toda España. Elige qué quieres ver, toca una zona y verás cada precio con su fuente.</p>
          </div>
          <button onClick={descargar} className="pildora h-11 gap-2 px-5 text-[14.5px] ring-1 ring-azul/20 hover:bg-white"><Download className="h-4 w-4" />Descargar imagen</button>
        </div>

        {/* Filtros: qué sector y qué trabajo (o cuántos precios hay en cada zona) */}
        <div className="mt-7 flex flex-col gap-3">
          <div role="radiogroup" aria-label="Sector" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {sectoresMapa.map(s => { const I = ICONOS_SECTOR[s.k]; const a = capaBase === 'trabajo' && !busca && sectorSel === s.k; return (
              <button key={s.k} role="radio" aria-checked={a} onClick={() => elegirSector(s.k)} className={chip(a)}>{I && <I className="h-4 w-4" />}{s.nombre}</button>) })}
            <span className="mx-1 w-px shrink-0 bg-azul/15" />
            <button role="radio" aria-checked={capa === 'cobertura'} onClick={() => { setCapa('cobertura'); setSel('') }} className={chip(capa === 'cobertura')}><Layers className="h-4 w-4" />Cuántos precios hay</button>
          </div>
          {capa !== 'cobertura' && <div className="flex flex-col gap-3 rounded-[20px] bg-white p-3 ring-1 ring-[#e3d6c0] sm:flex-row sm:items-center">
            <label className="relative min-w-0 sm:w-[260px]">
              <span className="sr-only">Buscar un trabajo de cualquier sector</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-azul/50" />
              <input value={busca} onChange={e => { setBusca(e.target.value); const f = conItv.filter(x => norm(x.nombre + ' ' + x.sectorNombre).includes(norm(e.target.value))); if (e.target.value && f[0]) { elegirTrabajo(`${f[0].sector}/${f[0].k}`); setSectorSel(f[0].sector) } }} placeholder="Buscar: embrague, empaste, caldera…" className="h-11 w-full rounded-[14px] bg-suave pl-10 pr-3 text-[15px] outline-none focus:ring-2 focus:ring-azul" />
            </label>
            <select aria-label="Trabajo" value={trabajo} onChange={e => { elegirTrabajo(e.target.value); setSectorSel(e.target.value.split('/')[0]) }} className="h-11 min-w-0 flex-1 rounded-[14px] bg-suave px-3 text-[15px] font-medium outline-none focus:ring-2 focus:ring-azul">
              {!filtrados.some(x => `${x.sector}/${x.k}` === trabajo) && <option value={trabajo}>{trabajo === ITV_ID ? 'ITV (precio oficial)' : t?.nombre}</option>}
              {filtrados.map(x => <option key={`${x.sector}/${x.k}`} value={`${x.sector}/${x.k}`}>{x.nombre}{busca ? ` · ${x.sectorNombre}` : ''} ({x.nZonas} {x.nZonas === 1 ? 'comunidad' : 'comunidades'})</option>)}
            </select>
            {capa === 'itv' ? <div role="radiogroup" aria-label="Combustible" className="flex shrink-0 gap-1 self-start rounded-full bg-suave p-1 sm:self-auto">
              {(['g', 'd'] as const).map(x => <button key={x} role="radio" aria-checked={comb === x} onClick={() => setComb(x)} className={cn('h-9 rounded-full px-3.5 text-[13.5px] font-medium', comb === x ? 'bg-azul text-white' : 'hover:bg-white')}>{x === 'g' ? 'Gasolina' : 'Diésel'}</button>)}
            </div> : <label className="flex shrink-0 cursor-pointer items-center gap-2 px-1 text-[13.5px] text-[#5f594d]"><input type="checkbox" checked={todosTipos} onChange={e => setTodosTipos(e.target.checked)} className="h-4 w-4 accent-azul" />Incluir también seguros, guías y estudios</label>}
          </div>}
        </div>

        {capa === 'trabajo' && datos && <p className="mt-3 flex items-start gap-2 rounded-[14px] bg-melocoton/20 px-4 py-2.5 text-[14px] leading-snug text-[#7a4520]"><Info className="mt-0.5 h-4 w-4 shrink-0" />De los {datos.total} precios de {t?.nombre.toLowerCase()}, {datos.conLugar} dicen dónde son. Cada factura que subes rellena el mapa.</p>}

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* El mapa */}
          <section aria-label={titulo} className="relative overflow-hidden rounded-[28px] bg-white ring-1 ring-[#e3d6c0]">
            <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6">
              <h2 className="text-[18px] font-semibold leading-snug sm:text-[21px]">{titulo}</h2>
              <div className="flex shrink-0 gap-1.5">
                <button onClick={() => vista.zoom(1.6)} aria-label="Acercar" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-azul/15 hover:bg-suave"><Plus className="h-4 w-4" /></button>
                <button onClick={() => vista.zoom(1 / 1.6)} aria-label="Alejar" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-azul/15 hover:bg-suave"><Minus className="h-4 w-4" /></button>
                {vista.acercado && <button onClick={() => { vista.reset(); setSel('') }} aria-label="Ver toda España" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-azul/15 hover:bg-suave"><RotateCcw className="h-4 w-4" /></button>}
              </div>
            </div>
            <div ref={caja} className={cn('relative touch-pan-y select-none px-2 pb-2 sm:px-6', vista.acercado && 'cursor-grab active:cursor-grabbing')} onPointerDown={abajo} onPointerMove={mover} onPointerUp={arriba} onPointerLeave={() => { arriba(); setEncima(null) }}>
              <svg ref={svg} viewBox={vista.vb.join(' ')} className="h-auto w-full" role="img" aria-label={`Mapa: ${titulo}`}>
                <defs>
                  <pattern id="rayas" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill={SIN} /><line x1="0" y1="0" x2="0" y2="6" stroke="#e6dccb" strokeWidth="2" /></pattern>
                  <filter id="sombra" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#1F2A48" floodOpacity=".12" /></filter>
                </defs>
                <g filter="url(#sombra)">
                  {formas.map(f => { const v = valor(f.c); return (
                    <path key={f.c} data-c={f.c} d={f.d} fill={v == null ? 'url(#rayas)' : color(f.c)} fillOpacity={v != null && pocos(f.c) ? 0.5 : 1} stroke="#fff" strokeWidth={1.3} strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                      className="cursor-pointer outline-none transition-[fill,opacity] duration-500 hover:opacity-90" tabIndex={0} role="button"
                      aria-label={`${nombreDe(f.c)}: ${v == null ? 'sin datos' : capa === 'cobertura' ? `${v} precios` : eur2(v)}`}
                      onClick={() => elegir(f.c)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(f.c) } }}
                      onPointerMove={e => { const r = caja.current!.getBoundingClientRect(); setEncima({ c: f.c, x: e.clientX - r.left, y: e.clientY - r.top }) }} />) })}
                </g>
                                {/* Límites de provincia: apenas se ven con España entera y se marcan más al acercar */}
                <path d={M.limites} fill="none" stroke="#fff" strokeWidth={vista.vb[2] < VB[2] * 0.6 ? 0.9 : 0.5} opacity={vista.vb[2] < VB[2] * 0.6 ? 0.85 : 0.5} vectorEffect="non-scaling-stroke" pointerEvents="none" />
                <path d={M.canarias} fill="none" stroke="#cdbfa6" strokeWidth={1} strokeDasharray="4 5" vectorEffect="non-scaling-stroke" pointerEvents="none" />
                {sel && (() => { const f = formas.find(x => x.c === sel); return f ? <path d={f.d} fill="none" stroke="#1F2A48" strokeWidth={2.5} vectorEffect="non-scaling-stroke" pointerEvents="none" /> : null })()}
                {encima && encima.c !== sel && (() => { const f = formas.find(x => x.c === encima.c); return f ? <path d={f.d} fill="none" stroke="#1F2A48" strokeOpacity=".45" strokeWidth={1.5} vectorEffect="non-scaling-stroke" pointerEvents="none" /> : null })()}
                {/* Cifras sobre cada zona (en provincias, solo al acercar o si hay pocas) */}
                {formas.map(f => { const e = etiqueta(f.c); if (!e) return null; const k = vista.vb[2] / VB[2]; return (
                  <text key={f.c} x={f.x} y={f.y} textAnchor="middle" dominantBaseline="middle" pointerEvents="none" fontSize={17 * Math.max(0.35, k)} fill="#1F2A48"
                    style={{ ...LED_FUENTE, paintOrder: 'stroke', stroke: 'rgba(255,255,255,.85)', strokeWidth: 4 * Math.max(0.35, k), strokeLinejoin: 'round' }}>{e}</text>) })}
                {/* Municipios con precios: un punto por municipio; al acercar, su cifra */}
                {[...porMun.values()].map(z => { const k = vista.vb[2] / VB[2], r = (2.4 + Math.min(3.6, Math.sqrt(z.n) * 1.3)) * Math.max(0.28, k), activo = z.m.id === selMun; return (
                  <g key={z.m.id} className="cursor-pointer" onClick={ev => { ev.stopPropagation(); elegirMun(z.m) }} role="button" tabIndex={0} aria-label={`${z.m.n}: ${capa === 'cobertura' ? `${z.n} precios` : eur(Math.round(z.med))}`} onKeyDown={ev => { if (ev.key === 'Enter') elegirMun(z.m) }}>
                    {activo && <circle cx={z.m.x} cy={z.m.y} r={r * 1.9} fill="none" stroke="#1F2A48" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
                    <circle cx={z.m.x} cy={z.m.y} r={r} fill={capa === 'cobertura' ? '#1F2A48' : colorRatio(z.med / (datos?.nacional || z.med))} stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                    {k < 0.45 && <text x={z.m.x} y={z.m.y - r - 3 * k} textAnchor="middle" fontSize={11.5 * Math.max(0.3, k)} fill="#1F2A48" pointerEvents="none" style={{ fontWeight: 600, paintOrder: 'stroke', stroke: 'rgba(255,255,255,.9)', strokeWidth: 3 * Math.max(0.3, k) }}>{z.m.n} · {capa === 'cobertura' ? z.n : eur(Math.round(z.med))}</text>}
                  </g>) })}
                {munSel && !porMun.has(munSel.id) && <circle cx={munSel.x} cy={munSel.y} r={4 * Math.max(0.28, vista.vb[2] / VB[2])} fill="#fff" stroke="#1F2A48" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
              </svg>
              {/* Etiqueta flotante */}
              {encima && (() => { const v = valor(encima.c), z = capa === 'trabajo' ? datos?.celdas.get(encima.c) : undefined; return (
                <div className="pointer-events-none absolute z-10 hidden min-w-[180px] rounded-[14px] bg-[#131a2e] px-3.5 py-2.5 text-suave shadow-[0_16px_30px_-12px_rgba(0,0,0,.5)] sm:block" style={{ left: Math.min(encima.x + 16, (caja.current?.clientWidth ?? 600) - 220), top: encima.y + 16 }}>
                  <p className="text-[13.5px] font-semibold">{nombreDe(encima.c)}</p>
                  {v == null ? <p className="mt-0.5 text-[12.5px] text-white/60">Sin datos todavía</p> : <>
                    <p className="mt-1 text-[24px] leading-none text-melocoton" style={LED_FUENTE}>{capa === 'cobertura' ? `${v}` : eur2(Math.round(v * 100) / 100)}</p>
                    <p className="mt-1 text-[12px] text-white/65">{capa === 'cobertura' ? 'precios con lugar' : capa === 'itv' ? pct(v / mediaItv) : `${z?.n} ${z?.n === 1 ? 'precio' : 'precios'} · ${pct(v / (datos?.nacional || v))}`}</p>
                  </>}
                </div>) })()}
            </div>
            {/* Leyenda */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#efe6d8] px-5 py-4 text-[12.5px] text-[#6b6455] sm:px-7">
              {capa === 'cobertura' ? (
                <span className="flex items-center gap-2">Pocos<span className="h-2.5 w-36 rounded-full" style={{ background: 'linear-gradient(90deg,#E6D7BE,#1F2A48)' }} />Muchos precios</span>
              ) : (
                <span className="flex items-center gap-2">Más barato<span className="h-2.5 w-40 rounded-full" style={{ background: `linear-gradient(90deg,${BARATO},${NEUTRO},${CARO})` }} />Más caro que la media{capa === 'itv' ? ` (${eur2(Math.round(mediaItv * 100) / 100)})` : datos?.nacional ? ` (${eur(Math.round(datos.nacional))})` : ''}</span>
              )}
              <span className="flex flex-wrap items-center gap-x-4 gap-y-2">{capa === 'trabajo' && <span className="flex items-center gap-2"><span className="h-3 w-4 rounded-[3px]" style={{ background: CARO, opacity: 0.5 }} />Más suave: menos de 3 precios</span>}<span className="flex items-center gap-2"><svg width="16" height="12" aria-hidden><rect width="16" height="12" rx="2" fill="url(#rayas)" stroke="#e3d6c0" /></svg>Sin datos todavía</span><span className="hidden items-center gap-1.5 md:flex"><MousePointer2 className="h-3.5 w-3.5" />Rueda para acercar, arrastra para moverte</span></span>
            </div>
          </section>

          {/* Panel lateral: la zona elegida y el ranking */}
          <aside className="flex flex-col gap-4">
            {<div className="relative">
              <label className="relative block"><span className="sr-only">Busca tu municipio</span>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7f6e]" />
                <input value={buscaMun} onChange={e => setBuscaMun(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && sugeridos[0]) elegirMun(sugeridos[0]) }} placeholder={munis.length ? 'Busca tu municipio: Algete, Las Rozas…' : 'Cargando municipios…'} disabled={!munis.length} className="h-12 w-full rounded-full bg-white pl-11 pr-4 text-[15px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul" />
              </label>
              {sugeridos.length > 0 && <ul className="absolute inset-x-0 top-[54px] z-20 overflow-hidden rounded-[18px] bg-white shadow-[0_20px_40px_-16px_rgba(31,42,72,.4)] ring-1 ring-[#e3d6c0]">
                {sugeridos.map(m => { const z = porMun.get(m.id); return <li key={m.id}><button onClick={() => elegirMun(m)} className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left text-[14.5px] hover:bg-suave"><span className="min-w-0 truncate">{m.n} <span className="text-[12.5px] text-[#8a7f6e]">{nombreProvincia(m.prov)}</span></span><span className="shrink-0 text-[12.5px] text-[#8a7f6e]">{z ? (capa === 'cobertura' ? `${z.n} precios` : eur(Math.round(z.med))) : 'sin precios aún'}</span></button></li> })}
              </ul>}
            </div>}
            {munSel && capa !== 'itv' ? (() => { const z = porMun.get(munSel.id), cs = cerca(munSel); return (
              <section className="rounded-[24px] bg-[#131a2e] p-5 text-suave sm:p-6" aria-live="polite">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-[12.5px] font-semibold text-melocoton">Municipio · {nombreProvincia(munSel.prov)}</p><h3 className="mt-1 text-[22px] font-semibold leading-tight">{munSel.n}</h3></div>
                  <button onClick={() => setSelMun('')} aria-label="Cerrar el municipio" className="grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-white/20 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>
                </div>
                {z ? <>
                  <p className="mt-4 text-[52px] leading-none text-melocoton" style={{ ...LED_FUENTE, textShadow: '0 0 22px rgba(240,169,121,.45)' }}>{capa === 'cobertura' ? z.n : eur(Math.round(z.med))}</p>
                  <p className="mt-2 text-[14px] text-white/70">{capa === 'cobertura' ? 'precios con este municipio' : `${z.n === 1 ? 'Un solo precio' : `Mediana de ${z.n} precios`}${datos?.nacional ? ` · ${pct(z.med / datos.nacional)}` : ''}`}</p>
                  <ul className="mt-4 max-h-[240px] space-y-2 overflow-y-auto border-t border-white/10 pr-1 pt-4">
                    {[...z.puntos].sort((a, b) => (b.fe || '').localeCompare(a.fe || '')).map((x, i) => (
                      <li key={i} className="rounded-[12px] bg-white/[.05] px-3 py-2.5 text-[13.5px]">
                        <div className="flex items-baseline justify-between gap-3"><b className="text-[15px] tabular-nums">{eur(Math.round(x.p))}</b><span className="text-[12px] text-white/55">{x.tipo}{x.fe ? ` · ${x.fe.slice(0, 4)}` : ''}</span></div>
                        <p className="mt-1 leading-snug text-white/70">{capa === 'cobertura' ? `${x.trabajo}: ` : ''}{x.d}</p>
                        {x.u && <a href={x.u} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[12px] text-white/50 underline decoration-white/30 underline-offset-2 hover:text-white">{x.fu || 'Fuente'}<ExternalLink className="h-3 w-3" /></a>}
                      </li>))}
                  </ul>
                </> : <p className="mt-4 text-[15px] leading-relaxed text-white/70">Aún no hay precios {capa === 'trabajo' ? `de ${t?.nombre.toLowerCase()} ` : ''}en {munSel.n}.</p>}
                {cs.length > 0 && <div className="mt-5 border-t border-white/10 pt-4">
                  <p className="text-[13px] font-semibold text-white/60">{capa === 'cobertura' ? 'Cerca, con precios' : 'Cerca de aquí, del más barato al más caro'}</p>
                  <ul className="mt-2 space-y-1">{cs.slice(0, 8).map(c => <li key={c.m.id}><button onClick={() => elegirMun(c.m)} className="flex w-full items-baseline justify-between gap-3 rounded-[10px] px-2 py-1.5 text-left text-[14px] hover:bg-white/[.06]"><span className="min-w-0 truncate">{c.m.n} <span className="text-[12px] text-white/45">a {Math.round(c.d)} km · {c.n === 1 ? '1 precio' : `${c.n} precios`}</span></span><b className="shrink-0 tabular-nums text-melocoton">{capa === 'cobertura' ? c.n : eur(Math.round(c.med))}</b></button></li>)}</ul>
                </div>}
                <button onClick={() => ir('subir')} className="pildora mt-5 h-11 w-full gap-2 bg-melocoton px-4 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />¿Lo has pagado en {munSel.n}? Súbelo</button>
              </section>) })() : sel ? (
              <section className="rounded-[24px] bg-[#131a2e] p-5 text-suave sm:p-6" aria-live="polite">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-melocoton">Comunidad</p><h3 className="mt-1 text-[22px] font-semibold leading-tight">{nombreDe(sel)}</h3></div>
                  <button onClick={() => { setSel(''); setSelMun(''); vista.reset() }} aria-label="Cerrar la zona" className="grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-white/20 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>
                </div>
                {capa === 'itv' && (() => { const z = itvDe(nivel, sel); return z ? <>
                  <p className="mt-4 text-[56px] leading-none text-melocoton" style={{ ...LED_FUENTE, textShadow: '0 0 22px rgba(240,169,121,.45)' }}>{eur2(z[comb])}</p>
                  <p className="mt-2 text-[14px] text-white/70">{pct(z[comb] / mediaItv)}</p>
                  <dl className="mt-5 space-y-1.5 border-t border-white/10 pt-4 text-[14px]">
                    {z[comb === 'g' ? 'bg' : 'bd'] != null && <div className="flex justify-between"><dt className="text-white/60">Tarifa {z.tipo === 'máxima' ? 'máxima' : 'oficial'} (2025)</dt><dd className="tabular-nums">{eur2(z[comb === 'g' ? 'bg' : 'bd']!)}</dd></div>}
                    {z[comb === 'g' ? 'bg' : 'bd'] != null && z.imp > 0 && <div className="flex justify-between"><dt className="text-white/60">{z.imp === 0.07 ? 'IGIC (7 %)' : 'IVA (21 %)'}</dt><dd className="tabular-nums">{eur2(Math.round(z[comb === 'g' ? 'bg' : 'bd']! * z.imp * 100) / 100)}</dd></div>}
                    <div className="flex justify-between"><dt className="text-white/60">Tasa de Tráfico</dt><dd className="tabular-nums">{eur2(ITV_TASA)}</dd></div>
                  </dl>
                  {z.nota && <p className="mt-4 text-[13px] leading-snug text-white/60">{z.nota}</p>}
                  <a href={z.fuente} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] text-white/80 underline decoration-white/30 underline-offset-4 hover:text-white">Ver la fuente<ExternalLink className="h-3.5 w-3.5" /></a>
                </> : null })()}
                {capa === 'cobertura' && (() => { const z = cob.get(sel); return <>
                  <p className="mt-4 text-[56px] leading-none text-melocoton" style={LED_FUENTE}>{z?.n ?? 0}</p>
                  <p className="mt-2 text-[14px] text-white/70">{z ? `precios con lugar, ${z.pagados} pagados de verdad` : 'Aún no tenemos precios de aquí.'}</p>
                  {(() => { const ps = [...cobProv.entries()].filter(([c]) => ccaaDeProvincia(c) === sel).sort((a, b) => b[1].n - a[1].n); return ps.length > 1 ? <ul className="mt-3 flex flex-wrap gap-1.5">{ps.map(([c, v]) => <li key={c} className="rounded-full bg-white/[.08] px-2.5 py-1 text-[12.5px]">{nombreProvincia(c)} · {v.n}</li>)}</ul> : null })()}
                  {z && <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-[14px]">{Object.entries(z.porSector).sort((a, b) => b[1] - a[1]).map(([s, n]) => <li key={s} className="flex justify-between"><span className="text-white/70">{nombreSector(s)}</span><b className="tabular-nums">{n}</b></li>)}</ul>}
                </> })()}
                {capa === 'trabajo' && (selCelda ? <>
                  <p className="mt-4 text-[56px] leading-none text-melocoton" style={{ ...LED_FUENTE, textShadow: '0 0 22px rgba(240,169,121,.45)' }}>{eur(Math.round(selCelda.med))}</p>
                  <p className="mt-2 text-[14px] text-white/70">{selCelda.n === 1 ? 'Un solo precio' : `Mediana de ${selCelda.n} precios`} · {pct(selCelda.med / (datos?.nacional || selCelda.med))}</p>
                  {selCelda.n > 1 && <p className="mt-1 text-[13.5px] text-white/55">De {eur(Math.round(selCelda.min))} a {eur(Math.round(selCelda.max))}</p>}
                  {(() => { const ms = [...porMun.values()].filter(z => ccaaDeProvincia(z.m.prov) === sel).sort((a, b) => a.med - b.med); return ms.length > 0 ? (
                    <div className="mt-4"><p className="text-[12.5px] font-semibold text-white/55">Por municipio, del más barato al más caro</p>
                      <ul className="mt-1.5 space-y-0.5">{ms.slice(0, 8).map(z => <li key={z.m.id}><button onClick={() => elegirMun(z.m)} className="flex w-full items-baseline justify-between gap-3 rounded-[10px] px-2 py-1 text-left text-[13.5px] hover:bg-white/[.06]"><span className="min-w-0 truncate">{z.m.n} <span className="text-[12px] text-white/45">{z.n === 1 ? '1 precio' : `${z.n} precios`}</span></span><b className="shrink-0 tabular-nums">{eur(Math.round(z.med))}</b></button></li>)}</ul></div>) : null })()}
                  {(() => { const g = new Map<string, number[]>(); selCelda.puntos.forEach(p => { const k = p.prov || ''; g.set(k, [...(g.get(k) ?? []), p.p]) }); const ps = [...g.keys()].filter(Boolean); return [...porMun.values()].some(z => ccaaDeProvincia(z.m.prov) === sel) ? null : ps.length > 1 || (ps.length === 1 && g.has('')) ? (
                    <div className="mt-4"><p className="text-[12.5px] font-semibold text-white/55">Por provincia</p>
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">{[...g.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => <li key={k} className="rounded-full bg-white/[.08] px-2.5 py-1 text-[12.5px]">{k ? nombreProvincia(k) : 'Sin provincia'} · {v.length === 1 ? eur(Math.round(v[0])) : `${v.length} precios`}</li>)}</ul></div>) : null })()}
                  <ul className="mt-5 max-h-[320px] space-y-2 overflow-y-auto border-t border-white/10 pr-1 pt-4">
                    {selCelda.puntos.map((p, i) => (
                      <li key={i} className="rounded-[12px] bg-white/[.05] px-3 py-2.5 text-[13.5px]">
                        <div className="flex items-baseline justify-between gap-3"><b className="text-[15px] tabular-nums">{eur(Math.round(p.p))}</b><span className="text-[12px] text-white/55">{p.tipo}{p.fe ? ` · ${p.fe.slice(0, 7)}` : ''}</span></div>
                        <p className="mt-1 leading-snug text-white/70">{p.d}</p>
                        <p className="mt-1 flex items-center justify-between gap-2 text-[12px] text-white/50"><span className="truncate">{p.l}</span>{p.u && <a href={p.u} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 underline decoration-white/30 underline-offset-2 hover:text-white">Fuente<ExternalLink className="h-3 w-3" /></a>}</p>
                      </li>))}
                  </ul>
                </> : <p className="mt-4 text-[15px] leading-relaxed text-white/70">Aún no hay precios de {t?.nombre.toLowerCase()} en {nombreDe(sel)}.</p>)}
                {capa !== 'itv' && <button onClick={() => ir('subir')} className="pildora mt-5 h-11 w-full gap-2 bg-melocoton px-4 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />¿Lo has pagado en {nombreDe(sel)}? Súbelo</button>}
              </section>
            ) : (
              <section className="rounded-[24px] bg-white p-5 ring-1 ring-[#e3d6c0] sm:p-6">
                <p className="text-[15px] leading-relaxed text-[#5f594d]">{capa === 'itv' ? 'Toca una comunidad para ver su precio desglosado y la fuente.' : capa === 'cobertura' ? 'Toca una zona para ver cuántos precios tenemos y de qué.' : 'Toca una zona para ver cada precio, con su fecha y su fuente.'}</p>
                {capa === 'itv' && <p className="mt-3 text-[12.5px] leading-snug text-[#8a7f6e]">{ITV_NOTA}</p>}
              </section>
            )}

            <section className="rounded-[24px] bg-white p-5 ring-1 ring-[#e3d6c0] sm:p-6">
              <h3 className="text-[16px] font-semibold">{capa === 'cobertura' ? 'Dónde hay más precios' : 'De más caro a más barato'}</h3>
              {!ranking.length && <p className="mt-3 text-[14px] text-[#8a7f6e]">Todavía no hay datos con lugar para esto.</p>}
              <ol className="mt-3 max-h-[440px] space-y-1 overflow-y-auto pr-1">
                {ranking.map((r, i) => (
                  <li key={r.c}><button onClick={() => elegir(r.c)} className={cn('relative w-full overflow-hidden rounded-[10px] px-3 py-2 text-left text-[14px]', sel === r.c ? 'ring-2 ring-azul' : 'hover:bg-suave')}>
                    <span aria-hidden className="absolute inset-y-0 left-0 rounded-[10px] opacity-60" style={{ width: `${(r.v / maxR) * 100}%`, background: capa === 'cobertura' ? '#e6dcc9' : color(r.c) }} />
                    <span className="relative flex items-baseline justify-between gap-3"><span className="min-w-0 truncate"><span className="mr-2 inline-block w-5 text-[12px] text-[#8a7f6e] tabular-nums">{i + 1}</span>{nombreDe(r.c)}</span><b className="shrink-0 tabular-nums">{capa === 'cobertura' ? r.v : eur2(Math.round(r.v * 100) / 100)}</b></span>
                  </button></li>))}
              </ol>
            </section>
          </aside>
        </div>
        {capa === 'itv' && <p className="mt-5 max-w-3xl text-[13px] leading-relaxed text-[#8a7f6e]">{ITV_NOTA} Fuentes: tarifas AECA-ITV recogidas por el RACE y estudio de FACUA de septiembre de 2026.</p>}
        {Object.keys(CCAA).length === 0 && null}
      </div>
    </main>
  )
}

// Mapa pequeño para la portada y "Qué hacemos": el trabajo con precios en más comunidades, y lleva a ese mismo mapa
export function resumenMapa() {
  const id = trabajoInicial(), [sector, k] = id.split('/')
  const d = zonasDeTrabajo(sector, k, 'ccaa', false)
  const zonas = [...d.celdas.entries()].filter(([, c]) => c.n >= 1).map(([c, x]) => ({ c, med: x.med })).sort((a, b) => a.med - b.med)
  const nombre = trabajosConLugar(false).find(x => `${x.sector}/${x.k}` === id)?.nombre ?? ''
  return { id, nombre, nacional: d.nacional, celdas: d.celdas, barata: zonas[0], cara: zonas[zonas.length - 1], n: zonas.length }
}
// La frase que acompaña al mapa pequeño, con los datos de verdad del trabajo que enseña
export function FraseMapa() {
  const r = useMemo(resumenMapa, [])
  if (!r.barata || r.n < 2 || r.barata.c === r.cara.c) return <>El mismo trabajo no cuesta lo mismo en toda España. Mira cada zona, trabajo a trabajo, con cada precio y su fuente.</>
  return <>{r.nombre}: de {eur(Math.round(r.barata.med))} en {nombreZona('ccaa', r.barata.c)} a {eur(Math.round(r.cara.med))} en {nombreZona('ccaa', r.cara.c)}. Mira cada zona de España, trabajo a trabajo, con cada precio y su fuente.</>
}
export function MapaMini({ className }: { className?: string }) {
  const r = useMemo(resumenMapa, [])
  const formas = M.ccaa.filter(f => !['18', '19'].includes(f.c))
  return (
    <svg viewBox={M.vb} className={className} role="img" aria-label={`Mapa de España: ${r.nombre.toLowerCase()} en cada comunidad`}>
      <defs><pattern id="rayasMini" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill={SIN} /><line x1="0" y1="0" x2="0" y2="6" stroke="#e6dccb" strokeWidth="2" /></pattern></defs>
      {formas.map(f => { const v = r.celdas.get(f.c)?.med; return <path key={f.c} d={f.d} fill={v ? colorRatio(v / (r.nacional || v)) : 'url(#rayasMini)'} stroke="#fff" strokeWidth={1.2} strokeLinejoin="round" /> })}
      <path d={M.canarias} fill="none" stroke="#cdbfa6" strokeWidth={1} strokeDasharray="4 5" />
      {formas.map(f => { const v = r.celdas.get(f.c)?.med; return v ? <text key={f.c} x={f.x} y={f.y} textAnchor="middle" dominantBaseline="middle" fontSize={16} fill="#1F2A48" style={{ ...LED_FUENTE, paintOrder: 'stroke', stroke: 'rgba(255,255,255,.85)', strokeWidth: 4 }}>{Math.round(v)}€</text> : null })}
    </svg>
  )
}
