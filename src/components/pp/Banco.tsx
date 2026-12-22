// "¿Cuánto te cobra tu banco?": se sube el Estado de comisiones (o se apunta a mano), se ve cuánto se ha pagado,
// qué parte sobra, cómo quitarla en el propio banco y qué cuentas sin comisiones puede abrir esa persona.
// Información general: no cobramos de ningún banco, así que no empujamos ninguno.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, FileUp, Loader2, Landmark, Info, RotateCcw, PencilLine, X, ExternalLink, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { analizar, alternativas, bancoDe, totalDe, cuentaDeLectura, pendienteBanco, BANCOS, EJEMPLO, INGRESOS, MANUAL, PERFIL_BANCO, REVISADO, TIPOS, type Cuenta, type PerfilBanco } from '@/lib/banco'
import { leerComisiones, MAX_MB_BANCO } from '@/lib/firebase'
import { medir } from '@/lib/medir'
import { cn } from '@/lib/utils'

const MEDIA_MANTENIMIENTO = 167 // € al año, cuenta sin bonificar (VII Barómetro de comisiones de ASUFIN, mayo de 2026)
const fmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 0 })
const euros = (v: number) => `${fmt.format(Math.round(v * 100) / 100).replace(/,(\d)$/, ',$10')} €`
const ETIQUETA = { si: ['Se puede quitar', 'bg-[#e3f0e1] text-[#2f6b3a]'], casi: ['Depende de cómo la uses', 'bg-[#fdf0dc] text-[#8a5a12]'], revisa: ['Revísala', 'bg-[#f8e1d6] text-[#B4552A]'], no: ['Normal', 'bg-suave text-azul/70'] } as const

export function Banco() {
  const [cuentas, setCuentas] = useState<Cuenta[]>([])
  const [p, setP] = useState<PerfilBanco>(PERFIL_BANCO)
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [manual, setManual] = useState(false)
  const [todas, setTodas] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const a = useMemo(() => analizar(cuentas, p), [cuentas, p])
  const alts = useMemo(() => a ? alternativas(p, a.banco.k) : [], [a, p])
  const pon = (x: Partial<PerfilBanco>) => setP(v => ({ ...v, ...x }))
  const ver = () => setTimeout(() => document.getElementById('resultado-banco')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  const anadir = (c: Cuenta) => { setCuentas(v => [...v.filter(x => x.id !== 'ejemplo'), c]); medir('banco_comisiones', { k: bancoDe(c.banco).k, n: Math.min(99, Math.round(totalDe(c) / 10)) }); ver() }

  const subir = async (f?: File | null) => {
    if (!f) return
    setError(''); setAviso(''); setLeyendo(true)
    try {
      const l = await leerComisiones(f)
      const c = cuentaDeLectura(l), comisiones = c.comisiones
      if (!comisiones.length && !l.es_estado) { setError('No encuentro comisiones en este documento. ¿Es el Estado de comisiones? Si lo prefieres, apúntalas a mano.'); return }
      if (!l.es_estado) setAviso('No parece un Estado de comisiones, pero hemos sacado lo que había. Revisa que esté bien.')
      anadir(c)
    } catch (e) { setError((e as Error).message) } finally { setLeyendo(false); if (input.current) input.current.value = '' }
  }

  // Viene de "Subir" con el documento ya leído
  useEffect(() => { const c = pendienteBanco.cuenta; if (c) { pendienteBanco.cuenta = null; anadir(c) } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const chip = (activo: boolean) => cn('inline-flex h-10 items-center rounded-full px-4 text-[14px] font-medium transition-colors', activo ? 'bg-azul text-white' : 'bg-white text-azul ring-1 ring-[#e3d6c0] hover:ring-azul/40')
  const sino = (k: 'pension' | 'oficina' | 'efectivo', t: string) => <button type="button" aria-pressed={p[k]} onClick={() => pon({ [k]: !p[k] })} className={chip(p[k])}>{t}</button>
  const lista = todas ? alts : alts.slice(0, 6)

  return (
    <main className="bg-suave text-azul">
      <div className="mx-auto max-w-[1100px] px-4 pb-20 pt-10 sm:px-8 sm:pt-14">
        <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-medium ring-1 ring-[#e3d6c0]"><Landmark className="h-4 w-4 text-[#b85d24]" />Tu banco</p>
        <h1 className="display mt-4 max-w-3xl text-[38px] leading-[1.02] sm:text-[58px]">¿Cuánto te cobra tu banco?</h1>
        <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">Sube el documento de comisiones que te manda tu banco cada enero y te decimos cuánto has pagado, qué parte te puedes ahorrar y cómo. No cobramos de ningún banco.</p>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
          {/* Paso 1: el documento */}
          <section aria-label="Tus comisiones" className="rounded-[24px] bg-white p-4 ring-1 ring-[#e8dcc8] sm:p-6">
            <h2 className="text-[17px] font-semibold">Sube tu Estado de comisiones</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-[#6b6455]">Lo encuentras en el buzón de la app o de la banca online, o te llega por correo en enero. Vale el PDF o una foto. Ignoramos tu nombre y tu número de cuenta, y el documento no se guarda.</p>
            <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" id="doc-banco" onChange={e => void subir(e.target.files?.[0])} />
            <label htmlFor="doc-banco" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void subir(e.dataTransfer.files?.[0]) }}
              className={cn('mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-[#e3d6c0] bg-suave px-4 py-8 text-center transition-colors hover:border-azul/40', leyendo && 'pointer-events-none opacity-70')}>
              {leyendo ? <Loader2 className="h-7 w-7 animate-spin" /> : <FileUp className="h-7 w-7" />}
              <span className="text-[15.5px] font-semibold">{leyendo ? 'Leyendo tus comisiones…' : 'Elegir el PDF o una foto'}</span>
              <span className="text-[13px] text-[#8a7f6e]">Hasta {MAX_MB_BANCO} MB. Si tienes varias cuentas, sube un documento por cada una.</span>
            </label>
            {error && <p role="alert" className="mt-3 flex gap-2 rounded-[14px] bg-[#f8e1d6] p-3 text-[14px] text-[#7a3517]"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
            {aviso && <p className="mt-3 flex gap-2 rounded-[14px] bg-[#fdf0dc] p-3 text-[14px] text-[#6b4a10]"><Info className="mt-0.5 h-4 w-4 shrink-0" />{aviso}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
              <button onClick={() => setManual(v => !v)} className="inline-flex items-center gap-1.5 font-medium underline decoration-azul/25 underline-offset-4 hover:decoration-azul"><PencilLine className="h-4 w-4" />{manual ? 'Cerrar' : 'Prefiero apuntarlo a mano'}</button>
              {!cuentas.length && <button onClick={() => { setCuentas([EJEMPLO]); ver() }} className="text-azul/70 underline underline-offset-4 hover:text-azul">Ver un ejemplo</button>}
            </div>
            {manual && <Manual alGuardar={c => { anadir(c); setManual(false) }} />}
            {cuentas.length > 0 && <ul className="mt-5 space-y-2 border-t border-[#efe6d8] pt-4">
              {cuentas.map(c => (
                <li key={c.id} className="flex items-center justify-between gap-3 rounded-[14px] bg-suave px-4 py-2.5 text-[14.5px]">
                  <span className="min-w-0"><b className="font-semibold">{c.banco}</b>{c.cuenta && <span className="text-[#6b6455]"> · {c.cuenta}</span>}{c.anio && <span className="text-[#8a7f6e]"> · {c.anio}</span>}{c.id === 'ejemplo' && <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[12px]">Ejemplo</span>}</span>
                  <span className="flex shrink-0 items-center gap-2"><b className="tabular-nums">{euros(totalDe(c))}</b><button aria-label={`Quitar ${c.banco}`} onClick={() => setCuentas(v => v.filter(x => x.id !== c.id))} className="rounded-full p-1 text-azul/50 hover:bg-white hover:text-azul"><X className="h-4 w-4" /></button></span>
                </li>
              ))}
            </ul>}
          </section>

          {/* Paso 2: su situación, para saber qué cuentas puede abrir */}
          <section aria-label="Tu situación" className="rounded-[24px] bg-white p-4 ring-1 ring-[#e8dcc8] sm:p-6">
            <h2 className="text-[17px] font-semibold">Tu situación</h2>
            <p className="mt-1 text-[14px] text-[#6b6455]">Para decirte qué cuentas sin comisiones puedes abrir. Nada de esto se guarda.</p>
            <fieldset className="mt-4"><legend className="mb-2 text-[13.5px] text-[#8a7f6e]">Nómina, pensión o ingresos que entran cada mes</legend><div className="flex flex-wrap gap-2">
              {INGRESOS.map(([v, t]) => <button key={v} type="button" aria-pressed={p.ingresos === v} onClick={() => pon({ ingresos: p.ingresos === v ? null : v })} className={chip(p.ingresos === v)}>{t}</button>)}
            </div></fieldset>
            <fieldset className="mt-4"><legend className="mb-2 text-[13.5px] text-[#8a7f6e]">Más cosas</legend><div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] ring-1 ring-[#e3d6c0]">Edad<input type="number" inputMode="numeric" min={18} max={99} value={p.edad ?? ''} onChange={e => pon({ edad: e.target.value ? Math.max(0, Math.min(99, +e.target.value)) : null })} className="w-12 bg-transparent font-semibold outline-none" /></label>
              {sino('pension', 'Es una pensión')}{sino('oficina', 'Necesito oficina')}{sino('efectivo', 'Saco efectivo a menudo')}
            </div></fieldset>
          </section>
        </div>

        {/* Resultado */}
        {a && <section id="resultado-banco" aria-label="Lo que te cobra tu banco" className="mt-10 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[26px] font-semibold sm:text-[32px]">Lo que te cobra tu banco</h2>
            <button onClick={() => { setCuentas([]); setError(''); setAviso('') }} className="inline-flex items-center gap-1.5 text-[14px] text-azul/60 hover:text-azul"><RotateCcw className="h-4 w-4" />Empezar de nuevo</button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-[1fr_1.1fr]">
            <div className="rounded-[24px] bg-azul p-6 text-white sm:p-7">
              <p className="text-[15px] text-white/70">{a.total ? `Te han cobrado en comisiones${cuentas[0]?.anio ? ` en ${cuentas[0].anio}` : ' en un año'}` : 'Comisiones en un año'}</p>
              <p className="display mt-1 text-[56px] leading-none tabular-nums sm:text-[68px]">{euros(a.total)}</p>
              {a.total > 0 && a.evitable > 0 ? <p className="mt-4 text-[17px] leading-snug">Te podrías ahorrar <b className="text-melocoton">unos {euros(a.evitable)} al año</b>.</p>
                : a.total === 0 ? <p className="mt-4 flex items-center gap-2 text-[17px]"><CheckCircle2 className="h-5 w-5 text-melocoton" />Tu banco no te cobra nada. Bien hecho.</p>
                : <p className="mt-4 text-[17px]">Lo que pagas depende sobre todo de cómo usas la cuenta.</p>}
              {cuentas.some(c => c.interesDescubierto > 0) && <p className="mt-3 text-[14px] text-white/70">Aparte, {euros(cuentas.reduce((s, c) => s + c.interesDescubierto, 0))} en intereses por números rojos.</p>}
            </div>
            <Comparar total={a.mantenimiento} />
          </div>

          {a.porTipo.length > 0 && <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {a.porTipo.map(x => { const t = TIPOS[x.tipo], [et, ec] = ETIQUETA[t.evitable]; return (
              <li key={x.tipo} className="flex flex-col rounded-[20px] bg-white p-5 ring-1 ring-[#e3d6c0]">
                <div className="flex items-start justify-between gap-3"><h3 className="text-[16.5px] font-semibold">{t.t}</h3><b className="shrink-0 text-[17px] tabular-nums">{euros(x.total)}</b></div>
                {x.conceptos.length > 0 && <p className="mt-0.5 text-[13px] text-[#8a7f6e]">{x.conceptos.join(' · ')}</p>}
                <span className={cn('mt-3 w-fit rounded-full px-2.5 py-1 text-[12.5px] font-medium', ec)}>{et}</span>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#4f4a40]">{t.consejo}</p>
              </li>) })}
          </ul>}

          {a.revisar.length > 0 && <div className="mt-6 rounded-[22px] bg-[#f8e1d6] p-5 text-[#5a2a14] sm:p-6">
            <h3 className="flex items-center gap-2 text-[18px] font-semibold"><AlertTriangle className="h-5 w-5" />Revisa la reclamación por números rojos</h3>
            <p className="mt-2 text-[15px] leading-relaxed">Te han cobrado {euros(a.revisar.reduce((s, x) => s + x.total, 0))} por este concepto{a.revisar.reduce((s, x) => s + (x.veces ?? 1), 0) > 1 ? `, ${a.revisar.reduce((s, x) => s + (x.veces ?? 1), 0)} veces` : ''}. El Banco de España solo la admite si el banco hizo una gestión real para reclamarte la deuda. No vale cobrarla de forma automática ni repetirla por el mismo descubierto.</p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-[14.5px] leading-relaxed">
              <li>Pide por escrito al servicio de atención al cliente de tu banco que te la devuelva, explicando que no hubo ninguna gestión de reclamación.</li>
              <li>Si no te contesta o no te da la razón, puedes reclamar gratis al Banco de España en su Portal del Cliente Bancario.</li>
            </ol>
            <a href="https://clientebancario.bde.es" target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1 text-[14.5px] font-medium underline underline-offset-4">Portal del Cliente Bancario<ExternalLink className="h-3.5 w-3.5" /></a>
          </div>}

          {/* En su propio banco */}
          {(a.banco.gratisSi || a.banco.online) && a.total > 0 && <div className="mt-6 rounded-[22px] bg-white p-5 ring-1 ring-[#e3d6c0] sm:p-6">
            <h3 className="text-[19px] font-semibold">Cómo dejar de pagar en {a.banco.nombre}</h3>
            {a.deberiaSerGratis && <p className="mt-3 flex gap-2 rounded-[14px] bg-[#e3f0e1] p-3 text-[14.5px] leading-relaxed text-[#24502c]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />{a.deberiaSerGratis}</p>}
            {a.banco.gratisSi && <p className="mt-3 text-[15px] leading-relaxed text-[#4f4a40]"><b className="font-semibold text-azul">{a.banco.cuenta}</b> ({a.banco.cobra}). {a.banco.gratisSi}</p>}
            {a.banco.online && <p className="mt-3 text-[15px] leading-relaxed text-[#4f4a40]"><b className="font-semibold text-azul">Su cuenta sin comisiones:</b> {a.banco.online} Si ya eres cliente, pregunta si te pueden pasar a ella.</p>}
          </div>}

          {/* Cuentas que puede abrir */}
          <div className="mt-10">
            <h3 className="text-[22px] font-semibold sm:text-[26px]">Cuentas sin comisiones que puedes abrir</h3>
            <p className="mt-1.5 text-[15px] text-[#6b6455]">{p.ingresos == null ? 'Marca tus ingresos arriba para quitar las que no te encajan.' : `Con lo que nos has contado, ${alts.length} cuentas no te cobrarían mantenimiento.`} No están ordenadas de mejor a peor: elige por lo que te importe.</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map(c => (
                <li key={c.k} className="flex flex-col rounded-[20px] bg-white p-5 ring-1 ring-[#e3d6c0]">
                  <p className="text-[13px] font-medium text-[#8a7f6e]">{c.banco}</p>
                  <h4 className="text-[16.5px] font-semibold">{c.cuenta}</h4>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[12px]">
                    <span className="rounded-full bg-suave px-2 py-0.5">{c.oficinas ? 'Con oficinas' : 'Solo app y web'}</span>
                    {c.nuevo && <span className="rounded-full bg-suave px-2 py-0.5">Para nuevos clientes</span>}
                    {c.k === a.banco.k && <span className="rounded-full bg-melocoton/50 px-2 py-0.5">Tu banco</span>}
                  </div>
                  <p className="mt-3 text-[14px] leading-relaxed text-[#4f4a40]"><b className="font-semibold text-azul">Requisitos:</b> {c.requisitos}</p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[#6b6455]">{c.incluye}</p>
                  <a href={c.web} target="_blank" rel="noopener nofollow" className="mt-auto inline-flex items-center gap-1 pt-3 text-[14px] font-medium underline decoration-azul/25 underline-offset-4 hover:decoration-azul">Ver condiciones en su web<ExternalLink className="h-3.5 w-3.5" /></a>
                </li>
              ))}
            </ul>
            {alts.length > 6 && !todas && <button onClick={() => setTodas(true)} className="pildora mt-4 h-11 gap-2 bg-white px-5 text-[14.5px] ring-1 ring-[#e3d6c0] hover:ring-azul/40">Ver las {alts.length}<ArrowRight className="h-4 w-4" /></button>}
            {a.pagoBasica && <div className="mt-4 rounded-[20px] bg-white p-5 ring-1 ring-[#e3d6c0]">
              <h4 className="text-[16.5px] font-semibold">Si tus ingresos son bajos: la cuenta de pago básica</h4>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#4f4a40]">Todos los bancos tienen que ofrecerla. Cuesta como mucho 3 € al mes con todo lo básico incluido (tarjeta de débito, transferencias, recibos), y es gratis si estás en situación de vulnerabilidad. Se pide en cualquier oficina.</p>
            </div>}
          </div>

          {/* Cambiar sin líos */}
          <div className="mt-10 rounded-[24px] bg-azul p-6 text-white sm:p-8">
            <h3 className="text-[22px] font-semibold">Cambiar de banco sin líos</h3>
            <ul className="mt-4 grid gap-4 text-[15px] leading-relaxed text-white/85 md:grid-cols-3">
              <li><b className="block text-white">Lo hace el banco nuevo</b>Pide el traslado de cuenta en el banco al que te vas. Por ley es gratis y él se encarga de mover la nómina y los recibos.</li>
              <li><b className="block text-white">Tarda unas dos semanas</b>El plazo máximo es de 13 días hábiles desde que firmas. Tú eliges la fecha del cambio.</li>
              <li><b className="block text-white">Cierra la vieja después</b>Espera a que pasen los recibos y la nómina a la cuenta nueva, da de baja las tarjetas y luego cierra la antigua.</li>
            </ul>
          </div>

          <p className="mt-8 flex gap-2 rounded-[18px] bg-white p-4 text-[13.5px] leading-relaxed text-[#6b6455] ring-1 ring-[#e8dcc8]"><Info className="mt-0.5 h-4 w-4 shrink-0" /><span>Información general para orientarte, no asesoramiento financiero. Condiciones revisadas en {REVISADO} en las webs de los bancos y en comparadores (HelpMyCash, Kelisto, elEconomista): cambian a menudo, así que confírmalas antes de abrir una cuenta. No cobramos de ningún banco. El Banco de España tiene un <a href="https://clientebancario.bde.es" target="_blank" rel="noopener" className="underline underline-offset-2">comparador oficial de comisiones</a>.</span></p>
        </section>}

        {/* Sin resultado aún: dónde está el documento */}
        {!a && <section aria-label="Dónde encontrar el documento" className="mt-12 grid gap-3 md:grid-cols-3">
          {[['Te lo mandan en enero', 'Por ley, cada enero tu banco te envía un Estado de comisiones por cada cuenta, con todo lo que te cobró el año anterior.'],
            ['Búscalo en la app', 'Suele estar en el buzón o en "Documentos" de la banca online, con nombres como "Estado de comisiones" o "Resumen anual de comisiones e intereses".'],
            ['¿No lo encuentras?', 'Mira los movimientos de los últimos meses, busca las comisiones y apúntalas a mano. O pídelo en tu oficina: es gratis.']].map(([t, d]) => (
            <div key={t} className="rounded-[20px] bg-white p-5 ring-1 ring-[#e8dcc8]"><h3 className="text-[16px] font-semibold">{t}</h3><p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5f594d]">{d}</p></div>
          ))}
        </section>}
      </div>
    </main>
  )
}

// Su mantenimiento frente a la media y a una cuenta sin comisiones
function Comparar({ total }: { total: number }) {
  const max = Math.max(total, MEDIA_MANTENIMIENTO, 1)
  const filas: [string, number, string][] = [['Tu mantenimiento', total, 'bg-[#B4552A]'], ['Media de una cuenta sin bonificar', MEDIA_MANTENIMIENTO, 'bg-azul/40'], ['Cuenta sin comisiones', 0, 'bg-[#2f6b3a]']]
  return (
    <div className="rounded-[24px] bg-white p-6 ring-1 ring-[#e3d6c0] sm:p-7">
      <p className="text-[15px] font-semibold">Mantenimiento al año</p>
      <ul className="mt-4 space-y-4">
        {filas.map(([t, v, c]) => <li key={t}>
          <div className="flex justify-between gap-3 text-[14px]"><span className="text-[#4f4a40]">{t}</span><b className="tabular-nums">{euros(v)}</b></div>
          <div className="mt-1.5 h-2.5 rounded-full bg-suave"><div className={cn('h-full rounded-full', c)} style={{ width: `${Math.max(v ? 3 : 0, (v / max) * 100)}%` }} /></div>
        </li>)}
      </ul>
      <p className="mt-4 text-[12.5px] text-[#8a7f6e]">Media: VII Barómetro de comisiones de ASUFIN (mayo de 2026).</p>
    </div>
  )
}

// Apuntar las comisiones a mano
function Manual({ alGuardar }: { alGuardar: (c: Cuenta) => void }) {
  const [banco, setBanco] = useState('')
  const [v, setV] = useState<Record<string, string>>({})
  const [periodo, setPeriodo] = useState(4)
  const n = (s?: string) => { const x = parseFloat(String(s ?? '').replace(',', '.')); return isFinite(x) && x > 0 ? x : 0 }
  const comisiones = MANUAL.map(m => ({ concepto: m.t, tipo: m.tipo, veces: m.periodo ? periodo : null, total: Math.round(n(v[m.tipo]) * (m.periodo ? periodo : 1) * 100) / 100 })).filter(x => x.total > 0)
  return (
    <form onSubmit={e => { e.preventDefault(); if (comisiones.length) alGuardar({ id: String(Date.now()), banco: BANCOS.find(b => b.k === banco)?.nombre ?? 'Tu banco', cuenta: '', anio: null, comisiones, interesDescubierto: 0, deDocumento: false }) }} className="mt-4 rounded-[18px] bg-suave p-4">
      <label className="block text-[14px] font-medium">Tu banco
        <select value={banco} onChange={e => setBanco(e.target.value)} className="mt-1 h-11 w-full rounded-[12px] bg-white px-3 text-[15px] ring-1 ring-[#e3d6c0]">
          <option value="">Elige…</option>{BANCOS.map(b => <option key={b.k} value={b.k}>{b.nombre}</option>)}
        </select></label>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {MANUAL.map(m => (
          <label key={m.tipo} className="block text-[14px] font-medium">{m.t}
            <span className="mt-1 flex items-center gap-2">
              <span className="flex h-11 flex-1 items-center rounded-[12px] bg-white px-3 ring-1 ring-[#e3d6c0]"><input inputMode="decimal" value={v[m.tipo] ?? ''} onChange={e => setV(x => ({ ...x, [m.tipo]: e.target.value.replace(/[^\d.,]/g, '').slice(0, 8) }))} placeholder="0" className="w-full bg-transparent text-[15px] outline-none" />€</span>
              {m.periodo && <select aria-label="Cada cuánto" value={periodo} onChange={e => setPeriodo(+e.target.value)} className="h-11 rounded-[12px] bg-white px-2 text-[14px] ring-1 ring-[#e3d6c0]"><option value={12}>al mes</option><option value={4}>al trimestre</option><option value={1}>al año</option></select>}
            </span>
            <span className="mt-0.5 block text-[12.5px] font-normal text-[#8a7f6e]">{m.ayuda}{!m.periodo && ', en todo el año'}</span>
          </label>
        ))}
      </div>
      <button disabled={!comisiones.length} className="pildora mt-4 h-11 gap-2 bg-azul px-5 text-[14.5px] text-white hover:bg-noche disabled:opacity-40">Ver lo que me puedo ahorrar<ArrowRight className="h-4 w-4" /></button>
    </form>
  )
}
