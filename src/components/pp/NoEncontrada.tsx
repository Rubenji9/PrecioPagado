// Página que no existe: lo decimos claro y damos salidas útiles (en vez de enseñar la portada sin avisar)
import { ArrowRight, Search, FileUp, Map as MapaIcono } from 'lucide-react'
import { ir } from '@/lib/ruta'

export function NoEncontrada() {
  const salidas: [typeof Search, string, string][] = [[Search, 'Comprobar un presupuesto', 'comprobar'], [FileUp, 'Subir mi factura', 'subir'], [MapaIcono, 'Ver el mapa de precios', 'mapa']]
  return (
    <main className="bg-suave px-4 pb-24 pt-16 text-azul sm:px-8 sm:pt-24">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-[64px] leading-none text-melocoton" style={{ fontFamily: "'Doto', monospace", fontWeight: 800 }}>404</p>
        <h1 className="display mt-4 text-[34px] leading-tight sm:text-[44px]">Esta página no existe</h1>
        <p className="mt-3 text-[16.5px] leading-relaxed text-[#5f594d]">Puede que el enlace esté mal copiado o que la hayamos movido. Desde aquí puedes seguir:</p>
        <ul className="mt-8 space-y-2.5 text-left">
          {salidas.map(([I, t, h]) => <li key={h}><button onClick={() => ir(h)} className="flex w-full items-center gap-3 rounded-[18px] bg-white px-5 py-4 text-[16px] font-medium ring-1 ring-[#e6d8c2] hover:ring-azul/30"><I className="h-5 w-5 text-[#b85d24]" /><span className="flex-1 text-left">{t}</span><ArrowRight className="h-4 w-4" /></button></li>)}
        </ul>
      </div>
    </main>
  )
}
