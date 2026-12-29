// Chat de /reclamar: entiende lo que cuenta la persona y pregunta solo lo que falta para saber si puede reclamar.
// Funciona sin IA (este lector local, con palabras clave e importes) y, en la web publicada, la IA lo afina
// (entenderReclamacion). Lo que se escribe no se guarda en ningún sitio.
import { norm } from './municipios'
import { OPCIONES, sugerir, type Opcion } from './comprobar'
import { SECTORES } from './datos'
import { fichas } from './catalogo'
import { negocioDe, type Motivo, type Negocio } from './reclamar'

export type Estado = { n?: Negocio; m?: Motivo; sector?: string; k?: string; que?: string; cobrado?: number; presupuesto?: number; fecha?: string }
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
  ['sin_presupuesto', ['sin presupuesto', 'no me dieron presupuesto', 'no me dio presupuesto', 'no hubo presupuesto', 'ningun presupuesto', 'sin decirme el precio', 'no me dijeron el precio', 'no me dijo el precio', 'sin precio', 'no me dijeron cuanto', 'no me dijo cuanto', 'sin avisarme del precio', 'nadie me dijo', 'sin decirme nada', 'sin decir nada', 'sin avisar del precio']],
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
