// «Avísame un mes antes»: un único email antes de que acabe la garantía o de que caduque la ITV.
// Lo guarda Firestore (colección fechas, solo crear) y lo envía y borra la función recordarFechas.
import { useState } from 'react'
import { ArrowRight, BellRing, CheckCircle2 } from 'lucide-react'
import { emailValido, firebaseActivo, guardarFecha } from '@/lib/firebase'
import { fechaLarga } from '@/lib/calculadoras'
import { medir } from '@/lib/medir'
import { url } from '@/lib/ruta'
import { cn } from '@/lib/utils'
import { TITULAR } from './Legal'

const menos30 = (f: string) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10) }
const hoyISO = () => new Date().toISOString().slice(0, 10)

export function AvisoFecha({ tipo, fecha, que = '', titulo, texto, etiquetaFecha, className, oscuro }: {
  tipo: 'garantia' | 'itv'; fecha?: string; que?: string; titulo: string; texto: string; etiquetaFecha: string; className?: string; oscuro?: boolean
}) {
  const [email, setEmail] = useState(''), [f, setF] = useState(fecha ?? ''), [acepta, setAcepta] = useState(false)
  const [estado, setEstado] = useState<'' | 'enviando' | 'hecho' | 'error'>('')
  const fechaBuena = /^\d{4}-\d{2}-\d{2}$/.test(f) && f > hoyISO()
  const valido = emailValido(email) && fechaBuena && acepta
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault(); if (!valido) return
    setEstado('enviando')
    try { if (firebaseActivo) await guardarFecha(email, tipo, f, que); setEstado('hecho'); medir('recordatorio', { sector: 'calculadora', k: tipo }) } catch { setEstado('error') }
  }
  const aviso = fechaBuena ? (menos30(f) <= hoyISO() ? 'en los próximos días' : `el ${fechaLarga(menos30(f))}`) : ''
  const campo = cn('h-11 rounded-[12px] px-3 text-[15px] outline-none ring-1 focus:ring-2', oscuro ? 'bg-white/10 text-suave ring-suave/20 placeholder:text-suave/45 focus:ring-melocoton [color-scheme:dark]' : 'bg-white ring-[#e3d6c0] focus:ring-azul')
  if (estado === 'hecho') return <p className={cn('flex items-start gap-2 rounded-[16px] p-4 text-[14.5px]', oscuro ? 'bg-[#7FB596]/15 text-suave' : 'bg-[#e3f0e1] text-[#24502c]', className)}><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />Hecho. Te escribiremos {aviso}, un mes antes del {fechaLarga(f)}. Es un solo email y después borramos tu dirección.</p>
  return (
    <form onSubmit={guardar} className={cn('rounded-[18px] p-4 sm:p-5', oscuro ? 'bg-white/[.06] ring-1 ring-suave/15' : 'bg-suave', className)}>
      <p className="flex items-center gap-2 text-[15.5px] font-semibold"><BellRing className={cn('h-4 w-4', oscuro && 'text-melocoton')} />{titulo}</p>
      <p className={cn('mt-1 text-[13.5px] leading-relaxed', oscuro ? 'text-suave/70' : 'text-[#6b6455]')}>{texto}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" aria-label="Tu email" className={campo} />
        <input type="date" required min={hoyISO()} value={f} onChange={e => setF(e.target.value)} aria-label={etiquetaFecha} title={etiquetaFecha} className={campo} />
        <button disabled={!valido || estado === 'enviando'} className={cn('pildora h-11 gap-2 px-5 text-[14.5px] disabled:opacity-40', oscuro ? 'bg-melocoton font-semibold text-azul hover:bg-[#f4b98f]' : 'bg-azul text-white hover:bg-noche')}>{estado === 'enviando' ? 'Guardando…' : 'Avisarme'}<ArrowRight className="h-4 w-4" /></button>
      </div>
      {fechaBuena && <p className={cn('mt-1.5 text-[12.5px]', oscuro ? 'text-suave/55' : 'text-[#8a7f6e]')}>{etiquetaFecha}: {fechaLarga(f)}. Te escribimos {aviso}.</p>}
      <label className={cn('mt-2 flex items-start gap-2 text-[12.5px] leading-snug', oscuro ? 'text-suave/65' : 'text-[#6b6455]')}><input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} className="mt-0.5 shrink-0" /><span>Acepto que guardéis mi email y esta fecha solo para este aviso. Responsable: Precio Pagado ({TITULAR.email}). Más en la <a href={url('privacidad')} target="_blank" className="underline underline-offset-2">política de privacidad</a>.</span></label>
      {estado === 'error' && <p role="alert" className="mt-2 text-[13.5px] font-medium text-[#e08a62]">No se ha podido guardar. Inténtalo otra vez en un momento.</p>}
    </form>
  )
}
