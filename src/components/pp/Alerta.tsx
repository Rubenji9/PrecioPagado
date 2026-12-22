// "Avísame si baja": cuando alguien publique un precio por debajo de tu cifra (en tu provincia o en toda España),
// te llega un email. Uno solo; después la alerta se desactiva.
import { useState } from 'react'
import { BellRing, Check, ChevronDown } from 'lucide-react'
import { firebaseActivo, emailValido, guardarAlerta } from '@/lib/firebase'
import { PROVINCIAS } from '@/lib/geo'
import { aNumero } from '@/lib/reparto'
import { medir } from '@/lib/medir'
import { url } from '@/lib/ruta'
import type { Opcion } from '@/lib/comprobar'
import { cn } from '@/lib/utils'

export function Alerta({ op, sugerido }: { op: Opcion; sugerido: number }) {
  const [abierta, setAbierta] = useState(false), [email, setEmail] = useState(''), [umbral, setUmbral] = useState(String(Math.round(sugerido)))
  const [prov, setProv] = useState(''), [estado, setEstado] = useState<'' | 'enviando' | 'hecho' | 'error'>(''), [aviso, setAviso] = useState('')
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    const u = aNumero(umbral)
    if (!emailValido(email)) { setAviso('Revisa el email: parece que le falta algo.'); return }
    if (!(u > 0)) { setAviso('Escribe el precio por debajo del cual quieres el aviso.'); return }
    setAviso(''); setEstado('enviando')
    try {
      if (!firebaseActivo || location.protocol !== 'https:' || /claude/.test(location.hostname)) await new Promise(r => setTimeout(r, 400))
      else await guardarAlerta({ email, sector: op.sector, k: op.k, nombre: op.nombre, umbral: u, prov })
      setEstado('hecho'); medir('alerta', { sector: op.sector, k: op.k })
    } catch { setEstado('error') }
  }
  if (estado === 'hecho') return (
    <div role="status" className="flex items-start gap-3 rounded-[18px] bg-white p-4 text-[14.5px] text-azul">
      <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#7FB596]" />
      <span>Hecho. Si alguien paga menos de <b>{umbral} €</b> por {op.nombre.toLowerCase()}{prov ? ` en ${PROVINCIAS.find(p => p.c === prov)?.n}` : ''}, te escribimos a <b>{email.trim()}</b>. Un solo email.</span>
    </div>
  )
  return (
    <div className="rounded-[18px] bg-white">
      <button type="button" onClick={() => setAbierta(x => !x)} aria-expanded={abierta} className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] font-semibold text-azul">
        <BellRing className="h-5 w-5 text-[#c0703e]" /><span className="flex-1">Avísame si alguien paga menos</span><ChevronDown className={cn('h-4 w-4 transition-transform duration-300', abierta && 'rotate-180')} />
      </button>
      {abierta && <form onSubmit={enviar} noValidate className="animate-[entra_.35s_cubic-bezier(.16,1,.3,1)_both] space-y-3 px-4 pb-4">
        <p className="text-[13.5px] leading-snug text-[#5f594d]">Te mandamos un email cuando se publique un precio de {op.nombre.toLowerCase()} por debajo de tu cifra. Así sabes dónde y por cuánto lo hacen.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1.3fr]">
          <label className="text-[12.5px] font-medium text-[#8a7f6e]">Por debajo de
            <span className="relative mt-1 block"><input inputMode="decimal" value={umbral} onChange={e => setUmbral(e.target.value.replace(/[^\d.,]/g, ''))} className="h-11 w-full rounded-[12px] bg-suave px-3 pr-8 text-[15px] font-semibold text-azul outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-azul/60">€</span></span>
          </label>
          <label className="text-[12.5px] font-medium text-[#8a7f6e]">Dónde
            <select value={prov} onChange={e => setProv(e.target.value)} className="mt-1 block h-11 w-full appearance-none rounded-[12px] bg-suave px-3 text-[15px] text-azul outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul"><option value="">Toda España</option>{PROVINCIAS.map(p => <option key={p.c} value={p.c}>{p.n}</option>)}</select>
          </label>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="alerta-email">Tu email</label>
          <input id="alerta-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setAviso('') }} placeholder="tu@email.com" aria-invalid={!!aviso} className="h-11 w-full min-w-0 rounded-[12px] bg-suave px-3 text-[15px] text-azul outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul sm:flex-1" />
          <button disabled={estado === 'enviando'} className="pildora h-11 bg-azul px-5 text-[14.5px] text-white hover:bg-noche disabled:opacity-60">{estado === 'enviando' ? 'Guardando…' : 'Crear aviso'}</button>
        </div>
        {(aviso || estado === 'error') && <p role="alert" className="text-[13px] text-[#b4552a]">{aviso || 'No se ha podido guardar. Inténtalo de nuevo en un momento.'}</p>}
        <p className="text-[11.5px] leading-snug text-[#8a7f6e]">Usamos tu email solo para este aviso: te llega uno y se borra. Puedes darte de baja desde el propio email. Más en la <a href={url('privacidad')} target="_blank" className="underline underline-offset-2">política de privacidad</a>.</p>
      </form>}
    </div>
  )
}
