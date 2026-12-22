// Dónde están, dentro de la factura, las cosas que guardamos (cada línea con su importe, el total y la fecha).
// No se lo preguntamos a la IA (sus coordenadas no son fiables): leemos las palabras con su posición exacta
// —del propio PDF con pdf.js, o de la foto con un lector de texto (Tesseract) que corre en el navegador— y
// buscamos en ellas las cifras que ya ha leído la IA. Nada de esto sale del navegador.
import { useEffect, useState } from 'react'
import type { Zona } from './firebase'
import { textoPdf } from './vistaFactura'

declare global { interface Window { Tesseract?: any } }
export type Objetivos = { lineas: { concepto: string; importe: number }[]; total: number; base?: number; fecha?: string }
export type Palabra = { t: string; x0: number; y0: number; x1: number; y1: number } // 0..1 sobre la imagen

const raiz = () => (/preciopagado\.es$|web\.app$|firebaseapp\.com$|localhost$/.test(location.hostname) ? '/' : '')
let tess: Promise<any> | null = null
function lectorTexto(): Promise<any> {
  return tess ??= new Promise((ok, mal) => {
    const fin = async () => {
      try {
        const T = window.Tesseract
        ok(await T.createWorker('spa', 1, { workerPath: raiz() + 'ocr/worker.min.js', corePath: raiz() + 'ocr/core', langPath: raiz() + 'ocr/lang', gzip: true, logger: () => {} }))
      } catch (e) { tess = null; mal(e) }
    }
    if (window.Tesseract) return void fin()
    const s = document.createElement('script'); s.src = raiz() + 'ocr/tesseract.min.js'; s.async = true
    s.onload = fin; s.onerror = () => { tess = null; mal(new Error('ocr')) }
    document.head.appendChild(s)
  })
}

async function palabrasFoto(src: string): Promise<Palabra[]> {
  const img = new Image(); img.src = src; await img.decode()
  const W = img.naturalWidth, H = img.naturalHeight
  const w = await lectorTexto()
  const { data } = await w.recognize(src)
  return (data.words || []).filter((p: any) => p.confidence > 30 && p.text.trim())
    .map((p: any) => ({ t: p.text.trim(), x0: p.bbox.x0 / W, y0: p.bbox.y0 / H, x1: p.bbox.x1 / W, y1: p.bbox.y1 / H }))
}

// --- Emparejar ---
const quitarTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
function centimos(t: string): number | null {
  const s = t.replace(/[€\s]|eur/gi, '').replace(/^[^\d-]+|[^\d]+$/g, '')
  if (!/\d/.test(s)) return null
  let n: number
  if (/^-?\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s) || /^-?\d+(,\d{1,2})?$/.test(s)) n = parseFloat(s.replace(/\./g, '').replace(',', '.'))
  else if (/^-?\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s) || /^-?\d+\.\d{1,2}$/.test(s)) n = parseFloat(s.replace(/,/g, ''))
  else return null
  return Number.isFinite(n) ? Math.round(n * 100) : null
}
const cx = (p: Palabra) => (p.x0 + p.x1) / 2, cy = (p: Palabra) => (p.y0 + p.y1) / 2, alto = (p: Palabra) => p.y1 - p.y0
// Misma fila: tolera un poco de inclinación (fotos torcidas)
const enFila = (a: Palabra, b: Palabra) => Math.abs(cy(a) - cy(b)) < Math.max(alto(a), alto(b)) * 0.65 + Math.abs(cx(a) - cx(b)) * 0.07
const unir = (ps: Palabra[]): Zona['caja'] => {
  const c = [Math.min(...ps.map(p => p.x0)), Math.min(...ps.map(p => p.y0)), Math.max(...ps.map(p => p.x1)), Math.max(...ps.map(p => p.y1))]
  return c.map(v => Math.max(0, Math.min(1000, Math.round(v * 1000)))) as Zona['caja']
}
const fichas = (s: string) => quitarTildes(s).split(/[^a-z0-9ñ]+/).filter(x => x.length >= 4)
const parecida = (a: string, b: string) => a === b || (a.length >= 5 && b.length >= 5 && (a.startsWith(b.slice(0, 5)) || b.startsWith(a.slice(0, 5))))

export function emparejar(ps: Palabra[], o: Objetivos): Zona[] {
  const usadas = new Set<Palabra>(), zonas: Zona[] = []
  const conValor = ps.map(p => ({ p, c: centimos(p.t) }))
  // La IA da los importes con IVA; en la factura las líneas suelen ir sin él. Se buscan las dos cifras.
  const r = o.base && o.base > 0 && o.total / o.base > 1.001 && o.total / o.base < 1.3 ? o.total / o.base : 0
  const divisores = [1, ...(r ? [r] : []), 1.21, 1.1, 1.04]
  for (const l of o.lineas) {
    if (!(l.importe > 0)) continue
    const objs = divisores.map(d => Math.round((l.importe / d) * 100))
    const fs = fichas(l.concepto)
    const candidatas = conValor.filter(x => x.c !== null && objs.some(v => Math.abs(v - x.c!) <= 1) && !usadas.has(x.p)).map(x => x.p)
    let mejor: { a: Palabra; fila: Palabra[]; nota: number } | null = null
    for (const a of candidatas) {
      const fila = ps.filter(p => p === a || enFila(a, p))
      const concepto = fila.filter(p => fichas(p.t).some(f => fs.some(g => parecida(f, g))))
      const nota = concepto.length * 10 + cx(a) // a igualdad, la cifra más a la derecha (el importe, no el precio unitario)
      if (!mejor || nota > mejor.nota) mejor = { a, fila: [a, ...concepto, ...fila.filter(p => p !== a && centimos(p.t) !== null)], nota }
    }
    if (!mejor) continue
    // De la palabra más a la izquierda del concepto a la cifra más a la derecha de la fila
    mejor.fila.forEach(p => usadas.add(p))
    zonas.push({ tipo: 'linea', caja: unir(mejor.fila) })
  }
  // Total: la cifra del total con la letra más grande (y, a igualdad, la más abajo)
  const tot = conValor.filter(x => x.c === Math.round(o.total * 100)).map(x => x.p).sort((a, b) => alto(b) - alto(a) || cy(b) - cy(a))[0]
  if (tot) zonas.push({ tipo: 'total', caja: unir([tot, ...ps.filter(p => enFila(tot, p) && /total/i.test(p.t))]) })
  // Fecha
  if (o.fecha && /^\d{4}-\d{2}-\d{2}$/.test(o.fecha)) {
    const [y, m, d] = o.fecha.split('-').map(Number)
    const re = new RegExp(`(^|\\D)0?${d}[/.\\-]0?${m}[/.\\-](${y}|${String(y).slice(2)})(\\D|$)`)
    const f = ps.find(p => re.test(p.t))
    if (f) zonas.push({ tipo: 'fecha', caja: unir([f, ...ps.filter(p => enFila(f, p) && /fecha/i.test(p.t) && p.x1 <= f.x0 + 0.01)]) })
  }
  return zonas
}

// Zonas listas para dibujar (null mientras se calculan; [] si no se ha podido)
const cache = new Map<string, Promise<Palabra[]>>()
export function useZonas(fichero: File | null | undefined, src: string, o: Objetivos | null): Zona[] | null {
  const [z, setZ] = useState<Zona[] | null>(null)
  const clave = o ? JSON.stringify(o) : ''
  useEffect(() => {
    setZ(null); if (!src || !o) return
    let vivo = true
    let p = cache.get(src)
    if (!p) { p = fichero?.type === 'application/pdf' ? textoPdf(fichero) : palabrasFoto(src); cache.set(src, p) }
    p.then(ps => { if (vivo) setZ(emparejar(ps, o)) }).catch(() => { cache.delete(src); if (vivo) setZ([]) })
    return () => { vivo = false }
  }, [src, clave])
  return z
}
