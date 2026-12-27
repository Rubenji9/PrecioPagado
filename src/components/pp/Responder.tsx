// Después del veredicto: escribirle al negocio con las cifras (si el precio está por encima de lo habitual)
// y pedir que te recordemos subir la factura cuando lo pagues.
import { useState } from 'react'
import { Check, Copy, Mail, MessageCircle, BellRing } from 'lucide-react'
import { eur, redondo } from '@/lib/datos'
import type { Analisis } from '@/lib/comprobar'
import { emailValido, firebaseActivo, guardarRecordatorio } from '@/lib/firebase'
import { medir } from '@/lib/medir'
import { url } from '@/lib/ruta'
import { TITULAR } from './Legal'
import { cn } from '@/lib/utils'

type Tono = 'desglose' | 'ajustar' | 'no'
const TONOS: [Tono, string][] = [['desglose', 'Pedir el desglose'], ['ajustar', 'Pedir que lo ajusten'], ['no', 'Decir que no']]

function mensaje(tono: Tono, a: Analisis, precio: number) {
  const s = a.s!, t = a.op.nombre.toLowerCase(), habitual = `entre ${eur(redondo(s.p25))} y ${eur(redondo(s.p75))}`
  const preguntas = a.preguntas.slice(0, 2).map(p => `- ${p}`).join('\n')
  if (tono === 'desglose') return `Hola, gracias por el presupuesto de ${t} (${eur(precio)}).\n\nAntes de decidir, ¿me podéis mandar el desglose por escrito? Piezas o material, horas de mano de obra y precio por hora, y si lleva IVA.${preguntas ? `\n\nTambién me gustaría saber:\n${preguntas}` : ''}\n\nMuchas gracias.`
  if (tono === 'ajustar') return `Hola, gracias por el presupuesto de ${t}.\n\nHe estado mirando y lo habitual por este trabajo está ${habitual} (según ${s.n} precios reales en preciopagado.es). Vuestro precio, ${eur(precio)}, queda por encima.\n\n¿Hay margen para ajustarlo? Si hay algo que lo encarezca en mi caso, ¿me podéis explicar qué es?\n\nGracias.`
  return `Hola, gracias por el presupuesto de ${t} y por vuestro tiempo.\n\nDe momento no lo voy a aceptar: he visto que lo habitual por este trabajo está ${habitual}, y ${eur(precio)} se me va de lo que esperaba. Si podéis mejorarlo, decídmelo.\n\nUn saludo.`
}

export function Responder({ a, precio }: { a: Analisis; precio: number }) {
  const [tono, setTono] = useState<Tono>('desglose')
  const [textos, setTextos] = useState<Record<Tono, string>>(() => ({ desglose: mensaje('desglose', a, precio), ajustar: mensaje('ajustar', a, precio), no: mensaje('no', a, precio) }))
  const [copiado, setCopiado] = useState(false)
  const texto = textos[tono]
  const usar = (por: string) => medir('compartir', { sector: a.op.sector, k: a.op.k, veredicto: `mensaje_${tono}_${por}` })
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2500); usar('copiar') } catch { /* sin portapapeles */ } }
  return (
    <section className="rounded-[20px] bg-white p-4 ring-1 ring-[#eadfce] sm:p-5">
      <h3 className="text-[16px] font-semibold">Escríbele antes de aceptar</h3>
      <p className="mt-1 text-[14px] leading-snug text-[#5f594d]">Te lo dejamos escrito con las cifras. Cámbialo a tu gusto y mándalo.</p>
      <div role="radiogroup" aria-label="Qué quieres decir" className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {TONOS.map(([k, n]) => <button key={k} type="button" role="radio" aria-checked={tono === k} onClick={() => setTono(k)} className={cn('h-9 shrink-0 rounded-full px-3.5 text-[13.5px] font-medium', tono === k ? 'bg-azul text-white' : 'bg-suave hover:bg-[#efe4d2]')}>{n}</button>)}
      </div>
      <label className="sr-only" htmlFor="mensaje-negocio">Mensaje</label>
      <textarea id="mensaje-negocio" value={texto} onChange={e => setTextos(t => ({ ...t, [tono]: e.target.value }))} rows={7} className="mt-3 w-full resize-y rounded-[14px] bg-[#fbf7f0] p-3 text-[14.5px] leading-relaxed outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul" />
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" onClick={() => usar('whatsapp')} className="pildora h-11 gap-2 bg-[#2a7a63] px-4 text-[14.5px] font-semibold text-white hover:bg-[#23675a]"><MessageCircle className="h-4 w-4" />Mandar por WhatsApp</a>
        <button type="button" onClick={copiar} className="pildora h-11 gap-2 px-4 text-[14.5px] ring-1 ring-azul/20 hover:bg-suave">{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? 'Copiado' : 'Copiar'}</button>
        <a href={`mailto:?subject=${encodeURIComponent(`Presupuesto de ${a.op.nombre.toLowerCase()}`)}&body=${encodeURIComponent(texto)}`} onClick={() => usar('email')} className="pildora h-11 gap-2 px-4 text-[14.5px] ring-1 ring-azul/20 hover:bg-suave"><Mail className="h-4 w-4" />Por email</a>
      </div>
    </section>
  )
}

// "Recuérdame subir la factura": un único email unas semanas después, y se borra
export function Recordatorio({ a }: { a: Analisis }) {
  const [email, setEmail] = useState(''), [dias, setDias] = useState(14)
  const [estado, setEstado] = useState<'' | 'enviando' | 'hecho' | 'error'>(''), [aviso, setAviso] = useState('')
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailValido(email)) { setAviso('Revisa el email: parece que le falta algo.'); return }
    setAviso(''); setEstado('enviando')
    try {
      if (!firebaseActivo || location.protocol !== 'https:' || /claude|usercontent/.test(location.hostname)) await new Promise(r => setTimeout(r, 400))
      else await guardarRecordatorio(email, a.op.sector, a.op.k, a.op.nombre, dias)
      setEstado('hecho'); medir('recordatorio', { sector: a.op.sector, k: a.op.k, n: dias })
    } catch { setEstado('error') }
  }
  if (estado === 'hecho') return <div role="status" className="flex items-start gap-3 rounded-[18px] bg-white p-4 text-[14.5px]"><Check className="mt-0.5 h-5 w-5 shrink-0 text-[#4f7d63]" /><span>Hecho. Dentro de {dias === 7 ? 'una semana' : dias === 14 ? 'dos semanas' : 'un mes'} te escribimos a <b>{email.trim()}</b> para recordarte subir la factura. Un solo email y luego lo borramos.</span></div>
  return (
    <form onSubmit={enviar} noValidate className="rounded-[18px] bg-white p-4">
      <h3 className="flex items-center gap-1.5 text-[14.5px] font-semibold"><BellRing className="h-4 w-4" />¿Te lo vas a hacer? Te recordamos subir la factura</h3>
      <p className="mt-1 text-[14px] leading-snug text-[#5f594d]">Cuando lo pagues, tu factura ayuda a que al siguiente no le cobren de más. Te mandamos un único email para recordártelo.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="recuerda-email">Tu email</label>
        <input id="recuerda-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setAviso('') }} placeholder="tu@email.com" aria-invalid={!!aviso} className="h-11 w-full min-w-0 rounded-[12px] bg-suave px-3 text-[15px] outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul sm:flex-1" />
        <label className="sr-only" htmlFor="recuerda-dias">Cuándo</label>
        <select id="recuerda-dias" value={dias} onChange={e => setDias(+e.target.value)} className="h-11 rounded-[12px] bg-suave px-3 text-[14.5px] outline-none ring-1 ring-[#eadfce] focus:ring-2 focus:ring-azul">
          <option value={7}>En una semana</option><option value={14}>En dos semanas</option><option value={30}>En un mes</option>
        </select>
        <button disabled={estado === 'enviando'} className="pildora h-11 bg-azul px-5 text-[14.5px] text-white hover:bg-noche disabled:opacity-60">{estado === 'enviando' ? 'Guardando…' : 'Recuérdamelo'}</button>
      </div>
      {(aviso || estado === 'error') && <p role="alert" className="mt-2 text-[13px] text-[#b4552a]">{aviso || 'No se ha podido guardar. Inténtalo de nuevo en un momento.'}</p>}
      <p className="mt-2 text-[12px] leading-snug text-[#8a7f6e]">Usamos tu email solo para este recordatorio y lo borramos al enviarlo. Responsable: Precio Pagado ({TITULAR.email}). Más en la <a href={url('privacidad')} target="_blank" className="underline underline-offset-2">política de privacidad</a>.</p>
    </form>
  )
}
