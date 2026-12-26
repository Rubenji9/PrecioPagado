// «Da para recibir»: lo que solo tenemos nosotros, las facturas que sube la gente, se ve completo
// (desglose, zona y mes) cuando tú también aportas. Todo lo demás sigue abierto: lo normal, los rangos
// y cada precio de referencia con su fuente. Sin cuentas: se recuerda en este navegador.
// - Subir una factura (o sumar tus seguros) da acceso completo durante un año.
// - Sin haber aportado, se pueden abrir 3 facturas al mes para ver cómo es.
import { useEffect, useState } from 'react'
import { misEnvios } from './firebase'

const ANO = 365 * 864e5, MES = 30 * 864e5
export const VISTAS_GRATIS = 3
const CLAVE = 'pp-acceso', VISTAS = 'pp-vistas'
const lee = <T,>(k: string, v: T): T => { try { const x = localStorage.getItem(k); return x ? JSON.parse(x) as T : v } catch { return v } }
const escribe = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* modo privado */ } }
const avisar = () => dispatchEvent(new Event('pp-acceso'))
// ?sin-acceso: ver la web como quien aún no ha aportado (para revisarla). Dura hasta recargar sin él.
const PREVIA = typeof location !== 'undefined' && /[?&]sin-acceso\b/.test(location.search)
const vistasPrevia: string[] = []

export type Acceso = { completo: boolean; hasta: number; por: string; libres: number; vistas: string[] }
export function acceso(): Acceso {
  if (PREVIA) return { completo: false, hasta: 0, por: '', libres: Math.max(0, VISTAS_GRATIS - vistasPrevia.length), vistas: [...vistasPrevia] }
  const guardado = lee<{ hasta: number; por: string } | null>(CLAVE, null)
  const ultimo = Math.max(0, ...misEnvios().map(e => e.t || 0))
  const hasta = Math.max(guardado?.hasta ?? 0, ultimo ? ultimo + ANO : 0)
  const vs = lee<{ id: string; t: number }[]>(VISTAS, []).filter(v => Date.now() - v.t < MES)
  return { completo: hasta > Date.now(), hasta, por: guardado && guardado.hasta >= hasta ? guardado.por : 'factura', libres: Math.max(0, VISTAS_GRATIS - vs.length), vistas: vs.map(v => v.id) }
}
// Al subir una factura o sumar tus seguros
export function darAcceso(por: 'factura' | 'seguros') { escribe(CLAVE, { hasta: Date.now() + ANO, por }); avisar() }
// Abrir una factura sin haber aportado (gasta una de las gratis; volver a la misma no gasta)
export function verGratis(id: string) {
  const a = acceso()
  if (a.completo || a.vistas.includes(id)) return true
  if (!a.libres) return false
  if (PREVIA) { vistasPrevia.push(id); avisar(); return true }
  escribe(VISTAS, [...lee<{ id: string; t: number }[]>(VISTAS, []).filter(v => Date.now() - v.t < MES), { id, t: Date.now() }]); avisar()
  return true
}
export function useAcceso() {
  const [a, setA] = useState(acceso)
  useEffect(() => { const f = () => setA(acceso()); addEventListener('pp-acceso', f); addEventListener('storage', f); return () => { removeEventListener('pp-acceso', f); removeEventListener('storage', f) } }, [])
  return a
}
// Identificador estable de una factura publicada (para recordar cuáles se han abierto)
export const idFactura = (x: { sector: string; k: string; p: number; fe: string; l: string }) => `${x.sector}/${x.k}/${Math.round(x.p)}/${x.fe}/${x.l}`
export const fechaHasta = (t: number) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
