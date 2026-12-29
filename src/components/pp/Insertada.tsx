// Una calculadora dentro de otra web (/insertar/calculadora/{slug}, en un iframe): la misma calculadora, sin menú,
// sin pie, sin aviso de cookies ni analítica. Los enlaces se abren en una pestaña nueva y la página le dice a la web
// que la contiene cuánto mide, para que el iframe no tenga barra. ?tema=oscuro para fondo oscuro.
import { useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import { calculadoraDe } from '@/lib/calculadoras'
import { medir } from '@/lib/medir'
import { EnInsertada } from './CalcComun'
import { PaginaCalculadora } from './Calculadoras'
import { Logo } from './comun'
import { NoEncontrada } from './NoEncontrada'

export function CalculadoraInsertada({ slug }: { slug: string }) {
  const c = calculadoraDe(slug)
  const enlace = `https://preciopagado.es/calculadoras/${slug}?utm_source=insertar&utm_medium=calculadora`
  useEffect(() => {
    if (!c) return
    document.title = `${c.t} | Precio Pagado`
    const base = document.createElement('base'); base.target = '_blank'; document.head.appendChild(base)
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots) }
    robots.content = 'noindex'
    try {
      if (new URLSearchParams(location.search).get('tema') === 'oscuro' && 'CSSScopeRule' in window) { document.documentElement.classList.add('dark'); document.documentElement.style.colorScheme = 'dark' }
    } catch { /* tema claro */ }
    medir('calculadora', { sector: slug, k: 'insertada' }) // el origen es la web que la contiene
    let ultimo = 0
    const avisar = () => {
      const h = Math.ceil(document.documentElement.scrollHeight)
      if (h !== ultimo && parent !== window) { ultimo = h; parent.postMessage({ ppAltura: h, ppCalc: slug }, '*') }
    }
    const ro = new ResizeObserver(avisar); ro.observe(document.body); avisar()
    return () => { ro.disconnect(); base.remove() }
  }, [slug])
  if (!c) return <NoEncontrada />
  return (
    <EnInsertada.Provider value={true}>
      <div className="bg-suave text-azul">
        <header className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 pt-4 sm:px-8">
          <a href={enlace} target="_blank" rel="noopener" aria-label="Precio Pagado"><Logo claro={false} className="!text-[16px] [&_svg]:h-7 [&_svg]:w-7" /></a>
          <span className="text-right text-[12.5px] text-[#8a7f6e]">Calculadora con precios reales</span>
        </header>
        <div className="[&_main]:pb-0 [&_section]:!pb-6">
          <PaginaCalculadora slug={slug} />
        </div>
        <footer className="mx-auto max-w-[1200px] px-4 pb-5 sm:px-8">
          <a href={enlace} target="_blank" rel="noopener" className="flex items-center justify-between gap-3 rounded-[18px] bg-white px-4 py-3 text-[13.5px] leading-snug ring-1 ring-[#eadfce] hover:bg-[#fffdf8]">
            <span>Hecha por <b>Precio Pagado</b> con lo que paga la gente de verdad, cada precio con su fuente.</span>
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold">Abrir<ArrowRight aria-hidden className="h-4 w-4" /></span>
          </a>
        </footer>
      </div>
    </EnInsertada.Provider>
  )
}
