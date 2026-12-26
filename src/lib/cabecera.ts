// Título, descripción y dirección canónica de cada página: lo que lee Google y lo que se ve en la pestaña.
import { SECTORES, TRABAJOS } from './datos'
import { leerEnlace, OPCIONES } from './comprobar'
import { conRutas, url } from './ruta'
import { cabeceraProvincia } from './provincias'

const MARCA = 'Precio Pagado'
const BASE = '¿Te han dado un presupuesto? Compáralo con lo que otras personas han pagado por lo mismo. Precios reales con su fuente.'
const FIJAS: Record<string, [string, string]> = {
  '': [`¿Te están cobrando de más? | ${MARCA}`, BASE],
  comprobar: [`Comprobar un presupuesto | ${MARCA}`, 'Escribe qué te van a hacer y cuánto te piden y te decimos si es buen precio, lo habitual o caro, comparado con lo que paga la gente.'],
  'lo-que-viene': [`Lo que viene: vota las próximas funciones | ${MARCA}`, 'Comisiones del banco, la luz, presupuestos en tu zona… Vota lo que quieres y lo construimos en ese orden.'],
  indice: [`Índice Precio Pagado: lo que se paga cada mes | ${MARCA}`, 'Cada mes, lo que de verdad cuesta lo que más se busca en España, qué sube, qué baja y el precio más llamativo, con facturas reales. Suscríbete gratis.'],
  'mis-facturas': [`Tus aportaciones | ${MARCA}`, 'Las facturas que has subido, en qué punto está cada una y a cuánta gente has ayudado.'],
  subir: [`Sube tu factura | ${MARCA}`, 'Sube tu factura y ayuda a que la siguiente persona sepa si le cobran de más. La leemos por ti y nunca publicamos tus datos.'],
  'como-funciona': [`Cómo funciona | ${MARCA}`, 'Juntamos lo que la gente paga de verdad, cada precio con su fuente, para que sepas si un presupuesto es normal antes de aceptarlo.'],
  'que-hacemos': [`Cómo funciona | ${MARCA}`, 'Juntamos lo que la gente paga de verdad en talleres, dentistas, veterinarios, reformas, fontanería, cerrajeros, mudanzas, funerarias, autoescuelas, calderas y peluquería canina, cada precio con su fuente.'],
  mapa: [`Mapa de precios: dónde se han subido más y lo que se paga cerca de ti | ${MARCA}`, 'Todos los precios de España contados por provincia, y lo normal en tu zona para talleres, dentistas, veterinarios y más. Cada zona junta precios de al menos 3 negocios y cada precio lleva su fuente.'],
  banco: [`¿Cuánto te cobra tu banco? Comisiones y cuentas sin comisiones | ${MARCA}`, 'Sube el Estado de comisiones que te manda tu banco cada enero y te decimos cuánto pagas, qué te puedes ahorrar y qué cuentas sin comisiones puedes abrir.'],
  seguros: [`Tus seguros, según tu vida: cuáles necesitas y cuánto pagar | ${MARCA}`, 'Cuéntanos cómo vives y lo que pagas: qué seguros te exige la ley, cuáles te protegen, cuáles te sobran y dónde pagas de más. Con fuentes y sin vender seguros.'],
  'seguro-dental': [`¿Te compensa un seguro dental? Calculadora | ${MARCA}`, 'Marca los tratamientos que vas a necesitar y compara lo que pagarías sin seguro con Línea Directa, DKV y Sanitas: cuota del año más el precio de cada tratamiento.'],
  preguntas: [`Preguntas y quién está detrás | ${MARCA}`, 'Quién hace Precio Pagado, de dónde salen los precios y qué pasa con tu factura.'],
  'aviso-legal': [`Aviso legal | ${MARCA}`, BASE], privacidad: [`Privacidad | ${MARCA}`, BASE], cookies: [`Cookies | ${MARCA}`, BASE],
}

function meta(sel: string, crear: () => HTMLElement, attr: string, valor: string) {
  let el = document.head.querySelector(sel) as HTMLElement | null
  if (!el) { el = crear(); document.head.appendChild(el) }
  el.setAttribute(attr, valor)
}

// Páginas que no deben salir en Google: las privadas (tu factura, darte de baja) y las que no existen
export function ponerCabecera(h: string, existe = true) {
  let [t, d] = FIJAS[h] ?? FIJAS['']
  const privada = !existe || /^(mi-factura|baja|boletin)\//.test(h) || h === 'mis-facturas'
  if (!existe) [t, d] = [`Página no encontrada | ${MARCA}`, BASE]
  let rb = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
  if (privada) { if (!rb) { rb = document.createElement('meta'); rb.name = 'robots'; document.head.appendChild(rb) } rb.content = 'noindex' } else rb?.remove()
  const sec = h === 'seguros' ? undefined : SECTORES.find(x => x.k === h), tr = TRABAJOS.find(x => x.k === h)
  if (sec) [t, d] = [`Precios de ${sec.nombre.toLowerCase()}: lo que paga la gente | ${MARCA}`, `Cuánto se paga de verdad en ${sec.nombre.toLowerCase()} (${sec.ejemplo.toLowerCase()}). Precios reales, cada uno con su fuente.`]
  if (tr) [t, d] = [`${tr.nombre}: cuánto se paga en el taller | ${MARCA}`, `Lo que paga la gente por ${tr.nombre.toLowerCase()} en talleres de España: precio habitual, rango y cada caso con su fuente.`]
  if (/^indice\/(\d{4})-(\d{2})$/.test(h)) { const [, a, m] = /^indice\/(\d{4})-(\d{2})$/.exec(h)!; const mes = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][+m - 1]; [t, d] = [`Índice Precio Pagado de ${mes} de ${a} | ${MARCA}`, `Lo que se pagó en ${mes} de ${a}: la cesta de precios, lo más buscado y el precio del mes, con facturas reales.`] }
  if (h.includes('/') && !h.startsWith('c=') && !h.startsWith('indice/') && !h.startsWith('precios-en')) {
    const [a, b] = h.split('/'), sc = SECTORES.find(x => x.k === a), op = OPCIONES.find(o => o.sector === a && o.k === b)
    if (sc && op) [t, d] = [`${op.nombre}: cuánto se paga | ${sc.nombre} | ${MARCA}`, `Lo que paga la gente por ${op.nombre.toLowerCase()}: precio habitual, rango y cada caso con su fuente.`]
  }
  if (h.startsWith('mapa/')) {
    const [, a, b] = h.split('/'), op = a === 'talleres' ? TRABAJOS.find(x => x.k === b) : OPCIONES.find(o => o.sector === a && o.k === b)
    if (op) [t, d] = [`${op.nombre} por zonas: mapa de precios | ${MARCA}`, `Cuánto se paga por ${op.nombre.toLowerCase()} en cada zona de España, comparado con lo normal. Cada zona junta precios de al menos 3 negocios.`]
  }
  const pv = h.startsWith('precios-en') ? cabeceraProvincia(h) : null
  if (pv) { [t, d] = [`${pv.t} | ${MARCA}`, pv.d]; if (!pv.indexar) { if (!rb) { rb = document.createElement('meta'); rb.name = 'robots'; document.head.appendChild(rb) } rb.content = 'noindex, follow' } }
  if (h.startsWith('c=')) { const e = leerEnlace(h); if (e) [t, d] = [`${e.op.nombre}: ¿es buen precio? | ${MARCA}`, `Comprueba si lo que te piden por ${e.op.nombre.toLowerCase()} es buen precio, lo habitual o caro.`] }
  document.title = t
  meta('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }), 'content', d)
  meta('meta[property="og:title"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:title'); return m }, 'content', t)
  meta('meta[property="og:description"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:description'); return m }, 'content', d)
  if (conRutas) {
    // Los resultados compartidos apuntan a la portada para Google (no son páginas distintas)
    // Las secciones de la portada (cómo funciona, preguntas, sectores) también apuntan a la portada
    const canon = 'https://preciopagado.es' + url(h.startsWith('c=') || ['comprobar', 'como-funciona', 'que-hacemos', 'preguntas', 'precios', 'sectores', 'explorar'].includes(h) ? '' : h)
    meta('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', canon)
    meta('meta[property="og:url"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:url'); return m }, 'content', canon)
  }
}
