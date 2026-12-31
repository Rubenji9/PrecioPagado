// "Tus aportaciones": todo lo que has subido desde este navegador (o recuperado por email), a cuánta gente ha
// ayudado y en qué punto está cada factura, con el lenguaje del resto de la web: tu ticket de aportaciones que sale
// de la impresora con el sello de tu nivel, hitos que se estampan al conseguirlos (y se celebran una vez), lo que
// pagaste frente a lo que paga la gente, el mapa de dónde has aportado y el siguiente paso. Sin cuentas: la lista
// vive en el navegador.
import { PildoraAcceso } from './Desbloquear'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock, FileUp, X, Users, Receipt, Layers, Trophy, Sparkles, BadgeCheck, Trash2, MapPin, Search, Scale, Share2, Bell, CalendarClock, Eye, Medal, Flame, BookOpen, Coins, ListPlus, FileSearch } from 'lucide-react'
import { verImpacto, misEnvios, recordarEnvio, type Impacto, type MiEnvio } from '@/lib/firebase'
import { nombreSector } from '@/lib/todo'
import { nombreProvincia } from '@/lib/geo'
import { eur, redondo } from '@/lib/datos'
import { OPCIONES, analizar } from '@/lib/comprobar'
import { guiaDe } from '@/lib/guias'
import { leerLogros, hitosVistos, guardarHitosVistos } from '@/lib/logros'
import { leerPendientes } from './YaPagado'
import { ir, url } from '@/lib/ruta'
import { useTema } from '@/lib/tema'
import { LED_FUENTE } from './Led'
import { ICONOS_SECTOR } from './comun'
import { PedirMisFacturas } from './Seguimiento'
import { cn } from '@/lib/utils'
import MAPA from '@/data/mapa.json'

type Fila = { id: string; d: Impacto }
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const quieto = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const prueba = () => location.protocol !== 'https:' || /claude|usercontent/.test(location.hostname)
const fecha = (iso: string) => { const d = new Date(iso); return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}` }
const dinero = (v: number) => eur(redondo(v))
const ZIGZAG = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 14px 100%'
const M = MAPA as unknown as { vb: string; prov: { c: string; n: string; d: string; x: number; y: number }[]; canarias: string }

// Vista previa: facturas de ejemplo en distintos estados
const dias = (n: number) => new Date(Date.now() - n * 864e5).toISOString()
const DEMO: Fila[] = [
  { id: 'demo0000000000000001', d: { estado: 'publicado', sector: 'talleres', provincia: '28', mes: 10, anio: 2026, subida: dias(62), consultas: 214, trabajos: [{ nombre: 'Cambio de embrague con bimasa', clave: 'embrague', precio: 1250, publicado: true, consultas: 161 }, { nombre: 'Líquido de embrague', clave: 'otro', precio: 18, publicado: true, consultas: 53 }] } },
  { id: 'demo0000000000000002', d: { estado: 'publicado', sector: 'dentistas', provincia: '46', mes: 11, anio: 2026, subida: dias(33), consultas: 88, trabajos: [{ nombre: 'Empaste de dos caras', clave: 'empaste', precio: 65, publicado: true, consultas: 61 }, { nombre: 'Limpieza dental', clave: 'limpieza', precio: 45, publicado: true, consultas: 27 }] } },
  { id: 'demo0000000000000003', d: { estado: 'publicado', sector: 'veterinarios', provincia: '41', mes: 12, anio: 2026, subida: dias(12), consultas: 19, trabajos: [{ nombre: 'Consulta general', clave: 'consulta', precio: 38, publicado: true, consultas: 12 }, { nombre: 'Microchip', clave: 'microchip', precio: 35, publicado: true, consultas: 7 }] } },
  { id: 'demo0000000000000004', d: { estado: 'revision', sector: 'hogar', provincia: '50', mes: 12, anio: 2026, subida: dias(1), consultas: 0, trabajos: [{ nombre: 'Cambio de grifo de cocina', clave: 'grifo_cisterna', precio: 199.41, publicado: false, consultas: 0 }] } },
]

// Número que sube hasta su valor cuando aparece en pantalla
function Cuenta({ v, retraso = 0, className, style, fmt = miles }: { v: number; retraso?: number; className?: string; style?: React.CSSProperties; fmt?: (n: number) => string }) {
  const [n, setN] = useState(quieto() ? v : 0), ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (quieto()) { setN(v); return }
    let raf = 0
    const ir_ = () => { const t0 = performance.now() + retraso, dur = 1100; const paso = (ahora: number) => { const k = Math.min(1, Math.max(0, (ahora - t0) / dur)); setN(Math.round(v * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(paso) }; raf = requestAnimationFrame(paso) }
    const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); ir_() } }, { threshold: 0.3 })
    if (ref.current) o.observe(ref.current)
    return () => { o.disconnect(); cancelAnimationFrame(raf) }
  }, [v, retraso])
  return <span ref={ref} className={className} style={style}>{fmt(n)}</span>
}
// Se activa cuando el elemento entra en pantalla
function useVisto<T extends HTMLElement>() {
  const ref = useRef<T>(null), [visto, setVisto] = useState(quieto)
  useEffect(() => {
    if (visto || !ref.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisto(true); io.disconnect() } }, { threshold: 0.2 })
    io.observe(ref.current); return () => io.disconnect()
  }, [visto])
  return [ref, visto] as const
}
// Barra que se llena al aparecer
function Barra({ p, className, retraso = 0 }: { p: number; className?: string; retraso?: number }) {
  const [ref, visto] = useVisto<HTMLSpanElement>()
  return <span ref={ref} className={cn('block h-full rounded-full transition-[width] duration-[1100ms] ease-[cubic-bezier(.16,1,.3,1)]', className)} style={{ width: `${visto ? Math.max(p > 0 ? 3 : 0, Math.min(100, p)) : 0}%`, transitionDelay: `${retraso}ms` }} />
}

const ESTADOS: Record<string, { t: string; sello: string; c: string; borde: string; I: typeof Check; vivo?: boolean }> = {
  publicado: { t: 'Publicada', sello: 'Publicada', c: 'bg-[#7FB596]/18 text-[#2f6b4b]', borde: 'border-[#2f7d58] text-[#2f7d58] dark:border-[#7FB596] dark:text-[#7FB596]', I: Check },
  revision: { t: 'En revisión', sello: 'En revisión', c: 'bg-melocoton/30 text-[#8f4517]', borde: 'border-[#C9662F] text-[#C9662F] dark:border-[#F0A979] dark:text-[#F0A979]', I: Clock, vivo: true },
  pendiente: { t: 'Recibida', sello: 'Recibida', c: 'bg-[#efe5d4] text-[#6b6455]', borde: 'border-[#8a7f6e] text-[#8a7f6e]', I: Clock, vivo: true },
  rechazado: { t: 'No publicada', sello: 'No publicada', c: 'bg-[#E2774A]/12 text-[#b4552a]', borde: 'border-[#b4552a] text-[#b4552a]', I: X },
}

// Niveles por puntos: subir facturas, que se publiquen, ayudar a gente, variar de sector y usar la web antes de pagar
const NIVELES: [number, string][] = [[0, 'Recién llegado'], [20, 'Aportador'], [80, 'Colaborador'], [200, 'Referente'], [500, 'Imprescindible'], [1200, 'Leyenda']]

function useMisFacturas() {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  useEffect(() => {
    // Enlace del email «Mándame mis facturas»: /mis-facturas?ids=a.b.c → se guardan en este navegador
    const q = new URLSearchParams(location.search), ids = (q.get('ids') || '').split('.').filter(x => /^[A-Za-z0-9]{15,40}$/.test(x)).slice(0, 50)
    if (ids.length) {
      const ya = new Set(misEnvios().map(x => x.id))
      ids.filter(id => !ya.has(id)).reverse().forEach(id => recordarEnvio({ id, t: Date.now(), n: 0, nombre: '' }))
      q.delete('ids'); history.replaceState(history.state, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash)
    }
    if (prueba()) { const t = setTimeout(() => setFilas([...DEMO].sort((a, b) => new Date(b.d.subida).getTime() - new Date(a.d.subida).getTime())), 500); return () => clearTimeout(t) }
    const lista = misEnvios()
    if (!lista.length) { setFilas([]); return }
    Promise.allSettled(lista.map(x => verImpacto(x.id))).then(rs => {
      const ok: Fila[] = []
      rs.forEach((r, i) => {
        if (r.status !== 'fulfilled') return
        const id = lista[i].id, d = r.value
        ok.push({ id, d })
        const t0 = new Date(d.subida).getTime()
        recordarEnvio({ id, t: isFinite(t0) ? t0 : lista[i].t, n: d.trabajos.length, nombre: d.trabajos[0]?.nombre ?? lista[i].nombre } as MiEnvio)
      })
      setFilas(ok.sort((a, b) => new Date(b.d.subida).getTime() - new Date(a.d.subida).getTime()))
    })
  }, [])
  return [filas, setFilas] as const
}

// Cada precio tuyo publicado, frente a lo que paga la gente por ese trabajo
type MiPrecio = { nombre: string; sector: string; k: string; precio: number; med: number; p25: number; p75: number; min: number; max: number; nivel: 'bien' | 'normal' | 'caro' }
function misPrecios(fs: Fila[]): MiPrecio[] {
  const out: MiPrecio[] = []
  for (const f of fs) for (const t of f.d.trabajos) {
    if (!t.publicado || t.precio == null) continue
    const op = OPCIONES.find(o => o.sector === f.d.sector && o.k === t.clave); if (!op) continue
    const s = analizar(op).s; if (!s || s.pocos) continue
    out.push({ nombre: op.nombre, sector: op.sector, k: op.k, precio: t.precio, med: s.med, p25: s.p25, p75: s.p75, min: s.min, max: s.max, nivel: t.precio < s.p25 ? 'bien' : t.precio <= s.p75 ? 'normal' : 'caro' })
  }
  return out
}

export function MisFacturas() {
  const [filas, setFilas] = useMisFacturas()
  const [olvidar, setOlvidar] = useState(false)
  const logros = useMemo(() => leerLogros(), [])
  const pendientes = useMemo(() => { try { return leerPendientes() } catch { return [] } }, [])
  const r = useMemo(() => {
    const fs = filas ?? []
    const publicadas = fs.filter(f => f.d.estado === 'publicado')
    const ayudadas = publicadas.reduce((a, f) => a + f.d.consultas, 0)
    const precios = fs.reduce((a, f) => a + f.d.trabajos.length, 0)
    const pubPrecios = publicadas.reduce((a, f) => a + f.d.trabajos.filter(t => t.publicado).length, 0)
    const importe = fs.reduce((a, f) => a + f.d.trabajos.reduce((b, t) => b + (t.precio ?? 0), 0), 0)
    const sectores = new Map<string, number>()
    for (const f of publicadas) sectores.set(f.d.sector, (sectores.get(f.d.sector) ?? 0) + f.d.consultas)
    const provincias = new Map<string, number>()
    for (const f of fs) if (f.d.provincia) provincias.set(f.d.provincia, (provincias.get(f.d.provincia) ?? 0) + 1)
    const max = Math.max(1, ...fs.map(f => f.d.consultas))
    const desde = fs.length ? fs.reduce((a, f) => (new Date(f.d.subida) < new Date(a) ? f.d.subida : a), fs[0].d.subida) : ''
    const diasDesde = desde ? Math.floor((Date.now() - new Date(desde).getTime()) / 864e5) : 0
    const mios = misPrecios(publicadas)
    const nUsos = Object.keys(logros).length
    const puntos = fs.length * 20 + pubPrecios * 5 + ayudadas * 2 + new Set(fs.map(f => f.d.sector)).size * 10 + nUsos * 5
    return { fs, publicadas: publicadas.length, ayudadas, precios, pubPrecios, importe, sectores: [...sectores.entries()].sort((a, b) => b[1] - a[1]), nSectores: new Set(fs.map(f => f.d.sector)).size, provincias, max, desde, diasDesde, mios, puntos, completa: Math.max(0, ...fs.map(f => f.d.trabajos.length)), estrella: Math.max(0, ...fs.flatMap(f => f.d.trabajos.map(t => t.consultas ?? 0))) }
  }, [filas, logros])

  const iNivel = NIVELES.reduce((a, [p], i) => (r.puntos >= p ? i : a), 0)
  const nivel = NIVELES[iNivel], siguiente = NIVELES[iNivel + 1]

  // Hitos: aportar, ayudar, explorar y usar la web antes de pagar
  const hitos = [
    { id: 'f1', g: 'Aportar', I: Receipt, t: 'Primera factura', x: 'Subiste tu primera factura', v: r.fs.length, meta: 1 },
    { id: 'p1', g: 'Aportar', I: BadgeCheck, t: 'Primer precio publicado', x: 'Ya hay precios tuyos a la vista', v: r.pubPrecios, meta: 1 },
    { id: 'lc', g: 'Aportar', I: ListPlus, t: 'Factura completa', x: 'Una factura con tres precios o más', v: r.completa, meta: 3 },
    { id: 'p10', g: 'Aportar', I: Coins, t: 'Diez precios', x: 'Diez precios reales aportados', v: r.precios, meta: 10 },
    { id: 'f10', g: 'Aportar', I: Medal, t: 'Diez facturas', x: 'Eres de los que más aportan', v: r.fs.length, meta: 10 },
    { id: 'a1', g: 'Ayudar', I: Users, t: 'Primera persona ayudada', x: 'Alguien comparó con tu precio', v: r.ayudadas, meta: 1 },
    { id: 'a10', g: 'Ayudar', I: Users, t: '10 personas ayudadas', x: 'Diez comparaciones con tus precios', v: r.ayudadas, meta: 10 },
    { id: 'a100', g: 'Ayudar', I: Trophy, t: '100 personas ayudadas', x: 'Cien comparaciones con tus precios', v: r.ayudadas, meta: 100 },
    { id: 'est', g: 'Ayudar', I: Layers, t: 'Precio estrella', x: 'Un precio tuyo consultado 50 veces', v: r.estrella, meta: 50 },
    { id: 'a1000', g: 'Ayudar', I: Flame, t: '1.000 personas ayudadas', x: 'Mil comparaciones con tus precios', v: r.ayudadas, meta: 1000 },
    { id: 's2', g: 'Explorar', I: Sparkles, t: 'Dos sectores', x: 'Has aportado en dos sectores', v: r.nSectores, meta: 2 },
    { id: 's5', g: 'Explorar', I: Sparkles, t: 'Cinco sectores', x: 'Sabes lo que cuesta casi todo', v: r.nSectores, meta: 5 },
    { id: 'pr2', g: 'Explorar', I: MapPin, t: 'Dos provincias', x: 'Precios tuyos en dos provincias', v: r.provincias.size, meta: 2 },
    { id: 'bo', g: 'Explorar', I: Eye, t: 'Buen ojo', x: 'Pagaste menos de lo habitual', v: r.mios.filter(m => m.nivel === 'bien').length, meta: 1 },
    { id: 'v30', g: 'Explorar', I: CalendarClock, t: 'Un mes aportando', x: 'Llevas más de un mes con nosotros', v: r.diasDesde, meta: 30 },
    { id: 'uc', g: 'Antes de pagar', I: Search, t: 'Comprobaste un precio', x: 'Preguntaste antes de pagar', v: logros.comprobar ?? 0, meta: 1 },
    { id: 'up', g: 'Antes de pagar', I: FileSearch, t: 'Revisaste un presupuesto', x: 'Lo leímos línea a línea', v: logros.presupuesto ?? 0, meta: 1 },
    { id: 'ucp', g: 'Antes de pagar', I: Scale, t: 'Comparaste presupuestos', x: 'Pusiste varios lado a lado', v: logros.comparar ?? 0, meta: 1 },
    { id: 'us', g: 'Antes de pagar', I: Share2, t: 'Compartiste un resultado', x: 'Se lo pasaste a alguien', v: logros.compartir ?? 0, meta: 1 },
    { id: 'ua', g: 'Antes de pagar', I: Bell, t: 'Te apuntaste a un aviso', x: 'Te avisaremos cuando haya precios', v: (logros.aviso ?? 0) + (logros.pendiente ?? 0), meta: 1 },
  ]
  const logrados = hitos.filter(h => h.v >= h.meta)
  // Los nuevos desde la última visita se celebran una vez
  const [nuevos] = useState(() => new Set<string>())
  const [listoNuevos, setListoNuevos] = useState(false)
  useEffect(() => {
    if (filas === null || listoNuevos) return
    const vistos = hitosVistos(), ids = logrados.map(h => h.id)
    if (vistos.size || ids.length) ids.filter(id => !vistos.has(id)).forEach(id => nuevos.add(id))
    if (!prueba()) guardarHitosVistos(ids)
    setListoNuevos(true)
  }, [filas, logrados, nuevos, listoNuevos])

  const borrarDeAqui = () => { try { localStorage.removeItem('pp-mis') } catch { /* sin almacenamiento */ } setFilas([]); setOlvidar(false) }
  const vacio = filas !== null && r.fs.length === 0

  return (
    <main className="bg-suave text-azul">
      {/* Cabecera: lo que has hecho, tu nivel y tu ticket */}
      <section className="bg-[linear-gradient(180deg,#F4EBDD_0%,#EADBC5_100%)]">
        <div className="mx-auto grid max-w-[1100px] gap-10 px-5 pb-14 pt-8 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-start lg:pt-12">
          <div>
            <button onClick={() => ir('')} className="inline-flex items-center gap-1.5 text-[14px] text-[#6b6455] hover:text-azul"><ArrowLeft className="h-4 w-4" />Inicio</button>
            <h1 className="pp-cmp-entra display mt-5 text-[42px] leading-[1.02] sm:text-[64px]">Tus aportaciones</h1>
            <p className="pp-cmp-entra mt-3 max-w-xl text-[17px] leading-relaxed text-[#4a4538]" style={{ animationDelay: '70ms' }}>{r.fs.length ? `Todo lo que has subido${r.desde ? ` desde el ${fecha(r.desde)}` : ''}, a cuánta gente ha ayudado a no pagar de más y lo que te queda por conseguir.` : 'Aquí verás todo lo que subas, a cuánta gente ayuda y los hitos que vas consiguiendo.'}</p>
            <div className="pp-cmp-entra mt-4" style={{ animationDelay: '120ms' }}><PildoraAcceso claro /></div>

            {filas !== null && <div className="pp-cmp-entra mt-8 rounded-[24px] bg-white/80 p-5 ring-1 ring-[#e3d6c0] sm:p-6" style={{ animationDelay: '180ms' }}>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-[13px] font-medium text-[#8a7f6e]">Tu nivel</p>
                  <p className="mt-1 flex items-baseline gap-3"><span className="text-[44px] leading-none text-[#C9662F] dark:text-melocoton" style={LED_FUENTE}>{iNivel + 1}</span><span className="text-[22px] font-semibold leading-tight">{nivel[1]}</span></p>
                </div>
                <p className="text-right text-[13px] text-[#6b6455]"><span className="text-[22px] text-azul" style={LED_FUENTE}><Cuenta v={r.puntos} retraso={300} /></span><br />puntos</p>
              </div>
              {siguiente ? <>
                <span className="mt-4 block h-2.5 overflow-hidden rounded-full bg-[#efe5d4]"><Barra p={((r.puntos - nivel[0]) / (siguiente[0] - nivel[0])) * 100} className="bg-[linear-gradient(90deg,#E8894F,#F0A979)]" retraso={350} /></span>
                <p className="mt-2 text-[13.5px] text-[#6b6455]">Te faltan <b className="text-azul">{siguiente[0] - r.puntos}</b> puntos para <b className="text-azul">{siguiente[1]}</b>. Cada factura suma 20; cada precio publicado, 5; cada sector nuevo, 10; cada herramienta que usas, 5, y cada persona que compara con tus precios, 2.</p>
              </> : <p className="mt-3 text-[14px] text-[#6b6455]">Has llegado al nivel más alto. Gracias de verdad.</p>}
            </div>}
          </div>

          <div className="lg:pt-6">{filas === null ? <div className="mx-auto h-[420px] w-full max-w-[400px] animate-pulse rounded-[22px] bg-white/60" /> : <TicketAportaciones r={r} nivel={`Nivel ${iNivel + 1}`} />}</div>
        </div>
      </section>

      <div className="mx-auto max-w-[1100px] px-5 pb-24 sm:px-8">
        {listoNuevos && nuevos.size > 0 && <Celebracion hitos={hitos.filter(h => nuevos.has(h.id))} />}

        {/* Hitos */}
        {filas !== null && <section className="mt-12" aria-labelledby="t-hitos">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="t-hitos" className="display text-[30px] leading-none sm:text-[38px]">Hitos</h2>
            <p className="flex items-center gap-3 text-[14px] text-[#6b6455]"><span className="text-[22px] text-azul" style={LED_FUENTE}>{logrados.length}/{hitos.length}</span>conseguidos</p>
          </div>
          <span className="mt-4 block h-2 overflow-hidden rounded-full bg-[#efe5d4]"><Barra p={(logrados.length / hitos.length) * 100} className="bg-azul dark:bg-[#9FB2EA]" /></span>
          {['Aportar', 'Ayudar', 'Explorar', 'Antes de pagar'].map(g => (
            <div key={g} className="mt-7">
              <h3 className="text-[15px] font-semibold text-[#6b6455]">{g}</h3>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {hitos.filter(h => h.g === g).map((h, i) => <Hito key={h.id} h={h} i={i} nuevo={nuevos.has(h.id)} />)}
              </ul>
            </div>))}
        </section>}

        {vacio ? (
          <section className="mt-14 grid gap-6 rounded-[28px] bg-white p-6 ring-1 ring-[#eadfce] sm:p-10 md:grid-cols-[1.1fr_1fr] md:items-center">
            <div>
              <h2 className="display text-[30px] leading-[1.05] sm:text-[38px]">Aún no hay facturas aquí</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-[#5f594d]">Cuando subas una, aparecerá aquí con su estado, cuánta gente ha usado tus precios y si pagaste bien. Cada factura real hace la web más fiable para todos.</p>
              <button onClick={() => ir('subir')} className="pildora mt-6 h-12 gap-2 bg-azul px-6 text-[15px] text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir mi primera factura</button>
            </div>
            <div className="rounded-[20px] bg-suave p-5"><PedirMisFacturas /></div>
          </section>
        ) : filas !== null && <>
          {r.mios.length > 0 && <TusPrecios mios={r.mios} />}

          {/* Cada factura */}
          <section className="mt-14" aria-labelledby="t-facturas">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="t-facturas" className="display text-[30px] leading-none sm:text-[38px]">{r.fs.length === 1 ? 'Tu factura' : `Tus ${r.fs.length} facturas`}</h2>
              <button onClick={() => ir('subir')} className="pildora h-10 gap-2 bg-azul px-4 text-[14px] text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir otra</button>
            </div>
            <ul className="mt-5 grid gap-4 md:grid-cols-2">{r.fs.map((f, i) => <TarjetaFactura key={f.id} f={f} i={i} max={r.max} />)}</ul>
          </section>

          {(r.provincias.size > 0 || r.sectores.length > 1) && <section className="mt-14 grid gap-4 lg:grid-cols-2" aria-label="Dónde aportas">
            {r.provincias.size > 0 && <MapaMio provincias={r.provincias} />}
            {r.sectores.length > 0 && <div className="rounded-[26px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-7">
              <h2 className="text-[20px] font-semibold">Dónde ayudas más</h2>
              <p className="mt-1 text-[14px] text-[#6b6455]">Personas que han comparado con tus precios, por sector.</p>
              <ul className="mt-5 space-y-4">
                {r.sectores.map(([s, n], i) => { const I = ICONOS_SECTOR[s] ?? Receipt; return (
                  <li key={s}>
                    <p className="flex items-center justify-between gap-3 text-[14.5px] font-medium"><span className="flex min-w-0 items-center gap-2"><I className="h-4 w-4 shrink-0" /><span className="truncate">{nombreSector(s)}</span></span><span className="text-[18px]" style={LED_FUENTE}>{miles(n)}</span></p>
                    <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-[#f1e8da]"><Barra p={(n / Math.max(1, r.sectores[0][1])) * 100} className="bg-azul dark:bg-[#9FB2EA]" retraso={i * 90} /></span>
                  </li>) })}
              </ul>
            </div>}
          </section>}
        </>}

        {filas !== null && <Siguiente fs={r.fs} pendientes={pendientes} logros={logros} />}

        {/* Desde otro móvil y privacidad */}
        {!vacio && filas !== null && <section className="mt-14 grid gap-4 md:grid-cols-[1.3fr_1fr]">
          <div className="rounded-[24px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-6">
            <h2 className="text-[17px] font-semibold">¿Tienes facturas en otro móvil?</h2>
            <PedirMisFacturas className="mt-2" />
            <p className="mt-3 text-[12.5px] leading-snug text-[#8a7f6e]">Solo encontramos las facturas en las que dejaste tu email para seguirlas. El email que te llega trae un enlace que las añade todas a este navegador.</p>
          </div>
          <div className="rounded-[24px] bg-[#f3ece0] p-5 ring-1 ring-[#e6dac5] sm:p-6">
            <h2 className="text-[17px] font-semibold">Sin cuenta, sin contraseñas</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#5f594d]">Esta lista y tus hitos viven solo en este navegador. Si lo compartes con alguien, puedes quitarla de aquí: tus precios publicados no se borran.</p>
            {olvidar ? <div className="mt-3 flex flex-wrap items-center gap-2 text-[14px]"><span>¿Quitar la lista de este navegador?</span><button onClick={borrarDeAqui} className="pildora h-9 bg-azul px-4 text-[13.5px] text-white">Sí, quitarla</button><button onClick={() => setOlvidar(false)} className="pildora h-9 px-4 text-[13.5px] ring-1 ring-azul/20">No</button></div>
              : <button onClick={() => setOlvidar(true)} className="mt-3 inline-flex items-center gap-1.5 text-[14px] text-[#8a7f6e] underline decoration-[#cbbfa9] underline-offset-4 hover:text-azul"><Trash2 className="h-4 w-4" />Quitar de este navegador</button>}
          </div>
        </section>}
      </div>
    </main>
  )
}

// Tu ticket de aportaciones: sale de la impresora, cuenta y le cae el sello de tu nivel
function TicketAportaciones({ r, nivel }: { r: { fs: Fila[]; precios: number; pubPrecios: number; importe: number; nSectores: number; provincias: Map<string, number>; ayudadas: number; publicadas: number }; nivel: string }) {
  const hoy = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const filas: [string, number, ((n: number) => string)?][] = [['Facturas subidas', r.fs.length], ['Facturas publicadas', r.publicadas], ['Precios aportados', r.precios], ['Precios a la vista', r.pubPrecios], ['Euros documentados', Math.round(r.importe), n => `${miles(n)} €`], ['Sectores', r.nSectores], ['Provincias', r.provincias.size]]
  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      <div aria-hidden className="relative z-10 flex h-14 items-center justify-between rounded-[18px] bg-azul px-5 shadow-[0_14px_30px_-14px_rgba(31,42,72,.6)]" data-tema-fijo>
        <span className="flex items-center gap-2 text-[12px] font-semibold text-white/70"><span className="pp-cmp-luz h-2 w-2 rounded-full" />Tus aportaciones</span>
        <span className="flex gap-1">{[0, 1, 2].map(i => <span key={i} className="h-1.5 w-5 rounded-full bg-white/15" />)}</span>
      </div>
      <div aria-hidden className="relative mx-4 -mt-2 h-2.5 rounded-b-[6px] bg-noche" />
      <div className="relative mx-4 -mt-1 overflow-hidden px-3 pb-8">
        <div className="pp-cmp-imprime" style={{ animationDelay: '350ms', filter: 'drop-shadow(0 14px 22px rgba(31,42,72,.13))' }}>
          <div className="relative bg-white px-5 pb-9 pt-5" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG }}>
            <div className="flex items-center justify-between border-b border-dashed border-[#DCCFBA] pb-3">
              <b className="text-[15px]">Ticket de aportaciones</b>
              <span className="text-[11.5px] text-[#8a7f6e]">{hoy}</span>
            </div>
            <ul className="space-y-2 py-3.5 text-[13.5px]">
              {filas.map(([a, v, fmt], i) => (
                <li key={a} className="pp-cmp-linea flex items-baseline gap-2" style={{ animationDelay: `${900 + i * 110}ms` }}>
                  <span className="shrink-0 text-[#5f594d]">{a}</span>
                  <span className="min-w-[12px] flex-1 translate-y-[-3px] border-b border-dotted border-[#CDBFA8]" />
                  <span className="font-semibold tabular-nums">{fmt ? fmt(v) : miles(v)}</span>
                </li>))}
            </ul>
            <div className="border-t border-dashed border-[#DCCFBA] pt-3">
              <span className="text-[14px] font-semibold">Personas a las que has ayudado</span>
              <p className="mt-1 text-[64px] leading-none text-[#C9662F] dark:text-melocoton" style={LED_FUENTE}><Cuenta v={r.ayudadas} retraso={1700} /></p>
              <p className="mt-2 text-[12.5px] leading-snug text-[#8a7f6e]">{r.ayudadas ? 'Cada una comprobó un precio de algo que tú pagaste.' : r.publicadas ? 'En cuanto alguien compare tus trabajos, sumará aquí.' : 'En cuanto publiquemos tu factura, empezará a contar.'}</p>
            </div>
            {r.fs.length > 0 && <span className="pp-cmp-sello pointer-events-none absolute bottom-[78px] right-5 whitespace-nowrap rounded-[10px] border-[3px] border-[#C9662F] bg-white/85 px-2.5 py-1 text-[15px] font-black uppercase tracking-[.06em] text-[#C9662F] dark:border-[#F0A979] dark:bg-[#141824]/85 dark:text-[#F0A979]" style={{ animationDelay: '2700ms' }}>{nivel}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}

type HitoT = { id: string; I: typeof Check; t: string; x: string; v: number; meta: number }
function Hito({ h, i, nuevo }: { h: HitoT; i: number; nuevo: boolean }) {
  const ok = h.v >= h.meta, p = Math.min(100, (h.v / h.meta) * 100)
  const [ref, visto] = useVisto<HTMLLIElement>()
  return (
    <li ref={ref} className={cn('relative flex flex-col rounded-[22px] p-4 transition-[transform,box-shadow] duration-300', ok ? 'bg-white ring-1 ring-[#eadfce] shadow-[0_18px_40px_-30px_rgba(31,42,72,.45)] hover:-translate-y-0.5' : 'border border-dashed border-[#d6c6ab] bg-white/40', visto && 'pp-cmp-entra')} style={{ animationDelay: `${i * 60}ms` }}>
      {nuevo && <span className="absolute right-3 top-3 rounded-full bg-melocoton px-2 py-0.5 text-[11px] font-bold text-azul">Nuevo</span>}
      <span className={cn('grid h-12 w-12 place-items-center rounded-full', ok ? 'bg-azul text-melocoton ring-4 ring-melocoton/25' : 'bg-[#efe5d4] text-[#b3a893]', ok && visto && 'motion-safe:animate-[sello_.7s_cubic-bezier(.2,1.6,.4,1)_both]')} style={ok ? { animationDelay: `${200 + i * 80}ms` } : undefined} data-tema-fijo={ok ? '' : undefined}><h.I className="h-5 w-5" /></span>
      <p className={cn('mt-3 text-[14.5px] font-semibold leading-tight', !ok && 'text-azul/55')}>{h.t}</p>
      <p className="mt-1 flex-1 text-[12.5px] leading-snug text-[#8a7f6e]">{ok ? h.x : `Llevas ${h.v.toLocaleString('es-ES')} de ${h.meta.toLocaleString('es-ES')}`}</p>
      {!ok && <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-[#efe5d4]"><Barra p={p} className="bg-melocoton" retraso={i * 70} /></span>}
    </li>)
}

// Los hitos nuevos desde la última visita, con su sello
function Celebracion({ hitos }: { hitos: HitoT[] }) {
  return (
    <section aria-label="Hitos nuevos" className="pp-cmp-entra mt-10 overflow-hidden rounded-[26px] bg-azul p-6 text-suave sm:p-7" data-tema-fijo>
      <p className="text-[13.5px] font-medium text-white/60">Desde tu última visita</p>
      <h2 className="display mt-1 text-[28px] leading-tight sm:text-[36px]">{hitos.length === 1 ? 'Has conseguido un hito nuevo' : `Has conseguido ${hitos.length} hitos nuevos`}</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{hitos.slice(0, 4).map((h, i) => (
        <li key={h.id} className="flex items-center gap-3 rounded-[18px] bg-white/[.07] py-2.5 pl-2.5 pr-4 ring-1 ring-white/10">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-melocoton text-azul motion-safe:animate-[sello_.7s_cubic-bezier(.2,1.6,.4,1)_both]" style={{ animationDelay: `${300 + i * 140}ms` }}><h.I className="h-5 w-5" /></span>
          <span><b className="block text-[14.5px]">{h.t}</b><span className="text-[12.5px] text-white/60">{h.x}</span></span>
        </li>))}
      </ul>
      {hitos.length > 4 && <p className="mt-4 text-[14px] text-white/60">Y {hitos.length - 4} más. Los tienes marcados como «Nuevo» aquí abajo.</p>}
    </section>
  )
}

// Lo que pagaste tú, sobre la franja de lo que paga la gente
function TusPrecios({ mios }: { mios: MiPrecio[] }) {
  const bien = mios.filter(m => m.nivel === 'bien').length, caro = mios.filter(m => m.nivel === 'caro').length
  return (
    <section className="mt-14" aria-labelledby="t-precios">
      <h2 id="t-precios" className="display text-[30px] leading-none sm:text-[38px]">¿Pagaste bien?</h2>
      <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-[#5f594d]">{bien ? `En ${bien} de tus ${mios.length} precios pagaste menos de lo habitual.` : caro ? `En ${caro} de tus ${mios.length} precios pagaste por encima de lo habitual: tu factura avisa al siguiente.` : 'Tus precios están dentro de lo que paga la gente.'} La franja verde es donde está la mitad de lo que se paga hoy por ese trabajo.</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2">{mios.slice(0, 8).map((m, i) => <FranjaMia key={`${m.sector}/${m.k}/${i}`} m={m} />)}</div>
    </section>
  )
}
function FranjaMia({ m }: { m: MiPrecio }) {
  const [ref, visto] = useVisto<HTMLAnchorElement>()
  const lo = Math.min(m.min, m.precio) * 0.92, hi = Math.max(m.max, m.precio) * 1.06
  const x = (v: number) => Math.max(4, Math.min(96, ((v - lo) / (hi - lo || 1)) * 100))
  const T = { bien: ['Buen precio', 'bg-[#7FB596]/22 text-[#2f6b4b]'], normal: ['Lo habitual', 'bg-[#efe5d4] text-azul'], caro: ['Por encima', 'bg-melocoton/35 text-[#8f4517]'] }[m.nivel]
  return (
    <a ref={ref} href={url(`${m.sector}/${m.k}`)} className={cn('group block rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] transition-shadow hover:shadow-[0_24px_50px_-32px_rgba(31,42,72,.4)]', visto && 'pp-cmp-visto')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="truncate text-[16px] font-semibold">{m.nombre}</p><p className="text-[13px] text-[#8a7f6e]">Lo habitual: {dinero(m.med)}</p></div>
        <div className="text-right"><p className="text-[22px] leading-none" style={LED_FUENTE}>{dinero(m.precio)}</p><span className={cn('mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11.5px] font-semibold', T[1])}>{T[0]}</span></div>
      </div>
      <div className="relative mx-2 mt-6 h-2.5 rounded-full bg-[#f1e9dc]">
        <span className="pp-cmp-banda absolute inset-y-0 origin-left rounded-full bg-[#7FB596]/60" style={{ left: `${x(m.p25)}%`, width: `${x(m.p75) - x(m.p25)}%` }} />
        <span className="pp-cmp-raya absolute -top-1.5 h-[22px] w-[3px] -translate-x-1/2 rounded-full bg-azul dark:bg-[#E3E9F9]" style={{ left: `${x(m.med)}%` }} />
        <span className="pp-cmp-marca absolute top-1/2" style={{ ['--x' as string]: `${x(m.precio)}%` }}><span className="block h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C9662F] ring-[3px] ring-white shadow dark:ring-[#141824]" /></span>
      </div>
      <p className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-azul/70 group-hover:text-azul">Ver todos sus precios<ArrowRight className="h-3.5 w-3.5" /></p>
    </a>)
}

function TarjetaFactura({ f, i, max }: { f: Fila; i: number; max: number }) {
  const e = ESTADOS[f.d.estado] ?? ESTADOS.pendiente, I = ICONOS_SECTOR[f.d.sector] ?? Receipt
  const t = f.d.trabajos, pub = f.d.estado === 'publicado'
  const [ref, visto] = useVisto<HTMLLIElement>()
  return (
    <li ref={ref} className={cn('min-w-0', visto && 'pp-cmp-entra')} style={{ animationDelay: `${(i % 2) * 90}ms` }}>
      <a href={url(`mi-factura/${f.id}`)} onClick={ev => { if (!prueba()) return; ev.preventDefault(); ir(`mi-factura/${f.id}`) }} className="group relative flex h-full flex-col bg-white px-5 pb-8 pt-5 transition-transform duration-300 hover:-translate-y-0.5 sm:px-6" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG, filter: 'drop-shadow(0 14px 22px rgba(31,42,72,.08))', borderRadius: '20px 20px 0 0' }}>
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-suave"><I className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1 pr-28">
            <p className="truncate text-[16.5px] font-semibold leading-snug">{t[0]?.nombre || 'Factura'}{t.length > 1 ? <span className="font-normal text-[#8a7f6e]"> y {t.length - 1} más</span> : null}</p>
            <p className="mt-0.5 text-[13.5px] text-[#8a7f6e]">{nombreSector(f.d.sector)}{f.d.provincia ? ` · ${nombreProvincia(f.d.provincia)}` : ''} · {fecha(f.d.subida)}</p>
          </div>
        </div>
        <span className={cn('absolute right-5 top-5 inline-flex rotate-[-6deg] items-center gap-1.5 rounded-[8px] border-2 px-2 py-0.5 text-[11.5px] font-black uppercase tracking-[.05em]', e.borde, visto && 'motion-safe:animate-[sello_.6s_cubic-bezier(.2,1.6,.4,1)_both]')} style={{ animationDelay: `${250 + (i % 2) * 90}ms` }}>
          {e.vivo ? <span className="h-1.5 w-1.5 rounded-full bg-current motion-safe:animate-[respira_1.6s_ease-in-out_infinite]" /> : <e.I className="h-3.5 w-3.5" />}{e.sello}
        </span>
        <ul className="mt-4 space-y-1.5 border-t border-dashed border-[#DCCFBA] pt-3 text-[13.5px]">
          {t.slice(0, 3).map((x, j) => <li key={j} className="flex items-baseline gap-2"><span className="min-w-0 truncate text-[#5f594d]">{x.nombre}</span><span className="min-w-[12px] flex-1 translate-y-[-3px] border-b border-dotted border-[#CDBFA8]" /><span className="font-semibold tabular-nums">{x.precio != null ? dinero(x.precio) : '—'}</span></li>)}
          {t.length > 3 && <li className="text-[12.5px] text-[#8a7f6e]">y {t.length - 3} más</li>}
        </ul>
        <div className="mt-4 flex items-end justify-between gap-4 border-t border-dashed border-[#DCCFBA] pt-3">
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] text-[#8a7f6e]">{pub ? 'Personas ayudadas' : f.d.estado === 'rechazado' ? 'No se publicó' : 'Se publicará tras revisarla'}</p>
            <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[#f1e8da]">{pub && <Barra p={(f.d.consultas / max) * 100} className="bg-[linear-gradient(90deg,#E8894F,#F0A979)]" retraso={200} />}</span>
          </div>
          <p className={cn('text-[34px] leading-none', pub ? 'text-azul' : 'text-azul/25')} style={LED_FUENTE}>{pub ? <Cuenta v={f.d.consultas} retraso={200} /> : '—'}</p>
        </div>
        <p className="mt-3 inline-flex items-center gap-1 text-[13.5px] font-medium">Ver detalle<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></p>
      </a>
    </li>)
}

// Las provincias donde has aportado, encendidas en el mapa
function MapaMio({ provincias }: { provincias: Map<string, number> }) {
  const tema = useTema(), osc = tema === 'oscuro'
  const [ref, visto] = useVisto<HTMLDivElement>()
  const lista = [...provincias.entries()].sort((a, b) => b[1] - a[1])
  return (
    <div ref={ref} className="rounded-[26px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-7">
      <h2 className="text-[20px] font-semibold">Dónde has aportado</h2>
      <p className="mt-1 text-[14px] text-[#6b6455]">{provincias.size === 1 ? 'Tus precios ayudan a quien vive en esta provincia.' : `Tus precios ayudan en ${provincias.size} provincias.`}</p>
      <svg viewBox={M.vb} className="mt-4 w-full" role="img" aria-label={`Mapa con tus provincias: ${lista.map(([c]) => nombreProvincia(c)).join(', ')}`}>
        {M.prov.map(p => { const mia = provincias.has(p.c); return <path key={p.c} d={p.d} fill={mia ? (osc ? '#F0A979' : '#C9662F') : (osc ? '#232a3d' : '#F1EADD')} stroke={osc ? '#141824' : '#fff'} strokeWidth={1.1} className={mia && visto ? 'pp-mapa-mia' : undefined} style={mia ? { transformOrigin: `${p.x}px ${p.y}px` } : undefined} /> })}
        <path d={M.canarias} fill="none" stroke={osc ? '#3a4258' : '#d8cbb3'} strokeWidth={1} strokeDasharray="4 5" />
        {visto && M.prov.filter(p => provincias.has(p.c)).map((p, i) => <circle key={p.c} cx={p.x} cy={p.y} r={10} fill="none" stroke={osc ? '#F0A979' : '#C9662F'} strokeWidth={2} className="pp-mapa-onda" style={{ animationDelay: `${600 + i * 200}ms`, transformOrigin: `${p.x}px ${p.y}px` }} />)}
      </svg>
      <ul className="mt-3 flex flex-wrap gap-2">{lista.map(([c, n]) => <li key={c} className="rounded-full bg-suave px-3 py-1 text-[13px]"><b className="font-semibold">{nombreProvincia(c)}</b> · {n} {n === 1 ? 'factura' : 'facturas'}</li>)}</ul>
    </div>)
}

// El siguiente paso, según lo que tengas a medias
function Siguiente({ fs, pendientes, logros }: { fs: Fila[]; pendientes: { s: string; k: string; nombre: string }[]; logros: Record<string, number> }) {
  const tarjetas: { I: typeof Check; t: string; d: string; a: () => void; cta: string; fuerte?: boolean }[] = []
  for (const p of pendientes.slice(0, 2)) tarjetas.push({ I: Receipt, t: `¿Ya pagaste ${p.nombre.toLowerCase()}?`, d: 'Lo comprobaste aquí antes de pagar. Sube la factura y sumará a tus aportaciones.', a: () => ir('subir'), cta: 'Subir la factura', fuerte: true })
  if (!fs.length && !pendientes.length) tarjetas.push({ I: FileUp, t: 'Sube tu primera factura', d: 'Cualquier sector: taller, dentista, veterinario, reformas… Te decimos al momento si pagaste bien.', a: () => ir('subir'), cta: 'Subir factura', fuerte: true })
  if (!logros.comparar) tarjetas.push({ I: Scale, t: '¿Te han dado varios presupuestos?', d: 'Súbelos y te decimos cuál conviene y qué incluye cada uno.', a: () => ir('comparar-presupuestos'), cta: 'Comparar presupuestos' })
  const conGuia = fs.flatMap(f => f.d.trabajos.map(t => ({ s: f.d.sector, k: t.clave }))).find(x => guiaDe(x.s, x.k))
  if (conGuia) { const g = guiaDe(conGuia.s, conGuia.k)!; tarjetas.push({ I: BookOpen, t: g.titulo, d: 'La guía de algo que ya pagaste: qué entra en el precio y qué preguntar la próxima vez.', a: () => ir(`${conGuia.s}/${conGuia.k}`), cta: 'Leer la guía' }) }
  else tarjetas.push({ I: BookOpen, t: 'Guías de precios', d: 'Cuánto cuesta cada trabajo, de qué depende y qué preguntar antes de aceptar.', a: () => ir('guias'), cta: 'Ver las guías' })
  if (fs.length) tarjetas.push({ I: FileUp, t: 'Sube otra factura', d: 'Cada una suma 20 puntos y ayuda al siguiente que tenga que pagar lo mismo.', a: () => ir('subir'), cta: 'Subir otra' })
  return (
    <section className="mt-14" aria-labelledby="t-siguiente">
      <h2 id="t-siguiente" className="display text-[30px] leading-none sm:text-[38px]">Tu siguiente paso</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{tarjetas.slice(0, 3).map(x => (
        <li key={x.t}><button type="button" onClick={x.a} className={cn('group flex h-full w-full flex-col rounded-[22px] p-5 text-left transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5', x.fuerte ? 'bg-azul text-suave hover:shadow-[0_24px_50px_-28px_rgba(31,42,72,.7)]' : 'bg-white ring-1 ring-[#eadfce] hover:shadow-[0_24px_50px_-32px_rgba(31,42,72,.4)]')} data-tema-fijo={x.fuerte ? '' : undefined}>
          <span className={cn('grid h-11 w-11 place-items-center rounded-full', x.fuerte ? 'bg-melocoton text-azul' : 'bg-suave')}><x.I className="h-5 w-5" /></span>
          <b className="mt-4 text-[16.5px] leading-snug">{x.t}</b>
          <span className={cn('mt-1.5 flex-1 text-[14px] leading-relaxed', x.fuerte ? 'text-suave/70' : 'text-[#5f594d]')}>{x.d}</span>
          <span className={cn('mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold', x.fuerte && 'text-melocoton')}>{x.cta}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
        </button></li>))}
      </ul>
    </section>)
}
