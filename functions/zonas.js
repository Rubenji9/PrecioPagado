// Zonas aproximadas: dónde se pagó cada precio sin señalar a ningún negocio.
//
// Regla (como el secreto estadístico): una zona solo se enseña si en ella hay precios de al menos 3 negocios
// distintos del mismo sector. Si en un municipio no llega, se junta con los de alrededor; si aun así no llega,
// con el resto de su provincia o de su comunidad. Las zonas son una partición: todos los precios de una zona
// llevan la misma etiqueta, así que la etiqueta no delata de qué municipio salió cada uno.
//
// El municipio exacto y el negocio (resumido en una huella, nunca el nombre) solo se guardan en el servidor,
// en la colección privada «ubicaciones». En público solo sale la zona.
//
// La web hace lo mismo con los datos de referencia cuando no tiene las zonas del servidor (src/lib/zonasPrecios.ts).
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const MINIMO = 3          // negocios distintos por zona
const RADIO = 30                 // km para juntar municipios cercanos
const RADIO_UNIR = 40            // km para unir lo que sobre a una zona ya hecha
const PESO_REFERENCIA = 0.5      // un precio de foro u OCU cuenta medio negocio (no sabemos cuál es)

const crudo = JSON.parse(readFileSync(new URL('./municipios.json', import.meta.url))) // [oficial, ine, x, y, lon, lat]
export const MUNIS = crudo.map(([o, id, x, y, lon, lat]) => ({ n: /^Pamplona/.test(o) ? 'Pamplona' : o.includes('/') ? o.split('/').pop() : o, o, id, prov: id.slice(0, 2), x, y, lon, lat }))
const POR_ID = new Map(MUNIS.map(m => [m.id, m]))
export const muni = id => POR_ID.get(id) ?? null

export const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim()
const IX = new Map()
for (const m of MUNIS) for (const parte of m.o.split('/')) {
  const k = norm(parte)
  for (const kk of [k, k.replace(/^(el|la|los|las|l|o|a|os|as|es|sa) /, '')]) { if (!kk) continue; const l = IX.get(kk) ?? []; if (!l.includes(m)) l.push(m); IX.set(kk, l) }
}

// Igual que municipioDe() de la web: busca cada trozo del texto ("Las Rozas, Madrid"); si hay varios, el de la provincia
export function municipioDe(lugar, prov) {
  if (!lugar || /^(no consta|espana)$/.test(norm(lugar))) return null
  for (const trozo of String(lugar).replace(/\([^)]*\)/g, ' ').split(/[,;·]| - /)) {
    const k = norm(trozo); if (k.length < 3) continue
    let c = IX.get(k) ?? IX.get(k.replace(/^(el|la|los|las) /, ''))
    if (!c?.length) {
      const pre = [...new Set([...IX.entries()].filter(([n]) => n.startsWith(k + ' de ')).flatMap(([, ms]) => ms).filter(m => !prov || m.prov === prov))]
      if (pre.length === 1) return pre[0]
      continue
    }
    const enProv = prov ? c.filter(m => m.prov === prov) : c
    if (enProv.length === 1) return enProv[0]
    if (!prov && c.length === 1) return c[0]
    if (enProv.length > 1) return [...enProv].sort((a, b) => a.id.localeCompare(b.id))[0]
  }
  return null
}
// La provincia de un texto de lugar, por el nombre de la provincia ("Bilbao, Bizkaia" → 48)
export function provinciaDe(lugar, provincias) {
  const t = norm(lugar)
  for (const [c, p] of Object.entries(provincias || {})) for (const nombre of String(p.nombre || '').split('/')) { const k = norm(nombre); if (k && new RegExp(`(^| )${k}( |$)`).test(t)) return c }
  return ''
}

const CENTROS = new Map()
function centroProv(c) {
  if (!CENTROS.has(c)) { const ms = MUNIS.filter(m => m.prov === c), n = ms.length || 1, f = k => ms.reduce((a, m) => a + m[k], 0) / n; CENTROS.set(c, { lon: f('lon'), lat: f('lat'), x: f('x'), y: f('y') }) }
  return CENTROS.get(c)
}
export function km(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

// Huella del negocio: el nombre normalizado, sin forma jurídica. Sirve solo para contar negocios distintos.
export function huellaNegocio(nombre, respaldo) {
  const t = norm(nombre).replace(/\b(s ?l ?u?|s ?a|s ?c ?p?|c ?b|sociedad limitada|slne|scoop)\b/g, '').replace(/\s+/g, ' ').trim()
  return createHash('sha256').update(t.length >= 3 ? `n:${t}` : `e:${respaldo}`).digest('hex').slice(0, 16)
}

// Partición de un sector. puntos: [{ muni: id del municipio, prov, negocio: huella, ref: true si es de referencia }]
// provincias: { '28': { nombre, ccaa } }, comunidades: { '13': 'Comunidad de Madrid' }
export function particion(sector, puntos, provincias = {}, comunidades = {}) {
  const porMuni = new Map() // id → { m, negocios: Set, refs, precios }
  const soloProv = new Map() // provincia → { negocios: Set, refs, precios }: precios de los que solo se sabe la provincia
  for (const p of puntos) {
    const m = p.muni && muni(p.muni)
    if (!m) { if (!p.prov) continue; const e = soloProv.get(p.prov) ?? { negocios: new Set(), refs: 0, precios: 0 }; if (p.ref) e.refs++; else e.negocios.add(p.negocio); e.precios++; soloProv.set(p.prov, e); continue }
    const e = porMuni.get(m.id) ?? { m, negocios: new Set(), refs: 0, precios: 0 }
    if (p.ref) e.refs++; else e.negocios.add(p.negocio)
    e.precios++
    porMuni.set(m.id, e)
  }
  const peso = es => es.reduce((a, e) => a + e.negocios.size, 0) + es.reduce((a, e) => a + e.refs, 0) * PESO_REFERENCIA
  // Negocios distintos de verdad: las huellas se juntan (un mismo negocio en dos municipios cuenta una vez)
  const pesoZona = es => new Set(es.flatMap(e => [...e.negocios])).size + es.reduce((a, e) => a + e.refs, 0) * PESO_REFERENCIA
  const zonas = [], libres = new Set(porMuni.keys())
  const nueva = (es, nombre, id, nivel) => { const z = { id, nombre, nivel, es }; zonas.push(z); es.forEach(e => libres.delete(e.m.id)); return z }
  const orden = [...porMuni.values()].sort((a, b) => peso([b]) - peso([a]) || a.m.n.localeCompare(b.m.n))

  // 1) Municipios que ya llegan solos
  for (const e of orden) if (pesoZona([e]) >= MINIMO) nueva([e], e.m.n, `${sector}:m${e.m.id}`, 'municipio')
  // 2) El que más precios tiene de los que quedan hace de centro y suma los de alrededor hasta llegar
  for (const e of orden) {
    if (!libres.has(e.m.id)) continue
    const cerca = [...libres].filter(id => id !== e.m.id).map(id => porMuni.get(id)).map(x => ({ x, d: km(e.m, x.m) })).filter(c => c.d <= RADIO).sort((a, b) => a.d - b.d)
    const grupo = [e]
    for (const c of cerca) { if (pesoZona(grupo) >= MINIMO) break; grupo.push(c.x) }
    if (pesoZona(grupo) >= MINIMO) nueva(grupo, `${e.m.n} y alrededores`, `${sector}:a${e.m.id}`, 'alrededores')
  }
  // 3) Lo que sobra se une a la zona más cercana (si está a menos de 40 km)
  for (const id of [...libres]) {
    const e = porMuni.get(id)
    let mejor = null
    for (const z of zonas) for (const x of z.es) { const d = km(e.m, x.m); if (d <= RADIO_UNIR && (!mejor || d < mejor.d)) mejor = { z, d } }
    if (mejor) { mejor.z.es.push(e); libres.delete(id) }
  }
  // 4) Y si no, el resto de su provincia; si no llega, el resto de su comunidad
  const resto = (clave, nombre, id, nivel) => {
    const g = new Map()
    for (const i of libres) { const e = porMuni.get(i), c = clave(e); if (c) g.set(c, [...(g.get(c) ?? []), e]) }
    for (const [c, es] of g) if (pesoZona(es) >= MINIMO) nueva(es, nombre(c), id(c), nivel)
  }
  // (los de solo provincia cuentan para el resto de su provincia)
  for (const [c, e] of soloProv) { const id = `p${c}`; porMuni.set(id, { m: { id, n: '', prov: c, ...centroProv(c) }, negocios: e.negocios, refs: e.refs, precios: e.precios, soloProv: true }); libres.add(id) }
  resto(e => e.m.prov, c => `Resto de ${provincias[c]?.nombre?.split('/').pop() || 'la provincia'}`, c => `${sector}:p${c}`, 'provincia')
  resto(e => provincias[e.m.prov]?.ccaa, c => `Resto de ${comunidades[c] || 'la comunidad'}`, c => `${sector}:c${c}`, 'comunidad')
  // 5) Lo último, sueltos por toda España: una sola zona «Resto de España» (no señala a nadie por lo repartida que está)
  if (libres.size) nueva([...libres].map(i => porMuni.get(i)), zonas.length ? 'Resto de España' : 'España', `${sector}:es`, 'pais')
  // Geometría para el mapa: centro (ponderado por precios), radio y municipios que la forman
  return zonas.map(z => {
    const tot = z.es.reduce((a, e) => a + e.precios, 0)
    const lon = z.es.reduce((a, e) => a + e.m.lon * e.precios, 0) / tot, lat = z.es.reduce((a, e) => a + e.m.lat * e.precios, 0) / tot
    const x = z.es.reduce((a, e) => a + e.m.x * e.precios, 0) / tot, y = z.es.reduce((a, e) => a + e.m.y * e.precios, 0) / tot
    const r = Math.max(4, ...z.es.filter(e => !e.soloProv).map(e => km({ lon, lat }, e.m))) + 3
    const provs = [...new Set(z.es.map(e => e.m.prov))]
    return { id: z.id, nombre: z.nombre, nivel: z.nivel, prov: provs.length === 1 ? provs[0] : '', lon: +lon.toFixed(4), lat: +lat.toFixed(4), x: +x.toFixed(1), y: +y.toFixed(1), r: Math.round(r), munis: z.es.filter(e => !e.soloProv).map(e => e.m.id).sort(), negocios: Math.floor(pesoZona(z.es)), precios: tot }
  })
}
