// Chat de /reclamar: entiende lo que cuenta la persona y pregunta solo lo que falta para saber si puede reclamar.
// Funciona sin IA (este lector local, con palabras clave e importes) y, en la web publicada, la IA lo afina
// (entenderReclamacion). Lo que se escribe no se guarda en ningún sitio.
import { norm } from './municipios'
import { OPCIONES, sugerir, type Opcion } from './comprobar'
import { SECTORES } from './datos'
import { fichas } from './catalogo'
import { negocioDe, type Motivo, type Negocio } from './reclamar'

// meses y km: cuánto hace de la reparación anterior (para la garantía), si lo dice
export type Estado = { n?: Negocio; m?: Motivo; sector?: string; k?: string; que?: string; cobrado?: number; presupuesto?: number; fecha?: string; meses?: number; km?: number }
export type Pregunta = { campo: 'n' | 'm' | 'cobrado' | 'presupuesto' | 'listo'; texto: string; opciones: { t: string; set: Estado }[] }
export type Mensaje = { de: 'tu' | 'pp'; t: string }

const tiene = (t: string, xs: (string | RegExp)[]) => xs.some(x => typeof x === 'string' ? t.includes(x) : x.test(t))

const TALLER = ['taller', 'coche', 'moto', 'embrague', 'freno', 'pastilla', 'neumatic', 'rueda', 'correa', 'distribucion', 'motor', 'mecanico', 'itv', 'aceite', 'revision del coche', 'chapa', 'luna', 'parabrisas', 'bateria del coche', 'amortiguador', 'escape', 'turbo', 'inyector', 'kilometros', ' km']
const APARATOS = ['lavadora', 'lavavajillas', 'frigorifico', 'nevera', 'secadora', 'horno', 'vitro', 'placa', 'caldera', 'aire acondicionado', 'aire', 'split', 'bomba de calor', 'servicio tecnico', 'tecnico', 'electrodomestico', 'microondas', 'campana', 'calentador']
const OTRO = ['fontaner', 'cerrajer', 'electricista', 'reforma', 'obra', 'albañil', 'albanil', 'pintor', 'pintar', 'dentista', 'clinica', 'veterinari', 'mudanza', 'puerta', 'bombin', 'fuga', 'desatasc', 'tuberia', 'enchufe', 'cuadro electrico', 'implante', 'empaste', 'ortodoncia', 'peluqueria', 'funeraria']

const MOT: [Motivo, (string | RegExp)[]][] = [
  ['garantia', ['vuelve a fallar', 'ha vuelto a fallar', 'volvio a fallar', 'otra vez', 'de nuevo', 'se ha vuelto a', 'mismo fallo', 'misma averia', 'sigue fallando', 'no lo arreglaron', 'no me lo arreglaron', 'sigue igual', 'garantia']],
  ['no_pedido', ['no pedi', 'no he pedido', 'no habia pedido', 'no autorice', 'sin autoriz', 'sin preguntar', 'sin consultar', 'sin avisar', 'no me avisaron', 'no me preguntaron', 'no lo pedi', 'que no queria', 'por su cuenta']],
  ['supera', [/mas (caro|cara|alto|alta) (que|de lo que)( decia| ponia)? el presupuesto/, /(supera|pasa|pasaba) (del|el) presupuesto/, /presupuesto (era|de|eran|decia|ponia)[^.]*(cobra|factura|pague|pagar)/, /(cobra|factura|pague)[^.]*presupuesto (era|de|eran|decia|ponia)/, 'mas que el presupuesto', 'mas de lo presupuestado', 'por encima del presupuesto']],
  ['sin_desglose', ['sin desglos', 'no viene desglos', 'no esta desglos', 'no me dan factura', 'no me dieron factura', 'no me quieren dar factura', 'sin factura', 'factura sin detalle', 'no detalla', 'sin detallar', 'solo pone el total']],
  ['sin_presupuesto', [/sin (?:darme|dar|hacerme|hacer|enseñarme|ensenarme|mandarme|pasarme)? ?(?:un |ningun |el )?presupuesto/, /no me (?:dieron|dio|hicieron|hizo|pasaron|paso|mandaron|mando) (?:un |ningun |el )?presupuesto/, 'sin presupuesto', 'no me dieron presupuesto', 'no me dio presupuesto', 'no hubo presupuesto', 'ningun presupuesto', 'sin decirme el precio', 'no me dijeron el precio', 'no me dijo el precio', 'sin precio', 'no me dijeron cuanto', 'no me dijo cuanto', 'sin avisarme del precio', 'nadie me dijo', 'sin decirme nada', 'sin decir nada', 'sin avisar del precio']],
  ['caro', ['caro', 'carisimo', 'abusivo', 'abuso', 'muchisimo', 'me parece mucho', 'una pasada', 'excesivo', 'cobrado de mas', 'cobraron de mas']],
]

// Importes: «1.250 €», «1250 euros», «300€», y si se está preguntando por un importe, también un número solo
const IMPORTE = /(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d{1,2}))?\s*(?:€|euros?|eur\b|pavos)/gi
const aNum = (ent: string, dec?: string) => Number(ent.replace(/[.\s]/g, '')) + (dec ? Number(dec) / 10 ** dec.length : 0)
export function importes(texto: string, solo = false): { v: number; i: number }[] {
  const out: { v: number; i: number }[] = []
  for (const m of texto.matchAll(IMPORTE)) { const v = aNum(m[1], m[2]); if (v > 0 && v < 1e6) out.push({ v, i: m.index ?? 0 }) }
  // «me cobraron 250 por…»: un número justo después de cobrar o pagar también es un importe
  if (!out.length) for (const m of texto.matchAll(/(?:cobr|pag|factur)\w*\s+(?:unos?\s+|casi\s+|mas de\s+|más de\s+)?(\d{1,3}(?:[.\s]\d{3})+|\d{2,})(?:,(\d{1,2}))?(?!\s*(?:km|kil|años|anos|meses|dias|días|horas|%))/gi)) { const v = aNum(m[1], m[2]); if (v > 0 && v < 1e6) out.push({ v, i: m.index ?? 0 }) }
  if (!out.length && solo) { const m = /(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d{1,2}))?/.exec(texto); if (m) { const v = aNum(m[1], m[2]); if (v > 0 && v < 1e6) out.push({ v, i: m.index }) } }
  return out
}

const NUMS: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, medio: 0.5, par: 2, unos: 2, unas: 2 }
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
// Meses que han pasado según lo que cuenta («hace 2 meses», «hace un año», «la semana pasada», «en octubre»)
export function hace(t: string, hoy = new Date()): number | undefined {
  const m = /hace\s+(?:(\d+|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|medio|un par de|unos|unas)\s+)?(?:de\s+)?(dias?|semanas?|mes(?:es)?|anos?)/.exec(t)
  if (m) { const n = m[1] ? Number(m[1]) || NUMS[m[1].replace('un par de', 'par')] || 1 : 1, u = m[2]; return u.startsWith('dia') ? n / 30 : u.startsWith('semana') ? n / 4.3 : u.startsWith('mes') ? n : n * 12 }
  if (/(la semana pasada|ayer|anteayer|esta semana|este mes|hace poco|el otro dia)/.test(t)) return 0.3
  if (/el (mes|ano) pasado/.test(t)) return t.includes('mes pasado') ? 1 : 12
  const mm = new RegExp(`\\ben (${MESES.join('|')})\\b`).exec(t)
  if (mm) { const i = MESES.indexOf(mm[1]), d = (hoy.getMonth() - i + 12) % 12; return d }
  return undefined
}

export type Arreglo = { t: string; set?: Estado; editar?: 'n' | 'm' | 'cobrado' | 'presupuesto' | 'que' }
export type Fallo = { grave: boolean; texto: string; arreglos: Arreglo[]; fecha?: boolean }
const e2 = (v: number) => `${Math.round(v * 100) / 100}`.replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €'

// Lo que no cuadra en el caso. Grave: con eso no tiene sentido el escrito (se avisa y no se prepara);
// el resto, un aviso para que lo revise. Cada uno trae cómo arreglarlo.
export function incoherencias(e: Estado, fechaCobro = '', hoy = new Date()): Fallo[] {
  const f: Fallo[] = [], h = habitualDe(e)
  const c = e.cobrado ?? 0, p = e.presupuesto ?? 0
  if (e.m === 'supera' && c > 0 && p > 0 && c <= p) f.push({ grave: true, texto: c === p ? `Te cobraron lo mismo que ponía el presupuesto (${e2(c)}). Por pasarse del presupuesto no hay nada que reclamar.` : `Te cobraron ${e2(c)} y el presupuesto era de ${e2(p)}: pagaste menos de lo presupuestado, así que por pasarse del presupuesto no hay nada que reclamar.`,
    arreglos: [...(c < p ? [{ t: 'Era al revés', set: { cobrado: p, presupuesto: c } }] : []), { t: 'Cambiar lo que me cobraron', editar: 'cobrado' as const }, { t: 'Cambiar el presupuesto', editar: 'presupuesto' as const }, { t: 'Es por otra cosa', editar: 'm' as const }] })
  if (e.m === 'sin_presupuesto' && p > 0) f.push({ grave: true, texto: `Dices que no te dijeron el precio, pero has puesto un presupuesto de ${e2(p)}. Si te dieron presupuesto, lo que cuenta es si te cobraron más que él.`,
    arreglos: [{ t: 'Sí me dieron presupuesto', set: { m: 'supera' } }, { t: 'No me dieron presupuesto', set: { presupuesto: 0 } }] })
  if (e.m === 'garantia') {
    const plazo = e.n === 'taller' ? '3 meses o 2.000 km' : '3 meses'
    if ((e.n === 'taller' || e.n === 'aparatos') && e.meses != null && e.meses > 3) f.push({ grave: true, texto: `Dices que la reparación fue hace unos ${Math.round(e.meses)} meses. La garantía de una reparación es de ${plazo}, así que por esa garantía ya no se puede reclamar. Las piezas nuevas que te pusieron sí tienen su propia garantía legal: pregunta por ella.`,
      arreglos: [{ t: 'Fue hace menos de 3 meses', set: { meses: 1 } }, { t: 'Es por otra cosa', editar: 'm' }] })
    else if (e.n === 'taller' && e.km != null && e.km > 2000) f.push({ grave: true, texto: `Dices que has hecho unos ${String(e.km).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} km desde la reparación. La garantía de un taller es de 3 meses o 2.000 km, lo que llegue antes, así que por esa garantía ya no se puede reclamar. Las piezas nuevas tienen su propia garantía legal: pregunta por ella.`,
      arreglos: [{ t: 'Son menos de 2.000 km', set: { km: 0 } }, { t: 'Es por otra cosa', editar: 'm' }] })
  }
  if (e.m === 'caro' && p > 0 && c > p) f.push({ grave: false, texto: `Te cobraron ${e2(c - p)} más de lo que ponía el presupuesto. Eso sí se puede reclamar: es mejor hacerlo por ahí que porque te parezca caro.`, arreglos: [{ t: 'Reclamar por eso', set: { m: 'supera' } }] })
  if ((e.m === 'caro' || e.m === 'sin_presupuesto') && h && !h.porHora && c > 0 && c <= h.hi && e.m === 'caro') f.push({ grave: false, texto: `Por lo que paga la gente por ${h.nombre.toLowerCase()}, lo que te cobraron entra dentro de lo normal. Si te dijeron el precio antes, es difícil reclamar solo por eso.`, arreglos: [] })
  // Importes que no encajan con el trabajo (un cero de más o de menos)
  if (h && !h.porHora && c > 0 && (c < h.lo * 0.08 || c > h.hi * 25)) f.push({ grave: false, texto: `¿Seguro que fueron ${e2(c)}? Por ${h.nombre.toLowerCase()} se suele pagar entre ${e2(Math.round(h.lo))} y ${e2(Math.round(h.hi))}. Revisa el importe por si sobra o falta una cifra.`, arreglos: [{ t: 'Cambiar el importe', editar: 'cobrado' }] })
  if (c >= 1e5 && !h) f.push({ grave: false, texto: `¿Seguro que fueron ${e2(c)}? Revisa el importe por si sobra alguna cifra.`, arreglos: [{ t: 'Cambiar el importe', editar: 'cobrado' }] })
  if (p > 0 && c > 0 && p > c * 20) f.push({ grave: false, texto: `El presupuesto (${e2(p)}) es muchísimo más alto que lo que te cobraron (${e2(c)}). Revisa los dos importes.`, arreglos: [{ t: 'Cambiar el presupuesto', editar: 'presupuesto' }] })
  // El negocio y el trabajo no casan (un taller que hace un empaste)
  if (e.n && e.sector) { const n = negocioDe(e.sector); if (n !== e.n && !(e.n === 'otro' && n !== 'taller') && !(e.n === 'aparatos' && n === 'otro' && e.sector === 'hogar')) {
    const op = OPCIONES.find(o => o.sector === e.sector && o.k === e.k)
    f.push({ grave: false, texto: `Has dicho que fue ${({ taller: 'un taller', aparatos: 'un servicio técnico', otro: 'otro servicio' } as const)[e.n]}, pero ${op ? `«${op.nombre.toLowerCase()}»` : 'el trabajo'} suele ser de ${({ taller: 'un taller', aparatos: 'un servicio técnico', otro: 'otro tipo de negocio' } as const)[n]}. La norma cambia según quién lo hizo.`, arreglos: [{ t: 'Cambiar quién lo hizo', editar: 'n' }, { t: 'Cambiar el trabajo', editar: 'que' }] })
  } }
  // Fechas
  if (fechaCobro) {
    const d = new Date(fechaCobro + 'T12:00:00'), dias = (hoy.getTime() - d.getTime()) / 864e5
    if (dias < -1) f.push({ grave: false, fecha: true, texto: 'La fecha del cobro es posterior a hoy. Pon el día en que te lo cobraron.', arreglos: [] })
    else if (dias > 365) f.push({ grave: false, fecha: true, texto: 'Hace más de un año del cobro. Algunas comunidades ponen plazo para reclamar en consumo: pregunta antes en tu oficina de consumo.', arreglos: [] })
  }
  return f
}

// El trabajo concreto (para lo que paga la gente): el que mejor encaja con lo que cuenta
// Palabras de la reclamación en sí, que no dicen qué trabajo fue (si no, «factura» acaba en la factura de la luz)
const VACIAS = new Set(['factura', 'facturas', 'presupuesto', 'presupuestos', 'cobro', 'cobrado', 'cobraron', 'cobro', 'cobra', 'cobran', 'me', 'han', 'euros', 'euro', 'pague', 'pagar', 'pagado', 'precio', 'total', 'importe', 'reclamar', 'reclamacion', 'caro', 'mucho', 'dieron', 'dijeron', 'puesto', 'pedi', 'domingo', 'noche', 'festivo', 'urgencia', 'urgente', 'reforma', 'reformas', 'obra', 'arreglo', 'arreglaron', 'reparacion', 'taller', 'tecnico'])
const GENERICAS = new Set(['cambiar', 'cambio', 'poner', 'arreglar', 'reparar', 'reparacion', 'instalar', 'revision', 'precio', 'factura'])
const URGENCIA = ['domingo', 'festivo', 'noche', 'madrugada', 'urgencia', 'urgente', '24 horas', 'de madrugada', 'fin de semana']
export function trabajoDe(texto: string, sector?: string): Opcion | undefined {
  const t = norm(texto).split(/\s+/).filter(p => p && !VACIAS.has(p) && !/^\d/.test(p)).join(' ')
  // Si nombra el sector («el dentista», «el fontanero»), se busca solo dentro de él
  const tt = ' ' + norm(texto) + ' '
  const sec = sector || SECTORES.filter(x => x.k !== 'seguros').map(x => ({ k: x.k, l: Math.max(0, ...x.claves.filter(c => c.length > 4 && !GENERICAS.has(norm(c)) && tt.includes(' ' + norm(c))).map(c => c.length)) })).filter(x => x.l).sort((a, b) => b.l - a.l)[0]?.k
  const op = sugerir(t, sec, 3)[0]
  if (!op) return undefined
  // Un domingo o de noche: si el trabajo tiene precio de urgencia, se compara con ese
  const urg = tiene(' ' + norm(texto) + ' ', URGENCIA) && OPCIONES.find(o => o.sector === op.sector && o.k === `${op.k}_urgencia`)
  return urg || op
}

export function leer(texto: string, antes: Estado, pendiente?: Pregunta['campo']): Estado {
  const t = ' ' + norm(texto) + ' ', e: Estado = { ...antes }
  if (!e.n) e.n = tiene(t, TALLER) ? 'taller' : tiene(t, APARATOS) ? 'aparatos' : tiene(t, OTRO) ? 'otro' : undefined
  for (const [m, xs] of MOT) if (tiene(t, xs) && (!e.m || e.m === 'caro')) { e.m = m; break }
  const xs = importes(texto, pendiente === 'cobrado' || pendiente === 'presupuesto')
  if (xs.length) {
    if (pendiente === 'presupuesto') e.presupuesto = xs[0].v
    else if (xs.length >= 2) {
      // Con dos importes: el que va con «presupuesto» es el presupuesto; el otro, lo cobrado
      const ip = t.indexOf('presupuest'), cerca = ip >= 0 ? [...xs].sort((a, b) => Math.abs(a.i - ip) - Math.abs(b.i - ip))[0] : null
      if (cerca) { e.presupuesto = cerca.v; e.cobrado = xs.find(x => x !== cerca)!.v; if (!e.m || e.m === 'caro') e.m = e.cobrado > e.presupuesto ? 'supera' : e.m }
      else e.cobrado = Math.max(...xs.map(x => x.v))
    } else if (!e.cobrado || pendiente === 'cobrado') e.cobrado = xs[0].v
  }
  // Cuánto hace: «hace dos meses», «hace un año», «en octubre»; y los km desde la reparación
  const desde = hace(t); if (desde != null) e.meses = desde
  const km = /(\d{1,3}(?:[.\s]\d{3})+|\d+)\s*(?:km|kilometros)\b/.exec(t); if (km) e.km = Number(km[1].replace(/[.\s]/g, ''))
  // El trabajo: si hay uno claro, da el sector (y el tipo de negocio si aún no se sabe)
  if (!e.k) {
    const op = trabajoDe(texto, e.sector || (e.n === 'taller' ? 'talleres' : undefined))
    if (op && norm(texto).split(/\s+/).some(p => p.length > 3 && !VACIAS.has(p) && (norm(op.nombre).includes(p) || op.claves.some(c => c.includes(p))))) {
      e.sector = op.sector; e.k = op.k; e.que = e.que || `el trabajo de ${op.nombre.toLowerCase().replace(/\s*\(.*\)/, '')}`
      if (!e.n) e.n = negocioDe(op.sector)
    }
  }
  return e
}

// Lo que se paga normalmente por ese trabajo, con nuestros precios (facturas, presupuestos y tarifas)
export function habitualDe(e: Estado): { med: number; lo: number; hi: number; n: number; pocos: boolean; nombre: string; ruta: string; porHora: boolean } | null {
  if (!e.sector || !e.k) return null
  const f = fichas(e.sector).find(x => x.k === e.k), op = OPCIONES.find(o => o.sector === e.sector && o.k === e.k)
  if (!f?.habitual || !op) return null
  return { med: f.habitual.med, lo: f.habitual.lo, hi: f.habitual.hi, n: f.total, pocos: !!f.habitual.pocos, nombre: op.nombre, ruta: `${e.sector}/${e.k}`, porHora: !!f.porHora }
}

const NEG_CORTO: [Negocio, string][] = [['taller', 'Un taller'], ['aparatos', 'Un servicio técnico'], ['otro', 'Otro (fontanero, dentista…)']]
const MOT_CORTO: [Motivo, string][] = [['sin_presupuesto', 'No me dijeron el precio'], ['supera', 'Más que el presupuesto'], ['no_pedido', 'Cosas que no pedí'], ['garantia', 'Ha vuelto a fallar'], ['sin_desglose', 'Sin factura detallada'], ['caro', 'Me parece caro']]

// La siguiente pregunta: solo lo imprescindible, y nunca dos veces lo mismo (hechas)
export function siguiente(e: Estado, hechas: Set<string>): Pregunta {
  if (!e.n && !hechas.has('n')) return { campo: 'n', texto: '¿Quién te lo cobró?', opciones: NEG_CORTO.map(([n, t]) => ({ t, set: { n } })) }
  if (!e.m && !hechas.has('m')) return { campo: 'm', texto: '¿Qué pasó exactamente?', opciones: MOT_CORTO.map(([m, t]) => ({ t, set: { m } })) }
  if (!e.cobrado && !hechas.has('cobrado')) return { campo: 'cobrado', texto: '¿Cuánto te cobraron en total?', opciones: [{ t: 'Prefiero no decirlo', set: {} }] }
  if (e.m === 'supera' && !e.presupuesto && !hechas.has('presupuesto')) return { campo: 'presupuesto', texto: '¿Y cuánto ponía el presupuesto que aceptaste?', opciones: [{ t: 'No lo tengo a mano', set: {} }] }
  return { campo: 'listo', texto: '', opciones: [] }
}

// Ejemplos para empezar (son ejemplos, no casos de nadie)
export const EJEMPLOS = [
  'El taller me cobró 1.400 € por el embrague y no me dio presupuesto',
  'Me arreglaron la lavadora hace un mes y ha vuelto a fallar',
  'El presupuesto de la reforma era de 6.000 € y la factura es de 7.400 €',
  'El cerrajero me cobró 380 € un domingo por abrir la puerta',
]
