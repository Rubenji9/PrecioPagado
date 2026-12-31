// «Da para recibir» en pantalla: la factura de otra persona con su detalle bloqueado (o abierto),
// y el aviso que explica el trato. El detalle bloqueado no está en la página: se pinta texto de relleno.
import { useState } from 'react'
import { Lock, LockOpen, FileUp, Check, Sparkles } from 'lucide-react'
import { useAcceso, verGratis, idFactura, fechaHasta, VISTAS_GRATIS } from '@/lib/acceso'
import { ir } from '@/lib/ruta'
import { medir } from '@/lib/medir'
import { cn } from '@/lib/utils'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const mesDe = (fe: string) => { const m = /^(\d{4})(?:-(\d{2}))?/.exec(fe); return m ? (m[2] ? `${MESES[+m[2] - 1]} de ${m[1]}` : m[1]) : '' }
const anoDe = (fe: string) => /^(\d{4})/.exec(fe)?.[1] ?? ''
// «Getafe, Madrid» → «Madrid»: la provincia se ve siempre; la zona, solo con el detalle
const provinciaDe = (l: string) => l.split(',').map(x => x.trim()).filter(Boolean).at(-1) ?? ''
const desglose = (n: string) => /Incluye: (.+?)\.?$/.exec(n)?.[1] ?? ''

type F = { sector: string; k: string; p: number; fe: string; l: string; n: string }

// Lo que se ve bloqueado o abierto de una factura de la comunidad. «compacta» para filas de listas.
export function DetalleFactura({ x, compacta, extra }: { x: F; compacta?: boolean; extra?: string }) {
  const a = useAcceso(), id = idFactura(x), abierta = a.completo || a.vistas.includes(id)
  const [recien, setRecien] = useState(false)
  const zona = x.l.split(',').slice(0, -1).join(',').trim(), d = desglose(x.n), mes = mesDe(x.fe)
  if (abierta) return (
    <span className={cn('mt-1 block text-[12.5px] leading-snug text-[#5f594d]', recien && 'animate-[desvela_.7s_cubic-bezier(.22,1,.36,1)_both]')}>
      <span className="inline-flex items-center gap-1 font-medium text-[#1F6B48]"><LockOpen className="h-3 w-3" />Factura real</span>
      {[zona || provinciaDe(x.l), mes].filter(Boolean).map(t => <span key={t}> · {t}</span>)}
      {extra && <span className="mt-0.5 block text-[#4a4538]">{extra}</span>}
      {d && <span className="mt-0.5 block text-[#4a4538]">Incluye: {d}</span>}
    </span>
  )
  const abrir = () => { if (verGratis(id)) { setRecien(true); medir('acceso_vista') } else { medir('acceso_subir'); ir('subir') } }
  return (
    <span className={cn('mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] leading-snug text-[#8a7f6e]', !compacta && 'mt-2')}>
      <span>{[provinciaDe(x.l), anoDe(x.fe)].filter(Boolean).join(' · ')}</span>
      <span aria-hidden className="select-none rounded-[4px] bg-[#F3ECE0] px-1.5 text-transparent [filter:blur(3px)]">Zona y mes · Incluye mano de obra y piezas</span>
      <button type="button" onClick={abrir} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-azul px-2.5 text-[12px] font-medium text-white hover:bg-noche">
        <Lock className="h-3 w-3" />{a.libres ? `Ver detalle (te quedan ${a.libres})` : 'Sube la tuya para verlo'}
      </button>
    </span>
  )
}

// El trato, explicado donde hay facturas de la comunidad
export function AvisoAcceso({ n, donde, className, compacta }: { n: number; donde?: string; className?: string; compacta?: boolean }) {
  const a = useAcceso()
  if (compacta) return a.completo
    ? <p className={cn('flex items-center gap-2 rounded-[14px] bg-[#EEF5EF] px-3.5 py-2.5 text-[13px] text-[#24533b]', className)}><LockOpen className="h-4 w-4 shrink-0" />Tienes acceso completo: ves el detalle de las facturas de la comunidad.</p>
    : <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[14px] bg-[#F6F0E6] px-3.5 py-3 text-[13px] text-[#4a4538]', className)}><Lock className="h-4 w-4 shrink-0 text-[#b4552a]" /><span className="min-w-0 flex-1"><b className="font-semibold">{n} {n === 1 ? 'factura de la comunidad' : 'facturas de la comunidad'}.</b> Sube la tuya y verás su desglose, zona y mes durante un año.</span><button type="button" onClick={() => { medir('acceso_subir'); ir('subir') }} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-azul px-3 text-[12.5px] font-medium text-white hover:bg-noche"><FileUp className="h-3.5 w-3.5" />Subir la mía</button></div>
  if (a.completo) return (
    <div className={cn('flex items-center gap-3 rounded-[18px] bg-[#EEF5EF] px-4 py-3.5 text-[14.5px] ring-1 ring-[#CFE3D3] sm:px-5', className)}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#1F6B48] text-white"><Check className="h-4 w-4" /></span>
      <p><b className="font-semibold">Tienes acceso completo</b> hasta el {fechaHasta(a.hasta)}, por {a.por === 'seguros' ? 'sumar tus seguros' : 'subir tu factura'}. Gracias por ayudar a la siguiente persona.</p>
    </div>
  )
  return (
    <div className={cn('relative flex flex-col justify-center overflow-hidden rounded-[22px] bg-azul p-5 text-white sm:p-6', className)}>
      <span aria-hidden className="pointer-events-none absolute -right-6 -top-6 grid h-28 w-28 rotate-12 place-items-center rounded-[26px] border border-white/10"><Lock className="h-10 w-10 text-white/10" /></span>
      <p className="flex items-center gap-2 text-[13px] font-medium text-melocoton"><Sparkles className="h-4 w-4" />Da para recibir</p>
      <h3 className="mt-1.5 max-w-[40ch] text-[19px] font-semibold leading-snug">{n > 0 ? `${n} ${n === 1 ? 'factura real' : 'facturas reales'}${donde ? ` de ${donde}` : ''}, con su desglose, zona y mes` : `Las facturas que sube la gente se ven completas cuando tú también subes una`}</h3>
      <p className="mt-2 max-w-[60ch] text-[14.5px] leading-relaxed text-white/75">Lo normal, los rangos y cada precio de referencia con su fuente están siempre abiertos. El detalle de las facturas que sube la gente lo ves completo durante un año cuando subes la tuya. Sin cuenta y sin tus datos.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => { medir('acceso_subir'); ir('subir') }} className="pildora h-11 gap-2 bg-melocoton px-5 text-[15px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />Subir mi factura</button>
        <span className="text-[13px] text-white/65">{a.libres ? `Mientras, puedes abrir ${a.libres} de ${VISTAS_GRATIS} gratis este mes` : 'Ya has abierto las 3 gratis de este mes'}</span>
      </div>
    </div>
  )
}

// Estado del acceso en una línea (para cabeceras oscuras, como Mis facturas)
export function PildoraAcceso({ claro = false }: { claro?: boolean }) {
  const a = useAcceso()
  if (claro) return a.completo
    ? <p className="inline-flex items-center gap-2 rounded-full bg-[#7FB596]/18 px-3.5 py-1.5 text-[13.5px] font-medium text-[#2f6b4b] ring-1 ring-[#7FB596]/35"><LockOpen className="h-4 w-4" />Acceso completo a las facturas de la comunidad hasta el {fechaHasta(a.hasta)} (un año desde tu última aportación)</p>
    : <button type="button" onClick={() => ir('subir')} className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-1.5 text-[13.5px] font-medium ring-1 ring-[#e3d6c0] hover:bg-white"><Lock className="h-4 w-4" />Sube una factura y verás completas las de los demás durante un año</button>
  return a.completo
    ? <p className="inline-flex items-center gap-2 rounded-full bg-[#7FB596]/15 px-3.5 py-1.5 text-[13.5px] text-[#CFE8D8] ring-1 ring-[#7FB596]/30"><LockOpen className="h-4 w-4" />Acceso completo a las facturas de la comunidad hasta el {fechaHasta(a.hasta)} (un año desde tu última aportación)</p>
    : <button type="button" onClick={() => ir('subir')} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[13.5px] text-white/80 ring-1 ring-white/15 hover:bg-white/15"><Lock className="h-4 w-4" />Sube una factura y verás completas las de los demás durante un año</button>
}
