// «Antes de irte»: cuando alguien va a cerrar la pestaña sin haber aportado, una última cosa útil en vez de un
// «¡no te vayas!». Sale de la impresora un ticket que te deja comprobar un precio en el momento:
// - En la página de un trabajo (o en un resultado), solo el precio: «¿Cuánto te han pedido?».
// - En el resto, una frase: «frenos 300 €». Si no se entiende, se abre el buscador completo con lo escrito.
// Con el veredicto, «¿Ya lo has pagado?» (subir la factura o que te lo recordemos).
// Sin molestar: solo en ordenador (el ratón sale por arriba), después de un rato en la web, nunca a quien ya ha
// subido una factura, nunca en subir, el panel o las páginas legales, y como mucho una vez a la semana.
// Para verlo sin esperar: ?salida en la dirección.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Search, ArrowRight } from 'lucide-react'
import { OPCIONES, analizar, entenderSeguro, precioEn, juzgar, leerEnlace, nombreSector, type Opcion, type Analisis } from '@/lib/comprobar'
import { abrirBuscador } from '@/lib/buscador'
import { misEnvios } from '@/lib/firebase'
import { analiticaActiva, decision } from '@/lib/analitica'
import { medir } from '@/lib/medir'
import { ir, rutaActual, url } from '@/lib/ruta'
import { eur } from '@/lib/datos'
import { cn } from '@/lib/utils'
import { YaPagado } from './YaPagado'
import { LED_FUENTE } from './Led'
import { Cuenta } from './Animados'

const CLAVE = 'pp-salida', SEMANA = 7 * 864e5, ESPERA = 15e3
const NUNCA = /^(subir|mis-facturas|mi-factura|insertar|boletin|baja|panel|aviso-legal|privacidad|cookies|ejemplo-factura)/
const ZIGZAG = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 14px 100%'
const FORZAR = typeof location !== 'undefined' && /[?&]salida\b/.test(location.search)

// El trabajo de la página en la que está (o del resultado abierto), con su precio si lo trae
function trabajoDeRuta(h: string): { op: Opcion; precio: number | null } | null {
  if (h.startsWith('c=')) return leerEnlace(h)
  const [s, k] = h === 'itv' ? ['talleres', 'itv'] : h.split('/')
  const op = k ? OPCIONES.find(o => o.sector === s && o.k === k) : null
  return op ? { op, precio: null } : null
}
const ultimaVez = () => { try { return +(localStorage.getItem(CLAVE) || 0) } catch { return Date.now() } }
const apuntarVez = () => { try { localStorage.setItem(CLAVE, String(Date.now())) } catch { /* sin almacenamiento */ } }

export function Salida() {
  const [abierto, setAbierto] = useState<{ op: Opcion; precio: number | null } | null | 'libre'>(null)
  const inicio = useRef(Date.now())
  useEffect(() => {
    if (FORZAR) { const t = setTimeout(() => setAbierto(trabajoDeRuta(rutaActual()) ?? 'libre'), 600); return () => clearTimeout(t) }
    if (typeof matchMedia === 'undefined' || !matchMedia('(pointer: fine) and (min-width: 900px)').matches) return
    const sale = (e: MouseEvent) => {
      if (e.relatedTarget || e.clientY > 8) return
      const h = rutaActual()
      if (Date.now() - inicio.current < ESPERA || NUNCA.test(h) || misEnvios().length || Date.now() - ultimaVez() < SEMANA) return
      if (analiticaActiva() && decision() === null) return            // el aviso de cookies aún está abierto
      if (document.querySelector('[role="dialog"]')) return              // ya hay otra cosa abierta
      apuntarVez()
      const t = trabajoDeRuta(h)
      setAbierto(t ?? 'libre'); medir('salida', { sector: t?.op.sector, k: t?.op.k, veredicto: 'visto' })
    }
    document.addEventListener('mouseout', sale)
    return () => document.removeEventListener('mouseout', sale)
  }, [])
  if (!abierto) return null
  return createPortal(<Ticket inicial={abierto === 'libre' ? null : abierto} cerrar={() => setAbierto(null)} />, document.body)
}

function Ticket({ inicial, cerrar: alCerrar }: { inicial: { op: Opcion; precio: number | null } | null; cerrar: () => void }) {
  const [op, setOp] = useState<Opcion | null>(inicial?.op ?? null)
  const [precio, setPrecio] = useState<number | null>(inicial?.precio ?? null)
  const [texto, setTexto] = useState(''), [aviso, setAviso] = useState(''), [saliendo, setSaliendo] = useState(false)
  const campo = useRef<HTMLInputElement>(null)
  const a: Analisis | null = op ? analizar(op) : null
  const v = a && precio ? juzgar(a, precio) : null
  const cerrar = (motivo = 'cerrar') => { medir('salida', { sector: op?.sector, k: op?.k, veredicto: motivo }); setSaliendo(true); setTimeout(alCerrar, 240) }
  useEffect(() => { const t = setTimeout(() => campo.current?.focus({ preventScroll: true }), 700); return () => clearTimeout(t) }, [])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })

  const comprobar = (e: React.FormEvent) => {
    e.preventDefault(); setAviso('')
    if (op) {
      const p = precioEn(texto) ?? parseFloat(texto.replace(/\./g, '').replace(',', '.'))
      if (!p || !isFinite(p)) { setAviso('Escribe el precio, por ejemplo 250.'); return }
      setPrecio(p); medir('salida', { sector: op.sector, k: op.k, veredicto: 'comprobado', conPrecio: true }); return
    }
    const q = texto.trim()
    if (q.length < 3) { setAviso('Escribe qué es y cuánto, por ejemplo «frenos 300 €».'); return }
    const r = entenderSeguro(q), p = precioEn(q)
    if (!r.op || !r.fuerte) { medir('salida', { veredicto: 'buscador' }); setSaliendo(true); setTimeout(() => { alCerrar(); abrirBuscador(q) }, 200); return }
    setOp(r.op); setPrecio(p); medir('salida', { sector: r.op.sector, k: r.op.k, veredicto: 'comprobado', conPrecio: !!p })
  }

  const tono = v?.tono === 'bien' ? 'bg-[#EEF5EF] text-[#1F4F36] dark:bg-[#7FB596]/15 dark:text-[#CFE8D8]' : v?.tono === 'info' ? 'bg-[#F6F0E6] text-azul dark:bg-white/10 dark:text-white' : 'bg-melocoton/25 text-[#8f4517] dark:bg-melocoton/15 dark:text-melocoton'
  const s = a?.s
  return (
    <div className={cn('fixed inset-0 z-[95] flex items-start justify-center overflow-y-auto bg-[#131a2e]/55 px-3 pt-[6vh] pb-6', saliendo ? 'pp-salida-fondo-sale' : 'pp-salida-fondo')} onClick={e => { if (e.target === e.currentTarget) cerrar() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="salida-t" className={cn('relative w-full max-w-[460px]', saliendo && 'pp-salida-sale')}>
        {/* La impresora */}
        <div className="relative z-10 flex h-14 items-center justify-between rounded-[18px] bg-azul px-5 shadow-[0_14px_30px_-14px_rgba(31,42,72,.6)]" data-tema-fijo>
          <span aria-hidden className="flex items-center gap-2 text-[12px] font-semibold text-white/70"><span className="pp-cmp-luz h-2 w-2 rounded-full" />Precio Pagado</span>
          <button type="button" onClick={() => cerrar()} aria-label="Cerrar" className="-mr-2 grid h-9 w-9 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
        </div>
        <div aria-hidden className="relative mx-4 -mt-2 h-2.5 rounded-b-[6px] bg-noche" />
        {/* El ticket */}
        <div className="relative mx-4 -mt-1 overflow-hidden px-2 pb-6">
          <div className="pp-salida-imprime" style={{ filter: 'drop-shadow(0 14px 22px rgba(31,42,72,.16))' }}>
            <div className="relative bg-white px-5 pb-10 pt-5 text-azul dark:bg-[#1b2133] dark:text-white" style={{ mask: ZIGZAG, WebkitMask: ZIGZAG }}>
              <p className="text-[13px] font-medium text-[#B9562B] dark:text-melocoton">Antes de irte</p>
              <h2 id="salida-t" className="mt-1 text-[22px] font-semibold leading-tight tracking-[-.01em]">
                {op && v ? 'Esto es lo que se paga' : op ? '¿Cuánto te han pedido?' : '¿Te van a cobrar algo pronto?'}
              </h2>
              {op && <p className="mt-2 inline-flex rounded-full bg-[#F6F0E6] px-3 py-1 text-[13px] font-medium dark:bg-white/10">{op.nombre} · {nombreSector(op.sector)}</p>}

              {!v && <form onSubmit={comprobar} noValidate className="mt-4">
                <p className="text-[14.5px] leading-snug text-[#5f594d] dark:text-white/70">
                  {op ? 'Escribe el precio y te decimos al momento si es lo normal, con lo que ha pagado la gente.' : 'Escribe qué es y cuánto, y te decimos al momento si es lo normal.'}
                </p>
                <div className="mt-3 flex gap-2">
                  <label htmlFor="salida-campo" className="sr-only">{op ? 'Precio' : 'Qué es y cuánto'}</label>
                  <div className="relative min-w-0 flex-1">
                    <input id="salida-campo" ref={campo} value={texto} onChange={e => { setTexto(e.target.value); setAviso('') }} inputMode={op ? 'decimal' : 'text'} autoComplete="off"
                      placeholder={op ? 'Por ejemplo, 250' : 'Frenos 300 €'}
                      className="h-12 w-full rounded-[14px] bg-[#FCF9F4] px-4 pr-9 text-[16px] outline-none ring-1 ring-[#E3D8C6] focus:ring-2 focus:ring-azul/40 dark:bg-white/5 dark:ring-white/15" />
                    {op && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[15px] text-[#8a7f6e]">€</span>}
                  </div>
                  <button className="pildora h-12 shrink-0 gap-2 bg-azul px-5 text-[15px] font-semibold text-white hover:bg-noche dark:bg-melocoton dark:text-azul"><Search className="h-4 w-4" />Comprobar</button>
                </div>
                {aviso && <p role="alert" className="mt-2 text-[13px] text-[#b4552a]">{aviso}</p>}
              </form>}

              {op && precio != null && a && <div className="pp-salida-veredicto mt-4">
                {s ? <>
                  <div className="flex items-end justify-between gap-3 border-b border-dashed border-[#DCCFBA] pb-3 dark:border-white/15">
                    <div><p className="text-[12.5px] text-[#8a7f6e]">Te piden</p><p className="text-[34px] leading-none" style={LED_FUENTE}><Cuenta v={Math.round(precio)} fmt={x => eur(x)} /></p></div>
                    <div className="text-right"><p className="text-[12.5px] text-[#8a7f6e]">Lo normal</p><p className="text-[34px] leading-none text-[#C9662F] dark:text-melocoton" style={LED_FUENTE}><Cuenta v={Math.round(s.med)} fmt={x => eur(x)} /></p></div>
                  </div>
                  {v && <div role="status" className={cn('mt-3 rounded-[14px] px-4 py-3 text-[14.5px] leading-snug', tono)}><b className="block">{v.titulo}</b>{v.texto}</div>}
                  <p className="mt-2 text-[12px] text-[#8a7f6e]">Con {s.n} precios reales{s.pagados ? `, ${s.pagados} pagados de verdad` : ''}.</p>
                </> : <p className="rounded-[14px] bg-[#F6F0E6] px-4 py-3 text-[14.5px] dark:bg-white/10">Aún no tenemos precios de esto. Si lo pagas, tu factura será la primera.</p>}
                <div className="mt-4"><YaPagado apilado a={a} precio={precio} alSubir={() => { medir('salida', { sector: op.sector, k: op.k, veredicto: 'subir' }); alCerrar() }} /></div>
                <a href={url(op.sector === 'talleres' && op.k === 'itv' ? 'itv' : `${op.sector}/${op.k}`)} onClick={e => { e.preventDefault(); alCerrar(); ir(op.sector === 'talleres' && op.k === 'itv' ? 'itv' : `${op.sector}/${op.k}`) }}
                  className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-azul underline-offset-4 hover:underline dark:text-white">Ver todos los precios <ArrowRight className="h-4 w-4" /></a>
              </div>}

              <button type="button" onClick={() => cerrar('no')} className="mt-5 block text-[13.5px] text-[#8a7f6e] underline-offset-4 hover:text-azul hover:underline dark:hover:text-white">No, gracias</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
