// "¿Qué sector echas en falta?": la gente pide sectores y en el panel se ve lo más pedido.
// Solo se guarda el texto (corto, sin números ni emails), sin nada que identifique a quien lo pide.
import { useState } from 'react'
import { Check, SquarePlus } from 'lucide-react'
import { medir, textoLibre } from '@/lib/medir'
import { ir } from '@/lib/ruta'
import { cn } from '@/lib/utils'

export function PideSector({ className, oscuro }: { className?: string; oscuro?: boolean }) {
  const [t, setT] = useState(''), [hecho, setHecho] = useState(''), [error, setError] = useState('')
  const enviar = (e: React.FormEvent) => {
    e.preventDefault()
    const k = textoLibre(t)
    if (k.length < 3) { setError('Escribe qué sector, por ejemplo: autoescuelas.'); return }
    medir('sugerencia', { k }); setHecho(t.trim()); setT(''); setError('')
  }
  return (
    <div className={cn('rounded-[22px] p-5 sm:p-6', oscuro ? 'bg-[#131a2e] text-suave' : 'bg-white ring-1 ring-[#e6d8c2]', className)}>
      <div className="flex items-start gap-3">
        <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full', oscuro ? 'bg-white/10' : 'bg-suave')}><SquarePlus className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-semibold leading-snug">¿Echas en falta un sector?</h3>
          <p className={cn('mt-1 text-[14px] leading-snug', oscuro ? 'text-white/65' : 'text-[#6b6455]')}>Dinos cuál. Lo que más se pide, y del que más facturas nos llegan, es lo próximo que añadimos.</p>
        </div>
      </div>
      {hecho ? (
        <p role="status" className={cn('mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[14px] px-4 py-3 text-[14.5px]', oscuro ? 'bg-white/10' : 'bg-[#6E9E83]/15 text-[#2f5a43]')}>
          <Check className="h-4 w-4 shrink-0" />Apuntado: {hecho}.
          <button type="button" onClick={() => ir('subir')} className="font-medium underline underline-offset-4">¿Tienes una factura? Súbela</button>
          <button type="button" onClick={() => setHecho('')} className="opacity-70 underline underline-offset-4 hover:opacity-100">Pedir otro</button>
        </p>
      ) : (
        <form onSubmit={enviar} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label className="min-w-0 sm:flex-1"><span className="sr-only">Qué sector echas en falta</span>
            <input value={t} onChange={e => { setT(e.target.value.slice(0, 60)); setError('') }} placeholder="Autoescuelas, ópticas, abogados…" className={cn('h-12 w-full rounded-[14px] px-4 text-[15px] outline-none focus:ring-2', oscuro ? 'bg-white/10 placeholder:text-white/40 focus:ring-melocoton' : 'bg-suave focus:ring-azul')} />
          </label>
          <button type="submit" className={cn('pildora h-12 px-5 text-[15px] font-semibold', oscuro ? 'bg-melocoton text-azul hover:bg-[#f4b98f]' : 'bg-azul text-white hover:bg-noche')}>Pedirlo</button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-[13.5px] font-medium text-[#c0582c]">{error}</p>}
    </div>
  )
}
