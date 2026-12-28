// Instalar Precio Pagado en el móvil: aviso abajo en el móvil, sección en la portada, botón en el menú
// e instrucciones paso a paso donde el navegador no tiene botón de instalar (iPhone, Firefox, Samsung…).
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Smartphone, X, Share, PlusSquare, MoreVertical, Download, Check, MessageCircle } from 'lucide-react'
import { useInstalable, instalar, esApp } from '@/lib/app'
import { cn } from '@/lib/utils'

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
export const esIOS = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)
export const esAndroid = /android/i.test(ua)
const movil = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 768px)').matches

// Desde cualquier botón: instala directamente si el navegador lo permite; si no, enseña cómo hacerlo
export async function pedirInstalar() {
  if (!(await instalar())) dispatchEvent(new Event('pp-app'))
}

// Icono de la app (la etiqueta con el ✓)
export function IconoApp({ className }: { className?: string }) {
  return (
    <span className={cn('grid place-items-center rounded-[22%] bg-[#F6F0E6] shadow-[0_6px_16px_-6px_rgba(0,0,0,.35)]', className)}>
      <svg viewBox="0 0 40 40" className="h-[70%] w-[70%]" aria-hidden><g transform="rotate(-8 20 20)"><path d="M11 4.5 L33 4.5 Q37 4.5 37 8.5 L37 31.5 Q37 35.5 33 35.5 L11 35.5 L3.5 26.5 L3.5 13.5 Z" fill="#1F2A48" /><circle cx="10.2" cy="12.4" r="2.3" fill="#F6F0E6" /><path d="M14.5 21.5 L19.5 26.5 L29 15" fill="none" stroke="#F0A979" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></g></svg>
    </span>
  )
}

// Instrucciones cuando no hay botón de instalar
export function InstruccionesApp() {
  const [abierto, setAbierto] = useState(false)
  useEffect(() => { const f = () => setAbierto(true); addEventListener('pp-app', f); return () => removeEventListener('pp-app', f) }, [])
  useEffect(() => { if (!abierto) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [abierto])
  if (!abierto) return null
  const pasos = esIOS
    ? [[Share, 'Toca el botón Compartir', 'Es el cuadrado con la flecha hacia arriba, abajo en Safari.'], [PlusSquare, 'Elige «Añadir a pantalla de inicio»', 'Si no lo ves, desliza la lista hacia abajo.'], [Check, 'Toca «Añadir»', 'Ya tienes Precio Pagado junto a tus apps.']] as const
    : esAndroid
      ? [[MoreVertical, 'Abre el menú del navegador', 'Los tres puntos, arriba a la derecha.'], [Download, 'Elige «Instalar aplicación»', 'En algunos navegadores pone «Añadir a pantalla de inicio».'], [MessageCircle, 'Compártele fotos desde WhatsApp', 'Mantén pulsada la foto, toca Compartir y elige Precio Pagado.']] as const
      : [[Smartphone, 'Abre la web en tu móvil', 'Escribe la dirección en el navegador del móvil.'], [Download, 'Instálala desde el menú', 'En Android, «Instalar aplicación»; en iPhone, Compartir y «Añadir a pantalla de inicio».'], [MessageCircle, 'Compártele fotos desde WhatsApp', 'En Android aparece en el menú Compartir.']] as const
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#131a2e]/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="app-t" onClick={e => { if (e.target === e.currentTarget) setAbierto(false) }}>
      <div className="w-full max-w-md animate-[entra_.4s_cubic-bezier(.16,1,.3,1)_both] rounded-[28px] bg-suave p-5 text-azul shadow-2xl sm:p-6">
        <div className="flex items-start gap-4">
          <IconoApp className="h-14 w-14 shrink-0" />
          <div className="min-w-0 flex-1"><h2 id="app-t" className="text-[21px] font-semibold leading-tight">Instala Precio Pagado</h2><p className="mt-1 text-[14px] text-[#6b6455]">Gratis, sin tienda de apps y ocupa casi nada.</p></div>
          <button onClick={() => setAbierto(false)} aria-label="Cerrar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 ring-azul/15 hover:bg-white"><X className="h-4 w-4" /></button>
        </div>
        <ol className="mt-5 space-y-3">
          {pasos.map(([I, t, d], i) => (
            <li key={t} className="flex gap-3 rounded-[18px] bg-white p-3.5 ring-1 ring-[#eadfce]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-melocoton/35 font-semibold">{i + 1}</span>
              <span className="min-w-0"><b className="flex items-center gap-1.5 text-[15.5px]">{t}<I className="h-4 w-4 opacity-60" /></b><span className="text-[13.5px] leading-snug text-[#6b6455]">{d}</span></span>
            </li>))}
        </ol>
        {esIOS && <p className="mt-4 text-[13px] leading-snug text-[#8a7f6e]">En iPhone se abre como una app, pero Apple todavía no deja que aparezca en el menú Compartir de WhatsApp: sube la foto desde la app.</p>}
        <button onClick={() => setAbierto(false)} className="pildora mt-5 h-12 w-full bg-azul text-white hover:bg-noche">Entendido</button>
      </div>
    </div>,
    document.body,
  )
}

// Aviso abajo en el móvil, la primera vez y luego como mucho cada 2 semanas
const CLAVE = 'pp-app-aviso'
export function AvisoApp() {
  const instalable = useInstalable()
  const [ver, setVer] = useState(false)
  useEffect(() => {
    if (esApp() || !movil()) return
    let ultimo = 0; try { ultimo = +(localStorage.getItem(CLAVE) || 0) } catch { /* sin almacenamiento: se enseña igual */ }
    if (Date.now() - ultimo < 14 * 864e5) return
    const t = setTimeout(() => setVer(true), 6000)
    return () => clearTimeout(t)
  }, [])
  const cerrar = () => { setVer(false); try { localStorage.setItem(CLAVE, String(Date.now())) } catch { /* nada */ } }
  if (!ver || esApp() || !(instalable || esIOS || esAndroid)) return null
  return (
    <div role="region" aria-label="Instalar la app" className="fixed inset-x-3 bottom-3 z-[45] animate-[entra_.5s_cubic-bezier(.16,1,.3,1)_both] rounded-[22px] bg-[#131a2e] p-3.5 text-suave shadow-[0_20px_50px_-12px_rgba(0,0,0,.6)] ring-1 ring-white/10 md:hidden">
      <div className="flex items-center gap-3">
        <IconoApp className="h-12 w-12 shrink-0" />
        <p className="min-w-0 flex-1 text-[14px] leading-snug"><b className="block text-[15px]">Llévalo en el móvil</b><span className="text-white/70">{esIOS ? 'Tenlo a mano junto a tus apps' : 'Y manda presupuestos desde WhatsApp'}</span></p>
        <button onClick={() => { cerrar(); void pedirInstalar() }} className="pildora h-10 shrink-0 bg-melocoton px-4 text-[14px] font-semibold text-azul">Instalar</button>
        <button onClick={cerrar} aria-label="Cerrar aviso" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10"><X className="h-4 w-4" /></button>
      </div>
    </div>
  )
}

// Sección de la portada: cómo funciona en el móvil, con una pequeña escena de WhatsApp
export function SeccionApp() {
  const instalado = typeof window !== 'undefined' && esApp()
  if (instalado) return null
  const pasos = [['Mantén pulsada la foto o el PDF', 'En el chat de WhatsApp donde te lo han mandado.'], ['Toca Compartir y elige Precio Pagado', 'Aparece junto a tus otras apps.'], ['Lo revisamos línea a línea', 'Cada trabajo, con lo que paga la gente por él.']] as const
  return (
    <section className="bg-white px-4 pb-14 sm:px-8 sm:pb-20 [contain-intrinsic-size:auto_820px] [content-visibility:auto]">
      <div className="mx-auto grid max-w-[1040px] grid-cols-[minmax(0,1fr)] items-center gap-10 md:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] md:gap-14">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#B9562B]"><Smartphone className="h-4 w-4" />App gratis, sin tienda de apps</p>
          <h2 className="display mt-3 text-[34px] leading-[1.03] text-azul [text-wrap:balance] sm:text-[46px]">¿Te mandan el presupuesto por WhatsApp?</h2>
          <p className="mt-4 max-w-md text-[16.5px] leading-relaxed text-[#5f594d]">Instala Precio Pagado y compártele la foto directamente: te decimos al momento si es caro, trabajo por trabajo.</p>
          <ol className="relative mt-7 max-w-md space-y-5">
            <span aria-hidden className="absolute bottom-4 left-[15px] top-4 w-px bg-[#E6DCCB]" />
            {pasos.map(([t, d], i) => (
              <li key={t} className="relative flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#FBE3D3] text-[14px] font-bold text-[#9b3b14] ring-4 ring-white">{i + 1}</span>
                <span className="min-w-0 pt-0.5"><b className="block text-[15.5px] font-semibold text-azul">{t}</b><span className="text-[14px] text-[#8a7f6e]">{d}</span></span>
              </li>))}
          </ol>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button onClick={() => void pedirInstalar()} className="pildora h-[52px] shrink-0 gap-2 whitespace-nowrap bg-azul px-6 text-[16px] font-semibold text-white hover:bg-noche"><Download className="h-5 w-5" />Instalar la app</button>
            <span className="max-w-[260px] text-[13px] leading-snug text-[#8a7f6e]">{esIOS ? 'En iPhone se abre como app; compartir desde WhatsApp funciona en Android.' : 'En Android con Chrome. En iPhone, como app desde Safari.'}</span>
          </div>
        </div>
        {/* El móvil, sobre un panel crema */}
        <div className="hidden justify-center rounded-[32px] bg-[#F6F0E6] px-6 py-10 ring-1 ring-[#EADFCE] md:flex"><Telefono /></div>
      </div>
    </section>
  )
}

// Móvil dibujado: chat con una foto de presupuesto y el menú Compartir con Precio Pagado resaltado
function Telefono() {
  return (
    <div className="relative mx-auto w-[250px] sm:w-[270px]" aria-hidden data-tema-fijo>
      <div className="rounded-[42px] bg-[#0b0f1c] p-2.5 shadow-[0_30px_60px_-24px_rgba(31,42,72,.45)]">
        <div className="relative h-[470px] overflow-hidden rounded-[34px] bg-[#e9e2d6]">
          <div className="flex items-center gap-2 bg-[#2a7a63] px-4 pb-3 pt-6 text-[13px] font-semibold text-white"><span className="h-7 w-7 rounded-full bg-white/30" />Taller Paco</div>
          <div className="space-y-2 p-3">
            <div className="max-w-[78%] rounded-[14px] rounded-tl-[4px] bg-white p-2 text-[12px] text-[#333] shadow-sm">Te paso el presupuesto 👇</div>
            <div className="w-[70%] rounded-[14px] rounded-tl-[4px] bg-white p-1.5 shadow-sm">
              <div className="space-y-1.5 rounded-[10px] bg-[#fffdf8] p-2.5">
                <div className="h-1.5 w-1/2 rounded bg-[#1F2A48]/70" />
                {[80, 64, 72, 58].map((w, i) => <div key={i} className="flex justify-between gap-2"><div className="h-1 rounded bg-[#cbbfa9]" style={{ width: `${w}%` }} /><div className="h-1 w-5 rounded bg-[#cbbfa9]" /></div>)}
                <div className="flex justify-between pt-1"><div className="h-1.5 w-8 rounded bg-[#1F2A48]/70" /><div className="h-1.5 w-10 rounded bg-[#D9622B]" /></div>
              </div>
            </div>
          </div>
          {/* Menú Compartir */}
          <div className="absolute inset-x-0 bottom-0 animate-[sube_5s_ease-in-out_infinite] rounded-t-[22px] bg-white px-4 pb-6 pt-3 shadow-[0_-10px_30px_rgba(0,0,0,.18)]">
            <div className="mx-auto h-1 w-10 rounded-full bg-[#ddd]" />
            <p className="mt-3 text-[12px] font-semibold text-[#555]">Compartir con</p>
            <div className="mt-3 grid grid-cols-4 gap-2 text-center text-[10px] text-[#444]">
              {['Gmail', 'Drive', 'Precio Pagado', 'Fotos'].map((n, i) => (
                <div key={n} className="flex flex-col items-center gap-1.5">
                  {i === 2 ? <span className="relative"><IconoApp className="h-11 w-11" /><span className="absolute -inset-1.5 animate-[pulso_2.5s_ease-out_infinite] rounded-[30%] ring-2 ring-melocoton" /></span> : <span className="h-11 w-11 rounded-[22%] bg-[#eee]" />}
                  <span className={cn('leading-tight', i === 2 && 'font-semibold text-[#1F2A48]')}>{n}</span>
                </div>))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
