// Guías de cada trabajo ("Cuánto cuesta cambiar el embrague"): el texto que explica está en src/data/guias.json
// y no lleva ninguna cifra escrita a mano. Todo número (lo habitual, la franja, cuántos precios, el año) se calcula
// aquí con los datos del momento, así que la guía no se queda vieja aunque nadie la toque.
import datos from '@/data/guias.json'
import { eur, redondo } from './datos'
import { numero, type Ficha } from './catalogo'

export type Fuente = { t: string; u: string }
export type Guia = {
  titulo: string            // como lo busca la gente, sin año: «Cuánto cuesta cambiar el embrague»
  intro: string             // 2-3 frases: qué es y por qué varía tanto el precio
  incluye: string[]         // de qué se compone el precio
  depende: [string, string][] // factor y explicación
  caro: string[]            // señales de que te cobran de más (o de que el precio no es comparable)
  preguntas: string[]       // qué preguntar antes de aceptar
  faq: { p: string; r: string }[]
  fuentes: Fuente[]
  revisado: string          // AAAA-MM: última vez que se comprobó el texto y sus enlaces
}
type Sectorial = { derechos: string[]; fuentes: Fuente[] }
const D = datos as unknown as { sectores: Record<string, Sectorial>; trabajos: Record<string, Guia> }

export const guiaDe = (sector: string, k: string): Guia | null => D.trabajos[`${sector}/${k}`] ?? null
export const derechosDe = (sector: string): Sectorial | null => D.sectores[sector] ?? null
export const rutasConGuia = () => Object.keys(D.trabajos)

const rango = (lo: number, hi: number) => redondo(lo) === redondo(hi) ? eur(redondo(lo)) : `${numero(lo)} y ${eur(redondo(hi))}`
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const mesTexto = (am: string) => { const [a, m] = am.split('-'); return `${MESES[+m - 1]} de ${a}` }

// La respuesta en una o dos frases, con los datos de ahora (lo primero que lee quien llega desde Google)
export function respuesta(f: Ficha): string {
  const h = f.habitual, hora = f.porHora ? ' la hora' : ''
  const { desde, hasta } = f.a.periodo, periodo = !desde ? '' : desde === hasta ? ` de ${desde}` : ` de ${desde} a ${hasta}`
  const base = `${f.total} ${f.total === 1 ? 'precio' : 'precios'}${f.pagados ? `, ${f.pagados} ${f.pagados === 1 ? 'pagado' : 'pagados'} de verdad` : ''}`
  const n = f.a.s?.n ?? f.total
  // Si la franja es un solo precio («entre 70 €» no se dice): se dice el precio
  const igual = (lo: number, hi: number) => redondo(lo) === redondo(hi)
  if (h && !h.pocos) return `Lo habitual es ${eur(redondo(h.med))}${hora}: ${igual(h.lo, h.hi) ? 'es lo que paga la mayoría' : `la mitad de la gente paga entre ${rango(h.lo, h.hi)}${hora}`}. Calculado con ${n} precios comparables${periodo}.`
  if (h) return `Con los casos que tenemos, se ha pagado ${igual(h.lo, h.hi) ? '' : 'entre '}${rango(h.lo, h.hi)}${hora}. Son pocos todavía (${base}): tómalo como orientación.`
  if (f.orientativo?.soloReclamaciones) return `Aún no tenemos facturas pagadas ni tarifas publicadas: solo cobros denunciados en reclamaciones públicas de consumo (${base}).`
  if (f.orientativo) return `${igual(f.orientativo.lo, f.orientativo.hi) ? `La referencia que tenemos es de ${rango(f.orientativo.lo, f.orientativo.hi)}` : `Las referencias que tenemos están entre ${rango(f.orientativo.lo, f.orientativo.hi)}`}${hora}. ${f.pagados ? 'Aún hay pocos precios comparables' : 'Aún no hay facturas pagadas: son tarifas y presupuestos publicados'} (${base}), así que tómalo como orientación.`
  return `Tenemos ${base}.`
}
// El año solo sale si hay precios de este año: «precios reales en 2027» tiene que ser verdad
export const tituloGuia = (g: Guia, f?: Ficha, ano = new Date().getFullYear()) => `${g.titulo}: precios reales${f?.a.periodo.hasta === ano ? ` en ${ano}` : ''}`
