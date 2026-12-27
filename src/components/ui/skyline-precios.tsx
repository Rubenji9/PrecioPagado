// Skyline de precios: varios trabajos a la vez como un mapa de calor que se levanta en un skyline isométrico.
// Basado en «Contribution Skyline» de @kedhareswer (21st.dev), adaptado a Precio Pagado:
// cada fila es un trabajo y cada columna un tramo de precio frente a lo habitual (la mitad, lo habitual, el doble…).
// La altura y el color dicen dónde se concentra lo que paga la gente. Un lienzo, React y nada más.
import * as React from 'react'

export type RGB = [number, number, number]
const clamp01 = (v: number) => (v > 0 ? (v < 1 ? v : 1) : 0)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeInOutCubic = (x: number) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 }
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
const smoothstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const mixRGB = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const luminance = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255
const rgbString = (r: number, g: number, b: number) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`

// Nivel 0 (vacío) a 4 según el valor de la casilla (0 a 1)
export const nivelDe = (v: number) => (v <= 0.06 ? 0 : 1 + Math.min(3, Math.floor(v * 4)))
const altura = (v: number, escala: number) => (v > 0.06 ? 0.35 + Math.pow(v, 0.85) * 6.4 * escala : 0.18)
const WAVE = 0.42
const subeEn = (t: number, col: number, cols: number, fila: number, filas: number) => {
  const d = (cols > 1 ? col / (cols - 1) : 0) * 0.36 + (filas > 1 ? fila / (filas - 1) : 0) * 0.06
  return easeOutCubic((t - d) / (1 - WAVE))
}
const YAW_3D = Math.PI / 4, ELEV_3D = (34 * Math.PI) / 180
const YAW_RANGE: [number, number] = [(8 * Math.PI) / 180, (82 * Math.PI) / 180], ELEV_RANGE: [number, number] = [(18 * Math.PI) / 180, (62 * Math.PI) / 180]
type Cam = { cs: number; sn: number; se: number; ce: number }
const camara = (e: number, dYaw = 0, dElev = 0): Cam => {
  const yaw = Math.min(YAW_RANGE[1], Math.max(0, lerp(0, YAW_3D + dYaw, e)))
  const elev = lerp(Math.PI / 2, Math.min(ELEV_RANGE[1], Math.max(ELEV_RANGE[0], ELEV_3D + dElev)), e)
  return { cs: Math.cos(yaw), sn: Math.sin(yaw), se: Math.sin(elev), ce: Math.cos(elev) }
}
const proyecta = (c: Cam, x: number, y: number, z: number): [number, number] => [x * c.cs - y * c.sn, (x * c.sn + y * c.cs) * c.se - z * c.ce]

let probe: CanvasRenderingContext2D | null = null
const toRGB = (color: string, fallback: RGB | null): RGB | null => {
  if (!probe) { const c = document.createElement('canvas'); c.width = c.height = 1; probe = c.getContext('2d', { willReadFrequently: true }) }
  if (!probe) return fallback
  probe.clearRect(0, 0, 1, 1); probe.fillStyle = 'rgba(0,0,0,0)'; probe.fillStyle = color; probe.fillRect(0, 0, 1, 1)
  const d = probe.getImageData(0, 0, 1, 1).data
  return d[3] < 8 ? fallback : [d[0], d[1], d[2]]
}
const pointInQuad = (p: Float32Array, o: number, x: number, y: number) => {
  let sign = 0
  for (let k = 0; k < 4; k++) {
    const ax = p[o + k * 2], ay = p[o + k * 2 + 1], bx = p[o + ((k + 1) % 4) * 2], by = p[o + ((k + 1) % 4) * 2 + 1]
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
    if (Math.abs(cross) < 1e-9) continue
    const s = cross > 0 ? 1 : -1
    if (sign === 0) sign = s; else if (s !== sign) return false
  }
  return sign !== 0
}
const quadPath = (ctx: CanvasRenderingContext2D, p: Float32Array, o: number, r: number) => {
  if (r < 0.3) { ctx.moveTo(p[o], p[o + 1]); ctx.lineTo(p[o + 2], p[o + 3]); ctx.lineTo(p[o + 4], p[o + 5]); ctx.lineTo(p[o + 6], p[o + 7]); ctx.closePath(); return }
  ctx.moveTo((p[o + 6] + p[o]) / 2, (p[o + 7] + p[o + 1]) / 2)
  for (let k = 0; k < 4; k++) { const b = (k + 1) % 4; ctx.arcTo(p[o + k * 2], p[o + k * 2 + 1], p[o + b * 2], p[o + b * 2 + 1], r) }
  ctx.closePath()
}

export type Vista = '2d' | '3d'
export type SkylineProps = {
  filas: string[]                       // nombre de cada fila (un trabajo)
  valores: number[][]                   // [fila][columna], de 0 a 1
  columnas: { col: number; label: string }[] // etiquetas del eje de precios
  tip: (fila: number, col: number) => string
  paleta: { light: string[]; dark: string[] } // 4 colores, de poco a mucho
  vista: Vista
  fila?: number                         // fila resaltada (el resto se apaga)
  onCasilla?: (fila: number, col: number) => void
  onEncima?: (fila: number) => void
  alto3d?: number
  className?: string
  etiqueta?: string
}

export function SkylinePrecios({ filas, valores, columnas, tip, paleta, vista, fila = -1, onCasilla, onEncima, alto3d = 1, className = '', etiqueta = 'Mapa de precios' }: SkylineProps) {
  const R = filas.length
  const [activo, setActivo] = React.useState(-1)
  const rootRef = React.useRef<HTMLDivElement>(null), stageRef = React.useRef<HTMLDivElement>(null), canvasRef = React.useRef<HTMLCanvasElement>(null), tipRef = React.useRef<HTMLDivElement>(null)
  const motor = React.useRef<{ kick: () => void; load: () => void; retheme: () => void; tipW: (w: number) => void } | null>(null)
  const cfg = React.useRef({ filas, valores, columnas, paleta, fila, onCasilla, onEncima, alto3d, target: vista === '3d' ? 1 : 0, setActivo })
  cfg.current = { filas, valores, columnas, paleta, fila, onCasilla, onEncima, alto3d, target: vista === '3d' ? 1 : 0, setActivo }

  React.useEffect(() => {
    const root = rootRef.current, stage = stageRef.current, canvas = canvasRef.current, tipEl = tipRef.current
    if (!root || !stage || !canvas || !tipEl) return
    const ctx = canvas.getContext('2d'); if (!ctx) return
    const reduceMq = matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = reduceMq.matches
    let t = cfg.current.target, target = t
    let yaw = 0, elev = 0, yawGoal = 0, elevGoal = 0
    let W = 0, H2 = 0, H3 = 0, Hmax = 0, lastH = -1, dpr = 1, gutter = 0, labelW = 0, font = '500 11px sans-serif'
    const col = new Float32Array(15), colGoal = new Float32Array(15)
    let colReady = false, fg: RGB = [31, 42, 72], bg: RGB = [255, 255, 255]
    let n = 0, R = 0, C = 0
    let wk = new Float32Array(0), dy = new Float32Array(0), lv = new Uint8Array(0), hgt = new Float32Array(0), zs = new Float32Array(0), hover = new Float32Array(0), dim = new Float32Array(0), polys = new Float32Array(0), faces = new Uint8Array(0)
    let order: number[] = []
    let hovered = -1, pinned = -1, activeIdx = -1, tipW = 0, raf = 0, last = 0

    const load = () => {
      const m = cfg.current
      R = m.filas.length; C = m.valores[0]?.length ?? 0; n = R * C
      if (wk.length !== n) {
        wk = new Float32Array(n); dy = new Float32Array(n); lv = new Uint8Array(n); hgt = new Float32Array(n); zs = new Float32Array(n)
        hover = new Float32Array(n); dim = new Float32Array(n); polys = new Float32Array(n * 24); faces = new Uint8Array(n)
        order = Array.from({ length: n }, (_, i) => i)
      }
      for (let c = 0, i = 0; c < C; c++) for (let r = 0; r < R; r++, i++) { const v = m.valores[r][c] ?? 0; wk[i] = c; dy[i] = r; lv[i] = nivelDe(v); hgt[i] = altura(v, m.alto3d) }
      if (hovered >= n) hovered = -1
      if (pinned >= n) pinned = -1
    }
    const retheme = () => {
      const cs = getComputedStyle(root)
      fg = toRGB(cs.color, [31, 42, 72]) ?? [31, 42, 72]
      bg = toRGB(cs.backgroundColor, null) ?? (luminance(fg) > 0.5 ? [16, 20, 31] : [255, 255, 255])
      const oscuro = luminance(bg) < 0.45
      font = '500 11px ' + (cs.fontFamily || 'sans-serif')
      const pal = (oscuro ? cfg.current.paleta.dark : cfg.current.paleta.light)
      const vacio = mixRGB(bg, fg, oscuro ? 0.1 : 0.07)
      const todos: RGB[] = [vacio, ...pal.map(c => toRGB(c, fg) ?? fg)]
      for (let k = 0; k < 5; k++) for (let ch = 0; ch < 3; ch++) colGoal[k * 3 + ch] = todos[k][ch]
      if (!colReady || reduced) { col.set(colGoal); colReady = true }
      ctx.font = font
      labelW = Math.ceil(Math.max(20, ...cfg.current.filas.map(f => ctx.measureText(f).width))) + 12
      kick()
    }
    const extent = (cam: Cam, e: number, full: boolean) => {
      const w = lerp(0.8, 0.9, e), off = (1 - w) / 2
      let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity
      const add = (x: number, y: number, z: number) => { const p = proyecta(cam, x, y, z); if (p[0] < minx) minx = p[0]; if (p[0] > maxx) maxx = p[0]; if (p[1] < miny) miny = p[1]; if (p[1] > maxy) maxy = p[1] }
      for (let i = 0; i < n; i++) {
        const x0 = wk[i] + off, y0 = dy[i] + off, z = full ? hgt[i] * e : zs[i]
        add(x0, y0, z); add(x0 + w, y0, z); add(x0, y0 + w, z); add(x0 + w, y0 + w, 0); add(x0, y0 + w, 0); add(x0 + w, y0, 0)
      }
      add(0, R + 1.5 * e, 0); add(C, R + 1.5 * e, 0)
      return { minx, maxx, miny, maxy }
    }
    const relayout = () => {
      const w = Math.round(stage.clientWidth); if (!w || !n) return
      W = w
      gutter = W < 520 ? 0 : Math.min(labelW, W * 0.32)
      dpr = Math.min(2, devicePixelRatio || 1)
      const b2 = extent(camara(0), 0, true)
      H2 = 28 + 4 + ((b2.maxy - b2.miny) / (b2.maxx - b2.minx)) * (W - gutter - 4)
      const b3 = extent(camara(1), 1, true)
      const natural = ((b3.maxy - b3.miny) / (b3.maxx - b3.minx)) * (W - 40) + 40
      H3 = Math.max(Math.min(natural, W * 0.62, 520), Math.min(natural, 220))
      Hmax = Math.ceil(Math.max(H2, H3))
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hmax * dpr)
      canvas.style.width = W + 'px'; canvas.style.height = Hmax + 'px'
      lastH = -1
      draw()
    }
    const draw = () => {
      if (!W || !n) return
      const e = easeInOutCubic(t), cam = camara(e, yaw, elev), Hc = lerp(H2, H3, e)
      if (Math.abs(Hc - lastH) > 0.2) { stage.style.height = Hc.toFixed(1) + 'px'; lastH = Hc }
      for (let i = 0; i < n; i++) zs[i] = subeEn(t, wk[i], C, dy[i], R) * hgt[i]
      const b = extent(cam, e, false)
      const pad = lerp(2, 18, e), left = pad + gutter * (1 - e), top = pad + 28 * (1 - e), aw = W - left - pad, ah = Hc - top - pad
      const bw = Math.max(1e-6, b.maxx - b.minx), bh = Math.max(1e-6, b.maxy - b.miny), s = Math.min(aw / bw, ah / bh)
      const ox = left + (aw - bw * s) / 2 - b.minx * s, oy = top + (ah - bh * s) / 2 - b.miny * s
      const { cs, sn, se, ce } = cam
      const px = (x: number, y: number) => ox + (x * cs - y * sn) * s
      const py = (x: number, y: number, z: number) => oy + ((x * sn + y * cs) * se - z * ce) * s
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, Hmax)
      order.sort((a, c) => (wk[a] + 0.5) * sn + (dy[a] + 0.5) * cs - ((wk[c] + 0.5) * sn + (dy[c] + 0.5) * cs))
      const w = lerp(0.8, 0.9, e), off = (1 - w) / 2, radius = lerp(0.2, 0.03, e) * s, outline = (1 - e) * 0.06, lift = 0.7 * e
      const ex = col[0], ey = col[1], ez = col[2]
      for (let k = 0; k < n; k++) {
        const i = order[k], x0 = wk[i] + off, y0 = dy[i] + off, x1 = x0 + w, y1 = y0 + w, z = zs[i] + hover[i] * lift, o = i * 24
        polys[o] = px(x0, y0); polys[o + 1] = py(x0, y0, z); polys[o + 2] = px(x1, y0); polys[o + 3] = py(x1, y0, z)
        polys[o + 4] = px(x1, y1); polys[o + 5] = py(x1, y1, z); polys[o + 6] = px(x0, y1); polys[o + 7] = py(x0, y1, z)
        polys[o + 8] = px(x0, y1); polys[o + 9] = py(x0, y1, 0); polys[o + 10] = px(x1, y1); polys[o + 11] = py(x1, y1, 0)
        polys[o + 12] = polys[o + 4]; polys[o + 13] = polys[o + 5]; polys[o + 14] = polys[o + 6]; polys[o + 15] = polys[o + 7]
        polys[o + 16] = px(x1, y0); polys[o + 17] = py(x1, y0, 0); polys[o + 18] = polys[o + 10]; polys[o + 19] = polys[o + 11]
        polys[o + 20] = polys[o + 4]; polys[o + 21] = polys[o + 5]; polys[o + 22] = polys[o + 2]; polys[o + 23] = polys[o + 3]
        const tall = z * ce * s
        let f = 0
        if (tall > 0.35 && w * cs * s > 0.35) f |= 1
        if (tall > 0.35 && w * sn * s > 0.35) f |= 2
        faces[i] = f
        const L = lv[i] * 3
        let r = col[L], g = col[L + 1], bl = col[L + 2]
        const d = dim[i]
        if (d > 0.002) { r += (ex - r) * 0.78 * d; g += (ey - g) * 0.78 * d; bl += (ez - bl) * 0.78 * d }
        const hv = hover[i]
        if (hv > 0.002) { const m = 0.16 * hv; r += (fg[0] - r) * m; g += (fg[1] - g) * m; bl += (fg[2] - bl) * m }
        if (f & 1) { ctx.beginPath(); quadPath(ctx, polys, o + 8, 0); ctx.fillStyle = rgbString(r * 0.84, g * 0.84, bl * 0.84); ctx.fill() }
        if (f & 2) { ctx.beginPath(); quadPath(ctx, polys, o + 16, 0); ctx.fillStyle = rgbString(r * 0.68, g * 0.68, bl * 0.68); ctx.fill() }
        ctx.beginPath(); quadPath(ctx, polys, o, radius); ctx.fillStyle = rgbString(r, g, bl); ctx.fill()
        if (outline > 0.004) { ctx.strokeStyle = `rgba(${fg[0]},${fg[1]},${fg[2]},${outline.toFixed(3)})`; ctx.lineWidth = 1; ctx.stroke() }
        if (hv > 0.02) { ctx.strokeStyle = `rgba(${fg[0]},${fg[1]},${fg[2]},${(0.85 * hv).toFixed(3)})`; ctx.lineWidth = 1.5; ctx.stroke() }
      }
      // Etiquetas: precios arriba y trabajos a la izquierda en plano; precios por delante en 3D. Se funden, nunca saltan.
      const muted = mixRGB(bg, fg, 0.55), sel = cfg.current.fila
      ctx.font = font
      const a2 = 1 - smoothstep(0, 0.4, e), a3 = smoothstep(0.62, 1, e)
      const tinta = (a: number) => `rgba(${Math.round(muted[0])},${Math.round(muted[1])},${Math.round(muted[2])},${a.toFixed(3)})`
      if (a2 > 0.004) {
        ctx.fillStyle = tinta(a2); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'
        for (const m of cfg.current.columnas) { const tw = ctx.measureText(m.label).width; ctx.fillText(m.label, Math.min(W - tw / 2 - 1, Math.max(tw / 2 + 1, px(m.col + 0.5, -0.3))), py(m.col + 0.5, -0.3, 0) - 4) }
        if (gutter > 0) {
          ctx.textAlign = 'right'; ctx.textBaseline = 'middle'
          cfg.current.filas.forEach((f, r) => { ctx.fillStyle = sel >= 0 && sel !== r ? tinta(a2 * 0.45) : sel === r ? `rgba(${fg[0]},${fg[1]},${fg[2]},${a2.toFixed(3)})` : tinta(a2); ctx.fillText(f, px(0, r + 0.5) - 8, py(0, r + 0.5, 0)) })
        }
      }
      if (a3 > 0.004) {
        ctx.fillStyle = tinta(a3); ctx.textAlign = 'center'; ctx.textBaseline = 'top'
        for (const m of cfg.current.columnas) ctx.fillText(m.label, px(m.col + 0.5, R + 0.3), py(m.col + 0.5, R + 0.3, 0) + 2)
      }
      if (activeIdx >= 0 && activeIdx < n) {
        const i = activeIdx, z = zs[i] + hover[i] * lift, tx = px(wk[i] + 0.5, dy[i] + 0.5)
        const ty = Math.min(py(wk[i] + off, dy[i] + off, z), py(wk[i] + off + w, dy[i] + off, z), py(wk[i] + off, dy[i] + off + w, z))
        const half = tipW / 2, cx = Math.min(W - half - 2, Math.max(half + 2, tx))
        tipEl.style.transform = `translate(${(cx - half).toFixed(1)}px,${(ty - 8).toFixed(1)}px) translateY(-100%)`
        tipEl.style.setProperty('--flecha', (tx - cx + half).toFixed(1) + 'px')
      }
    }
    const tick = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now
      let moving = false
      if (t !== target) { const step = reduced ? 1 : (dt * 1000) / 1300; t = target > t ? Math.min(target, t + step) : Math.max(target, t - step); moving = true }
      const ko = reduced ? 1 : 1 - Math.exp(-dt * 12)
      yaw += (yawGoal - yaw) * ko; elev += (elevGoal - elev) * ko
      if (Math.abs(yawGoal - yaw) > 1e-4 || Math.abs(elevGoal - elev) > 1e-4) moving = true; else { yaw = yawGoal; elev = elevGoal }
      const kc = reduced ? 1 : 1 - Math.exp(-dt * 7)
      for (let k = 0; k < 15; k++) { const d = colGoal[k] - col[k]; if (Math.abs(d) > 0.4) { col[k] += d * kc; moving = true } else col[k] = colGoal[k] }
      const kh = reduced ? 1 : 1 - Math.exp(-dt * 16), kd = reduced ? 1 : 1 - Math.exp(-dt * 10), sel = cfg.current.fila
      for (let i = 0; i < n; i++) {
        const hg = i === activeIdx ? 1 : 0, dg = sel >= 0 && dy[i] !== sel ? 1 : 0, h = hover[i], d = dim[i]
        if (h !== hg) { hover[i] = Math.abs(hg - h) < 0.003 ? hg : h + (hg - h) * kh; moving = true }
        if (d !== dg) { dim[i] = Math.abs(dg - d) < 0.003 ? dg : d + (dg - d) * kd; moving = true }
      }
      draw()
      if (moving) raf = requestAnimationFrame(tick)
    }
    const kick = () => { if (raf) return; last = performance.now(); raf = requestAnimationFrame(tick) }
    const refreshActive = () => {
      const next = hovered >= 0 ? hovered : pinned
      if (next === activeIdx) return
      activeIdx = next; cfg.current.setActivo(next)
      cfg.current.onEncima?.(next >= 0 ? dy[next] : -1)
      kick()
    }
    const hit = (x: number, y: number) => {
      for (let k = n - 1; k >= 0; k--) { const i = order[k], o = i * 24; if (pointInQuad(polys, o, x, y) || (faces[i] & 1 && pointInQuad(polys, o + 8, x, y)) || (faces[i] & 2 && pointInQuad(polys, o + 16, x, y))) return i }
      return -1
    }
    const local = (ev: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top] as const }
    let drag: { id: number; x: number; y: number; yaw: number; elev: number; moved: boolean; orbit: boolean; mouse: boolean } | null = null
    const onDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return
      const can = target === 1
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw: yawGoal, elev: elevGoal, moved: false, orbit: can, mouse: ev.pointerType === 'mouse' }
      if (can) try { canvas.setPointerCapture(ev.pointerId) } catch { /* no pasa nada */ }
    }
    const onMove = (ev: PointerEvent) => {
      if (drag && drag.orbit && ev.pointerId === drag.id) {
        const dx = ev.clientX - drag.x, dyy = ev.clientY - drag.y
        if (drag.moved || Math.hypot(dx, dyy) > 4) {
          drag.moved = true
          yawGoal = Math.min(YAW_RANGE[1] - YAW_3D, Math.max(YAW_RANGE[0] - YAW_3D, drag.yaw + dx * 0.006))
          if (drag.mouse) elevGoal = Math.min(ELEV_RANGE[1] - ELEV_3D, Math.max(ELEV_RANGE[0] - ELEV_3D, drag.elev + dyy * 0.004))
          canvas.style.cursor = 'grabbing'; hovered = -1; refreshActive(); kick(); return
        }
      }
      if (ev.pointerType !== 'mouse') return
      const [x, y] = local(ev), i = hit(x, y)
      if (i !== hovered) { hovered = i; refreshActive() }
      canvas.style.cursor = i >= 0 ? 'pointer' : target === 1 ? 'grab' : 'default'
    }
    const onUp = (ev: PointerEvent) => {
      if (!drag || ev.pointerId !== drag.id) return
      const moved = drag.moved; drag = null
      if (canvas.hasPointerCapture(ev.pointerId)) canvas.releasePointerCapture(ev.pointerId)
      if (moved) return
      const [x, y] = local(ev), i = hit(x, y)
      if (ev.pointerType === 'mouse') { if (i >= 0) cfg.current.onCasilla?.(dy[i], wk[i]); return }
      // En el móvil, el primer toque enseña el tramo y el segundo abre el trabajo
      if (i >= 0 && i === pinned) { cfg.current.onCasilla?.(dy[i], wk[i]); return }
      pinned = i; hovered = -1; refreshActive()
    }
    const onLeave = () => { if (drag) return; hovered = -1; refreshActive() }
    const onDbl = () => { yawGoal = 0; elevGoal = 0; kick() }
    const onKey = (ev: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape', 'Enter', ' '].includes(ev.key) || !n) return
      ev.preventDefault()
      if (ev.key === 'Escape') { pinned = -1; hovered = -1; refreshActive(); return }
      let i = pinned >= 0 ? pinned : activeIdx >= 0 ? activeIdx : Math.floor(C / 2) * R
      if (ev.key === 'Enter' || ev.key === ' ') { cfg.current.onCasilla?.(dy[i], wk[i]); return }
      if (pinned >= 0 || activeIdx >= 0) { if (ev.key === 'ArrowLeft') i -= R; if (ev.key === 'ArrowRight') i += R; if (ev.key === 'ArrowUp') i -= 1; if (ev.key === 'ArrowDown') i += 1 }
      pinned = Math.max(0, Math.min(n - 1, i)); hovered = -1; refreshActive()
    }
    const onBlur = () => { pinned = -1; refreshActive() }
    const setTarget = () => { const goal = cfg.current.target; if (goal !== target) { target = goal; if (goal === 0) { yawGoal = 0; elevGoal = 0 } kick() } }

    load(); retheme(); relayout()
    const ro = new ResizeObserver(() => { if (Math.round(stage.clientWidth) !== W) relayout() })
    ro.observe(stage)
    const mo = new MutationObserver(retheme)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    const onReduce = () => { reduced = reduceMq.matches; kick() }
    reduceMq.addEventListener('change', onReduce)
    canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', () => { drag = null }); canvas.addEventListener('pointerleave', onLeave); canvas.addEventListener('dblclick', onDbl)
    canvas.addEventListener('keydown', onKey); canvas.addEventListener('blur', onBlur)
    motor.current = { kick: () => { setTarget(); kick() }, load: () => { load(); retheme(); relayout() }, retheme, tipW: (w: number) => { tipW = w; draw() } }
    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro.disconnect(); mo.disconnect(); reduceMq.removeEventListener('change', onReduce)
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointerleave', onLeave); canvas.removeEventListener('dblclick', onDbl); canvas.removeEventListener('keydown', onKey); canvas.removeEventListener('blur', onBlur)
      motor.current = null
    }
  }, [])

  React.useEffect(() => { motor.current?.kick() }, [vista, fila])
  React.useEffect(() => { motor.current?.load() }, [valores, filas, alto3d])
  React.useEffect(() => { motor.current?.retheme() }, [paleta])
  React.useLayoutEffect(() => { const el = tipRef.current; if (el && activo >= 0) motor.current?.tipW(el.offsetWidth) }, [activo])

  const fa = activo >= 0 ? activo % R : -1, ca = activo >= 0 ? Math.floor(activo / R) : -1
  return (
    <div ref={rootRef} className={'relative bg-white text-azul ' + className}>
      <div ref={stageRef} className="relative w-full overflow-hidden rounded-[12px] outline-offset-4 has-[:focus-visible]:outline-2" style={{ height: 150 }}>
        <canvas ref={canvasRef} tabIndex={0} role="img" aria-label={`${etiqueta}: ${R} trabajos, de la mitad de lo habitual al triple. Usa las flechas para leer cada tramo.`}
          className="absolute left-0 top-0 block outline-none" style={{ maxWidth: 'none', touchAction: vista === '3d' ? 'pan-y' : 'auto' }} />
      </div>
      <div ref={tipRef} role="tooltip" aria-hidden={activo < 0}
        className="pointer-events-none absolute left-0 top-0 z-20 whitespace-nowrap rounded-[10px] bg-azul px-3 py-2 text-[12.5px] leading-none text-white shadow-[0_12px_28px_-12px_rgba(0,0,0,.5)] transition-opacity duration-150"
        style={{ opacity: activo >= 0 ? 1 : 0 }}>
        {activo >= 0 && fa < R ? tip(fa, ca) : ' '}
        <span aria-hidden className="absolute top-full h-0 w-0" style={{ left: 'var(--flecha, 50%)', marginLeft: -5, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: '5px solid #1F2A48' }} />
      </div>
      <p aria-live="polite" className="sr-only">{activo >= 0 && fa < R ? `${filas[fa]}: ${tip(fa, ca)}` : ''}</p>
    </div>
  )
}
