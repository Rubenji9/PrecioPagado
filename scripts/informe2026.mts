// Congela las cifras del «Informe Precio Pagado 2026» en src/data/informe2026.json y los datos en public/informe-2026-datos.csv.
// Se ejecuta una vez (npx --yes tsx scripts/informe2026.mts): las cifras de un informe que cita la prensa no pueden cambiar solas.
;(globalThis as Record<string, unknown>).location = { protocol: 'http:', hostname: 'build', hash: '', pathname: '/', search: '' }
const { SECTORES } = await import('../src/lib/datos.ts')
const { fichas } = await import('../src/lib/catalogo.ts')
const { todos } = await import('../src/lib/todo.ts')
const { writeFileSync } = await import('node:fs')
const FECHA = '2026-12-29'
const T = todos()
const ficha = (s: string, k: string) => fichas(s).find(f => f.k === k)!
const habitual = (s: string, k: string) => { const f = ficha(s, k); return { med: f.habitual!.med, lo: f.habitual!.lo, hi: f.habitual!.hi, n: f.a.s!.n, desde: f.a.periodo.desde, hasta: f.a.periodo.hasta, ruta: `${s}/${k}` } }
const caso = (p: { p: number; fe: string; d: string; u: string; fu: string }) => ({ p: p.p, fecha: p.fe, d: p.d, u: p.u, fuente: p.fu })

// 1) Nota simple: arancel oficial frente a lo pagado en webs intermediarias
const ns = ficha('tramites', 'nota_simple').puntos
const oficial = ns.find(p => p.tipo === 'Oficial' || /BOE/.test(p.fu))!
const intermediarias = ns.filter(p => p.tipo === 'Reclamación').sort((a, b) => a.p - b.p).map(caso)
// 2) Cerrajero: lo habitual por abrir una puerta frente a lo que se denuncia por aperturas sin romper nada
const cer = ficha('cerrajeros', 'apertura')
const cerRecl = cer.puntos.filter(p => p.tipo === 'Reclamación').sort((a, b) => a.p - b.p).map(caso)
// 3) Funeral con incineración: el abanico de tarifas publicadas
const fun = ficha('funerarias', 'incineracion')
const funTar = fun.puntos.filter(p => p.tipo === 'Tarifa').map(p => p.p).sort((a, b) => a - b)
const ocu2021 = fun.puntos.find(p => /OCU, estudio/.test(p.fu))

// Lo que se repite en las reclamaciones públicas: un precio anunciado bajo y un cargo final mucho mayor (dos ejemplos leídos en OCU)
const patron = [
  { anunciado: 6.9, cobrado: 38.48, u: 'https://www.ocu.org/reclamar/lista-reclamaciones-publicas/devoluci-C3-B3n-cobro/54353f34e993ada673' },
  { anunciado: 9.9, cobrado: 42.11, u: 'https://www.ocu.org/reclamar/lista-reclamaciones-publicas/reembolso-de-42-11-E2-82-AC/10cde6f083db5c739b' },
]
const datos = {
  fecha: FECHA,
  totales: { precios: T.length, pagados: T.filter(p => p.pagado).length, sectores: SECTORES.length, trabajos: SECTORES.reduce((a, s) => a + fichas(s.k).length, 0), desde2025: T.filter(p => +p.fe.slice(0, 4) >= 2025).length },
  notaSimple: { oficial: { p: oficial.p, d: oficial.d, u: oficial.u, fuente: oficial.fu, n: oficial.n }, casos: intermediarias, min: intermediarias[0].p, max: intermediarias.at(-1)!.p, veces: Math.round(intermediarias.at(-1)!.p / oficial.p * 10) / 10, vecesMin: Math.round(intermediarias[0].p / oficial.p * 10) / 10, patron },
  cerrajero: { habitual: habitual('cerrajeros', 'apertura'), casos: cerRecl, min: cerRecl[0].p, max: cerRecl.at(-1)!.p },
  incineracion: { habitual: habitual('funerarias', 'incineracion'), tarifas: funTar.length, valores: funTar, min: funTar[0], max: funTar.at(-1)!, veces: Math.round(funTar.at(-1)! / funTar[0] * 10) / 10, ocu2021: ocu2021 ? { p: ocu2021.p, u: ocu2021.u, fuente: ocu2021.fu } : null },
}
writeFileSync(new URL('../src/data/informe2026.json', import.meta.url), JSON.stringify(datos, null, 1))
const csv = (v: unknown) => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
const filas = [['sector', 'trabajo', 'descripcion', 'precio_eur', 'tipo', 'pagado_de_verdad', 'lugar', 'fecha', 'fuente', 'enlace']]
for (const p of T) filas.push([p.sector, p.trabajo, p.com ? '' : p.d, String(p.p), p.tipo, p.pagado ? 'sí' : 'no', p.l, p.fe, p.com ? 'Factura subida a Precio Pagado' : p.fu, p.com ? '' : p.u])
writeFileSync(new URL('../public/informe-2026-datos.csv', import.meta.url), '\ufeff' + filas.map(f => f.map(csv).join(',')).join('\n') + '\n')
console.log(JSON.stringify(datos, null, 1))
