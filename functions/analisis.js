// Comparación línea a línea de una factura leída (lo mismo que ve quien la sube en la web),
// para la respuesta a las facturas que llegan por email. Usa los precios comparables de referencias.json.
const AHORA = new Date().getFullYear()
const cuantil = (s, q) => { const a = [...s].sort((x, y) => x - y), i = (a.length - 1) * q, lo = Math.floor(i); return a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo) }
const r0 = Math.round

function recientes(xs) {
  for (const anos of [3, 5]) { const r = xs.filter(x => x[1] != null && x[1] > AHORA - anos); if (r.length >= 5) return r }
  return xs
}

export function analizarTrabajos(REF, sector, trabajos, presupuesto) {
  return trabajos.filter(t => t.precio > 0).map(t => {
    const k = `${sector}/${t.clave}`
    const precio = REF.porUnidad?.includes(k) && t.unidades > 1 ? Math.round(t.precio / t.unidades * 100) / 100 : t.precio
    const v = recientes(REF.comparables?.[k] ?? []).map(x => x[0]).filter(x => x > 0)
    const pagina = t.clave && t.clave !== 'otro' ? (sector === 'talleres' && t.clave === 'itv' ? 'itv' : `${sector}/${t.clave}`) : ''
    const base = { nombre: t.nombre, precio, pagina }
    if (!v.length) return { ...base, nivel: 'sin', consejo: 'Todavía no tenemos precios de este trabajo. El tuyo será de los primeros.' }
    const med = cuantil(v, .5), p25 = cuantil(v, .25), p75 = cuantil(v, .75), max = Math.max(...v)
    const nivel = v.length < 5 ? 'pocos' : precio < p25 ? 'bien' : precio <= p75 ? 'normal' : precio <= max ? 'caro' : 'muy'
    const dif = r0(precio - med)
    const consejo = {
      muy: presupuesto ? 'Más caro que todo lo que tenemos. Antes de aceptar, pide el desglose por escrito y otro presupuesto.' : 'Más caro que todo lo que tenemos. Pide el desglose; si te cobraron algo que no aceptaste por escrito, puedes reclamar en consumo.',
      caro: presupuesto ? `Unos ${dif} € por encima de lo habitual. Pide otro presupuesto o negocia.` : `Unos ${dif} € por encima de lo habitual. La próxima vez compara al menos dos presupuestos.`,
      bien: presupuesto ? 'Más barato que la mayoría. Confirma qué incluye para que no falte nada.' : 'Más barato que la mayoría de lo que tenemos.',
      normal: 'Dentro de lo que paga la mitad de la gente.',
      pocos: `Aún hay pocos casos (${v.length}): tómalo como orientación.`,
    }[nivel]
    return { ...base, nivel, med, p25, p75, n: v.length, consejo }
  })
}

// Titular de la comparación, como en la web
export function titularAnalisis(filas, presupuesto) {
  const comp = filas.filter(f => f.med != null && f.nivel !== 'pocos')
  const caros = filas.filter(f => f.nivel === 'caro' || f.nivel === 'muy')
  const dif = r0(comp.reduce((a, f) => a + (f.precio - f.med), 0))
  const quien = presupuesto ? 'Te piden' : 'Has pagado'
  if (!comp.length) return null
  if (caros.length && dif > 5) return `${quien} unos ${dif} € más de lo habitual`
  if (caros.length) return `${caros.length === 1 ? 'Un trabajo está' : `${caros.length} trabajos están`} por encima de lo habitual`
  if (dif < -5) return `${quien} unos ${-dif} € menos de lo habitual`
  return presupuesto ? 'Tu presupuesto está dentro de lo habitual' : 'Has pagado lo habitual'
}
