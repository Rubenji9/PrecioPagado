// Imagen para enseñar la factura en pantalla: la propia foto, o la primera página del PDF dibujada con pdf.js.
// pdf.js se sirve desde nuestro dominio (/pdfjs) y solo se carga cuando alguien sube un PDF.
import { useEffect, useState } from 'react'

declare global { interface Window { pdfjsLib?: any } }
const base = () => (/preciopagado\.es$|web\.app$|firebaseapp\.com$|localhost$/.test(location.hostname) ? '/pdfjs/' : 'pdfjs/')
let cargando: Promise<any> | null = null
function pdfjs(): Promise<any> {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib)
  return cargando ??= new Promise((ok, mal) => {
    const s = document.createElement('script'); s.src = base() + 'pdf.min.js'; s.async = true
    s.onload = () => { const l = window.pdfjsLib; if (!l) return mal(new Error('pdf.js')); l.GlobalWorkerOptions.workerSrc = base() + 'pdf.worker.min.js'; ok(l) }
    s.onerror = () => { cargando = null; mal(new Error('pdf.js')) }
    document.head.appendChild(s)
  })
}

async function primeraPagina(f: File): Promise<string> {
  const lib = await pdfjs()
  const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise
  const pag = await doc.getPage(1)
  const v0 = pag.getViewport({ scale: 1 }), escala = Math.min(2.5, 1400 / v0.width)
  const v = pag.getViewport({ scale: escala })
  const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height)
  const ctx = c.getContext('2d')!; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
  await pag.render({ canvasContext: ctx, viewport: v }).promise
  doc.destroy?.()
  const b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.9))
  if (!b) throw new Error('canvas')
  return URL.createObjectURL(b)
}

// Devuelve la URL de la imagen ('' mientras se prepara o si no se puede)
export function useVistaFactura(f: File | null | undefined): string {
  const [src, setSrc] = useState('')
  useEffect(() => {
    setSrc(''); if (!f) return
    let vivo = true, url = ''
    const listo = (u: string) => { url = u; if (vivo) setSrc(u); else URL.revokeObjectURL(u) }
    if (f.type.startsWith('image/')) listo(URL.createObjectURL(f))
    else if (f.type === 'application/pdf') primeraPagina(f).then(listo).catch(() => {})
    return () => { vivo = false; if (url) URL.revokeObjectURL(url) }
  }, [f])
  return src
}

// Palabras de la primera página del PDF con su posición (0..1), sacadas del propio texto del documento
export async function textoPdf(f: File): Promise<{ t: string; x0: number; y0: number; x1: number; y1: number }[]> {
  const lib = await pdfjs()
  const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise
  const pag = await doc.getPage(1)
  const v = pag.getViewport({ scale: 1 })
  const tc = await pag.getTextContent()
  const out: { t: string; x0: number; y0: number; x1: number; y1: number }[] = []
  for (const it of tc.items as any[]) {
    if (!it.str || !it.str.trim()) continue
    const m = lib.Util.transform(v.transform, it.transform)
    const h = Math.hypot(m[2], m[3]), x = m[4], y = m[5], w = it.width * v.scale
    // Cada trozo de texto se parte en palabras, repartiendo su ancho por caracteres
    const total = it.str.length; let i = 0
    for (const parte of it.str.split(/(\s+)/)) {
      if (parte.trim()) out.push({ t: parte, x0: (x + (i / total) * w) / v.width, y0: (y - h * 0.85) / v.height, x1: (x + ((i + parte.length) / total) * w) / v.width, y1: (y + h * 0.2) / v.height })
      i += parte.length
    }
  }
  doc.destroy?.()
  return out
}
