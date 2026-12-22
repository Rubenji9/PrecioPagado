// Seguir tus facturas sin crear cuenta: dejas el email y te avisamos al publicarse; y si cambias de móvil,
// pides por email los enlaces a todas tus facturas.
import { useState } from 'react'
import { Check, Mail } from 'lucide-react'
import { emailValido, firebaseActivo, seguirFactura, pedirMisFacturas } from '@/lib/firebase'
import { medir } from '@/lib/medir'
import { url } from '@/lib/ruta'
import { cn } from '@/lib/utils'

const real = () => firebaseActivo && location.protocol === 'https:' && !/claude|usercontent/.test(location.hostname)
const campo = 'h-11 w-full min-w-0 rounded-[12px] bg-suave px-3 text-[15px] outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul sm:flex-1'

function useEnvio(fn: (email: string) => Promise<void>) {
  const [email, setEmail] = useState(''), [estado, setEstado] = useState<'' | 'enviando' | 'hecho' | 'error'>(''), [aviso, setAviso] = useState('')
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailValido(email)) { setAviso('Revisa el email: parece que le falta algo.'); return }
    setAviso(''); setEstado('enviando')
    try { if (real()) await fn(email); else await new Promise(r => setTimeout(r, 400)); setEstado('hecho') }
    catch (x) { setEstado('error'); setAviso((x as { code?: string })?.code === 'functions/resource-exhausted' ? 'Demasiadas peticiones seguidas. Prueba dentro de un rato.' : 'No se ha podido enviar. Inténtalo de nuevo en un momento.') }
  }
  return { email, setEmail: (v: string) => { setEmail(v); setAviso('') }, estado, aviso, enviar }
}

export function SeguirFactura({ id, publicada, className }: { id: string; publicada?: boolean; className?: string }) {
  const s = useEnvio(async email => { await seguirFactura(id, email); medir('seguir_factura') })
  if (s.estado === 'hecho') return (
    <div role="status" className={cn('flex items-start gap-3 rounded-[18px] bg-white p-4 text-left text-[14.5px] leading-snug ring-1 ring-[#eadfce]', className)}>
      <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#4f7d63]" />
      <span>Listo. Te hemos mandado a <b>{s.email.trim()}</b> el enlace a esta factura{publicada ? '' : ', y te escribiremos otra vez cuando se publique'}. Si no lo ves, mira en spam.</span>
    </div>
  )
  return (
    <form onSubmit={s.enviar} noValidate className={cn('rounded-[18px] bg-white p-4 text-left ring-1 ring-[#eadfce] sm:p-5', className)}>
      <h3 className="flex items-center gap-2 text-[15.5px] font-semibold"><Mail className="h-4 w-4" />{publicada ? 'Guárdala en tu email' : 'Avísame cuando se publique'}</h3>
      <p className="mt-1 text-[14px] leading-snug text-[#5f594d]">No hace falta cuenta. Te mandamos el enlace a esta página para volver desde cualquier móvil{publicada ? '' : ' y un aviso cuando esté publicada'}.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`seguir-${id}`}>Tu email</label>
        <input id={`seguir-${id}`} type="email" inputMode="email" autoComplete="email" value={s.email} onChange={e => s.setEmail(e.target.value)} placeholder="tu@email.com" aria-invalid={!!s.aviso} className={campo} />
        <button disabled={s.estado === 'enviando'} className="pildora h-11 bg-azul px-5 text-[14.5px] text-white hover:bg-noche disabled:opacity-60">{s.estado === 'enviando' ? 'Enviando…' : publicada ? 'Mandármelo' : 'Avísame'}</button>
      </div>
      {s.aviso && <p role="alert" className="mt-2 text-[13px] text-[#b4552a]">{s.aviso}</p>}
      <p className="mt-2 text-[12px] leading-snug text-[#8a7f6e]">Guardamos tu email solo hasta avisarte; después nos quedamos con una huella cifrada para encontrar tus facturas si nos las pides. Más en la <a href={url('privacidad')} target="_blank" className="underline underline-offset-2">política de privacidad</a>.</p>
    </form>
  )
}

export function PedirMisFacturas({ className }: { className?: string }) {
  const s = useEnvio(async email => { await pedirMisFacturas(email); medir('mis_facturas') })
  if (s.estado === 'hecho') return <p role="status" className={cn('flex items-start gap-2 text-[14px] leading-snug text-[#4f4a40]', className)}><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4f7d63]" />Si hay facturas guardadas con <b className="mx-1">{s.email.trim()}</b>, te llega un email con todas en un minuto.</p>
  return (
    <form onSubmit={s.enviar} noValidate className={className}>
      <p className="text-[14px] leading-snug text-[#5f594d]">¿Subiste facturas desde otro móvil? Pon el email con el que las guardaste y te mandamos los enlaces.</p>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="mis-facturas-email">Tu email</label>
        <input id="mis-facturas-email" type="email" inputMode="email" autoComplete="email" value={s.email} onChange={e => s.setEmail(e.target.value)} placeholder="tu@email.com" aria-invalid={!!s.aviso} className={cn(campo, 'bg-white')} />
        <button disabled={s.estado === 'enviando'} className="pildora h-11 px-5 text-[14.5px] ring-1 ring-azul/25 hover:bg-white disabled:opacity-60">{s.estado === 'enviando' ? 'Enviando…' : 'Mandarme mis facturas'}</button>
      </div>
      {s.aviso && <p role="alert" className="mt-2 text-[13px] text-[#b4552a]">{s.aviso}</p>}
    </form>
  )
}
