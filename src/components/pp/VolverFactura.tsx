// Si se sale de la factura leída (por ejemplo, para ver los precios de un trabajo), una pastilla abajo
// permite volver a ella sin perder nada. Solo aparece fuera de /subir y mientras no se haya enviado.
import { useEffect, useState } from 'react'
import { ArrowLeft, FileText, X } from 'lucide-react'
import { useFacturaAMedias } from '@/lib/borrador'
import { ir } from './comun'

export function VolverFactura({ ruta }: { ruta: string }) {
  const aMedias = useFacturaAMedias()
  const [cerrada, setCerrada] = useState(false)
  useEffect(() => { if (ruta === 'subir') setCerrada(false) }, [ruta])
  if (!aMedias || cerrada || ruta === 'subir') return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 sm:bottom-6">
      <div role="region" aria-label="Tu factura a medias" className="pointer-events-auto flex animate-[entra_.6s_cubic-bezier(.16,1,.3,1)_both] items-center gap-1 rounded-full bg-azul p-1.5 pl-4 text-white shadow-[0_18px_40px_-14px_rgba(31,42,72,.7)]">
        <FileText className="h-4 w-4 shrink-0 text-melocoton" />
        <span className="hidden px-2 text-[14px] text-white/75 sm:inline">Tu factura sigue sin publicar</span>
        <button type="button" onClick={() => ir('subir')} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14.5px] font-medium text-azul hover:bg-[#F4EFE7]"><ArrowLeft className="h-4 w-4" />Volver a mi factura</button>
        <button type="button" onClick={() => setCerrada(true)} aria-label="Ocultar" className="grid h-10 w-10 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
      </div>
    </div>
  )
}
