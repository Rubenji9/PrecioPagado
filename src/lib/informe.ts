// Título y descripción del Informe Precio Pagado 2026 (la página está en components/pp/Informe.tsx)
import D from '@/data/informe2026.json'
import { numero } from './catalogo'
const exacto = (v: number) => v.toLocaleString('es-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'
export const TITULO_INFORME = 'Informe Precio Pagado 2026: lo que se cobra, y lo que se cobra de más'
export const DESCRIPCION_INFORME = `Una nota simple que cuesta ${exacto(D.notaSimple.oficial.p)} en la sede oficial se ha llegado a pagar a ${exacto(D.notaSimple.max)} en webs intermediarias. Tres hallazgos con ${numero(D.totales.precios)} precios reales y sus fuentes.`
