// Todas las guías de precios, por sector: el título como lo busca la gente y la respuesta con los datos de hoy
import { ArrowRight } from 'lucide-react'
import { fichas, sectoresConPagina } from '@/lib/catalogo'
import { guiaDe, respuesta } from '@/lib/guias'
import { ICONOS_SECTOR } from './comun'

export function Guias() {
  const grupos = sectoresConPagina().map(sc => ({ sc, fs: fichas(sc.k).filter(f => guiaDe(sc.k, f.k)) })).filter(x => x.fs.length)
  return (
    <main className="bg-suave text-azul">
      <section className="mx-auto max-w-[1200px] px-4 pb-6 pt-10 sm:px-8 sm:pt-14">
        <h1 className="display max-w-[860px] text-[40px] leading-[1.02] sm:text-[60px]">Guías de precios</h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#4a4538]">Cuánto cuesta cada trabajo según lo que paga la gente, qué entra en el precio, de qué depende y qué preguntar antes de aceptar un presupuesto. Las cifras se actualizan solas con cada factura nueva.</p>
      </section>
      <div className="mx-auto max-w-[1200px] space-y-10 px-4 pb-16 sm:px-8">
        {grupos.map(({ sc, fs }) => {
          const Icono = ICONOS_SECTOR[sc.k]
          return (
            <section key={sc.k} aria-labelledby={`g-${sc.k}`}>
              <h2 id={`g-${sc.k}`} className="flex items-center gap-2 text-[20px] font-semibold">{Icono && <Icono className="h-5 w-5" />}{sc.nombre}</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {fs.map(f => (
                  <li key={f.k}>
                    <a href={`/${sc.k}/${f.k}`} className="group flex h-full flex-col rounded-[20px] bg-white p-5 ring-1 ring-[#eadfce] transition-shadow hover:ring-azul/30">
                      <span className="text-[16.5px] font-semibold leading-snug">{guiaDe(sc.k, f.k)!.titulo}</span>
                      <span className="mt-2 flex-1 text-[14px] leading-relaxed text-[#5f594d]">{respuesta(f)}</span>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-medium">Leer la guía<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
                    </a>
                  </li>))}
              </ul>
            </section>)
        })}
      </div>
    </main>
  )
}
