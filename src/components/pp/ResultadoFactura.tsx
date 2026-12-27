// La factura (o el presupuesto) ya leída. Es el corazón del producto, así que va en tres bloques con un orden claro,
// como las herramientas de revisión de facturas: el documento a la izquierda y el resumen a la derecha, y debajo
// una sola tabla de líneas (la comparación y la corrección juntas, sin repetir la lista dos veces). Al final, publicar.
// Al terminar la lectura, todo entra con una secuencia: se marcan los pasos, suben las cifras, la barra se reparte
// y las líneas aparecen una a una con su marcador deslizándose hasta su sitio.
import { useColor } from '@/lib/tema'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, ArrowRight, Pencil, Plus, FileText, Undo2, RotateCcw } from 'lucide-react'
import { filasDe, titularDe, NIVEL, type FilaA, type Nivel } from './AnalisisFactura'
import { paginaDe } from '@/lib/comprobar'
import type { TrabajoF } from '@/lib/reparto'
import { eur } from '@/lib/datos'
import { cn } from '@/lib/utils'
import { ir } from './comun'

const r0 = (x: number) => Math.round(x)
const GRUPO: Record<Nivel, 'bien' | 'normal' | 'caro' | 'sin'> = { bien: 'bien', normal: 'normal', caro: 'caro', muy: 'caro', pocos: 'sin', ref: 'sin', sin: 'sin' }
const COLOR = { bien: '#7FB596', normal: '#D9CDB8', caro: '#E2894F', sin: '#ECE6DC' }
const LEYENDA = { bien: 'Buen precio', normal: 'Lo habitual', caro: 'Caro', sin: 'Sin comparar' }

// Una cifra que sube desde 0 cuando toca (y se queda quieta si no hay animación)
function useCuenta(objetivo: number, activa: boolean, retraso = 0, dura = 1100) {
  const [v, setV] = useState(activa ? 0 : objetivo)
  useEffect(() => {
    if (!activa || matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(objetivo); return }
    let raf = 0; const t0 = performance.now() + retraso
    const paso = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / dura)); setV(objetivo * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(paso) }
    raf = requestAnimationFrame(paso); return () => cancelAnimationFrame(raf)
  }, [objetivo, activa]) // eslint-disable-line react-hooks/exhaustive-deps
  return v
}

function Rango({ f, i, animar }: { f: FilaA; i: number; animar: boolean }) {
  if (f.min == null || f.max == null || !(f.precio > 0)) return <span className="text-[12.5px] text-[#a79c89]">Sin precios para comparar</span>
  const lo = Math.min(f.min, f.precio) * 0.9, hi = Math.max(f.max, f.precio) * 1.05
  if (!(hi > lo)) return null
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  const a = f.p25 ?? f.min, b = f.p75 ?? f.max
  return (
    <div className="relative h-5 w-full" aria-hidden>
      <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#EEE7DB]" />
      <span className={cn('absolute top-1/2 h-[7px] -translate-y-1/2 rounded-full', f.nivel === 'ref' ? 'bg-[#cdbfa6]' : 'bg-[#7FB596]/45')} style={{ left: x(a), width: `calc(${x(b)} - ${x(a)})` }} />
      <span className={cn('absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white bg-azul dark:border-[#141824] dark:bg-[#E3E9F9] shadow-[0_2px_6px_rgba(31,42,72,.35)]', animar && 'pp-desliza')} style={{ left: x(f.precio), ['--i' as string]: i }} />
    </div>
  )
}

export type DatoMeta = [string, string | null]
export function ResultadoFactura(p: {
  sector: string; nombreSector?: string; presupuesto: boolean; archivo?: string; onCambiarArchivo: () => void
  trabajos: TrabajoF[]; precios: number[]; total: number; mal: boolean[]; meta: DatoMeta[]; faltanDatos: boolean
  editando: number | 'datos' | 'gastos' | null; setEditando: (v: number | 'datos' | 'gastos' | null) => void
  editorTrabajo: (i: number) => ReactNode; editorDatos: () => ReactNode; onAnadir: () => void
  gastos?: { total: number; editor: () => ReactNode }; descuadre?: boolean
  deshacer?: { puede: boolean; cambiado: boolean; deshacer: () => void; restaurar: () => void }
  documento: ReactNode; publicar: ReactNode; soloComparar: () => void; animar: boolean
}) {
  const col = useColor()
  const filas = filasDe(p.sector, p.trabajos, p.precios, p.presupuesto)
  const t = titularDe(filas.filter(f => f.precio > 0), p.presupuesto)
  const comp = filas.filter(f => f.med != null && f.nivel !== 'pocos')
  const habitual = comp.reduce((a, f) => a + f.med!, 0), suyo = comp.reduce((a, f) => a + f.precio, 0), dif = suyo - habitual
  const grupos = (['bien', 'normal', 'caro', 'sin'] as const).map(g => [g, filas.filter(f => GRUPO[f.nivel] === g).length] as const).filter(([, n]) => n)
  const [abierta, setAbierta] = useState<number | null>(null)
  const raiz = useRef<HTMLDivElement>(null)

  const vTotal = useCuenta(p.total, p.animar, 500), vHab = useCuenta(habitual, p.animar, 650), vDif = useCuenta(Math.abs(dif), p.animar, 800)
  const tono = t.tono === 'caro' ? 'text-[#B4552A]' : t.tono === 'bien' ? 'text-[#1F6B48]' : 'text-azul'

  return (
    <div ref={raiz} className={cn('space-y-6', p.animar && 'pp-resultado')}>
      {/* Pasos: leída, comparada, publicar */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <ol className="flex items-center gap-2 text-[13.5px]">
          {[['Leída', true], ['Comparada', true], ['Publicar', false]].map(([n, hecho], k) => (
            <li key={String(n)} className="flex items-center gap-2">
              {k > 0 && <span aria-hidden className="h-px w-6 bg-[#DCCFBB] sm:w-10" />}
              <span className={cn('pp-paso inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-3 font-medium', hecho ? 'bg-[#E3F2EA] text-[#1F6B48]' : 'bg-white text-azul ring-1 ring-[#E1D7C7]')} style={{ ['--i' as string]: k }}>
                <span className={cn('grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold', hecho ? 'bg-[#2E8B64] text-white' : 'bg-azul text-white')}>{hecho ? <Check className="h-3 w-3" /> : k + 1}</span>{n}
              </span>
            </li>))}
        </ol>
        {p.archivo && <p className="flex min-w-0 items-center gap-2 text-[13.5px] text-[#6b6455]"><FileText className="h-4 w-4 shrink-0" /><span className="min-w-0 truncate">{p.archivo}</span><button type="button" onClick={p.onCambiarArchivo} className="shrink-0 font-medium text-azul underline decoration-azul/30 underline-offset-4">Cambiar</button></p>}
      </div>

      {/* 1 · Documento y resumen */}
      <div className="pp-par grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="pp-doc pp-bloque order-2 min-w-0 lg:order-1 [&>section]:h-full" style={{ ['--i' as string]: 0 }}>{p.documento}</div>
        <section aria-label="Resumen" className="pp-bloque order-1 flex flex-col overflow-hidden rounded-[24px] bg-white ring-1 ring-[#EADFCF] lg:order-2" style={{ ['--i' as string]: 1 }}>
          <div className="flex flex-1 flex-col justify-center p-6 sm:p-7">
            <p className="text-[13.5px] text-[#8a7f6e]">{p.nombreSector ? `${p.nombreSector} · ` : ''}{p.presupuesto ? 'Presupuesto' : 'Factura'} · {filas.length === 1 ? '1 trabajo' : `${filas.length} trabajos`}</p>
            <h1 className="titular mt-2 text-[32px] sm:text-[40px]">{t.titulo}</h1>
            <p className="mt-2 text-[15.5px] text-[#5f594d]">{t.texto}</p>
          </div>
          <dl className="grid grid-cols-3 border-y border-[#F0E8DC]">
            {([[p.presupuesto ? 'Te piden' : 'Has pagado', eur(r0(vTotal)), ''], ['Lo habitual', comp.length ? eur(r0(vHab)) : '—', comp.length < filas.length && comp.length ? 'de lo comparable' : ''], ['Diferencia', comp.length ? `${dif >= 0 ? '+' : '−'}${eur(r0(vDif))}` : '—', '']] as const).map(([k, v, n], i) => (
              <div key={k} className={cn('px-5 py-4 sm:px-7', i > 0 && 'border-l border-[#F0E8DC]')}>
                <dt className="text-[12.5px] text-[#8a7f6e]">{k}</dt>
                <dd className={cn('mt-1 text-[22px] font-semibold tabular-nums tracking-tight sm:text-[26px]', i === 2 && comp.length && tono)}>{v}</dd>
                {n && <dd className="text-[11.5px] text-[#a79c89]">{n}</dd>}
              </div>))}
          </dl>
          <div className="p-6 sm:px-7">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-[#F3EEE6]" role="img" aria-label={grupos.map(([g, n]) => `${n} ${LEYENDA[g].toLowerCase()}`).join(', ')}>
              {grupos.map(([g, n], k) => <span key={g} className={cn('h-full', p.animar && 'pp-reparte', k > 0 && 'border-l-2 border-white')} style={{ width: `${(n / filas.length) * 100}%`, background: col(COLOR[g]), ['--i' as string]: k }} />)}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-[#6b6455]">
              {grupos.map(([g, n]) => <li key={g} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: col(COLOR[g]) }} />{n} {LEYENDA[g].toLowerCase()}</li>)}
            </ul>
            <dl className="mt-5 grid grid-cols-3 gap-3 rounded-[16px] bg-[#FBF8F3] p-3.5 text-[13px]">
              {p.meta.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-[#8a7f6e]">{k}</dt><dd className={cn('mt-0.5 truncate text-[14px] font-medium', !v && 'text-[#b4552a]')}>{v ?? 'Falta'}</dd></div>)}
            </dl>
            <button type="button" onClick={() => p.setEditando(p.editando === 'datos' ? null : 'datos')} className="mt-2.5 text-[13px] font-medium text-azul underline decoration-azul/30 underline-offset-4">{p.editando === 'datos' || p.faltanDatos ? 'Rellenar o cambiar los datos' : 'Cambiar fecha, sector o zona'}</button>
            {(p.editando === 'datos' || p.faltanDatos) && <div className="mt-3 rounded-[14px] bg-[#FBF8F3] p-3 ring-1 ring-[#EFE6D8]">{p.editorDatos()}</div>}
          </div>
        </section>
      </div>

      {/* 2 · Línea a línea: comparación y corrección en una sola tabla */}
      <section aria-label="Línea a línea" className="pp-bloque overflow-hidden rounded-[24px] bg-white ring-1 ring-[#EADFCF]" style={{ ['--i' as string]: 2 }}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pb-4 pt-5 sm:px-7">
          <div>
            <h2 className="text-[18px] font-semibold">Línea a línea</h2>
            <p className="text-[13.5px] text-[#8a7f6e]">Toca una línea para ver qué hacer o corregirla.</p>
          </div>
          {p.deshacer && (p.deshacer.puede || p.deshacer.cambiado) && <div className="flex flex-wrap gap-2">
            <button type="button" onClick={p.deshacer.deshacer} disabled={!p.deshacer.puede} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13.5px] font-medium ring-1 ring-[#E1D7C7] hover:ring-azul/40 disabled:opacity-40"><Undo2 className="h-4 w-4" />Deshacer</button>
            {p.deshacer.cambiado && <button type="button" onClick={p.deshacer.restaurar} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13.5px] font-medium ring-1 ring-[#E1D7C7] hover:ring-azul/40"><RotateCcw className="h-4 w-4" />Volver a lo que leímos</button>}
          </div>}
        </div>
        <div className="hidden grid-cols-[minmax(0,1fr)_110px_110px_minmax(140px,200px)_118px_28px] gap-4 border-y border-[#F0E8DC] bg-[#FCFAF6] px-7 py-2.5 text-[12px] font-medium text-[#8a7f6e] md:grid">
          <span>Trabajo</span><span className="text-right">{p.presupuesto ? 'Te piden' : 'Pagaste'}</span><span className="text-right">Lo habitual</span><span>Dónde quedas</span><span>Veredicto</span><span />
        </div>
        <ul className="divide-y divide-[#F0E8DC] border-t border-[#F0E8DC] md:border-t-0">
          {filas.map((f, i) => {
            const abiertaEsta = abierta === i || p.editando === i
            return (
              <li key={i} className={cn('pp-linea', abiertaEsta && 'bg-[#FCFAF6]')} style={{ ['--i' as string]: i }}>
                <button type="button" onClick={() => { setAbierta(abiertaEsta ? null : i); if (abiertaEsta && p.editando === i) p.setEditando(null) }} aria-expanded={abiertaEsta}
                  className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-6 py-4 text-left hover:bg-[#FCFAF6] sm:px-7 md:grid-cols-[minmax(0,1fr)_110px_110px_minmax(140px,200px)_118px_28px]">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-medium leading-snug [overflow-wrap:anywhere]">{f.nombre}{p.mal[i] && <span className="ml-2 rounded-full bg-melocoton/35 px-2 py-0.5 align-middle text-[11px] font-semibold text-[#9a4f1c]">Revisar</span>}</span>
                    <span className={cn('mt-1 inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold md:hidden', NIVEL[f.nivel].c)}>{NIVEL[f.nivel].t}</span>
                  </span>
                  <span className="text-right text-[16px] font-semibold tabular-nums">{f.precio > 0 ? eur(f.precio) : '—'}{f.unidad && <span className="text-[12px] font-normal"> /ud</span>}</span>
                  <span className="hidden text-right text-[14.5px] tabular-nums text-[#6b6455] md:block">{f.med != null ? eur(r0(f.med)) : f.nivel === 'ref' ? `${eur(r0(f.min!))}–${eur(r0(f.max!))}` : '—'}</span>
                  <span className="col-span-2 md:col-span-1"><Rango f={f} i={i} animar={p.animar} /></span>
                  <span className="hidden md:block"><span className={cn('pp-sello inline-block rounded-full px-2.5 py-1 text-[12.5px] font-semibold', NIVEL[f.nivel].c)} style={{ ['--i' as string]: i }}>{NIVEL[f.nivel].t}</span></span>
                  <ChevronDown aria-hidden className={cn('hidden h-4 w-4 text-[#b3a790] transition-transform duration-300 md:block', abiertaEsta && 'rotate-180')} />
                </button>
                {abiertaEsta && <div className="animate-[entra_.35s_cubic-bezier(.16,1,.3,1)_both] px-6 pb-5 sm:px-7">
                  <div className="flex flex-wrap items-start justify-between gap-3 rounded-[16px] bg-white p-4 ring-1 ring-[#EFE6D8]">
                    <p className="max-w-xl text-[14.5px] leading-relaxed text-[#4a4538]">{f.consejo}</p>
                    <div className="flex flex-wrap gap-2">
                      {p.editando !== i && <button type="button" onClick={() => p.setEditando(i)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium ring-1 ring-[#E1D7C7] hover:ring-azul/40"><Pencil className="h-3.5 w-3.5" />Corregir</button>}
                      {f.op && <button type="button" onClick={() => ir(paginaDe(f.op!))} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-azul px-3.5 text-[13.5px] font-medium text-white hover:bg-noche">Ver sus precios<ArrowRight className="h-3.5 w-3.5" /></button>}
                    </div>
                  </div>
                  {p.editando === i && <div className="mt-3">{p.editorTrabajo(i)}</div>}
                </div>}
              </li>)
          })}
          {p.gastos && p.gastos.total > 0 && <li>
            <button type="button" onClick={() => p.setEditando(p.editando === 'gastos' ? null : 'gastos')} className="flex w-full items-center justify-between gap-3 px-6 py-3 text-left text-[13.5px] text-[#8a7f6e] hover:bg-[#FCFAF6] sm:px-7">
              <span>Gastos generales, ya repartidos entre los trabajos</span><span className="tabular-nums">{eur(p.gastos.total)}</span>
            </button>
            {p.editando === 'gastos' && <div className="px-6 pb-5 sm:px-7">{p.gastos.editor()}</div>}
          </li>}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E8DC] bg-[#FCFAF6] px-6 py-4 sm:px-7">
          <button type="button" onClick={p.onAnadir} className="inline-flex items-center gap-1.5 text-[14px] font-medium text-azul"><Plus className="h-4 w-4" />Falta un trabajo</button>
          <span className="flex items-baseline gap-3"><span className="text-[14px] text-[#6b6455]">Total</span><span className="text-[22px] font-semibold tabular-nums tracking-tight">{p.total > 0 ? eur(p.total) : '—'}</span></span>
        </div>
        {p.descuadre && <p className="border-t border-[#F0E8DC] px-6 py-3 text-[13px] text-[#9a4f1c] sm:px-7">Los trabajos y el total no cuadran: corrige la línea que no esté bien o cambia el total.</p>}
      </section>

      {/* 3 · Publicar */}
      <section aria-label="Publicar" className="pp-bloque grid overflow-hidden rounded-[24px] bg-azul text-white ring-1 ring-[#EADFCF] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" style={{ ['--i' as string]: 3 }}>
        <div className="p-6 sm:p-8">
          <h2 className="titular text-[28px] sm:text-[34px]">Ayuda a la siguiente persona</h2>
          <p className="mt-3 max-w-md text-[15.5px] leading-relaxed text-white/75">Publicamos solo el precio de cada trabajo, la zona aproximada (junta al menos 3 negocios) y el mes. Tu nombre, tu DNI, tu {p.sector === 'talleres' ? 'matrícula' : 'dirección'} y el negocio nunca salen.</p>
          <ul className="mt-5 grid gap-2 text-[14px] text-white/85 sm:grid-cols-2">
            {[`${filas.filter(f => f.precio > 0).length} precios, cada uno por separado`, 'Sin tus datos personales', 'Revisado antes de salir', 'La foto se borra a los 30 días'].map(x => <li key={x} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-melocoton" />{x}</li>)}
          </ul>
        </div>
        <div className="bg-white p-6 text-azul sm:p-8 [&>div:first-child]:border-0 [&>div:first-child]:pt-0">
          {p.publicar}
          <button type="button" onClick={p.soloComparar} className="mt-4 w-full text-center text-[14px] text-[#8a7f6e] underline decoration-[#d9ccb6] underline-offset-4 hover:text-azul">Solo quería comparar, no publicar nada</button>
        </div>
      </section>
    </div>
  )
}
