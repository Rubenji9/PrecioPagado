// Secciones de la portada que antes eran páginas aparte ("Qué hacemos" y "Preguntas").
// Sin 3D ni animaciones de scroll: van igual de fluidas en un ordenador modesto.
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Scale, Link2, ShieldCheck, Mail } from 'lucide-react'
import { totales, brechas, nombreSector } from '@/lib/todo'
import { eur } from '@/lib/datos'
import { url } from '@/lib/ruta'
import { LED_FUENTE } from './Led'
import { ListaPreguntas, TEMAS, PREGUNTAS } from './Preguntas'
import { TITULAR } from './Legal'
import { ir } from './comun'
import { cn } from '@/lib/utils'

const PASOS: [string, string][] = [
  ['Sube tu factura o presupuesto', 'Una foto o el PDF. También puedes reenviarla a hola@preciopagado.es. La leemos en unos segundos.'],
  ['Te decimos línea a línea si es caro', 'Cada trabajo frente a lo que paga la gente de verdad: buen precio, lo habitual o caro, cuánto te desvías y qué hacer.'],
  ['Tus precios ayudan al siguiente', 'Si quieres, publicamos solo los precios, sin tu nombre ni el del negocio. Así la próxima persona no paga de más.'],
]

export function SeccionComoFunciona() {
  const tot = totales()
  const brecha = useMemo(() => brechas().slice(0, 5), [])
  return (
    <section id="como-funciona" aria-labelledby="t-como" className="scroll-mt-20 bg-white px-4 pb-16 sm:px-8 sm:pb-24 [contain-intrinsic-size:auto_900px] [content-visibility:auto]">
      <div className="mx-auto max-w-[1040px] border-t border-[#efe6d8] pt-14 sm:pt-20">
        <h2 id="t-como" className="display text-[36px] leading-[1.02] sm:text-[52px]">Cómo funciona</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#5f594d]">Juntamos lo que la gente paga de verdad en {tot.sectores} sectores para que sepas si un presupuesto es normal antes de aceptarlo. Ya hay {tot.precios} precios, cada uno con su fuente.</p>

        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {PASOS.map(([t, d], i) => (
            <li key={t} className="rounded-[22px] bg-suave p-6">
              <span className="marca block text-[56px] leading-none text-melocoton">{i + 1}</span>
              <h3 className="mt-4 text-[20px] font-semibold leading-tight">{t}</h3>
              <p className="mt-2 text-[15.5px] leading-relaxed text-[#6b6455]">{d}</p>
            </li>
          ))}
        </ol>

        {brecha.length > 0 && <div className="mt-16 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          <div>
            <h3 className="display text-[30px] leading-[1.05] sm:text-[40px]">Por el mismo trabajo, hay quien paga más del doble</h3>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[#5f594d]">Comparamos el 10 % que menos paga con el 10 % que más paga, siempre dentro del mismo tipo de precio. Sin verlos, no sabes en qué lado te toca estar.</p>
          </div>
          <ul className="divide-y divide-[#ece2d2] border-y border-[#ece2d2]">
            {brecha.map(r => (
              <li key={r.sector + r.k + r.grupo}>
                <a href={url(`${r.sector}/${r.k}`)} onClick={e => { e.preventDefault(); ir(`${r.sector}/${r.k}`) }} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
                  <span className="min-w-0">
                    <span className="block truncate text-[16px] font-medium group-hover:underline">{r.nombre}</span>
                    <span className="mt-0.5 block text-[13.5px] text-[#8a7f6e]">{nombreSector(r.sector)} · de <span className="text-[#4f7d63]">{eur(r.bajo)}</span> a <span className="text-[#c76f3f]">{eur(r.alto)}</span></span>
                  </span>
                  <span className="text-[30px] leading-none text-azul sm:text-[34px]" style={LED_FUENTE}>×{r.veces.toLocaleString('es-ES', { maximumFractionDigits: 1 })}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>}

        <div className="mt-16 grid gap-8 border-t border-[#efe6d8] pt-10 md:grid-cols-3">
          {([[Scale, 'Lo que se paga de verdad', 'Separamos lo pagado de las tarifas, los seguros y las guías. Nunca los mezclamos para que salga un número bonito.'],
            [Link2, 'Cada precio, con su fuente', 'Toca cualquier precio y verás de dónde sale: una factura, una tarifa publicada o un estudio.'],
            [ShieldCheck, 'Tu factura no se publica', 'Solo publicamos el trabajo, el precio, la zona aproximada y el mes. Ni tu nombre ni el del negocio. Ningún negocio paga por aparecer.']] as const).map(([I, t, d]) => (
            <div key={t}>
              <I className="h-6 w-6" />
              <h3 className="mt-3 text-[18px] font-semibold">{t}</h3>
              <p className="mt-1.5 text-[15.5px] leading-relaxed text-[#6b6455]">{d}</p>
            </div>))}
        </div>
      </div>
    </section>
  )
}

export function SeccionPreguntas() {
  const [tema, setTema] = useState<(typeof TEMAS)[number][0]>('datos'), [cambiado, setCambiado] = useState(false)
  // Pastilla que se desliza bajo el tema elegido
  const fila = useRef<HTMLDivElement>(null), [marca, setMarca] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const medir = () => { const b = fila.current?.querySelector<HTMLElement>(`[data-tema="${tema}"]`); if (b) setMarca({ x: b.offsetLeft, w: b.offsetWidth }) }
    medir(); addEventListener('resize', medir); return () => removeEventListener('resize', medir)
  }, [tema])
  return (
    <section id="preguntas" aria-labelledby="t-preguntas" className="scroll-mt-20 bg-suave px-4 py-16 sm:px-8 sm:py-24 [contain-intrinsic-size:auto_900px] [content-visibility:auto]">
      <div className="mx-auto grid max-w-[1040px] grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
        <div>
          <h2 id="t-preguntas" className="display text-[36px] leading-[1.02] sm:text-[52px]">Preguntas</h2>
          <h3 className="mt-8 text-[18px] font-semibold">Quién está detrás</h3>
          <div className="mt-2 space-y-3 text-[15.5px] leading-relaxed text-[#4f4a40]">
            <p>Detrás hay una persona que trabaja con datos. Precio Pagado es un proyecto independiente que nació de una pregunta sencilla: cuando te dan un presupuesto, ¿cómo sabes si es normal?</p>
            <p>Ningún negocio paga por aparecer, no hay publicidad y no vendemos datos.</p>
          </div>
          <a href={`mailto:${TITULAR.email}`} className="mt-4 inline-flex items-center gap-2 text-[15px] font-medium underline decoration-azul/30 underline-offset-4 hover:decoration-azul"><Mail className="h-4 w-4" />{TITULAR.email}</a>
          <p className="mt-6 text-[14px] text-[#6b6455]">Más detalle en la <a className="font-medium text-azul underline underline-offset-4" href={url('privacidad')}>política de privacidad</a> y el <a className="font-medium text-azul underline underline-offset-4" href={url('aviso-legal')}>aviso legal</a>.</p>
        </div>
        <div>
          <div ref={fila} role="tablist" aria-label="Temas" className="relative inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1 ring-1 ring-[#EADFCE] [scrollbar-width:none]">
            {marca && <span aria-hidden className="absolute bottom-1 top-1 rounded-full bg-azul shadow-[0_6px_16px_-8px_rgba(31,42,72,.7)] transition-[left,width] duration-500 ease-[cubic-bezier(.3,1.25,.5,1)]" style={{ left: marca.x, width: marca.w }} />}
            {TEMAS.map(([k, t]) => { const n = PREGUNTAS.filter(x => x.tema === k).length, si = tema === k; return (
              <button key={k} data-tema={k} role="tab" aria-selected={si} onClick={() => { setTema(k); setCambiado(true) }}
                className={cn('relative z-10 inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[14.5px] font-semibold transition-colors duration-300', si ? 'text-white' : 'text-azul hover:bg-[#F6F0E6]', !marca && si && 'bg-azul')}>
                {t}<span className={cn('grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11.5px] tabular-nums transition-colors duration-300', si ? 'bg-white/20 text-white' : 'bg-[#F1EBE1] text-[#8a7f6e]')}>{n}</span>
              </button>) })}
          </div>
          <div role="tabpanel" className={cn('mt-5', cambiado && 'pp-preguntas-cambia')}><ListaPreguntas key={tema} temas={[tema]} /></div>
          <p className="mt-5 text-[14.5px] text-[#6b6455]">¿No está tu pregunta? Escribe a <a href={`mailto:${TITULAR.email}`} className="font-medium text-azul underline underline-offset-4">{TITULAR.email}</a> y te contesto.</p>
        </div>
      </div>
    </section>
  )
}
