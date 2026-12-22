// Animación mientras la IA lee la factura: el documento con un haz que lo recorre y los pasos que
// se van completando. No es una barra de progreso falsa: el último paso espera a que llegue la lectura.
import { useEffect, useMemo, useState } from 'react'
import { Check, LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

const PASOS = ['Subiendo la factura', 'Leyendo cada línea', 'Separando los trabajos', 'Quitando tus datos personales', 'Calculando el precio de cada uno']

export function Procesando({ fichero, fase, pasos = PASOS, que = 'tu factura' }: { fichero: File | null; fase: 'subiendo' | 'leyendo'; pasos?: string[]; que?: string }) {
  const url = useMemo(() => fichero && fichero.type.startsWith('image/') ? URL.createObjectURL(fichero) : null, [fichero])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  const [paso, setPaso] = useState(0)
  useEffect(() => {
    if (fase === 'subiendo') { setPaso(0); return }
    setPaso(p => Math.max(1, p))
    const t = setInterval(() => setPaso(p => Math.min(pasos.length - 1, p + 1)), 1700)
    return () => clearInterval(t)
  }, [fase, pasos.length])
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-6 rounded-[22px] bg-[#131a2e] p-5 text-suave sm:flex-row sm:items-stretch sm:p-6">
      {/* El documento con el haz que lo recorre */}
      <div className="relative h-52 w-40 shrink-0 overflow-hidden rounded-[10px] bg-[#fffdf8] shadow-[0_20px_40px_-20px_rgba(0,0,0,.7)]">
        {url ? <img src={url} alt="" className="h-full w-full object-cover object-top opacity-90" /> : (
          <div className="space-y-2 p-3.5" aria-hidden>
            <div className="h-2.5 w-16 rounded bg-[#1F2A48]/70" />
            <div className="h-1.5 w-24 rounded bg-[#1F2A48]/20" /><div className="h-1.5 w-20 rounded bg-[#1F2A48]/20" />
            <div className="!mt-4 h-3 rounded bg-[#1F2A48]/80" />
            {[70, 55, 80, 45, 62, 50, 74].map((w, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <div className="h-1.5 rounded bg-[#1F2A48]/25 animate-[respira_1.8s_ease-in-out_infinite]" style={{ width: `${w}%`, animationDelay: `${i * 0.22}s` }} />
                <div className="h-1.5 w-6 rounded bg-[#1F2A48]/35" />
              </div>))}
            <div className="!mt-4 ml-auto h-3 w-16 rounded bg-[#1F2A48]/80" />
          </div>
        )}
        <div aria-hidden className="absolute inset-x-0 h-14 animate-[escanea_1.9s_cubic-bezier(.45,0,.55,1)_infinite_alternate]" style={{ background: 'linear-gradient(180deg, transparent, rgba(240,169,121,.28) 70%, rgba(240,169,121,.9) 96%, transparent)' }}>
          <div className="absolute inset-x-0 bottom-[3px] h-[2px] bg-melocoton shadow-[0_0_14px_3px_rgba(240,169,121,.8)]" />
        </div>
      </div>
      {/* Los pasos */}
      <div className="flex w-full min-w-0 flex-col justify-center">
        <p className="text-[18px] font-semibold">{fase === 'subiendo' ? `Subiendo ${que}…` : `Leyendo ${que}…`}</p>
        <ol className="mt-4 space-y-2.5">
          {pasos.map((t, i) => {
            const hecho = i < paso, ahora = i === paso
            return (
              <li key={t} className={cn('flex items-center gap-3 text-[15px] transition-opacity duration-500', hecho || ahora ? 'opacity-100' : 'opacity-35')}>
                <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-500', hecho ? 'bg-[#7FB596] text-[#131a2e]' : ahora ? 'bg-white/10' : 'bg-white/5')}>
                  {hecho ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : ahora ? <LoaderCircle className="h-3.5 w-3.5 animate-spin text-melocoton" /> : null}
                </span>
                {t}
              </li>)
          })}
        </ol>
        <p className="mt-5 text-[13px] text-white/55">Tarda unos segundos. Puedes salir de la página: seguimos leyendo.</p>
      </div>
    </div>
  )
}
