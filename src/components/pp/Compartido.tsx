// Al compartir una foto o un PDF desde otra app (WhatsApp, Galería…) a Precio Pagado:
// preguntamos si es una factura ya pagada o un presupuesto, y lo abrimos donde toca.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FileUp, Receipt, X } from 'lucide-react'
import { archivoCompartido } from '@/lib/app'
import { facturaPendiente } from '@/lib/comprobar'
import { validarFichero } from '@/lib/firebase'
import { ir } from '@/lib/ruta'
import { RevisarPresupuesto } from './RevisarPresupuesto'

export function Compartido() {
  const [f, setF] = useState<File | null>(null), [estado, setEstado] = useState<'' | 'preguntar' | 'presupuesto' | 'nada' | 'malo'>('')
  const [error, setError] = useState('')
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('compartido')) return
    history.replaceState(null, '', location.pathname)
    archivoCompartido().then(x => {
      if (!x) { setEstado('nada'); return }
      const m = validarFichero(x); if (m) { setError(m); setEstado('malo'); return }
      setF(x); setEstado('preguntar')
    })
  }, [])
  if (!estado) return null
  if (estado === 'presupuesto' && f) return <RevisarPresupuesto fichero={f} cerrar={() => { setF(null); setEstado('') }} />
  const cerrar = () => { setF(null); setEstado('') }
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#131a2e]/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="compartido-t">
      <div className="w-full max-w-md rounded-[26px] bg-suave p-5 text-azul shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id="compartido-t" className="text-[21px] font-semibold leading-tight">{estado === 'preguntar' ? '¿Qué es este documento?' : 'No ha llegado ningún archivo'}</h2>
          <button onClick={cerrar} aria-label="Cerrar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 ring-azul/15 hover:bg-white"><X className="h-4 w-4" /></button>
        </div>
        {estado === 'preguntar' && f && <>
          <p className="mt-1 truncate text-[14px] text-[#6b6455]">{f.name}</p>
          <div className="mt-5 grid gap-3">
            <button onClick={() => setEstado('presupuesto')} className="pildora h-auto justify-start gap-3 bg-azul px-4 py-4 text-left text-white hover:bg-noche">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10"><Receipt className="h-5 w-5" /></span>
              <span><b className="block text-[15.5px]">Un presupuesto que me han dado</b><span className="text-[13.5px] text-white/70">Lo revisamos línea a línea antes de que aceptes</span></span>
            </button>
            <button onClick={() => { facturaPendiente.f = f; cerrar(); ir('subir') }} className="pildora h-auto justify-start gap-3 bg-white px-4 py-4 text-left ring-1 ring-[#e3d6c0] hover:bg-[#fffdf8]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-melocoton/40"><FileUp className="h-5 w-5" /></span>
              <span><b className="block text-[15.5px]">Una factura que ya he pagado</b><span className="text-[13.5px] text-[#6b6455]">La subes y ayuda a que a otros no les cobren de más</span></span>
            </button>
          </div>
        </>}
        {estado !== 'preguntar' && <p className="mt-3 text-[15px] leading-relaxed text-[#5f594d]">{estado === 'malo' ? error : 'Prueba otra vez a compartirlo, o súbelo desde aquí.'}</p>}
        {estado !== 'preguntar' && <button onClick={() => { cerrar(); ir('subir') }} className="pildora mt-5 h-12 w-full bg-azul text-white hover:bg-noche">Subir un documento</button>}
      </div>
    </div>,
    document.body,
  )
}
