import { VolverFactura } from '@/components/pp/VolverFactura'
import { useEffect, useState } from 'react'
import { TRABAJOS, SECTORES } from '@/lib/datos'
import { provinciaDeSlug } from '@/lib/provincias'
import { Nav, Pie } from '@/components/pp/Marco'
import { Inicio } from '@/components/pp/Inicio'
import { Itv } from '@/components/pp/Itv'
import { Subir } from '@/components/pp/Subir'
import { PaginaSector } from '@/components/pp/PaginaSector'
import { FUENTES } from '@/lib/fuentes'
import { cargarPublicados } from '@/lib/publicados'
import { medir } from '@/lib/medir'
import { compartido, leerEnlace } from '@/lib/comprobar'
import { AvisoLegal, Privacidad, Cookies } from '@/components/pp/Legal'
import { MisFacturas } from '@/components/pp/MisFacturas'
import { EjemploFacturaReal } from '@/components/pp/Confianza'
import { LoQueViene } from '@/components/pp/LoQueViene'
import { Guias } from './components/pp/Guias'
import { IndiceEsNormal, PaginaEsNormal } from './components/pp/EsNormal'
import { Informe } from './components/pp/Informe'
import { preguntaDe } from './lib/esnormal'
import { CompararPresupuestos } from './components/pp/CompararPresupuestos'
import { BANCO_ACTIVO } from '@/lib/banco'
import { SEGUROS_ACTIVO } from '@/lib/datos'
const previa = typeof location !== 'undefined' && (location.protocol !== 'https:' || /claude|usercontent/.test(location.hostname))
import { MiFactura } from '@/components/pp/MiFactura'
import { Indice, BoletinEnlace } from '@/components/pp/Indice'
import { Baja } from '@/components/pp/Baja'
import { MapaPrecios } from '@/components/pp/MapaPrecios'
import { SeguroDental } from '@/components/pp/SeguroDental'
import { IndiceCalculadoras, PaginaCalculadora } from '@/components/pp/Calculadoras'
import { calculadoraDe } from '@/lib/calculadoras'
import { Compartido } from '@/components/pp/Compartido'
import { NoEncontrada } from '@/components/pp/NoEncontrada'
import { Buscador } from '@/components/pp/Buscador'
import { RecordatorioFactura } from '@/components/pp/YaPagado'
import { Salida } from '@/components/pp/Salida'
import { AvisoCookies } from '@/components/pp/AvisoCookies'
import { CalculadoraInsertada } from '@/components/pp/Insertada'
import { Reclamar } from '@/components/pp/Reclamar'
import { casoDe } from '@/lib/reclamar'
import { iniciarAnalitica, paginaVista } from '@/lib/analitica'
import { ListadoProvincias, PaginaProvincia } from '@/components/pp/Provincia'
import { TusSeguros } from '@/components/pp/TusSeguros'
import { Banco } from '@/components/pp/Banco'
import { InstruccionesApp, AvisoApp } from '@/components/pp/InstalarApp'
import { rutaActual, alCambiarRuta, conRutas, ir } from '@/lib/ruta'
import { ponerCabecera } from '@/lib/cabecera'

const LEGALES: Record<string, () => React.ReactElement> = { 'aviso-legal': AvisoLegal, privacidad: Privacidad, cookies: Cookies }

// Secciones de la portada con dirección propia (las antiguas páginas «Qué hacemos» y «Preguntas» ahora viven aquí)
// Baja hasta una sección de la portada. Las secciones de abajo se dibujan al acercarse (para ir rápido en equipos
// lentos), así que al principio su alto es una estimación: se corrige unas cuantas veces hasta quedar en su sitio.
function irASeccion(id: string) {
  const raiz = document.documentElement
  raiz.classList.add('sin-cv') // mientras se salta, todas las secciones con su alto real
  let n = 0, parar = false
  const cancelar = () => { parar = true }
  addEventListener('wheel', cancelar, { once: true, passive: true }); addEventListener('touchstart', cancelar, { once: true, passive: true })
  const paso = () => {
    const el = document.getElementById(id)
    if (!parar && el) {
      const margen = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
      if (Math.abs(el.getBoundingClientRect().top - margen) > 4) el.scrollIntoView({ behavior: 'instant' })
    }
    if (n++ < 12 && !parar) setTimeout(paso, 80)
    else { raiz.classList.remove('sin-cv'); removeEventListener('wheel', cancelar); removeEventListener('touchstart', cancelar) }
  }
  setTimeout(paso, 30)
}
const ANCLAS: Record<string, string> = { precios: 'sectores', explorar: 'sectores', sectores: 'sectores', 'como-funciona': 'como-funciona', 'que-hacemos': 'como-funciona', preguntas: 'preguntas' }

// ¿Es una página de sector o de trabajo que existe? (/dentistas, /dentistas/empaste)
function subValido(h: string) {
  const [sec, sub, mas] = h.split('/')
  if (mas !== undefined || !(sec === 'talleres' || FUENTES[sec])) return false
  return !sub || (sec === 'talleres' ? TRABAJOS.some(t => t.k === sub) : FUENTES[sec].items.some(i => i.k === sub))
}
// /precios-en, /precios-en/madrid y /precios-en/madrid/dentistas, solo con provincias y sectores reales
function provinciaValida(h: string) {
  const [a, slug, sector, mas] = h.split('/')
  return a === 'precios-en' && mas === undefined && (!slug || !!provinciaDeSlug(slug)) && (!sector || SECTORES.some(x => x.k === sector))
}

export default function App() {
  const [h, setH] = useState(rutaActual)
  // Precios publicados desde facturas de usuarios: al llegar, se vuelve a pintar todo con ellos
  const [datos, setDatos] = useState(0)
  // Calculadora dentro de otra web: sin menú, sin pie, sin aviso de cookies y sin contar visitas de la web
  const insertada = /^insertar\/calculadora\/[a-z-]+$/.test(h)
  useEffect(() => { cargarPublicados().then(n => { if (n) setDatos(n) }).catch(() => {}); if (!insertada) medir('visita') }, [])
  useEffect(() => { if (!insertada) medir('vista') }, [h])
  // Enlace a un resultado (#c=…) con la portada ya abierta: se abre sin recargar
  useEffect(() => { if (h.startsWith('c=')) setTimeout(() => dispatchEvent(new Event('pp-abrir')), 0) }, [h])
  // Onda al pulsar botones (como una gota): se crea en el punto donde se toca
  useEffect(() => {
    const f = (e: PointerEvent) => {
      const b = (e.target as HTMLElement).closest?.('.pildora, [role="tab"], [role="radio"], button[aria-label^="Cerrar"]') as HTMLElement | null
      if (!b || (b as HTMLButtonElement).disabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2
      const o = document.createElement('span'); o.className = 'onda'
      Object.assign(o.style, { width: `${d}px`, height: `${d}px`, left: `${e.clientX - r.left - d / 2}px`, top: `${e.clientY - r.top - d / 2}px` })
      b.appendChild(o); o.addEventListener('animationend', () => o.remove())
    }
    addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f)
  }, [])
  useEffect(() => alCambiarRuta(() => setH(rutaActual())), [])
  // Los enlaces internos (/subir, /talleres…) cambian de página sin recargar
  useEffect(() => {
    if (!conRutas) return
    const f = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a') as HTMLAnchorElement | null
      if (!a || a.target || location.pathname.startsWith('/insertar/') || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      const u = new URL(a.href, location.href)
      if (u.origin !== location.origin) return
      e.preventDefault()
      const p = decodeURIComponent(u.pathname).replace(/^\/+|\/+$/g, '')
      ir(p.startsWith('c/') ? 'c=' + p.slice(2) : p)
    }
    document.addEventListener('click', f); return () => document.removeEventListener('click', f)
  }, [])
  // Título, descripción y dirección canónica de cada página (lo que ve Google y lo que sale en la pestaña)
  // ¿Existe esta dirección? Si no, página 404 (y que Google no la indexe)
  const existeH = h === '' || h === 'comprobar' || h.startsWith('c=') || !!ANCLAS[h] || TRABAJOS.some(t => t.k === h) || subValido(h) || !!LEGALES[h] || ['mapa', 'seguro-dental', 'subir', 'banco', 'mis-facturas', 'lo-que-viene', 'guias', 'comparar-presupuestos', 'es-normal', 'informe-2026', 'calculadoras', 'reclamar'].includes(h) || (h.startsWith('calculadoras/') && !!calculadoraDe(h.slice(13))) || (h.startsWith('reclamar/') && !!casoDe(h.slice(9))) || (h.startsWith('es-normal/') && !!preguntaDe(h.slice(10))) || (h === 'ejemplo-factura' && previa) || /^(baja|mi-factura)\/[\w-]+$/.test(h) || h === 'indice' || /^indice\/\d{4}-\d{2}$/.test(h) || /^mapa\/[a-z_]+\/[a-z0-9_]+$/.test(h) || /^boletin\/(confirmar|baja)\/[\w.]+$/.test(h) || provinciaValida(h)
  useEffect(() => { if (!insertada) { ponerCabecera(h, existeH); paginaVista() } }, [h, existeH])
  useEffect(() => { if (!insertada) iniciarAnalitica() }, [])
  useEffect(() => {
    if (ANCLAS[h]) irASeccion(ANCLAS[h])
    // «Comprobar» lleva al buscador principal del inicio y lo deja listo para escribir
    if (LEGALES[h] || h === '' || h.startsWith('indice') || h.startsWith('boletin/') || h === 'mapa' || h === 'seguro-dental' || h === 'seguros' || h === 'banco' || h === 'lo-que-viene' || h === 'guias' || h === 'comparar-presupuestos' || h.startsWith('es-normal') || h === 'informe-2026' || h.startsWith('reclamar') || h.startsWith('calculadoras') || h.startsWith('precios-en')) scrollTo({ top: 0 })
    if (h === 'comprobar') setTimeout(() => { scrollTo({ top: 0, behavior: 'smooth' }); dispatchEvent(new Event('pp-comprobar')) }, 60)
  }, [h])
  // Enlace compartido de un resultado: se abre la portada con ese resultado
  const enlace = h.startsWith('c=') ? leerEnlace(h) : null
  if (enlace && compartido.v?.op !== enlace.op) compartido.v = enlace
  // Las páginas antiguas de cada trabajo de taller (/embrague) son ahora /talleres/embrague, como el resto de sectores
  const antiguaTaller = h !== 'itv' && TRABAJOS.some(t => t.k === h)
  useEffect(() => { if (antiguaTaller) ir(`talleres/${h}`, { arriba: false, reemplazar: true }) }, [antiguaTaller, h])
  // Páginas de sector: /dentistas y /dentistas/empaste (talleres incluido)
  const [sec, sub] = h.split('/')
  const esSector = !h.startsWith('c=') && subValido(h)
  if (insertada) return <div key={datos} className="contents"><CalculadoraInsertada slug={h.split('/')[2]} /></div>
  return (
    <div className="min-h-screen bg-suave">
      <Nav ruta={h} />
      <div key={datos} className="contents">
      {!SEGUROS_ACTIVO && (h === 'seguros' || h === 'seguro-dental' || h.startsWith('seguros/') || h.startsWith('c=seguros')) ? <LoQueViene destacar="seguros" /> : h === 'seguros' ? <TusSeguros /> : h === 'precios-en' ? <ListadoProvincias /> : h.startsWith('precios-en/') && existeH ? <PaginaProvincia key={h} slug={h.split('/')[1]} sector={h.split('/')[2]} /> : h === 'banco' ? (BANCO_ACTIVO ? <Banco /> : <LoQueViene destacar="banco" />) : h === 'lo-que-viene' ? <LoQueViene /> : h === 'guias' ? <Guias /> : h === 'es-normal' ? <IndiceEsNormal /> : h === 'informe-2026' ? <Informe /> : h === 'calculadoras' ? <IndiceCalculadoras /> : h === 'reclamar' || (h.startsWith('reclamar/') && existeH) ? <Reclamar key={h + location.search} caso={h.slice(9) || undefined} /> : h.startsWith('calculadoras/') && existeH ? <PaginaCalculadora key={h} slug={h.slice(13)} /> : h.startsWith('es-normal/') && existeH ? <PaginaEsNormal key={h} slug={h.slice(10)} /> : h === 'comparar-presupuestos' ? <CompararPresupuestos /> : h === 'mapa' || h.startsWith('mapa/') ? <MapaPrecios ruta={h} /> : h === 'seguro-dental' ? <SeguroDental /> : h === 'indice' || /^indice\/\d{4}-\d{2}$/.test(h) ? <Indice key={h} id={h.slice(7) || undefined} /> : /^boletin\/(confirmar|baja)\//.test(h) ? <BoletinEnlace key={h} accion={h.split('/')[1] as 'confirmar' | 'baja'} clave={h.split('/')[2]} /> : h.startsWith('baja/') ? <Baja key={h} id={h.slice(5)} /> : h === 'mis-facturas' ? <MisFacturas /> : h === 'ejemplo-factura' && previa ? <EjemploFacturaReal /> : h.startsWith('mi-factura/') ? <MiFactura key={h} id={h.slice(11)} /> : h === 'itv' ? <Itv /> : antiguaTaller ? <PaginaSector key="talleres" k="talleres" t={h} /> : h === 'subir' ? <Subir /> : esSector ? <PaginaSector key={sec} k={sec} t={sub || undefined} /> : LEGALES[h] ? (() => { const L = LEGALES[h]; return <L /> })() : existeH ? <Inicio /> : <NoEncontrada />}
      </div>
      <Pie />
      <VolverFactura ruta={h} />
      <Compartido />
      <InstruccionesApp />
      <Buscador />
      <RecordatorioFactura />
      <AvisoApp />
      <AvisoCookies />
      <Salida />
    </div>
  )
}
