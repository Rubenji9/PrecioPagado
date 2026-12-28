// Revisar un presupuesto con foto o PDF: la IA lo lee, separa cada trabajo y cada uno se compara con
// lo que paga la gente. No se publica nada: el archivo se borra solo a los 2 días.
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, FileUp, ArrowRight, RotateCcw, Check } from 'lucide-react'
import { subirFactura, leerFactura, validarFichero, firebaseActivo, type Lectura } from '@/lib/firebase'
import { repartir, aTexto, type TrabajoF } from '@/lib/reparto'
import { OPCIONES, analizar, abrirResultado, nombreSector, type Opcion } from '@/lib/comprobar'
import { eur, redondo } from '@/lib/datos'
import { medir } from '@/lib/medir'
import { Procesando } from './Procesando'
import { LED_FUENTE } from './Led'
import { ir } from '@/lib/ruta'
import { pendienteBanco, cuentaDeLectura } from '@/lib/banco'
import { cn } from '@/lib/utils'

const PASOS = ['Subiendo el presupuesto', 'Leyendo cada línea', 'Separando los trabajos', 'Buscando lo que paga la gente', 'Comparando cada precio']
type Fase = 'subiendo' | 'leyendo' | 'listo' | 'error' | 'novalido'
export type Fila = { nombre: string; precio: number; op: Opcion | null; med?: number; p25?: number; p75?: number; min?: number; max?: number; n?: number; nivel: 'bien' | 'normal' | 'caro' | 'muy' | 'pocos' | 'sin' }

export const NIVEL: Record<Fila['nivel'], { t: string; c: string }> = {
  bien: { t: 'Buen precio', c: 'bg-[#7FB596]/20 text-[#2f6b4b]' },
  normal: { t: 'Lo habitual', c: 'bg-[#efe5d4] text-azul' },
  caro: { t: 'Caro', c: 'bg-melocoton/35 text-[#8f4517]' },
  muy: { t: 'Muy caro', c: 'bg-[#E2774A]/25 text-[#9b3b14]' },
  pocos: { t: 'Pocos casos', c: 'bg-[#efe5d4] text-[#6b6455]' },
  sin: { t: 'Sin datos aún', c: 'bg-[#efe5d4] text-[#8a7f6e]' },
}

export function analizarLectura(l: Lectura): { filas: Fila[]; total: number; sector: string } {
  const sector = l.sector
  const ts: TrabajoF[] = (l.trabajos ?? []).slice(0, 15).map(t => ({ clave: t.clave ?? '', subtipo: t.subtipo ?? '', nombre: t.nombre ?? '', unidades: '', lineas: (t.lineas ?? []).map(z => ({ concepto: z.concepto, importe: aTexto(z.importe), tipo: z.tipo })), precio: '' }))
  const r = repartir(ts, (l.comunes ?? []).map(c => ({ concepto: c.concepto, importe: aTexto(c.importe) })), aTexto(l.total || 0))
  const filas = ts.map((t, i): Fila => {
    const precio = Math.round((r.precios[i] || 0) * 100) / 100
    const op = OPCIONES.find(o => o.sector === sector && o.k === t.clave) ?? null
    const s = op ? analizar(op).s : null
    if (!op || !s) return { nombre: t.nombre || op?.nombre || 'Trabajo', precio, op, nivel: 'sin' }
    const base = { nombre: t.nombre || op.nombre, precio, op, med: s.med, p25: s.p25, p75: s.p75, min: s.min, max: s.max, n: s.n }
    if (s.pocos) return { ...base, nivel: 'pocos' }
    return { ...base, nivel: precio < s.p25 ? 'bien' : precio <= s.p75 ? 'normal' : precio <= s.max ? 'caro' : 'muy' }
  })
  return { filas, total: l.total || filas.reduce((a, f) => a + f.precio, 0), sector }
}

// Banda de lo habitual con tu precio encima
function Banda({ f }: { f: Fila }) {
  if (f.med == null) return null
  const lo = Math.min(f.min!, f.precio) * 0.9, hi = Math.max(f.max!, f.precio) * 1.05
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  return (
    <div className="relative mt-3 h-6" aria-hidden>
      <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#e9dfcf]" />
      <div className="absolute top-1/2 h-[7px] -translate-y-1/2 rounded-full bg-[#7FB596]/60" style={{ left: x(f.p25!), width: `calc(${x(f.p75!)} - ${x(f.p25!)})` }} />
      <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 animate-[aparece_.5s_ease-out_both] rounded-full border-[3px] border-white bg-azul dark:border-[#141824] dark:bg-[#E3E9F9] shadow" style={{ left: x(f.precio) }} />
    </div>
  )
}

export function RevisarPresupuesto({ fichero, cerrar }: { fichero: File; cerrar: () => void }) {
  const [fase, setFase] = useState<Fase>('subiendo'), [lectura, setLectura] = useState<Lectura | null>(null)
  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        if (!firebaseActivo || location.protocol !== 'https:' || /claude/.test(location.hostname)) throw new Error('prueba')
        const s = await subirFactura(fichero); if (!vivo) return
        setFase('leyendo')
        const l = await leerFactura(s.id); if (!vivo) return
        if (l.banco) { pendienteBanco.cuenta = cuentaDeLectura(l.banco); cerrar(); ir('banco'); return }
        if (!l.es_valido || !(l.trabajos?.length)) { setFase('novalido'); return }
        setLectura(l); setFase('listo'); medir('presupuesto', { sector: l.sector, n: l.trabajos.length })
      } catch { if (vivo) setFase('error') }
    })()
    return () => { vivo = false }
  }, [fichero])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }; addEventListener('keydown', f); document.documentElement.style.overflow = 'hidden'; return () => { removeEventListener('keydown', f); document.documentElement.style.overflow = '' } }, [cerrar])
  const res = useMemo(() => lectura ? analizarLectura(lectura) : null, [lectura])
  const cuenta = res ? (['bien', 'normal', 'caro', 'muy'] as const).map(k => [k, res.filas.filter(f => f.nivel === k).length] as const).filter(([, n]) => n) : []
  const caros = res?.filas.filter(f => f.nivel === 'caro' || f.nivel === 'muy').length ?? 0

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Revisión del presupuesto" className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1222]/65 sm:items-center sm:p-6" onClick={e => { if (e.target === e.currentTarget) cerrar() }}>
      <div className="max-h-[94vh] w-full max-w-[760px] animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both] overflow-y-auto rounded-t-[28px] bg-[#FBF7F0] text-azul shadow-2xl sm:rounded-[28px]">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#FBF7F0] px-5 py-4 sm:px-7">
          <p className="text-[15px] font-semibold">Revisión de tu presupuesto</p>
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full hover:bg-black/5"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-5 pb-7 sm:px-7">
          {(fase === 'subiendo' || fase === 'leyendo') && <Procesando fichero={fichero} fase={fase} pasos={PASOS} que="tu presupuesto" />}
          {(fase === 'error' || fase === 'novalido') && (
            <div className="rounded-[20px] bg-white p-6 text-center">
              <p className="text-[18px] font-semibold">{fase === 'novalido' ? 'No hemos encontrado trabajos con precio' : 'No hemos podido leerlo'}</p>
              <p className="mx-auto mt-2 max-w-sm text-[15px] text-[#6b6455]">{fase === 'novalido' ? 'Prueba con una foto más nítida, con el presupuesto entero y los importes a la vista.' : 'Inténtalo de nuevo en un momento, o escribe el trabajo y el precio en el buscador.'}</p>
              <button onClick={cerrar} className="pildora mt-5 h-11 bg-azul px-5 text-[15px] text-white">Volver al buscador</button>
            </div>
          )}
          {res && fase === 'listo' && <>
            <h2 className="display text-[30px] sm:text-[40px]">{caros ? `${caros === 1 ? 'Un trabajo está' : `${caros} trabajos están`} por encima de lo habitual` : 'Nada se sale de lo habitual'}</h2>
            <p className="mt-2 text-[15.5px] text-[#5f594d]">{nombreSector(res.sector)} · {res.filas.length === 1 ? '1 trabajo' : `${res.filas.length} trabajos`} · total {eur(redondo(res.total * 100) / 100)}. Toca uno para ver todos sus precios.</p>
            {cuenta.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{cuenta.map(([k, n]) => <li key={k} className={cn('rounded-full px-3 py-1 text-[13.5px] font-semibold', NIVEL[k].c)}>{n} {NIVEL[k].t.toLowerCase()}</li>)}</ul>}
            <ul className="mt-6 space-y-3">
              {res.filas.map((f, i) => (
                <li key={i} className="animate-[entra_.45s_cubic-bezier(.16,1,.3,1)_both]" style={{ animationDelay: `${120 + i * 110}ms` }}>
                  <button type="button" disabled={!f.op || f.nivel === 'sin'} onClick={() => { if (f.op) { cerrar(); abrirResultado(f.op, f.precio) } }}
                    className="group w-full rounded-[20px] bg-white p-4 text-left ring-1 ring-[#eadfce] enabled:hover:ring-azul/30 sm:p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[16.5px] font-semibold leading-snug">{f.nombre}</p>
                        <span className={cn('mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold', NIVEL[f.nivel].c)}>{NIVEL[f.nivel].t}</span>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[26px] leading-none" style={LED_FUENTE}>{eur(redondo(f.precio))}</p>
                        {f.med != null && <p className="mt-1.5 text-[12.5px] text-[#8a7f6e]">Lo habitual: {eur(redondo(f.med))}</p>}
                      </div>
                    </div>
                    <Banda f={f} />
                    {f.nivel === 'sin' && <p className="mt-2 text-[13.5px] text-[#8a7f6e]">Todavía no tenemos precios de este trabajo para comparar.</p>}
                    {f.op && f.nivel !== 'sin' && <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-azul/70 group-hover:text-azul">Ver todos sus precios<ArrowRight className="h-3.5 w-3.5" /></span>}
                  </button>
                </li>))}
            </ul>
            <p className="mt-5 flex items-start gap-2 text-[13px] leading-snug text-[#8a7f6e]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4f7d63]" />No publicamos nada de un presupuesto. El archivo se borra solo a los 2 días.</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button onClick={() => { cerrar(); ir('subir') }} className="pildora h-12 sm:flex-1 gap-2 bg-azul px-5 text-[15px] text-white hover:bg-noche"><FileUp className="h-4 w-4" />Cuando lo pagues, sube la factura</button>
              <button onClick={cerrar} className="pildora h-12 gap-2 px-5 text-[15px] ring-1 ring-azul/20 hover:bg-white"><RotateCcw className="h-4 w-4" />Revisar otro</button>
            </div>
          </>}
        </div>
      </div>
    </div>,
    document.body,
  )
}

// Botón para elegir el presupuesto (foto o PDF) y abrir la revisión
export function BotonPresupuesto({ className }: { className?: string }) {
  const [f, setF] = useState<File | null>(null), [error, setError] = useState('')
  return (
    <div className={className}>
      <label className="group flex cursor-pointer items-center gap-3 rounded-[16px] border border-dashed border-[#d9cbb4] px-4 py-3 transition-colors hover:border-azul/40 hover:bg-white">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-melocoton/35 transition-transform group-hover:scale-110"><FileUp className="h-[18px] w-[18px]" /></span>
        <span className="min-w-0 flex-1 text-[14.5px] leading-snug"><b className="font-semibold">¿Tienes el presupuesto en papel o PDF?</b><span className="block text-[#6b6455]">Hazle una foto y lo revisamos línea a línea.</span></span>
        <span className="hidden shrink-0 text-[14px] font-semibold underline decoration-azul/30 underline-offset-4 sm:block">Revisar presupuesto</span>
        <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { const x = e.target.files?.[0]; e.target.value = ''; if (!x) return; const m = validarFichero(x); setError(m || ''); if (!m) setF(x) }} />
      </label>
      {error && <p role="alert" className="mt-2 text-[13.5px] font-medium text-[#b9542b]">{error}</p>}
      {f && <RevisarPresupuesto fichero={f} cerrar={() => setF(null)} />}
    </div>
  )
}
