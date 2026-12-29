// Comprueba src/data/esnormal.json antes de construir la web: si algo no cumple, construir.sh se para y no se publica.
// Las preguntas que añade la tarea automática llevan "auto": "AAAA-MM-DD" y tienen reglas más estrictas:
// solo trabajos con lo habitual calculado (5 o más precios comparables) y ningún importe escrito a mano.
;(globalThis as Record<string, unknown>).location = { protocol: 'http:', hostname: 'build', hash: '', pathname: '/', search: '' }
const { fichas } = await import('../src/lib/catalogo.ts')
const { readFileSync } = await import('node:fs')

type E = { slug: string; sector: string; k: string; pregunta: string; corta: string; normal: [string, string][]; alarma: string[]; faq: { p: string; r: string }[]; claves: string[]; auto?: string }
const es = JSON.parse(readFileSync(new URL('../src/data/esnormal.json', import.meta.url), 'utf8')) as E[]
const fallos: string[] = []
const mal = (e: E, m: string) => fallos.push(`${e.slug || '(sin slug)'}: ${m}`)
const PROHIBIDO = /\b(estaf\w*|tim[oa]s?|timar|robo|robar\w*|ladr[oó]n\w*)\b/i
const vistos = new Set<string>(), trabajos = new Set<string>()

for (const e of es) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.slug || '')) mal(e, 'el slug tiene que ir en minúsculas y con guiones')
  if (vistos.has(e.slug)) mal(e, 'slug repetido'); vistos.add(e.slug)
  if (trabajos.has(`${e.sector}/${e.k}`)) mal(e, `ya hay otra pregunta para ${e.sector}/${e.k}`); trabajos.add(`${e.sector}/${e.k}`)
  const f = fichas(e.sector).find(x => x.k === e.k)
  if (!f) { mal(e, `no existe el trabajo ${e.sector}/${e.k} o no tiene precios`); continue }
  if (!/^¿Es normal .+\?$/.test(e.pregunta || '')) mal(e, 'la pregunta tiene que empezar por «¿Es normal» y acabar en «?»')
  if (!e.corta || !Array.isArray(e.normal) || !Array.isArray(e.alarma) || !Array.isArray(e.faq) || !Array.isArray(e.claves)) { mal(e, 'faltan campos'); continue }
  const textos = [e.pregunta, e.corta, ...e.normal.flat(), ...e.alarma, ...e.faq.flatMap(q => [q.p, q.r])]
  if (textos.some(t => typeof t !== 'string' || !t.trim())) mal(e, 'hay textos vacíos')
  if (textos.some(t => PROHIBIDO.test(t))) mal(e, 'usa palabras como estafa, timo o robo: hay que decir «cobrar de más»')
  if (e.auto) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.auto)) mal(e, '"auto" tiene que ser una fecha AAAA-MM-DD')
    if (!f.habitual || f.habitual.pocos || (f.a.s?.n ?? 0) < 5) mal(e, 'las preguntas automáticas solo valen para trabajos con lo habitual calculado (5 o más precios comparables)')
    // Ninguna cifra escrita a mano: los precios los calcula la web. En las respuestas de las preguntas frecuentes
    // se admiten números que no son precios (plazos de una ley: «3 meses», «2 años»), nunca euros.
    if (textos.some(t => /€|euros?\b|eur\b/i.test(t))) mal(e, 'no puede llevar importes escritos a mano')
    if ([e.pregunta, e.corta, ...e.normal.flat(), ...e.alarma].some(t => /\d/.test(t))) mal(e, 'la pregunta, la explicación y las listas no pueden llevar números')
    if (e.normal.length < 2 || e.normal.length > 4) mal(e, '«cuándo es normal» necesita de 2 a 4 motivos')
    if (e.alarma.length < 3 || e.alarma.length > 5) mal(e, '«cuándo no es normal» necesita de 3 a 5 señales')
    if (e.faq.length < 2 || e.faq.length > 3) mal(e, 'necesita 2 o 3 preguntas frecuentes')
    if (e.claves.length < 3 || e.claves.length > 6 || e.claves.some(c => c !== c.toLowerCase())) mal(e, 'necesita de 3 a 6 claves de búsqueda en minúsculas')
    if (textos.some(t => t.length > 400)) mal(e, 'algún texto pasa de 400 caracteres')
  }
}
// El precio de los carburantes (lo actualiza la tarea «Datos oficiales»): cifras con sentido y con su fuente
{
  const c = JSON.parse(readFileSync(new URL('../src/data/combustible.json', import.meta.url), 'utf8'))
  for (const k of ['gasolina', 'diesel']) if (!(typeof c[k] === 'number' && c[k] >= 0.9 && c[k] <= 2.6)) fallos.push(`combustible.json: «${k}» tiene que estar entre 0,9 y 2,6 €`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.fecha ?? '')) fallos.push('combustible.json: «fecha» tiene que ser AAAA-MM-DD')
  if (!c.fuente || !/^https:\/\//.test(c.u ?? '')) fallos.push('combustible.json: falta la fuente o el enlace')
}
if (fallos.length) { console.error('✗ esnormal.json no cumple:\n' + fallos.map(x => '  - ' + x).join('\n')); process.exit(1) }
console.log(`✓ esnormal.json: ${es.length} preguntas (${es.filter(e => e.auto).length} automáticas)`)
