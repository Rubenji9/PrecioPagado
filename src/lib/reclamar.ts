// «Te han cobrado de más: cómo reclamar». Qué dice la norma según el tipo de negocio y lo que ha pasado, qué pedir,
// los pasos y un escrito listo para copiar. Cada norma, con su fuente oficial. Es información general, no asesoramiento.
// Ojo: los precios son libres. Que algo sea caro no basta para reclamar la diferencia si te dijeron el precio antes y lo
// aceptaste; lo que sí se puede reclamar es no haber tenido presupuesto o información del precio, que te cobren más de
// lo presupuestado o algo que no pediste, que no te den factura desglosada o que te cobren lo que cubre la garantía.
import { eur } from './datos'
import { fechaLarga, type Fuente, type Pregunta } from './calculadoras'

export type Negocio = 'taller' | 'aparatos' | 'otro'
export type Motivo = 'sin_presupuesto' | 'supera' | 'no_pedido' | 'sin_desglose' | 'garantia' | 'caro'

export const NEGOCIOS: [Negocio, string][] = [['taller', 'Un taller (coche o moto)'], ['aparatos', 'Una reparación de electrodomésticos, caldera o aire'], ['otro', 'Otro servicio (fontanero, cerrajero, reforma, dentista, veterinario…)']]
export const MOTIVOS: [Motivo, string][] = [
  ['sin_presupuesto', 'No me dieron presupuesto ni me dijeron el precio'],
  ['supera', 'Me cobran más de lo que decía el presupuesto'],
  ['no_pedido', 'Me cobran trabajos que no pedí ni acepté'],
  ['sin_desglose', 'No me dan factura o no viene desglosada'],
  ['garantia', 'Me cobran por volver a arreglar lo mismo'],
  ['caro', 'Me dijeron el precio, pero me parece muy caro'],
]

// Qué negocio es cada sector de la web
export const negocioDe = (sector: string): Negocio => sector === 'talleres' ? 'taller' : ['electrodomesticos', 'climatizacion', 'electronica'].includes(sector) ? 'aparatos' : 'otro'

const RD_TALLER = 'el Real Decreto 1457/1986, que regula los talleres'
const RD_SAT = 'el Real Decreto 58/1988, sobre la reparación de aparatos de uso doméstico'
const LEY = 'la Ley General para la Defensa de los Consumidores y Usuarios'

export type Regla = { puedes: 'si' | 'depende' | 'poco'; titulo: string; normas: string[]; pide: string }

export function regla(n: Negocio, m: Motivo): Regla {
  if (m === 'sin_presupuesto') return n === 'taller'
    ? { puedes: 'si', titulo: 'Sí: el taller te tenía que dar un presupuesto por escrito', normas: ['Tienes derecho a un presupuesto escrito antes de cualquier reparación, salvo que firmes que renuncias a él. Vale como mínimo 12 días hábiles.', 'Si al reparar aparece otra avería, te la tienen que comunicar y la tienes que aceptar antes de que la hagan.', 'La factura tiene que detallar cada operación, las piezas y las horas, con su importe.'], pide: 'Una factura desglosada que justifique el importe y, si no lo justifica, la devolución de lo cobrado de más.' }
    : n === 'aparatos'
      ? { puedes: 'si', titulo: 'Sí: el servicio técnico te tenía que dar un presupuesto por escrito', normas: ['Tienes derecho a un presupuesto previo por escrito, salvo que renuncies a él. Vale como mínimo 30 días.', 'Los precios de la mano de obra y del desplazamiento tienen que estar expuestos, y lo que te cobren no puede pasar de ellos.', 'Si no aceptas el presupuesto, solo te pueden cobrar lo que cueste hacerlo, y solo si te lo dijeron antes.'], pide: 'Una factura desglosada que justifique el importe con las tarifas expuestas y, si no lo justifica, la devolución de lo cobrado de más.' }
      : { puedes: 'depende', titulo: 'Puedes reclamar: antes de contratar te tenían que decir el precio total', normas: ['Antes de contratar, el negocio tiene que informarte del precio total, con impuestos, o de cómo se calcula si no se puede saber antes.', 'Si no te informaron, pide que te justifiquen el importe. En algunos servicios tu comunidad obliga además a dar presupuesto: pregunta en la oficina de consumo.'], pide: 'Una factura desglosada que justifique el importe y, si no lo justifica, la devolución de lo cobrado de más.' }
  if (m === 'supera') return {
    puedes: 'si', titulo: 'Sí: lo que aceptaste es lo que te pueden cobrar',
    normas: [n === 'taller' ? 'El presupuesto que aceptas obliga al taller. Si al reparar aparece otra avería, te la tienen que comunicar y la tienes que aceptar antes de hacerla.'
      : n === 'aparatos' ? 'El presupuesto que aceptas obliga al servicio técnico durante su validez (al menos 30 días). Cualquier cambio te lo tienen que decir antes.'
        : 'El presupuesto que aceptas obliga a quien lo hizo. Si hacía falta algo más, te lo tenían que decir y lo tenías que aceptar antes.', 'Guarda el presupuesto firmado o el mensaje en el que te lo enviaron: es tu prueba.'],
    pide: 'Que te cobren lo presupuestado y te devuelvan la diferencia.',
  }
  if (m === 'no_pedido') return { puedes: 'si', titulo: 'Sí: no te pueden cobrar lo que no pediste', normas: [`${cap(LEY)} prohíbe exigir el pago de un servicio que no has pedido, y no contestar no cuenta como aceptarlo.`, n === 'taller' ? 'En un taller, cualquier trabajo que no esté en el presupuesto te lo tienen que comunicar y lo tienes que aceptar antes.' : 'Si hacía falta algo más, te lo tenían que decir y lo tenías que aceptar antes de hacerlo.'], pide: 'La devolución de lo que te cobraron por los trabajos que no pediste.' }
  if (m === 'sin_desglose') return {
    puedes: 'si', titulo: 'Sí: tienes derecho a una factura con el detalle',
    normas: [n === 'taller' ? 'La factura del taller tiene que detallar cada operación, las piezas y las horas de trabajo, con su importe, y la garantía.'
      : n === 'aparatos' ? 'El servicio técnico tiene que darte una factura con el detalle de lo que ha hecho, las piezas y la mano de obra.'
        : 'Tienes derecho a una factura o un justificante de lo que pagas. Pide que detalle cada concepto.', 'Sin desglose no puedes saber si te han cobrado de más: pídelo antes de nada.'],
    pide: 'Una factura con el detalle de cada concepto, las piezas y la mano de obra.',
  }
  if (m === 'garantia') return n === 'taller'
    ? { puedes: 'si', titulo: 'Sí, si es el mismo fallo y no han pasado 3 meses o 2.000 km', normas: ['Toda reparación de un taller tiene garantía de 3 meses o 2.000 km, lo que llegue antes (15 días en vehículos industriales).', 'La garantía incluye la mano de obra, las piezas, la grúa y los desplazamientos. Deja de valer si lo manipula otro taller.'], pide: 'Que vuelvan a arreglarlo sin cobrarte o que te devuelvan lo que pagaste por repetirlo.' }
    : n === 'aparatos'
      ? { puedes: 'si', titulo: 'Sí, si es el mismo fallo y no han pasado 3 meses', normas: ['Toda reparación de un aparato de uso doméstico tiene garantía de 3 meses, que incluye la mano de obra y las piezas.', 'Las piezas nuevas que te pusieron tienen además su propia garantía legal.'], pide: 'Que vuelvan a arreglarlo sin cobrarte o que te devuelvan lo que pagaste por repetirlo.' }
      : { puedes: 'depende', titulo: 'Depende del servicio: pregunta por la garantía', normas: ['Las piezas o productos nuevos que te instalaron tienen garantía legal de 3 años desde 2022.', 'Para la mano de obra, la garantía depende del tipo de servicio y de tu comunidad. Pregunta en la oficina de consumo.'], pide: 'Que vuelvan a arreglarlo sin cobrarte, como trabajo en garantía.' }
  return { puedes: 'poco', titulo: 'Si te dijeron el precio y lo aceptaste, que sea caro no basta para reclamar', normas: ['Los precios son libres: un negocio puede cobrar más que otros si te lo dice antes y lo aceptas.', 'Lo que sí puedes pedir es la factura desglosada y que te expliquen qué incluye. Si aparece algo que no aceptaste, eso sí se reclama.', 'Y cuéntalo: si subes tu factura, el siguiente sabrá lo que se paga.'], pide: 'Una factura desglosada y una explicación del precio.' }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

// La empresa tiene que contestar
export const PLAZO_RESPUESTA = 'La empresa tiene que contestarte como mucho en un mes. Las grandes empresas y las de luz, agua, gas o teléfono, en 15 días hábiles, y en 5 si es un cobro indebido.'

export type EntradaReclamar = { n: Negocio; m: Motivo; empresa: string; fecha: string; que: string; cobrado: number; presupuesto: number; hab: number }

export function pasos(e: EntradaReclamar): string[] {
  const r = regla(e.n, e.m)
  return [
    'Reúne lo que tengas: la factura, el presupuesto, el justificante del pago y los mensajes o fotos.',
    'Escríbeles con el texto de abajo, por correo o por su formulario, para que quede por escrito. También puedes pedir la hoja de reclamaciones en el local: están obligados a tenerla.',
    PLAZO_RESPUESTA,
    r.puedes === 'poco'
      ? 'Si en la factura aparece algo que no aceptaste, reclámalo en la oficina de consumo (OMIC) de tu ayuntamiento o de tu comunidad. Es gratis.'
      : 'Si no te contestan o no te convence, reclama en la oficina de consumo (OMIC) de tu ayuntamiento o de tu comunidad, con copia de todo. Es gratis. Si la empresa está adherida al arbitraje de consumo, puedes pedirlo: es gratis y lo que se decide obliga a las dos partes.',
  ]
}

const NORMA: Record<Negocio, Partial<Record<Motivo, string>>> = {
  taller: { sin_presupuesto: `Según ${RD_TALLER}, tenía derecho a un presupuesto por escrito antes de la reparación, y no me lo dieron ni firmé que renunciaba a él.`, supera: `Según ${RD_TALLER}, cualquier trabajo no incluido en el presupuesto me lo tenían que comunicar y lo tenía que aceptar antes.`, no_pedido: `Según ${LEY}, no se puede exigir el pago de un servicio no solicitado, y según ${RD_TALLER}, cualquier trabajo fuera del presupuesto requiere mi aceptación previa.`, sin_desglose: `Según ${RD_TALLER}, la factura tiene que detallar las operaciones, las piezas y las horas de trabajo con su importe.`, garantia: `Según ${RD_TALLER}, las reparaciones tienen una garantía de tres meses o 2.000 km que incluye mano de obra y piezas.` },
  aparatos: { sin_presupuesto: `Según ${RD_SAT}, tenía derecho a un presupuesto previo por escrito, y no me lo dieron ni renuncié a él.`, supera: `Según ${RD_SAT}, el presupuesto aceptado obliga durante su validez, y cualquier cambio me lo tenían que comunicar antes.`, no_pedido: `Según ${LEY}, no se puede exigir el pago de un servicio no solicitado.`, sin_desglose: `Según ${RD_SAT}, tengo derecho a una factura con el detalle de las operaciones, las piezas y la mano de obra.`, garantia: `Según ${RD_SAT}, las reparaciones tienen una garantía de tres meses que incluye mano de obra y piezas.` },
  otro: { sin_presupuesto: `Según ${LEY}, antes de contratar me tenían que informar del precio total, y no lo hicieron.`, supera: 'El presupuesto que acepté es el precio acordado; cualquier trabajo adicional me lo tenían que comunicar antes.', no_pedido: `Según ${LEY}, no se puede exigir el pago de un servicio no solicitado.`, sin_desglose: 'Como cliente, tengo derecho a una factura que detalle cada concepto.', garantia: 'Se trata del mismo fallo que ya me repararon.' },
}

export function carta(e: EntradaReclamar): string {
  const empresa = e.empresa.trim() || '[nombre de la empresa]', que = e.que.trim() || '[qué te hicieron]'
  const cuando = e.fecha ? `el ${fechaLarga(e.fecha)}` : 'el [fecha]'
  const cobrado = e.cobrado > 0 ? eur(e.cobrado) : '[importe] €'
  const hechos: Record<Motivo, string> = {
    sin_presupuesto: `${cap(cuando)} me cobraron ${cobrado} por ${que} sin haberme dado antes un presupuesto ni informado del precio.`,
    supera: `${cap(cuando)} me cobraron ${cobrado} por ${que}, cuando el presupuesto que acepté era de ${e.presupuesto > 0 ? eur(e.presupuesto) : '[importe del presupuesto] €'}.`,
    no_pedido: `${cap(cuando)} me cobraron ${cobrado} por ${que}, que incluye trabajos que no pedí ni acepté: [di cuáles].`,
    sin_desglose: `${cap(cuando)} me cobraron ${cobrado} por ${que} y no me han dado una factura con el detalle de lo cobrado.`,
    garantia: `${cap(cuando)} me cobraron ${cobrado} por volver a reparar ${que}, que ya me habían reparado el [fecha de la primera reparación] y ha vuelto a fallar por lo mismo.`,
    caro: `${cap(cuando)} me cobraron ${cobrado} por ${que}.`,
  }
  const habitual = e.hab > 0 ? ` Por este trabajo se paga normalmente unos ${eur(e.hab)}, según los precios publicados en preciopagado.es.` : ''
  const peticion: Record<Motivo, string> = {
    sin_presupuesto: `Les pido una factura desglosada que justifique el importe y, si no lo justifica, la devolución de lo cobrado de más${e.hab > 0 && e.cobrado > e.hab ? ` (${eur(Math.round(e.cobrado - e.hab))} respecto a lo habitual)` : ''}.`,
    supera: `Les pido que me cobren lo presupuestado y me devuelvan la diferencia${e.presupuesto > 0 && e.cobrado > e.presupuesto ? `, ${eur(Math.round((e.cobrado - e.presupuesto) * 100) / 100)}` : ''}.`,
    no_pedido: 'Les pido la devolución de lo que me cobraron por esos trabajos.',
    sin_desglose: 'Les pido una factura con el detalle de cada concepto, las piezas y la mano de obra.',
    garantia: 'Les pido que lo reparen sin coste, como trabajo en garantía, o que me devuelvan lo que pagué por repetirlo.',
    caro: 'Les pido una factura desglosada y que me expliquen qué incluye el precio.',
  }
  const norma = NORMA[e.n][e.m]
  return [
    `A la atención de ${empresa}:`,
    hechos[e.m] + (e.m === 'caro' || e.m === 'sin_presupuesto' ? habitual : ''),
    norma,
    peticion[e.m],
    (e.m === 'caro' ? 'Quedo a la espera de su respuesta por escrito.' : 'Les ruego que me contesten por escrito. Si no recibo respuesta en el plazo legal, presentaré una reclamación ante los servicios de consumo.') + ' Adjunto copia de la factura' + (e.m === 'supera' ? ' y del presupuesto' : '') + '.',
    'Atentamente,\n[Tu nombre y un teléfono o email de contacto]',
  ].filter(Boolean).join('\n\n')
}

export const FUENTES_RECLAMAR: Fuente[] = [
  { t: 'Real Decreto 1457/1986: talleres de reparación de vehículos (BOE)', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-1986-18896' },
  { t: 'Comunidad de Madrid: talleres, presupuesto de 12 días y garantía de 3 meses o 2.000 km', u: 'https://www.comunidad.madrid/consumo/talleres-mecanicos-reparaciones-garantias' },
  { t: 'Real Decreto 58/1988: reparación de aparatos de uso doméstico (BOE)', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-1988-2809' },
  { t: 'Ayuntamiento de Madrid: tus derechos ante los servicios de asistencia técnica', u: 'https://www.madrid.es/UnidadesDescentralizadas/Consumo/Publicaciones/TemasInter%C3%A9s/Servicios/Aparatos%20de%20Uso%20Dom%C3%A9stico.pdf' },
  { t: 'Ley General para la Defensa de los Consumidores y Usuarios (BOE): información del precio, servicios no solicitados y plazo de respuesta', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555' },
  { t: 'Comunidad de Madrid: la Ley 10/2025 y los 15 días hábiles para responder', u: 'https://www.comunidad.madrid/consumo/entra-vigor-nueva-ley-atencion-cliente' },
  { t: 'Real Decreto 713/2024: Sistema Arbitral de Consumo (BOE)', u: 'https://www.boe.es/eli/es/rd/2024/07/23/713' },
  { t: 'OCU: cómo reclamar con la hoja de reclamaciones', u: 'https://www.ocu.org/consumo-familia/derechos-consumidor/consejos/reclamar-usando-hojas-reclamaciones' },
]

export const PREGUNTAS_RECLAMAR: Pregunta[] = [
  { p: '¿Cómo funciona el asistente?', r: 'Le cuentas con tus palabras qué ha pasado: quién te lo cobró, qué te hicieron y cuánto. Te pregunta solo lo que falta, te dice qué dice la norma en tu caso, lo compara con lo que paga la gente por lo mismo y te deja el escrito listo. No guardamos lo que escribes.' },
  { p: '¿Puedo reclamar porque algo me parece caro?', r: 'Si te dijeron el precio antes y lo aceptaste, normalmente no: los precios son libres. Sí puedes reclamar si no te dieron presupuesto o información del precio, si te cobran más de lo presupuestado, si te cobran algo que no pediste, si no te dan factura desglosada o si te cobran lo que cubre la garantía.' },
  { p: '¿Un taller tiene que darme presupuesto?', r: 'Sí. Tienes derecho a un presupuesto por escrito antes de la reparación, que vale al menos 12 días hábiles, salvo que firmes que renuncias a él. Si aparece otra avería, te la tienen que comunicar y la tienes que aceptar antes.' },
  { p: '¿Cuánto tiempo tiene la empresa para contestar?', r: 'Como mucho un mes. Las grandes empresas y las de luz, agua, gas o teléfono tienen 15 días hábiles, y 5 si se trata de un cobro indebido (Ley 10/2025).' },
  { p: '¿Dónde reclamo si no me hacen caso?', r: 'En la oficina municipal de información al consumidor (OMIC) de tu ayuntamiento o en el servicio de consumo de tu comunidad, con copia de la factura, el presupuesto y lo que hayas escrito. Es gratis. Si la empresa está adherida al arbitraje de consumo, también puedes pedirlo: es gratis y lo que se decide obliga a las dos partes.' },
  { p: '¿Me pueden negar la hoja de reclamaciones?', r: 'No. Los negocios que atienden al público tienen que tenerlas y dártelas si las pides; no tenerlas o negarlas es una infracción. Cada comunidad tiene su modelo y muchas permiten hacerlo por internet.' },
]

// ─────────────── Dónde reclamar en cada comunidad ───────────────
// directo: página oficial para presentar la reclamación (por internet o con su formulario).
// Si no, la ficha del Ministerio de Consumo de esa comunidad, con su web, teléfono y correo.
const MIN = 'https://www.dsca.gob.es/es/consumo/'
export const ORGANISMOS: Record<string, { u: string; directo: boolean }> = {
  '01': { u: 'https://juntadeandalucia.es/temas/vivienda-consumo/consumo/reclamaciones.html', directo: true },
  '02': { u: 'https://www.aragon.es/-/consumo-aragon', directo: false },
  '03': { u: 'https://consumoastur.asturias.es/', directo: false },
  '04': { u: MIN + 'servicios-auton-micos-de-consumo-en-las-islas-baleares', directo: false },
  '05': { u: 'https://sede.gobiernodecanarias.org/sede/tramites/6488', directo: true },
  '06': { u: 'https://comercioyconsumodecantabria.es/', directo: false },
  '07': { u: 'https://www.tramitacastillayleon.jcyl.es/web/jcyl/AdministracionElectronica/es/Plantilla100Detalle/1251181050732/Tramite/1285034647013/Tramite', directo: true },
  '08': { u: 'https://consumo.castillalamancha.es/', directo: false },
  '09': { u: 'https://tramits.gencat.cat/es/tramits/tramits-temes/Queixa-reclamacio-i-denuncia-de-consum', directo: true },
  '10': { u: MIN + 'servicios-auton-micos-de-consumo-en-la-comunidad-valenciana', directo: false },
  '11': { u: 'https://www.juntaex.es/es/w/5835', directo: true },
  '12': { u: MIN + 'servicios-auton-micos-de-consumo-en-galicia', directo: false },
  '13': { u: 'https://www.comunidad.madrid/servicios/consumo/presentar-reclamacion-consumo', directo: true },
  '14': { u: MIN + 'servicios-auton-micos-de-consumo-en-murcia', directo: false },
  '15': { u: MIN + 'servicios-auton-micos-de-consumo-en-navarra', directo: false },
  '16': { u: 'https://www.euskadi.eus/rgpd/0003701/web01-tramite/es/', directo: true },
  '17': { u: MIN + 'servicios-auton-micos-de-consumo-en-la-rioja', directo: false },
  '18': { u: MIN + 'organismos-autonomicos-consumo/servicios-autonomicos-consumo-ceuta', directo: false },
  '19': { u: MIN + 'servicios-auton-micos-de-consumo-en-melilla', directo: false },
}

// Para mandar el escrito desde el correo del móvil o del ordenador
export const asuntoCarta = (e: EntradaReclamar) => `Reclamación${e.que.trim() ? `: ${e.que.trim()}` : ''}${e.fecha ? ` (${fechaLarga(e.fecha)})` : ''}`
export const mailtoCarta = (e: EntradaReclamar) => `mailto:?subject=${encodeURIComponent(asuntoCarta(e))}&body=${encodeURIComponent(carta(e))}`

// ─────────────── Casos frecuentes (cada uno con su página) ───────────────
// video: lo que sale en pantalla en la serie «¿Puedes reclamar?» (gancho de 9 palabras como mucho, puntos de 40 letras)
export type Caso = { slug: string; n: Negocio; m: Motivo; sector?: string; k?: string; h1: string; t: string; d: string; intro: string; consejos: string[]; ejemplo: string; video: { gancho: string; base: string; dice: string[]; pide: string[] } }
export const CASOS: Caso[] = [
  { slug: 'taller-sin-presupuesto', n: 'taller', m: 'sin_presupuesto', sector: 'talleres',
    h1: 'El taller no me dio presupuesto y la factura es muy alta', t: 'Taller sin presupuesto: cómo reclamar la factura', d: 'Si el taller reparó sin darte presupuesto por escrito, tienes derecho a reclamar. Qué dice el Real Decreto 1457/1986, qué pedir y el escrito listo para mandar.',
    intro: 'Antes de tocar el coche, el taller tiene que darte un presupuesto por escrito, salvo que firmes que renuncias a él. Si no te lo dio y la factura te ha sorprendido, puedes pedir que te justifiquen el importe y reclamar lo que no esté justificado.',
    consejos: ['Mira si firmaste algo al dejar el coche: una hoja de recepción con «renuncio al presupuesto» cambia las cosas.', 'Pide la factura desglosada: operaciones, piezas y horas, cada una con su importe.', 'Compara las horas y las piezas con lo que cobran otros talleres por el mismo trabajo.'], ejemplo: 'Llevé el coche por un ruido y me cobraron 1.400 € por el embrague sin darme presupuesto', video: {gancho: "¿El taller no te dio *presupuesto*?", base: "Real Decreto 1457/1986", dice: ["Presupuesto por escrito, antes", "Salvo que firmes que renuncias", "Factura con piezas y horas"], pide: ["Factura desglosada", "Que justifiquen el importe", "Devolución de lo de más"]} },
  { slug: 'taller-factura-mas-cara-que-presupuesto', n: 'taller', m: 'supera', sector: 'talleres',
    h1: 'La factura del taller es más cara que el presupuesto', t: 'Factura del taller más cara que el presupuesto: qué hacer', d: 'El presupuesto aceptado obliga al taller. Si aparece otra avería, te la tienen que comunicar y la tienes que aceptar antes. Cómo reclamar la diferencia, con el escrito listo.',
    intro: 'El presupuesto que aceptas es lo que te pueden cobrar. Si al desmontar aparece otra avería, el taller te la tiene que comunicar y tú la tienes que aceptar antes de que la hagan. Si no fue así, puedes pedir que te cobren lo presupuestado.',
    consejos: ['Ten a mano el presupuesto firmado o el mensaje en el que te lo enviaron.', 'Si te llamaron para algo más, apunta cuándo y qué te dijeron: si no lo aceptaste, no te lo pueden cobrar.', 'Si necesitas el coche, págalo y reclama después por escrito.'], ejemplo: 'El presupuesto de los frenos era de 280 € y en la factura me han cobrado 410 €', video: {gancho: "¿La factura, más cara que el *presupuesto*?", base: "Real Decreto 1457/1986", dice: ["El presupuesto aceptado obliga", "Lo nuevo te lo tienen que decir", "Y tú aceptarlo antes"], pide: ["Que cobren lo presupuestado", "Que devuelvan la diferencia", "Todo por escrito"]} },
  { slug: 'taller-trabajos-no-autorizados', n: 'taller', m: 'no_pedido', sector: 'talleres',
    h1: 'El taller me cobra trabajos que no autoricé', t: 'Taller que cobra trabajos no autorizados: cómo reclamar', d: 'No te pueden cobrar lo que no pediste ni aceptaste. Qué dice la ley, cómo pedir la devolución y el escrito listo para mandar.',
    intro: 'Un taller no puede cobrarte trabajos que no estaban en el presupuesto y que no aceptaste antes, y no contestar a un mensaje no cuenta como aceptarlos. Puedes pedir que te devuelvan lo que te cobraron por ellos.',
    consejos: ['Señala en la factura cada trabajo que no pediste.', 'Pide las piezas que te cambiaron: el taller te las tiene que enseñar y dar, salvo que digas que no las quieres.', 'Reclama por escrito y guarda una copia con la fecha.'], ejemplo: 'Fui a cambiar el aceite y me han cobrado también las pastillas de freno, que no pedí', video: {gancho: "¿Te cobran trabajos que *no pediste*?", base: "Ley de Consumidores", dice: ["No pueden cobrar lo no pedido", "No contestar no es aceptar", "Lo nuevo se acepta antes"], pide: ["Devolución de esos trabajos", "Las piezas que te cambiaron", "Respuesta por escrito"]} },
  { slug: 'taller-reparacion-vuelve-a-fallar', n: 'taller', m: 'garantia', sector: 'talleres',
    h1: 'Me arreglaron el coche y ha vuelto a fallar lo mismo', t: 'Garantía de la reparación del taller: 3 meses o 2.000 km', d: 'Toda reparación de taller tiene garantía de 3 meses o 2.000 km, con mano de obra, piezas y grúa. Cómo reclamar que te lo arreglen gratis, con el escrito listo.',
    intro: 'Toda reparación de un taller tiene garantía de 3 meses o 2.000 km, lo que llegue antes. Si vuelve a fallar lo mismo dentro de ese plazo, te lo tienen que volver a arreglar sin cobrarte, incluidas las piezas, la mano de obra y la grúa.',
    consejos: ['Mira la fecha de la factura y los kilómetros que has hecho desde entonces.', 'Llévalo al mismo taller: si lo toca otro, la garantía deja de valer.', 'Las piezas nuevas tienen además su propia garantía legal, más larga.'], ejemplo: 'Me cambiaron el embrague hace dos meses y ha vuelto a fallar lo mismo', video: {gancho: "¿Te arreglaron el coche y *vuelve a fallar*?", base: "Real Decreto 1457/1986", dice: ["3 meses o 2.000 km", "Mano de obra, piezas y grúa", "Vuelve al mismo taller"], pide: ["Que lo arreglen sin cobrar", "O que devuelvan lo pagado", "Lleva la primera factura"]} },
  { slug: 'taller-no-da-factura', n: 'taller', m: 'sin_desglose', sector: 'talleres',
    h1: 'El taller no me da factura o no viene desglosada', t: 'El taller no da factura desglosada: tus derechos', d: 'La factura del taller tiene que detallar operaciones, piezas y horas con su importe, y la garantía. Cómo pedirla y el escrito listo.',
    intro: 'La factura de un taller tiene que detallar cada operación, las piezas que usaron y las horas de trabajo, con su importe, y la garantía de la reparación. Sin ese desglose no puedes saber si te han cobrado de más.',
    consejos: ['Pide la factura antes de pagar, o justo después: es tu prueba.', 'Comprueba que vengan las horas y el precio por hora.', 'Con la factura en la mano, compárala con lo que paga la gente por el mismo trabajo.'], ejemplo: 'El taller me cobró 600 € y solo me da un papel con el total, sin desglose', video: {gancho: "¿El taller no te da *factura*?", base: "Real Decreto 1457/1986", dice: ["Cada operación con su importe", "Las piezas y las horas", "Y la garantía"], pide: ["Factura desglosada", "Horas y precio por hora", "Pídela antes de pagar"]} },
  { slug: 'servicio-tecnico-sin-presupuesto', n: 'aparatos', m: 'sin_presupuesto', sector: 'electrodomesticos',
    h1: 'El técnico de la lavadora (o de la caldera) me cobró sin presupuesto', t: 'Servicio técnico sin presupuesto: cómo reclamar la factura', d: 'Al reparar un electrodoméstico, una caldera o el aire, tienes derecho a un presupuesto previo por escrito de 30 días. Qué dice el Real Decreto 58/1988 y el escrito listo.',
    intro: 'Quien repara electrodomésticos, calderas o aparatos de aire acondicionado tiene que darte un presupuesto previo por escrito, que vale al menos 30 días, salvo que renuncies a él. Además, sus precios de mano de obra y desplazamiento tienen que estar expuestos.',
    consejos: ['Pregunta siempre por teléfono cuánto cobran solo por venir.', 'Si no aceptas el presupuesto, solo te pueden cobrar hacerlo, y solo si te lo dijeron antes.', 'Compara con lo que cobran los servicios técnicos oficiales: varias marcas publican precios fijos.'], ejemplo: 'El técnico vino a ver la lavadora y me cobró 160 € sin decirme el precio antes', video: {gancho: "¿El técnico te cobró *sin presupuesto*?", base: "Real Decreto 58/1988", dice: ["Presupuesto previo por escrito", "Vale al menos 30 días", "Tarifas a la vista"], pide: ["Factura desglosada", "Que cuadre con sus tarifas", "Devolución de lo de más"]} },
  { slug: 'reparacion-electrodomestico-vuelve-a-fallar', n: 'aparatos', m: 'garantia', sector: 'electrodomesticos',
    h1: 'Me repararon la lavadora y ha vuelto a fallar', t: 'Garantía de la reparación de un electrodoméstico: 3 meses', d: 'Toda reparación de un electrodoméstico tiene garantía de 3 meses, con mano de obra y piezas. Cómo reclamar que te lo arreglen gratis, con el escrito listo.',
    intro: 'La reparación de un aparato de uso doméstico tiene garantía de 3 meses. Si en ese tiempo vuelve a fallar por lo mismo, te lo tienen que reparar otra vez sin cobrarte, incluidas las piezas y la mano de obra.',
    consejos: ['Ten a mano la factura de la primera reparación: ahí empieza el plazo.', 'Avisa enseguida al mismo servicio técnico y hazlo por escrito.', 'Las piezas nuevas tienen además su propia garantía legal.'], ejemplo: 'Me repararon el lavavajillas hace un mes y otra vez igual', video: {gancho: "¿Te arreglaron la lavadora y *vuelve a fallar*?", base: "Real Decreto 58/1988", dice: ["3 meses de garantía", "Mano de obra y piezas", "Si es el mismo fallo"], pide: ["Que la reparen sin cobrar", "Avísales por escrito", "Guarda la primera factura"]} },
  { slug: 'cerrajero-urgencia-sin-precio', n: 'otro', m: 'sin_presupuesto', sector: 'cerrajeros', k: 'apertura_urgencia',
    h1: 'El cerrajero de urgencia me cobró mucho más de lo que esperaba', t: 'Cerrajero de urgencia: qué hacer si te cobra de más', d: 'Antes de contratar te tienen que decir el precio total, también el recargo de urgencia. Cuánto se paga de verdad, qué pedir y el escrito para reclamar.',
    intro: 'Antes de contratar, el negocio te tiene que informar del precio total, con impuestos, y eso incluye el recargo de noche o de festivo. Si nadie te dijo el precio y la factura te ha sorprendido, pide que te justifiquen el importe.',
    consejos: ['La próxima vez, pide un precio cerrado por teléfono antes de que venga.', 'Pide factura con el desplazamiento, la mano de obra y las piezas por separado.', 'Si te cambiaron el bombín sin preguntarte, eso no lo pediste.'], ejemplo: 'El cerrajero me cobró 380 € un domingo por abrir la puerta y no me dijo el precio', video: {gancho: "¿Cerrajero de urgencia y factura *sorpresa*?", base: "Ley de Consumidores", dice: ["Precio total antes de contratar", "Recargo de urgencia incluido", "Con los impuestos"], pide: ["Factura desglosada", "Que justifiquen el importe", "Precio cerrado, la próxima"]} },
  { slug: 'fontanero-cobro-sin-presupuesto', n: 'otro', m: 'sin_presupuesto', sector: 'hogar', k: 'fuga',
    h1: 'El fontanero me cobró sin decirme el precio antes', t: 'Fontanero o electricista sin presupuesto: cómo reclamar', d: 'Antes de contratar te tienen que informar del precio total. Qué pedir si la factura del fontanero o del electricista te parece de más, y el escrito listo.',
    intro: 'Antes de empezar, te tienen que decir el precio total o, si no se puede saber, cómo se calcula: el precio por hora, el desplazamiento y las piezas. Si no lo hicieron, puedes pedir que te justifiquen la factura.',
    consejos: ['Pide la factura con las horas, el precio por hora y las piezas.', 'En algunas comunidades, las reparaciones a domicilio tienen normas propias: pregunta en la oficina de consumo.', 'Compara con lo que se paga por el mismo trabajo antes de reclamar.'], ejemplo: 'El fontanero vino por una fuga y me cobró 250 € sin decirme el precio antes', video: {gancho: "¿El fontanero no te dijo el *precio*?", base: "Ley de Consumidores", dice: ["Precio total antes de empezar", "O cómo se calcula", "Hora, desplazamiento y piezas"], pide: ["Factura desglosada", "Que justifiquen el importe", "Devolución de lo de más"]} },
  { slug: 'reforma-mas-cara-que-presupuesto', n: 'otro', m: 'supera', sector: 'reformas',
    h1: 'La reforma me ha salido más cara que el presupuesto', t: 'Reforma más cara que el presupuesto: qué puedes reclamar', d: 'El presupuesto aceptado es el precio acordado: lo que no estaba, te lo tenían que decir antes. Cómo reclamar la diferencia y el escrito listo.',
    intro: 'El presupuesto que aceptaste es el precio acordado. Si hacía falta algo más, te lo tenían que decir y lo tenías que aceptar antes de hacerlo. Si te lo han cobrado sin más, puedes pedir que te cobren lo presupuestado.',
    consejos: ['Repasa el presupuesto partida a partida y marca lo que es nuevo.', 'Guarda los mensajes en los que hablasteis de cambios: lo que aceptaste por escrito sí se paga.', 'En obras grandes, pide siempre los cambios por escrito y con precio.'], ejemplo: 'El presupuesto de la reforma del baño era de 6.000 € y la factura es de 7.400 €', video: {gancho: "¿La reforma, más cara que el *presupuesto*?", base: "lo que aceptaste", dice: ["Lo aceptado es lo acordado", "Lo nuevo te lo dicen antes", "Y tú lo aceptas antes"], pide: ["Que cobren lo presupuestado", "Que devuelvan la diferencia", "Cambios siempre por escrito"]} },
  { slug: 'dentista-cobra-mas-que-presupuesto', n: 'otro', m: 'supera', sector: 'dentistas',
    h1: 'El dentista me cobra más de lo que decía el presupuesto', t: 'Dentista que cobra más que el presupuesto: cómo reclamar', d: 'El presupuesto que aceptaste es el precio acordado; cualquier tratamiento adicional te lo tenían que decir antes. Qué pedir y el escrito listo para mandar.',
    intro: 'El presupuesto de un tratamiento que aceptaste es el precio acordado. Si durante el tratamiento hace falta algo más, la clínica te lo tiene que explicar y tú lo tienes que aceptar antes. Si te lo cobran sin más, puedes pedir que te cobren lo presupuestado.',
    consejos: ['Pide siempre el presupuesto por escrito y firmado, con cada tratamiento y su precio.', 'Si financias el tratamiento, mira también lo que pagas de más por los plazos.', 'Las clínicas dentales también tienen hojas de reclamaciones.'], ejemplo: 'El presupuesto del implante era de 1.100 € y ahora me piden 1.450 €', video: {gancho: "¿El dentista te cobra más que el *presupuesto*?", base: "lo que aceptaste", dice: ["Lo aceptado es lo acordado", "Lo nuevo te lo explican antes", "Y tú lo aceptas antes"], pide: ["Que cobren lo presupuestado", "Que devuelvan la diferencia", "Presupuesto siempre firmado"]} },
]
export const casoDe = (slug: string) => CASOS.find(c => c.slug === slug)
