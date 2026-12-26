// Suma a los datos de la web los precios publicados desde facturas de usuarios.
// Así todas las páginas, gráficos, buscador y comprobador usan también los precios nuevos.
import { REGISTROS, TRABAJOS, type Registro } from './datos'
import { FUENTES, precioComparable, porUnidad } from './fuentes'
import { firebaseActivo, leerPublicados, type Publicado } from './firebase'
import { nombreProvincia } from './geo'

const TALLER = ['independiente', 'oficial', 'cadena']
let cargado = false

// Solo para probar en local (localhost con ?prueba-facturas): facturas inventadas, nunca en la web publicada
const PRUEBA = (): (Publicado & { id: string })[] => [
  { id: 'prueba1', sector: 'dentistas', clave: 'empaste', subtipo: '', nombre: 'Empaste de composite', precio: 70, unidades: 1, lineas: [{ concepto: 'Empaste', precio: 60 }, { concepto: 'Anestesia', precio: 10 }], detalle: '', zona: 'Getafe', zonaId: '', provincia: '28', tipoTaller: '', mes: 10, anio: 2026, deFactura: 1, envio: 'p1' },
  { id: 'prueba2', sector: 'veterinarios', clave: 'vacuna', subtipo: '', nombre: 'Vacuna anual del perro', precio: 42, unidades: 1, lineas: [{ concepto: 'Vacuna', precio: 32 }, { concepto: 'Consulta', precio: 10 }], detalle: '', zona: 'Alcalá de Henares', zonaId: '', provincia: '28', tipoTaller: '', mes: 11, anio: 2026, deFactura: 1, envio: 'p2' },
  { id: 'prueba3', sector: 'talleres', clave: 'embrague', subtipo: '', nombre: 'Cambio de embrague', precio: 880, unidades: null, lineas: [{ concepto: 'Kit de embrague', precio: 420 }, { concepto: 'Mano de obra', precio: 460 }], detalle: 'Utilitario diésel de 2015', zona: 'Móstoles', zonaId: '', provincia: '28', tipoTaller: 'independiente', mes: 9, anio: 2026, deFactura: 1, envio: 'p3' },
  { id: 'prueba4', sector: 'dentistas', clave: 'limpieza', subtipo: '', nombre: 'Limpieza dental', precio: 55, unidades: 1, lineas: [], detalle: '', zona: 'Sabadell', zonaId: '', provincia: '08', tipoTaller: '', mes: 12, anio: 2026, deFactura: 1, envio: 'p4' },
] as unknown as (Publicado & { id: string })[]
export async function cargarPublicados(): Promise<number> {
  const prueba = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /prueba-facturas/.test(location.search)
  if (cargado || (!prueba && (!firebaseActivo || location.protocol !== 'https:' || /claude/.test(location.hostname)))) return 0
  cargado = true
  const ps = prueba ? PRUEBA() : await leerPublicados()
  let n = 0
  for (const p of ps) {
    const fe = `${p.anio}-${String(p.mes).padStart(2, '0')}`
    // Lugar legible que el mapa sabe ubicar: «Getafe, Madrid»
    const lugar = [p.zona, p.provincia ? nombreProvincia(p.provincia) : ''].filter(Boolean).join(', ')
    const nota = p.deFactura > 1 ? `Uno de los ${p.deFactura} trabajos de la misma factura.` : ''
    const desglose = p.lineas?.length ? ` Incluye: ${p.lineas.map(l => l.concepto).join(', ')}.` : ''
    if (p.sector === 'talleres' && TRABAJOS.some(t => t.k === p.clave)) {
      const r: Registro = {
        g: p.clave, t: p.subtipo || TRABAJOS.find(t => t.k === p.clave)!.nombre, d: p.nombre + (p.unidades ? ` (${p.unidades} uds.)` : ''),
        c: p.detalle, tt: TALLER.includes(p.tipoTaller) ? p.tipoTaller : 'desconocido', ca: '', l: lugar,
        p: p.precio, mn: null, mx: null, iva: 'si', mo: null, h: null, ph: null, pz: null,
        tr: 'factura_pagada', fe, fp: '', fu: 'Factura subida a Precio Pagado', u: '', n: (nota + desglose).trim(), zi: p.zonaId || '',
      }
      REGISTROS.push(r); n++
    } else if (FUENTES[p.sector]?.items.some(t => t.k === p.clave)) {
      const unit = porUnidad(p.sector, p.clave) && p.unidades && p.unidades > 1
      FUENTES[p.sector].datos.push({ id: p.id, t: p.clave, d: p.nombre + (unit ? ` (${p.unidades} × ${precioComparable(p.sector, p.clave, p.precio, p.unidades).toLocaleString('es-ES')} €; ${p.precio.toLocaleString('es-ES')} € en total)` : ''), p: precioComparable(p.sector, p.clave, p.precio, p.unidades), g: 'pagado', tp: 'pagado', c: 'no consta', l: lugar || 'No consta', ce: '', f: fe, fu: p.origen === 'recibo' ? 'Recibo leído en Tus seguros' : 'Factura subida a Precio Pagado', u: '', n: (nota + desglose).trim(), zi: p.zonaId || '' })
      n++
    }
  }
  return n
}
