// Aviso de cookies: solo aparece si Google Analytics está configurado. Aceptar y Rechazar con el mismo peso,
// sin casillas premarcadas, y se puede cambiar cuando quieras desde "Configurar cookies" en el pie.
import { useEffect, useState } from 'react'
import { analiticaActiva, decidir, decision } from '@/lib/analitica'
import { url } from '@/lib/ruta'

export const abrirAvisoCookies = () => dispatchEvent(new Event('pp-cookies-abrir'))

export function AvisoCookies() {
  const [ver, setVer] = useState(() => analiticaActiva() && decision() === null)
  useEffect(() => { const f = () => setVer(true); addEventListener('pp-cookies-abrir', f); return () => removeEventListener('pp-cookies-abrir', f) }, [])
  if (!ver || !analiticaActiva()) return null
  const elegir = (v: 'si' | 'no') => { setVer(false); decidir(v) }
  return (
    <div role="dialog" aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-[560px] rounded-[22px] bg-white p-5 text-azul shadow-[0_24px_60px_-20px_rgba(31,42,72,.45)] ring-1 ring-[#e3d6c0] sm:bottom-5 sm:p-6">
      <p className="text-[16px] font-semibold">¿Nos dejas contar las visitas con Google Analytics?</p>
      <p className="mt-2 text-[14px] leading-relaxed text-[#5f594d]">Usa cookies para saber cuánta gente entra y qué páginas mira. No lo usamos para publicidad. Si dices que no, la web funciona igual. Más en la <a href={url('cookies')} className="font-medium underline underline-offset-2">política de cookies</a>.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={() => elegir('no')} className="pildora h-11 bg-suave text-[15px] font-semibold ring-1 ring-[#e3d6c0] hover:ring-azul/40">Rechazar</button>
        <button onClick={() => elegir('si')} className="pildora h-11 bg-azul text-[15px] font-semibold text-white hover:bg-noche">Aceptar</button>
      </div>
    </div>
  )
}
