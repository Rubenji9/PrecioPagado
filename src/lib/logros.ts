// Lo que has hecho en la web desde este navegador (comprobar un precio, comparar presupuestos, compartir…), para
// los hitos de «Tus aportaciones». Vive solo en este navegador: no sale de aquí ni identifica a nadie.
export type Logro = 'comprobar' | 'presupuesto' | 'comparar' | 'compartir' | 'aviso' | 'pendiente'
const CLAVE = 'pp-logros'
const DE_EVENTO: Record<string, Logro> = { comprobar: 'comprobar', presupuesto: 'presupuesto', comparar_presupuestos: 'comparar', compartir: 'compartir', story: 'compartir', avisame: 'aviso', pendiente_factura: 'pendiente', ya_pagado: 'pendiente' }

export function leerLogros(): Record<string, number> {
  try { const x = JSON.parse(localStorage.getItem(CLAVE) || '{}'); return x && typeof x === 'object' ? x : {} } catch { return {} }
}
export function marcarLogro(l: Logro) {
  try { const x = leerLogros(); x[l] = (x[l] || 0) + 1; localStorage.setItem(CLAVE, JSON.stringify(x)) } catch { /* sin almacenamiento */ }
}
export const logroDeEvento = (tipo: string) => DE_EVENTO[tipo]

// Hitos ya vistos: los nuevos se celebran una vez
const VISTOS = 'pp-hitos-vistos'
export function hitosVistos(): Set<string> { try { return new Set(JSON.parse(localStorage.getItem(VISTOS) || '[]')) } catch { return new Set() } }
export function guardarHitosVistos(ids: string[]) { try { localStorage.setItem(VISTOS, JSON.stringify(ids)) } catch { /* sin almacenamiento */ } }
