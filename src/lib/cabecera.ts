// Título, descripción y dirección canónica de cada página: lo que lee Google y lo que se ve en la pestaña.
import { SECTORES, TRABAJOS, redondo } from './datos'
import { leerEnlace, OPCIONES } from './comprobar'
import { conRutas, url } from './ruta'
import { cabeceraProvincia } from './provincias'
import { fichas, resumenSector } from './catalogo'
import { guiaDe, tituloGuia } from './guias'
import { anoDatos, fichaDe, preguntaDe, veredicto } from './esnormal'
import { TITULO_INFORME, DESCRIPCION_INFORME } from './informe'
import { CABECERAS as CALC } from './calculadoras'
import { CABECERAS_MAS as CALC2 } from './calculadoras-mas'
import { casoDe } from './reclamar'

const MARCA = 'Precio Pagado'
const BASE = '¿Te han dado un presupuesto? Compáralo con lo que otras personas han pagado por lo mismo. Precios reales con su fuente.'
const FIJAS: Record<string, [string, string]> = {
  '': [`¿Cuánto cuesta de verdad? Lo que paga la gente | ${MARCA}`, BASE],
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
  'comparar-presupuestos': [`Comparar presupuestos: sube 2 o 3 y te decimos cuál conviene | ${MARCA}`, 'Sube varios presupuestos del mismo trabajo y los comparamos partida a partida con lo que paga la gente: cuál es más barato, qué incluye cada uno y qué preguntar. Gratis y sin publicar nada.'],
  reclamar: [`¿Te han cobrado de más? Cómo reclamar | ${MARCA}`, 'Taller sin presupuesto, factura más alta que el presupuesto, trabajos que no pediste o una reparación que vuelve a fallar: qué dice la norma, qué pedir y el escrito listo para mandar.'],
  'informe-2026': [`${TITULO_INFORME} | ${MARCA}`, DESCRIPCION_INFORME],
  'es-normal': [`¿Es normal lo que me han cobrado? Respuestas con precios reales | ${MARCA}`, 'Cerrajeros, fontaneros, talleres, dentistas, veterinarios… Lo que paga la gente, a partir de cuánto es caro, cuándo está justificado y qué hacer si te han cobrado de más.'],
  ...Object.fromEntries(Object.entries({ ...CALC, ...CALC2 }).map(([k, [t, d]]) => [k, [`${t} | ${MARCA}`, d]])),
  guias: [`Guías de precios: cuánto cuesta cada trabajo | ${MARCA}`, 'Cuánto cuesta cambiar el embrague, una endodoncia o esterilizar a tu perra según lo que paga la gente, qué entra en el precio y qué preguntar antes de aceptar.'],
  preguntas: [`Preguntas y quién está detrás | ${MARCA}`, 'Quién hace Precio Pagado, de dónde salen los precios y qué pasa con tu factura.'],
  'aviso-legal': [`Aviso legal | ${MARCA}`, BASE], privacidad: [`Privacidad | ${MARCA}`, BASE], cookies: [`Cookies | ${MARCA}`, BASE],
}

function meta(sel: string, crear: () => HTMLElement, attr: string, valor: string) {
  let el = document.head.querySelector(sel) as HTMLElement | null
  if (!el) { el = crear(); document.head.appendChild(el) }
  el.setAttribute(attr, valor)
}

const mil = (n: number) => redondo(n).toLocaleString('es-ES', { useGrouping: 'always', maximumFractionDigits: 4 } as Intl.NumberFormatOptions)
const entre = (lo: number, hi: number) => redondo(lo) === redondo(hi) ? `${mil(lo)} €` : `entre ${mil(lo)} y ${mil(hi)} €`
const TITULO_TALLER = Object.fromEntries(TRABAJOS.map(t => [t.k, t.titulo]))
// La marca solo si cabe: Google corta los títulos largos (y ya enseña el nombre de la web aparte)
const conMarca = (t: string) => t.length <= 48 ? `${t} | ${MARCA}` : t
// Frases de la descripción hasta donde quepan (Google enseña unos 155 caracteres)
const corta = (fr: string[]) => fr.reduce((a, x) => !a ? x : (a + ' ' + x).length <= 158 ? a + ' ' + x : a, '')

// Título, descripción, robots y dirección canónica de una ruta. Sin tocar la página: lo usan la web y el generador de HTML.
export function cabeceraDe(h: string, existe = true): { t: string; d: string; robots: string; canon: string } {
  let [t, d] = FIJAS[h] ?? FIJAS['']
  let robots = !existe || /^(mi-factura|baja|boletin)\//.test(h) || h === 'mis-facturas' ? 'noindex' : ''
  if (!existe) [t, d] = [`Página no encontrada | ${MARCA}`, BASE]
  const sec = h === 'seguros' ? undefined : SECTORES.find(x => x.k === h)
  if (sec) {
    const r = resumenSector(sec.k)
    ;[t, d] = [`Precios de ${sec.nombre.toLowerCase()}: lo que paga la gente | ${MARCA}`, r.total ? `${r.total} precios de ${r.trabajos} trabajos de ${sec.nombre.toLowerCase()} (${sec.ejemplo.toLowerCase()})${r.pagados ? `, ${r.pagados} pagados de verdad` : ''}. Lo habitual de cada uno y cada precio con su fuente.` : `Cuánto se paga de verdad en ${sec.nombre.toLowerCase()} (${sec.ejemplo.toLowerCase()}). Precios reales, cada uno con su fuente.`]
  }
  if (h === 'itv') [t, d] = [`${TITULO_TALLER.itv}: precio en cada comunidad | ${MARCA}`, 'La tarifa oficial de la ITV de un turismo en cada comunidad autónoma, gasolina y diésel, con la media de España y la fuente de cada precio.']
  // Las páginas antiguas de taller (/embrague) apuntan a la nueva (/talleres/embrague)
  const antigua = h !== 'itv' && TITULO_TALLER[h] ? `talleres/${h}` : ''
  if (/^indice\/(\d{4})-(\d{2})$/.test(h)) { const [, a, m] = /^indice\/(\d{4})-(\d{2})$/.exec(h)!; const mes = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][+m - 1]; [t, d] = [`Índice Precio Pagado de ${mes} de ${a} | ${MARCA}`, `Lo que se pagó en ${mes} de ${a}: la cesta de precios, lo más buscado y el precio del mes, con facturas reales.`] }
  if (h.startsWith('es-normal/')) {
    const e = preguntaDe(h.slice(10)), f = e && fichaDe(e)
    if (e && f) { const ano = anoDatos(f); [t, d] = [`${e.pregunta}${ano ? ` Precios de ${ano}` : ''} | ${MARCA}`, `${veredicto(f).respuesta} A partir de cuánto es caro, cuándo está justificado y qué hacer si te han cobrado de más.`] }
  }
  const ficha = antigua || (h.includes('/') && !h.startsWith('c=') && !h.startsWith('es-normal/') && !h.startsWith('indice/') && !h.startsWith('precios-en') && !h.startsWith('mapa/') ? h : '')
  if (ficha) {
    const [a, b] = ficha.split('/'), sc = SECTORES.find(x => x.k === a), op = OPCIONES.find(o => o.sector === a && o.k === b)
    if (sc && op) {
      const f = fichas(a).find(x => x.k === b), titulo = a === 'talleres' && TITULO_TALLER[b] ? TITULO_TALLER[b] : `${op.nombre}: cuánto cuesta y lo que paga la gente`
      // En Google, el precio ya en el título y en la primera frase: quien busca «cuánto cuesta…» ve la respuesta y entra a comparar
      const hora = f?.porHora ? ' la hora' : ''
      const cifra = !f ? '' : f.habitual ? (f.habitual.pocos ? `${entre(f.habitual.lo, f.habitual.hi)}${hora}` : `unos ${mil(f.habitual.med)} €${hora}`)
        : f.orientativo ? `${entre(f.orientativo.lo, f.orientativo.hi)}${hora}` : ''
      const datos = !f ? '' : f.habitual
        ? `La gente paga unos ${mil(f.habitual.med)} €${hora}${f.habitual.pocos ? ` (${entre(f.habitual.lo, f.habitual.hi)}, aún con pocos casos)` : redondo(f.habitual.lo) === redondo(f.habitual.hi) ? '' : ` (la mitad, ${entre(f.habitual.lo, f.habitual.hi)})`}`
        : f.orientativo ? `Orientativo: ${entre(f.orientativo.lo, f.orientativo.hi)}${hora}` : ''
      const fuente = !f ? 'Precios reales con su fuente' : `${f.total} ${f.total === 1 ? 'precio' : 'precios'} con su fuente${f.pagados >= 3 ? ` (${f.pagados} facturas reales)` : ''}`
      const g = guiaDe(a, b), sinGuia = titulo.replace(/: cuánto cuesta y lo que paga la gente$/, '')
      const largo = g ? (cifra ? `${g.titulo}: ${cifra}` : tituloGuia(g, f)) : cifra ? (sinGuia !== titulo ? `${sinGuia}: cuánto cuesta (${cifra})` : `${titulo}: ${cifra}`) : titulo
      // Si no cabe en lo que enseña Google (unos 62 caracteres), el nombre corto del trabajo para que el precio no se corte
      t = conMarca(largo.length <= 62 || !cifra ? largo : [`${op.nombre}: cuánto cuesta (${cifra})`, `${op.nombre}: ${cifra}`].find(x => x.length <= 62) || `${op.nombre}: ${cifra}`)
      d = corta([datos ? `${datos}, según ${fuente}.` : `${fuente}.`, g ? 'Qué entra en el precio y qué preguntar antes de pagar.' : 'Compara tu presupuesto gratis.'])
    }
  }
  if (h.startsWith('mapa/')) {
    const [, a, b] = h.split('/'), op = a === 'talleres' ? TRABAJOS.find(x => x.k === b) : OPCIONES.find(o => o.sector === a && o.k === b)
    if (op) [t, d] = [`${op.nombre} por zonas: mapa de precios | ${MARCA}`, `Cuánto se paga por ${op.nombre.toLowerCase()} en cada zona de España, comparado con lo normal. Cada zona junta precios de al menos 3 negocios.`]
  }
  const pv = h.startsWith('precios-en') ? cabeceraProvincia(h) : null
  if (pv) { [t, d] = [`${pv.t} | ${MARCA}`, pv.d]; if (!pv.indexar) robots = 'noindex, follow' }
  if (h.startsWith('reclamar/')) { const c = casoDe(h.slice(9)); if (c) [t, d] = [`${c.t} | ${MARCA}`, c.d] }
  if (h.startsWith('c=')) { const e = leerEnlace(h); if (e) [t, d] = [`${e.op.nombre}: ¿es buen precio? | ${MARCA}`, `Comprueba si lo que te piden por ${e.op.nombre.toLowerCase()} es buen precio, lo habitual o caro.`] }
  // Los resultados compartidos y las secciones de la portada apuntan a la portada para Google
  const canon = h.startsWith('c=') || ['comprobar', 'como-funciona', 'que-hacemos', 'preguntas', 'precios', 'sectores', 'explorar'].includes(h) ? '' : antigua || h
  return { t, d, robots, canon }
}

// Páginas que no deben salir en Google: las privadas (tu factura, darte de baja) y las que no existen
export function ponerCabecera(h: string, existe = true) {
  const { t, d, robots, canon } = cabeceraDe(h, existe)
  let rb = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
  if (robots) { if (!rb) { rb = document.createElement('meta'); rb.name = 'robots'; document.head.appendChild(rb) } rb.content = robots } else rb?.remove()
  document.title = t
  meta('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }), 'content', d)
  meta('meta[property="og:title"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:title'); return m }, 'content', t)
  meta('meta[property="og:description"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:description'); return m }, 'content', d)
  if (conRutas) {
    const u = 'https://preciopagado.es' + url(canon)
    meta('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', u)
    meta('meta[property="og:url"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:url'); return m }, 'content', u)
  }
}
