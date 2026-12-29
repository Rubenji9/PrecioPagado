// Calculadoras: coste del carnet de conducir, «¿me lo tienen que arreglar gratis?» (garantía legal) y
// «¿te compensa el seguro de mascota?». Aquí están las reglas, las cuentas y los textos (los usa la web y el HTML
// para Google de scripts/paginas.mts). Cada norma, con su fuente oficial; cada precio, de nuestros datos.
import { fichas, type Ficha } from './catalogo'
import { cuantil, eur, redondo, SEGUROS_ACTIVO } from './datos'
import { FUENTES, esReclamacion } from './fuentes'

export type Fuente = { t: string; u: string }
export type Pregunta = { p: string; r: string }
export const eurC = (v: number) => v.toLocaleString('es-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2, useGrouping: true }) + ' €'

export type Calc = { slug: string; t: string; d: string; sector: string; corto: string; grupo: 'Casa' | 'Dinero' | 'Coche' | 'Mascotas' }
export const CALCULADORAS: Calc[] = [
  { slug: 'factura-luz', t: '¿Cuánto debería pagar de luz?', d: 'Con tu potencia y tu consumo, lo que sale con el precio habitual y los impuestos de hoy.', sector: 'luz', corto: 'Factura de la luz', grupo: 'Casa' },
  { slug: 'fibra-movil', t: '¿Pagas de más en fibra y móvil?', d: 'Lo que pagas frente a lo que paga la gente por lo mismo.', sector: 'telecos', corto: 'Fibra y móvil', grupo: 'Casa' },
  { slug: 'garantia', t: '¿Me lo tienen que arreglar gratis?', d: 'Si tu compra o tu reparación sigue en garantía, a quién reclamar y qué decir.', sector: 'electrodomesticos', corto: 'Garantía', grupo: 'Casa' },
  { slug: 'reparar-o-comprar', t: '¿Lo reparo o compro uno nuevo?', d: 'Lavadora, frigorífico, lavavajillas, secadora u horno: lo que te sale cada año en cada caso.', sector: 'electrodomesticos', corto: 'Reparar o comprar', grupo: 'Casa' },
  { slug: 'financiar', t: '¿Cuánto pagas de verdad si lo financias?', d: 'La TAE real y lo que pagas de más por pagarlo a plazos.', sector: 'tramites', corto: 'Pagar a plazos', grupo: 'Dinero' },
  { slug: 'seguro-decesos', t: '¿Te compensa el seguro de decesos?', d: 'Lo que suman las cuotas frente a lo que cuesta un funeral.', sector: 'funerarias', corto: 'Seguro de decesos', grupo: 'Dinero' },
  { slug: 'carnet-de-conducir', t: '¿Cuánto me va a costar el carnet?', d: 'Matrícula, clases, exámenes y tasas de Tráfico, también si suspendes.', sector: 'autoescuelas', corto: 'Carnet de conducir', grupo: 'Coche' },
  { slug: 'coste-coche', t: '¿Cuánto te cuesta el coche al año?', d: 'Combustible, seguro, ITV y mantenimiento, con precios reales de taller.', sector: 'talleres', corto: 'El coche al año', grupo: 'Coche' },
  { slug: 'coste-mascota', t: '¿Cuánto cuesta tener un perro o un gato?', d: 'Comida, veterinario, peluquería y seguro, en un año.', sector: 'peluqueria_canina', corto: 'Perro o gato al año', grupo: 'Mascotas' },
  ...(SEGUROS_ACTIVO ? [{ slug: 'seguro-mascota', t: '¿Te compensa el seguro de tu mascota?', d: 'Lo que pagarías al veterinario en un año, con seguro y sin él.', sector: 'veterinarios', corto: 'Seguro de mascota', grupo: 'Mascotas' as const }] : []),
]
export const calculadoraDe = (slug: string) => CALCULADORAS.find(c => c.slug === slug)
// La calculadora que va con cada sector (en su página y al comprobar un precio)
const POR_SECTOR: Record<string, string> = { autoescuelas: 'carnet-de-conducir', veterinarios: 'seguro-mascota', electrodomesticos: 'reparar-o-comprar', electronica: 'garantia', luz: 'factura-luz', telecos: 'fibra-movil', talleres: 'coste-coche', funerarias: 'seguro-decesos', peluqueria_canina: 'coste-mascota', reformas: 'financiar', climatizacion: 'financiar', dentistas: 'financiar' }
export const calculadoraDeSector = (sector: string) => calculadoraDe(POR_SECTOR[sector] ?? '')

// Lo habitual de un trabajo: la mediana si hay bastantes precios, si no el centro de lo que hay
// Con «amplia», si aún hay pocos precios comparables, se usa todo lo publicado: tarifas de clínicas, hospitales
// universitarios, estudios y lo pagado (nunca con seguro, guías ni reclamaciones), y así se dice en el texto.
export function referencia(f?: Ficha, opciones: { amplia?: boolean } = {}) {
  if (!f) return null
  const h = f.habitual, o = f.orientativo
  const base = { n: f.total, ruta: `${f.sector}/${f.k}`, nombre: f.nombre, amplia: false }
  if (opciones.amplia && (!h || h.pocos)) {
    const v = (FUENTES[f.sector]?.datos ?? []).filter(x => x.t === f.k && x.p > 0 && AMPLIA.includes(x.g) && !esReclamacion(x.fu)).map(x => x.p)
    if (v.length >= 5) return { ...base, v: redondo(cuantil(v, 0.5)), lo: redondo(cuantil(v, 0.25)), hi: redondo(cuantil(v, 0.75)), pocos: false, amplia: true }
  }
  const v = h ? h.med : o ? (o.lo + o.hi) / 2 : null
  if (v == null) return null
  return { ...base, v: redondo(v), lo: redondo(h?.lo ?? o!.lo), hi: redondo(h?.hi ?? o!.hi), pocos: !h || h.pocos }
}
const AMPLIA = ['sin', 'pagado', 'docente', 'estudio']
export type Referencia = NonNullable<ReturnType<typeof referencia>>
const n4 = (v: number) => v.toLocaleString('es-ES', { maximumFractionDigits: v < 1 ? 4 : 2 })
const rango = (r: Referencia) => r.lo === r.hi ? eur(r.lo) : `${n4(r.lo)}–${eur(r.hi)}`
export const textoReferencia = (r: Referencia) => r.amplia ? `Suele costar ${eur(r.v)}; la mitad de las tarifas publicadas, entre ${n4(r.lo)} y ${eur(r.hi)}` : r.pocos ? `Referencias: ${rango(r)} (aún pocas)` : r.lo === r.hi ? `Lo habitual: ${eur(r.v)}` : `Lo habitual: ${eur(r.v)}. La mitad paga entre ${n4(r.lo)} y ${eur(r.hi)}`

// ─────────────────────────────── Carnet de conducir ───────────────────────────────
export const TASA_DGT = 94.05
export const FUENTES_CARNET: Fuente[] = [
  { t: 'Ministerio del Interior: tasas de Tráfico (tasa 2.1, 94,05 €)', u: 'https://www.interior.gob.es/opencms/en/servicios-al-ciudadano/tramites-y-gestiones/tasas/trafico/' },
  { t: 'DGT: cada tasa da derecho a dos convocatorias', u: 'https://sede.dgt.gob.es/es/permisos-de-conducir/examenes-y-pruebas/anulacion-de-citacion-a-examen/' },
  { t: 'Reglamento General de Conductores (BOE)', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-2009-9481' },
]
export const ESTUDIOS_CARNET: { p: number; t: string; fu: string; u: string }[] = [
  { p: 665, t: 'Media con 15 prácticas, aprobando a la primera (812 € con 20 y 1.482 € con 35)', fu: 'OCU, 2019, casi 400 autoescuelas', u: 'https://www.ocu.org/organizacion/prensa/notas-de-prensa/2019/preciosautoescuelas011019' },
  { p: 1150, t: 'Carnet completo, media (entre 1.000 y 1.300 €)', fu: 'Carwow, 2026', u: 'https://www.carwow.es/noticias/6776/comparativa-precios-carnet-2016-vs-2026' },
  { p: 1200, t: 'Más de 1.200 €; los packs «todo incluido» a menudo dejan fuera unos 100 € de tasas', fu: 'OCU, 2026', u: 'https://www.ocu.org/organizacion/prensa/notas-de-prensa/2026/autoescuelas150926' },
]
export function datosCarnet() {
  const fs = fichas('autoescuelas'), de = (k: string) => referencia(fs.find(f => f.k === k))
  return { matricula: de('matricula'), practica: de('practica'), presentacion: de('presentacion') }
}
export type EntradaCarnet = { m: number; c: number; n: number; p: number; st: number; sp: number; x: number }
export function carnetInicial(): EntradaCarnet {
  const d = datosCarnet()
  return { m: d.matricula?.v ?? 60, c: d.practica?.v ?? 33, n: 20, p: d.presentacion?.v ?? 38, st: 0, sp: 0, x: 2 }
}
// La tasa da dos convocatorias: si suspendes dos veces (en la misma prueba o en distintas) hay que pagar otra
export const tasasNecesarias = (suspensos: number) => 1 + Math.floor(Math.max(0, suspensos) / 2)
type Linea = { k: string; t: string; d: string; v: number }
export function calcularCarnet(e: EntradaCarnet): { lineas: Linea[]; total: number; tasas: number; clases: number; practicos: number; suspender: number } {
  const clases = e.n + e.sp * e.x, practicos = e.sp + 1, tasas = tasasNecesarias(e.st + e.sp)
  const lineas: Linea[] = [
    { k: 'm', t: 'Matrícula y teórico', d: 'Lo que cobra la autoescuela por apuntarte', v: e.m },
    { k: 'c', t: `${clases} clases prácticas`, d: `${clases} × ${eurC(e.c)}${e.sp && e.x ? ` (${e.sp * e.x} de repaso antes de repetir)` : ''}`, v: clases * e.c },
    { k: 'p', t: practicos === 1 ? 'Presentación al examen práctico' : `${practicos} presentaciones al práctico`, d: `${practicos} × ${eurC(e.p)}, lo que cobra la autoescuela por llevarte con su coche`, v: practicos * e.p },
    { k: 't', t: tasas === 1 ? 'Tasa de Tráfico (DGT)' : `${tasas} tasas de Tráfico (DGT)`, d: `${tasas} × ${eurC(TASA_DGT)}, precio oficial igual en toda España`, v: tasas * TASA_DGT },
  ]
  const total = lineas.reduce((a, l) => a + l.v, 0)
  const suspender: number = e.st + e.sp > 0 ? total - calcularCarnet({ ...e, st: 0, sp: 0 }).total : 0
  return { lineas, total, tasas, clases, practicos, suspender }
}
// Avisos si un precio que has puesto se sale de lo habitual
export function avisosCarnet(e: EntradaCarnet) {
  const d = datosCarnet(), out: string[] = []
  if (d.practica && !d.practica.pocos && e.c > d.practica.hi * 1.15) out.push(`La clase a ${eurC(e.c)} está por encima de lo habitual (${rango(d.practica)}). Pregunta cuánto dura cada clase: no todas las autoescuelas dan clases de la misma duración.`)
  if (d.matricula && e.m > d.matricula.hi * 1.15) out.push(`La matrícula a ${eurC(e.m)} está por encima de la mayoría (${rango(d.matricula)}). Pide por escrito qué incluye: teórico, material, test, gestiones…`)
  if (d.presentacion && e.p > d.presentacion.hi * 1.15) out.push(`Cobrar ${eurC(e.p)} por presentarte al práctico es más de lo que hemos visto (${rango(d.presentacion)}).`)
  return out
}
export const PREGUNTAS_CARNET: Pregunta[] = [
  { p: '¿Cuánto cuesta sacarse el carnet de coche?', r: `Depende sobre todo de cuántas clases prácticas necesites. Con la matrícula, las clases, la presentación al examen y la tasa de Tráfico (${eurC(TASA_DGT)}), el estudio de OCU de 2019 daba una media de 665 € con 15 prácticas, 812 € con 20 y 1.482 € con 35. En 2026, Carwow lo sitúa entre 1.000 y 1.300 €.` },
  { p: '¿Cuánto es la tasa de Tráfico del carnet?', r: `La tasa 2.1 de la DGT cuesta ${eurC(TASA_DGT)} y es igual en toda España. Da derecho a dos convocatorias de examen.` },
  { p: '¿Qué pasa si suspendo?', r: 'Cada tasa da dos convocatorias. Si suspendes dos veces, en la misma prueba o en pruebas distintas, tienes que pagar otra tasa. No presentarte a un examen también cuenta como convocatoria gastada. Además, la autoescuela suele cobrar otra vez la presentación al práctico y las clases de repaso.' },
  { p: '¿Cuánto tiempo vale el teórico aprobado?', r: 'La prueba aprobada vale dos años. Entre dos convocatorias del mismo expediente no pueden pasar más de seis meses, salvo enfermedad u otra causa justificada.' },
  { p: '¿Qué tengo que preguntar a la autoescuela?', r: 'Cuánto cuesta y cuánto dura cada clase, cuánto cobra por presentarte a cada examen práctico, qué incluye la matrícula y si los packs «todo incluido» incluyen las tasas de Tráfico y las clases o presentaciones si suspendes.' },
]

// ─────────────────────────────── Garantía ───────────────────────────────
export const FUENTES_GARANTIA: Fuente[] = [
  { t: 'Ministerio de Consumo: «Tu garantía, tus derechos»', u: 'https://www.dsca.gob.es/sites/default/files/Tu_garantia_tus_derechos.pdf' },
  { t: 'Tu Europa (administracion.gob.es): garantías legales', u: 'https://administracion.gob.es/pag_Home/Tu-espacio-europeo/derechos-obligaciones/ciudadanos/consumidores/compraventa/garantias' },
  { t: 'Ley General para la Defensa de los Consumidores (BOE, consolidada)', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555' },
  { t: 'Comunidad de Madrid: compras entre particulares y vicios ocultos', u: 'https://www.comunidad.madrid/consumo/garantia-proteccion-compras' },
  { t: 'Real Decreto 58/1988: reparación de aparatos de uso doméstico', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-1988-2809' },
  { t: 'Real Decreto 1457/1986: talleres de vehículos', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-1986-18896' },
]
export type EntradaGarantia = {
  caso: 'compra' | 'reparacion'
  quien: 'tienda' | 'particular'
  estado: 'nuevo' | 'usado'
  fecha: string // AAAA-MM-DD de la entrega
  pacto: 0 | 12 | 24 // segunda mano: plazo pactado por escrito (0 = no se pactó nada)
  uso: 'no' | 'si' | 'nose' // ¿el fallo es por un golpe, agua o mal uso?
  rep: 'casa' | 'coche'
  km: number // coche: km desde la reparación
}
export const garantiaInicial = (hoy: string): EntradaGarantia => ({ caso: 'compra', quien: 'tienda', estado: 'nuevo', fecha: haceMeses(hoy, 14), pacto: 0, uso: 'no', rep: 'casa', km: 0 })

const aFecha = (s: string) => { const [a, m, d] = s.split('-').map(Number); return new Date(Date.UTC(a, (m || 1) - 1, d || 1)) }
const deFecha = (d: Date) => d.toISOString().slice(0, 10)
export function sumarMeses(s: string, meses: number) {
  const d = aFecha(s), dia = d.getUTCDate()
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + meses)
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(dia, ultimo)); return deFecha(d)
}
export const haceMeses = (hoy: string, m: number) => sumarMeses(hoy, -m)
export const dias = (de: string, a: string) => Math.round((aFecha(a).getTime() - aFecha(de).getTime()) / 864e5)
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const fechaLarga = (s: string) => { const d = aFecha(s); return `${d.getUTCDate()} de ${MESES_L[d.getUTCMonth()]} de ${d.getUTCFullYear()}` }
const plural = (n: number, a: string, b: string) => `${n.toLocaleString('es-ES')} ${n === 1 ? a : b}`
export const duracion = (m: number) => m % 12 ? plural(m, 'mes', 'meses') : plural(m / 12, 'año', 'años')
export const tiempo = (d: number) => d >= 60 ? plural(Math.round(d / 30.44), 'mes', 'meses') : plural(d, 'día', 'días')

export type Veredicto = {
  nivel: 'gratis' | 'probar' | 'no' | 'ocultos' | 'uso'
  sello: string
  titulo: string
  texto: string
  fin?: string; presuncion?: string; meses?: number; mesesPresuncion?: number
  quedan?: number; quedanPresuncion?: number
  pasos: string[]
}
export function garantia(e: EntradaGarantia, hoy: string): Veredicto {
  const pasados = dias(e.fecha, hoy)
  if (pasados < 0) return { nivel: 'gratis', sello: 'Revisa la fecha', titulo: 'La fecha de entrega es posterior a hoy', texto: 'Pon el día en que te lo entregaron o te lo devolvieron reparado.', pasos: [] }

  if (e.caso === 'reparacion') {
    const fin = sumarMeses(e.fecha, 3), quedan = dias(hoy, fin), coche = e.rep === 'coche'
    const kmFuera = coche && e.km >= 2000
    const dentro = quedan >= 0 && !kmFuera
    const norma = coche ? 'los talleres de coches y motos garantizan cada reparación 3 meses o 2.000 km, lo que llegue antes (Real Decreto 1457/1986)' : 'los servicios técnicos de aparatos de casa garantizan cada reparación al menos 3 meses (Real Decreto 58/1988)'
    if (e.uso === 'si') return { nivel: 'uso', sello: 'No cubre', titulo: 'Si el fallo es por un golpe, agua o mal uso, la garantía de la reparación no lo cubre', texto: `Por ley, ${norma}, pero solo de lo que arreglaron, y deja de valer si lo manipula otro.`, fin, meses: 3, quedan, pasos: [] }
    if (!dentro) return { nivel: 'no', sello: 'Fuera de plazo', titulo: kmFuera ? 'Ya has pasado de los 2.000 km' : `La garantía de la reparación terminó el ${fechaLarga(fin)}`, texto: `Por ley, ${norma}. Si el aparato o el coche aún está dentro de su garantía de compra, reclama esa.`, fin, meses: 3, quedan, pasos: [] }
    return { nivel: 'gratis', sello: 'Gratis', titulo: 'Sí: si es el mismo fallo, te lo tienen que volver a arreglar sin cobrarte', texto: `Por ley, ${norma}. Incluye las piezas, la mano de obra y los gastos.${coche ? ` Llevas ${e.km.toLocaleString('es-ES')} km de 2.000.` : ''}`, fin, meses: 3, quedan,
      pasos: ['Vuelve al mismo taller o servicio técnico con la factura de la reparación.', 'Diles que es el mismo fallo y que está en el plazo de garantía de la reparación.', 'No lo lleves a otro sitio antes: si lo toca otro, pueden negarse.', 'Si no te lo arreglan, pide la hoja de reclamaciones.'] }
  }

  if (e.quien === 'particular') {
    const fin = sumarMeses(e.fecha, 6), quedan = dias(hoy, fin)
    if (quedan < 0) return { nivel: 'no', sello: 'Fuera de plazo', titulo: 'Entre particulares no hay garantía, y el plazo por vicios ocultos ya pasó', texto: `Al comprarle a otra persona no se aplica la ley de consumo, sino el Código Civil: el vendedor responde 6 meses de los defectos ocultos. Terminó el ${fechaLarga(fin)}.`, fin, meses: 6, quedan, pasos: [] }
    return { nivel: 'ocultos', sello: 'Vicios ocultos', titulo: 'No hay garantía, pero puedes reclamar si el defecto estaba oculto', texto: `Al comprarle a otra persona (Wallapop, Vinted, un conocido…) se aplica el Código Civil: durante 6 meses desde la entrega el vendedor responde de los defectos que ya tenía y no se veían. Te quedan ${tiempo(quedan)}.`, fin, meses: 6, quedan,
      pasos: ['Escribe al vendedor cuanto antes, por la app o por escrito, y guarda la conversación.', 'Explica el defecto y por qué no se podía ver al comprarlo (fotos, vídeo, informe de un técnico).', 'Si la compra fue por una plataforma con protección al comprador, abre la incidencia en la app dentro de su plazo.', 'Si el vendedor no responde, el plazo de 6 meses es para reclamar ante los tribunales.'] }
  }

  const desde2022 = e.fecha >= '2022-01-01', usado = e.estado === 'usado'
  const meses = usado ? (e.pacto ? Math.max(12, e.pacto) : desde2022 ? 36 : 24) : desde2022 ? 36 : 24
  const mesesPresuncion = Math.min(meses, desde2022 ? (usado ? 12 : 24) : 6)
  const fin = sumarMeses(e.fecha, meses), presuncion = sumarMeses(e.fecha, mesesPresuncion)
  const quedan = dias(hoy, fin), quedanPresuncion = dias(hoy, presuncion)
  const base = { fin, presuncion, meses, mesesPresuncion, quedan, quedanPresuncion }
  const pasos = ['Reclama a la tienda donde lo compraste (también si fue por internet), no al fabricante.', 'Lleva o envía el tique o la factura y explica el fallo. Pide la reparación o que te lo cambien.', 'No te pueden cobrar nada: ni piezas, ni mano de obra, ni el transporte.', 'Si no lo arreglan en un plazo razonable, o vuelve a fallar, puedes pedir una rebaja o que te devuelvan el dinero.', 'Si se niegan, pide la hoja de reclamaciones o reclama en la oficina de consumo de tu ayuntamiento o comunidad.']
  const plazo = `${duracion(meses)} de garantía${usado ? (e.pacto ? ', lo que pactaste' : '') : ''}`
  if (e.uso === 'si') return { ...base, nivel: 'uso', sello: 'No cubre', titulo: 'Un golpe, el agua o un mal uso no los cubre la garantía', texto: `La garantía legal cubre los fallos de funcionamiento y lo que no es como te lo vendieron, no los daños por un uso inadecuado. Si no estás seguro de qué lo causó, pide que lo revisen: tiene ${plazo}${quedan >= 0 ? ` y te quedan ${tiempo(quedan)}` : ''}.`, pasos: [] }
  if (quedan < 0) return { ...base, nivel: 'no', sello: 'Fuera de garantía', titulo: `La garantía legal terminó el ${fechaLarga(fin)}`, texto: `Tenía ${plazo}. Si el fabricante te dio una garantía comercial más larga, esa sí puede seguir: mira la documentación. Si ya estuvo en reparación, el plazo se paró esos días: súmalos.`, pasos: [] }
  if (quedanPresuncion >= 0) return { ...base, nivel: 'gratis', sello: 'Gratis', titulo: 'Sí, te lo tienen que arreglar o cambiar gratis', texto: `Tiene ${plazo} y te quedan ${tiempo(quedan)}. Además, en los primeros ${duracion(mesesPresuncion)} la ley da por hecho que el fallo venía de antes: si la tienda dice que lo has roto tú, le toca demostrarlo a ella.`, pasos }
  return { ...base, nivel: 'probar', sello: 'Gratis, si lo pruebas', titulo: 'Sigue en garantía, pero ahora te puede tocar demostrar que el fallo venía de antes', texto: `Tiene ${plazo} y te quedan ${tiempo(quedan)}. Pasado el ${fechaLarga(presuncion)}, si la tienda dice que el fallo es por el uso, tendrás que demostrar que ya existía al comprarlo, por ejemplo con un informe de un servicio técnico.`, pasos }
}
export function cartaGarantia(e: EntradaGarantia, que: string, fallo: string) {
  const cosa = que.trim() || '[el producto]', f = fallo.trim() || '[describe el fallo]'
  if (e.caso === 'reparacion') return `Hola:\n\nEl ${fechaLarga(e.fecha)} recogí ${cosa} después de vuestra reparación y ha vuelto a fallar: ${f}.\n\nEs el mismo fallo y está dentro de la garantía de la reparación (${e.rep === 'coche' ? '3 meses o 2.000 km, según el Real Decreto 1457/1986' : 'mínimo 3 meses, según el Real Decreto 58/1988'}). Os pido que lo volváis a reparar sin coste, incluidas piezas, mano de obra y desplazamiento.\n\nAdjunto la factura de la reparación.\n\nGracias.`
  return `Hola:\n\nOs compré ${cosa}, que me entregasteis el ${fechaLarga(e.fecha)}, y ha dejado de funcionar bien: ${f}.\n\nEstá dentro del plazo de garantía legal (artículo 120 de la Ley General para la Defensa de los Consumidores y Usuarios). Os pido que lo reparéis o lo sustituyáis sin ningún coste para mí, incluidos el transporte, la mano de obra y las piezas, como establece la ley.\n\nAdjunto el tique de compra. Quedo a la espera de vuestra respuesta.\n\nGracias.`
}
// Lo que cuesta arreglarlo si ya no está en garantía
export const PRODUCTOS_GARANTIA: { k: string; t: string; ficha: string }[] = [
  { k: 'lavadora', t: 'Lavadora', ficha: 'electrodomesticos/reparar_lavadora' },
  { k: 'frigorifico', t: 'Frigorífico', ficha: 'electrodomesticos/reparar_frigorifico' },
  { k: 'lavavajillas', t: 'Lavavajillas', ficha: 'electrodomesticos/reparar_lavavajillas' },
  { k: 'secadora', t: 'Secadora', ficha: 'electrodomesticos/reparar_secadora' },
  { k: 'horno', t: 'Horno o placa', ficha: 'electrodomesticos/reparar_horno' },
  { k: 'iphone', t: 'Pantalla de iPhone', ficha: 'electronica/pantalla_iphone' },
  { k: 'android', t: 'Pantalla de móvil Android', ficha: 'electronica/pantalla_android' },
  { k: 'bateria', t: 'Batería de iPhone', ficha: 'electronica/bateria_iphone' },
  { k: 'portatil', t: 'Pantalla de portátil', ficha: 'electronica/pantalla_portatil' },
]
export function precioArreglo(ficha: string) {
  const [s, k] = ficha.split('/')
  return referencia(fichas(s).find(f => f.k === k))
}
export const PREGUNTAS_GARANTIA: Pregunta[] = [
  { p: '¿Cuántos años de garantía tiene un producto nuevo?', r: 'Tres años desde la entrega, para lo comprado a partir del 1 de enero de 2022. Lo comprado antes tenía dos años, así que ya está todo fuera de la garantía legal.' },
  { p: '¿Y uno de segunda mano?', r: 'Si lo compras a una tienda o a un profesional, también tiene garantía: tres años, salvo que pactéis menos, y nunca menos de un año. Si se lo compras a otra persona, no hay garantía; puedes reclamar por vicios ocultos durante seis meses según el Código Civil.' },
  { p: '¿Quién tiene que demostrar que el fallo venía de fábrica?', r: 'En los dos primeros años (uno en segunda mano) la ley presume que el fallo ya existía al entregártelo: si la tienda dice lo contrario, lo tiene que demostrar ella. Después, te puede tocar probarlo a ti.' },
  { p: '¿A quién reclamo, a la tienda o al fabricante?', r: 'A la tienda que te lo vendió, también si compraste por internet. Solo si te resulta imposible o una carga excesiva puedes reclamar directamente al fabricante.' },
  { p: '¿Me pueden cobrar la reparación, el desplazamiento o el envío?', r: 'No. La reparación o la sustitución en garantía es gratis, incluidos el transporte, la mano de obra y las piezas. Mientras está en reparación el plazo se para, y después la tienda responde un año más del defecto que arregló.' },
  { p: '¿Cuánta garantía tiene una reparación?', r: 'Los servicios técnicos de aparatos de casa garantizan cada reparación al menos tres meses (Real Decreto 58/1988). Los talleres de coches, tres meses o 2.000 km, lo que llegue antes (Real Decreto 1457/1986).' },
]

// ─────────────────────────────── Seguro de mascota ───────────────────────────────
export const MERCADO_MASCOTA: { t: string; d: string; p: number; fu: string; u: string; pct?: number; limite?: number; copago?: number; rutina?: boolean }[] = [
  { t: 'Caser MIMAscota Plan Salud', d: 'Desde', p: 19.4, fu: 'Selectra, 2026', u: 'https://selectra.es/seguros/seguros-mascotas/baratos' },
  { t: 'Petplan Salud', d: 'Desde', p: 23.17, fu: 'Selectra, 2026', u: 'https://selectra.es/seguros/seguros-mascotas/baratos' },
  { t: 'Adeslas Completa', d: 'Desde; consultas, revisiones y vacunas incluidas', p: 24.74, fu: 'Selectra, 2026', u: 'https://selectra.es/seguros/seguros-mascotas/mejores', rutina: true },
  { t: 'Barkibu', d: 'Desde; devuelve el 80 %, hasta 3.000 € al año, vacunas y revisión anual incluidas', p: 33.49, fu: 'Selectra, agosto 2026', u: 'https://selectra.es/seguros/seguros-mascotas/precio-seguro-perro', pct: 80, limite: 3000, rutina: true },
  { t: 'Petplan', d: 'Perro de 5 años y 18 kg; devuelve el 100 %, hasta 3.100 € al año, 45 € de copago por enfermedad', p: 45, fu: 'Roams, 2026', u: 'https://roams.es/seguros/aseguradoras/petplan/', pct: 100, limite: 3100, copago: 45 },
  { t: 'Sanitas Mascotas', d: 'Devuelve el 80 %, hasta 2.500 € al año', p: 50.06, fu: 'Roams, 2026', u: 'https://roams.es/seguros/aseguradoras/sanitas/seguro-mascotas/', pct: 80, limite: 2500 },
]
export const RC_MASCOTA: { t: string; fu: string; u: string }[] = [
  { t: 'Responsabilidad civil para perros, desde 2,66 € al mes', fu: 'Selectra, agosto 2026', u: 'https://selectra.es/seguros/seguros-mascotas/precio-seguro-perro' },
  { t: 'La más barata para un perfil medio, 34,83 € al año', fu: 'Kelisto, julio 2026', u: 'https://www.kelisto.es/seguros-mascotas/mejor-compra/seguros-perros-mascotas' },
]
export const FUENTES_MASCOTA: Fuente[] = [
  { t: 'OCU: la obligación del seguro de perros está en suspenso hasta el reglamento', u: 'https://www.ocu.org/dinero/seguros/noticias/seguro-perros-obligatorio' },
  { t: 'Ley 7/2023 de bienestar animal (BOE)', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-7936' },
  { t: 'Selectra: tres años después, el reglamento sigue sin aprobarse', u: 'https://selectra.es/seguros/noticias/seguro-perro-2026-obligatorio-responsabilidad' },
]
// Lo que se puede marcar. «rutina» solo lo cubre el seguro si incluye revisiones y vacunas.
export const GASTOS_MASCOTA: { k: string; t: string; ficha: string; grupo: 'rutina' | 'problema'; n: number; unidad?: string }[] = [
  { k: 'revision', t: 'Consulta de revisión', ficha: 'consulta', grupo: 'rutina', n: 1 },
  { k: 'vacuna', t: 'Vacunas', ficha: 'vacuna', grupo: 'rutina', n: 2 },
  { k: 'consulta', t: 'Consultas por un problema', ficha: 'consulta', grupo: 'problema', n: 2 },
  { k: 'analitica', t: 'Análisis de sangre', ficha: 'analitica', grupo: 'problema', n: 1 },
  { k: 'radiografia', t: 'Radiografías', ficha: 'radiografia', grupo: 'problema', n: 0 },
  { k: 'ecografia', t: 'Ecografías', ficha: 'ecografia', grupo: 'problema', n: 0 },
  { k: 'urgencia', t: 'Urgencias', ficha: 'urgencia', grupo: 'problema', n: 0 },
  { k: 'hospital', t: 'Días de hospitalización', ficha: 'hospitalizacion', grupo: 'problema', n: 0, unidad: 'días' },
]
export function preciosMascota() {
  const fs = fichas('veterinarios')
  return Object.fromEntries(GASTOS_MASCOTA.map(g => [g.k, referencia(fs.find(f => f.k === g.ficha), { amplia: true })])) as Record<string, Referencia | null>
}
export type EntradaMascota = { esp: 'perro' | 'gato'; cuota: number; pct: number; copago: number; limite: number; rutina: boolean; problemas: number; grande: number; n: Record<string, number> }
export const mascotaInicial = (): EntradaMascota => ({ esp: 'perro', cuota: 25, pct: 80, copago: 0, limite: 3000, rutina: false, problemas: 1, grande: 0, n: Object.fromEntries(GASTOS_MASCOTA.map(g => [g.k, g.n])) })
export function calcularMascota(e: EntradaMascota) {
  const pr = preciosMascota()
  let rutina = 0, problema = 0
  for (const g of GASTOS_MASCOTA) { const v = (pr[g.k]?.v ?? 0) * (e.n[g.k] ?? 0); if (g.grupo === 'rutina') rutina += v; else problema += v }
  problema += e.grande
  const anual = e.cuota * 12, pct = e.pct / 100
  const copagos = problema > 0 ? e.copago * Math.max(1, e.problemas) : 0
  const devuelve = Math.min(e.limite, Math.max(0, problema * pct - copagos)) + (e.rutina ? rutina : 0)
  const sin = rutina + problema, con = anual + sin - devuelve
  // A partir de cuánto gasto en problemas (en un año) el seguro te devuelve más de lo que pagas
  const necesario = pct > 0 ? (anual - (e.rutina ? rutina : 0) + e.copago * Math.max(1, e.problemas)) / pct : Infinity
  const alcanzable = necesario <= 0 || necesario * pct - e.copago * Math.max(1, e.problemas) <= e.limite
  return { rutina, problema, anual, devuelve, sin, con, ahorro: sin - con, necesario: Math.max(0, necesario), alcanzable }
}
export const PREGUNTAS_MASCOTA: Pregunta[] = [
  { p: '¿Cuánto cuesta un seguro de salud para perros?', r: 'En los comparadores, los seguros veterinarios para perros empiezan en unos 20 € al mes. Para un perro de 5 años y 18 kg, Roams cita 45 € al mes en Petplan y 50 € en Sanitas. El precio sube con la edad, la raza y lo que cubra.' },
  { p: '¿Cuándo compensa?', r: 'Cuando en un año te gastas en el veterinario, en cosas que cubre, más de lo que pagas de cuota. Con 25 € al mes y un seguro que devuelve el 80 %, tendrías que gastar unos 375 € al año en problemas de salud para salir ganando. Su valor está en las facturas grandes e imprevistas.' },
  { p: '¿Qué no suelen cubrir?', r: 'Las enfermedades que ya tenía antes de contratar, lo que pase durante la carencia (suele ser de unos 15 días para accidentes y 30 para enfermedades) y, en muchos, la esterilización o la limpieza dental. Muchos tienen una edad máxima para contratar.' },
  { p: '¿Es obligatorio el seguro de responsabilidad civil para perros?', r: 'La Ley 7/2023 lo exige para todos los perros, pero no se aplica mientras no se apruebe el reglamento que fija sus condiciones, según OCU. Sí es obligatorio para los perros potencialmente peligrosos y, en algunas comunidades, para todos los perros. Es barato: desde unos 20–40 € al año.' },
]

// Textos para la cabecera de cada página
export const CABECERAS: Record<string, [string, string]> = {
  'calculadoras': ['Calculadoras con precios reales', 'La factura de la luz, la fibra, pagar a plazos, el carnet, el coche, tu perro, la garantía y los seguros: haz la cuenta antes de pagar, con precios reales y las normas oficiales.'],
  'calculadoras/carnet-de-conducir': ['¿Cuánto cuesta sacarse el carnet? Calculadora 2026', `Matrícula, clases prácticas, presentación al examen y tasa de Tráfico (${eurC(TASA_DGT)}), con precios reales de autoescuelas. Y lo que te cuesta cada suspenso.`],
  'calculadoras/garantia': ['¿Me lo tienen que arreglar gratis? Calculadora de garantía', 'Pon la fecha de compra y te decimos si sigue en garantía (3 años desde 2022), cuánto te queda, a quién reclamar y qué escribirle.'],
  'calculadoras/seguro-mascota': ['¿Te compensa el seguro de tu perro o gato? Calculadora', 'Marca lo que gastas en el veterinario en un año y compáralo con la cuota del seguro. Con precios reales de clínicas y de aseguradoras.'],
}
