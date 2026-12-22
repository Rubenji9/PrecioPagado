// Municipios de España (8.200): nombre, código INE, posición en el mapa y lon/lat para medir distancias.
// Se cargan al abrir el mapa (public/municipios.json, unos 160 KB), no con la web.
import { conRutas } from './ruta'

export type Muni = { n: string; o: string; id: string; prov: string; x: number; y: number; lon: number; lat: number } // n: nombre corto para mostrar; o: el oficial
let carga: Promise<Muni[]> | null = null
export function cargarMunicipios(): Promise<Muni[]> {
  carga ??= fetch(conRutas ? '/municipios.json' : 'municipios.json')
    .then(r => r.ok ? r.json() : [])
    .then((xs: [string, string, number, number, number, number][]) => xs.map(([o, id, x, y, lon, lat]) => ({ n: /^Pamplona/.test(o) ? 'Pamplona' : o.includes('/') ? o.split('/').pop()! : o, o, id, prov: id.slice(0, 2), x, y, lon, lat })))
    .catch(() => [])
  return carga
}

export const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim()

// Índice por nombre: también cada mitad de los nombres dobles ("Alacant/Alicante") y sin artículo ("Rozas de Madrid")
export function indice(ms: Muni[]) {
  const ix = new Map<string, Muni[]>()
  const pon = (k: string, m: Muni) => { if (!k) return; const l = ix.get(k) ?? []; if (!l.includes(m)) l.push(m); ix.set(k, l) }
  for (const m of ms) {
    for (const parte of m.o.split('/')) { const k = norm(parte); pon(k, m); pon(k.replace(/^(el|la|los|las|l|o|a|os|as|es|sa) /, ''), m) }
  }
  return ix
}

// El municipio de un texto de lugar ("Algete", "Las Rozas, Madrid", "Valencia"): busca cada trozo,
// sin contar lo que va entre paréntesis (suele ser la provincia). Si hay varios con ese nombre, el de la provincia.
export function municipioDe(ix: Map<string, Muni[]>, lugar: string, prov?: string): Muni | null {
  if (!lugar || /^(no consta|espana)$/i.test(norm(lugar))) return null
  const sinPar = lugar.replace(/\([^)]*\)/g, ' ')
  for (const trozo of sinPar.split(/[,;·]| - /)) {
    const k = norm(trozo); if (k.length < 3) continue
    const c = ix.get(k) ?? ix.get(k.replace(/^(el|la|los|las) /, ''))
    // "Las Rozas" → "Las Rozas de Madrid" (si solo hay uno así en la provincia)
    if (!c?.length) {
      const pre = [...ix.entries()].filter(([n]) => n.startsWith(k + ' de ')).flatMap(([, ms]) => ms).filter(m => !prov || m.prov === prov)
      const unicos = [...new Set(pre)]
      if (unicos.length === 1) return unicos[0]
      continue
    }
    const enProv = prov ? c.filter(m => m.prov === prov) : c
    if (enProv.length === 1) return enProv[0]
    if (!prov && c.length === 1) return c[0]
    // Nombre de capital que coincide con su provincia (Madrid, Barcelona…): la capital
    if (enProv.length > 1) return enProv.sort((a, b) => a.id.localeCompare(b.id))[0]
  }
  return null
}

// Distancia en km entre dos municipios
export function km(a: Muni, b: Muni) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}
