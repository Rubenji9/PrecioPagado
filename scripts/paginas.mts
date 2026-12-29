// Páginas por provincia para Google: título, descripción, datos estructurados y el contenido en HTML,
// con los mismos números que calcula la web (usa src/lib/provincias.ts). Lo ejecuta construir.sh y
// escribe la lista en .cache-paginas.json; luego construir.sh crea un .html por página.
// Solo salen las páginas con datos propios suficientes; las demás existen en la web pero con «noindex».
;(globalThis as Record<string, unknown>).location = { protocol: 'http:', hostname: 'build', hash: '', pathname: '/', search: '' }
const P = await import('../src/lib/provincias.ts')
const { SECTORES, REGISTROS, TRABAJOS, SEGUROS_ACTIVO } = await import('../src/lib/datos.ts')
const { fichas, resumenSector, sectoresConPagina } = await import('../src/lib/catalogo.ts')
const { cabeceraDe } = await import('../src/lib/cabecera.ts')
const G = await import('../src/lib/guias.ts')
const EN = await import('../src/lib/esnormal.ts')
const CA = await import('../src/lib/calculadoras.ts')
const CM = await import('../src/lib/calculadoras-mas.ts')
const INF = JSON.parse((await import('node:fs')).readFileSync(new URL('../src/data/informe2026.json', import.meta.url), 'utf8'))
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

// ---------- Sectores, cada trabajo y la ITV ----------
const sinMarca = (t: string) => t.replace(/ \| Precio Pagado$/, '')
const mes = (fe: string) => fe ? ` · ${fe}` : ''
const lo = (f: { habitual: { med: number; lo: number; hi: number; pocos: boolean } | null; orientativo: { lo: number; hi: number } | null; porHora: boolean }) =>
  f.habitual ? (f.habitual.pocos ? P.rango(f.habitual.lo, f.habitual.hi) : P.eur(f.habitual.med)) + (f.porHora ? '/h' : '') : f.orientativo ? P.rango(f.orientativo.lo, f.orientativo.hi) : '—'
for (const sc of sectoresConPagina()) {
  if (sc.k === 'seguros' && !SEGUROS_ACTIVO) continue
  const fs = fichas(sc.k), r = resumenSector(sc.k)
  // La página del sector (la de seguros es «Tus seguros», con su propia cabecera)
  if (sc.k !== 'seguros') {
    const c = cabeceraDe(sc.k), qs = fs.filter(f => f.habitual).slice(0, 3).map(f => ({ p: `¿Cuánto cuesta ${f.nombre.toLowerCase()}?`, r: `Lo habitual es ${P.eur(f.habitual!.med)}${f.porHora ? ' la hora' : ''}${f.habitual!.pocos ? ', con pocos casos' : ` y la mitad paga entre ${P.rango(f.habitual!.lo, f.habitual!.hi)}`}, según ${f.total} precios con su fuente.` }))
    const provs = l.filter(p => P.datosProvinciaSector(p.c, sc.k)?.indexar)
    paginas.push({ ruta: sc.k, t: sinMarca(c.t), d: c.d,
      ld: [migas([['Precio Pagado', ''], ['Precios', 'precios'], [sc.nombre, sc.k]]), ...(qs.length ? [faq(qs)] : [])],
      html: `<main><nav>${a('precios', 'Precios')} › ${esc(sc.nombre)}</nav><h1>${esc(sc.nombre)}</h1><p>${esc(c.d)}</p>`
        + `<table><thead><tr><th>Trabajo</th><th>Lo habitual</th><th>Precios</th></tr></thead><tbody>${fs.map(f => `<tr><td>${a(`${sc.k}/${f.k}`, f.nombre)}</td><td>${esc(lo(f))}</td><td>${f.total}${f.pagados ? ` (${f.pagados} pagados)` : ''}</td></tr>`).join('')}</tbody></table>`
        + (sc.k === 'talleres' ? `<p>${a('itv', 'Precio de la ITV en cada comunidad')}</p>` : '')
        + (provs.length ? `<h2>${esc(sc.nombre)} por provincia</h2><ul>${provs.map(p => `<li>${a(P.rutaProvincia(p.c, sc.k), `${sc.nombre} en ${p.nombre}`)}</li>`).join('')}</ul>` : '')
        + (qs.length ? preguntas(qs) : '') + `<p>${r.total} precios en total. ${a('subir', 'Sube tu factura')}</p></main>` })
  }
  // Cada trabajo con al menos 2 precios (los de 1 no aportan a Google)
  for (const f of fs.filter(x => x.total >= 2)) {
    const ruta = `${sc.k}/${f.k}`, c = cabeceraDe(ruta)
    const qs = [
      { p: `¿Cuánto cuesta ${f.nombre.toLowerCase()}?`, r: f.habitual ? `Lo habitual es ${P.eur(f.habitual.med)}${f.porHora ? ' la hora' : ''}${f.habitual.pocos ? `; con pocos casos, se ha pagado entre ${P.rango(f.habitual.lo, f.habitual.hi)}` : ` y la mitad paga entre ${P.rango(f.habitual.lo, f.habitual.hi)}`}. Lo calculamos con ${f.a.n} precios comparables, cada uno con su fuente.` : `Aún no hay bastantes precios pagados para dar lo habitual. Las referencias que tenemos van de ${P.rango(f.orientativo!.lo, f.orientativo!.hi)}.` },
      ...(f.nota ? [{ p: `¿Qué suele incluir ${f.nombre.toLowerCase()}?`, r: f.nota }] : []),
      ...(f.preguntas.length ? [{ p: '¿Qué preguntar antes de aceptar el presupuesto?', r: f.preguntas.join(' ') }] : []),
    ]
    const provs = l.filter(p => P.datosProvinciaSector(p.c, sc.k)?.indexar)
    const precios = [...f.puntos].sort((x, y) => (y.fe || '').localeCompare(x.fe || '')).slice(0, 40)
    const otros = fs.filter(x => x.k !== f.k).slice(0, 12)
    // Con guía: el mismo texto que se ve en la web (respuesta con los datos de hoy, qué entra, de qué depende…)
    const g = G.guiaDe(sc.k, f.k), sec = G.derechosDe(sc.k)
    if (g) qs.push(...g.faq)
    const htmlGuia = !g ? '' : `<p>${esc(G.respuesta(f))}</p><p>${esc(g.intro)}</p>`
      + `<h2>Qué entra en el precio</h2><ul>${g.incluye.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
      + `<h2>De qué depende que pagues más o menos</h2><dl>${g.depende.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>`
      + `<h2>Señales de que te pueden estar cobrando de más</h2><ul>${g.caro.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
      + `<h2>Qué preguntar antes de aceptar el presupuesto</h2><ul>${g.preguntas.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
      + (sec?.derechos.length ? `<h2>Tus derechos</h2><ul>${sec.derechos.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '')
      + `<p>Texto revisado en ${esc(G.mesTexto(g.revisado))}. Fuentes: ${[...g.fuentes, ...(sec?.fuentes ?? [])].map(x => `<a href="${esc(x.u)}" rel="noopener">${esc(x.t)}</a>`).join(', ')}.</p>`
    const otrasGuias = g ? fs.filter(x => x.k !== f.k && G.guiaDe(sc.k, x.k)) : []
    paginas.push({ ruta, t: sinMarca(c.t), d: c.d,
      ld: [migas([['Precio Pagado', ''], ['Precios', 'precios'], [sc.nombre, sc.k], [f.nombre, ruta]]), faq(qs),
        ...(g ? [{ '@context': 'https://schema.org', '@type': 'Article', headline: sinMarca(c.t), description: c.d, dateModified: '__FECHA__', inLanguage: 'es-ES', mainEntityOfPage: `${SITIO}/${ruta}`, author: { '@type': 'Organization', name: 'Precio Pagado', url: SITIO }, publisher: { '@type': 'Organization', name: 'Precio Pagado', logo: { '@type': 'ImageObject', url: `${SITIO}/icono-512.png` } } }] : [])],
      html: `<main><nav>${a('precios', 'Precios')} › ${a(sc.k, sc.nombre)} › ${esc(f.nombre)}</nav><h1>${esc(sinMarca(c.t))}</h1>${g ? htmlGuia : `<p>${esc(c.d)}</p>`}`
        + (otrasGuias.length ? `<h2>Otras guías de precios</h2><ul>${otrasGuias.map(x => `<li>${a(`${sc.k}/${x.k}`, x.nombre)}</li>`).join('')}</ul>` : '')
        + `<h2>Lo habitual</h2><p>${esc(qs[0].r)}</p>`
        + (!g && f.nota ? `<h2>Qué suele incluir</h2><p>${esc(f.nota)}</p>` : '')
        + (!g && f.preguntas.length ? `<h2>Pregunta antes de aceptar</h2><ul>${f.preguntas.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : '')
        + (!g && sc.k === 'talleres' ? '<h2>Tus derechos en el taller</h2><ul><li>Puedes pedir un presupuesto por escrito antes de que toquen el coche.</li><li>La reparación tiene garantía de 3 meses o 2.000 km.</li></ul>' : '')
        + `<h2>Cada precio, con su fuente</h2><ul>${precios.map(y => y.com
            ? `<li>${esc(P.eur(y.p))}: ${esc(y.trabajo)} (factura subida a Precio Pagado${y.fe ? `, ${esc(y.fe.slice(0, 4))}` : ''})</li>`
            : `<li>${esc(P.eur(y.p))}: ${esc(y.d || y.trabajo)} (${esc(y.tipo)}${y.l && !/^(No consta|España)$/.test(y.l) ? `, ${esc(y.l)}` : ''}${esc(mes(y.fe))})${y.u ? ` · <a href="${esc(y.u)}" rel="nofollow noopener">${esc(y.fu || 'fuente')}</a>` : y.fu ? ` · ${esc(y.fu)}` : ''}</li>`).join('')}</ul>`
        + (provs.length ? `<h2>${esc(sc.nombre)} por provincia</h2><ul>${provs.map(p => `<li>${a(P.rutaProvincia(p.c, sc.k), `${sc.nombre} en ${p.nombre}`)}</li>`).join('')}</ul>` : '')
        + preguntas(qs)
        + (otros.length ? `<h2>Otros trabajos de ${esc(sc.nombre.toLowerCase())}</h2><ul>${otros.map(x => `<li>${a(`${sc.k}/${x.k}`, x.nombre)} (${esc(lo(x))})</li>`).join('')}</ul>` : '')
        + `<p>${a('subir', '¿Lo has pagado? Sube tu factura')}</p></main>` })
  }
}
// Guías: todas las guías de precios, por sector
{
  const c = cabeceraDe('guias'), porSector = SECTORES.map(sc => ({ sc, gs: fichas(sc.k).filter(f => G.guiaDe(sc.k, f.k)) })).filter(x => x.gs.length)
  paginas.push({ ruta: 'guias', t: sinMarca(c.t), d: c.d, ld: [migas([['Precio Pagado', ''], ['Guías de precios', 'guias']])],
    html: `<main><h1>${esc(sinMarca(c.t))}</h1><p>${esc(c.d)}</p>${porSector.map(({ sc, gs }) => `<h2>${esc(sc.nombre)}</h2><ul>${gs.map(f => `<li>${a(`${sc.k}/${f.k}`, G.guiaDe(sc.k, f.k)!.titulo)}: ${esc(G.respuesta(f))}</li>`).join('')}</ul>`).join('')}</main>` })
}
// «¿Es normal lo que me han cobrado…?»: la respuesta con la cifra en la primera frase (lo que extraen Google y las IA)
{
  const c = cabeceraDe('es-normal'), es = EN.preguntas().filter(e => EN.fichaDe(e))
  paginas.push({ ruta: 'es-normal', t: sinMarca(c.t), d: c.d, ld: [migas([['Precio Pagado', ''], ['¿Es normal lo que me han cobrado?', 'es-normal']])],
    html: `<main><h1>¿Es normal lo que me han cobrado?</h1><p>${esc(c.d)}</p><ul>${es.map(e => `<li>${a(`es-normal/${e.slug}`, e.pregunta)} ${esc(EN.veredicto(EN.fichaDe(e)!).respuesta)}</li>`).join('')}</ul></main>` })
  for (const e of es) {
    const f = EN.fichaDe(e)!, v = EN.veredicto(f), ruta = `es-normal/${e.slug}`, ch = cabeceraDe(ruta), sec = G.derechosDe(e.sector)
    const nombreSector = EN.nombreSectorDe(e), guia = G.guiaDe(e.sector, e.k)
    const rec = v.reclamaciones ? EN.textoReclamaciones(v.reclamaciones, v.hora) : ''
    const qs = [{ p: e.pregunta, r: [v.respuesta, ...v.umbrales].join(' ') }, ...e.faq]
    const otras = EN.preguntas().filter(x => x.slug !== e.slug && EN.fichaDe(x))
    paginas.push({ ruta, t: sinMarca(ch.t), d: ch.d,
      ld: [migas([['Precio Pagado', ''], ['¿Es normal lo que me han cobrado?', 'es-normal'], [e.pregunta, ruta]]), faq(qs)],
      html: `<main><nav>${a('es-normal', '¿Es normal lo que me han cobrado?')} › ${a(e.sector, nombreSector)}</nav><h1>${esc(e.pregunta)}</h1>`
        + `<p><strong>${esc(v.respuesta)}</strong></p>${v.umbrales.length ? `<ul>${v.umbrales.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`
        + `<p>${esc(e.corta)}</p>` + (rec ? `<p>${esc(rec)} No entran en lo habitual: son casos que la gente ha denunciado por cobrarle de más.</p>` : '')
        + `<h2>Cuándo es normal que salga más caro</h2><dl>${e.normal.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>`
        + `<h2>Cuándo no es normal</h2><ul>${e.alarma.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
        + (v.casos.length ? `<h2>Precios reales, con su fuente</h2><ul>${v.casos.map(y => `<li>${esc(P.eur(y.p))}: ${esc(y.com ? y.trabajo : y.d || y.trabajo)} (${esc(y.tipo)}${y.l && !/^(No consta|España)$/.test(y.l) ? `, ${esc(y.l)}` : ''}${esc(mes(y.fe))})${y.u ? ` · <a href="${esc(y.u)}" rel="nofollow noopener">${esc(y.fu || 'fuente')}</a>` : y.fu ? ` · ${esc(y.fu)}` : ''}</li>`).join('')}</ul><p>${a(`${e.sector}/${e.k}`, `Ver los ${f.total} precios de ${f.nombre.toLowerCase()}`)}</p>` : '')
        + `<h2>Si ya lo has pagado y crees que es de más</h2><ol>${EN.SI_YA_PAGASTE.map(([t, d]) => `<li><strong>${esc(t)}.</strong> ${esc(d)}</li>`).join('')}</ol>`
        + (sec?.derechos.length ? `<h2>Tus derechos</h2><ul>${sec.derechos.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${sec.fuentes.length ? `<p>Fuentes: ${sec.fuentes.map(x => `<a href="${esc(x.u)}" rel="noopener">${esc(x.t)}</a>`).join(', ')}.</p>` : ''}` : '')
        + preguntas(e.faq)
        + (guia ? `<p>${a(`${e.sector}/${e.k}`, guia.titulo)}</p>` : '')
        + `<h2>Otras preguntas</h2><ul>${otras.map(x => `<li>${a(`es-normal/${x.slug}`, x.pregunta)}</li>`).join('')}</ul>`
        + `<p>${a('subir', '¿Lo has pagado? Sube tu factura')}</p></main>` })
  }
}
// Datos de las preguntas para los vídeos «¿Es normal?»: las mismas cifras que la página (lo habitual, la franja y los
// precios comparables). Van a publico/ (el servidor de vídeos los lee de la web, así las preguntas nuevas salen sin
// volver a subir las funciones) y una copia a functions/ por si la web no responde.
{
  const filas = EN.preguntas().map(e => ({ e, f: EN.fichaDe(e) })).filter(({ f }) => f?.habitual && !f.habitual.pocos && f.a.s && f.a.s.n >= 5).map(({ e, f }) => {
    const s = f!.a.s!, v = EN.veredicto(f!)
    return { slug: e.slug, s: e.sector, k: e.k, nombre: f!.nombre, pregunta: e.pregunta, corta: e.corta, normal: e.normal.map(x => x[0]), alarma: e.alarma,
      n: s.n, min: s.min, p25: f!.habitual!.lo, med: f!.habitual!.med, p75: f!.habitual!.hi, max: s.max, vs: [...s.valores].sort((a, b) => a - b),
      desde: f!.a.periodo.desde, hasta: f!.a.periodo.hasta, porHora: f!.porHora, reclamaciones: v.reclamaciones, total: f!.total }
  })
  const { writeFileSync: w } = await import('node:fs')
  for (const destino of ['../publico/esnormal-videos.json', '../functions/esnormal.json']) w(new URL(destino, import.meta.url), JSON.stringify(filas))
  console.log('preguntas para vídeos', filas.length)
}
// Vídeos de la serie «Calculadora»: casos de ejemplo calculados con las mismas cuentas que la web. Las funciones
// los leen de la web (calculadoras-videos.json) o de la copia que va con ellas (functions/calculadoras.json).
{
  const R = Math.round, eu = (v: number) => P.eur(R(v)), casos: object[] = []
  const caso = (slug: string, id: string, x: { caso: string; lineas: [string, number][]; total: number; totalTxt: string; cifra: { arriba: string; valor: number; abajo: string; pre?: string; suf?: string; dec?: number }; puntos: string[]; hechos: string[] }) => {
    const c = CA.calculadoraDe(slug); if (!c) return
    casos.push({ slug, id, clave: `calculadora:${slug}:${id}`, sector: c.sector, titulo: c.t, url: `calculadoras/${slug}`, ...x, lineas: x.lineas.map(([t, v]) => ({ t, v: R(v) })), total: R(x.total) })
  }
  for (const [kw, kwh] of [[3.45, 200], [4.6, 250], [5.75, 350]]) {
    const e = { ...CM.luzInicial(), kw, kwh }, r = CM.calcularLuz(e), d = CM.datosLuz(), b = CM.calcularLuz({ ...e, pkwh: d.minKwh!.v, pkw: d.minKw!.v })
    const ahorro = R((r.total - b.total) * 365 / 30), kwTxt = String(kw).replace('.', ',')
    caso('factura-luz', `${kw}-${kwh}`, { caso: `${kwTxt} kW · ${kwh} kWh al mes`, lineas: [['Potencia', r.potencia], ['Energía', r.energia], ['Impuestos y otros', r.total - r.potencia - r.energia]], total: r.total, totalTxt: 'Deberías pagar',
      cifra: { arriba: 'Con la tarifa más barata', valor: ahorro, abajo: 'menos al año' }, puntos: ['Mira el precio del kWh', 'Revisa la potencia contratada', 'Quita servicios que no usas'],
      hechos: [`Serie «Calculadora»: cuánto debería pagar de luz una casa con ${kwTxt} kW de potencia y ${kwh} kWh al mes, con el precio habitual del kWh (${CA.eurC(e.pkwh)}) y de la potencia, el IVA del 21 % y el impuesto eléctrico: ${eu(r.total)} al mes, de ellos ${eu(r.impuestos)} de impuestos.`, `Con los precios más bajos que tenemos serían ${eu(b.total)}: unos ${eu(ahorro)} menos al año.`] })
  }
  for (const [precio, n, cuota] of [[3000, 24, 135], [1500, 12, 135], [6000, 36, 190]]) {
    const r = CM.calcularFin({ ...CM.finInicial(), precio, n, cuota }), tae = Math.round(r.tae * 10) / 10
    caso('financiar', `${precio}-${n}`, { caso: `${eu(precio)} en ${n} cuotas de ${eu(cuota)}`, lineas: [['Al contado', precio], [`${n} cuotas de ${eu(cuota)}`, cuota * n]], total: r.pagado, totalTxt: 'Pagas en total',
      cifra: { arriba: 'Pagas de más', valor: R(r.extra), abajo: `con una TAE del ${String(tae).replace('.', ',')} %` }, puntos: ['Pide la TAE por escrito', 'Compara con el precio al contado', 'Tienes 14 días para echarte atrás'],
      hechos: [`Serie «Calculadora»: lo que pagas de verdad si financias algo de ${eu(precio)} en ${n} cuotas de ${eu(cuota)}: ${eu(r.pagado)} en total, ${eu(r.extra)} de más, con una TAE del ${String(tae).replace('.', ',')} %.`, 'En un crédito al consumo tienes 14 días naturales para echarte atrás sin penalización. «Sin intereses» no siempre es gratis: si hay comisión de apertura, la TAE no es cero.'] })
  }
  for (const [n, st, sp] of [[15, 0, 0], [20, 0, 1], [30, 1, 2]]) {
    const e = { ...CA.carnetInicial(), n, st, sp }, r = CA.calcularCarnet(e)
    caso('carnet-de-conducir', `${n}-${st}-${sp}`, { caso: `${n} clases${st + sp ? `, ${st + sp} ${st + sp === 1 ? 'suspenso' : 'suspensos'}` : ', aprobando a la primera'}`, lineas: r.lineas.map(l => [l.t, l.v] as [string, number]), total: r.total, totalTxt: 'El carnet sale por',
      cifra: r.suspender ? { arriba: 'Los suspensos suman', valor: R(r.suspender), abajo: 'más' } : { arriba: 'Cada clase de más', valor: R(e.c), abajo: 'lo habitual' }, puntos: ['Pregunta cuánto dura cada clase', 'Mira si el pack incluye las tasas', 'Cada tasa da 2 convocatorias'],
      hechos: [`Serie «Calculadora»: lo que cuesta sacarse el carnet con ${n} clases prácticas${st + sp ? ` y ${st + sp} suspensos` : ', aprobando a la primera'}, con los precios habituales de autoescuela (matrícula ${eu(e.m)}, clase ${eu(e.c)}, presentación al práctico ${eu(e.p)}) y la tasa de Tráfico de ${CA.eurC(CA.TASA_DGT)}: ${eu(r.total)}.`, `La tasa da 2 convocatorias; si suspendes dos veces hay que pagar otra.${r.suspender ? ` Los suspensos suman ${eu(r.suspender)}.` : ''}`] })
  }
  for (const [comb, km, edad] of [['gasolina', 12000, 8], ['diesel', 20000, 12]] as const) {
    const e = { ...CM.cocheInicial(), comb, km, edad, litro: CM.COMBUSTIBLE[comb] }, r = CM.calcularCoche(e), it = r.lineas.find(l => l.t === 'ITV')?.v ?? 0
    caso('coste-coche', `${comb}-${km}`, { caso: `${comb === 'diesel' ? 'Diésel' : 'Gasolina'} de ${edad} años · ${km.toLocaleString('es-ES')} km al año`, lineas: [['Combustible', r.comb], ['Seguro', e.seguro], ['Mantenimiento', r.mantenimiento], ['ITV', it]], total: r.total, totalTxt: 'Al año',
      cifra: { arriba: 'Al mes son', valor: R(r.mes), abajo: 'solo por tener el coche' }, puntos: ['Compara el seguro al renovar', 'Haz el mantenimiento a tiempo', 'Mira tu consumo real'],
      hechos: [`Serie «Calculadora»: lo que cuesta al año un coche de ${comb === 'diesel' ? 'gasóleo' : 'gasolina'} de ${edad} años que hace ${km.toLocaleString('es-ES')} km: combustible ${eu(r.comb)}, seguro ${eu(e.seguro)}, mantenimiento repartido por kilómetros ${eu(r.mantenimiento)} e ITV ${eu(it)}. En total ${eu(r.total)}, ${eu(r.mes)} al mes.`] })
  }
  for (const [esp, tam, corte] of [['perro', 'pequeno', false], ['perro', 'grande', true], ['gato', 'mediano', false]] as const) {
    const e = { ...CM.mascInicial(), esp, tam, corte, comida: esp === 'perro' ? 47 : 44, pelu: esp === 'perro' ? 4 : 0, vac: esp === 'perro' ? 2 : 1, rc: esp === 'perro' }, r = CM.calcularMasc(e)
    const vet = r.lineas.filter(l => /Revisiones|Vacunas/.test(l.t)).reduce((a, l) => a + l.v, 0), pelu = r.lineas.find(l => l.t === 'Peluquería')?.v ?? 0
    caso('coste-mascota', `${esp}-${tam}`, { caso: esp === 'gato' ? 'Un gato, un año normal' : `Un perro ${tam === 'pequeno' ? 'pequeño' : tam}, un año normal`, lineas: [['Comida', e.comida * 12], ['Veterinario', vet], ...(pelu ? [['Peluquería', pelu] as [string, number]] : []), ...(e.rc ? [['Seguro', CM.RC_PERRO] as [string, number]] : [])], total: r.total, totalTxt: 'Al año',
      cifra: { arriba: 'Al mes son', valor: R(r.mes), abajo: 'sin contar imprevistos' }, puntos: ['Pide presupuesto en el veterinario', 'Compara la peluquería', 'Mira tu seguro de hogar'],
      hechos: [`Serie «Calculadora»: lo que cuesta un año normal con ${esp === 'gato' ? 'un gato' : `un perro ${tam === 'pequeno' ? 'pequeño' : tam}`}: comida ${eu(e.comida * 12)} (los dueños dicen gastar ${e.comida} € al mes, encuesta de OCU), veterinario ${eu(vet)}${pelu ? `, peluquería ${eu(pelu)}` : ''}${e.rc ? `, seguro de responsabilidad civil ${eu(CM.RC_PERRO)}` : ''}. En total ${eu(r.total)}, ${eu(r.mes)} al mes. Sin enfermedades ni urgencias.`] })
  }
  for (const [fibra, lineas, datos, pago] of [['normal', 1, '50', 50], ['1gb', 2, '100', 80]] as const) {
    const r = CM.calcularTel({ fibra, lineas, datos, pago })
    caso('fibra-movil', `${fibra}-${lineas}-${pago}`, { caso: `${fibra === '1gb' ? 'Fibra de 1 Gb' : 'Fibra'} y ${lineas} ${lineas === 1 ? 'línea' : 'líneas'} por ${eu(pago)} al mes`, lineas: r.habitual.partes.map(x => [x.t, x.v] as [string, number]), total: r.habitual.total, totalTxt: 'Lo habitual al mes',
      cifra: { arriba: 'Con lo más barato te ahorras', valor: R(r.ahorroAno), abajo: 'al año' }, puntos: ['Si te suben el precio, puedes irte', 'Mira la permanencia que te queda', 'Pregunta por una tarifa mejor'],
      hechos: [`Serie «Calculadora»: alguien paga ${eu(pago)} al mes por ${fibra === '1gb' ? 'fibra de 1 Gb' : 'fibra'} y ${lineas} ${lineas === 1 ? 'línea móvil' : 'líneas móviles'}. Lo habitual por lo mismo son ${eu(r.habitual.total)} al mes y lo más barato que tenemos, ${eu(r.barato.total)}: se ahorraría unos ${eu(r.ahorroAno)} al año.`, 'Si la compañía te sube el precio, tiene que avisarte con un mes de antelación y puedes irte sin penalización.'] })
  }
  if (CA.calculadoraDe('seguro-mascota')) {
    const e = CA.mascotaInicial(), r = CA.calcularMascota(e)
    caso('seguro-mascota', '25-80', { caso: 'Seguro de 25 € al mes que devuelve el 80 %', lineas: [['Revisión y vacunas', r.rutina], ['Dos consultas y un análisis', r.problema]], total: r.sin, totalTxt: 'Un año en el veterinario',
      cifra: { arriba: 'Para que compense, gasta más de', valor: R(r.necesario), abajo: 'al año en problemas de salud' }, puntos: ['Mira la carencia', 'Lo que ya tenía no lo cubre', 'Fíjate en el límite al año'],
      hechos: [`Serie «Calculadora»: un seguro de mascota de 25 € al mes (300 € al año) que devuelve el 80 % de cada factura. Un año tranquilo en el veterinario (revisión y vacunas) son unos ${eu(r.rutina)}. Para que el seguro compense hay que gastar más de ${eu(r.necesario)} al año en enfermedades o accidentes que cubra.`] })
  }
  const { writeFileSync: w } = await import('node:fs')
  for (const destino of ['../publico/calculadoras-videos.json', '../functions/calculadoras.json']) w(new URL(destino, import.meta.url), JSON.stringify(casos))
  console.log('casos de calculadoras para vídeos', casos.length)
}
// Informe Precio Pagado 2026: cifras congeladas, con cada fuente enlazada (lo que lee un periodista o una IA)
{
  const c = cabeceraDe('informe-2026'), ns = INF.notaSimple, ce = INF.cerrajero, inc = INF.incineracion
  const ex = (v: number) => v.toLocaleString('es-ES', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'
  const fuentes = (xs: { t: string; u: string }[]) => `<ul>${xs.map(x => `<li><a href="${esc(x.u)}" rel="noopener">${esc(x.t)}</a></li>`).join('')}</ul>`
  const qs = [
    { p: '¿Cuánto cuesta una nota simple del Registro?', r: `En la sede oficial de los Registradores cuesta ${ns.oficial.n} (${ex(ns.oficial.p)}) por finca, según el arancel publicado en el BOE. En ${ns.casos.length} reclamaciones públicas hay quien pagó entre ${ex(ns.min)} y ${ex(ns.max)} en webs intermediarias.` },
    { p: '¿Cuánto cobra un cerrajero por abrir una puerta?', r: `Con ${ce.habitual.n} precios de ${ce.habitual.desde} a ${ce.habitual.hasta}, lo habitual en horario normal son ${P.eur(ce.habitual.med)}; la mitad está entre ${P.eur(ce.habitual.lo)} y ${P.eur(ce.habitual.hi)}. En ${ce.casos.length} reclamaciones públicas hay cobros de ${P.eur(ce.min)} a ${P.eur(ce.max)} por aperturas sin romper nada.` },
    { p: '¿Cuánto cuesta un funeral con incineración?', r: `Las ${inc.tarifas} tarifas publicadas que hemos reunido (${inc.habitual.desde}–${inc.habitual.hasta}) van de ${P.eur(inc.min)} a ${P.eur(inc.max)}. Lo habitual son ${P.eur(inc.habitual.med)} y la mitad está entre ${P.eur(inc.habitual.lo)} y ${P.eur(inc.habitual.hi)}.` },
  ]
  paginas.push({ ruta: 'informe-2026', t: sinMarca(c.t), d: c.d,
    ld: [migas([['Precio Pagado', ''], ['Informe 2026', 'informe-2026']]), faq(qs),
      { '@context': 'https://schema.org', '@type': 'Article', headline: sinMarca(c.t), description: c.d, datePublished: INF.fecha, dateModified: INF.fecha, inLanguage: 'es-ES', mainEntityOfPage: `${SITIO}/informe-2026`, author: { '@type': 'Organization', name: 'Precio Pagado', url: SITIO }, publisher: { '@type': 'Organization', name: 'Precio Pagado', logo: { '@type': 'ImageObject', url: `${SITIO}/icono-512.png` } } },
      { '@context': 'https://schema.org', '@type': 'Dataset', name: 'Precios reales de servicios en España (Precio Pagado, 2026)', description: `${INF.totales.precios} precios de ${INF.totales.sectores} sectores (talleres, dentistas, veterinarios, cerrajeros, funerarias, trámites…), cada uno con su fuente: facturas, presupuestos, tarifas publicadas, aranceles oficiales y reclamaciones públicas.`, url: `${SITIO}/informe-2026`, dateModified: INF.fecha, inLanguage: 'es-ES', isAccessibleForFree: true, creator: { '@type': 'Organization', name: 'Precio Pagado', url: SITIO }, spatialCoverage: 'España', distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITIO}/informe-2026-datos.csv` }] }],
    html: `<main><h1>${esc(sinMarca(c.t))}</h1><p>Datos a ${esc(INF.fecha)}. ${esc(c.d)}</p>`
      + `<p>${INF.totales.precios} precios con su fuente, ${INF.totales.pagados} pagados de verdad, ${INF.totales.trabajos} trabajos y ${INF.totales.sectores} sectores.</p>`
      + `<h2>1. La nota simple que cuesta ${esc(ex(ns.oficial.p))} y se paga hasta a ${esc(ex(ns.max))}</h2><p>${esc(qs[0].r)} Hasta ${esc(String(ns.veces).replace('.', ','))} veces la tarifa oficial.</p>${fuentes([{ t: ns.oficial.fuente, u: ns.oficial.u }, ...ns.casos.map((x: { p: number; u: string }) => ({ t: `Reclamación pública en OCU: ${ex(x.p)}`, u: x.u }))])}`
      + `<h2>2. Abrir una puerta: ${esc(P.eur(ce.habitual.med))} lo habitual, hasta ${esc(P.eur(ce.max))} en reclamaciones</h2><p>${esc(qs[1].r)}</p>${fuentes([{ t: 'Los precios de referencia, cada uno con su fuente', u: `${SITIO}/${ce.habitual.ruta}` }, ...ce.casos.map((x: { p: number; u: string }) => ({ t: `Reclamación pública en OCU: ${P.eur(x.p)}`, u: x.u }))])}`
      + `<h2>3. Un funeral con incineración: de ${esc(P.eur(inc.min))} a ${esc(P.eur(inc.max))}</h2><p>${esc(qs[2].r)}</p>${fuentes([{ t: 'Las tarifas, cada una con su fuente', u: `${SITIO}/${inc.habitual.ruta}` }])}`
      + `<h2>Cómo se ha hecho y sus límites</h2><p>Precios de reclamaciones públicas, foros, facturas subidas a la web, tarifas publicadas por los negocios, aranceles oficiales y estudios publicados, cada uno con su enlace. Lo habitual es la mediana de los precios comparables; las reclamaciones se enseñan aparte. No es una encuesta ni una muestra representativa. No se nombra a ningún negocio. Las cifras de esta página están congeladas a ${esc(INF.fecha)}.</p>`
      + `<h2>Para medios</h2><p>Puedes usar las cifras citando «Precio Pagado» con un enlace a esta página. <a href="/informe-2026-datos.csv">Descargar los datos (CSV)</a>. Contacto: hola@preciopagado.es.</p></main>` })
}
// Calculadoras: índice y una página por calculadora, con lo que calcula, las normas, los precios y sus fuentes
{
  const fuentes = (xs: { t: string; u: string }[]) => `<h2>Fuentes</h2><ul>${xs.map(x => `<li><a href="${esc(x.u)}" rel="noopener">${esc(x.t)}</a></li>`).join('')}</ul>`
  const ci = cabeceraDe('calculadoras')
  const lista = [...CA.CALCULADORAS.map(c => ({ h: `calculadoras/${c.slug}`, t: c.t, d: c.d })), ...(SEGUROS_ACTIVO ? [{ h: 'seguro-dental', t: '¿Te compensa un seguro dental?', d: 'Marca los tratamientos y compara la cuota con lo que pagarías sin seguro.' }] : [])]
  paginas.push({ ruta: 'calculadoras', t: sinMarca(ci.t), d: ci.d, ld: [migas([['Precio Pagado', ''], ['Calculadoras', 'calculadoras']])],
    html: `<main><h1>Calculadoras</h1><p>${esc(ci.d)}</p><ul>${lista.map(c => `<li>${a(c.h, c.t)}: ${esc(c.d)}</li>`).join('')}</ul></main>` })
  const app = (ruta: string, nombre: string) => ({ '@context': 'https://schema.org', '@type': 'WebApplication', name: nombre, url: `${SITIO}/${ruta}`, applicationCategory: 'FinanceApplication', operatingSystem: 'Web', inLanguage: 'es-ES', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } })
  const ref = (r: ReturnType<typeof CA.datosCarnet>['practica']) => r ? `${esc(CA.textoReferencia(r))} (${a(r.ruta, `${r.n} precios`)})` : ''
  const pagina = (slug: string, cuerpo: string, qs: { p: string; r: string }[], fs: { t: string; u: string }[]) => {
    const ruta = `calculadoras/${slug}`, c = cabeceraDe(ruta), cal = CA.calculadoraDe(slug)!
    paginas.push({ ruta, t: sinMarca(c.t), d: c.d, ld: [migas([['Precio Pagado', ''], ['Calculadoras', 'calculadoras'], [cal.t, ruta]]), faq(qs), app(ruta, cal.t)],
      html: `<main><nav>${a('calculadoras', 'Calculadoras')}</nav><h1>${esc(cal.t)}</h1><p>${esc(c.d)}</p>${cuerpo}${preguntas(qs)}${fuentes(fs)}</main>` })
  }
  {
    const d = CA.datosCarnet(), x = CA.calcularCarnet(CA.carnetInicial())
    pagina('carnet-de-conducir', `<h2>Lo que entra en el precio</h2><ul><li>Matrícula y teórico. ${ref(d.matricula)}</li><li>Cada clase práctica. ${ref(d.practica)}</li><li>Presentación al examen práctico. ${ref(d.presentacion)}</li><li>Tasa de Tráfico: ${esc(CA.eurC(CA.TASA_DGT))}, igual en toda España, con dos convocatorias.</li></ul>`
      + `<p>Con lo habitual y 20 clases prácticas, aprobando a la primera: ${esc(P.eur(Math.round(x.total)))}.</p>`
      + `<h2>Lo que dicen los estudios</h2><ul>${CA.ESTUDIOS_CARNET.map(e => `<li>${esc(P.eur(e.p))}: ${esc(e.t)} (<a href="${esc(e.u)}" rel="noopener">${esc(e.fu)}</a>)</li>`).join('')}</ul>`, CA.PREGUNTAS_CARNET, CA.FUENTES_CARNET)
  }
  pagina('garantia', `<h2>Los plazos</h2><ul><li>Producto nuevo comprado desde el 1 de enero de 2022: 3 años desde la entrega. Si en los 2 primeros la tienda dice que lo has roto tú, le toca demostrarlo a ella.</li><li>Segunda mano o reacondicionado comprado a una tienda: 3 años salvo pacto, nunca menos de 1. El primer año, si hay dudas, lo demuestra la tienda.</li><li>Comprado a otra persona: no hay garantía; 6 meses para reclamar por vicios ocultos (Código Civil).</li><li>Reparación de un aparato de casa: 3 meses. Reparación en un taller de coches: 3 meses o 2.000 km.</li></ul>`
    + `<h2>Si ya no está en garantía: lo que cuesta arreglarlo</h2><ul>${CA.PRODUCTOS_GARANTIA.map(p => { const r = CA.precioArreglo(p.ficha); return r ? `<li>${a(r.ruta, r.nombre)}: ${esc(CA.textoReferencia(r))}</li>` : '' }).join('')}</ul>`, CA.PREGUNTAS_GARANTIA, CA.FUENTES_GARANTIA)
  {
    const eu = (v: number) => esc(P.eur(Math.round(v)))
    const lineas = (xs: { t: string; d: string; v: number }[]) => `<ul>${xs.map(l => `<li>${esc(l.t)} (${esc(l.d)}): ${esc(CA.eurC(Math.round(l.v * 100) / 100))}</li>`).join('')}</ul>`
    const luz = CM.calcularLuz(CM.luzInicial()), dl = CM.datosLuz()
    pagina('factura-luz', `<h2>Un ejemplo: 4,6 kW y 250 kWh en 30 días</h2>${lineas(luz.lineas)}<p>Total: ${eu(luz.total)}. ${dl.kwh ? `Precio del kWh: ${esc(CA.textoReferencia(dl.kwh))} (${a(dl.kwh.ruta, `${dl.kwh.n} precios`)}).` : ''} ${dl.kw ? `Potencia: ${esc(CA.textoReferencia(dl.kw))} por kW y día.` : ''}</p>`, CM.PREGUNTAS_LUZ, CM.FUENTES_LUZ)
    const tel = CM.calcularTel(CM.telInicial())
    pagina('fibra-movil', `<h2>Lo habitual por fibra y una línea</h2><ul>${tel.habitual.partes.map(x => `<li>${a(x.ruta, x.t)}: ${esc(CA.eurC(x.v))} al mes</li>`).join('')}</ul><p>Lo más barato que tenemos por lo mismo: ${esc(CA.eurC(tel.barato.total))} al mes.</p>`, CM.PREGUNTAS_TEL, CM.FUENTES_TEL)
    const fin = CM.calcularFin(CM.finInicial())
    pagina('financiar', `<h2>Un ejemplo</h2><p>3.000 € en ${fin.n} cuotas de ${esc(CA.eurC(fin.cuota))}: pagas ${eu(fin.pagado)} en total, ${eu(fin.extra)} de más, con una TAE del ${esc(fin.tae.toLocaleString('es-ES', { maximumFractionDigits: 2 }))} %.</p>`, CM.PREGUNTAS_FIN, CM.FUENTES_FIN)
    const ma = CM.calcularMasc(CM.mascInicial())
    pagina('coste-mascota', `<h2>Un perro mediano en un año normal</h2>${lineas(ma.lineas)}<p>Total: ${eu(ma.total)} al año, unos ${eu(ma.mes)} al mes. OCU: 1.131 € de media en un perro y 986 € en un gato.</p>`, CM.PREGUNTAS_MASC, CM.FUENTES_MASC)
    const co = CM.calcularCoche(CM.cocheInicial())
    pagina('coste-coche', `<h2>Un coche de gasolina de 8 años, 12.000 km al año</h2>${lineas(co.lineas)}<p>Total: ${eu(co.total)} al año, ${eu(co.mes)} al mes.</p><h2>ITV oficial por comunidad</h2><ul>${CM.itvs().map(z => `<li>${esc(z.zona)}: ${z.gasolina ? `gasolina ${esc(CA.eurC(z.gasolina))}` : ''}${z.diesel ? `, diésel ${esc(CA.eurC(z.diesel))}` : ''}</li>`).join('')}</ul>`, CM.PREGUNTAS_COCHE, CM.FUENTES_COCHE)
    pagina('reparar-o-comprar', `<h2>Cuánto duran y cuánto cuesta repararlos</h2><ul>${CM.APARATOS.map(x => { const r = CM.arregloDe(x.k); return `<li>${esc(x.t)}: ${esc(String(x.vida).replace('.', ','))} años de vida media${r ? `; reparar, ${esc(CA.textoReferencia(r))} (${a(r.ruta, `${r.n} precios`)})` : ''}</li>` }).join('')}</ul>`, CM.PREGUNTAS_REP, CM.FUENTES_REP)
    const ent = CM.costeServicio('entierro'), inc = CM.costeServicio('incineracion'), dc = CM.calcularDec(CM.decInicial())
    pagina('seguro-decesos', `<h2>Lo que cuesta sin seguro</h2><ul>${ent ? `<li>${a(ent.ruta, 'Entierro')}: ${esc(CA.textoReferencia(ent))}</li>` : ''}${inc ? `<li>${a(inc.ruta, 'Incineración')}: ${esc(CA.textoReferencia(inc))}</li>` : ''}</ul><p>Con una cuota de ${eu(CM.decInicial().prima)} al año, lo pagado iguala lo que cuesta un entierro en ${dc.anos ?? 'más de 80'} años.</p>`, CM.PREGUNTAS_DEC, CM.FUENTES_DEC)
  }
  if (CA.calculadoraDe('seguro-mascota')) {
    const pr = CA.preciosMascota()
    pagina('seguro-mascota', `<h2>Lo que cuesta el veterinario</h2><ul>${CA.GASTOS_MASCOTA.filter((g, i, xs) => pr[g.k] && xs.findIndex(y => y.ficha === g.ficha) === i).map(g => `<li>${a(pr[g.k]!.ruta, pr[g.k]!.nombre)}: ${esc(CA.textoReferencia(pr[g.k]!))}</li>`).join('')}</ul>`
      + `<h2>Lo que cuestan algunos seguros (al mes)</h2><ul>${CA.MERCADO_MASCOTA.map(m => `<li>${esc(m.t)}: ${esc(CA.eurC(m.p))}. ${esc(m.d)} (<a href="${esc(m.u)}" rel="nofollow noopener">${esc(m.fu)}</a>)</li>`).join('')}</ul><p>No vendemos seguros ni cobramos de ninguna aseguradora.</p>`, CA.PREGUNTAS_MASCOTA, CA.FUENTES_MASCOTA)
  }
}
// Comparar presupuestos
{
  const c = cabeceraDe('comparar-presupuestos')
  const qs = [
    { p: '¿Cuántos presupuestos puedo comparar?', r: 'Hasta 3 a la vez, del mismo trabajo. Vale una foto con el móvil o el PDF.' },
    { p: '¿Se publica algo de mis presupuestos?', r: 'No. Solo los leemos para compararlos. Los archivos se borran solos a los 2 días.' },
    { p: '¿Qué comparáis?', r: 'El total, cada trabajo contra lo que paga la gente (con el IVA y los gastos comunes repartidos) y las partidas que aparecen en uno y no en otro.' },
    { p: '¿De qué sectores?', r: 'De cualquiera que tengamos: talleres, dentistas, veterinarios, reformas, cerrajeros, mudanzas, electrodomésticos y más.' },
  ]
  paginas.push({ ruta: 'comparar-presupuestos', t: sinMarca(c.t), d: c.d, ld: [migas([['Precio Pagado', ''], ['Comparar presupuestos', 'comparar-presupuestos']]), faq(qs)],
    html: `<main><h1>Compara tus presupuestos</h1><p>${esc(c.d)}</p><h2>Cómo funciona</h2><ol><li>Sube 2 o 3 presupuestos del mismo trabajo.</li><li>Los leemos línea a línea y comparamos cada trabajo con lo que paga la gente.</li><li>Te decimos cuál conviene, qué incluye cada uno y qué preguntar antes de aceptar.</li></ol>${preguntas(qs)}<p>${a('guias', 'Guías de precios')} · ${a('subir', 'Revisar un solo presupuesto')}</p></main>` })
}
// Reclamar un cobro de más
{
  const RC = await import('../src/lib/reclamar.ts')
  const CH = await import('../src/lib/reclamarChat.ts')
  // Ejemplos (no son casos de nadie): lo que contaría alguien y lo que le responde el asistente
  const ejemplo = (t: string, n?: string, m?: string) => {
    const x = CH.leer(t, n && m ? { n: n as never, m: m as never } : {}), r = RC.regla(x.n ?? 'otro', x.m ?? 'caro'), h = x.cobrado ? CH.habitualDe(x) : null
    return `<p><b>Ejemplo:</b> «${esc(t)}».</p><p>${esc(r.titulo)}. ${esc(r.normas[0])} Qué pedir: ${esc(r.pide)}${h && !h.porHora ? ` Por este trabajo (${esc(h.nombre.toLowerCase())}), la gente paga normalmente ${esc(P.eur(Math.round(h.med)))} (${h.n} precios).` : ''}</p>`
  }
  const c = cabeceraDe('reclamar')
  const motivos = RC.MOTIVOS.map(([m, t]) => { const r = RC.regla('taller', m); return `<h3>${esc(t)}</h3><p>${esc(r.titulo)}. ${esc(r.normas.join(' '))} Qué pedir: ${esc(r.pide)}</p>` }).join('')
  paginas.push({ ruta: 'reclamar', t: sinMarca(c.t), d: c.d, ld: [migas([['Precio Pagado', ''], ['Reclamar un cobro de más', 'reclamar']]), faq(RC.PREGUNTAS_RECLAMAR)],
    html: `<main><h1>¿Te han cobrado de más? Cómo reclamar</h1><p>${esc(c.d)}</p><h2>Qué dice la norma, caso por caso (talleres)</h2>${motivos}<h2>Los pasos</h2><ol>${RC.pasos({ n: 'taller', m: 'sin_presupuesto', empresa: '', fecha: '', que: '', cobrado: 0, presupuesto: 0, hab: 0 }).map(x => `<li>${esc(x)}</li>`).join('')}</ol><h2>Cuéntanos qué ha pasado</h2><p>Un asistente te pregunta lo que falta, te dice qué dice la norma en tu caso, lo compara con lo que paga la gente por lo mismo y te deja el escrito listo. No guardamos lo que escribes.</p>${CH.EJEMPLOS.map(t => ejemplo(t)).join('')}<h2>Casos frecuentes</h2><ul>${RC.CASOS.map(x => `<li>${a(`reclamar/${x.slug}`, x.h1)}</li>`).join('')}</ul>${preguntas(RC.PREGUNTAS_RECLAMAR)}<h2>Fuentes</h2><ul>${RC.FUENTES_RECLAMAR.map(f => `<li><a href="${esc(f.u)}" rel="nofollow noopener">${esc(f.t)}</a></li>`).join('')}</ul><p>${a('subir', 'Sube tu factura')} · ${a('es-normal', '¿Es normal lo que me han cobrado?')}</p></main>` })
  // Vídeos de la serie «¿Puedes reclamar?»: cada caso con lo que dice la norma. Las funciones los leen de la web
  // (reclamar-videos.json) o de la copia que va con ellas (functions/reclamar.json)
  const vids = RC.CASOS.map(x => {
    const r = RC.regla(x.n, x.m), nt = ({ taller: 'el Real Decreto 1457/1986, que regula los talleres', aparatos: 'el Real Decreto 58/1988, sobre la reparación de aparatos de uso doméstico', otro: x.m === 'supera' ? '' : 'la Ley General para la Defensa de los Consumidores y Usuarios' } as Record<string, string>)[x.n]
    return { clave: `reclamar:${x.slug}`, slug: x.slug, url: `reclamar/${x.slug}`, sector: x.sector ?? '', titulo: x.h1, puedes: r.puedes, ...x.video,
      hechos: [`Serie «¿Puedes reclamar?»: este vídeo no va de precios, va de derechos. El caso: ${x.h1}.`, `Respuesta: ${r.titulo}.`, `Lo que dice ${nt || 'la norma'}: ${r.normas.join(' ')}`, `Qué pedir: ${r.pide}`, `${RC.PLAZO_RESPUESTA} Si no contestan o no convence, se reclama gratis en la oficina de consumo del ayuntamiento o de la comunidad.`,
        'Adapta el arco: gancho con el caso, intriga (¿se puede reclamar?), revelación (lo que dice la norma), qué pedir y que sea por escrito, y en el remate pregunta si les ha pasado y di que el escrito listo para mandar está en precio pagado punto es. Habla en general («la norma dice»), sin prometer que se recupera el dinero y sin dar consejo legal. En la voz, no leas el número del decreto: di «el decreto que regula los talleres» o «el de reparaciones de aparatos de casa».'] }
  })
  // Lo que necesita la IA del chat de /reclamar: tipos de negocio, motivos, sectores y lo que dice la norma en cada caso
  writeFileSync(new URL('../functions/reclamar-reglas.json', import.meta.url), JSON.stringify({
    negocios: RC.NEGOCIOS, motivos: RC.MOTIVOS, sectores: SECTORES.filter(x => x.k !== 'seguros').map(x => [x.k, x.nombre]),
    reglas: RC.NEGOCIOS.flatMap(([n]) => RC.MOTIVOS.map(([m]) => { const r = RC.regla(n, m); return { n, m, puedes: r.puedes, titulo: r.titulo, normas: r.normas, pide: r.pide } })),
    plazo: RC.PLAZO_RESPUESTA,
  }))
  for (const destino of ['../publico/reclamar-videos.json', '../functions/reclamar.json']) writeFileSync(new URL(destino, import.meta.url), JSON.stringify(vids))
  for (const x of RC.CASOS) {
    const ruta = `reclamar/${x.slug}`, ch = cabeceraDe(ruta), r = RC.regla(x.n, x.m)
    const e = { n: x.n, m: x.m, empresa: '', fecha: '', que: '', cobrado: 0, presupuesto: 0, hab: 0 }
    paginas.push({ ruta, t: sinMarca(ch.t), d: ch.d, ld: [migas([['Precio Pagado', ''], ['Reclamar un cobro de más', 'reclamar'], [x.h1, ruta]]), faq(RC.PREGUNTAS_RECLAMAR)],
      html: `<main><nav>${a('reclamar', 'Reclamar un cobro de más')}</nav><h1>${esc(x.h1)}</h1><p>${esc(x.intro)}</p><h2>${esc(r.titulo)}</h2><ul>${r.normas.map(n => `<li>${esc(n)}</li>`).join('')}</ul><p>Qué pedir: ${esc(r.pide)}</p><h2>Un ejemplo</h2>${ejemplo(x.ejemplo, x.n, x.m)}<h2>Lo que conviene saber</h2><ul>${x.consejos.map(c => `<li>${esc(c)}</li>`).join('')}</ul><h2>Los pasos</h2><ol>${RC.pasos(e).map(p => `<li>${esc(p)}</li>`).join('')}</ol><h2>El escrito</h2><pre>${esc(RC.carta(e))}</pre>${x.sector && x.k ? `<p>${a(`${x.sector}/${x.k}`, 'Lo que paga la gente por este trabajo')}</p>` : ''}<h2>Otros casos</h2><ul>${RC.CASOS.filter(o => o !== x).map(o => `<li>${a(`reclamar/${o.slug}`, o.h1)}</li>`).join('')}</ul><h2>Fuentes</h2><ul>${RC.FUENTES_RECLAMAR.map(f => `<li><a href="${esc(f.u)}" rel="nofollow noopener">${esc(f.t)}</a></li>`).join('')}</ul></main>` })
  }
}
// ITV: tarifa oficial de cada comunidad
{
  const c = cabeceraDe('itv'), rs = REGISTROS.filter(r => r.g === 'itv' && (r.p ?? r.mn) != null)
  paginas.push({ ruta: 'itv', t: sinMarca(c.t), d: c.d, ld: [migas([['Precio Pagado', ''], ['Precios', 'precios'], ['Talleres', 'talleres'], ['ITV', 'itv']])],
    html: `<main><nav>${a('precios', 'Precios')} › ${a('talleres', 'Talleres')} › ITV</nav><h1>${esc(TRABAJOS.find(t => t.k === 'itv')!.titulo)}</h1><p>${esc(c.d)}</p><table><thead><tr><th>Comunidad y combustible</th><th>Precio</th><th>Fuente</th></tr></thead><tbody>${rs.map(r => `<tr><td>${esc(r.d.replace('ITV turismo ', ''))}</td><td>${esc(P.eur((r.p ?? r.mn)!))}</td><td>${r.u ? `<a href="${esc(r.u)}" rel="nofollow noopener">${esc(r.fu)}</a>` : esc(r.fu)}</td></tr>`).join('')}</tbody></table></main>` })
}

writeFileSync(new URL('../.cache-paginas.json', import.meta.url), JSON.stringify(paginas))
// Redirecciones de las páginas antiguas de taller (/embrague → /talleres/embrague), para firebase.json
writeFileSync(new URL('../.cache-redirecciones.json', import.meta.url), JSON.stringify(TRABAJOS.filter(t => t.k !== 'itv').map(t => ({ source: `/${t.k}`, destination: `/talleres/${t.k}`, type: 301 }))))
// Direcciones válidas de la web que no tienen HTML propio: firebase.json las sirve con index.html y todo lo demás
// devuelve un 404 de verdad (antes cualquier dirección inventada daba 200 y Google lo marcaba como «soft 404»)
{
  const { FUENTES } = await import('../src/lib/fuentes.ts')
  const { PROVINCIAS } = await import('../src/lib/geo.ts')
  const re = (xs: string[]) => xs.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const fijas = ['comprobar', 'subir', 'mapa', 'seguros', 'seguro-dental', 'banco', 'mis-facturas', 'lo-que-viene', 'ejemplo-factura', 'indice', 'precios', 'explorar', 'sectores', 'como-funciona', 'que-hacemos', 'preguntas', 'aviso-legal', 'privacidad', 'cookies', 'itv', 'precios-en', 'guias', 'comparar-presupuestos', 'es-normal', 'informe-2026', 'calculadoras', 'reclamar']
  const subs: Record<string, string[]> = { talleres: TRABAJOS.map(t => t.k) }
  for (const [k, f] of Object.entries(FUENTES)) subs[k] = (f as { items: { k: string }[] }).items.map(i => i.k)
  const rutas = [
    `^/(${re(fijas)})/?$`,
    ...Object.entries(subs).map(([k, xs]) => `^/${k}(/(${re(xs)}))?/?$`),
    `^/precios-en/(${re(PROVINCIAS.map(p => P.slugProvincia(p.c)))})(/(${re(SECTORES.map(x => x.k))}))?/?$`,
    `^/es-normal/(${re(EN.preguntas().map(e => e.slug))})/?$`,
    `^/calculadoras/(${re(CA.CALCULADORAS.map(c => c.slug))})/?$`,
    `^/reclamar/(${re((await import('../src/lib/reclamar.ts')).CASOS.map(c => c.slug))})/?$`,
    '^/(baja|mi-factura)/[\\w-]+$', '^/indice/\\d{4}-\\d{2}$', '^/mapa/[a-z_]+/[a-z0-9_]+$', '^/boletin/(confirmar|baja)/[\\w.]+$',
  ]
  writeFileSync(new URL('../.cache-rutas.json', import.meta.url), JSON.stringify(rutas))
}
console.log('páginas con HTML para Google', paginas.length)
