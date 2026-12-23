// Tarjeta vertical (1080×1920) con el resultado del comprobador, para compartir en Stories, WhatsApp o donde sea.
// Se dibuja en el navegador con canvas: no se sube nada a ningún servidor.
import { eur } from './datos'

export type DatosTarjeta = {
  sector: string
  trabajo: string
  precio: number | null       // lo que le piden (null: solo se enseña lo habitual)
  veredicto: 'bien' | 'normal' | 'caro' | null
  med: number; p25: number; p75: number; min: number; max: number
  n: number; pagados: number
  valores: number[]
}

const W = 1080, H = 1920
const AZUL = '#131a2e', NOCHE = '#0d1324', CREMA = '#F6F0E6', MELO = '#F0A979'
const TONO = {
  bien: { fondo: '#2f8a5b', texto: '#E3F7EA', palabra: 'BUEN PRECIO', frase: 'Por debajo de lo que paga la mayoría' },
  normal: { fondo: '#E9D9B8', texto: '#1F2A48', palabra: 'LO HABITUAL', frase: 'Dentro de lo que paga la gente' },
  caro: { fondo: '#E2774A', texto: '#FFF4EC', palabra: 'CARO', frase: 'Más de lo que pagan 3 de cada 4 personas' },
}

function redondo(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath()
}
// Parte un texto en líneas que caben en un ancho
function lineas(c: CanvasRenderingContext2D, texto: string, ancho: number, max = 3) {
  const ps = texto.split(/\s+/), out: string[] = []
  let l = ''
  for (const p of ps) { const t = l ? `${l} ${p}` : p; if (c.measureText(t).width > ancho && l) { out.push(l); l = p } else l = t }
  if (l) out.push(l)
  if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, '…') }
  return out
}
const cargarImagen = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })

export async function dibujarTarjeta(d: DatosTarjeta): Promise<Blob> {
  await Promise.all(['800 120px Archivo', '600 40px Geist', '500 40px Geist', '400 40px Geist', '800 200px Doto'].map(f => document.fonts?.load(f).catch(() => null)))
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const c = cv.getContext('2d')!
  // Fondo: azul noche con dos manchas de luz
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2440'); g.addColorStop(1, NOCHE)
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  const luz = (x: number, y: number, r: number, color: string) => { const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, color); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H) }
  luz(160, 260, 700, 'rgba(240,169,121,.22)'); luz(1000, 1500, 800, 'rgba(90,120,200,.18)')
  // Rejilla de puntos sutil
  c.fillStyle = 'rgba(246,240,230,.05)'
  for (let y = 40; y < H; y += 40) for (let x = 40; x < W; x += 40) c.fillRect(x, y, 2, 2)

  // Cabecera: logo y marca
  const logo = await cargarImagen('/icono-192.png')
  if (logo) { c.save(); redondo(c, 90, 110, 84, 84, 22); c.clip(); c.drawImage(logo, 90, 110, 84, 84); c.restore() }
  c.fillStyle = CREMA; c.font = '800 50px Archivo, \"Arial Black\", sans-serif'; c.textBaseline = 'middle'; c.fillText('precio pagado', 196, 154)
  c.font = '500 30px Geist, system-ui, sans-serif'; c.fillStyle = 'rgba(246,240,230,.55)'; c.textAlign = 'right'; c.fillText('Precios reales', W - 90, 154); c.textAlign = 'left'

  // Sector y trabajo
  c.font = '600 34px Geist, system-ui, sans-serif'
  const chip = d.sector.toUpperCase(), cw = c.measureText(chip).width + 56
  c.fillStyle = 'rgba(240,169,121,.16)'; redondo(c, 90, 290, cw, 64, 32); c.fill()
  c.fillStyle = MELO; c.fillText(chip, 118, 323)
  c.font = '800 96px Archivo, \"Arial Black\", sans-serif'; c.fillStyle = CREMA; c.textBaseline = 'alphabetic'
  const ls = lineas(c, d.trabajo, W - 180, 2)
  ls.forEach((l, i) => c.fillText(l, 90, 470 + i * 100))
  let y = 470 + (ls.length - 1) * 100 + 80

  // Precio grande + veredicto
  const tono = d.veredicto ? TONO[d.veredicto] : null
  c.font = '500 40px Geist, system-ui, sans-serif'; c.fillStyle = 'rgba(246,240,230,.7)'
  c.fillText(d.precio != null ? 'Me piden' : 'Lo que paga la gente', 90, y + 40)
  c.font = '800 230px Doto, \"Arial Black\", sans-serif'; c.fillStyle = MELO
  c.fillText(eur(Math.round(d.precio ?? d.med)), 80, y + 260)
  y += 330
  if (tono) {
    c.font = '800 64px Archivo, \"Arial Black\", sans-serif'
    const pw = c.measureText(tono.palabra).width + 90
    c.fillStyle = tono.fondo; redondo(c, 90, y, pw, 110, 55); c.fill()
    c.fillStyle = tono.texto; c.textBaseline = 'middle'; c.fillText(tono.palabra, 135, y + 58); c.textBaseline = 'alphabetic'
    c.font = '500 38px Geist, system-ui, sans-serif'; c.fillStyle = 'rgba(246,240,230,.8)'; c.fillText(tono.frase, 90, y + 175)
    y += 230
  } else y += 40

  // Barra con cada precio real (puntos llenos: pagados de verdad) y la marca del precio
  const caja = { x: 60, y: y + 20, w: W - 120, h: 430 }
  c.fillStyle = 'rgba(255,255,255,.06)'; redondo(c, caja.x, caja.y, caja.w, caja.h, 44); c.fill()
  c.font = '600 36px Geist, system-ui, sans-serif'; c.fillStyle = CREMA; c.fillText('Lo que ha pagado la gente', caja.x + 50, caja.y + 80)
  const lo = Math.min(d.min, d.precio ?? d.min) * 0.9, hi = Math.max(d.max, d.precio ?? d.max) * 1.05
  const bx = caja.x + 60, bw = caja.w - 120, by = caja.y + 220, X = (v: number) => bx + (v - lo) / (hi - lo || 1) * bw
  c.fillStyle = 'rgba(255,255,255,.12)'; redondo(c, bx, by - 5, bw, 10, 5); c.fill()
  const gr = c.createLinearGradient(X(d.p25), 0, X(d.p75), 0); gr.addColorStop(0, '#7fb08f'); gr.addColorStop(1, MELO)
  c.fillStyle = gr; redondo(c, X(d.p25), by - 14, Math.max(12, X(d.p75) - X(d.p25)), 28, 14); c.fill()
  const vs = d.valores.slice(0, 120)
  vs.forEach((v, i) => { c.beginPath(); c.arc(X(v), by - 52 - (i % 3) * 22, 9, 0, Math.PI * 2); c.fillStyle = 'rgba(246,240,230,.85)'; c.fill() })
  if (d.precio != null) {
    const mx = X(d.precio)
    c.fillStyle = CREMA; c.fillRect(mx - 3, by - 120, 6, 170)
    c.font = '600 30px Geist, system-ui, sans-serif'; const t = 'Tú', tw = c.measureText(t).width + 36
    c.fillStyle = CREMA; redondo(c, mx - tw / 2, by + 62, tw, 52, 26); c.fill()
    c.fillStyle = AZUL; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, mx, by + 89); c.textAlign = 'left'; c.textBaseline = 'alphabetic'
  }
  c.font = '500 30px Geist, system-ui, sans-serif'; c.fillStyle = 'rgba(246,240,230,.6)'
  c.fillText(`Lo habitual: ${eur(Math.round(d.p25))} – ${eur(Math.round(d.p75))}`, caja.x + 50, caja.y + caja.h - 50)
  c.textAlign = 'right'; c.fillText(`${d.n} precios${d.pagados ? ` · ${d.pagados} pagados` : ''}`, caja.x + caja.w - 50, caja.y + caja.h - 50); c.textAlign = 'left'

  // Pie: llamada a la acción
  const py = H - 330
  c.fillStyle = MELO; redondo(c, 90, py, W - 180, 190, 48); c.fill()
  c.fillStyle = AZUL; c.font = '800 54px Archivo, \"Arial Black\", sans-serif'; c.fillText('¿Te están cobrando de más?', 140, py + 82)
  c.font = '600 40px Geist, system-ui, sans-serif'; c.fillText('Compruébalo gratis en preciopagado.es', 140, py + 145)
  c.font = '400 28px Geist, system-ui, sans-serif'; c.fillStyle = 'rgba(246,240,230,.45)'; c.textAlign = 'center'
  c.fillText('Facturas reales de gente como tú, sin nombres de negocios', W / 2, H - 70); c.textAlign = 'left'

  return new Promise((ok, mal) => cv.toBlob(b => b ? ok(b) : mal(new Error('No se pudo crear la imagen')), 'image/png'))
}
