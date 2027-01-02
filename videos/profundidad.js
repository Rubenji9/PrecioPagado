// Estilo 3: los planos de Paco en 3D (diorama). Cada plano se separa en capas a distintas profundidades (el fondo
// lejos, el decorado, el suelo, los personajes, lo que va delante y la factura casi encima de la cámara) y una cámara
// de verdad se mueve entre ellas: empuja, se desplaza de lado, mira desde arriba y corta a otro encuadre cada
// 1,5-2 segundos, como los vídeos que más se ven ahora. Encima, la luz, el desenfoque del fondo, motas en el aire y
// un poco de grano. Todo depende solo del tiempo, así el vídeo sale siempre igual.
;(() => {
const P = 1400                                       // perspectiva (distancia de la cámara)
const NS = 'http://www.w3.org/2000/svg'
// [qué, profundidad, tamaño de más (solo el fondo, para que no se le vean los bordes al girar)]
// (pocas capas: cada una cuesta tiempo de render; el suelo y los personajes van juntos)
const CAPAS = [['[data-capa="fondo"]', -1150, 1.22], ['[data-capa="medio"]', -240, 1], ['[data-capa="suelo"],[data-otro],[data-quien],[data-globo]', 0, 1],
  ['[data-delante]', 110, 1], ['[data-cosa]', 200, 1]]
// Decorados con datos en pantalla (tablero, concurso…): la cámara se mueve menos y no los desenfoca
const DATOS = new Set(['tablero', 'concurso', 'juicio', 'mapa', 'rayos', 'anuncio', 'ascensor', 'tiempo', 'pizarra'])
const lerp = (a, b, k) => a + (b - a) * k
// Números pseudoaleatorios fijos (las motas y el grano salen igual en cada render)
const azar = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

window.V3 = {
  // Separa el plano en capas 3D. Los grupos se mueven tal cual (las animaciones siguen funcionando igual)
  preparar(n) {
    const svg = n.el.querySelector('svg'); if (!svg) return
    const mundo = svg.querySelector('[data-mundo]')
    const esc = document.createElement('div'); esc.className = 'v3-esc'
    const m = document.createElement('div'); m.className = 'v3-mundo'; esc.appendChild(m)
    const capas = []
    for (const [sel, z, extra] of CAPAS) {
      const gs = sel.split(',').flatMap(x => [...mundo.querySelectorAll(`:scope > ${x}`)]); if (!gs.length) continue
      const s = document.createElementNS(NS, 'svg')
      s.setAttribute('viewBox', '0 0 1080 1920'); s.setAttribute('width', 1080); s.setAttribute('height', 1920); s.setAttribute('class', 'v3-capa')
      s.style.overflow = 'visible'; gs.forEach(g => s.appendChild(g)); m.appendChild(s); capas.push({ s, z, k: (P - z) / P * extra, fondo: sel.includes('fondo'), medio: sel.includes('medio'), gente: sel.includes('quien') })
    }
    svg.replaceWith(esc)
    // Desenfoque fijo por plano (si cambiara en cada fotograma, habría que volver a pintar el fondo entero cada vez)
    const s0 = (CAMARA[n.e.camara] || CAMARA.general).s, datos = DATOS.has(n.e.set)
    // (con un filtro SVG dentro de la capa: se pinta una vez y se reutiliza mientras el fondo no cambie; un filtro CSS
    // se volvería a calcular en cada fotograma)
    for (const c of capas) {
      const blur = c.fondo ? clamp((s0 - 1) * 5 + 2.5, 0, 6) : c.medio && !datos && s0 > 1.5 ? 1.2 : 0
      const sombra = c.z > 0
      if (blur || sombra) {
        const id = `v3f${Math.random().toString(36).slice(2, 8)}`
        const f = document.createElementNS(NS, 'filter'); f.setAttribute('id', id); f.setAttribute('x', '-20%'); f.setAttribute('y', '-20%'); f.setAttribute('width', '140%'); f.setAttribute('height', '140%')
        f.innerHTML = blur ? `<feGaussianBlur stdDeviation="${blur}"/>` : '<feDropShadow dx="14" dy="26" stdDeviation="14" flood-color="#0a0e1e" flood-opacity=".32"/>'
        const defs = document.createElementNS(NS, 'defs'); defs.appendChild(f); c.s.prepend(defs)
        const g = document.createElementNS(NS, 'g'); g.setAttribute('filter', `url(#${id})`); while (c.s.childNodes.length > 1) g.appendChild(c.s.childNodes[1]); c.s.appendChild(g)
      }
    }
    // La cámara 3D ya da la profundidad: fuera el vaivén 2D de las capas del fondo
    n.capas = []
    n.v3 = { esc, m, capas, datos }
  },

  // La cámara del plano: el encuadre que pide el guion, partido en tomas cortas
  camara(n, l, d, i) {
    if (!n.v3) return
    const e = n.e, base = CAMARA[e.camara] || CAMARA.general, datos = n.v3.datos
    const s0 = base.s, cab = n.cabeza3 || [540, 960]
    const [fx0, fy0, Y0] = s0 > 1.01 ? [cab[0], cab[1], base.y] : [540, 960, 960]
    // Tomas de ~1,7 s; la primera de cada plano es la del guion, las siguientes cambian de ángulo o se acercan
    const tomas = Math.max(1, Math.round(d / 1.7)), largo = d / tomas, k = Math.min(tomas - 1, Math.floor(Math.max(0, l) / largo)), lk = clamp((l - k * largo) / largo)
    const tipos = datos ? ['empuje', 'lateral', 'empuje', 'detalle'] : ['empuje', 'lateral', 'detalle', 'picado', 'lateral']
    const tipo = k === 0 ? 'empuje' : tipos[(i * 3 + k) % tipos.length], lado = (i + k) % 2 ? 1 : -1
    let s = s0, fx = fx0, fy = fy0, Y = Y0, ry = 0, rx = 0
    if (tipo === 'empuje') { s = s0 * (1 + 0.07 * easeIO(lk)); ry = lerp(-2.5, 2.5, lk) * lado }
    if (tipo === 'lateral') { s = s0 * 1.08; ry = lerp(datos ? 4 : 9, datos ? 2 : 4, easeIO(lk)) * lado; fx += lado * 30 }
    if (tipo === 'picado') { s = s0 * 1.12; rx = lerp(8, 4, easeIO(lk)); ry = lado * 2 }
    if (tipo === 'detalle') {
      // Lo que importa en ese momento: la factura si está a la vista, el otro personaje, o la cara de Paco
      if (e.objeto === 'factura' && l > 1) { fx = (n.xq || 540) + (n.o ? 150 : 0); fy = SUELO - 470; Y = 760; s = Math.max(1.35, s0 * 1.2) }
      else if (datos) { s = s0 * 1.16 }
      else if (n.o && k % 2) { fx = n.xo * 0.8 + 108; fy = cab[1] + 20; Y = 560; s = Math.max(1.5, s0 * 1.25) }
      else { fx = cab[0]; fy = cab[1]; Y = 540; s = Math.max(1.55, s0 * 1.3) }
      s *= 1 + 0.05 * lk; ry = lado * 3
    }
    // El gancho entra con un empujón rápido para enganchar desde el primer fotograma
    if (i === 0 && k === 0) s *= 1 + (1 - easeIO(clamp(l / 0.6))) * 0.18
    const Zc = P * (1 - 1 / s)
    n.v3.esc.style.perspectiveOrigin = `540px ${Y}px`
    n.v3.m.style.transform = `translate3d(${540 - fx}px, ${Y - fy}px, 0) translateZ(${Zc.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
    n.v3.m.style.transformOrigin = `${fx}px ${fy}px`
    // Cada capa, a su profundidad y compensada de tamaño; el fondo se desenfoca más cuanto más cerca está la cámara
    for (const c of n.v3.capas) {
      c.s.style.transformOrigin = `${fx}px ${fy}px`
      c.s.style.transform = `translateZ(${c.z}px) scale(${c.k.toFixed(4)})`
    }
    window.V3._cam = { s, ry, rx, luz: e.luz || 'dia', set: e.set }
  },

  // Luz, motas en el aire y grano por encima de todo (una sola capa para todo el vídeo)
  pintarAire(t) {
    const c = window.V3._cam || { s: 1, ry: 0, rx: 0, luz: 'dia' }
    let cv = document.getElementById('v3-aire')
    if (!cv) {
      cv = document.createElement('canvas'); cv.id = 'v3-aire'; cv.width = 540; cv.height = 960
      document.getElementById('escenas').after(cv)
      const l = document.createElement('div'); l.id = 'v3-luz'; cv.after(l)
    }
    const x = cv.getContext('2d'); x.clearRect(0, 0, 540, 960)
    const noche = c.luz === 'noche' || c.luz === 'nieve', nieve = c.luz === 'nieve'
    // Motas (o copos): cada una a su profundidad, se mueven con la cámara (más las cercanas)
    const N = nieve ? 110 : 70
    for (let i = 0; i < N; i++) {
      const z = 0.3 + azar(i) * 0.7, vel = nieve ? 38 + z * 60 : 6 + z * 10
      let px = (azar(i + 100) * 640 + Math.sin(t * 0.6 + i) * 12 * z - c.ry * 9 * z) % 640, py = (azar(i + 200) * 1060 + t * vel) % 1060
      px = (px + 640) % 640 - 50; py -= 50
      const r = (nieve ? 1.4 + z * 2.6 : 0.8 + z * 1.6) * (0.9 + (c.s - 1) * 0.5)
      x.globalAlpha = (nieve ? 0.55 : 0.28) * z * (0.6 + 0.4 * Math.sin(t * 1.7 + i))
      x.fillStyle = nieve ? '#ffffff' : noche ? '#cfe0ff' : '#fff3da'
      x.beginPath(); x.arc(px, py, r, 0, 7); x.fill()
    }
    x.globalAlpha = 1
    // Luz: un foco cálido que entra de arriba y un viñeteado suave, que se mueven un poco con la cámara
    const luz = document.getElementById('v3-luz')
    const lx = 28 + c.ry * 2.2, ly = 14 + c.rx * 1.5
    luz.style.background = `radial-gradient(ellipse 70% 45% at ${lx}% ${ly}%, ${noche ? 'rgba(170,200,255,.16)' : 'rgba(255,222,170,.26)'}, transparent 70%), radial-gradient(ellipse 85% 70% at 50% 48%, transparent 55%, rgba(12,16,32,${noche ? .5 : .32}) 100%)`
  },
}
})()
