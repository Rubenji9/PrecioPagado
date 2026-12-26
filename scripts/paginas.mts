// Páginas por provincia para Google: título, descripción, datos estructurados y el contenido en HTML,
// con los mismos números que calcula la web (usa src/lib/provincias.ts). Lo ejecuta construir.sh y
// escribe la lista en .cache-paginas.json; luego construir.sh crea un .html por página.
// Solo salen las páginas con datos propios suficientes; las demás existen en la web pero con «noindex».
;(globalThis as Record<string, unknown>).location = { protocol: 'http:', hostname: 'build', hash: '', pathname: '/', search: '' }
const P = await import('../src/lib/provincias.ts')
const { SECTORES } = await import('../src/lib/datos.ts')
const { writeFileSync } = await import('node:fs')

const SITIO = 'https://preciopagado.es'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const a = (h: string, t: string) => `<a href="/${h}">${esc(t)}</a>`
const migas = (xs: [string, string][]) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: xs.map(([n, h], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `${SITIO}/${h}` })) })
const faq = (qs: { p: string; r: string }[]) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qs.map(q => ({ '@type': 'Question', name: q.p, acceptedAnswer: { '@type': 'Answer', text: q.r } })) })
const dif = (r: number | null) => r == null ? '—' : P.pct(r) < 3 ? 'Igual' : `${r > 1 ? '+' : '−'}${P.pct(r)} %`

type D = ReturnType<typeof P.datosProvincia> & object
function tabla(fs: ReturnType<typeof P.datosProvincia> extends infer X ? X extends { filas: infer F } ? F : never : never, d: D, n = 25) {
  return `<table><thead><tr><th>Trabajo</th><th>Lo normal</th><th>Frente a España</th><th>Con qué datos</th></tr></thead><tbody>${fs.slice(0, n).map(f =>
    `<tr><td>${a(`${f.sector}/${f.k}`, f.nombre)}</td><td>${esc(f.pocos ? P.rango(f.lo, f.hi) : `${P.eur(f.med)} (la mitad, ${P.rango(f.lo, f.hi)})`)}</td><td>${dif(f.ratio)}</td><td>${esc(P.textoNivel(f, d))}</td></tr>`).join('')}</tbody></table>`
}
const preguntas = (qs: { p: string; r: string }[]) => `<h2>Preguntas frecuentes</h2><dl>${qs.map(q => `<dt>${esc(q.p)}</dt><dd>${esc(q.r)}</dd>`).join('')}</dl>`

const paginas: { ruta: string; t: string; d: string; html: string; ld: object[] }[] = []
const l = P.listadoProvincias()

// Listado de provincias
{
  const c = P.cabeceraProvincia('precios-en')!
  const g = new Map<string, typeof l>()
  for (const p of l) g.set(p.nombreCcaa, [...(g.get(p.nombreCcaa) ?? []), p])
  paginas.push({ ruta: 'precios-en', t: c.t, d: c.d, ld: [migas([['Precio Pagado', ''], ['Precios por provincia', 'precios-en']])],
    html: `<main><h1>Precios por provincia</h1><p>${esc(c.d)}</p>${[...g].sort((x, y) => x[0].localeCompare(y[0], 'es')).map(([cc, ps]) => `<h2>${esc(cc)}</h2><ul>${ps.map(p => `<li>${a(P.rutaProvincia(p.c), `Precios en ${p.nombre}`)}${p.total ? ` (${p.total} precios)` : ''}</li>`).join('')}</ul>`).join('')}</main>` })
}

for (const p of l) {
  const d = P.datosProvincia(p.c)!
  if (d.indexar) {
    const c = P.cabeceraProvincia(P.rutaProvincia(p.c))!, qs = P.preguntasProvincia(d)
    paginas.push({ ruta: P.rutaProvincia(p.c), t: c.t, d: c.d,
      ld: [migas([['Precio Pagado', ''], ['Precios por provincia', 'precios-en'], [d.nombre, P.rutaProvincia(p.c)]]), faq(qs)],
      html: `<main><nav>${a('precios-en', 'Precios por provincia')} › ${esc(d.nombreCcaa)}</nav><h1>Lo que se paga en ${esc(d.nombre)}</h1>`
        + `<p>${d.total} precios de la provincia, ${d.pagados} pagados de verdad, comparados con lo que se paga en el resto de España. ${esc(P.textoIndice(d.nombre, d.indice))}</p>`
        + `<h2>Cuánto cuesta en ${esc(d.nombre)}</h2>${tabla(d.filas, d)}`
        + `<h2>Por sector</h2><ul>${d.sectores.filter(s => s.n).map(s => `<li>${a(P.rutaProvincia(p.c, s.k), `${s.nombre} en ${d.nombre}`)} (${s.n} precios)</li>`).join('')}</ul>`
        + preguntas(qs)
        + `<h2>Otras provincias</h2><ul>${d.vecinas.map(v => `<li>${a(P.rutaProvincia(v.c), `Precios en ${v.nombre}`)}</li>`).join('')}</ul></main>` })
  }
  for (const s of SECTORES) {
    const x = P.datosProvinciaSector(p.c, s.k)
    if (!x?.indexar) continue
    const r = P.rutaProvincia(p.c, s.k), c = P.cabeceraProvincia(r)!, qs = P.preguntasProvincia(d, s.k)
    paginas.push({ ruta: r, t: c.t, d: c.d,
      ld: [migas([['Precio Pagado', ''], ['Precios por provincia', 'precios-en'], [d.nombre, P.rutaProvincia(p.c)], [x.nombreSector, r]]), faq(qs)],
      html: `<main><nav>${a('precios-en', 'Precios por provincia')} › ${a(P.rutaProvincia(p.c), d.nombre)} › ${esc(x.nombreSector)}</nav><h1>${esc(x.nombreSector)} en ${esc(d.nombre)}: lo que se paga</h1>`
        + `<p>${x.locales.length} precios de ${esc(x.ejemplo.toLowerCase())} en ${esc(d.nombre)}, cada uno con su fuente, comparados con el resto de España.</p>`
        + `<h2>Cuánto cuesta cada trabajo</h2>${tabla(x.filas, d, 40)}`
        + `<h2>Cada precio, con su fuente</h2><ul>${x.locales.filter(y => !y.com).slice(0, 30).map(y => `<li>${esc(P.eur(y.p))}: ${esc(y.d || y.trabajo)} (${esc(y.tipo)}${y.fe ? `, ${esc(y.fe)}` : ''})${y.u ? ` · <a href="${esc(y.u)}" rel="nofollow noopener">${esc(y.fu || 'fuente')}</a>` : ''}</li>`).join('')}</ul>`
        + preguntas(qs) + `<p>${a(s.k, `${x.nombreSector} en toda España`)} · ${a(P.rutaProvincia(p.c), `Todos los precios de ${d.nombre}`)}</p></main>` })
  }
}

writeFileSync(new URL('../.cache-paginas.json', import.meta.url), JSON.stringify(paginas))
console.log('páginas por provincia', paginas.length)
