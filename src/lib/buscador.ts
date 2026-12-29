// Índice de todo lo que se puede buscar en la web (trabajos, sectores, provincias y páginas) y la búsqueda
// que usan el buscador global (⌘K), la página 404 y los accesos de búsqueda de cada sección.
import { SECTORES } from '@/lib/datos'
import { fichas } from '@/lib/catalogo'
import { listadoProvincias } from '@/lib/provincias'
import { sugerir, type Opcion } from '@/lib/comprobar'
import { norm } from '@/lib/municipios'
import { preguntas } from '@/lib/esnormal'
import { CASOS } from '@/lib/reclamar'

export type Tipo = 'comprobar' | 'trabajo' | 'sector' | 'provincia' | 'pagina'
export type Resultado = { tipo: Tipo; ruta: string; nombre: string; detalle: string; sector?: string; precio?: number; claves: string[] }

// Páginas de la web con las palabras con que la gente las busca
const PAGINAS: [string, string, string, string[]][] = [
  ['', 'Inicio', 'Portada de Precio Pagado', ['inicio', 'portada', 'principal']],
  ['subir', 'Subir factura o presupuesto', 'Lo comparamos línea a línea', ['subir', 'factura', 'presupuesto', 'foto', 'pdf', 'analizar']],
  ['comprobar', 'Comprobar un precio', 'Mira si lo que te piden es caro', ['comprobar', 'precio', 'caro', 'barato', 'cuanto cuesta']],
  ['mapa', 'Mapa de precios', 'Lo que se paga en cada zona', ['mapa', 'zona', 'donde', 'zonas']],
  ['precios-en', 'Precios por provincia', 'Las 52 provincias', ['provincia', 'provincias', 'ciudad', 'precios en']],
  ['precios', 'Todos los precios', 'Todos los sectores', ['precios', 'sectores', 'todos', 'categorias']],
  ['indice', 'Índice Precio Pagado', 'Qué sube y qué baja cada mes', ['indice', 'mensual', 'boletin', 'suscribirse', 'newsletter', 'sube', 'baja', 'ipc']],
  ['seguros', 'Tus seguros', 'Revisa tus pólizas y si pagas de más', ['seguros', 'seguro', 'poliza', 'renovacion', 'aseguradora']],
  ['seguro-dental', 'Seguro dental', '¿Te compensa?', ['seguro dental', 'dental', 'dentista seguro']],
  ['mis-facturas', 'Mis facturas', 'Lo que has subido', ['mis facturas', 'mis', 'subidas', 'aportaciones', 'historial']],
  ['comparar-presupuestos', 'Comparar presupuestos', 'Sube 2 o 3 y te decimos cuál conviene', ['comparar', 'comparador', 'presupuestos', 'varios presupuestos', 'cual elegir', 'dos presupuestos']],
  ['es-normal', '¿Es normal lo que me han cobrado?', 'Respuestas con precios reales', ['es normal', 'me han cobrado', 'cobrado de mas', 'abusivo', 'reclamar', 'reclamacion']],
  ['calculadoras', 'Calculadoras', 'Carnet, garantía, seguro de mascota y dental', ['calculadora', 'calcular', 'simulador']],
  ['calculadoras/carnet-de-conducir', '¿Cuánto cuesta el carnet de conducir?', 'Calculadora con tasas y suspensos', ['carnet', 'carnet de conducir', 'autoescuela', 'permiso b', 'tasa dgt', 'suspender', 'examen practico']],
  ['calculadoras/garantia', '¿Me lo tienen que arreglar gratis?', 'Calculadora de garantía', ['garantia', 'garantia 3 años', 'reparacion gratis', 'se ha roto', 'devolucion', 'segunda mano', 'vicios ocultos', 'reclamar tienda']],
  ['calculadoras/seguro-mascota', '¿Te compensa el seguro de mascota?', 'Calculadora con precios del veterinario', ['seguro mascota', 'seguro perro', 'seguro gato', 'seguro veterinario', 'responsabilidad civil perro']],
  ['calculadoras/factura-luz', '¿Cuánto debería pagar de luz?', 'Calculadora de la factura', ['factura luz', 'luz', 'recibo luz', 'potencia', 'kwh', 'iva luz', 'impuesto electrico']],
  ['calculadoras/fibra-movil', '¿Pagas de más en fibra y móvil?', 'Calculadora', ['fibra', 'movil', 'tarifa movil', 'internet', 'operadora', 'permanencia']],
  ['calculadoras/financiar', '¿Cuánto pagas si lo financias?', 'Calculadora de TAE', ['financiar', 'plazos', 'tae', 'tin', 'sin intereses', 'cuotas', 'prestamo', 'financiacion']],
  ['calculadoras/coste-mascota', '¿Cuánto cuesta tener un perro o un gato?', 'Calculadora del gasto al año', ['tener perro', 'cuanto cuesta un perro', 'gato', 'mascota al año', 'gastos perro']],
  ['calculadoras/coste-coche', '¿Cuánto te cuesta el coche al año?', 'Calculadora', ['coste coche', 'gasolina', 'mantenimiento coche', 'cuanto cuesta un coche', 'itv']],
  ['calculadoras/reparar-o-comprar', '¿Lo reparo o compro uno nuevo?', 'Calculadora para electrodomésticos', ['reparar o comprar', 'lavadora rota', 'merece la pena reparar', 'frigorifico', 'lavavajillas']],
  ['calculadoras/seguro-decesos', '¿Te compensa el seguro de decesos?', 'Calculadora', ['decesos', 'seguro decesos', 'funeral', 'entierro', 'seguro funerario']],
  ['reclamar', '¿Te han cobrado de más? Cómo reclamar', 'Qué dice la norma, qué pedir y el escrito listo', ['reclamar', 'reclamacion', 'hoja de reclamaciones', 'cobrado de mas', 'me han cobrado de mas', 'sin presupuesto', 'presupuesto', 'factura', 'consumo', 'omic', 'denunciar taller', 'devolucion dinero']],
  ['informe-2026', 'Informe Precio Pagado 2026', 'Lo que se cobra, y lo que se cobra de más', ['informe', 'informe 2026', 'prensa', 'estudio', 'datos', 'nota simple']],
  ['guias', 'Guías de precios', 'Cuánto cuesta cada trabajo y qué preguntar', ['guia', 'guias', 'cuanto cuesta', 'precio', 'consejos', 'que preguntar']],
  ['lo-que-viene', 'Lo que viene', 'Vota los próximos sectores', ['lo que viene', 'votar', 'votacion', 'proximo', 'nuevo sector', 'pedir']],
  ['preguntas', 'Preguntas frecuentes', 'Cómo funciona y de dónde salen los datos', ['preguntas', 'ayuda', 'faq', 'dudas', 'fuentes', 'datos']],
  ['como-funciona', 'Cómo funciona', 'De la factura al precio publicado', ['como funciona', 'funciona', 'metodo', 'calculamos']],
  ['privacidad', 'Política de privacidad', 'Qué hacemos con tus datos', ['privacidad', 'datos personales', 'rgpd']],
  ['cookies', 'Cookies', 'Qué cookies usamos', ['cookies']],
  ['aviso-legal', 'Aviso legal', 'Quién está detrás', ['aviso legal', 'legal', 'contacto', 'titular']],
]

let cache: { trabajos: Map<string, number | undefined>; sectores: Resultado[]; provincias: Resultado[]; paginas: Resultado[] } | null = null
function indice() {
  if (cache) return cache
  const trabajos = new Map<string, number | undefined>()
  const sectores: Resultado[] = []
  for (const s of SECTORES) {
    const fs = fichas(s.k)
    for (const f of fs) trabajos.set(`${s.k}/${f.k}`, f.habitual?.med)
    sectores.push({ tipo: 'sector', ruta: s.k, nombre: s.nombre, detalle: `${fs.length} trabajos`, sector: s.k, claves: [s.k.replace(/_/g, ' '), s.nombre, ...fs.slice(0, 6).map(f => f.nombre)] })
  }
  const provincias = listadoProvincias().map(p => ({ tipo: 'provincia' as const, ruta: `precios-en/${p.slug}`, nombre: `Precios en ${p.nombre}`, detalle: p.nombreCcaa, claves: [p.nombre, p.slug.replace(/-/g, ' ')] }))
  const paginas = PAGINAS.map(([ruta, nombre, detalle, claves]) => ({ tipo: 'pagina' as const, ruta, nombre, detalle, claves: [nombre, ...claves] }))
  for (const e of preguntas()) paginas.push({ tipo: 'pagina', ruta: `es-normal/${e.slug}`, nombre: e.pregunta, detalle: 'Respuesta con precios reales', claves: [e.pregunta, ...e.claves] })
  for (const c of CASOS) paginas.push({ tipo: 'pagina', ruta: `reclamar/${c.slug}`, nombre: c.h1, detalle: 'Cómo reclamar, con el escrito listo', claves: [c.h1, c.t, `reclamar ${c.slug.split('-')[0]}`] })
  return (cache = { trabajos, sectores, provincias, paginas })
}

const n = (t: string) => norm(t)
// Nota de 0 (nada) a 1 (exacto) de una lista de claves frente a lo escrito
function nota(claves: string[], q: string) {
  const pal = q.split(' ').filter(Boolean)
  let mejor = 0
  for (const c of claves.map(n)) {
    if (c === q) return 1
    if (c.startsWith(q)) mejor = Math.max(mejor, 0.9)
    else if (new RegExp(`(^| )${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(c)) mejor = Math.max(mejor, 0.75)
    else if (pal.every(p => c.includes(p))) mejor = Math.max(mejor, 0.6)
  }
  return mejor
}

const precioEn = (q: string) => { const m = /(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur|euros)?/i.exec(q); if (!m) return null; const v = parseFloat(m[1].replace(',', '.')); return v > 0 && v < 1e6 ? v : null }

export function buscar(texto: string): Resultado[] {
  const q = n(texto.replace(/(\d+(?:[.,]\d{1,2})?)\s*(€|eur|euros)?/gi, ' ')).trim()
  const precio = precioEn(texto)
  if (q.length < 2 && precio == null) return []
  const { trabajos, sectores, provincias, paginas } = indice()
  const activos = new Set(SECTORES.map(s => s.k))
  const ops: Opcion[] = q.length >= 2 ? sugerir(q, undefined, 8).filter(o => activos.has(o.sector)) : []
  const r: Resultado[] = []
  const nombre = (k: string) => SECTORES.find(s => s.k === k)?.nombre ?? k
  // Si hay un precio escrito, lo primero es comprobarlo con el trabajo que mejor encaja
  if (precio != null && ops[0]) r.push({ tipo: 'comprobar', ruta: `c=${ops[0].sector}.${ops[0].k}.${precio}`, nombre: `¿Es caro pagar ${precio.toLocaleString('es-ES')} € por ${ops[0].nombre.toLowerCase()}?`, detalle: `Compáralo con lo que paga la gente · ${nombre(ops[0].sector)}`, sector: ops[0].sector, claves: [] })
  r.push(...ops.slice(0, 6).map(o => ({ tipo: 'trabajo' as const, ruta: `${o.sector}/${o.k}`, nombre: o.nombre, detalle: nombre(o.sector), sector: o.sector, precio: trabajos.get(`${o.sector}/${o.k}`), claves: o.claves })))
  if (q.length >= 2) {
    const top = <T extends Resultado>(xs: T[], max: number, min = 0.6) => xs.map(x => ({ x, s: nota(x.claves, q) })).filter(y => y.s >= min).sort((a, b) => b.s - a.s).slice(0, max).map(y => y.x)
    r.push(...top(sectores, 3), ...top(provincias, 3, 0.75), ...top(paginas, 3))
  }
  return r
}

// Para la 404: lo más parecido a una dirección con errata (embrage → embrague, sevila → Sevilla)
function distancia(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 6) return 99
  let previa = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const fila = [i]
    for (let j = 1; j <= b.length; j++) fila[j] = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    previa = fila
  }
  return previa[b.length]
}
const limpio = (t: string) => n(t.replace(/[-_/]+/g, ' '))
export function parecidos(ruta: string): Resultado[] {
  const trozos = ruta.split('/').filter(Boolean).map(limpio).filter(t => t.length >= 3)
  if (!trozos.length) return []
  const { trabajos, sectores, provincias } = indice()
  const todos: Resultado[] = [
    ...sectores,
    ...[...trabajos].map(([r, precio]) => { const [s, k] = r.split('/'); const f = fichas(s).find(x => x.k === k)!; return { tipo: 'trabajo' as const, ruta: r, nombre: f.nombre, detalle: SECTORES.find(x => x.k === s)!.nombre, sector: s, precio, claves: [k, f.nombre] } }),
    ...provincias,
  ]
  const puntuados = todos.map(d => {
    let mejor = 1
    for (const t of trozos) for (const c of d.claves.slice(0, 2).map(limpio)) {
      const x = c === t ? 0 : c.includes(t) || t.includes(c) ? 0.15 : distancia(t, c) / Math.max(t.length, c.length)
      if (x < mejor) mejor = x
    }
    if (d.ruta.includes('/') && trozos.some(t => limpio(d.ruta.split('/')[0]) === t)) mejor -= 0.05
    else if (trozos.length > 1 && !d.ruta.includes('/')) mejor += 0.2
    return { d, x: mejor }
  }).filter(p => p.x <= 0.3).sort((a, b) => a.x - b.x)
  const vistos = new Set<string>(), tope = (puntuados[0]?.x ?? 0) + 0.12
  return puntuados.filter(p => p.x <= tope).map(p => p.d).filter(d => !vistos.has(d.ruta) && vistos.add(d.ruta)).slice(0, 3)
}

// Abrir el buscador desde cualquier sitio, con texto ya escrito si se quiere
export const abrirBuscador = (texto = '') => dispatchEvent(new CustomEvent('pp-buscar', { detail: texto }))
