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
  { p: '¿Puedo reclamar porque algo me parece caro?', r: 'Si te dijeron el precio antes y lo aceptaste, normalmente no: los precios son libres. Sí puedes reclamar si no te dieron presupuesto o información del precio, si te cobran más de lo presupuestado, si te cobran algo que no pediste, si no te dan factura desglosada o si te cobran lo que cubre la garantía.' },
  { p: '¿Un taller tiene que darme presupuesto?', r: 'Sí. Tienes derecho a un presupuesto por escrito antes de la reparación, que vale al menos 12 días hábiles, salvo que firmes que renuncias a él. Si aparece otra avería, te la tienen que comunicar y la tienes que aceptar antes.' },
  { p: '¿Cuánto tiempo tiene la empresa para contestar?', r: 'Como mucho un mes. Las grandes empresas y las de luz, agua, gas o teléfono tienen 15 días hábiles, y 5 si se trata de un cobro indebido (Ley 10/2025).' },
  { p: '¿Dónde reclamo si no me hacen caso?', r: 'En la oficina municipal de información al consumidor (OMIC) de tu ayuntamiento o en el servicio de consumo de tu comunidad, con copia de la factura, el presupuesto y lo que hayas escrito. Es gratis. Si la empresa está adherida al arbitraje de consumo, también puedes pedirlo: es gratis y lo que se decide obliga a las dos partes.' },
  { p: '¿Me pueden negar la hoja de reclamaciones?', r: 'No. Los negocios que atienden al público tienen que tenerlas y dártelas si las pides; no tenerlas o negarlas es una infracción. Cada comunidad tiene su modelo y muchas permiten hacerlo por internet.' },
]
