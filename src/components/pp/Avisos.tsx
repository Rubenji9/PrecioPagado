// Un solo bloque de avisos por email en el resultado del comprobador: la persona marca lo que quiere
// (recordatorio para subir la factura, aviso de más precios, aviso si alguien paga menos) y pone el email una vez.
import { useState } from 'react'
import { Check, Mail } from 'lucide-react'
import type { Analisis } from '@/lib/comprobar'
import { firebaseActivo, emailValido, guardarAviso, guardarRecordatorio, guardarAlerta } from '@/lib/firebase'
import { medir } from '@/lib/medir'
import { aNumero } from '@/lib/reparto'
import { url } from '@/lib/ruta'
import { TITULAR } from './Legal'
import { cn } from '@/lib/utils'

const CUANDO: Record<number, string> = { 7: 'una semana', 14: 'dos semanas', 30: 'un mes' }

export function Avisos({ a, precio }: { a: Analisis; precio: number | null }) {
  const s = a.s, op = a.op, nombre = op.nombre.toLowerCase()
  const conMas = !s || s.pocos || s.pagados < 3
  const conAlerta = !!s && !s.pocos
  const sugerido = s ? Math.round(precio && precio > s.p25 ? Math.min(precio * 0.9, s.med) : s.p25) : 0
  const [recordar, setRecordar] = useState(false), [dias, setDias] = useState(14)
  const [mas, setMas] = useState(conMas), [alerta, setAlerta] = useState(false), [umbral, setUmbral] = useState(String(sugerido))
  const [email, setEmail] = useState(''), [estado, setEstado] = useState<'' | 'enviando' | 'hecho' | 'error'>(''), [aviso, setAviso] = useState('')
  const [hechos, setHechos] = useState<string[]>([])

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!recordar && !mas && !alerta) { setAviso('Marca al menos un aviso.'); return }
    if (!emailValido(email)) { setAviso('Revisa el email: parece que le falta algo.'); return }
    const u = aNumero(umbral)
    if (alerta && !(u > 0)) { setAviso('Escribe el precio por debajo del cual quieres el aviso.'); return }
    setAviso(''); setEstado('enviando')
    const real = firebaseActivo && location.protocol === 'https:' && !/claude|usercontent/.test(location.hostname)
    const lista: string[] = []
    try {
      if (recordar) { if (real) await guardarRecordatorio(email, op.sector, op.k, op.nombre, dias); medir('recordatorio', { sector: op.sector, k: op.k, n: dias }); lista.push(`dentro de ${CUANDO[dias]}, para recordarte subir la factura`) }
      if (mas && conMas) { if (real) await guardarAviso(email, op.sector, op.k, op.nombre); medir('avisame', { sector: op.sector, k: op.k }); lista.push(`cuando haya más precios pagados de ${nombre}`) }
      if (alerta && conAlerta) { if (real) await guardarAlerta({ email, sector: op.sector, k: op.k, nombre: op.nombre, umbral: u, prov: '' }); medir('alerta', { sector: op.sector, k: op.k }); lista.push(`si alguien paga menos de ${Math.round(u)} € por ${nombre}`) }
      if (!real) await new Promise(r => setTimeout(r, 400))
      setHechos(lista); setEstado('hecho')
    } catch { setHechos(lista); setEstado('error') }
  }

  if (estado === 'hecho') return (
    <div role="status" className="flex items-start gap-3 rounded-[18px] bg-white p-4 text-[14.5px] leading-snug">
      <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#4f7d63]" />
      <span>Hecho. Te escribiremos a <b>{email.trim()}</b> {hechos.join(' y ')}. Un email por aviso, y luego borramos tu dirección.</span>
    </div>
  )

  const fila = 'flex items-start gap-3 rounded-[14px] px-3 py-2.5 text-[14.5px] leading-snug transition-colors hover:bg-suave/70'
  const caja = 'mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#1F2A48]'
  return (
    <form onSubmit={enviar} noValidate className="rounded-[18px] bg-white p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-[15px] font-semibold"><Mail className="h-4 w-4" />Te escribimos solo si nos lo pides</h3>
      <div className="mt-2 -mx-1 space-y-0.5">
        <label className={fila}>
          <input type="checkbox" checked={recordar} onChange={e => { setRecordar(e.target.checked); setAviso('') }} className={caja} />
          <span className="flex-1">Recuérdame subir la factura cuando lo pague
            <span className="mt-1.5 block"><select aria-label="Cuándo te lo recordamos" value={dias} onChange={e => { setDias(+e.target.value); setRecordar(true) }} className="h-9 rounded-[10px] bg-suave px-2.5 text-[13.5px] outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul">
              <option value={7}>En una semana</option><option value={14}>En dos semanas</option><option value={30}>En un mes</option>
            </select></span>
          </span>
        </label>
        {conMas && <label className={fila}>
          <input type="checkbox" checked={mas} onChange={e => { setMas(e.target.checked); setAviso('') }} className={caja} />
          <span className="flex-1">Avísame cuando haya más precios pagados de {nombre}</span>
        </label>}
        {conAlerta && <label className={fila}>
          <input type="checkbox" checked={alerta} onChange={e => { setAlerta(e.target.checked); setAviso('') }} className={caja} />
          <span className="flex-1">Avísame si alguien paga menos de
            <span className="relative ml-1.5 inline-block align-middle"><input aria-label="Precio del aviso" inputMode="decimal" value={umbral} onChange={e => { setUmbral(e.target.value.replace(/[^\d.,]/g, '')); setAlerta(true) }} className="h-9 w-24 rounded-[10px] bg-suave pl-2.5 pr-6 text-[14px] font-semibold outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul" /><span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[13px] text-azul/60">€</span></span>
          </span>
        </label>}
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="avisos-email">Tu email</label>
        <input id="avisos-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setAviso('') }} placeholder="tu@email.com" aria-invalid={!!aviso} className="h-11 w-full min-w-0 rounded-[12px] bg-suave px-3 text-[15px] outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul sm:flex-1" />
        <button disabled={estado === 'enviando'} className={cn('pildora h-11 bg-azul px-5 text-[14.5px] text-white hover:bg-noche disabled:opacity-60')}>{estado === 'enviando' ? 'Guardando…' : 'Guardar avisos'}</button>
      </div>
      {(aviso || estado === 'error') && <p role="alert" className="mt-2 text-[13px] text-[#b4552a]">{aviso || 'No se ha podido guardar. Inténtalo de nuevo en un momento.'}</p>}
      <p className="mt-2 text-[12px] leading-snug text-[#8a7f6e]">Usamos tu email solo para estos avisos: un email por cada uno y lo borramos después. Sin publicidad. Responsable: Precio Pagado ({TITULAR.email}). Más en la <a href={url('privacidad')} target="_blank" className="underline underline-offset-2">política de privacidad</a>.</p>
    </form>
  )
}
