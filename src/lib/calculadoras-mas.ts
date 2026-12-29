// Más calculadoras: factura de la luz, fibra y móvil, pagar a plazos (TAE), cuánto cuesta tener un perro o un
// gato, cuánto cuesta el coche al año, reparar o comprar y seguro de decesos. Las cuentas, las normas y los textos
// (los usa la web y el HTML para Google). Precios de nuestros datos; normas y cifras externas, con su fuente.
import { fichas } from './catalogo'
import { REGISTROS, cuantil, eur } from './datos'
import { eurC, fechaLarga, referencia, type Fuente, type Pregunta, type Referencia } from './calculadoras'
import COMB from '../data/combustible.json'

const ref = (sector: string, k: string) => referencia(fichas(sector).find(f => f.k === k))
// Lo más barato que tenemos de un trabajo (solo precios comparables: tarifas, presupuestos y pagados)
function minimo(sector: string, k: string) {
  const f = fichas(sector).find(x => x.k === k), ps = f?.puntos.filter(p => p.comparable && p.tipo !== 'Reclamación') ?? []
  if (!ps.length) return null
  const p = ps.reduce((a, b) => (b.p < a.p ? b : a))
  return { v: p.p, d: p.d, fu: p.fu, u: p.u }
}
const unidad = (v: number) => v.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + ' €'

// ─────────────────────────────── Factura de la luz ───────────────────────────────
export const IMPUESTOS_LUZ = { iee: 0.0511269632, iva: 0.21, contadorMes: 0.81, bonoDia: 0.024688 }
export const FUENTES_LUZ: Fuente[] = [
  { t: 'Roams: IVA de la luz (21 %) e impuesto eléctrico (5,11269632 %) en diciembre de 2026', u: 'https://roams.es/energia/guias/factura-luz/iva-factura-luz/' },
  { t: 'Roams: alquiler del contador digital, 0,81 € al mes', u: 'https://roams.es/energia/guias/factura-luz/impuesto-electricidad/' },
  { t: 'OCU: financiación del bono social, 0,75 € al mes desde junio de 2026', u: 'https://www.ocu.org/vivienda-y-energia/gas-luz/noticias/financiacion-bono-social-2026' },
  { t: 'Orden TED/634/2026 (BOE): financiación del bono social', u: 'https://www.boe.es/boe/dias/2026/06/25/pdfs/BOE-A-2026-13759.pdf' },
]
export type EntradaLuz = { kw: number; kwh: number; dias: number; pkwh: number; pkw: number; can: boolean; fac: number }
export { unidad }
export function datosLuz() { return { kwh: ref('luz', 'kwh_luz'), kw: ref('luz', 'potencia_luz'), minKwh: minimo('luz', 'kwh_luz'), minKw: minimo('luz', 'potencia_luz') } }
export function luzInicial(): EntradaLuz { const d = datosLuz(); return { kw: 4.6, kwh: 250, dias: 30, pkwh: d.kwh?.v ?? 0.149, pkw: d.kw?.v ?? 0.1, can: false, fac: 0 } }
export function calcularLuz(e: EntradaLuz) {
  const I = IMPUESTOS_LUZ
  const potencia = e.kw * e.dias * e.pkw, energia = e.kwh * e.pkwh, bono = I.bonoDia * e.dias
  const iee = I.iee * (potencia + energia), contador = I.contadorMes * 12 / 365 * e.dias
  const base = potencia + energia + bono + iee + contador
  const tipoIva = e.can ? (e.kw <= 10 ? 0 : 0.03) : I.iva, iva = base * tipoIva
  const lineas = [
    { t: 'Potencia', d: `${String(e.kw).replace('.', ',')} kW × ${e.dias} días × ${unidad(e.pkw)}`, v: potencia },
    { t: 'Energía', d: `${e.kwh.toLocaleString('es-ES')} kWh × ${unidad(e.pkwh)}`, v: energia },
    { t: 'Financiación del bono social', d: `${e.dias} días, lo paga todo el mundo`, v: bono },
    { t: 'Impuesto eléctrico', d: '5,11 % de la potencia y la energía', v: iee },
    { t: 'Alquiler del contador', d: '0,81 € al mes', v: contador },
    { t: e.can ? `IGIC (${Math.round(tipoIva * 100)} %)` : 'IVA (21 %)', d: 'Sobre todo lo anterior', v: iva },
  ]
  return { lineas, total: base + iva, potencia, energia, impuestos: iee + iva }
}
export const PREGUNTAS_LUZ: Pregunta[] = [
  { p: '¿Qué impuestos lleva la factura de la luz?', r: 'En diciembre de 2026, el impuesto especial sobre la electricidad (5,11269632 % de la potencia y la energía) y el IVA del 21 % sobre todo, impuesto eléctrico incluido. En Canarias no hay IVA: se paga IGIC, del 0 % en una vivienda con 10 kW o menos.' },
  { p: '¿Qué otros conceptos fijos hay?', r: 'El alquiler del contador digital (0,81 € al mes) y la financiación del bono social, que desde junio de 2026 es de 0,75 € al mes por contrato.' },
  { p: '¿Dónde miro mi potencia y mi consumo?', r: 'En la propia factura: la potencia contratada viene en kW (por ejemplo 3,45 o 4,6) y el consumo en kWh del periodo. Si tienes dos potencias (punta y valle), pon la de punta.' },
  { p: '¿Por qué mi factura sale distinta?', r: 'Puede que tengas precios distintos por horas, servicios añadidos (mantenimientos, seguros) o descuentos. Compara cada línea de tu factura con la cuenta y fíjate en el precio del kWh y de la potencia.' },
]

// ─────────────────────────────── Fibra y móvil ───────────────────────────────
export const FUENTES_TEL: Fuente[] = [
  { t: 'Ley 11/2022, General de Telecomunicaciones (BOE), artículo 67.8', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-2022-10757' },
  { t: 'Comunidad de Madrid: si el operador cambia las condiciones, puedes irte sin penalización', u: 'https://www.comunidad.madrid/node/73358' },
]
export type EntradaTel = { fibra: 'no' | 'normal' | '1gb'; lineas: number; datos: '50' | '100' | 'ilim'; pago: number }
const KLINEA = { '50': 'movil_50gb', '100': 'movil_100gb', ilim: 'movil_ilimitado' } as const
export const telInicial = (): EntradaTel => ({ fibra: 'normal', lineas: 1, datos: '50', pago: 50 })
export function calcularTel(e: EntradaTel) {
  const val = (k: string, barato: boolean) => barato ? minimo('telecos', k)?.v ?? 0 : ref('telecos', k)?.v ?? 0
  const cuenta = (barato: boolean) => {
    const partes: { t: string; v: number; ruta: string }[] = [], linea = val(KLINEA[e.datos], barato)
    if (e.fibra !== 'no' && e.lineas >= 1) {
      partes.push({ t: 'Fibra y una línea móvil', v: val('fibra_movil', barato), ruta: 'telecos/fibra_movil' })
      if (e.fibra === '1gb') partes.push({ t: 'Subir a 1 Gb', v: Math.max(0, val('fibra_1gb', barato) - val('fibra', barato)), ruta: 'telecos/fibra_1gb' })
      if (e.datos !== '50') partes.push({ t: 'Más gigas en la línea', v: Math.max(0, linea - val('movil_50gb', barato)), ruta: `telecos/${KLINEA[e.datos]}` })
      if (e.lineas > 1) partes.push({ t: `${e.lineas - 1} ${e.lineas === 2 ? 'línea más' : 'líneas más'}`, v: (e.lineas - 1) * linea, ruta: `telecos/${KLINEA[e.datos]}` })
    } else if (e.fibra !== 'no') partes.push({ t: e.fibra === '1gb' ? 'Solo fibra de 1 Gb' : 'Solo fibra', v: val(e.fibra === '1gb' ? 'fibra_1gb' : 'fibra', barato), ruta: `telecos/${e.fibra === '1gb' ? 'fibra_1gb' : 'fibra'}` })
    else if (e.lineas) partes.push({ t: `${e.lineas} ${e.lineas === 1 ? 'línea' : 'líneas'} móviles`, v: e.lineas * linea, ruta: `telecos/${KLINEA[e.datos]}` })
    return { partes, total: partes.reduce((a, p) => a + p.v, 0) }
  }
  const habitual = cuenta(false), barato = cuenta(true)
  return { habitual, barato, deMas: e.pago - habitual.total, ahorroAno: (e.pago - barato.total) * 12 }
}
export const PREGUNTAS_TEL: Pregunta[] = [
  { p: '¿Cuánto cuesta la fibra con una línea móvil?', r: `Lo habitual en nuestros datos de comparadores son unos ${eur(ref('telecos', 'fibra_movil')?.v ?? 35)} al mes. Solo fibra, unos ${eur(ref('telecos', 'fibra')?.v ?? 26)}.` },
  { p: '¿Me pueden subir el precio?', r: 'Sí, pero tienen que avisarte con al menos un mes de antelación, por escrito, y decirte que puedes darte de baja sin coste. Desde ese aviso tienes un mes para irte sin penalización, aunque tengas permanencia. Si lo que termina es una promoción, no tienes ese derecho.' },
  { p: '¿Y si tengo el móvil a plazos?', r: 'Si te vas, lo que sigues debiendo es lo que te quede del móvil. La permanencia por el cambio de condiciones no te la pueden cobrar.' },
]

// ─────────────────────────────── Pagar a plazos ───────────────────────────────
export const FUENTES_FIN: Fuente[] = [
  { t: 'Banco de España: qué tengo que saber si voy a financiar una compra', u: 'https://www.bde.es/f/webbe/INF/MenuHorizontal/AreasActuacion/conducta/ficheros/Sesion6GuiaQuetengoquesabersivoyafinanciarunacompra.pdf' },
  { t: 'Ley 16/2011 de contratos de crédito al consumo (BOE)', u: 'https://www.boe.es/buscar/act.php?id=BOE-A-2011-10970' },
  { t: 'Comunidad de Madrid: créditos al consumo y desistimiento', u: 'https://www.comunidad.madrid/consumo/creditos-prestamos-tipos-formas-contratar' },
]
export type EntradaFin = { precio: number; entrada: number; modo: 'cuota' | 'tin'; cuota: number; tin: number; n: number; com: number }
export const finInicial = (): EntradaFin => ({ precio: 3000, entrada: 0, modo: 'cuota', cuota: 135, tin: 9, n: 24, com: 0 })
const cuotaDe = (capital: number, tinAnual: number, n: number) => { const i = tinAnual / 100 / 12; return i ? capital * i / (1 - (1 + i) ** -n) : capital / n }
export function calcularFin(e: EntradaFin) {
  const financiado = Math.max(0, e.precio - e.entrada), n = Math.max(1, Math.round(e.n))
  const cuota = e.modo === 'tin' ? cuotaDe(financiado, e.tin, n) : e.cuota
  const pagado = e.entrada + cuota * n + e.com, extra = pagado - e.precio
  // TAE: el interés mensual que iguala lo que te prestan (menos la comisión) con las cuotas
  const neto = financiado - e.com, vp = (r: number) => r === 0 ? cuota * n : cuota * (1 - (1 + r) ** -n) / r
  let tae = 0
  if (financiado > 0 && neto > 0 && cuota * n > neto) {
    let lo = 0, hi = 1
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (vp(m) > neto) lo = m; else hi = m }
    tae = ((1 + (lo + hi) / 2) ** 12 - 1) * 100
  }
  return { financiado, cuota, pagado, extra, tae, n, sinIntereses: extra <= 0.5 }
}
export const PREGUNTAS_FIN: Pregunta[] = [
  { p: '¿Qué es la TAE?', r: 'Es el coste total del crédito expresado en porcentaje anual: incluye los intereses y también las comisiones y gastos. Por eso sirve para comparar dos financiaciones; el TIN solo cuenta los intereses.' },
  { p: '¿«Sin intereses» quiere decir gratis?', r: 'No siempre. Si hay comisión de apertura o de estudio, o el precio a plazos es más alto que al contado, estás pagando de más aunque el TIN sea 0 %. La TAE lo descubre.' },
  { p: '¿Me puedo echar atrás?', r: 'En los créditos al consumo tienes 14 días naturales para desistir sin dar explicaciones ni pagar penalización. Antes de firmar, te tienen que dar la información del crédito por escrito, y esas condiciones valen 14 días.' },
  { p: '¿Qué pido antes de firmar?', r: 'El documento de información normalizada con la TAE, el precio total a plazos, la comisión de apertura y qué pasa si te retrasas en una cuota o quieres pagarlo antes.' },
]

// ─────────────────────────────── Perro o gato al año ───────────────────────────────
export const FUENTES_MASC: Fuente[] = [
  { t: 'OCU: lo que gastan los dueños en comida (47 € al mes en un perro y 44 € en un gato)', u: 'https://www.ocu.org/salud/bienestar-prevencion/noticias/mascotas-perros-gatos' },
  { t: 'OCU (2022): un perro cuesta de media 1.131 € al año y un gato, 986 €', u: 'https://www.ocu.org/organizacion/prensa/notas-de-prensa/2022/encuestamascotas050422' },
  { t: 'Selectra: responsabilidad civil para perros, desde 2,66 € al mes', u: 'https://selectra.es/seguros/seguros-mascotas/precio-seguro-perro' },
]
export type EntradaMasc = { esp: 'perro' | 'gato'; tam: 'pequeno' | 'mediano' | 'grande'; comida: number; pelu: number; corte: boolean; rev: number; vac: number; rc: boolean; primer: boolean; hembra: boolean; extra: number }
export const mascInicial = (): EntradaMasc => ({ esp: 'perro', tam: 'mediano', comida: 47, pelu: 4, corte: false, rev: 1, vac: 2, rc: true, primer: false, hembra: true, extra: 0 })
export const RC_PERRO = 31.92
export function calcularMasc(e: EntradaMasc) {
  const v = (s: string, k: string) => ref(s, k)
  const pelu = e.esp === 'perro' ? v('peluqueria_canina', `${e.corte ? 'corte' : 'bano'}_${e.tam}`) : v('peluqueria_canina', 'gato')
  const est = v('veterinarios', e.esp === 'perro' ? (e.hembra ? 'esterilizacion_perra' : 'castracion_perro') : (e.hembra ? 'esterilizacion_gata' : 'castracion_gato'))
  const lineas: { t: string; d: string; v: number; ruta?: string }[] = [
    { t: 'Comida', d: `${eurC(e.comida)} al mes`, v: e.comida * 12 },
    { t: 'Revisiones en el veterinario', d: `${e.rev} × ${eur(v('veterinarios', 'consulta')?.v ?? 35)}`, v: e.rev * (v('veterinarios', 'consulta')?.v ?? 35), ruta: 'veterinarios/consulta' },
    { t: 'Vacunas', d: `${e.vac} × ${eur(v('veterinarios', 'vacuna')?.v ?? 32)}`, v: e.vac * (v('veterinarios', 'vacuna')?.v ?? 32), ruta: 'veterinarios/vacuna' },
    { t: 'Peluquería', d: `${e.pelu} × ${eur(pelu?.v ?? 0)}${e.esp === 'perro' ? (e.corte ? ', baño y corte' : ', baño') : ''}`, v: e.pelu * (pelu?.v ?? 0), ruta: pelu?.ruta },
  ]
  if (e.esp === 'perro' && e.rc) lineas.push({ t: 'Seguro de responsabilidad civil', d: 'Desde 2,66 € al mes', v: RC_PERRO })
  if (e.primer) {
    lineas.push({ t: 'Microchip', d: 'Una vez, obligatorio', v: v('veterinarios', 'microchip')?.v ?? 40, ruta: 'veterinarios/microchip' })
    if (est) lineas.push({ t: est.nombre, d: 'Una vez', v: est.v, ruta: est.ruta })
  }
  if (e.extra) lineas.push({ t: 'Otros gastos', d: 'Juguetes, cama, antiparasitarios…', v: e.extra })
  const total = lineas.reduce((a, l) => a + l.v, 0)
  return { lineas, total, mes: total / 12, ocu: e.esp === 'perro' ? 1131 : 986 }
}
export const PREGUNTAS_MASC: Pregunta[] = [
  { p: '¿Cuánto cuesta tener un perro al año?', r: 'Según la encuesta de OCU de 2022, de media 1.131 € al año; un gato, 986 €. La mitad del gasto es la comida: los dueños dicen gastar 47 € al mes en la de un perro y 44 € en la de un gato.' },
  { p: '¿Qué gastos hay solo el primer año?', r: `El microchip (obligatorio para perros, gatos y hurones, lo habitual son unos ${eur(ref('veterinarios', 'microchip')?.v ?? 40)}) y, si lo haces, la esterilización: lo habitual son ${eur(ref('veterinarios', 'esterilizacion_perra')?.v ?? 270)} en una perra y ${eur(ref('veterinarios', 'castracion_gato')?.v ?? 98)} en un gato macho.` },
  { p: '¿Y si se pone enfermo?', r: 'Esta cuenta es para un año normal. Para ver qué pasa con un imprevisto, y si te compensa un seguro, usa la calculadora del seguro de mascota.' },
]

// ─────────────────────────────── El coche al año ───────────────────────────────
// Precio medio de los carburantes: lo actualiza cada miércoles la tarea automática «Datos oficiales» (scripts/AUTOMATICO.md)
export const COMBUSTIBLE = { gasolina: COMB.gasolina, diesel: COMB.diesel, fecha: fechaLarga(COMB.fecha) }
export const FUENTES_COCHE: Fuente[] = [
  { t: `Precio medio de los carburantes (${COMB.fuente}, ${fechaLarga(COMB.fecha)})`, u: COMB.u },
  { t: 'Tu Europa (administracion.gob.es): cada cuánto se pasa la ITV', u: 'https://administracion.gob.es/pag_Home/Tu-espacio-europeo/derechos-obligaciones/ciudadanos/vehiculos/itv.html' },
  { t: 'RACE: cambiar el aceite cada año o cada 15.000 km', u: 'https://www.race.es/?p=340770' },
  { t: 'RACE: neumáticos cada 40.000–50.000 km', u: 'https://www.race.es/cada-cuantos-kilometros-se-cambian-las-ruedas' },
  { t: 'Motor16: correa de distribución entre 120.000 y 150.000 km en gasolina', u: 'https://www.motor16.com/las-ultimas-noticias/kilometros-cambiar-aceite/2/' },
]
// Tarifa oficial de la ITV de cada comunidad (de nuestros datos)
export function itvs() {
  const out: { zona: string; gasolina?: number; diesel?: number; u: string }[] = []
  for (const r of REGISTROS.filter(x => x.g === 'itv' && (x.p ?? x.mn) != null)) {
    const m = /ITV turismo (gasolina|diésel) · (.+)$/.exec(r.d); if (!m) continue
    const zona = m[2].replace(/^Media estatal.*/, 'Media de España'), x = out.find(o => o.zona === zona) ?? (out.push({ zona, u: r.u }), out[out.length - 1])
    x[m[1] === 'diésel' ? 'diesel' : 'gasolina'] = (r.p ?? r.mn)!
  }
  return out.sort((a, b) => (a.zona === 'Media de España' ? -1 : b.zona === 'Media de España' ? 1 : a.zona.localeCompare(b.zona, 'es')))
}
export const MANTENIMIENTO = [
  { k: 'aceite', t: 'Revisión y aceite', cada: 15000, minAno: 1, nota: 'cada año o cada 15.000 km' },
  { k: 'frenos', t: 'Frenos', cada: 40000, nota: 'cada unos 40.000 km' },
  { k: 'neumaticos', t: 'Neumáticos (los cuatro)', cada: 45000, nota: 'cada 40.000–50.000 km' },
  { k: 'distribucion', t: 'Distribución', cada: 130000, nota: 'cada 120.000–150.000 km' },
  { k: 'amortiguadores', t: 'Amortiguadores', cada: 90000, nota: 'cada 80.000–100.000 km' },
] as const
export type EntradaCoche = { km: number; comb: 'gasolina' | 'diesel'; cons: number; litro: number; seguro: number; edad: number; zona: string; otros: number; p: Record<string, number> }
// Los neumáticos mezclan ruedas sueltas, parejas y juegos: para el coche al año solo cuentan los juegos de cuatro montados
// (facturas, presupuestos y estudios con montaje, equilibrado, válvula y reciclaje)
export function juegoNeumaticos() {
  const v = REGISTROS.filter(r => r.g === 'neumaticos' && r.t === 'Juego de 4 montados' && r.p != null).map(r => r.p!)
  return v.length ? { v: Math.round(cuantil(v, 0.5)), lo: Math.min(...v), hi: Math.max(...v), n: v.length } : null
}
export function cocheInicial(): EntradaCoche {
  const p = Object.fromEntries(MANTENIMIENTO.map(m => [m.k, m.k === 'neumaticos' ? juegoNeumaticos()?.v ?? 0 : ref('talleres', m.k)?.v ?? 0]))
  return { km: 12000, comb: 'gasolina', cons: 6, litro: COMBUSTIBLE.gasolina, seguro: 456, edad: 8, zona: 'Media de España', otros: 0, p }
}
export function calcularCoche(e: EntradaCoche) {
  const it = itvs().find(x => x.zona === e.zona) ?? itvs()[0]
  const pItv = (e.comb === 'diesel' ? it?.diesel : it?.gasolina) ?? it?.gasolina ?? 0
  const vecesItv = e.edad < 4 ? 0 : e.edad <= 10 ? 0.5 : 1
  const comb = e.km / 100 * e.cons * e.litro
  const mant = MANTENIMIENTO.map(m => { const veces = Math.max('minAno' in m ? m.minAno : 0, e.km / m.cada); return { ...m, veces, precio: e.p[m.k] ?? 0, v: veces * (e.p[m.k] ?? 0) } })
  const lineas = [
    { t: 'Combustible', d: `${e.km.toLocaleString('es-ES')} km × ${String(e.cons).replace('.', ',')} l/100 km × ${unidad(e.litro)}`, v: comb },
    { t: 'Seguro', d: 'Al año', v: e.seguro },
    { t: 'ITV', d: vecesItv === 0 ? 'Exento hasta los 4 años' : `${vecesItv === 1 ? 'Cada año' : 'Cada dos años'} · ${eurC(pItv)} en ${it?.zona === 'Media de España' ? 'la media de España' : it?.zona}`, v: vecesItv * pItv },
    ...mant.filter(m => m.v > 0).map(m => ({ t: m.t, d: `${eurC(Math.round(m.precio))}, ${m.nota}`, v: m.v })),
    ...(e.otros ? [{ t: 'Otros', d: 'Impuesto de circulación, aparcamiento…', v: e.otros }] : []),
  ]
  const total = lineas.reduce((a, l) => a + l.v, 0)
  return { lineas, total, mes: total / 12, km: e.km ? total / e.km : 0, comb, mantenimiento: mant.reduce((a, m) => a + m.v, 0) }
}
export const PREGUNTAS_COCHE: Pregunta[] = [
  { p: '¿Cada cuánto se pasa la ITV?', r: 'Un turismo está exento los primeros 4 años; de los 4 a los 10 años, cada dos años; con más de 10 años, cada año. El precio lo fija cada comunidad.' },
  { p: '¿Cada cuánto hay que cambiar el aceite?', r: 'Lo que diga el manual de tu coche. Como referencia, el RACE habla de cada año o cada 15.000 km, y los neumáticos, cada 40.000–50.000 km o antes si el caucho se endurece con los años.' },
  { p: '¿Por qué reparte el mantenimiento por años?', r: 'Porque la distribución o los amortiguadores no se pagan cada año, pero tocan cada tantos kilómetros. Repartirlo te dice cuánto te cuesta de verdad cada año que usas el coche.' },
]

// ─────────────────────────────── Reparar o comprar ───────────────────────────────
export const APARATOS = [
  { k: 'lavadora', t: 'Lavadora', vida: 11.5, ficha: 'reparar_lavadora' },
  { k: 'frigorifico', t: 'Frigorífico', vida: 12.3, ficha: 'reparar_frigorifico' },
  { k: 'lavavajillas', t: 'Lavavajillas', vida: 11.6, ficha: 'reparar_lavavajillas' },
  { k: 'secadora', t: 'Secadora', vida: 11.4, ficha: 'reparar_secadora' },
  { k: 'horno', t: 'Horno', vida: 12, ficha: 'reparar_horno' },
] as const
export const FUENTES_REP: Fuente[] = [
  { t: 'OCU: duración media de frigoríficos (12,3 años), lavavajillas (11,6) y lavadoras (11,5)', u: 'https://www.ocu.org/vivienda-y-energia/equipamiento-hogar/noticias/cambiar-electrodomesticos' },
  { t: 'Xataka Home, con datos de OCU: una secadora dura de media 11 años y 5 meses', u: 'https://www.xatakahome.com/hogar/quiero-que-mi-proximo-electrodomestico-dure-monton-anos-estas-marcas-fiables-ultimo-estudio-ocu' },
  { t: 'OCU: para el coste de un horno, cuenta que se tiene 12 años', u: 'https://www.ocu.org/electrodomesticos/hornos/noticias/hornos-consumo-anual' },
  { t: 'OCU: piezas y servicio técnico hasta 10 años después de dejar de fabricarse', u: 'https://www.ocu.org/consumo-familia/derechos-consumidor/informe/garantia-productos-y-reparaciones' },
]
export type EntradaRep = { ap: typeof APARATOS[number]['k']; edad: number; rep: number; nuevo: number }
export const repInicial = (): EntradaRep => ({ ap: 'lavadora', edad: 6, rep: ref('electrodomesticos', 'reparar_lavadora')?.v ?? 150, nuevo: 450 })
export const arregloDe = (ap: string): Referencia | null => ref('electrodomesticos', APARATOS.find(a => a.k === ap)!.ficha)
export function calcularRep(e: EntradaRep) {
  const a = APARATOS.find(x => x.k === e.ap)!
  const quedan = Math.max(1, a.vida - e.edad), porAnoRep = e.rep / quedan, porAnoNuevo = e.nuevo / a.vida
  return { a, quedan, porAnoRep, porAnoNuevo, reparar: porAnoRep <= porAnoNuevo, garantia: e.edad < 3, pct: e.nuevo ? e.rep / e.nuevo : 0, viejo: e.edad >= a.vida }
}
export const PREGUNTAS_REP: Pregunta[] = [
  { p: '¿Cuánto dura una lavadora?', r: 'Según las encuestas de OCU, de media 11,5 años; un frigorífico, 12,3 años; un lavavajillas, 11,6 años; y una secadora, unos 11 años y 5 meses. Para el horno, OCU calcula su coste contando con que se tiene 12 años. Hay mucha diferencia entre marcas.' },
  { p: '¿Cómo decide la calculadora?', r: 'Reparte el precio de cada opción entre los años que le quedan: lo nuevo, entre su vida media; la reparación, entre los años que le quedan al tuyo hasta esa vida media. Gana la que te sale más barata cada año. Es una cuenta orientativa: un aparato reparado puede volver a fallar.' },
  { p: '¿Y si tiene menos de 3 años?', r: 'Si lo compraste nuevo desde 2022, puede que siga en la garantía legal de 3 años y te lo tengan que arreglar gratis. Compruébalo antes de pagar una reparación.' },
]

// ─────────────────────────────── Seguro de decesos ───────────────────────────────
export const FUENTES_DEC: Fuente[] = [
  { t: 'OCU (2023): con el seguro de decesos se puede pagar hasta tres veces lo que cuesta un entierro', u: 'https://www.ocu.org/organizacion/prensa/notas-de-prensa/2023/segurodecesos301023' },
  { t: 'OCU: alternativas al seguro de decesos', u: 'https://www.ocu.org/organizacion/prensa/notas-de-prensa/2021/segurodecesos291021' },
  { t: 'OCU: si llevas años pagando, puede interesarte mantenerlo', u: 'https://www.ocu.org/dinero/seguros/noticias/seguros-decesos' },
]
export type EntradaDec = { prima: number; sube: number; llevas: number; serv: 'entierro' | 'incineracion'; coste: number }
export function decInicial(): EntradaDec { return { prima: ref('seguros', 'decesos')?.v ?? 154, sube: 0, llevas: 0, serv: 'entierro', coste: ref('funerarias', 'entierro')?.v ?? 2395 } }
export const costeServicio = (s: 'entierro' | 'incineracion') => ref('funerarias', s)
export function calcularDec(e: EntradaDec) {
  // Lo ya pagado: la cuota de hoy hacia atrás, quitando la subida de cada año
  const s = e.sube / 100
  let ya = 0; for (let k = 1; k <= e.llevas; k++) ya += e.prima / (1 + s) ** k
  // Años desde hoy hasta que lo pagado iguala lo que cuesta el servicio
  let suma = ya, anos = 0, p = e.prima
  while (suma < e.coste && anos < 80) { suma += p; p *= 1 + s; anos++ }
  const diez = Array.from({ length: 10 }, (_, k) => e.prima * (1 + s) ** k).reduce((a, b) => a + b, 0)
  return { ya, anos: suma >= e.coste ? anos : null, yaSupera: ya >= e.coste, diez, veinte: Array.from({ length: 20 }, (_, k) => e.prima * (1 + s) ** k).reduce((a, b) => a + b, 0) }
}
export const PREGUNTAS_DEC: Pregunta[] = [
  { p: '¿Compensa el seguro de decesos?', r: 'Depende de cuánto pagues y durante cuántos años. OCU calculó en 2023 que la mayoría de las pólizas acaban costando más que contratar el servicio directamente, hasta tres veces más. Lo que sí da es comodidad: la aseguradora se encarga de todo.' },
  { p: '¿Qué alternativas hay?', r: 'OCU propone reservar un dinero en el banco para ese gasto o contratar un seguro de vida, que suele tener primas más bajas.' },
  { p: '¿Lo doy de baja si llevo años pagando?', r: 'No necesariamente. Si ya has pagado una parte grande de lo que cuesta el servicio, OCU aconseja mantenerlo. Y si quieres cambiar de compañía, no canceles el que tienes hasta que la nueva te haya aceptado.' },
]

export const CABECERAS_MAS: Record<string, [string, string]> = {
  'calculadoras/factura-luz': ['¿Cuánto debería pagar de luz? Calculadora de la factura', 'Pon tu potencia y tu consumo y te sale lo que deberías pagar con el precio habitual del kWh, el IVA del 21 % y el impuesto eléctrico. Compáralo con tu factura.'],
  'calculadoras/fibra-movil': ['¿Pagas de más en fibra y móvil? Calculadora', 'Lo que pagas por tu fibra y tus líneas frente a lo que se paga por lo mismo, y cuánto te ahorrarías al año con lo más barato.'],
  'calculadoras/financiar': ['¿Cuánto pagas de verdad si lo financias? Calculadora de TAE', 'Precio, cuota y meses: la TAE real, lo que pagas de más y si el «sin intereses» lo es de verdad. Para dentista, reformas, electrodomésticos o el coche.'],
  'calculadoras/coste-mascota': ['¿Cuánto cuesta tener un perro o un gato al año?', 'Comida, veterinario, vacunas, peluquería y seguro, con precios reales de clínicas y peluquerías. Y lo que se paga solo el primer año.'],
  'calculadoras/coste-coche': ['¿Cuánto te cuesta el coche al año? Calculadora', 'Combustible, seguro, ITV oficial de tu comunidad y el mantenimiento repartido por kilómetros, con precios reales de taller.'],
  'calculadoras/reparar-o-comprar': ['¿Reparo la lavadora o compro una nueva? Calculadora', 'Lavadora, frigorífico, lavavajillas, secadora u horno: lo que te sale cada año reparar y comprar, con la vida media de cada aparato según OCU.'],
  'calculadoras/seguro-decesos': ['¿Te compensa el seguro de decesos? Calculadora', 'Lo que suman las cuotas del seguro de decesos frente a lo que cuesta un entierro o una incineración, con precios publicados de funerarias.'],
}
