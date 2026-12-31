import { eventoGA } from './analitica'
// Medición anónima, sin cookies ni identificadores: solo contamos qué pasa (visitas, comprobaciones,
// envíos) y de qué web viene la gente. No se guarda IP ni nada que identifique a la persona.
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore/lite'
import { firebaseActivo, appFirebase } from './firebase'
import { rutaActual } from './ruta'
import { logroDeEvento, marcarLogro } from './logros'

export type Evento = 'comparar_presupuestos' | 'lote_facturas' | 'ya_pagado' | 'pendiente_factura' | 'seguros_texto' | 'seguros_plan' | 'seguros_recibo' | 'seguros_pregunta' | 'seguros_aporte' | 'visita' | 'story' | 'insertar' | 'boletin' | 'vista' | 'comprobar' | 'compartir' | 'abrir_compartido' | 'subir_enviado' | 'avisame' | 'presupuesto' | 'alerta' | 'sin_resultado' | 'sugerencia' | 'recordatorio' | 'asesor_seguros' | 'banco_comisiones' | 'renovacion_seguro' | 'subida_seguro' | 'seguir_factura' | 'mis_facturas' | 'acceso_vista' | 'acceso_subir' | 'acceso_dado' | 'provincia_ver' | 'provincia_mapa' | 'provincia_trabajo' | 'provincia_subir' | 'calculadora' | 'reclamar' | 'salida'
const produccion = () => firebaseActivo && location.protocol === 'https:' && /(^|\.)preciopagado\.es$/.test(location.hostname)

// De dónde viene: ?utm_source=instagram, ?ref=compartido o la web anterior (solo el dominio)
const origen = (() => {
  try {
    const q = new URLSearchParams(location.search)
    const v = q.get('utm_source') || q.get('ref')
    if (v) return v.toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40)
    const r = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''
    return r && r !== location.hostname ? r.slice(0, 40) : 'directo'
  } catch { return 'directo' }
})()
const movil = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 640px)').matches
const corto = (v: unknown) => String(v ?? '').slice(0, 40)

export function medir(tipo: Evento, datos: { sector?: string; k?: string; veredicto?: string; conPrecio?: boolean; n?: number } = {}) {
  eventoGA(tipo, datos) // también a Google Analytics, solo si la persona lo ha aceptado
  const l = logroDeEvento(tipo); if (l && !(tipo === 'pendiente_factura' && datos.veredicto === 'visto')) marcarLogro(l) // para los hitos, solo en este navegador
  if (!produccion()) return
  try {
    const app = appFirebase()
    const h = rutaActual(), pagina = h.startsWith('c=') ? 'compartido' : corto(h.split(/[=.?]/)[0] || 'inicio')
    void addDoc(collection(getFirestore(app), 'eventos'), {
      tipo, sector: corto(datos.sector), k: corto(datos.k), veredicto: corto(datos.veredicto), conPrecio: !!datos.conPrecio, n: Math.min(99, Math.max(0, Math.round(datos.n ?? 0))),
      origen, pagina, movil, t: serverTimestamp(),
    }).catch(() => {})
  } catch { /* la medición nunca debe romper la web */ }
}

// Texto libre de una búsqueda o sugerencia, sin emails, teléfonos ni importes, y corto (va en "k")
export const textoLibre = (t: string) => t.replace(/\S+@\S+/g, ' ').replace(/\d[\d.,\s]*(€|eur(os)?)?/gi, ' ').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 40)
