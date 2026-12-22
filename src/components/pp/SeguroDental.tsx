// ¿Te compensa un seguro dental? Marcas los tratamientos que crees que vas a necesitar en un año y
// comparamos: pagarlos sin seguro (lo habitual) frente a cada seguro (cuota del año + su precio por tratamiento).
import { useMemo, useState } from 'react'
import { ArrowLeft, Minus, Plus, ExternalLink, Info, Check } from 'lucide-react'
import SEGUROS from '@/data/seguros_dentales.json'
import { FUENTES } from '@/lib/fuentes'
import { fichas } from '@/lib/catalogo'
import { eur } from '@/lib/datos'
import { ir } from '@/lib/ruta'
import { LED_FUENTE } from './Led'
import { cn } from '@/lib/utils'

type Seguro = { k: string; nombre: string; cuota: number; red: string[]; incluidos: string[]; fuente: string; fuenteNombre: string; nota: string }
const LISTA = SEGUROS as Seguro[]
// Tratamientos que se pueden marcar (los más comunes primero)
const TRAT = ['revision', 'limpieza', 'empaste', 'endodoncia', 'extraccion', 'cordal', 'reconstruccion', 'corona', 'implante', 'corona_implante', 'ferula', 'blanqueamiento', 'brackets', 'invisible']
const INICIAL: Record<string, number> = { revision: 1, limpieza: 1, empaste: 1 }

export function SeguroDental() {
  const s = FUENTES.dentistas
  const fs = fichas('dentistas')
  const [n, setN] = useState<Record<string, number>>(INICIAL)
  const [personas, setPersonas] = useState(1)

  // Precio sin seguro de cada tratamiento: lo habitual (pagados y tarifas sin seguro) o, si no hay, el centro del rango
  const sinSeguro = useMemo(() => Object.fromEntries(TRAT.map(k => {
    const f = fs.find(x => x.k === k)
    const v = f?.habitual?.med ?? (f?.orientativo ? (f.orientativo.lo + f.orientativo.hi) / 2 : null)
    return [k, v]
  })), [fs])
  // Precio de cada seguro por tratamiento, de sus tarifas publicadas
  const tarifas = useMemo(() => Object.fromEntries(LISTA.map(seg => [seg.k, Object.fromEntries(TRAT.map(k => {
    if (seg.incluidos.includes(k)) return [k, { p: 0, fuente: seg.fuente }]
    const x = s.datos.find(d => d.g === 'seguro' && d.t === k && seg.red.includes(d.ce))
    return [k, x ? { p: x.p, fuente: x.u } : null]
  }))])), [s])

  const tratamientos = TRAT.filter(k => sinSeguro[k] != null).map(k => ({ k, nombre: s.items.find(i => i.k === k)!.nombre }))
  const marcados = tratamientos.filter(t => (n[t.k] ?? 0) > 0)
  const totalSin = marcados.reduce((a, t) => a + (sinSeguro[t.k] ?? 0) * n[t.k], 0)
  const opciones = LISTA.map(seg => {
    const cuotaAnual = seg.cuota * 12 * personas
    let trat = 0; const sinDato: string[] = []
    for (const t of marcados) { const x = tarifas[seg.k][t.k]; if (x) trat += x.p * n[t.k]; else { trat += (sinSeguro[t.k] ?? 0) * n[t.k]; sinDato.push(t.nombre) } }
    return { seg, cuotaAnual, trat, total: cuotaAnual + trat, sinDato }
  }).sort((a, b) => a.total - b.total)
  const mejor = opciones[0]
  const ahorro = totalSin - mejor.total
  const max = Math.max(totalSin, ...opciones.map(o => o.total), 1)
  const cambia = (k: string, d: number) => setN(x => ({ ...x, [k]: Math.max(0, Math.min(20, (x[k] ?? 0) + d)) }))

  return (
    <main className="bg-suave text-azul">
      <div className="mx-auto max-w-[1100px] px-4 pb-20 pt-8 sm:px-8">
        <button onClick={() => ir('dentistas')} className="inline-flex items-center gap-1.5 text-[14px] text-azul/60 hover:text-azul"><ArrowLeft className="h-4 w-4" />Dentistas</button>
        <h1 className="display mt-4 text-[38px] leading-[1] sm:text-[58px]">¿Te compensa un seguro dental?</h1>
        <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">Marca lo que crees que vas a necesitar este año. Comparamos lo que pagarías sin seguro con lo que pagarías con cada seguro: la cuota de todo el año más su precio por cada tratamiento.</p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
          <section aria-label="Tratamientos" className="rounded-[24px] bg-white p-4 ring-1 ring-[#e8dcc8] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7d9] pb-4">
              <h2 className="text-[17px] font-semibold">En un año, entre todos</h2>
              <Contador etiqueta="Personas en el seguro" v={personas} cambia={d => setPersonas(p => Math.max(1, Math.min(6, p + d)))} sufijo={personas === 1 ? 'persona' : 'personas'} />
            </div>
            <ul className="divide-y divide-[#f0e7d9]">
              {tratamientos.map(t => (
                <li key={t.k} className="flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{t.nombre}</span><span className="text-[12.5px] text-[#8a7f6e]">Sin seguro, unos {eur(Math.round(sinSeguro[t.k]!))}</span></span>
                  <Contador etiqueta={t.nombre} v={n[t.k] ?? 0} cambia={d => cambia(t.k, d)} />
                </li>))}
            </ul>
          </section>

          <aside className="sticky self-start space-y-4" style={{ top: 'calc(var(--nav-alto, 64px) + 16px)' }}>
            <section aria-live="polite" className="rounded-[24px] bg-[#131a2e] p-5 text-suave sm:p-6">
              {!marcados.length ? <p className="text-[15px] text-white/70">Marca al menos un tratamiento para comparar.</p> : <>
                <p className="text-[13px] font-medium text-white/60">Te sale más barato</p>
                <p className="mt-1 text-[24px] font-semibold leading-tight">{ahorro > 0 ? mejor.seg.nombre : 'Sin seguro'}</p>
                <p className="mt-3 text-[44px] leading-none text-melocoton" style={{ ...LED_FUENTE, textShadow: '0 0 22px rgba(240,169,121,.45)' }}>{eur(Math.round(Math.abs(ahorro)))}</p>
                <p className="mt-2 text-[14px] text-white/70">{ahorro > 0 ? 'de ahorro en el año frente a pagarlo todo sin seguro.' : `menos que con el seguro más barato (${mejor.seg.nombre}).`}</p>
                <ul className="mt-5 space-y-2.5">
                  {[{ k: 'sin', nombre: 'Sin seguro', total: totalSin, detalle: 'Lo habitual en clínicas', sinDato: [] as string[] }, ...opciones.map(o => ({ k: o.seg.k, nombre: o.seg.nombre, total: o.total, detalle: `${eur(Math.round(o.cuotaAnual))} de cuota + ${eur(Math.round(o.trat))} en tratamientos`, sinDato: o.sinDato }))]
                    .sort((a, b) => a.total - b.total).map((o, i) => (
                    <li key={o.k}>
                      <div className="flex items-baseline justify-between gap-3 text-[14px]"><span className={cn('min-w-0 truncate', i === 0 && 'font-semibold')}>{i === 0 && <Check className="mr-1 inline h-4 w-4 text-melocoton" />}{o.nombre}</span><b className="shrink-0 tabular-nums">{eur(Math.round(o.total))}</b></div>
                      <span className="mt-1 block h-2 rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${(o.total / max) * 100}%`, background: i === 0 ? '#F0A979' : 'rgba(246,240,230,.45)' }} /></span>
                      <span className="mt-1 block text-[12px] text-white/50">{o.detalle}{o.sinDato.length ? ` · sin tarifa publicada de ${o.sinDato.join(', ').toLowerCase()}: contamos el precio sin seguro` : ''}</span>
                    </li>))}
                </ul>
              </>}
            </section>
            <section className="rounded-[20px] bg-white p-4 text-[13px] leading-relaxed text-[#6b6455] ring-1 ring-[#e8dcc8]">
              <p className="flex items-start gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0" />Es una estimación. Con seguro solo cuentan las clínicas de su red. La cuota es el precio desde para una persona y cambia con la edad, la provincia y los packs familiares.</p>
              <ul className="mt-3 space-y-1.5">{LISTA.map(sg => <li key={sg.k}><b className="text-azul">{sg.nombre}</b>: {eur(sg.cuota)} al mes. {sg.nota} <a href={sg.fuente} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 underline underline-offset-2">{sg.fuenteNombre}<ExternalLink className="h-3 w-3" /></a></li>)}</ul>
              <p className="mt-3">Los precios por tratamiento salen de las tarifas que publica cada seguro y de lo que paga la gente sin seguro. <button onClick={() => ir('dentistas')} className="underline underline-offset-2">Ver todos los precios de dentistas</button>.</p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}

function Contador({ v, cambia, etiqueta, sufijo }: { v: number; cambia: (d: number) => void; etiqueta: string; sufijo?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <button type="button" onClick={() => cambia(-1)} disabled={v <= 0} aria-label={`Quitar ${etiqueta}`} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-azul/15 hover:bg-suave disabled:opacity-30"><Minus className="h-4 w-4" /></button>
      <span className={cn('min-w-[2.2rem] text-center text-[18px] tabular-nums', v > 0 ? 'text-azul' : 'text-[#b9ad99]')} style={LED_FUENTE} aria-live="polite">{v}</span>
      <button type="button" onClick={() => cambia(1)} aria-label={`Añadir ${etiqueta}`} className="grid h-9 w-9 place-items-center rounded-full bg-azul text-white hover:bg-noche"><Plus className="h-4 w-4" /></button>
      {sufijo && <span className="ml-1 text-[13px] text-[#6b6455]">{sufijo}</span>}
    </span>
  )
}
