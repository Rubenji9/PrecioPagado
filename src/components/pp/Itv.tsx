// ITV (/itv): no es un precio de taller sino la tarifa oficial que fija cada comunidad.
// Misma línea que las páginas de sector: cabecera, lo normal en la tarjeta oscura y cada precio con su fuente.
import { useMemo, useState } from 'react'
import { ArrowRight, ExternalLink, FileUp, Fuel } from 'lucide-react'
import { REGISTROS, TRABAJOS, eur } from '@/lib/datos'
import { ir, url } from '@/lib/ruta'
import { LED_FUENTE } from './Led'
import { cn } from '@/lib/utils'

type Fila = { zona: string; gasolina?: number; diesel?: number; fu: string; u: string; fe: string; media: boolean }
export function Itv() {
  const t = TRABAJOS.find(x => x.k === 'itv')!
  const filas = useMemo(() => {
    const g = new Map<string, Fila>()
    for (const r of REGISTROS.filter(x => x.g === 'itv')) {
      const m = /turismo (gasolina|di[eé]sel) · (.+)$/i.exec(r.d), zona = (m?.[2] ?? r.l) || r.d, v = r.p ?? r.mn
      if (v == null) continue
      const e = g.get(zona) ?? { zona: zona.replace(/ \(FACUA\)$/, ''), fu: r.fu, u: r.u, fe: r.fe, media: /media estatal/i.test(zona) }
      if (/gasolina/i.test(m?.[1] ?? r.d)) e.gasolina = v; else e.diesel = v
      g.set(zona, e)
    }
    return [...g.values()]
  }, [])
  const [comb, setComb] = useState<'gasolina' | 'diesel'>('gasolina')
  const media = filas.find(f => f.media), zonas = filas.filter(f => !f.media && f[comb] != null).sort((a, b) => a[comb]! - b[comb]!)
  const max = Math.max(...zonas.map(z => z[comb]!), 1)
  return (
    <main className="bg-suave text-azul">
      <section className="bg-[linear-gradient(180deg,#F4EBDD_0%,#EADBC5_100%)]">
        <div className="mx-auto max-w-[1200px] px-4 pb-10 pt-8 sm:px-8 sm:pt-12">
          <nav aria-label="Estás en" className="flex items-center gap-1.5 text-[14px] text-azul/60">
            <a href={url('precios')} onClick={e => { e.preventDefault(); ir('precios') }} className="hover:text-azul">Precios</a><span aria-hidden className="text-azul/30">/</span>
            <a href={url('talleres')} onClick={e => { e.preventDefault(); ir('talleres') }} className="hover:text-azul">Talleres</a><span aria-hidden className="text-azul/30">/</span><span className="text-azul">ITV</span>
          </nav>
          <h1 className="display mt-4 text-[40px] leading-[1.02] sm:text-[60px]">{t.titulo}</h1>
          <p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed text-[#5f594d]">{t.incluye}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <section aria-label="Precio por comunidad">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[17px] font-semibold">Precio de un turismo en cada comunidad</h2>
            <div role="radiogroup" aria-label="Combustible" className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-[#e3d6c0]">
              {([['gasolina', 'Gasolina'], ['diesel', 'Diésel']] as const).map(([v, n]) => <button key={v} role="radio" aria-checked={comb === v} onClick={() => setComb(v)} className={cn('h-8 rounded-full px-3.5 text-[13px] font-medium', comb === v ? 'bg-azul text-white' : 'hover:bg-suave')}>{n}</button>)}
            </div>
          </div>
          <ul key={comb} className="mt-3 overflow-hidden rounded-[22px] bg-white ring-1 ring-[#e8dcc8]">
            {zonas.map((z, i) => (
              <li key={z.zona} className="animate-[pieza_.45s_cubic-bezier(.22,1,.36,1)_both] border-t border-[#f0e7d9] px-4 py-3.5 first:border-t-0 sm:px-5" style={{ animationDelay: `${i * 35}ms` }}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0"><span className="block truncate text-[15.5px] font-semibold">{z.zona}</span>
                    <a href={z.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12.5px] text-[#8a7f6e] underline decoration-[#8a7f6e]/30 underline-offset-2 hover:text-azul">{z.fu}<ExternalLink className="h-3 w-3" /></a></span>
                  <span className="shrink-0 text-right"><span className="block text-[20px] leading-none tracking-[0.02em]" style={LED_FUENTE}>{eur(z[comb]!)}</span>
                    <span className="mt-1 block text-[12px] text-[#8a7f6e]">{i === 0 ? 'la más barata' : i === zonas.length - 1 ? 'la más cara' : media?.[comb] ? (Math.abs(z[comb]! / media[comb]! - 1) < 0.02 ? 'como la media' : `${Math.round(Math.abs(z[comb]! / media[comb]! - 1) * 100)} % ${z[comb]! > media[comb]! ? 'más' : 'menos'} que la media`) : ''}</span></span>
                </div>
                <span aria-hidden className="mt-2 block h-1.5 rounded-full bg-[#f1e9dc]"><span className={cn('block h-1.5 origin-left animate-[barrido_.8s_cubic-bezier(.22,1,.36,1)_both] rounded-full', i === 0 ? 'bg-[#4F9A72]' : i === zonas.length - 1 ? 'bg-[#D9622B]' : 'bg-melocoton/60')} style={{ width: `${(z[comb]! / max) * 100}%`, animationDelay: `${150 + i * 35}ms` }} /></span>
              </li>))}
          </ul>
        </section>

        <aside className="space-y-4">
          {media?.[comb] != null && <div className="rounded-[20px] bg-[#131a2e] p-5 text-suave">
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-white/60"><Fuel className="h-4 w-4" />Media de España · {comb === 'gasolina' ? 'gasolina' : 'diésel'}</p>
            <p className="mt-1.5 text-[40px] leading-none text-melocoton" style={{ ...LED_FUENTE, textShadow: '0 0 22px rgba(240,169,121,.45)' }}>{eur(media[comb]!)}</p>
            {zonas.length > 1 && <p className="mt-2 text-[14px] text-white/70">De {eur(zonas[0][comb]!)} en {zonas[0].zona} a {eur(zonas.at(-1)![comb]!)} en {zonas.at(-1)!.zona}</p>}
            <a href={media.u} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[12.5px] text-white/60 underline decoration-white/25 underline-offset-2 hover:text-white">{media.fu}<ExternalLink className="h-3 w-3" /></a>
          </div>}
          <div className="rounded-[20px] bg-white p-5 ring-1 ring-[#e8dcc8]"><h3 className="text-[15px] font-semibold">Antes de ir</h3><ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14px] leading-snug text-[#5f594d]"><li>En algunas comunidades cada estación pone su precio: pregunta al pedir cita.</li><li>Si no la pasas a la primera, la segunda inspección suele ser gratis si vuelves en el plazo que te dan.</li><li>Los precios son de turismos; motos, furgonetas y caravanas tienen otra tarifa.</li></ul></div>
          <div className="rounded-[20px] bg-azul p-5 text-suave">
            <p className="text-[17px] font-semibold">¿Te han hecho algo en el taller?</p>
            <p className="mt-1 text-[14px] text-suave/70">Mira lo que paga la gente por cada trabajo, o sube tu factura.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => ir('talleres')} className="pildora h-11 gap-2 bg-white px-4 text-[14.5px] text-azul hover:bg-suave">Precios de taller<ArrowRight className="h-4 w-4" /></button>
              <button onClick={() => ir('subir')} className="pildora h-11 gap-2 bg-melocoton px-4 text-[14.5px] font-semibold text-azul hover:bg-[#f4b98f]"><FileUp className="h-4 w-4" />Subir factura</button>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
