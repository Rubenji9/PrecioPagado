// «Insertar en tu web»: el código de un iframe con el gráfico de lo que paga la gente por un trabajo.
// Lo puede pegar cualquier blog, periódico o asociación; cada inserción enlaza a la ficha del trabajo.
import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Code2, Check, Copy, X } from 'lucide-react'
import { medir } from '@/lib/medir'
import { cn } from '@/lib/utils'

export function BotonInsertar({ sector, k, nombre }: { sector: string; k: string; nombre: string }) {
  const [abierto, setAbierto] = useState(false), [tema, setTema] = useState<'claro' | 'oscuro'>('claro'), [copiado, setCopiado] = useState(false)
  const titulo = useId()
  const src = `https://preciopagado.es/insertar/${sector}/${k}${tema === 'oscuro' ? '?tema=oscuro' : ''}`
  const codigo = `<iframe src="${src}" title="${nombre}: lo que paga la gente (Precio Pagado)" width="100%" height="330" style="border:0;border-radius:16px;max-width:640px" loading="lazy"></iframe>`
  useEffect(() => {
    if (!abierto) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  }, [abierto])
  const copiar = async () => {
    try { await navigator.clipboard.writeText(codigo); setCopiado(true); setTimeout(() => setCopiado(false), 2500); medir('insertar', { sector, k }) } catch { /* el texto se puede seleccionar a mano */ }
  }
  return (
    <>
      <button onClick={() => setAbierto(true)} className="pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave"><Code2 className="h-4 w-4" />Insertar en tu web</button>
      {abierto && createPortal(
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#1F2A48]/55 sm:items-center sm:p-6" onClick={() => setAbierto(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby={titulo} onClick={e => e.stopPropagation()} className="animate-capitulo max-h-[94svh] w-full max-w-[720px] overflow-y-auto rounded-t-[28px] bg-[#FBF7F0] p-5 text-azul shadow-2xl sm:rounded-[28px] sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id={titulo} className="text-[24px] font-semibold leading-tight">Inserta este gráfico en tu web</h2>
                <p className="mt-1.5 text-[14.5px] text-[#5f594d]">Gratis y siempre al día: se actualiza solo con cada factura nueva. Ideal para blogs, medios y asociaciones de consumidores.</p>
              </div>
              <button onClick={() => setAbierto(false)} aria-label="Cerrar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white ring-1 ring-[#eadfce] hover:bg-suave"><X className="h-5 w-5" /></button>
            </div>
            <div role="group" aria-label="Estilo" className="mt-5 flex gap-1.5">{(['claro', 'oscuro'] as const).map(t => <button key={t} aria-pressed={tema === t} onClick={() => setTema(t)} className={cn('h-9 rounded-full px-4 text-[13.5px] font-medium capitalize', tema === t ? 'bg-azul text-white' : 'bg-white ring-1 ring-[#eadfce]')}>{t}</button>)}</div>
            <div className="mt-4 overflow-hidden rounded-[18px] ring-1 ring-[#eadfce]">
              <iframe key={src} src={src} title={`Vista previa: ${nombre}`} width="100%" height="330" style={{ border: 0, display: 'block' }} loading="lazy" />
            </div>
            <label className="mt-5 block text-[14px] font-semibold" htmlFor={`${titulo}-codigo`}>Copia este código y pégalo en tu web</label>
            <textarea id={`${titulo}-codigo`} readOnly value={codigo} onFocus={e => e.target.select()} className="mt-2 h-24 w-full resize-none rounded-[14px] bg-[#131a2e] p-3.5 font-mono text-[12.5px] leading-relaxed text-[#F6F0E6] outline-none focus:ring-2 focus:ring-melocoton" />
            <button onClick={copiar} className="pildora mt-3 h-12 w-full gap-2 bg-azul px-5 text-[15px] font-semibold text-white hover:bg-noche sm:w-auto">{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? 'Código copiado' : 'Copiar código'}</button>
            <p className="mt-3 text-[12.5px] text-[#8a7f6e]">Sin cookies ni seguimiento de tus lectores. Solo pedimos mantener el enlace a Precio Pagado.</p>
          </div>
        </div>, document.body)}
    </>
  )
}
