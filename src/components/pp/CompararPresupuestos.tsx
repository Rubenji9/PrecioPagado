// Comparar presupuestos: subes 2 o 3 presupuestos del mismo trabajo, la IA lee cada uno (como en «Revisar
// presupuesto») y los ponemos lado a lado. Con el lenguaje del resto de la web: cada presupuesto es un ticket que
// sale de la impresora, los totales en LED, el sello en el más barato y cada trabajo sobre la franja de lo que
// paga la gente. No se publica nada: los archivos se borran solos a los 2 días.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, FileUp, ListChecks, Plus, Scale, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react'
import { subirFactura, leerFactura, validarFichero, firebaseActivo, type Lectura } from '@/lib/firebase'
import { analizarLectura, NIVEL, type Fila } from './RevisarPresupuesto'
import { nombreSector } from '@/lib/comprobar'
import { eur, redondo } from '@/lib/datos'
import { medir } from '@/lib/medir'
import { ir } from '@/lib/ruta'
import { useTema } from '@/lib/tema'
import { LED_FUENTE } from './Led'
import { Cuenta } from './Animados'
import { cn } from '@/lib/utils'

const MAX = 3
type Hueco = { id: number; f: File | null; fase: 'leyendo' | 'listo' | 'error'; lectura?: Lectura; error?: string }
type Pres = { id: number; n: number; sub: string; total: number; sector: string; filas: Fila[]; lineas: { concepto: string; importe: number }[] }
type FilaComp = { clave: string; nombre: string; med?: number; p25?: number; p75?: number; min?: number; max?: number; celdas: (Fila | null)[] }
const quitarTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const claveFila = (f: Fila) => f.op ? `${f.op.sector}/${f.op.k}` : quitarTildes(f.nombre)
const dinero = (v: number) => eur(redondo(v))
const quieto = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
// Un color por presupuesto, el mismo en el ticket, en la franja y en el texto
const COLOR = { claro: ['#1F2A48', '#C9662F', '#2F7D58'], oscuro: ['#9FB2EA', '#F0A979', '#7FB596'] }
const ZIGZAG = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 14px 100%'
const PUNTO: Record<Fila['nivel'], string> = { bien: '#4f9a72', normal: '#b8a98f', caro: '#E08A55', muy: '#D9622B', pocos: '#b8a98f', sin: '#cfc3ad' }

// Se activa cuando el elemento entra en pantalla (para que las animaciones de abajo no pasen sin verlas)
function useVisto<T extends HTMLElement>() {
  const ref = useRef<T>(null), [visto, setVisto] = useState(quieto)
  useEffect(() => {
    if (visto || !ref.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisto(true); io.disconnect() } }, { threshold: 0.25 })
    io.observe(ref.current); return () => io.disconnect()
  }, [visto])
  return [ref, visto] as const
}

// Desde la portada se puede llegar directamente al ejemplo
export const abrirEjemplo = { v: false }

// Ejemplo para ver cómo funciona sin subir nada (presupuestos inventados, marcados como ejemplo)
const L = (total: number, trabajos: Lectura['trabajos'], comunes: Lectura['comunes'] = []): Lectura => ({ es_valido: true, tipo_documento: 'presupuesto', sector: 'talleres', total, trabajos, comunes, dudas: [] })
const EJEMPLO: Lectura[] = [
  L(1527, [{ clave: 'embrague', nombre: 'Cambio de embrague con volante bimasa', lineas: [{ concepto: 'Kit de embrague', importe: 310, tipo: 'pieza' }, { concepto: 'Volante bimasa', importe: 520, tipo: 'pieza' }, { concepto: 'Mano de obra (6 h)', importe: 420, tipo: 'mano_obra' }, { concepto: 'Líquido de embrague', importe: 12, tipo: 'pieza' }] }], [{ concepto: 'IVA', importe: 265 }]),
  L(865, [{ clave: 'embrague', nombre: 'Kit de embrague (sin volante bimasa)', lineas: [{ concepto: 'Kit de embrague', importe: 285, tipo: 'pieza' }, { concepto: 'Mano de obra (5,5 h)', importe: 330, tipo: 'mano_obra' }] }, { clave: 'aceite', nombre: 'Cambio de aceite y filtro', lineas: [{ concepto: 'Aceite 5W30 (4,5 l)', importe: 54, tipo: 'pieza' }, { concepto: 'Filtro de aceite', importe: 14, tipo: 'pieza' }, { concepto: 'Mano de obra', importe: 25, tipo: 'mano_obra' }] }], [{ concepto: 'Gestión de residuos', importe: 7 }, { concepto: 'IVA', importe: 150 }]),
  L(1180, [{ clave: 'embrague', nombre: 'Sustitución de embrague y bimasa', lineas: [{ concepto: 'Kit embrague con bimasa', importe: 690, tipo: 'pieza' }, { concepto: 'Mano de obra', importe: 285, tipo: 'mano_obra' }] }], [{ concepto: 'IVA', importe: 205 }]),
]

export function CompararPresupuestos() {
  const [huecos, setHuecos] = useState<Hueco[]>([]), [aviso, setAviso] = useState(''), [ejemplo, setEjemplo] = useState(false), [vuelta, setVuelta] = useState(0)
  const sig = useRef(1), medido = useRef(false), resultados = useRef<HTMLDivElement>(null)
  const leer = (h: Hueco) => {
    ;(async () => {
      try {
        if (!firebaseActivo || location.protocol !== 'https:' || /claude/.test(location.hostname)) throw new Error('La lectura automática funciona en la web publicada. Aquí puedes ver el ejemplo.')
        const s = await subirFactura(h.f!)
        const l = await leerFactura(s.id)
        if (l.banco || !l.es_valido || !(l.trabajos?.length)) throw new Error('No hemos encontrado trabajos con precio. Prueba con una foto más nítida del presupuesto entero.')
        setHuecos(xs => xs.map(x => x.id === h.id ? { ...x, fase: 'listo', lectura: l } : x))
      } catch (e) {
        const m = (e as Error).message || ''
        setHuecos(xs => xs.map(x => x.id === h.id ? { ...x, fase: 'error', error: /límite|demasiad/i.test(m) ? 'Hemos llegado al límite de lecturas por ahora. Prueba dentro de un rato.' : m.startsWith('La lectura') || m.startsWith('No hemos') ? m : 'No hemos podido leerlo. Inténtalo de nuevo en un momento.' } : x))
      }
    })()
  }
  const anadir = (fs: File[]) => {
    setAviso('')
    const base = ejemplo ? [] : huecos
    if (ejemplo) setEjemplo(false)
    const libres = MAX - base.length
    const buenos: File[] = []
    for (const f of fs) { const m = validarFichero(f); if (m) setAviso(`${f.name}: ${m}`); else buenos.push(f) }
    if (buenos.length > libres) setAviso(`Como mucho ${MAX} presupuestos a la vez: hemos cogido ${libres === 1 ? 'el primero' : `los ${libres} primeros`}.`)
    const nuevos = buenos.slice(0, libres).map(f => ({ id: sig.current++, f, fase: 'leyendo' as const }))
    if (!nuevos.length) return
    setHuecos([...base, ...nuevos]); setVuelta(v => v + 1)
    nuevos.forEach(leer)
  }
  const verEjemplo = () => {
    setAviso(''); setEjemplo(true); setVuelta(v => v + 1)
    setHuecos(EJEMPLO.map(l => ({ id: sig.current++, f: null, fase: 'listo', lectura: l })))
    setTimeout(() => resultados.current?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }), 700)
  }
  const quitar = (id: number) => setHuecos(xs => xs.filter(x => x.id !== id))
  useEffect(() => { if (abrirEjemplo.v) { abrirEjemplo.v = false; verEjemplo() } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pres: Pres[] = useMemo(() => huecos.filter(h => h.fase === 'listo' && h.lectura).map(h => {
    const r = analizarLectura(h.lectura!)
    const lineas = [...(h.lectura!.trabajos ?? []).flatMap(t => t.lineas.map(z => ({ concepto: z.concepto, importe: z.importe }))), ...(h.lectura!.comunes ?? [])]
    return { id: h.id, n: huecos.findIndex(x => x.id === h.id) + 1, sub: h.lectura!.negocio || h.f?.name || '', total: r.total, sector: r.sector, filas: r.filas, lineas }
  }), [huecos])
  const leyendo = huecos.some(h => h.fase === 'leyendo')
  const listos = pres.length >= 2 && !leyendo
  useEffect(() => { if (listos && !ejemplo && !medido.current) { medido.current = true; medir('comparar_presupuestos', { n: pres.length, sector: pres[0].sector }) } }, [listos, ejemplo, pres])
  // Cuando terminan de leerse los tuyos, baja a la comparación
  const antes = useRef(false)
  useEffect(() => { if (listos && !antes.current && !ejemplo) resultados.current?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }); antes.current = listos }, [listos, ejemplo])

  return (
    <main className="bg-suave text-azul">
      <section className="bg-[linear-gradient(180deg,#F4EBDD_0%,#EADBC5_100%)]">
        <div className="mx-auto max-w-[1100px] px-4 pb-12 pt-10 sm:px-8 sm:pt-14">
          <p className="pp-cmp-entra text-[14px] font-medium text-[#8a7f6e]">Gratis · sin registro · no se publica nada</p>
          <h1 className="pp-cmp-entra display mt-2 max-w-[820px] text-[40px] leading-[1.02] sm:text-[62px]" style={{ animationDelay: '60ms' }}>¿Cuál de tus presupuestos conviene?</h1>
          <p className="pp-cmp-entra mt-4 max-w-2xl text-[17px] leading-relaxed text-[#4a4538]" style={{ animationDelay: '120ms' }}>Sube 2 o 3 presupuestos del mismo trabajo. Los leemos línea a línea, los ponemos lado a lado y comparamos cada partida con lo que paga la gente de verdad.</p>
          <Bandeja huecos={huecos} ejemplo={ejemplo} anadir={anadir} quitar={quitar} />
          {aviso && <p role="alert" className="mt-3 text-[14px] font-medium text-[#b9542b]">{aviso}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-[#6b6455]">
            {!ejemplo && !huecos.length && <button type="button" onClick={verEjemplo} className="font-semibold text-azul underline decoration-azul/30 underline-offset-4 hover:decoration-azul">Ver un ejemplo antes</button>}
            {ejemplo && <span className="rounded-full bg-white/70 px-3 py-1 font-medium text-azul">Estás viendo un ejemplo con presupuestos inventados</span>}
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#4f7d63]" />Los archivos se borran solos a los 2 días</span>
          </div>
        </div>
      </section>
      <div ref={resultados} className="scroll-mt-20">
        {listos ? <Comparacion key={vuelta} pres={pres} ejemplo={ejemplo} /> : <ComoFunciona />}
      </div>
    </main>
  )
}

// Tres huecos de ticket: vacíos, leyendo (con el escáner pasando) o leídos (con su total)
function Bandeja({ huecos, ejemplo, anadir, quitar }: { huecos: Hueco[]; ejemplo: boolean; anadir: (fs: File[]) => void; quitar: (id: number) => void }) {
  const [encima, setEncima] = useState(false)
  const tema = useTema()
  const slots = Array.from({ length: MAX }, (_, i) => huecos[i] ?? null)
  const soltar = { onDragOver: (e: React.DragEvent) => { e.preventDefault(); setEncima(true) }, onDragLeave: () => setEncima(false), onDrop: (e: React.DragEvent) => { e.preventDefault(); setEncima(false); anadir([...e.dataTransfer.files]) } }
  const entrada = <input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) anadir(fs) }} />
  return (
    <div className={cn('-m-2 mt-6 grid gap-3 rounded-[28px] p-2 transition-colors sm:grid-cols-3', encima && 'bg-white/50 ring-2 ring-azul/30')} {...soltar}>
      {slots.map((h, i) => {
        const c = COLOR[tema][i]
        if (!h) {
          const primero = i === huecos.length
          return (
            <label key={`v${i}`} className={cn('pp-cmp-entra group relative flex min-h-[112px] cursor-pointer items-center gap-4 rounded-[20px] border-2 border-dashed px-5 py-4 transition-[border-color,background-color,transform] duration-300 hover:-translate-y-0.5 sm:min-h-[180px] sm:flex-col sm:justify-center sm:text-center', primero ? 'border-azul/35 bg-white/80 hover:border-azul/60 hover:bg-white' : 'border-[#d9cbb4] bg-white/35 hover:border-azul/40 hover:bg-white/70')} style={{ animationDelay: `${180 + i * 70}ms` }}>
              <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full transition-transform duration-300 group-hover:rotate-90', primero ? 'bg-azul text-white' : 'bg-[#efe5d4] text-azul')}><Plus className="h-5 w-5" /></span>
              <span>
                <b className="block text-[16px]">Presupuesto {i + 1}</b>
                <span className="block text-[13.5px] text-[#6b6455]">{primero ? (i === 0 ? 'Foto o PDF. Puedes elegir varios a la vez' : 'Añade otro para comparar') : i === 2 ? 'Opcional' : 'Foto o PDF'}</span>
              </span>
              {entrada}
            </label>)
        }
        return (
          <div key={h.id} className="pp-cmp-entra relative min-h-[112px] overflow-hidden rounded-t-[20px] bg-white px-5 pb-7 pt-4 shadow-[0_18px_34px_-26px_rgba(31,42,72,.55)] sm:min-h-[180px]" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG }}>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold"><span className="grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold text-white" style={{ background: c }}>{i + 1}</span>{ejemplo ? 'Ejemplo' : 'Presupuesto'}</span>
              {!ejemplo && h.fase !== 'leyendo' && <button type="button" onClick={() => quitar(h.id)} aria-label={`Quitar el presupuesto ${i + 1}`} className="grid h-8 w-8 place-items-center rounded-full text-[#8a7f6e] hover:bg-suave hover:text-azul"><Trash2 className="h-4 w-4" /></button>}
            </div>
            {h.fase === 'leyendo' && <>
              <div className="mt-3 space-y-2" aria-hidden>{[78, 56, 68, 44].map((w, j) => <div key={j} className="h-2 rounded-full bg-[#efe5d4] animate-[respira_1.8s_ease-in-out_infinite]" style={{ width: `${w}%`, animationDelay: `${j * .2}s` }} />)}</div>
              <span aria-hidden className="pp-cmp-escaner pointer-events-none absolute inset-x-0 top-0 h-10" />
              <p role="status" className="mt-4 text-[13.5px] font-medium text-[#6b6455]">Leyendo cada línea…</p>
            </>}
            {h.fase === 'error' && <p className="mt-3 flex gap-2 text-[13.5px] leading-snug text-[#9b3b14]"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{h.error}</p>}
            {h.fase === 'listo' && h.lectura && <div className="pp-cmp-leido">
              <p className="mt-2 truncate text-[12.5px] text-[#8a7f6e]" title={h.lectura.negocio || h.f?.name || ''}>{h.lectura.negocio || h.f?.name || `${h.lectura.trabajos.length} trabajos`}</p>
              <p className="mt-3 text-[30px] leading-none sm:text-[34px]" style={LED_FUENTE}><Cuenta v={Math.round(h.lectura.total)} ms={700} fmt={x => dinero(x)} /></p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] text-[#2f6b4b]"><Check className="h-3.5 w-3.5" />Leído · {h.lectura.trabajos.length} {h.lectura.trabajos.length === 1 ? 'trabajo' : 'trabajos'}</p>
            </div>}
          </div>)
      })}
    </div>
  )
}

function ComoFunciona() {
  const pasos: [string, string][] = [
    ['Sube 2 o 3 presupuestos', 'Del mismo trabajo y de sitios distintos. Vale una foto con el móvil o el PDF que te mandaron.'],
    ['Los leemos línea a línea', 'Separamos cada trabajo, repartimos el IVA y los gastos comunes, y lo comparamos con lo que paga la gente.'],
    ['Te decimos cuál conviene', 'Cuál sale más barato, qué incluye uno y el otro no, y qué preguntar antes de aceptar.'],
  ]
  return (
    <section aria-label="Cómo funciona" className="mx-auto max-w-[1100px] px-4 pb-16 pt-12 sm:px-8">
      <ol className="grid gap-3 sm:grid-cols-3">{pasos.map(([t, d], i) => (
        <li key={t} className="relative rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce]">
          <span className="text-[34px] leading-none text-[#d9cbb4]" style={LED_FUENTE}>{i + 1}</span>
          <p className="mt-3 text-[17px] font-semibold">{t}</p><p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5f594d]">{d}</p>
        </li>))}
      </ol>
      <p className="mt-6 max-w-2xl text-[14.5px] leading-relaxed text-[#5f594d]">¿Solo tienes uno? <button type="button" onClick={() => ir('subir')} className="font-semibold underline decoration-azul/30 underline-offset-4">Súbelo aquí</button> y lo revisamos solo, o mira las <a href="/guias" className="font-semibold underline decoration-azul/30 underline-offset-4">guías de precios</a> para saber qué preguntar.</p>
    </section>
  )
}

function Comparacion({ pres, ejemplo }: { pres: Pres[]; ejemplo: boolean }) {
  const tema = useTema(), col = COLOR[tema]
  const filas: FilaComp[] = useMemo(() => {
    const m = new Map<string, FilaComp>()
    pres.forEach((p, i) => p.filas.forEach(f => {
      const k = claveFila(f), x = m.get(k) ?? { clave: k, nombre: f.op?.nombre ?? f.nombre, med: f.med, p25: f.p25, p75: f.p75, min: f.min, max: f.max, celdas: pres.map(() => null) }
      const prev = x.celdas[i]
      x.celdas[i] = prev ? { ...prev, precio: prev.precio + f.precio } : f
      m.set(k, x)
    }))
    // Primero lo que tienen todos
    return [...m.values()].sort((a, b) => b.celdas.filter(Boolean).length - a.celdas.filter(Boolean).length)
  }, [pres])
  const comunes = filas.filter(f => f.celdas.every(Boolean)), mismos = comunes.length === filas.length
  const sectores = new Set(pres.map(p => p.sector))
  const base = mismos ? pres.map(p => p.total) : pres.map((_, i) => comunes.reduce((a, f) => a + f.celdas[i]!.precio, 0))
  const iBarato = comunes.length && sectores.size === 1 ? base.indexOf(Math.min(...base)) : -1
  const diff = iBarato >= 0 ? Math.max(...base) - base[iBarato] : 0
  const hayGanador = iBarato >= 0 && diff >= 1
  const barato = iBarato >= 0 ? pres[iBarato] : null
  const carosBarato = barato ? barato.filas.filter(f => f.nivel === 'caro' || f.nivel === 'muy') : []
  const soloEn = filas.filter(f => !f.celdas.every(Boolean)).map(f => ({ ...f, quien: pres.map((_, i) => f.celdas[i] ? i : -1).filter(i => i >= 0) }))

  // En el móvil los tickets van en carrusel: cuando se han impreso, se desliza hasta el más barato
  const carrusel = useRef<HTMLDivElement>(null), [visible, setVisible] = useState(0)
  useEffect(() => {
    if (!hayGanador || iBarato === 0) return
    const t = setTimeout(() => { const el = carrusel.current; if (el && el.scrollWidth > el.clientWidth + 4) el.scrollTo({ left: (el.scrollWidth / pres.length) * iBarato - 8, behavior: quieto() ? 'auto' : 'smooth' }) }, 250 + (pres.length - 1) * 380 + 1700)
    return () => clearTimeout(t)
  }, [hayGanador, iBarato, pres.length])
  let titular: React.ReactNode = '', texto = ''
  if (sectores.size > 1) { titular = 'Son presupuestos de cosas distintas'; texto = 'Uno parece de un sector y otro de otro. Para comparar, sube presupuestos del mismo trabajo.' }
  else if (!comunes.length) { titular = 'No tienen ningún trabajo en común'; texto = 'Cada presupuesto incluye cosas distintas, así que no se pueden comparar. Pide que te presupuesten lo mismo.' }
  else if (!hayGanador) { titular = 'Cuestan prácticamente lo mismo'; texto = 'Fíjate en lo que incluye cada uno, la garantía y las piezas antes de decidir.' }
  else {
    titular = <>El <Marca c={col[iBarato]}>presupuesto {barato!.n}</Marca> sale más barato{mismos ? '' : ' en lo que tienen en común'}</>
    texto = mismos
      ? (carosBarato.length ? `Aun así, ${carosBarato.map(f => f.nombre.toLowerCase()).join(' y ')} está por encima de lo que paga la gente: pregunta antes de aceptar.` : barato!.filas.every(f => f.nivel === 'bien' || f.nivel === 'normal') ? 'Y todo lo que incluye está dentro de lo que paga la gente.' : 'Abajo tienes cada trabajo comparado con lo que paga la gente.')
      : `Pero no incluyen lo mismo: ${soloEn.map(f => f.nombre.toLowerCase()).join(', ')} solo ${soloEn.length === 1 ? 'aparece' : 'aparecen'} en algunos. Pide que te presupuesten lo mismo para comparar de verdad.`
  }

  return (
    <div className="pp-cmp mx-auto max-w-[1100px] px-4 pb-16 pt-10 sm:px-8">
      {ejemplo && <p className="pp-cmp-entra mb-5 rounded-[14px] bg-[#fbf3e6] px-4 py-3 text-[14px]">Ejemplo con presupuestos inventados de un embrague. La comparación con lo que paga la gente sí usa nuestros datos reales.</p>}

      {/* Marcador */}
      <section aria-label="Resultado" className="pp-cmp-entra relative overflow-hidden rounded-[28px] bg-[#131a2e] p-6 text-suave sm:p-8" data-tema-fijo>
        <div className="grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="text-[13.5px] font-medium text-white/55">{nombreSector([...sectores][0])} · {pres.length} presupuestos comparados</p>
            <h2 className="display mt-2 text-[30px] leading-[1.06] sm:text-[44px]">{titular}</h2>
            {texto && <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-white/75">{texto}</p>}
          </div>
          {hayGanador && <div className="rounded-[20px] bg-white/[.06] px-5 py-4 ring-1 ring-white/10 md:text-right">
            <p className="text-[12.5px] font-medium text-white/55">Te ahorras frente al más caro</p>
            <p className="mt-1 text-[48px] leading-none text-melocoton sm:text-[60px]" style={{ ...LED_FUENTE, textShadow: '0 0 24px rgba(240,169,121,.45)' }}><Cuenta v={Math.round(diff)} ms={1400} fmt={x => dinero(x)} /></p>
          </div>}
        </div>
      </section>

      {/* Los tickets */}
      <section aria-label="Los presupuestos, lado a lado" className="mt-10">
        <h3 className="text-[20px] font-semibold">Lado a lado</h3>
        <p className="mt-1 text-[14px] text-[#6b6455]">Cada trabajo con su precio. El IVA y los gastos comunes ya están repartidos para comparar con lo que paga la gente.</p>
        <div className="relative mt-5">
          <div aria-hidden className="relative z-10 hidden h-12 items-center justify-between rounded-[16px] bg-azul px-5 shadow-[0_14px_30px_-14px_rgba(31,42,72,.6)] md:flex" data-tema-fijo>
            <span className="flex items-center gap-2 text-[12px] font-semibold text-white/70"><span className="pp-cmp-luz h-2 w-2 rounded-full" />Comparando</span>
            <span className="flex gap-1">{pres.map((_, i) => <span key={i} className="h-1.5 w-6 rounded-full" style={{ background: COLOR.oscuro[i] }} />)}</span>
          </div>
          <div aria-hidden className="relative mx-4 -mt-2 hidden h-2.5 rounded-b-[6px] bg-noche md:block" />
          <div ref={carrusel} onScroll={e => { const el = e.currentTarget, w = el.scrollWidth / pres.length; setVisible(Math.round(el.scrollLeft / w)) }} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 md:mx-4 md:-mt-1 md:grid md:overflow-visible md:px-3 md:pb-6 [scrollbar-width:none] md:[grid-template-columns:var(--c)]" style={{ ['--c' as string]: `repeat(${pres.length}, minmax(0, 1fr))` }}>
            {pres.map((p, i) => <Ticket key={p.id} p={p} i={i} n={pres.length} filas={filas} color={col[i]} gana={hayGanador && i === iBarato} sello="Más barato" />)}
          </div>
          <div className="flex justify-center gap-2 pb-2 md:hidden" aria-hidden>{pres.map((_, i) => <span key={i} className={cn('h-2 rounded-full transition-all duration-300', i === visible ? 'w-6' : 'w-2 opacity-40')} style={{ background: col[i] }} />)}</div>
        </div>
      </section>

      {/* Frente a lo que paga la gente */}
      <section aria-label="Frente a lo que paga la gente" className="mt-6">
        <h3 className="text-[20px] font-semibold">Frente a lo que paga la gente</h3>
        <p className="mt-1 text-[14px] text-[#6b6455]">La franja verde es donde está la mitad de lo que se paga por ese trabajo y la raya, lo habitual. Cada número es uno de tus presupuestos.</p>
        <div className="mt-4 space-y-3">{filas.map(f => <Franja key={f.clave} f={f} col={col} />)}</div>
      </section>

      {soloEn.length > 0 && <section aria-label="Lo que no incluyen todos" className="mt-8 rounded-[24px] bg-[#fbf1e6] p-5 sm:p-6 dark:bg-[#2a2219]">
        <h3 className="flex items-center gap-2 text-[18px] font-semibold"><Scale className="h-5 w-5" />Lo que no incluyen todos</h3>
        <ul className="mt-3 space-y-2.5">{soloEn.map(f => (
          <li key={f.clave} className="flex items-start gap-3 text-[15px] leading-relaxed">
            <span className="mt-0.5 flex shrink-0 -space-x-1">{f.quien.map(i => <span key={i} className="grid h-6 w-6 place-items-center rounded-full text-[11.5px] font-bold text-white ring-2 ring-[#fbf1e6] dark:ring-[#2a2219]" style={{ background: col[i] }}>{pres[i].n}</span>)}</span>
            <span><b>{f.nombre}</b> solo está en {f.quien.length === 1 ? `el presupuesto ${pres[f.quien[0]].n}` : `los presupuestos ${f.quien.map(i => pres[i].n).join(' y ')}`}{f.med != null ? ` (suele costar ${dinero(f.med)})` : ''}. Pregunta al resto si hace falta o si va aparte.</span>
          </li>))}
        </ul>
      </section>}

      <section aria-label="Qué preguntar" className="mt-8">
        <h3 className="flex items-center gap-2 text-[20px] font-semibold"><ListChecks className="h-5 w-5" />Antes de elegir, pregunta</h3>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">{[
          ['Si uno es mucho más barato', '¿qué no incluye? Piezas, horas, gestión de residuos o IVA.'],
          ['Las piezas', '¿son de la misma marca o calidad en todos?'],
          ['La garantía', '¿cuánto dura y te la dan por escrito?'],
          ['El precio', '¿es cerrado o puede subir al empezar el trabajo?'],
        ].map(([a, b]) => <li key={a} className="flex gap-3 rounded-[18px] bg-white p-4 text-[15px] leading-snug ring-1 ring-[#eadfce]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2f7d58]" /><span><b>{a}:</b> {b}</span></li>)}</ul>
      </section>

      <section aria-label="Las líneas de cada presupuesto" className="mt-8">
        <h3 className="text-[20px] font-semibold">Lo que pone cada presupuesto</h3>
        <div className="mt-4 grid items-start gap-3 md:grid-cols-3">{pres.map((p, i) => (
          <details key={p.id} className="group rounded-[20px] bg-white ring-1 ring-[#eadfce] open:shadow-[0_18px_34px_-28px_rgba(31,42,72,.5)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold text-white" style={{ background: col[i] }}>{p.n}</span>{p.lineas.length} líneas</span>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary>
            <ul className="space-y-1.5 border-t border-dashed border-[#e3d8c6] px-4 pb-4 pt-3 text-[14px]">{p.lineas.map((z, j) => <li key={j} className="flex justify-between gap-3"><span className="min-w-0 text-[#4a4538]">{z.concepto}</span><span className="shrink-0 tabular-nums">{dinero(z.importe)}</span></li>)}</ul>
          </details>))}
        </div>
      </section>

      <div className="mt-10 flex flex-col gap-4 rounded-[24px] bg-azul p-6 text-suave sm:flex-row sm:items-center sm:justify-between sm:p-7" data-tema-fijo>
        <span><b className="block text-[19px]">Cuando elijas y lo pagues, sube la factura</b><span className="text-[14.5px] text-suave/70">Así el siguiente que tenga que decidir sabrá lo que se paga de verdad.</span></span>
        <button onClick={() => ir('subir')} className="pildora h-12 shrink-0 gap-2 bg-melocoton px-5 text-[15px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />Subir mi factura<ArrowRight className="h-4 w-4" /></button>
      </div>
    </div>
  )
}

const Marca = ({ c, children }: { c: string; children: React.ReactNode }) => <span className="relative whitespace-nowrap"><span aria-hidden className="pp-cmp-subraya absolute inset-x-0 -bottom-[.04em] h-[.12em] origin-left rounded-full" style={{ background: c === '#1F2A48' ? '#9FB2EA' : c }} />{children}</span>

// Un presupuesto como ticket: sale de la impresora, cuenta el total y, si es el más barato, le cae el sello
function Ticket({ p, i, n, filas, color, gana, sello }: { p: Pres; i: number; n: number; filas: FilaComp[]; color: string; gana: boolean; sello: string }) {
  const retraso = 250 + i * 380
  const [empieza, setEmpieza] = useState(quieto)
  useEffect(() => { const t = setTimeout(() => setEmpieza(true), retraso + 1100); return () => clearTimeout(t) }, [retraso])
  return (
    <div className="w-[82%] shrink-0 snap-center overflow-hidden md:w-auto">
      <div className="pp-cmp-imprime" style={{ animationDelay: `${retraso}ms`, filter: 'drop-shadow(0 14px 22px rgba(31,42,72,.13))' }}>
        <div className="relative bg-white px-5 pb-9 pt-5" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG }}>
          <div className="flex items-center justify-between gap-3 border-b border-dashed border-[#DCCFBA] pb-3">
            <span className="inline-flex min-w-0 items-center gap-2"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white" style={{ background: color }}>{p.n}</span><b className="truncate text-[15px]">Presupuesto {p.n}</b></span>
            <span className="max-w-[45%] truncate text-right text-[11.5px] text-[#8a7f6e]" title={p.sub}>{p.sub}</span>
          </div>
          <ul className="divide-y divide-dotted divide-[#e3d8c6]">
            {filas.map((f, r) => {
              const c = f.celdas[i]
              return (
                <li key={f.clave} className="pp-cmp-linea py-3" style={{ animationDelay: `${retraso + 600 + r * 130}ms` }}>
                  <p className={cn('truncate text-[13px]', c ? 'text-[#5f594d]' : 'text-[#a89d8a] line-through decoration-[#a89d8a]/60')} title={c?.nombre || f.nombre}>{c?.nombre || f.nombre}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    {c ? <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: PUNTO[c.nivel] }} />{NIVEL[c.nivel].t}</span> : <span className="text-[12.5px] font-semibold text-[#b9542b]">No lo incluye</span>}
                    <span className={cn('whitespace-nowrap text-[18px] leading-none', !c && 'text-[#c9bda7]')} style={LED_FUENTE}>{c ? dinero(c.precio) : '—'}</span>
                  </div>
                </li>)
            })}
          </ul>
          <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-[#DCCFBA] pt-3">
            <span className="text-[14px] font-semibold">Total</span>
            <span className="whitespace-nowrap text-[28px] leading-none sm:text-[32px]" style={LED_FUENTE}>{empieza ? <Cuenta v={Math.round(p.total)} ms={900} fmt={x => dinero(x)} /> : dinero(0)}</span>
          </div>
          {gana && <span className="pp-cmp-sello pointer-events-none absolute right-4 top-[58px] whitespace-nowrap rounded-[10px] border-[3px] border-[#2f7d58] bg-white/85 px-2.5 py-1 text-[14px] font-black uppercase tracking-[.06em] text-[#2f7d58] dark:border-[#7FB596] dark:bg-[#141824]/85 dark:text-[#7FB596]" style={{ animationDelay: `${250 + (n - 1) * 380 + 2100}ms` }}>{sello}</span>}
        </div>
      </div>
    </div>
  )
}

// Un trabajo sobre la franja de lo que paga la gente, con un número por presupuesto
function Franja({ f, col }: { f: FilaComp; col: string[] }) {
  const [ref, visto] = useVisto<HTMLDivElement>()
  const precios = f.celdas.map(c => c?.precio).filter((x): x is number => x != null)
  const conDatos = f.med != null && f.p25 != null && f.p75 != null
  const lo = Math.min(...precios, conDatos ? f.min ?? f.p25! : Infinity) * 0.92
  const hi = Math.max(...precios, conDatos ? f.max ?? f.p75! : -Infinity) * 1.06
  const x = (v: number) => Math.max(3, Math.min(97, ((v - lo) / (hi - lo || 1)) * 100))
  // Si dos números caen casi en el mismo sitio, uno sube
  const pos = f.celdas.map((c, i) => c ? { i, v: c.precio, x: x(c.precio) } : null).filter(Boolean) as { i: number; v: number; x: number }[]
  const alto = pos.map((p, k) => pos.slice(0, k).some(q => Math.abs(q.x - p.x) < 7) ? 1 : 0)
  return (
    <div ref={ref} className={cn('rounded-[22px] bg-white p-5 ring-1 ring-[#eadfce] sm:p-6', visto && 'pp-cmp-visto')}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-[16.5px] font-semibold">{f.nombre}</p>
        {conDatos && <p className="text-[13px] text-[#6b6455]">Lo habitual <b className="font-semibold text-azul">{dinero(f.med!)}</b> · la mitad paga entre {dinero(f.p25!)} y {dinero(f.p75!)}</p>}
      </div>
      {conDatos ? <div className="relative mx-3 mt-10 h-3 rounded-full bg-[#f1e9dc]">
        <span className="pp-cmp-banda absolute inset-y-0 origin-left rounded-full bg-[#7FB596]/60" style={{ left: `${x(f.p25!)}%`, width: `${x(f.p75!) - x(f.p25!)}%` }} />
        <span className="pp-cmp-raya absolute -top-1.5 h-6 w-[3px] -translate-x-1/2 rounded-full bg-azul dark:bg-[#E3E9F9]" style={{ left: `${x(f.med!)}%` }} title={`Lo habitual: ${dinero(f.med!)}`} />
        {pos.map((p, k) => (
          <span key={p.i} className="pp-cmp-marca absolute top-1/2" style={{ ['--x' as string]: `${p.x}%`, ['--k' as string]: k, marginTop: alto[k] ? -30 : 0 }}>
            <span className="grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[13px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(0,0,0,.45)] ring-[3px] ring-white dark:ring-[#141824]" style={{ background: col[p.i] }} title={dinero(p.v)}>{p.i + 1}</span>
          </span>))}
      </div> : <p className="mt-3 text-[14px] text-[#6b6455]">Todavía no tenemos precios de este trabajo para compararlo con lo que paga la gente.</p>}
      <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px]">
        {f.celdas.map((c, i) => <li key={i} className="inline-flex items-center gap-1.5"><span className="grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: col[i] }}>{i + 1}</span>{c ? <><b className="font-semibold tabular-nums">{dinero(c.precio)}</b><span className="text-[#6b6455]">{NIVEL[c.nivel].t.toLowerCase()}</span></> : <span className="text-[#b9542b]">no lo incluye</span>}</li>)}
      </ul>
    </div>
  )
}

// Tarjeta de la portada: tres tickets en miniatura, sello en el más barato y lo que te ahorras
const MINI: [string, number][] = [['Nº 1', 1527], ['Nº 2', 865], ['Nº 3', 1180]]
export function AvanceComparar() {
  const ref = useRef<HTMLButtonElement>(null), [visto, setVisto] = useState(quieto())
  useEffect(() => {
    if (visto || !ref.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisto(true); io.disconnect() } }, { threshold: 0.35 })
    io.observe(ref.current); return () => io.disconnect()
  }, [visto])
  const barato = 1, ahorro = MINI[0][1] - MINI[barato][1]
  const abrir = (ejemplo: boolean) => { abrirEjemplo.v = ejemplo; ir('comparar-presupuestos') }
  return (
    <button ref={ref} type="button" onClick={() => abrir(false)} className="group flex flex-col overflow-hidden rounded-[28px] bg-white p-6 text-left ring-1 ring-[#e3d6c0] transition-shadow hover:shadow-[0_24px_50px_-30px_rgba(31,42,72,.35)] sm:p-8">
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-melocoton/35 px-2.5 py-1 text-[12.5px] font-semibold text-[#8f4517] dark:text-azul">Nuevo</span>
      <h2 className="display mt-3 text-[30px] leading-[1.02] sm:text-[38px]">¿Te han dado varios presupuestos?</h2>
      <p className="mt-3 text-[15.5px] leading-relaxed text-[#5f594d]">Sube dos o tres. Los ponemos lado a lado frente a lo que paga la gente, te decimos cuál conviene y qué no incluye cada uno.</p>
      {/* Los tickets salen de una ranura, como de una impresora: quedan recortados por ella y nunca tapan el texto */}
      <div aria-hidden className="relative mt-6">
        <span className="absolute inset-x-0 top-0 z-10 h-2 rounded-full bg-[#e8dccb] shadow-[inset_0_1px_2px_rgba(31,42,72,.18)] dark:bg-white/15" />
        <div className="overflow-hidden px-1 pb-4 pt-5">
      <div className="grid grid-cols-3 items-end gap-2.5 sm:gap-3">
        {MINI.map(([n, v], i) => (
          <div key={n} className={cn('relative', visto && 'pp-cmp-imprime')} style={{ animationDelay: `${i * 180}ms`, filter: 'drop-shadow(0 10px 16px rgba(31,42,72,.12))', opacity: visto ? undefined : 0 }}>
            <div className={cn('bg-[#FBF7F0] px-3 pb-6 pt-3', i === barato && 'bg-white ring-2 ring-inset ring-[#2F7D58]/30')} style={{ mask: ZIGZAG_MINI, WebkitMask: ZIGZAG_MINI, borderRadius: '14px 14px 0 0' }}>
              <p className="text-[11.5px] font-semibold text-[#8a7f6e]">{n}</p>
              {[0, 1, 2].map(k => <span key={k} className="mt-1.5 block h-1.5 rounded-full bg-[#e8dccb]" style={{ width: `${[86, 64, 74][(k + i) % 3]}%` }} />)}
              <p className={cn('mt-3 whitespace-nowrap text-[17px] leading-none sm:text-[24px]', i === barato ? 'text-[#2F7D58] dark:text-[#7FB596]' : 'text-azul')} style={LED_FUENTE}>{visto ? <Cuenta v={v} fmt={miles} /> : "0"}<span className="text-[13px]"> €</span></p>
            </div>
            {i === barato && visto && <span className="pp-cmp-sello absolute -top-3 left-1/2 -ml-[46px] whitespace-nowrap rounded-[8px] border-2 border-[#2F7D58] bg-white/90 px-1.5 py-0.5 text-[10.5px] font-black uppercase tracking-[.05em] text-[#2F7D58] dark:border-[#7FB596] dark:bg-[#141824]/90 dark:text-[#7FB596]" style={{ animationDelay: '1200ms' }}>Más barato</span>}
          </div>))}
      </div>
        </div>
      </div>
      <p className="mt-1 flex items-center justify-between gap-3 rounded-[16px] bg-suave px-4 py-3">
        <span className="text-[14px] text-[#5f594d]">Te ahorras frente al más caro</span>
        <span className="shrink-0 whitespace-nowrap text-[26px] leading-none text-[#C9662F] dark:text-melocoton" style={LED_FUENTE}>{visto ? <Cuenta v={ahorro} /> : '0'} €</span>
      </p>
      <span className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="pildora h-12 w-fit gap-2 bg-azul px-6 text-[15px] text-white group-hover:bg-noche"><Scale className="h-4 w-4" />Comparar presupuestos</span>
        <span role="link" tabIndex={0} onClick={e => { e.stopPropagation(); abrir(true) }} onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); abrir(true) } }} className="text-[14.5px] font-semibold underline decoration-azul/30 underline-offset-4 hover:decoration-azul">Ver un ejemplo</span>
      </span>
    </button>
  )
}
const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const ZIGZAG_MINI = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 10px 100%'
