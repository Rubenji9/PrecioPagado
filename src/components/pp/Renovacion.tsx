// Renovación del seguro: veredicto de la subida, qué hacer y aviso por email antes de la próxima renovación.
// Se usa en /seguros (calculadora), en "Subir" (cuando se sube la carta de renovación) y desde el comprobador.
import { useEffect, useState } from 'react'
import { ArrowRight, BellRing, CheckCircle2, Info } from 'lucide-react'
import { analizarRenovacion, mesLargo, pasos, tipoRenovacion, TIPOS_RENOVACION, type AnalisisRenovacion } from '@/lib/renovacion'
import { emailValido, firebaseActivo, guardarRenovacion } from '@/lib/firebase'
import { medir } from '@/lib/medir'
import { url } from '@/lib/ruta'
import { TITULAR } from './Legal'
import { cn } from '@/lib/utils'

const fmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })
const eur = (v: number) => `${fmt.format(v)} €`
const pct = (v: number) => `${v > 0 ? '+' : ''}${String(v).replace('.', ',')} %`
const COLOR = { baja: 'bg-[#e3f0e1] text-[#2f6b3a]', normal: 'bg-[#e3f0e1] text-[#2f6b3a]', alta: 'bg-[#fdf0dc] text-[#8a5a12]', muy: 'bg-[#f8e1d6] text-[#B4552A]' } as const
const BARRA = { baja: 'bg-[#2f6b3a]', normal: 'bg-[#2f6b3a]', alta: 'bg-[#c9871d]', muy: 'bg-[#B4552A]' } as const

export function ResultadoRenovacion({ a, mes, className }: { a: AnalisisRenovacion; mes?: string; className?: string }) {
  // Se cuenta una vez por resultado (no en cada tecla): espera a que los números dejen de cambiar
  useEffect(() => { const t = setTimeout(() => medir('subida_seguro', { k: a.tipo.k, veredicto: a.nivel }), 1500); return () => clearTimeout(t) }, [a.tipo.k, a.antes, a.ahora, a.nivel])
  const max = Math.max(a.subida, a.tipo.alta, 1)
  return (
    <div className={cn('rounded-[24px] bg-white p-5 ring-1 ring-[#e3d6c0] sm:p-7', className)}>
      <span className={cn('inline-block rounded-full px-3 py-1 text-[13px] font-semibold', COLOR[a.nivel])}>{a.titulo}</span>
      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
        <p className="display text-[44px] leading-none tabular-nums sm:text-[54px]">{pct(a.subida)}</p>
        <p className="pb-1 text-[15px] text-[#5f594d]">Seguro de {a.tipo.t.toLowerCase()}: de <b className="text-azul">{eur(a.antes)}</b> a <b className="text-azul">{eur(a.ahora)}</b> al año ({a.euros >= 0 ? '+' : ''}{eur(a.euros)})</p>
      </div>
      <ul className="mt-5 space-y-3 text-[14px]" aria-label="Comparación de la subida">
        {([['Tu subida', Math.max(0, a.subida), BARRA[a.nivel]], [`Lo que han subido los seguros de ${a.tipo.t.toLowerCase()}`, a.tipo.ref, 'bg-azul/40']] as const).map(([t, v, c]) => (
          <li key={t}><div className="flex justify-between gap-3"><span className="text-[#4f4a40]">{t}</span><b className="shrink-0 whitespace-nowrap tabular-nums">{String(v).replace('.', ',')} %</b></div>
            <div className="mt-1.5 h-2.5 rounded-full bg-suave"><div className={cn('h-full rounded-full', c)} style={{ width: `${Math.max(v ? 3 : 0, (v / max) * 100)}%` }} /></div></li>
        ))}
      </ul>
      <p className="mt-5 text-[15px] leading-relaxed text-[#4f4a40]">{a.texto}</p>
      {a.tipo.nota && a.nivel !== 'baja' && <p className="mt-2 flex gap-2 text-[14px] leading-relaxed text-[#6b6455]"><Info className="mt-0.5 h-4 w-4 shrink-0" />{a.tipo.nota}</p>}
      <h3 className="mt-6 text-[16.5px] font-semibold">Qué puedes hacer</h3>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[14.5px] leading-relaxed text-[#4f4a40]">{pasos(a).map(p => <li key={p}>{p}</li>)}</ol>
      <p className="mt-4 text-[12.5px] leading-relaxed text-[#8a7f6e]">La aseguradora tiene que avisarte de cualquier cambio al menos dos meses antes de renovar (art. 22 de la Ley de Contrato de Seguro). Referencia: {a.tipo.fuente} Información general, no asesoramiento.</p>
      <AvisoRenovacion key={mes ?? ''} tipo={a.tipo.k} mes={mes} className="mt-5" />
    </div>
  )
}

// Calculadora a mano (en /seguros y cuando viene del comprobador con los números ya puestos)
export function CalculadoraRenovacion({ inicial }: { inicial?: { tipo?: string; antes?: number; ahora?: number } }) {
  const [tipo, setTipo] = useState(inicial?.tipo ?? 'coche')
  const [antes, setAntes] = useState(inicial?.antes ? String(inicial.antes) : '')
  const [ahora, setAhora] = useState(inicial?.ahora ? String(inicial.ahora) : '')
  const [vence, setVence] = useState('')
  const n = (s: string) => { const x = parseFloat(s.replace(/\./g, '').replace(',', '.')); return isFinite(x) && x > 0 ? x : 0 }
  const a = analizarRenovacion(tipo, n(antes), n(ahora), vence || null)
  const campo = 'flex h-12 items-center rounded-[14px] bg-white px-3 ring-1 ring-[#e3d6c0] focus-within:ring-2 focus-within:ring-azul'
  return (
    <div>
      <div className="rounded-[24px] bg-white p-4 ring-1 ring-[#e8dcc8] sm:p-6">
        <fieldset><legend className="mb-2 text-[13.5px] text-[#8a7f6e]">Qué seguro</legend><div className="flex flex-wrap gap-2">
          {TIPOS_RENOVACION.map(t => <button key={t.k} type="button" aria-pressed={tipo === t.k} onClick={() => setTipo(t.k)} className={cn('inline-flex h-10 items-center rounded-full px-4 text-[14px] font-medium transition-colors', tipo === t.k ? 'bg-azul text-white' : 'bg-white text-azul ring-1 ring-[#e3d6c0] hover:ring-azul/40')}>{t.t}</button>)}
        </div></fieldset>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="block text-[14px] font-medium">Pagabas al año<span className={cn(campo, 'mt-1')}><input inputMode="decimal" value={antes} onChange={e => setAntes(e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} placeholder="480" className="w-full bg-transparent text-[16px] outline-none" />€</span></label>
          <label className="block text-[14px] font-medium">Te piden ahora<span className={cn(campo, 'mt-1')}><input inputMode="decimal" value={ahora} onChange={e => setAhora(e.target.value.replace(/[^\d.,]/g, '').slice(0, 9))} placeholder="530" className="w-full bg-transparent text-[16px] outline-none" />€</span></label>
          <label className="block text-[14px] font-medium">Fecha de renovación <span className="font-normal text-[#8a7f6e]">(opcional)</span><span className={cn(campo, 'mt-1')}><input type="date" value={vence} onChange={e => setVence(e.target.value)} className="w-full bg-transparent text-[15px] outline-none" /></span></label>
        </div>
        {!a && <p className="mt-3 text-[13.5px] text-[#8a7f6e]">Pon lo que pagabas y lo que te piden ahora (el precio de todo el año) y te decimos si la subida es normal.</p>}
      </div>
      {a && <ResultadoRenovacion a={a} mes={vence ? vence.slice(0, 7) : undefined} className="mt-4" />}
    </div>
  )
}

// Aviso por email unas semanas antes de la próxima renovación (un solo email; después se borra la dirección)
export function AvisoRenovacion({ tipo, mes, className }: { tipo: string; mes?: string; className?: string }) {
  const [email, setEmail] = useState(''), [m, setM] = useState(mes ?? ''), [acepta, setAcepta] = useState(false)
  const [estado, setEstado] = useState<'' | 'enviando' | 'hecho' | 'error'>('')
  const t = tipoRenovacion(tipo)
  const valido = emailValido(email) && /^\d{4}-\d{2}$/.test(m) && acepta
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault(); if (!valido) return
    setEstado('enviando')
    try { if (firebaseActivo) await guardarRenovacion(email, t.k, m); setEstado('hecho'); medir('renovacion_seguro', { k: t.k }) } catch { setEstado('error') }
  }
  if (estado === 'hecho') return <p className={cn('flex items-start gap-2 rounded-[16px] bg-[#e3f0e1] p-4 text-[14.5px] text-[#24502c]', className)}><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />Hecho. Te escribiremos unas semanas antes de {mesLargo(m)}, con tiempo para comparar y avisar si te cambias.</p>
  return (
    <form onSubmit={guardar} className={cn('rounded-[18px] bg-suave p-4 sm:p-5', className)}>
      <p className="flex items-center gap-2 text-[15.5px] font-semibold"><BellRing className="h-4 w-4" />Avísame antes de la próxima renovación</p>
      <p className="mt-1 text-[13.5px] leading-relaxed text-[#6b6455]">Te mandamos un único email unas semanas antes, con tiempo para comparar y, si quieres, avisar de que no renuevas.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" aria-label="Tu email" className="h-11 rounded-[12px] bg-white px-3 text-[15px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul" />
        <input type="month" required value={m} onChange={e => setM(e.target.value)} aria-label="Mes en que renueva" className="h-11 rounded-[12px] bg-white px-3 text-[15px] outline-none ring-1 ring-[#e3d6c0] focus:ring-2 focus:ring-azul" />
        <button disabled={!valido || estado === 'enviando'} className="pildora h-11 gap-2 bg-azul px-5 text-[14.5px] text-white hover:bg-noche disabled:opacity-40">{estado === 'enviando' ? 'Guardando…' : 'Avisarme'}<ArrowRight className="h-4 w-4" /></button>
      </div>
      <label className="mt-2 flex items-start gap-2 text-[12.5px] leading-snug text-[#6b6455]"><input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} className="mt-0.5 shrink-0" /><span>Acepto que guardéis mi email solo para este aviso. Responsable: Precio Pagado ({TITULAR.email}). Más en la <a href={url('privacidad')} target="_blank" className="underline underline-offset-2">política de privacidad</a>.</span></label>
      {estado === 'error' && <p role="alert" className="mt-2 text-[13.5px] font-medium text-[#b9542b]">No se ha podido guardar. Inténtalo otra vez en un momento.</p>}
      {m && /^\d{4}-\d{2}$/.test(m) && <p className="mt-1 text-[12.5px] text-[#8a7f6e]">Renueva en {mesLargo(m)}.</p>}
    </form>
  )
}
