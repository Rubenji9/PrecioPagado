// Comparar presupuestos: subes 2 o 3 presupuestos del mismo trabajo, la IA lee cada uno (como en «Revisar
// presupuesto») y los ponemos lado a lado: total, cada trabajo contra lo que paga la gente, qué incluye uno y
// el otro no, y cuál conviene. No se publica nada: los archivos se borran solos a los 2 días.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, FileUp, LoaderCircle, Plus, Scale, Trash2, TriangleAlert } from 'lucide-react'
import { subirFactura, leerFactura, validarFichero, firebaseActivo, type Lectura } from '@/lib/firebase'
import { analizarLectura, NIVEL, type Fila } from './RevisarPresupuesto'
import { nombreSector } from '@/lib/comprobar'
import { eur, redondo } from '@/lib/datos'
import { medir } from '@/lib/medir'
import { ir } from '@/lib/ruta'
import { LED_FUENTE } from './Led'
import { cn } from '@/lib/utils'

const MAX = 3
type Hueco = { id: number; f: File | null; fase: 'leyendo' | 'listo' | 'error'; lectura?: Lectura; error?: string }
type Pres = { id: number; n: number; titulo: string; sub: string; total: number; sector: string; filas: Fila[]; lineas: { concepto: string; importe: number }[] }
const quitarTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const claveFila = (f: Fila) => f.op ? `${f.op.sector}/${f.op.k}` : quitarTildes(f.nombre)
const dinero = (v: number) => eur(redondo(v))

// Ejemplo para ver cómo funciona sin subir nada (presupuestos inventados, marcados como ejemplo)
const L = (total: number, trabajos: Lectura['trabajos'], comunes: Lectura['comunes'] = []): Lectura => ({ es_valido: true, tipo_documento: 'presupuesto', sector: 'talleres', total, trabajos, comunes, dudas: [] })
const EJEMPLO: Lectura[] = [
  L(1527, [{ clave: 'embrague', nombre: 'Cambio de embrague con volante bimasa', lineas: [{ concepto: 'Kit de embrague', importe: 310, tipo: 'pieza' }, { concepto: 'Volante bimasa', importe: 520, tipo: 'pieza' }, { concepto: 'Mano de obra (6 h)', importe: 420, tipo: 'mano_obra' }, { concepto: 'Líquido de embrague', importe: 12, tipo: 'pieza' }] }], [{ concepto: 'IVA', importe: 265 }]),
  L(865, [{ clave: 'embrague', nombre: 'Kit de embrague (sin volante bimasa)', lineas: [{ concepto: 'Kit de embrague', importe: 285, tipo: 'pieza' }, { concepto: 'Mano de obra (5,5 h)', importe: 330, tipo: 'mano_obra' }] }, { clave: 'aceite', nombre: 'Cambio de aceite y filtro', lineas: [{ concepto: 'Aceite 5W30 (4,5 l)', importe: 54, tipo: 'pieza' }, { concepto: 'Filtro de aceite', importe: 14, tipo: 'pieza' }, { concepto: 'Mano de obra', importe: 25, tipo: 'mano_obra' }] }], [{ concepto: 'Gestión de residuos', importe: 7 }, { concepto: 'IVA', importe: 150 }]),
  L(1180, [{ clave: 'embrague', nombre: 'Sustitución de embrague y bimasa', lineas: [{ concepto: 'Kit embrague con bimasa', importe: 690, tipo: 'pieza' }, { concepto: 'Mano de obra', importe: 285, tipo: 'mano_obra' }] }], [{ concepto: 'IVA', importe: 205 }]),
]

export function CompararPresupuestos() {
  const [huecos, setHuecos] = useState<Hueco[]>([]), [aviso, setAviso] = useState(''), [ejemplo, setEjemplo] = useState(false)
  const sig = useRef(1), medido = useRef(false)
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
    if (ejemplo) { setEjemplo(false); setHuecos([]) }
    const libres = MAX - (ejemplo ? 0 : huecos.length)
    const buenos: File[] = []
    for (const f of fs) { const m = validarFichero(f); if (m) setAviso(`${f.name}: ${m}`); else buenos.push(f) }
    if (buenos.length > libres) setAviso(`Como mucho ${MAX} presupuestos a la vez: hemos cogido ${libres === 1 ? 'el primero' : `los ${libres} primeros`}.`)
    const nuevos = buenos.slice(0, libres).map(f => ({ id: sig.current++, f, fase: 'leyendo' as const }))
    setHuecos(xs => [...(ejemplo ? [] : xs), ...nuevos])
    nuevos.forEach(leer)
  }
  const verEjemplo = () => { setAviso(''); setEjemplo(true); setHuecos(EJEMPLO.map(l => ({ id: sig.current++, f: null, fase: 'listo', lectura: l }))) }
  const quitar = (id: number) => setHuecos(xs => xs.filter(x => x.id !== id))

  const pres: Pres[] = useMemo(() => huecos.filter(h => h.fase === 'listo' && h.lectura).map((h, i) => {
    const r = analizarLectura(h.lectura!)
    const lineas = [...(h.lectura!.trabajos ?? []).flatMap(t => t.lineas.map(z => ({ concepto: z.concepto, importe: z.importe }))), ...(h.lectura!.comunes ?? [])]
    return { id: h.id, n: i + 1, titulo: `Presupuesto ${i + 1}`, sub: h.lectura!.negocio || h.f?.name || '', total: r.total, sector: r.sector, filas: r.filas, lineas }
  }), [huecos])
  const listos = pres.length >= 2
  useEffect(() => { if (listos && !ejemplo && !medido.current) { medido.current = true; medir('comparar_presupuestos', { n: pres.length, sector: pres[0].sector }) } }, [listos, ejemplo, pres])

  return (
    <main className="bg-suave text-azul">
      <section className="bg-[linear-gradient(180deg,#F4EBDD_0%,#EADBC5_100%)]">
        <div className="mx-auto max-w-[1100px] px-4 pb-10 pt-10 sm:px-8 sm:pt-14">
          <h1 className="display max-w-[820px] text-[38px] leading-[1.03] sm:text-[58px]">Compara tus presupuestos</h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#4a4538]">Sube 2 o 3 presupuestos del mismo trabajo. Los leemos, comparamos cada partida con lo que paga la gente y te decimos cuál conviene, qué incluye uno que el otro no y qué preguntar antes de aceptar.</p>
          <Subida huecos={huecos} ejemplo={ejemplo} anadir={anadir} verEjemplo={verEjemplo} quitar={quitar} />
          {aviso && <p role="alert" className="mt-3 text-[14px] font-medium text-[#b9542b]">{aviso}</p>}
          <p className="mt-4 flex items-start gap-2 text-[13.5px] leading-snug text-[#6b6455]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4f7d63]" />No publicamos nada de un presupuesto. Los archivos se borran solos a los 2 días.</p>
        </div>
      </section>
      {listos ? <Comparacion pres={pres} ejemplo={ejemplo} /> : <ComoFunciona />}
    </main>
  )
}

function Subida({ huecos, ejemplo, anadir, verEjemplo, quitar }: { huecos: Hueco[]; ejemplo: boolean; anadir: (fs: File[]) => void; verEjemplo: () => void; quitar: (id: number) => void }) {
  const [encima, setEncima] = useState(false)
  const lleno = !ejemplo && huecos.length >= MAX
  const input = (texto: React.ReactNode, cls: string) => (
    <label className={cls} onDragOver={e => { e.preventDefault(); setEncima(true) }} onDragLeave={() => setEncima(false)} onDrop={e => { e.preventDefault(); setEncima(false); anadir([...e.dataTransfer.files]) }}>
      {texto}
      <input type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) anadir(fs) }} />
    </label>)
  return (
    <div className="mt-7">
      {huecos.length > 0 && <ul className="mb-3 grid gap-3 sm:grid-cols-3">
        {huecos.map((h, i) => (
          <li key={h.id} className={cn('flex items-center gap-3 rounded-[18px] bg-white p-3.5 ring-1', h.fase === 'error' ? 'ring-[#E2774A]/40' : 'ring-[#eadfce]')}>
            <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full', h.fase === 'listo' ? 'bg-[#7FB596]/25 text-[#2f6b4b]' : h.fase === 'error' ? 'bg-[#E2774A]/15 text-[#9b3b14]' : 'bg-melocoton/30')}>
              {h.fase === 'leyendo' ? <LoaderCircle className="h-5 w-5 animate-spin" /> : h.fase === 'listo' ? <Check className="h-5 w-5" /> : <TriangleAlert className="h-5 w-5" />}
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-[14.5px]">Presupuesto {i + 1}{ejemplo ? ' (ejemplo)' : ''}</b>
              <span className="block truncate text-[12.5px] text-[#6b6455]">{h.fase === 'leyendo' ? 'Leyendo cada línea…' : h.fase === 'error' ? h.error : h.lectura ? `${h.lectura.trabajos.length} ${h.lectura.trabajos.length === 1 ? 'trabajo' : 'trabajos'} · ${dinero(h.lectura.total)}` : ''}</span>
            </span>
            {!ejemplo && h.fase !== 'leyendo' && <button type="button" onClick={() => quitar(h.id)} aria-label={`Quitar el presupuesto ${i + 1}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#8a7f6e] hover:bg-suave hover:text-azul"><Trash2 className="h-4 w-4" /></button>}
          </li>))}
      </ul>}
      {!lleno && input(huecos.length && !ejemplo
        ? <span className="flex items-center justify-center gap-2 text-[15px] font-semibold"><Plus className="h-4 w-4" />Añadir otro presupuesto</span>
        : <>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-azul text-white"><FileUp className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1 text-left"><b className="block text-[17px] font-semibold">{ejemplo ? 'Sube los tuyos' : 'Sube tus presupuestos'}</b><span className="block text-[14px] text-[#6b6455]">Fotos o PDF, 2 o 3 a la vez. También puedes arrastrarlos aquí.</span></span>
        </>,
        cn('flex cursor-pointer items-center gap-4 rounded-[22px] border-2 border-dashed bg-white/70 px-5 transition-colors hover:border-azul/40 hover:bg-white', huecos.length && !ejemplo ? 'justify-center py-3.5' : 'py-5', encima ? 'border-azul/50 bg-white' : 'border-[#d9cbb4]'))}
      {(!huecos.length || ejemplo) && <button type="button" onClick={verEjemplo} disabled={ejemplo} className="mt-3 text-[14px] font-medium underline decoration-azul/30 underline-offset-4 hover:decoration-azul disabled:no-underline disabled:opacity-60">{ejemplo ? 'Estás viendo un ejemplo con presupuestos inventados' : 'Ver un ejemplo antes'}</button>}
    </div>
  )
}

function ComoFunciona() {
  const pasos = [
    ['Sube 2 o 3 presupuestos', 'Del mismo trabajo y de sitios distintos. Vale una foto con el móvil o el PDF que te mandaron.'],
    ['Los leemos línea a línea', 'Separamos cada trabajo, repartimos el IVA y los gastos comunes, y lo comparamos con lo que paga la gente.'],
    ['Te decimos cuál conviene', 'Cuál es más barato, qué partidas solo aparecen en uno y qué preguntar antes de aceptar.'],
  ]
  return (
    <section aria-label="Cómo funciona" className="mx-auto max-w-[1100px] px-4 pb-16 pt-10 sm:px-8">
      <ol className="grid gap-3 sm:grid-cols-3">{pasos.map(([t, d], i) => (
        <li key={t} className="rounded-[20px] bg-white p-5 ring-1 ring-[#eadfce]"><span className="text-[13px] font-semibold text-[#8a7f6e]">Paso {i + 1}</span><p className="mt-1 text-[16.5px] font-semibold">{t}</p><p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5f594d]">{d}</p></li>))}
      </ol>
      <p className="mt-6 max-w-2xl text-[14.5px] leading-relaxed text-[#5f594d]">¿Solo tienes uno? <button type="button" onClick={() => ir('subir')} className="font-semibold underline decoration-azul/30 underline-offset-4">Súbelo aquí</button> y lo revisamos solo, o mira las <a href="/guias" className="font-semibold underline decoration-azul/30 underline-offset-4">guías de precios</a> para saber qué preguntar.</p>
    </section>
  )
}

function Comparacion({ pres, ejemplo }: { pres: Pres[]; ejemplo: boolean }) {
  // Filas: cada trabajo que aparece en alguno, con su celda en cada presupuesto
  const filas = useMemo(() => {
    const m = new Map<string, { nombre: string; med?: number; celdas: (Fila | null)[] }>()
    pres.forEach((p, i) => p.filas.forEach(f => {
      const k = claveFila(f), x = m.get(k) ?? { nombre: f.op?.nombre ?? f.nombre, med: f.med, celdas: pres.map(() => null) }
      const prev = x.celdas[i]
      x.celdas[i] = prev ? { ...prev, precio: prev.precio + f.precio } : f
      m.set(k, x)
    }))
    return [...m.values()]
  }, [pres])
  const comunes = filas.filter(f => f.celdas.every(Boolean)), mismos = comunes.length === filas.length
  const sectores = new Set(pres.map(p => p.sector))
  const totalComun = pres.map((_, i) => comunes.reduce((a, f) => a + f.celdas[i]!.precio, 0))
  const base = mismos ? pres.map(p => p.total) : totalComun
  const iBarato = comunes.length ? base.indexOf(Math.min(...base)) : -1
  const diff = iBarato >= 0 ? Math.max(...base) - base[iBarato] : 0
  const barato = iBarato >= 0 ? pres[iBarato] : null
  const carosBarato = barato ? barato.filas.filter(f => f.nivel === 'caro' || f.nivel === 'muy') : []
  const soloEn = filas.filter(f => !f.celdas.every(Boolean)).map(f => ({ ...f, quien: pres.filter((_, i) => f.celdas[i]).map(p => p.n) }))

  let titular = '', texto = ''
  if (sectores.size > 1) { titular = 'Son presupuestos de cosas distintas'; texto = 'Uno parece de un sector y otro de otro. Para comparar, sube presupuestos del mismo trabajo.' }
  else if (!comunes.length) { titular = 'No tienen ningún trabajo en común'; texto = 'Cada presupuesto incluye cosas distintas, así que no se pueden comparar. Pide que te presupuesten lo mismo.' }
  else if (mismos) {
    titular = diff < 1 ? 'Los presupuestos cuestan lo mismo' : `El presupuesto ${barato!.n} es el más barato`
    texto = (diff >= 1 ? `Cuesta ${dinero(diff)} menos que el más caro. ` : '') + (carosBarato.length ? `Ojo: ${carosBarato.map(f => f.nombre.toLowerCase()).join(', ')} sigue por encima de lo habitual.` : barato!.filas.every(f => f.nivel === 'bien' || f.nivel === 'normal') ? 'Y todo lo que incluye está dentro de lo habitual.' : '')
  } else {
    titular = 'No incluyen lo mismo'
    texto = `En lo que tienen en común (${comunes.map(f => f.nombre.toLowerCase()).join(', ')}), el más barato es el presupuesto ${barato!.n}${diff >= 1 ? `, por ${dinero(diff)}` : ''}. Para compararlos de verdad, pide que te presupuesten lo mismo.`
  }

  const cols = { ['--c' as string]: `repeat(${pres.length}, minmax(0, 1fr))`, ['--cmd' as string]: `minmax(0, 1.25fr) repeat(${pres.length}, minmax(0, 1fr))` } as React.CSSProperties
  return (
    <section aria-label="Comparación" className="mx-auto max-w-[1100px] px-4 pb-16 pt-8 sm:px-8">
      {ejemplo && <p className="mb-4 rounded-[14px] bg-[#fbf3e6] px-4 py-3 text-[14px]">Ejemplo con presupuestos inventados de un embrague. La comparación con lo que paga la gente sí usa nuestros datos reales.</p>}
      <div className="rounded-[24px] bg-azul p-6 text-suave sm:p-7">
        <p className="text-[13.5px] font-medium text-suave/60">{nombreSector([...sectores][0])} · {pres.length} presupuestos</p>
        <h2 className="display mt-1 text-[30px] leading-tight sm:text-[40px]">{titular}</h2>
        {texto && <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-suave/80">{texto}</p>}
      </div>

      {/* Cabeceras: cada presupuesto con su total */}
      <div className="mt-5 grid gap-3 [grid-template-columns:var(--c)] md:[grid-template-columns:var(--cmd)]" style={cols}>
        <div className="hidden md:block" />
        {pres.map((p, i) => (
          <div key={p.id} className={cn('min-w-0 rounded-[18px] bg-white p-3 ring-1 sm:rounded-[20px] sm:p-4', i === iBarato && diff >= 1 ? 'ring-2 ring-[#4f7d63]' : 'ring-[#eadfce]')}>
            <p className="text-[14px] font-semibold"><span className="sm:hidden">Nº {p.n}</span><span className="hidden sm:inline">{p.titulo}</span></p>
            {p.sub && <p className="truncate text-[12px] text-[#8a7f6e]" title={p.sub}>{p.sub}</p>}
            <p className="mt-2 whitespace-nowrap text-[19px] leading-none sm:text-[30px]" style={LED_FUENTE}>{dinero(p.total)}</p>
            <p className="mt-1 text-[12px] text-[#8a7f6e]">total</p>
            {i === iBarato && diff >= 1 && <span className="mt-2 inline-block rounded-full bg-[#7FB596]/25 px-2.5 py-0.5 text-[12px] font-semibold text-[#2f6b4b]">Más barato<span className="hidden sm:inline">{mismos ? '' : ' en lo común'}</span></span>}
          </div>))}
      </div>

      {/* Trabajo por trabajo */}
      <h3 className="mt-8 text-[18px] font-semibold">Trabajo por trabajo</h3>
      <p className="mt-1 text-[14px] text-[#6b6455]">El IVA y los gastos comunes ya están repartidos entre los trabajos, para comparar con lo que paga la gente.</p>
      <div className="mt-3 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#eadfce]">
        {filas.map((f, r) => {
          const precios = f.celdas.map(c => c?.precio ?? Infinity), min = Math.min(...precios)
          return (
            <div key={r} className="grid gap-x-3 gap-y-2 border-t border-dashed border-[#e3d8c6] p-4 first:border-t-0 [grid-template-columns:var(--c)] md:items-center md:[grid-template-columns:var(--cmd)]" style={cols}>
              <div className="col-span-full md:col-span-1">
                <p className="text-[15.5px] font-semibold leading-snug">{f.nombre}</p>
                {f.med != null && <p className="text-[12.5px] text-[#8a7f6e]">Lo habitual: {dinero(f.med)}</p>}
              </div>
              {f.celdas.map((c, i) => (
                <div key={i} className={cn('min-w-0 rounded-[14px] px-2.5 py-2 sm:px-3', c && c.precio === min && f.celdas.filter(Boolean).length > 1 ? 'bg-[#7FB596]/12' : 'bg-suave/60')}>
                  <p className="text-[11.5px] font-medium text-[#8a7f6e] md:hidden">Nº {i + 1}</p>
                  {c ? <>
                    <p className="whitespace-nowrap text-[16px] leading-tight sm:text-[18px]" style={LED_FUENTE}>{dinero(c.precio)}</p>
                    <span className={cn('mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold leading-tight sm:text-[11.5px]', NIVEL[c.nivel].c)}>{NIVEL[c.nivel].t}</span>
                    {c.nombre && quitarTildes(c.nombre) !== quitarTildes(f.nombre) && <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[#6b6455]" title={c.nombre}>{c.nombre}</p>}
                  </> : <p className="py-1 text-[13px] font-medium leading-snug text-[#9b3b14]">No lo incluye</p>}
                </div>))}
            </div>)
        })}
      </div>

      {soloEn.length > 0 && <div className="mt-6 rounded-[22px] bg-[#fbf1e6] p-5 dark:bg-[#2a2219]">
        <h3 className="flex items-center gap-2 text-[17px] font-semibold"><Scale className="h-5 w-5" />Lo que no incluyen todos</h3>
        <ul className="mt-3 space-y-2 text-[15px] leading-relaxed">{soloEn.map(f => (
          <li key={f.nombre}>Solo {f.quien.length === 1 ? `el presupuesto ${f.quien[0]}` : `los presupuestos ${f.quien.join(' y ')}`} incluye{f.quien.length > 1 ? 'n' : ''} <b>{f.nombre.toLowerCase()}</b>{f.med != null ? ` (lo habitual: ${dinero(f.med)})` : ''}. Pregunta al resto si hace falta o si va aparte.</li>))}
        </ul>
      </div>}

      <h3 className="mt-8 text-[18px] font-semibold">Qué preguntar antes de aceptar</h3>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">{[
        'Si un presupuesto es mucho más barato, ¿qué no incluye? (piezas, mano de obra, gestión de residuos, IVA)',
        '¿Las piezas son de la misma marca o calidad en todos?',
        '¿Qué garantía da cada uno y por escrito?',
        '¿El precio es cerrado o puede subir al empezar el trabajo?',
      ].map(x => <li key={x} className="flex gap-2.5 rounded-[16px] bg-white p-3.5 text-[14.5px] leading-snug ring-1 ring-[#eadfce]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2f7d58]" />{x}</li>)}</ul>

      <h3 className="mt-8 text-[18px] font-semibold">Las líneas de cada presupuesto</h3>
      <div className="mt-3 grid gap-3 md:grid-cols-3">{pres.map(p => (
        <details key={p.id} className="group rounded-[18px] bg-white ring-1 ring-[#eadfce]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">{p.titulo} · {p.lineas.length} líneas<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary>
          <ul className="space-y-1.5 px-4 pb-4 text-[14px]">{p.lineas.map((z, i) => <li key={i} className="flex justify-between gap-3"><span className="min-w-0 text-[#4a4538]">{z.concepto}</span><span className="shrink-0 tabular-nums">{dinero(z.importe)}</span></li>)}</ul>
        </details>))}
      </div>

      <div className="mt-8 flex flex-col gap-3 rounded-[22px] bg-azul p-6 text-suave sm:flex-row sm:items-center sm:justify-between">
        <span><b className="block text-[18px]">Cuando elijas y lo pagues, sube la factura</b><span className="text-[14px] text-suave/70">Le sirve de referencia al siguiente que tenga que decidir.</span></span>
        <button onClick={() => ir('subir')} className="pildora h-11 shrink-0 gap-2 bg-melocoton px-5 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />Subir mi factura<ArrowRight className="h-4 w-4" /></button>
      </div>
    </section>
  )
}
