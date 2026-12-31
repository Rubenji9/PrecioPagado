// Pedir la factura en los dos momentos buenos, sin molestar:
// 1) En el resultado del comprobador: «¿Ya lo has pagado?». Si sí, a subirla con el sector puesto. Si aún no,
//    se ofrece recordarlo: aquí mismo cuando vuelva (sin email, solo en su navegador) o por email.
// 2) Cuando vuelve a la web días después (solo si lo pidió): una tarjeta abajo que pregunta si al final lo pagó.
import { useEffect, useState } from 'react'
import { FileUp, Clock, Check, X, Mail } from 'lucide-react'
import type { Analisis } from '@/lib/comprobar'
import { sectorPendiente } from '@/lib/comprobar'
import { firebaseActivo, emailValido, guardarRecordatorio } from '@/lib/firebase'
import { medir } from '@/lib/medir'
import { ir, rutaActual, url } from '@/lib/ruta'
import { eur } from '@/lib/datos'
import { cn } from '@/lib/utils'

type Pendiente = { s: string; k: string; nombre: string; precio: number | null; t: number; veces: number }
const CLAVE = 'pp-pendientes', DIA = 864e5, ESPERA = 3 * DIA, CADUCA = 60 * DIA

export type { Pendiente }
export const leerPendientes = () => leer()
function leer(): Pendiente[] {
  try { const xs = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(xs) ? xs.filter(x => x && x.s && x.k && Date.now() - x.t < CADUCA) : [] } catch { return [] }
}
function guardar(xs: Pendiente[]) { try { xs.length ? localStorage.setItem(CLAVE, JSON.stringify(xs.slice(0, 5))) : localStorage.removeItem(CLAVE) } catch { /* sin almacenamiento */ } }
function apuntar(p: Omit<Pendiente, 't' | 'veces'>) { guardar([{ ...p, t: Date.now(), veces: 0 }, ...leer().filter(x => !(x.s === p.s && x.k === p.k))]) }
function quitar(s: string, k: string) { guardar(leer().filter(x => !(x.s === s && x.k === k))) }

export function irASubir(sector: string) { sectorPendiente.s = sector; ir('subir') }

// 1) En el resultado del comprobador
export function YaPagado({ a, precio, alSubir, apilado = false }: { a: Analisis; precio: number | null; alSubir: () => void; apilado?: boolean }) {
  const s = a.s, op = a.op, nombre = op.nombre.toLowerCase()
  const [paso, setPaso] = useState<'' | 'luego' | 'aqui' | 'email'>('')
  const [email, setEmail] = useState(''), [estado, setEstado] = useState<'' | 'enviando' | 'error'>(''), [aviso, setAviso] = useState('')
  const pocos = !s || s.pagados < 3
  const subir = () => { medir('ya_pagado', { sector: op.sector, k: op.k, veredicto: 'subir' }); quitar(op.sector, op.k); alSubir(); irASubir(op.sector) }
  const aqui = () => { apuntar({ s: op.sector, k: op.k, nombre: op.nombre, precio }); medir('ya_pagado', { sector: op.sector, k: op.k, veredicto: 'recordar_aqui' }); setPaso('aqui') }
  const porEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailValido(email)) { setAviso('Revisa el email: parece que le falta algo.'); return }
    setAviso(''); setEstado('enviando')
    try {
      if (firebaseActivo && location.protocol === 'https:' && /(^|\.)preciopagado\.es$/.test(location.hostname)) await guardarRecordatorio(email, op.sector, op.k, op.nombre, 14)
      else await new Promise(r => setTimeout(r, 400))
      medir('recordatorio', { sector: op.sector, k: op.k, n: 14 }); setEstado(''); setPaso('email')
    } catch { setEstado('error') }
  }

  if (paso === 'aqui' || paso === 'email') return (
    <div role="status" className="pp-ya-pagado flex items-start gap-3 rounded-[20px] bg-[#EEF5EF] p-4 text-[14.5px] leading-snug text-[#1F4F36] sm:p-5">
      <Check className="mt-0.5 h-5 w-5 shrink-0" />
      <span>{paso === 'aqui' ? <>Hecho. Cuando vuelvas a Precio Pagado dentro de unos días, te preguntaremos aquí si al final lo pagaste. Se guarda solo en este navegador.</> : <>Hecho. En dos semanas te escribimos a <b>{email.trim()}</b> para recordártelo. Un solo email y luego borramos tu dirección.</>}</span>
    </div>
  )

  return (
    <div className="pp-ya-pagado rounded-[20px] bg-white p-4 ring-1 ring-[#EADFCE] sm:p-5">
      <div className={cn('flex flex-col gap-4', !apilado && 'sm:flex-row sm:items-center sm:justify-between')}>
        <div className="min-w-0">
          <h3 className="text-[16.5px] font-semibold text-azul">{paso === 'luego' ? '¿Te lo recordamos cuando lo pagues?' : '¿Ya lo has pagado?'}</h3>
          <p className="mt-1 text-[14px] leading-snug text-[#5f594d]">
            {paso === 'luego' ? 'Así subes la factura en un minuto y tu precio ayuda al siguiente.'
              : pocos ? <>Aún hay {s?.pagados ? `solo ${s.pagados} ${s.pagados === 1 ? 'factura pagada' : 'facturas pagadas'}` : 'pocas facturas pagadas'} de {nombre}: <b>la tuya cuenta mucho</b>. Sin tu nombre ni el del negocio.</>
              : <>Sube la factura y tu precio entra en la comparativa{precio ? ` (${eur(precio)})` : ''}. Sin tu nombre ni el del negocio.</>}
          </p>
        </div>
        {paso === '' && <div className="flex shrink-0 gap-2">
          <button type="button" onClick={subir} className="pildora h-11 gap-2 bg-azul px-5 text-[14.5px] font-semibold text-white hover:bg-noche"><FileUp className="h-4 w-4" />Sí, subir factura</button>
          <button type="button" onClick={() => { setPaso('luego'); medir('ya_pagado', { sector: op.sector, k: op.k, veredicto: 'luego' }) }} className="pildora h-11 bg-white px-4 text-[14.5px] font-semibold text-azul ring-1 ring-[#E3D8C6] hover:bg-[#F6F0E6]">Aún no</button>
        </div>}
      </div>
      {paso === 'luego' && <div className={cn('pp-ya-pagado-luego mt-4 grid gap-2', !apilado && 'sm:grid-cols-2')}>
        <button type="button" onClick={aqui} className="flex items-start gap-3 rounded-[16px] bg-[#FCF9F4] p-3.5 text-left ring-1 ring-[#EADFCE] transition-colors hover:bg-[#F6F0E6]">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-azul" />
          <span><b className="block text-[14.5px] text-azul">Cuando vuelva a la web</b><span className="text-[13px] text-[#8a7f6e]">Sin email. Se guarda solo en este navegador.</span></span>
        </button>
        <form onSubmit={porEmail} noValidate className="rounded-[16px] bg-[#FCF9F4] p-3 ring-1 ring-[#EADFCE]">
          <label htmlFor="ya-pagado-email" className="flex items-center gap-2 text-[14.5px] font-semibold text-azul"><Mail className="h-4 w-4" />Por email, en 2 semanas</label>
          <div className="mt-2 flex gap-2">
            <input id="ya-pagado-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setAviso('') }} placeholder="tu@email.com" className="h-10 min-w-0 flex-1 rounded-[10px] bg-white px-3 text-[14.5px] outline-none ring-1 ring-[#E3D8C6] focus:ring-azul/40" />
            <button disabled={estado === 'enviando'} className="pildora h-10 shrink-0 bg-azul px-4 text-[14px] text-white hover:bg-noche disabled:opacity-60">{estado === 'enviando' ? '…' : 'Vale'}</button>
          </div>
          {(aviso || estado === 'error') && <p role="alert" className="mt-1.5 text-[12.5px] text-[#b4552a]">{aviso || 'No se ha podido guardar. Inténtalo en un momento.'}</p>}
          <p className="mt-1.5 text-[11.5px] leading-snug text-[#8a7f6e]">Un solo email y luego lo borramos. <a href={url('privacidad')} target="_blank" rel="noopener" className="underline">Privacidad</a></p>
        </form>
      </div>}
    </div>
  )
}

// 2) Al volver a la web: tarjeta abajo, una sola cosa cada vez, nunca en subir ni en el panel
export function RecordatorioFactura() {
  const [p, setP] = useState<Pendiente | null>(null), [cerrando, setCerrando] = useState(false)
  useEffect(() => {
    const mirar = () => {
      const h = rutaActual()
      if (/^(subir|mis-facturas|insertar|boletin|baja|mi-factura)/.test(h)) { setP(null); return }
      const x = leer().find(y => Date.now() - y.t >= ESPERA)
      if (x) setTimeout(() => { setP(x); medir('pendiente_factura', { sector: x.s, k: x.k, veredicto: 'visto' }) }, 2500)
    }
    mirar()
    addEventListener('pp-ruta', mirar)
    return () => removeEventListener('pp-ruta', mirar)
  }, [])
  if (!p) return null
  const dias = Math.max(1, Math.round((Date.now() - p.t) / DIA))
  const cerrar = (r: 'subir' | 'luego' | 'no') => {
    medir('pendiente_factura', { sector: p.s, k: p.k, veredicto: r })
    if (r === 'luego' && p.veces < 1) guardar(leer().map(x => x.s === p.s && x.k === p.k ? { ...x, t: Date.now() - ESPERA + 7 * DIA, veces: x.veces + 1 } : x))
    else quitar(p.s, p.k)
    setCerrando(true)
    setTimeout(() => { setP(null); setCerrando(false); if (r === 'subir') irASubir(p.s) }, r === 'subir' ? 0 : 260)
  }
  return (
    <div role="dialog" aria-label="¿Al final lo pagaste?" className={cn('fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-[440px] sm:inset-x-auto sm:right-5 sm:bottom-5', cerrando ? 'pp-recordatorio-sale' : 'pp-recordatorio-entra')}>
      <div className="relative rounded-[22px] bg-white p-4 pr-11 shadow-[0_24px_60px_-20px_rgba(31,42,72,.45)] ring-1 ring-[#E3D8C6] sm:p-5 sm:pr-12">
        <button type="button" onClick={() => cerrar('luego')} aria-label="Recordármelo más tarde" title="Más tarde" className="absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full text-azul/50 hover:bg-[#F6F0E6] hover:text-azul"><X className="h-4 w-4" /></button>
        <p className="text-[12.5px] font-semibold text-[#B9562B]">Hace {dias} {dias === 1 ? 'día' : 'días'} miraste un precio</p>
        <p className="mt-1 text-[16px] font-semibold leading-snug text-azul">¿Al final pagaste {p.nombre.toLowerCase()}{p.precio ? ` (te pedían ${eur(p.precio)})` : ''}?</p>
        <p className="mt-1 text-[13.5px] leading-snug text-[#5f594d]">Si subes la factura, el siguiente sabrá lo que es justo. Sin tus datos.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => cerrar('subir')} className="pildora h-10 gap-2 bg-azul px-4 text-[14px] font-semibold text-white hover:bg-noche"><FileUp className="h-4 w-4" />Subir la factura</button>
          <button type="button" onClick={() => cerrar('luego')} className="pildora h-10 bg-white px-4 text-[14px] font-semibold text-azul ring-1 ring-[#E3D8C6] hover:bg-[#F6F0E6]">Todavía no</button>
          <button type="button" onClick={() => cerrar('no')} className="pildora h-10 px-3 text-[14px] text-[#8a7f6e] hover:text-azul">No lo hice</button>
        </div>
      </div>
    </div>
  )
}
