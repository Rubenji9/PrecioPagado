// «Insertar en tu web»: el código de un iframe para pegar en cualquier blog, periódico o asociación.
// - Gráfico de lo que paga la gente por un trabajo (/insertar/{sector}/{trabajo}, lo pinta una función).
// - Calculadora completa (/insertar/calculadora/{slug}, la misma web sin menú ni pie): se ajusta sola de alto
//   con una línea de script; si la web no deja pegar scripts, la calculadora tiene su propia barra.
// Cada inserción enlaza a Precio Pagado.
import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { Code2, Check, Copy, X } from 'lucide-react'
import { medir } from '@/lib/medir'
import { conRutas } from '@/lib/ruta'
import { cn } from '@/lib/utils'

const SITIO = 'https://preciopagado.es'
type Tema = 'claro' | 'oscuro'

// Línea que ajusta el alto del iframe al de la calculadora (escucha solo mensajes de preciopagado.es)
export const SCRIPT_ALTO = '<script>addEventListener("message",function(e){if(e.origin==="https://preciopagado.es"&&e.data&&e.data.ppAltura)document.querySelectorAll("iframe").forEach(function(f){if(f.contentWindow===e.source)f.style.height=e.data.ppAltura+"px"})})</script>'
export const codigoCalculadora = (slug: string, titulo: string, tema: Tema = 'claro') =>
  `<iframe src="${SITIO}/insertar/calculadora/${slug}${tema === 'oscuro' ? '?tema=oscuro' : ''}" title="${titulo} (calculadora de Precio Pagado)" width="100%" height="900" style="border:0;border-radius:16px;max-width:760px" loading="lazy"></iframe>\n${SCRIPT_ALTO}`

function Dialogo({ titulo, texto, previa, alto, codigo, nota, alCopiar, cerrar, tema, setTema }: {
  titulo: string; texto: string; previa: string; alto: number; codigo: string; nota: string; alCopiar: () => void; cerrar: () => void; tema: Tema; setTema: (t: Tema) => void
}) {
  const id = useId(), [copiado, setCopiado] = useState(false)
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  }, [cerrar])
  const copiar = async () => {
    try { await navigator.clipboard.writeText(codigo); setCopiado(true); setTimeout(() => setCopiado(false), 2500); alCopiar() } catch { /* el texto se puede seleccionar a mano */ }
  }
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#1F2A48]/55 sm:items-center sm:p-6" onClick={cerrar}>
      <div role="dialog" aria-modal="true" aria-labelledby={id} onClick={e => e.stopPropagation()} className="animate-capitulo max-h-[94svh] w-full max-w-[760px] overflow-y-auto rounded-t-[28px] bg-[#FBF7F0] p-5 text-azul shadow-2xl sm:rounded-[28px] sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={id} className="text-[24px] font-semibold leading-tight">{titulo}</h2>
            <p className="mt-1.5 text-[14.5px] text-[#5f594d]">{texto}</p>
          </div>
          <button onClick={cerrar} aria-label="Cerrar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white ring-1 ring-[#eadfce] hover:bg-suave"><X className="h-5 w-5" /></button>
        </div>
        <div role="group" aria-label="Estilo" className="mt-5 flex gap-1.5">{(['claro', 'oscuro'] as const).map(t => <button key={t} aria-pressed={tema === t} onClick={() => setTema(t)} className={cn('h-9 rounded-full px-4 text-[13.5px] font-medium capitalize', tema === t ? 'bg-azul text-white' : 'bg-white ring-1 ring-[#eadfce]')}>{t}</button>)}</div>
        <div className="mt-4 overflow-hidden rounded-[18px] ring-1 ring-[#eadfce]">
          <iframe key={previa} src={previa} title={`Vista previa: ${titulo}`} width="100%" height={alto} style={{ border: 0, display: 'block' }} loading="lazy" />
        </div>
        <label className="mt-5 block text-[14px] font-semibold" htmlFor={`${id}-codigo`}>Copia este código y pégalo en tu web</label>
        <textarea id={`${id}-codigo`} readOnly value={codigo} onFocus={e => e.target.select()} className="mt-2 h-28 w-full resize-none rounded-[14px] bg-[#131a2e] p-3.5 font-mono text-[12.5px] leading-relaxed text-[#F6F0E6] outline-none focus:ring-2 focus:ring-melocoton" />
        <button onClick={copiar} className="pildora mt-3 h-12 w-full gap-2 bg-azul px-5 text-[15px] font-semibold text-white hover:bg-noche sm:w-auto">{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? 'Código copiado' : 'Copiar código'}</button>
        <p className="mt-3 text-[12.5px] leading-relaxed text-[#8a7f6e]">{nota}</p>
      </div>
    </div>, document.body)
}

const BOTON = 'pildora h-10 gap-2 px-4 text-[14px] ring-1 ring-azul/20 hover:bg-suave'

export function BotonInsertar({ sector, k, nombre }: { sector: string; k: string; nombre: string }) {
  const [abierto, setAbierto] = useState(false), [tema, setTema] = useState<Tema>('claro')
  const src = `${SITIO}/insertar/${sector}/${k}${tema === 'oscuro' ? '?tema=oscuro' : ''}`
  const codigo = `<iframe src="${src}" title="${nombre}: lo que paga la gente (Precio Pagado)" width="100%" height="330" style="border:0;border-radius:16px;max-width:640px" loading="lazy"></iframe>`
  return (
    <>
      <button onClick={() => setAbierto(true)} className={BOTON}><Code2 className="h-4 w-4" />Insertar en tu web</button>
      {abierto && <Dialogo titulo="Inserta este gráfico en tu web" texto="Gratis y siempre al día: se actualiza solo con cada factura nueva. Ideal para blogs, medios y asociaciones de consumidores."
        previa={src} alto={330} codigo={codigo} tema={tema} setTema={setTema} cerrar={() => setAbierto(false)} alCopiar={() => medir('insertar', { sector, k })}
        nota="Sin cookies ni seguimiento de tus lectores. Solo pedimos mantener el enlace a Precio Pagado." />}
    </>
  )
}

export function InsertarCalculadora({ slug, titulo, className, texto = 'Insertar en tu web' }: { slug: string; titulo: string; className?: string; texto?: string }) {
  const [abierto, setAbierto] = useState(false), [tema, setTema] = useState<Tema>('claro')
  // En pruebas (sin el dominio) la vista previa sale de esta misma web
  const previa = conRutas ? `${location.origin}/insertar/calculadora/${slug}${tema === 'oscuro' ? '?tema=oscuro' : ''}` : `${location.pathname}${tema === 'oscuro' ? '?tema=oscuro' : ''}#insertar/calculadora/${slug}`
  return (
    <>
      <button onClick={() => setAbierto(true)} className={className ?? BOTON}><Code2 className="h-4 w-4" />{texto}</button>
      {abierto && <Dialogo titulo="Inserta esta calculadora en tu web" texto={`«${titulo}», entera y con los precios al día. Tus lectores hacen la cuenta sin salir de tu artículo.`}
        previa={previa} alto={560} codigo={codigoCalculadora(slug, titulo, tema)} tema={tema} setTema={setTema} cerrar={() => setAbierto(false)} alCopiar={() => medir('insertar', { sector: 'calculadora', k: slug })}
        nota="Gratis, sin cookies ni seguimiento de tus lectores. La línea <script> ajusta el alto solo; si tu web no deja pegar scripts, quítala y la calculadora tendrá su propia barra. Solo pedimos mantener el enlace a Precio Pagado." />}
    </>
  )
}
