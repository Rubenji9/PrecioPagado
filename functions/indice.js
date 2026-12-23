// Índice Precio Pagado: resumen mensual de lo que paga la gente. Las cifras las calcula siempre el código;
// la IA solo escribe el titular y los textos (y se comprueba que no invente números).
import { esc, eur } from './correos.js'

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const C = { azul: '#1F2A48', noche: '#172038', melo: '#F0A979', suave: '#F6F0E6', arena: '#EADBC5', texto: '#4a4538', gris: '#8a7f6e', verde: '#2E8B64', rojo: '#C4552B' }

export function estad(vs) {
  const o = vs.filter(v => Number.isFinite(v) && v > 0).sort((a, b) => a - b), n = o.length
  if (!n) return null
  const pc = k => o[Math.min(n - 1, Math.max(0, Math.round(k * (n - 1))))]
  return { n, min: o[0], p25: pc(0.25), med: pc(0.5), p75: pc(0.75), max: o[n - 1] }
}
const r0 = v => Math.round(v)

// datos: { valores: {"sector/clave": [precios de referencia]}, publicados: [{sector, clave, precio, provincia, envio, creadoMs}],
//          busquedas: {"sector/clave": n} del mes, nombres, sectores, provincias, cestaAnterior: {"sector/clave": med}, cesta: [claves] }
export function calcularIndice({ anio, mes, valores, publicados, busquedas, nombres, sectores, provincias, cestaAnterior = {}, cesta }) {
  const desde = Date.UTC(anio, mes - 1, 1), hasta = Date.UTC(anio, mes, 1)
  const nombre = c => { const [s, k] = c.split('/'); return nombres?.[s]?.[k] || k }
  const sector = c => sectores?.[c.split('/')[0]] || c.split('/')[0]
  // Todos los precios por trabajo (referencia + publicados hasta final de mes)
  const por = new Map()
  for (const [c, vs] of Object.entries(valores)) if (!c.startsWith('seguros/')) por.set(c, [...vs])
  for (const p of publicados) if (p.creadoMs < hasta && p.precio > 0 && p.clave && p.clave !== 'otro') { const c = `${p.sector}/${p.clave}`; por.set(c, [...(por.get(c) ?? []), p.precio]) }
  const st = new Map([...por].map(([c, vs]) => [c, estad(vs)]).filter(([, s]) => s))
  // Cesta: el trabajo con más precios de cada sector (se mantiene fija de un mes a otro)
  if (!cesta?.length) {
    const mejor = new Map()
    for (const [c, s] of st) { const sec = c.split('/')[0]; if (s.n >= 5 && (!mejor.has(sec) || s.n > st.get(mejor.get(sec)).n)) mejor.set(sec, c) }
    cesta = [...mejor.values()].sort()
  }
  const filas = cesta.filter(c => st.get(c)).map(c => {
    const s = st.get(c), antes = cestaAnterior[c]
    return { c, nombre: nombre(c), sector: sector(c), med: r0(s.med), p25: r0(s.p25), p75: r0(s.p75), n: s.n, variacion: antes ? Math.round((s.med / antes - 1) * 1000) / 10 : null }
  })
  const delMes = publicados.filter(p => p.creadoMs >= desde && p.creadoMs < hasta)
  const facturas = new Set(delMes.map(p => p.envio)).size
  // Lo más buscado del mes
  const buscados = Object.entries(busquedas || {}).filter(([c]) => st.get(c) && !c.startsWith('seguros/')).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([c, n]) => ({ c, nombre: nombre(c), sector: sector(c), consultas: n, med: r0(st.get(c).med), p25: r0(st.get(c).p25), p75: r0(st.get(c).p75) }))
  // El trabajo con más diferencia entre lo más barato y lo más caro
  let extremo = null
  for (const [c, s] of st) { if (c.startsWith('seguros/') || s.n < 8) continue; const v = s.max / s.min; if (v <= 15 && (!extremo || v > extremo.veces)) extremo = { c, nombre: nombre(c), sector: sector(c), min: r0(s.min), max: r0(s.max), med: r0(s.med), n: s.n, veces: Math.round(v * 10) / 10 } }
  // Precio del mes: la factura publicada este mes que más se aleja de lo normal
  let precioMes = null
  for (const p of delMes) {
    const s = st.get(`${p.sector}/${p.clave}`); if (!s || s.n < 5) continue
    const d = Math.abs(Math.log(p.precio / s.med))
    if (!precioMes || d > precioMes.d) precioMes = { d, c: `${p.sector}/${p.clave}`, nombre: nombre(`${p.sector}/${p.clave}`), sector: sector(`${p.sector}/${p.clave}`), precio: r0(p.precio), med: r0(s.med), p25: r0(s.p25), p75: r0(s.p75), provincia: provincias?.[p.provincia]?.nombre || '', tono: p.precio < s.p25 ? 'barato' : p.precio > s.p75 ? 'caro' : 'normal' }
  }
  if (precioMes) delete precioMes.d
  const total = [...por.values()].reduce((a, vs) => a + vs.length, 0)
  return {
    id: `${anio}-${String(mes).padStart(2, '0')}`, anio, mes, etiqueta: `${MESES[mes - 1]} de ${anio}`,
    totales: { precios: total, trabajos: st.size, facturas, nuevos: delMes.length, consultas: Object.values(busquedas || {}).reduce((a, n) => a + n, 0) },
    cesta: filas, buscados, extremo, precioMes, cestaClaves: cesta,
  }
}

// Hechos que puede usar la IA (y únicos números permitidos)
export function hechosIndice(x) {
  const f = [`Índice de ${x.etiqueta}. En la web hay ${x.totales.precios} precios reales de ${x.totales.trabajos} trabajos. Este mes se han publicado ${x.totales.facturas} facturas nuevas (${x.totales.nuevos} precios) y la gente ha hecho ${x.totales.consultas} comprobaciones.`]
  if (x.cesta.length) f.push(`Cesta (lo normal que se paga, mediana): ${x.cesta.map(r => `${r.nombre} (${r.sector}): ${eur(r.med)} (la mitad paga entre ${eur(r.p25)} y ${eur(r.p75)})${r.variacion != null ? `, ${r.variacion > 0 ? 'sube' : r.variacion < 0 ? 'baja' : 'igual'} ${Math.abs(r.variacion).toString().replace('.', ',')} % frente al mes anterior` : ''}`).join('; ')}.`)
  if (x.buscados.length) f.push(`Lo más buscado del mes: ${x.buscados.map(b => `${b.nombre} (${b.consultas} consultas, lo normal ${eur(b.med)}, la mitad paga entre ${eur(b.p25)} y ${eur(b.p75)})`).join('; ')}.`)
  if (x.extremo) f.push(`Mayor diferencia: por "${x.extremo.nombre}" hay quien paga ${eur(x.extremo.min)} y quien paga ${eur(x.extremo.max)}: ${String(x.extremo.veces).replace('.', ',')} veces más.`)
  if (x.precioMes) f.push(`Precio del mes: alguien publicó su factura de "${x.precioMes.nombre}"${x.precioMes.provincia ? ` en ${x.precioMes.provincia}` : ''}: ${eur(x.precioMes.precio)}, cuando lo normal son ${eur(x.precioMes.med)} (${x.precioMes.tono}).`)
  return f
}
export function inventaNumerosIndice(textos, x) {
  const ok = new Set(Array.from({ length: 11 }, (_, i) => String(i)))
  for (const h of hechosIndice(x)) for (const m of h.matchAll(/\d[\d.,]*/g)) { const v = m[0].replace(/[.,]$/, ''); ok.add(v); ok.add(v.replace(/\./g, '')) }
  ok.add(String(x.anio)); ok.add(String(x.anio - 1))
  return textos.some(t => [...String(t || '').matchAll(/\d[\d.,]*/g)].some(m => { const v = m[0].replace(/[.,]$/, ''); return !ok.has(v) && !ok.has(v.replace(/\./g, '')) }))
}
export const herramientaIndice = {
  name: 'indice', description: 'Textos del índice mensual',
  input_schema: { type: 'object', required: ['titulo', 'entradilla', 'destacados'], properties: {
    titulo: { type: 'string', description: 'Titular periodístico, máximo 80 caracteres, con el dato más llamativo.' },
    entradilla: { type: 'string', description: 'Dos frases que resumen el mes. Máximo 260 caracteres.' },
    destacados: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'object', required: ['titulo', 'texto'], properties: { titulo: { type: 'string', description: 'Máximo 60 caracteres' }, texto: { type: 'string', description: '2 o 3 frases, máximo 300 caracteres' } } } },
  } },
}
export const promptIndice = x => `Eres periodista de datos de consumo y escribes el «Índice Precio Pagado» de ${x.etiqueta}: un resumen mensual de lo que paga de verdad la gente en España por servicios (talleres, dentistas, veterinarios, cerrajeros…), a partir de facturas reales y sin nombres de negocios.

Escribe un titular, una entradilla y 3 destacados. Tono: claro, cercano y útil, como una buena noticia de consumo. Español de España.
Reglas: usa SOLO estos hechos; no inventes cifras, porcentajes, fechas, tendencias ni lugares. Si un número no está aquí, no lo pongas. Si no hay variación frente al mes anterior, no hables de subidas ni bajadas. Nunca nombres negocios ni personas.

Hechos:
${hechosIndice(x).map(h => `- ${h}`).join('\n')}`

export function textosBase(x) {
  const d = []
  if (x.extremo) d.push({ titulo: `${x.extremo.nombre}: hasta ${String(x.extremo.veces).replace('.', ',')} veces más`, texto: `Por el mismo trabajo hay quien paga ${eur(x.extremo.min)} y quien paga ${eur(x.extremo.max)}. Lo normal son ${eur(x.extremo.med)}. Comparar antes de aceptar un presupuesto sale a cuenta.` })
  if (x.buscados[0]) d.push({ titulo: `Lo más buscado: ${x.buscados[0].nombre.toLowerCase()}`, texto: `Ha sido lo que más se ha comprobado este mes. Lo normal es pagar entre ${eur(x.buscados[0].p25)} y ${eur(x.buscados[0].p75)}.` })
  if (x.precioMes) d.push({ titulo: `El precio del mes`, texto: `Alguien publicó su factura de ${x.precioMes.nombre.toLowerCase()}${x.precioMes.provincia ? ` en ${x.precioMes.provincia}` : ''}: ${eur(x.precioMes.precio)}. Lo normal son ${eur(x.precioMes.med)}.` })
  while (d.length < 3 && x.cesta[d.length]) { const r = x.cesta[d.length]; d.push({ titulo: r.nombre, texto: `Lo normal son ${eur(r.med)}; la mitad de la gente paga entre ${eur(r.p25)} y ${eur(r.p75)}.` }) }
  return { titulo: `Lo que pagamos en ${x.etiqueta}`, entradilla: `${x.totales.precios} precios reales y ${x.totales.facturas} facturas nuevas este mes. Esto es lo que cuesta de verdad lo que más se busca.`, destacados: d.slice(0, 3) }
}

// Bloque del correo del boletín: la cesta en una tabla (sin imágenes ni fuentes externas)
export function bloqueIndice(x) {
  const flecha = v => v == null ? '' : v > 0 ? `<span style="color:${C.rojo};font-weight:bold">▲ ${String(v).replace('.', ',')} %</span>` : v < 0 ? `<span style="color:${C.verde};font-weight:bold">▼ ${String(Math.abs(v)).replace('.', ',')} %</span>` : `<span style="color:${C.gris}">= igual</span>`
  const filas = x.cesta.map(r => `<tr><td style="padding:10px 0;border-bottom:1px solid ${C.arena};font-size:14.5px;color:${C.azul}"><b>${esc(r.nombre)}</b><br><span style="color:${C.gris};font-size:12.5px">${esc(r.sector)} · ${eur(r.p25)} – ${eur(r.p75)}</span></td><td align="right" style="padding:10px 0;border-bottom:1px solid ${C.arena};font-size:17px;font-weight:bold;color:${C.azul};white-space:nowrap">${eur(r.med)}<br><span style="font-size:12px;font-weight:normal">${flecha(r.variacion)}</span></td></tr>`).join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:18px;border:1px solid ${C.arena}"><tr><td style="padding:16px 20px">
    <p style="margin:0 0 6px;font-size:12px;letter-spacing:.06em;color:${C.gris}">LA CESTA · LO NORMAL QUE SE PAGA</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${filas}</table></td></tr></table>`
}
