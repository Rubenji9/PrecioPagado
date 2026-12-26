import { useMemo, useState } from 'react'
import { Car, MapPin, CalendarDays, ArrowUpRight, ChevronLeft, Upload } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { pendiente, REGISTROS, TRABAJOS, CUENTA, PAGADO, TIPO, TALLER, resumen, veredicto, valor, anio, aprox, eur, type Registro } from '@/lib/datos'
import { ZONAS, LED_FUENTE } from './Led'
import { CurvaLed } from './Curva'
import { ir } from './comun'
import { cn } from '@/lib/utils'
import { ZonasTrabajo } from './ZonasTrabajo'
import { DetalleFactura } from './Desbloquear'
import { DE_COMUNIDAD } from '@/lib/todo'

const fmt = (n: number) => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' } as Intl.NumberFormatOptions)

function Caso({ r, hora }: { r: Registro; hora?: boolean }) {
  const v = valor(r), pag = PAGADO.includes(r.tr), com = DE_COMUNIDAD.test(r.fu ?? '')
  const det = [r.mo != null && ['Mano de obra', eur(r.mo)], r.h != null && ['Horas', String(r.h).replace('.', ',')], r.ph != null && !hora && ['Precio hora', eur(r.ph)], r.pz != null && ['Piezas', eur(r.pz)]].filter(Boolean) as string[][]
  return (
    <article className="rounded-[20px] bg-white p-6">
      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0">
          <p className="text-[14px]"><span className={pag ? 'font-medium text-verde' : 'text-[#505a63]'}>{TIPO[r.tr] ?? r.tr}</span>{TALLER[r.tt] && <span className="text-[#8d969e]"> en {TALLER[r.tt].toLowerCase()}{r.ca ? ` (${r.ca})` : ''}</span>}{r.iva === 'si' && <span className="text-[#8d969e]">, IVA incluido</span>}{r.iva === 'no' && <span className="text-[#8d969e]">, sin IVA</span>}</p>
          <h3 className="mt-2 text-[18px] leading-snug">{r.d}</h3>
        </div>
        <p className="shrink-0 text-right text-[28px] font-medium leading-none tracking-tight">{v != null ? eur(v) : r.mn != null ? `${fmt(r.mn)}–${eur(r.mx ?? r.mn)}` : ''}{hora && <span className="mt-1 block text-[13px] font-normal text-[#8d969e]">por hora</span>}</p>
      </div>
      {det.length > 0 && <dl className="mt-5 grid grid-cols-2 gap-4 rounded-[14px] bg-suave p-4 text-[14px] sm:grid-cols-4">{det.map(([k, x]) => <div key={k}><dt className="text-[#505a63]">{k}</dt><dd className="mt-0.5 text-[17px] font-medium">{x}</dd></div>)}</dl>}
      {com ? <div className="mt-3 text-[14px]"><DetalleFactura x={{ sector: 'talleres', k: r.g, p: v ?? r.p ?? 0, fe: r.fe, l: r.l, n: r.n }} extra={r.c} /></div> : r.n && <p className="mt-4 text-[15px] text-[#505a63]">{r.n}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-[#505a63]">
        {!com && r.c && <span className="inline-flex items-center gap-1.5"><Car className="h-4 w-4" />{r.c}</span>}
        {!com && r.l && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{r.l}</span>}
        {!com && r.fe && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />{r.fe}{aprox(r) ? ' (aprox.)' : ''}</span>}
        {r.u ? <a href={r.u} target="_blank" rel="noopener" className="ml-auto inline-flex items-center gap-1 font-medium text-tinta underline decoration-[#c9c9cd] underline-offset-4 hover:decoration-tinta">{r.fu || 'Fuente'}<ArrowUpRight className="h-4 w-4" /></a> : r.fu && <span className="ml-auto">{r.fu}</span>}
      </div>
    </article>
  )
}

function Comprobar({ rs, hora }: { rs: Registro[]; hora?: boolean }) {
  const s = resumen(rs)
  const [txt, setTxt] = useState(() => { const v = pendiente.precio; pendiente.precio = ''; return v })
  if (!s) return null
  const x = parseFloat(txt.replace(/\./g, '').replace(',', '.'))
  const ok = isFinite(x) && x > 0, v = ok ? veredicto(x, s) : null
  const lo = Math.min(s.min, ok ? x : s.min) * 0.9, hi = Math.max(s.max, ok ? x : s.max) * 1.05
  const zona = (n: number) => s.pocos ? 'normal' : n < s.p25 ? 'bien' : n <= s.p75 ? 'normal' : 'caro'
  const color = ok ? ZONAS[zona(x)] : '#F6F0E6'
  const casos = rs.filter(r => CUENTA.includes(r.tr) && valor(r) != null)
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-[#131a2e] p-7 text-suave sm:p-10">
      <div className="relative grid gap-6 md:grid-cols-[auto_1fr] md:items-end">
        <label className="flex h-20 items-center gap-3 rounded-full bg-white/10 px-7 ring-1 ring-white/20 focus-within:ring-2 focus-within:ring-suave md:w-80">
          <span className="sr-only">Lo que te piden</span>
          <input inputMode="decimal" value={txt} onChange={e => setTxt(e.target.value)} placeholder={hora ? 'Precio por hora' : 'Lo que te piden'} className="w-full bg-transparent text-[36px] tracking-[0.02em] outline-none placeholder:font-sans placeholder:text-[19px] placeholder:font-normal placeholder:tracking-normal placeholder:text-suave/50" style={LED_FUENTE} />
          <span className="text-[22px] text-suave/60">€</span>
        </label>
        <div aria-live="polite">
          <p className="text-[24px] leading-tight tracking-[0.04em] sm:text-[30px]" style={{ ...LED_FUENTE, color }}>{v ? v.titulo.toUpperCase() : 'COMPRUEBA TU PRESUPUESTO'}</p>
          <p className="mt-2 max-w-lg text-[15.5px] text-suave/75">{v ? v.texto : `Escribe lo que te piden, con IVA, y lo situamos entre los ${s.n} casos.`}</p>
        </div>
      </div>
      <div className="relative mt-8"><CurvaLed puntos={casos.map(r => ({ v: valor(r)!, fuerte: PAGADO.includes(r.tr) }))} lo={lo} hi={hi} p25={s.pocos ? s.min : s.p25} p75={s.pocos ? s.max : s.p75} marcador={ok ? x : null} alto={200} /></div>
      <div className="relative mt-3 flex justify-between text-[12.5px] text-suave/50"><span>{eur(Math.round(lo))}</span><span>Cada marca de abajo es un caso real</span><span>{eur(Math.round(hi))}</span></div>
    </section>
  )
}

export function Trabajo({ k }: { k: string }) {
  const t = TRABAJOS.find(x => x.k === k)!
  const todos = useMemo(() => REGISTROS.filter(r => r.g === k), [k])
  const subs = [...new Set(todos.map(r => r.t))]
  const [sub, setSub] = useState(''), [taller, setTaller] = useState('todos'), [rec, setRec] = useState(false), [lim, setLim] = useState(8)
  const rs = todos.filter(r => (!sub || r.t === sub) && (taller === 'todos' || r.tt === taller) && (!rec || anio(r) >= 2024))
  const s = resumen(rs)
  const casos = rs.filter(r => CUENTA.includes(r.tr)).sort((a, b) => (b.fe || '').localeCompare(a.fe || ''))
  const refs = rs.filter(r => !CUENTA.includes(r.tr))
  const itv = k === 'itv'
  const h = t.porHora ? ' /h' : ''

  return (
    <main className="bg-suave">
      <section className="bg-[linear-gradient(180deg,#F4EBDD_0%,#EADBC5_100%)] text-azul">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pb-20">
          <button onClick={() => ir('talleres')} className="inline-flex items-center gap-1 text-[15px] text-azul/60 hover:text-azul"><ChevronLeft className="h-4 w-4" />Talleres</button>
          <h1 className="display mt-8 max-w-4xl text-[44px] sm:text-[76px]">{t.titulo}</h1>
          {!itv && s && (
            <dl className="mt-12 grid max-w-3xl grid-cols-2 gap-x-10 gap-y-8 sm:grid-cols-3">
              {s.pocos ? <>
                <div><dt className="text-[15px] text-azul/60">Casos entre</dt><dd className="mt-1 text-[34px] font-medium tracking-tight sm:text-[44px]">{s.min === s.max ? eur(s.min) : `${fmt(s.min)}–${eur(s.max)}`}{h}</dd></div>
              </> : <>
                <div><dt className="text-[15px] text-azul/60">Precio habitual</dt><dd className="mt-1 text-[44px] font-medium tracking-tight sm:text-[56px]">{eur(Math.round(s.med))}{h}</dd></div>
                <div><dt className="text-[15px] text-azul/60">La mitad paga entre</dt><dd className="mt-1 whitespace-nowrap text-[28px] font-medium tracking-tight sm:mt-4 sm:text-[34px]">{fmt(s.p25)}–{eur(Math.round(s.p75))}</dd></div>
              </>}
              <div><dt className="text-[15px] text-azul/60">Casos</dt><dd className="mt-1 text-[28px] font-medium tracking-tight sm:mt-4 sm:text-[34px]">{s.n}<span className="ml-2 text-[15px] font-normal text-azul/60">{s.pagados} pagados</span></dd></div>
            </dl>
          )}
          {itv && <p className="mt-6 max-w-xl text-lg text-azul/70">Tarifas oficiales de 2026 para turismos. Cada comunidad fija la suya.</p>}
        </div>
      </section>

      {!itv && (
        <div className="sticky top-16 z-30 border-b border-[#e2e2e7] bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-3 sm:px-8">
            {subs.length > 1 && <div className="flex flex-wrap gap-1.5">{['', ...subs].map(x => <button key={x} onClick={() => setSub(x)} className={cn('h-10 rounded-full px-4 text-[15px] font-medium', sub === x ? 'bg-azul text-white' : 'bg-suave hover:bg-arena')}>{x || 'Todo'}</button>)}</div>}
            <Select value={taller} onValueChange={setTaller}>
              <SelectTrigger className="h-10 w-48 rounded-full border-0 bg-suave"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="todos">Todos los talleres</SelectItem><SelectItem value="oficial">Taller oficial</SelectItem><SelectItem value="independiente">Independiente</SelectItem><SelectItem value="cadena">Cadena</SelectItem></SelectContent>
            </Select>
            <div className="flex items-center gap-2"><Switch id="rec" checked={rec} onCheckedChange={setRec} /><Label htmlFor="rec" className="cursor-pointer text-[15px] font-normal">Solo desde 2024</Label></div>
          </div>
        </div>
      )}

      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-8">
          {itv ? (
            <div className="overflow-hidden rounded-[20px] bg-white">
              <table className="w-full text-[15px]"><thead className="text-left text-[#505a63]"><tr><th className="p-4 font-normal">Comunidad y combustible</th><th className="p-4 text-right font-normal">Precio</th><th className="hidden p-4 font-normal sm:table-cell">Fuente</th></tr></thead>
                <tbody>{rs.map((r, i) => <tr key={i} className="border-t border-[#e2e2e7]"><td className="p-4">{r.d.replace('ITV turismo ', '').replace(' · ', ', ')}</td><td className="whitespace-nowrap p-4 text-right text-[17px] font-medium">{r.p != null ? eur(r.p) : `${fmt(r.mn!)}–${eur(r.mx!)}`}</td><td className="hidden p-4 sm:table-cell"><a className="underline decoration-[#c9c9cd] underline-offset-4" href={r.u} target="_blank" rel="noopener">{r.fu}</a></td></tr>)}</tbody></table>
            </div>
          ) : !s && refs.length ? (
            <div className="rounded-[20px] bg-white p-8 sm:p-10">
              <p className="text-[15px] text-[#505a63]">Aún no tenemos facturas de este trabajo. Estudios y precios anunciados lo sitúan entre</p>
              <p className="mt-2 text-[40px] font-medium tracking-tight">{fmt(Math.min(...refs.map(r => r.mn ?? valor(r) ?? Infinity)))}–{eur(Math.max(...refs.map(r => r.mx ?? valor(r) ?? 0)))}{h}</p>
              <p className="mt-2 text-[15px] text-[#505a63]">Varía mucho según el coche. Mira cada referencia abajo y, si ya lo has pagado, sube tu factura: será de las primeras.</p>
              <button className="pildora mt-6 bg-tinta text-white" onClick={() => ir('subir')}>Subir mi factura</button>
            </div>
          ) : !s ? (
            <div className="rounded-[20px] bg-white p-10 text-center"><p className="text-[22px]">No hay precios con estos filtros</p><p className="mt-2 text-[#505a63]">Quita algún filtro o sé el primero en subir el tuyo.</p><button className="pildora mt-6 bg-tinta text-white" onClick={() => ir('subir')}>Subir mi factura</button></div>
          ) : (
            <>
              {s.pocos && <p className="text-[15px] text-[#505a63]">Con menos de 5 casos no damos un precio habitual: mira cada caso abajo.</p>}
              <Comprobar key={`${sub}${taller}${rec}`} rs={rs} hora={t.porHora} />
            </>
          )}
          {!itv && <ZonasTrabajo sector="talleres" k={k} />}
          {!itv && (
            <section>
              <h2 className="display text-[36px] sm:text-[44px]">{casos.length ? 'Casos uno a uno' : 'De dónde sale cada precio'}</h2>
              <div className="mt-6 space-y-3">{casos.slice(0, lim).map((r, i) => <Caso key={i} r={r} hora={t.porHora} />)}</div>
              {casos.length > lim && <button className="pildora mt-6 h-12 bg-white text-[15px] ring-1 ring-[#e2e2e7] hover:bg-[#fafafa]" onClick={() => setLim(l => l + 8)}>Ver {Math.min(8, casos.length - lim)} casos más</button>}
              {refs.length > 0 && (
                <Accordion key={casos.length ? 1 : 0} type="single" collapsible defaultValue={casos.length ? undefined : 'r'} className="mt-6 rounded-[20px] bg-white px-6">
                  <AccordionItem value="r" className="border-0"><AccordionTrigger className="text-[17px] font-medium">Estudios y precios anunciados ({refs.length})</AccordionTrigger>
                    <AccordionContent className="space-y-3">{refs.map((r, i) => <Caso key={i} r={r} hora={t.porHora} />)}</AccordionContent></AccordionItem>
                </Accordion>
              )}
            </section>
          )}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <div className="rounded-[20px] bg-white p-6"><h2 className="text-[20px]">Qué suele incluir</h2><p className="mt-2 text-[15px] leading-relaxed text-[#505a63]">{t.incluye}</p></div>
          {t.preguntas.length > 0 && <div className="rounded-[20px] bg-white p-6"><h2 className="text-[20px]">Pregunta antes de aceptar</h2><ul className="mt-3 space-y-3 text-[15px]">{t.preguntas.map(p => <li key={p} className="flex gap-3"><span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-melocoton" />{p}</li>)}</ul></div>}
          {!itv && <div className="rounded-[20px] bg-white p-6"><h2 className="text-[20px]">Tus derechos</h2><ul className="mt-3 space-y-2 text-[15px] text-[#505a63]"><li>Puedes pedir presupuesto por escrito antes de que toquen el coche.</li><li>La reparación tiene garantía de 3 meses o 2.000 km.</li></ul></div>}
          <div className="rounded-[20px] bg-azul p-6 text-white"><p className="text-[20px]">¿Ya lo has pagado?</p><p className="mt-1 text-[15px] text-white/80">Tu precio ayuda a la siguiente persona.</p><button className="pildora mt-5 h-12 w-full gap-2 bg-white text-[15px] text-tinta" onClick={() => ir('subir')}><Upload className="h-4 w-4" />Subir mi factura</button></div>
        </aside>
      </div>
    </main>
  )
}
