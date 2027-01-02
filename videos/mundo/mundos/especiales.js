// Los mundos especiales de las series: Paco de viaje (el mapa de España en relieve), Rayos X, el ascensor de precios
// y la máquina del tiempo.
import { THREE, RoundedBoxGeometry, R, V, vmix, mix, clamp, ease, easeIO, back, azar, toon, plano, contorno, pieza, caja, cajaR, cilindro, esfera, tubo, pintada, lienzo, redondo, partir, ARCH, GEIST, MONO, miles, estatico, luzMat, cartel, pintaCartel, tarjeta, ajusta, rebote, LINEA, brillo } from '../nucleo.js'
import { rotuloMarca, sello } from '../objetos.js'

const PAL = {
  mapa: [['#9CD3F2', '#F6E7C8', '#7FC49A'], ['#1F2A48', '#E7D7BE', '#F0A979'], ['#BFE3F2', '#FBEFD5', '#F2B66D']],
  rayos: [['#0B1E3A', '#10325C', '#5FD3FF'], ['#0E2A2A', '#124545', '#6CF2C2'], ['#1D1238', '#2E1D5C', '#B48CFF']],
  ascensor: [['#C9A26B', '#7A5A3A', '#F0C46A'], ['#9AA6BF', '#4A5477', '#F0A979'], ['#B9D4D6', '#3E6B6E', '#F0C46A']],
  tiempo: [['#120F2E', '#3B2C7A', '#6CF2C2'], ['#2A0F2E', '#6B2C7A', '#FFD98A'], ['#0F242E', '#1F5A6E', '#F0A979']],
}
const pal = (s, e) => PAL[s][(e.paleta ?? 0) % 3]
const ultima = (i, E) => i === E.length - 1
const foco = (color, p, t, inten, sombra = false) => { const s = new THREE.SpotLight(color, inten, 18, 0.7, 0.6, 1.3); s.position.copy(p); s.target.position.copy(t); if (sombra) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0006 } R.scene.add(s, s.target); return s }
function oculto(ro) { ro.g.visible = false; const enc = ro.encender; ro.encender = k => { ro.g.visible = k > 0; enc(k) }; return ro }

// =====================================================================================================
// 1. Paco de viaje: España en relieve sobre un mar que se mueve, chinchetas con el precio y el cochecito de la ruta
const LON0 = -9.6, LAT0 = 44.2, KX = 93 * 0.766, KY = 93
const proy = (lat, lon) => [70 + (lon - LON0) * KX, 360 + (LAT0 - lat) * KY]
const aMundo = (x, y) => V((x - 540) / 100, 0, (y - 900) / 100)
const COSTA = [[43.37, -8.4], [42.88, -9.27], [42.2, -8.85], [41.87, -8.87], [41.95, -6.6], [41.4, -6.3], [40.9, -6.85], [40.0, -7.0], [39.0, -7.3], [38.2, -7.1], [37.2, -7.42], [37.2, -6.9], [36.5, -6.3], [36.0, -5.6], [36.15, -5.4], [36.7, -4.4], [36.73, -3.5], [36.83, -2.45], [36.72, -2.19], [37.6, -0.98], [37.63, -0.69], [38.34, -0.48], [38.73, 0.23], [39.47, -0.33], [39.98, -0.02], [40.7, 0.85], [41.1, 1.25], [41.38, 2.17], [42.32, 3.32], [42.43, 3.17], [42.7, 1.5], [42.8, 0.0], [43.05, -1.0], [43.35, -1.78], [43.3, -2.95], [43.46, -3.8], [43.54, -5.66], [43.66, -5.85], [43.54, -7.04], [43.79, -7.69], [43.48, -8.23]]
const ISLAS = [[[39.95, 2.8], [39.6, 3.45], [39.35, 3.05], [39.55, 2.4]], [[40.05, 3.8], [39.9, 4.3], [39.85, 3.85]], [[39.1, 1.2], [38.85, 1.55], [38.9, 1.25]]]
const ALTO = 0.28
function forma(pts, k = 1, c = [0, 0]) { const s = new THREE.Shape(); pts.forEach(([la, lo], i) => { const w = aMundo(...proy(la, lo)); const x = c[0] + (w.x - c[0]) * k, z = c[1] + (w.z - c[1]) * k; s[i ? 'lineTo' : 'moveTo'](x, -z) }); return s }
function tierra(pts, color, alto) {
  const g = new THREE.ExtrudeGeometry(forma(pts), { depth: alto, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }); g.rotateX(-Math.PI / 2)
  const m = new THREE.Mesh(g, toon(color)); m.receiveShadow = true; m.castShadow = true; R.scene.add(m)
  const cs = pts.map(([la, lo]) => aMundo(...proy(la, lo))), cx = cs.reduce((s, p) => s + p.x, 0) / cs.length, cz = cs.reduce((s, p) => s + p.z, 0) / cs.length
  const b = new THREE.ExtrudeGeometry(forma(pts, 1.012, [cx, cz]), { depth: alto * 0.7, bevelEnabled: false }); b.rotateX(-Math.PI / 2); b.translate(0, -0.02, 0)
  R.scene.add(new THREE.Mesh(b, plano(LINEA)))
  return m
}
function dentro(x, z, poli) { let c = false; for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) { const a = poli[i], b = poli[j]; if (((a.z > z) !== (b.z > z)) && (x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x)) c = !c } return c }
function cocheMini(color = '#F0A979') {
  const g = new THREE.Group()
  pieza(g, new RoundedBoxGeometry(0.5, 0.16, 0.26, 2, 0.05), color, V(0, 0.13, 0), { w: 0.008 })
  pieza(g, new RoundedBoxGeometry(0.28, 0.13, 0.24, 2, 0.05), '#BFE3F2', V(-0.03, 0.26, 0), { w: 0.008 })
  for (const [x, z] of [[0.15, 0.13], [-0.15, 0.13], [0.15, -0.13], [-0.15, -0.13]]) { const w = pieza(g, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), '#1D212B', V(x, 0.06, z), { linea: false }); w.rotation.x = Math.PI / 2 }
  R.scene.add(g); return g
}
function mapa(e0) {
  const [mar, suelo, verde] = pal('mapa', e0), noche = mar === '#1F2A48'
  R.scene.fog = new THREE.Fog(mar, 18, 40)
  R.scene.background = new THREE.Color(mar)
  R.scene.add(new THREE.HemisphereLight('#FFFFFF', new THREE.Color(mar).getStyle(), noche ? 1.2 : 1.6))
  const sol = new THREE.DirectionalLight('#FFF1D6', noche ? 1.2 : 2.2); sol.position.set(4, 10, 6); sol.target.position.set(0, 0, -1.5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sol.shadow.bias = -0.001; R.scene.add(sol, sol.target)
  // El mar con olas suaves
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, c: { value: new THREE.Color(mar) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uT; uniform vec3 c; varying vec2 vP; void main(){ float w = sin(vP.x * 2.2 + uT * 0.9) * 0.5 + sin(vP.y * 1.7 - uT * 0.7 + vP.x * 0.6) * 0.5; float l = smoothstep(0.82, 0.95, w); gl_FragColor = vec4(mix(c * 0.92, c * 1.12 + 0.05, l), 1.0); }',
  }))
  agua.rotation.x = -Math.PI / 2; R.scene.add(agua); R.agua = agua.material
  tierra(COSTA, suelo, ALTO); ISLAS.forEach(p => tierra(p, suelo, ALTO * 0.8))
  // Montañas y árboles repartidos por la península
  const L = [], poli = COSTA.map(([la, lo]) => aMundo(...proy(la, lo))), r = azar(14)
  for (const [la, lo, s] of [[42.65, 0.5, 0.55], [42.75, -0.8, 0.45], [43.05, -5.2, 0.45], [43.0, -4.2, 0.4], [40.6, -4.2, 0.4], [40.3, -5.5, 0.35], [37.1, -3.3, 0.5], [41.6, -2.6, 0.32], [38.5, -2.5, 0.3]]) { const p = aMundo(...proy(la, lo)); const g = new THREE.ConeGeometry(s * 0.9, s, 7); g.translate(p.x, ALTO + s / 2, p.z); L.push(pintada(g, '#B9A98A')); const n = new THREE.ConeGeometry(s * 0.35, s * 0.3, 7); n.translate(p.x, ALTO + s * 0.87, p.z); L.push(pintada(n, '#F6F0E6')) }
  for (let i = 0; i < 90; i++) { const x = -4.6 + r() * 9.2, z = -5.4 + r() * 7.4; if (!dentro(x, z, poli)) continue; const g = new THREE.SphereGeometry(0.07 + r() * 0.05, 8, 6); g.translate(x, ALTO + 0.1, z); L.push(pintada(g, verde)); const t = new THREE.CylinderGeometry(0.015, 0.015, 0.08, 5); t.translate(x, ALTO + 0.04, z); L.push(pintada(t, '#8A5A3C')) }
  estatico(L)
  // Chinchetas con su cartel (el cartel mira siempre a la cámara)
  const E = R.g.escenas, zs = (E.find(z => z.zonas?.length)?.zonas) || []
  const pins = zs.map(z => {
    const p = aMundo(z.x, z.y); p.y = ALTO + 0.02
    const g = new THREE.Group(); g.position.copy(p); R.scene.add(g)
    const col = z.caro ? '#D9503C' : z.barato ? '#2E8B64' : '#F0A979'
    const aguja = pieza(g, new THREE.ConeGeometry(0.07, 0.42, 12), col, V(0, 0.21, 0)); aguja.rotation.x = Math.PI
    pieza(g, new THREE.SphereGeometry(0.16, 16, 12), col, V(0, 0.5, 0), { w: 0.012 })
    const l = lienzo(512, 200), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: l.t, transparent: true })); sp.renderOrder = 8; sp.position.set(0, 1.0, 0); sp.scale.set(1.4, 0.55, 1); g.add(sp)
    const dib = v => { const x = l.x; x.clearRect(0, 0, 512, 200); x.fillStyle = '#FFFFFF'; redondo(x, 8, 8, 496, 184, 40); x.fill(); x.strokeStyle = LINEA; x.lineWidth = 10; redondo(x, 8, 8, 496, 184, 40); x.stroke(); x.fillStyle = '#5f594d'; x.textAlign = 'center'; ajusta(x, z.t, 440, 46, GEIST, 700); x.fillText(z.t, 256, 72); x.fillStyle = col === '#F0A979' ? LINEA : col; ajusta(x, miles(z.v), 440, 86, ARCH, 900); x.fillText(miles(v), 256, 160); x.textAlign = 'left'; l.t.needsUpdate = true }
    g.visible = false; return { g, p, dib, ultimo: null, z }
  })
  // La ruta de puntitos y el coche
  const ruta = []
  for (let i = 1; i < pins.length; i++) { const a = pins[i - 1].p, b = pins[i].p, n = Math.max(3, Math.round(a.distanceTo(b) / 0.22)), seg = []; for (let k = 1; k < n; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), plano(LINEA)); m.position.copy(vmix(a, b, k / n)).add(V(0, 0.03, 0)); m.visible = false; R.scene.add(m); seg.push(m) } ruta.push(seg) }
  const car = cocheMini()
  const ec = E.find(z => z.compara)?.compara
  const comp = ec ? cartel(2.4, 0.68, x => { tarjeta(x, 512, 144, '#1F2A48', 30); x.fillStyle = '#F6F0E6'; x.textAlign = 'center'; x.font = GEIST(700, 30); x.fillText(`${ec.caro} paga`, 256, 52); ajusta(x, `un ${ec.pct} % más que ${ec.barato}`, 460, 52, ARCH, 900); x.fillStyle = '#F0C46A'; x.fillText(`un ${ec.pct} % más que ${ec.barato}`, 256, 112); x.textAlign = 'left' }, { brilla: 1.0 }) : null
  if (comp) { comp.position.set(0, 2.1, 0.2); comp.visible = false; R.scene.add(comp); pintaCartel(comp, 0) }
  const centro = pins.length ? pins.reduce((s, p) => s.add(p.p), V(0, 0, 0)).multiplyScalar(1 / pins.length) : V(0, 0, -1.6)
  // Dónde está el coche en cada momento (de chincheta en chincheta, 1,1 s cada tramo)
  const cocheEn = (e, l) => {
    const desde = e.desde ?? 0, hasta = e.hasta ?? zs.length
    if (!pins.length) return { p: V(0, ALTO, 0), r: 0 }
    const pos = i => pins[Math.max(0, Math.min(pins.length - 1, i))].p
    if (hasta <= desde || l < 0.3) { const p = pos(Math.max(0, desde - 1)); return { p, r: 0 } }
    const tramo = Math.min(hasta - 1, desde + Math.floor((l - 0.3) / 1.1)), f = easeIO(((l - 0.3) % 1.1) / 1.1), a = pos(tramo - 1 < desde - 1 ? desde - 1 : tramo - 1), b = pos(tramo)
    const fin = l - 0.3 > (hasta - desde) * 1.1
    const p = fin ? pos(hasta - 1) : vmix(a, b, f), d = b.clone().sub(a)
    return { p, r: d.lengthSq() > 1e-4 ? Math.atan2(-d.z, d.x) : 0 }
  }
  const rotulo = oculto(rotuloMarca(2.2, V(centro.x, 2.5, centro.z + 1.2), { luz: 2 }))
  return {
    paco: { p: V(2.6, 0.0, 1.4), ry: -0.4 },
    otro: { p: V(3.6, 0, 1.8), ry: -0.75 },
    torre: { p: V(1.0, ALTO, -1.0), alto: 3.6, lejos: 4.6 },
    notas: { puntos: [V(-1.15, 2.6, 0.6), V(0, 2.65, 0.6), V(1.15, 2.6, 0.6)], cuelga: false, escala: 0.9, delante: 1.4 },
    suelo: 0,
    limites: { x: [-12, 12], y: [0.6, 14], z: [-8, 12] },
    vista: { centro: centro.clone().add(V(0, 1.0, 0)), alta: [V(0, 10, 7), centro.clone()], fin: [V(0, 9, 8.5), V(0, 0, -1.6)] },
    rotulo,
    tipo: () => 'mapa',
    tomas(tipo, e, d, ev, h) {
      if (tipo !== 'mapa') return null
      const desde = e.desde ?? 0, hasta = e.hasta ?? zs.length, viaje = hasta > desde, i = h.i, E2 = R.g.escenas
      if (ultima(i, E2)) {
        h.toma(Math.min(1.8, d * 0.4), k => ({ p: vmix(V(centro.x + 0.6, 3.2, centro.z + 7.4), V(centro.x + 0.3, 3.0, centro.z + 6.9), k), t: rotulo.p.clone().add(V(0, -0.6, 0)), fov: 46 }))
        h.toma(Math.max(0.3, d - Math.min(1.8, d * 0.4)), k => { const kk = easeIO(k); return { p: vmix(V(centro.x + 0.3, 3.0, centro.z + 6.9), V(0, 10, 9.5), kk), t: vmix(rotulo.p.clone().add(V(0, -0.6, 0)), V(0, 0, -1.6), kk), fov: mix(46, 52, kk) } })
      } else if (viaje) {
        // Sigue al coche por la ruta y, en cada chincheta, la cámara se acerca a su precio
        const n = hasta - desde
        h.toma(0.9, k => { const c = cocheEn(e, k * 0.9).p; return { p: vmix(V(c.x - 2.5, 5.5, c.z + 6), c.clone().add(V(-1.2, 1.8, 2.8)), easeIO(k)), t: c.clone(), fov: 46 } })
        for (let j = 0; j < n; j++) {
          const t0 = 0.9 + j * 1.1
          h.toma(0.6, k => { const p = pins[desde + j].p; return { p: p.clone().add(V(0.4 - k * 0.2, 1.5, 2.6 - k * 0.3)), t: p.clone().add(V(0, 0.75, 0)), fov: 40 } })
          h.toma(0.5, k => { const c = cocheEn(e, t0 + 0.6 + k * 0.5).p; return { p: c.clone().add(V(1.3, 1.5, 2.5)), t: c.clone(), fov: 44 } })
        }
        const usado = 0.9 + n * 1.1
        if (d - usado > 0.3) h.toma(d - usado, k => ({ p: vmix(V(centro.x + 2.5, 5.5, centro.z + 6.5), V(centro.x + 1.8, 4.8, centro.z + 6.0), k), t: centro.clone(), fov: 48 }))
      } else if (e.compara) {
        h.toma(Math.min(1.8, d * 0.4), k => ({ p: V(0.3, 2.6, 6.4 - k * 0.5), t: V(0, 1.9, 0.2), fov: 46 }))
        h.toma(Math.max(0.3, d - Math.min(1.8, d * 0.4)), k => ({ p: vmix(V(centro.x - 2, 5.0, centro.z + 6.5), V(centro.x - 1.2, 4.4, centro.z + 6.0), k), t: centro.clone(), fov: 50 }))
      } else {
        h.toma(Math.min(2.2, d * 0.45), k => { const kk = easeIO(k); return { p: vmix(V(0, 11, 7), V(centro.x - 1.5, 4.5, centro.z + 6.5), kk), t: vmix(V(0, 0, -1.6), centro.clone(), kk), fov: mix(50, 46, kk) } })
        h.toma(Math.max(0.3, d - Math.min(2.2, d * 0.45)), k => ({ p: V(centro.x - 1.5 + k * 3, 3.2, centro.z + 5.5), t: centro.clone(), fov: 48 }))
      }
      return h.lista
    },
    eventos(tipo, e, d, ev, i) { if (ultima(i, R.g.escenas)) ev.rotulo = Math.min(1.2, d * 0.3) },
    colocar(c, o) { if (c.tipo === 'mapa') o.oculto = true },
    animar(c) {
      const { e, l, i, E, t, tipo } = c
      R.agua.uniforms.uT.value = t
      // Chinchetas ya puestas, la que cae ahora y las que faltan
      const em = tipo === 'mapa' ? e : [...E.slice(0, i + 1)].reverse().find(z => z.zonas) || {}
      const lm = tipo === 'mapa' ? l : 99, desde = em.desde ?? 0, hasta = em.hasta ?? zs.length
      pins.forEach((p, j) => {
        let k = 0, v = p.z.v
        if (j < desde) k = 1; else if (j < hasta) { const tt = lm - 0.9 - (j - desde) * 1.1; k = back(clamp(tt / 0.35)); v = p.z.v * easeIO(clamp((tt - 0.1) / 0.7)) }
        p.g.visible = k > 0.001; p.g.scale.setScalar(Math.max(0.001, k)); p.g.position.y = ALTO + 0.02 + (1 - ease(clamp(k))) * 0.6
        if (p.g.visible && Math.round(v) !== p.ultimo) { p.ultimo = Math.round(v); p.dib(v) }
      })
      ruta.forEach((seg, j) => { const lleg = j + 1 < desde ? 1 : j + 1 < hasta ? clamp((lm - 0.3 - (j + 1 - desde) * 1.1) / 1.1 + 1) : 0; seg.forEach((m, q) => m.visible = lleg >= (q + 1) / seg.length) })
      const cp = cocheEn(em, lm); car.position.copy(cp.p).add(V(0, 0.02 + Math.abs(Math.sin(t * 14)) * 0.01, 0)); car.rotation.y = cp.r
      car.visible = tipo === 'mapa' || tipo === 'cierre'
      if (comp) { const ci = E.findIndex(z => z.compara); comp.visible = ci >= 0 && i === ci; if (comp.visible) comp.scale.setScalar(Math.max(0.001, back(clamp((l - 0.4) / 0.4)))) }
    },
    sonidos(tipo, e, ev, suena) { if (tipo !== 'mapa') return; const desde = e.desde ?? 0, hasta = e.hasta ?? 0; for (let i = desde; i < hasta; i++) suena(0.9 + (i - desde) * 1.1, 'pop', 0.8); if (e.compara) suena(0.4, 'golpe', 0.8) },
  }
}

// =====================================================================================================
// 2. Rayos X: la factura gigante en una sala oscura, con la barra de escáner que la recorre línea a línea
function rayos(e0) {
  const [a, b, c] = pal('rayos', e0)
  R.scene.fog = null; R.scene.background = new THREE.Color(a)
  R.scene.add(new THREE.HemisphereLight(new THREE.Color(c).lerp(new THREE.Color('#FFFFFF'), 0.6).getStyle(), a, 1.2))
  // Suelo y pared con rejilla
  const rej = (n) => { const l = lienzo(512, 512), x = l.x; x.fillStyle = a; x.fillRect(0, 0, 512, 512); x.strokeStyle = c; x.globalAlpha = 0.28; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * 512 / n, 0); x.lineTo(i * 512 / n, 512); x.moveTo(0, i * 512 / n); x.lineTo(512, i * 512 / n); x.stroke() } l.t.needsUpdate = true; l.t.wrapS = l.t.wrapT = THREE.RepeatWrapping; return l.t }
  const ts = rej(8); ts.repeat.set(6, 6); const sue = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ map: ts, toneMapped: false })); sue.rotation.x = -Math.PI / 2; sue.position.z = 6; R.scene.add(sue)
  const tp = rej(8); tp.repeat.set(6, 3); const par = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), new THREE.MeshBasicMaterial({ map: tp, toneMapped: false, color: new THREE.Color(0.7, 0.7, 0.7) })); par.position.set(0, 6, -1.5); R.scene.add(par)
  const E = R.g.escenas, ls = (E.find(z => z.lineas?.length)?.lineas) || [], n = ls.length
  const Hpx = 360 + n * 130, Wm = 3.0, Hm = Hpx / 800 * Wm, base = 0.35, X0 = -0.35, Z0 = 0.35
  const panel = new THREE.Group(); panel.position.set(X0, base + Hm / 2, Z0); R.scene.add(panel)
  pieza(panel, new RoundedBoxGeometry(Wm + 0.14, Hm + 0.14, 0.1, 3, 0.05), b, V(0, 0, -0.06), { w: 0.014, mat: toon(b, { emissive: c, emissiveIntensity: 0.12 }) })
  const borde = new THREE.Mesh(new THREE.BoxGeometry(Wm + 0.18, Hm + 0.18, 0.04), luzMat(c, 1.3)); borde.position.z = -0.1; panel.add(borde)
  const l = lienzo(800, Hpx), cara = new THREE.Mesh(new THREE.PlaneGeometry(Wm, Hm), new THREE.MeshBasicMaterial({ map: l.t, toneMapped: false, transparent: true })); cara.position.z = 0.0; panel.add(cara)
  let clave = null
  const dibuja = (e, fase, foco, vTot, aTot) => {
    const k = `${fase}|${foco}|${Math.round(vTot)}|${aTot.toFixed(2)}`; if (k === clave) return; clave = k
    const x = l.x; x.clearRect(0, 0, 800, Hpx); x.fillStyle = b; x.globalAlpha = 0.92; redondo(x, 0, 0, 800, Hpx, 18); x.fill(); x.globalAlpha = 1
    x.fillStyle = c; x.font = GEIST(700, 42); x.fillText(e.cabecera || 'FACTURA', 60, 90); x.globalAlpha = 0.7; x.font = GEIST(600, 32); x.textAlign = 'right'; x.fillText(e.lugar || '', 740, 90); x.textAlign = 'left'; x.globalAlpha = 1
    x.globalAlpha = 0.4; x.fillRect(60, 120, 680, 4); x.globalAlpha = 1
    ls.forEach((z, i) => { if (i === foco) { x.fillStyle = c; x.globalAlpha = 0.3; redondo(x, 40, 150 + i * 130, 720, 110, 16); x.fill(); x.globalAlpha = 1 } x.fillStyle = '#F6F0E6'; ajusta(x, z.t, 470, 46, GEIST, 700); x.fillText(z.t, 70, 222 + i * 130); if (z.v) { x.font = ARCH(800, 52); x.textAlign = 'right'; x.fillText(miles(z.v), 730, 222 + i * 130); x.textAlign = 'left' } })
    x.fillStyle = c; x.globalAlpha = 0.4; x.fillRect(60, 170 + n * 130, 680, 4); x.globalAlpha = aTot
    x.font = ARCH(800, 50); x.fillText('TOTAL', 70, 260 + n * 130); x.fillStyle = '#FFFFFF'; ajusta(x, miles(e.total || 0), 420, 90, ARCH, 900); x.textAlign = 'right'; x.fillText(miles(vTot), 730, 270 + n * 130); x.textAlign = 'left'; x.globalAlpha = 1
    l.t.needsUpdate = true
  }
  const barra = new THREE.Mesh(new THREE.PlaneGeometry(Wm + 0.4, 0.05), luzMat(c, 2.8)); barra.position.z = Z0 + 0.03; R.scene.add(barra)
  const luzB = new THREE.PointLight(c, 0, 4, 1.4); R.scene.add(luzB)
  const en = E.find(z => z.normal)
  const normal = en ? cartel(2.2, 0.46, x => { tarjeta(x, 512, 107, '#F6F0E6', 26); x.fillStyle = LINEA; x.textAlign = 'center'; ajusta(x, `Lo normal: ${miles(en.normal)}`, 460, 56, ARCH, 900); x.fillText(`Lo normal: ${miles(en.normal)}`, 256, 72); x.textAlign = 'left' }, { luz: 0.6 }) : null
  if (normal) { normal.position.set(X0, base + 0.05, Z0 + 0.6); normal.visible = false; R.scene.add(normal); pintaCartel(normal, 0) }
  foco('#FFFFFF', V(2.5, 5, 5), V(1.6, 1.0, 1.6), 9, true); foco(c, V(-3, 4, 4), V(X0, 1.6, Z0), 4)
  const arriba = base + Hm
  return {
    paco: { p: V(1.85, 0, 1.55), ry: -0.5 },
    otro: { p: V(2.8, 0, 2.0), ry: -0.75 },
    torre: { p: V(2.6, 0, 2.2), alto: 3.6, lejos: 4.2 },
    notas: { puntos: [V(-1.45, arriba - 0.2, Z0 + 0.5), V(-0.35, arriba - 0.15, Z0 + 0.5), V(0.75, arriba - 0.2, Z0 + 0.5)], cuelga: false, escala: 0.9, delante: 1.5 },
    suelo: 0,
    limites: { x: [-8, 8], y: [0.4, 9], z: [0.9, 12] },
    vista: { alta: [V(-2.5, arriba + 3.5, 8.5), V(X0, base + Hm / 2, Z0)], fin: [V(0, arriba + 2.5, 9.5), V(0, 1.6, 0)] },
    rotulo: oculto(rotuloMarca(2.2, V(X0, arriba + 0.5, Z0), { luz: 2 })),
    tipo: (e, i, E2) => ultima(i, E2) ? null : 'rayos',
    tomas(tipo, e, d, ev, h) {
      if (tipo !== 'rayos') return null
      const P = h.P, mid = V(X0, base + Hm / 2, Z0), fondo = Math.max(6.0, Hm * 1.9)
      if (e.fase === 'total') {
        const yT = base + Hm * (1 - (250 + n * 130) / Hpx)
        h.toma(1.3, k => ({ p: V(X0 + 0.5, yT + 0.1, Z0 + 3.6 - ease(k) * 0.4), t: V(X0 + 0.5, yT, Z0), fov: 42 }))
        if (normal) h.toma(1.2, k => ({ p: V(X0 + 0.2, base + 0.7, Z0 + 4.4 - k * 0.3), t: V(X0, base + 0.25, Z0 + 0.6), fov: 44 }))
        h.toma(Math.max(0.3, d - 1.3 - (normal ? 1.2 : 0)), k => { const c0 = P(); return { p: c0.clone().add(V(-0.3 + k * 0.2, 0, 2.6)), t: c0.clone().add(V(-0.2, -0.15, 0)), fov: 40 } })
      } else {
        h.toma(Math.min(1.8, d * 0.35), k => { const kk = easeIO(k); return { p: vmix(V(-2.5, arriba + 3.5, 8.5), V(X0 + 0.4, mid.y + 0.2, Z0 + fondo), kk), t: vmix(mid, mid, kk), fov: mix(54, 48, kk) } })
        h.toma(1.6, k => { const y = barra.position.y; return { p: V(X0 - 0.1, y + 0.25, Z0 + 3.8), t: V(X0, y, Z0), fov: 44 } })
        h.toma(Math.max(0.3, d - Math.min(1.8, d * 0.35) - 1.6), k => { const c0 = P(); return { p: c0.clone().add(V(0.5 - k * 0.2, 0, 2.7)), t: c0.clone().add(V(-0.3, -0.2, 0)), fov: 40 } })
      }
      return h.lista
    },
    animar(c) {
      const { e, l, tipo, E: E2, i } = c
      const er = tipo === 'rayos' ? e : [...E2.slice(0, i + 1)].reverse().find(z => z.set === 'rayos') || e0, fase = er.fase || 'intro', lr = tipo === 'rayos' ? l : 99
      const esc = tipo === 'rayos' && (fase === 'escaneo' || fase === 'intro')
      const y = arriba - ((l * 0.55) % 1) * Hm
      barra.visible = esc; barra.position.set(X0, y, Z0 + 0.03); luzB.position.set(X0, y, Z0 + 0.6); luzB.intensity = esc ? 6 : 0
      const kT = fase === 'total' ? clamp((lr - 0.3) / 0.1) : 0.25, vT = fase === 'total' ? (er.total || 0) * easeIO(clamp((lr - 0.3) / 0.8)) : (er.total || 0)
      dibuja(er, fase, er.foco ?? -1, vT, kT)
      if (normal) { const ni = E2.findIndex(z => z.normal); normal.visible = ni >= 0 && i >= ni && tipo !== 'regla' && tipo !== 'notas'; if (normal.visible) normal.scale.setScalar(Math.max(0.001, i === ni ? back(clamp((l - 1.2) / 0.4)) : 1)) }
    },
    sonidos(tipo, e, ev, suena, golpe) { if (tipo !== 'rayos') return; if (e.fase === 'total') { suena(0.4, 'golpe', 1); golpe(0.4, 0.6) } if (e.normal && e.fase === 'total') suena(1.2, 'ding', 0.6); if (e.fase !== 'total') suena(0.2, 'raya', 0.5) },
  }
}

// =====================================================================================================
// 3. El ascensor de precios: dentro de la cabina; en cada piso se abren las puertas y aparece un trabajo más caro
function ascensor(e0) {
  const [a, b, c] = pal('ascensor', e0)
  R.scene.fog = null; R.scene.background = new THREE.Color('#1A1D26')
  R.scene.add(new THREE.HemisphereLight('#FFF4E6', '#4A3A2A', 1.1))
  const L = [], E = [], A = 2.8, D = 5.2, Hh = 2.7, PX = 0.15
  const acero = (() => { const l = lienzo(256, 256), x = l.x, r = azar(4); x.fillStyle = '#B9C1CC'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,70,90'},${r() * 0.12})`; x.fillRect(r() * 256, 0, 1 + r() * 2, 256) } l.t.needsUpdate = true; l.t.wrapS = l.t.wrapT = THREE.RepeatWrapping; return l.t })()
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(D, Hh), new THREE.MeshLambertMaterial({ map: acero })); m.position.set(s * A / 2, Hh / 2, D / 2); m.rotation.y = -s * Math.PI / 2; R.scene.add(m); tubo(L, V(s * (A / 2 - 0.08), 0.95, 0.5), V(s * (A / 2 - 0.08), 0.95, D - 0.3), 0.025, '#E6E9EE') }
  const sue = new THREE.Mesh(new THREE.PlaneGeometry(A, D + 2), new THREE.MeshLambertMaterial({ color: a })); sue.rotation.x = -Math.PI / 2; sue.position.z = D / 2; sue.receiveShadow = true; R.scene.add(sue)
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(A, D + 2), new THREE.MeshLambertMaterial({ color: '#E6E9EE' })); techo.rotation.x = Math.PI / 2; techo.position.set(0, Hh, D / 2); R.scene.add(techo)
  caja(E, 1.6, 0.03, 1.6, 0, Hh - 0.02, 2.0, '#FFF4E0', 1.5); const lc = new THREE.PointLight('#FFF4E0', 2.5, 7, 1.3); lc.position.set(0, Hh - 0.2, 2.2); R.scene.add(lc); const lc2 = new THREE.SpotLight('#FFF4E0', 2, 8, 0.9, 0.7, 1.3); lc2.position.set(0.3, Hh - 0.1, 3.6); lc2.target.position.set(-0.6, 1.2, 1.4); R.scene.add(lc2, lc2.target)
  // Pared de las puertas: el marco, y por detrás el rellano de cada piso
  const hw = 0.72, hd = 2.15
  caja(L, A / 2 + PX - hw, Hh, 0.15, (-A / 2 + PX - hw) / 2, Hh / 2, -0.075, b); caja(L, A / 2 - PX - hw, Hh, 0.15, (PX + hw + A / 2) / 2, Hh / 2, -0.075, b); caja(L, 2 * hw, Hh - hd, 0.15, PX, hd + (Hh - hd) / 2, -0.075, b)
  caja(L, 2 * hw + 0.16, 0.08, 0.04, PX, hd + 0.04, 0.02, c); caja(L, 0.08, hd, 0.04, PX - hw - 0.04, hd / 2, 0.02, c); caja(L, 0.08, hd, 0.04, PX + hw + 0.04, hd / 2, 0.02, c)
  estatico(L, E)
  const rell = new THREE.Group(); rell.position.set(PX, 0, -0.2); R.scene.add(rell)
  const pared = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.1), new THREE.MeshLambertMaterial({ color: '#E9DCC6' })); pared.position.set(0, 1.5, -2.6); rell.add(pared)
  const lat = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3, 2.6), pared.material); m.position.set(s * 1.6, 1.5, -1.3); rell.add(m); return m })
  const sueR = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), new THREE.MeshLambertMaterial({ color: '#8A6A4A' })); sueR.rotation.x = -Math.PI / 2; sueR.position.set(0, 0.005, -1.3); rell.add(sueR)
  const luzR = new THREE.PointLight('#FFE2B8', 5, 5, 1.4); luzR.position.set(0, 2.4, -1.2); rell.add(luzR)
  const E2 = R.g.escenas, ps = (E2.find(z => z.pisos?.length)?.pisos) || []
  const ficha = cartel(1.5, 0.95, (x, clave) => { const [ii, vv] = String(clave).split('|').map(Number), v = { i: ii, v: vv }, p = ps[v.i] || { t: '', v: 0 }; tarjeta(x, 512, 324, '#F6F0E6', 30); x.strokeStyle = LINEA; x.lineWidth = 8; redondo(x, 4, 4, 504, 316, 28); x.stroke(); x.fillStyle = LINEA; x.textAlign = 'center'; x.font = GEIST(700, 36); partir(x, p.t, 440).slice(0, 2).forEach((s, j) => x.fillText(s, 256, 80 + j * 42)); x.fillStyle = '#D9503C'; ajusta(x, miles(p.v), 440, 120, ARCH, 900); x.fillText(miles(v.v), 256, 265); x.textAlign = 'left' }, { luz: 0.55 })
  ficha.position.set(0, 1.35, -1.6); rell.add(ficha)
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), toon('#20242E')); pie.position.set(0, 0.45, -1.62); rell.add(pie)
  const puertas = [-1, 1].map(s => { const m = pieza(R.scene, new RoundedBoxGeometry(hw, hd, 0.05, 2, 0.01), '#C9D0DA', V(PX + s * hw / 2, hd / 2, 0.01), { mat: new THREE.MeshLambertMaterial({ map: acero }), w: 0.008 }); return m })
  // Indicador del piso y botonera
  const ind = lienzo(512, 160), indM = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshBasicMaterial({ map: ind.t, toneMapped: false })); indM.position.set(PX, 2.42, 0.03); R.scene.add(indM)
  let indK = null; const pintaInd = t => { if (t === indK) return; indK = t; const x = ind.x; x.fillStyle = '#0B0F1C'; redondo(x, 0, 0, 512, 160, 20); x.fill(); x.fillStyle = c; x.textAlign = 'center'; ajusta(x, t, 460, 110, MONO, 600); x.font = `700 ${Math.min(110, parseInt(x.font))}px ui-monospace, monospace`; x.fillText(t, 256, 118); x.textAlign = 'left'; ind.t.needsUpdate = true }
  const panelB = new THREE.Group(); panelB.position.set(PX + hw + 0.32, 1.3, 0.02); R.scene.add(panelB)
  pieza(panelB, new RoundedBoxGeometry(0.24, 0.8, 0.03, 2, 0.02), '#2B2F4A', V(0, 0, 0), { w: 0.006 })
  const botones = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ color: '#F6F0E6', toneMapped: false })); m.position.set(0, -0.3 + i * 0.15, 0.02); panelB.add(m); return m })
  const COLR = ['#E9DCC6', '#CFE6F2', '#F6E7C8', '#DDEFE6', '#F2D6D0']
  const pantallaLat = oculto(rotuloMarca(1.3, V(-A / 2 + 0.02, 1.7, 1.9), { ry: Math.PI / 2, luz: 1.5 }))
  // Estado de las puertas en cada instante de una escena del ascensor
  const estado = (e, l) => {
    const desde = e.desde ?? 0, hasta = e.hasta ?? ps.length, n = hasta - desde
    if (n <= 0) return { abre: 0, piso: desde > 0 ? desde - 1 : -1, v: 0, texto: desde > 0 ? `PISO ${desde}` : 'BAJO' }
    const j = Math.min(n - 1, Math.floor(Math.max(0, l - 0.4) / 1.5)), t = l - 0.4 - j * 1.5, i = desde + j
    const abre = l < 0.4 ? 0 : ease((t - 0.1) / 0.35) * (j === n - 1 ? 1 : 1 - ease((t - 1.15) / 0.3))
    return { abre, piso: i, v: (ps[i]?.v || 0) * easeIO(clamp((t - 0.3) / 0.6)), texto: `PISO ${i + 1}`, t }
  }
  return {
    paco: { p: V(-0.75, 0, 1.45), ry: 0.35 },
    otro: { p: V(0.6, 0, 2.2), ry: -0.5 },
    torre: { p: V(0.9, 0, 1.3), alto: 1.7, escala: 0.75, lejos: 3.0 },
    notas: { puntos: [V(-0.75, 2.2, 0.35), V(0.2, 2.25, 0.35), V(1.15, 2.2, 0.35)], cuelga: false, escala: 0.75, delante: 1.2 },
    suelo: 0,
    limites: { x: [-A / 2 + 0.25, A / 2 - 0.25], y: [0.4, Hh - 0.15], z: [0.8, D + 0.9] },
    vista: { alta: [V(1.0, 2.4, D + 0.6), V(PX, 1.3, 0)], fin: [V(0.9, 2.3, D + 0.8), V(PX, 1.2, 0)] },
    rotulo: pantallaLat,
    tipo: (e, i, E3) => ultima(i, E3) ? null : 'ascensor',
    tomas(tipo, e, d, ev, h) {
      if (tipo !== 'ascensor') return null
      const P = h.P, desde = e.desde ?? 0, hasta = e.hasta ?? ps.length, n = hasta - desde
      if (n <= 0) {
        h.toma(Math.min(1.6, d * 0.35), k => ({ p: V(0.9, 2.2 - k * 0.3, D + 0.8), t: V(PX - 0.3, 1.3, 0), fov: 50 }))
        h.toma(1.2, k => ({ p: V(PX + 0.1, 2.2, 2.4 - k * 0.2), t: V(PX, 2.35, 0), fov: 40 }))
        h.toma(Math.max(0.3, d - Math.min(1.6, d * 0.35) - 1.2), k => { const c0 = P(); return { p: c0.clone().add(V(0.7 - k * 0.2, -0.15, 2.8)), t: c0.clone().add(V(0, -0.2, 0)), fov: 40 } })
      } else {
        h.toma(0.4, k => ({ p: V(PX + 0.1, 2.2, 2.3), t: V(PX, 2.38, 0), fov: 42 }))
        for (let j = 0; j < n; j++) {
          h.toma(0.95, k => ({ p: V(PX + 0.25 - k * 0.1, 1.45, D - 0.1 - ease(k) * 0.8), t: V(PX, 1.3, -1.6), fov: 44 }))
          h.toma(0.55, j % 2 ? k => ({ p: V(PX + hw + 0.2, 1.4, 1.3), t: V(PX + hw + 0.32, 1.3, 0), fov: 40 }) : k => { const c0 = P(); return { p: c0.clone().add(V(0.6, -0.1, 2.7)), t: c0.clone().add(V(0.05, -0.2, 0)), fov: 40 } })
        }
        const usado = 0.4 + n * 1.5
        if (d - usado > 0.3) h.toma(d - usado, k => { const c0 = P(); return { p: c0.clone().add(V(0.8 - k * 0.3, -0.2, 3.0)), t: c0.clone().add(V(0.3, -0.2, -0.5)), fov: 44 } })
      }
      return h.lista
    },
    animar(c) {
      const { e, l, tipo, i, E: E3 } = c
      const ea = tipo === 'ascensor' ? e : [...E3.slice(0, i + 1)].reverse().find(z => z.set === 'ascensor') || e0
      const st = tipo === 'ascensor' ? estado(ea, l) : { ...estado(ea, 99), abre: tipo === 'cierre' ? 1 : 0 }
      puertas.forEach((m, j) => { m.position.x = PX + (j ? 1 : -1) * (hw / 2 + st.abre * hw * 0.95) })
      rell.visible = st.abre > 0.01
      const col = COLR[Math.max(0, st.piso) % COLR.length]; pared.material.color.set(col)
      ficha.visible = st.piso >= 0 && tipo !== 'cierre'; pintaCartel(ficha, `${Math.max(0, st.piso)}|${Math.round(st.v)}`)
      pintaInd(tipo === 'cierre' ? '¡LLEGAMOS!' : st.texto)
      botones.forEach((b0, j) => b0.material.color.set(j === st.piso ? '#F0C46A' : '#F6F0E6'))
      void lat
    },
    sonidos(tipo, e, ev, suena, golpe) { if (tipo !== 'ascensor') return; const n = (e.hasta ?? 0) - (e.desde ?? 0); for (let k = 0; k < n; k++) { suena(0.4 + k * 1.5, 'ding', 0.8); golpe(0.4 + k * 1.5, 0.25) } },
  }
}

// =====================================================================================================
// 4. La máquina del tiempo: un túnel de anillos de luz; el año y el precio giran a la vez
function tiempo(e0) {
  const [a, b, c] = pal('tiempo', e0)
  R.scene.fog = new THREE.Fog(a, 10, 45); R.scene.background = new THREE.Color(a)
  R.scene.add(new THREE.HemisphereLight(new THREE.Color(c).lerp(new THREE.Color('#FFFFFF'), 0.5).getStyle(), a, 1.0))
  const r = azar(3), n = 900, p = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const th = r() * Math.PI * 2, rr = 3 + r() * 10; p.set([Math.cos(th) * rr, 2 + Math.sin(th) * rr, -r() * 45], i * 3) }
  const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.BufferAttribute(p, 3))
  const estrellas = new THREE.Points(gs, new THREE.PointsMaterial({ color: '#E8EEFF', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8 })); R.scene.add(estrellas)
  const anillos = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.05, 8, 80), luzMat(i % 2 ? c : b, i % 2 ? 2.0 : 2.6)); m.position.set(0, 2.2, -i * 2.8); R.scene.add(m); return m })
  // La plataforma de Paco, con su aro de luz
  const plat = new THREE.Group(); plat.position.set(0, 0, 1.6); R.scene.add(plat)
  pieza(plat, new THREE.CylinderGeometry(0.95, 1.05, 0.25, 40), '#1D1A3A', V(0, 0.12, 0), { w: 0.014 })
  const aro = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.035, 8, 64), luzMat(c, 2.4)); aro.rotation.x = Math.PI / 2; aro.position.y = 0.25; plat.add(aro)
  const suelo = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshLambertMaterial({ color: new THREE.Color(a).multiplyScalar(0.7) })); suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.01; R.scene.add(suelo)
  const E = R.g.escenas, et = E.find(z => z.desde != null && z.viejo != null) || e0
  const anio = cartel(2.0, 0.55, (x, v) => { tarjeta(x, 512, 141, '#0B0F1C', 30); x.strokeStyle = c; x.lineWidth = 8; redondo(x, 4, 4, 504, 133, 28); x.stroke(); x.fillStyle = c; x.textAlign = 'center'; x.font = ARCH(900, 110); x.fillText(String(v), 256, 112); x.textAlign = 'left' }, { brilla: 1.1 })
  const precio = cartel(2.1, 0.55, (x, v) => { tarjeta(x, 512, 134, '#F6F0E6', 30); x.strokeStyle = LINEA; x.lineWidth = 8; redondo(x, 4, 4, 504, 126, 28); x.stroke(); x.fillStyle = '#D9503C'; x.textAlign = 'center'; ajusta(x, miles(Math.max(et.viejo || 0, et.nuevo || 0)), 440, 104, ARCH, 900); x.fillText(miles(v), 256, 104); x.textAlign = 'left' }, { luz: 0.6 })
  anio.position.set(0, 3.75, 1.0); precio.position.set(0, 3.1, 1.0); R.scene.add(anio, precio)
  const pct = E.find(z => z.pct)?.pct, sel = pct ? sello(`+${pct} %`, '#D9503C', { redondo: true, ancho: 1.0 }) : null
  const foc = new THREE.SpotLight('#FFFFFF', 8, 10, 0.5, 0.6, 1.2); foc.position.set(0, 5, 4); foc.target.position.set(0, 1, 1.6); foc.castShadow = true; foc.shadow.mapSize.set(1024, 1024); R.scene.add(foc, foc.target)
  const fase = (e, i) => e.set === 'tiempo' ? e.fase : [...E.slice(0, i + 1)].reverse().find(z => z.set === 'tiempo')?.fase || 'antes'
  return {
    paco: { p: V(0, 0.25, 1.6), ry: 0 },
    otro: { p: V(1.4, 0.25, 2.0), ry: -0.75 },
    torre: { p: V(2.2, 0, 2.2), alto: 3.4, lejos: 4.2 },
    notas: { puntos: [V(-1.15, 3.6, 1.1), V(0, 3.65, 1.1), V(1.15, 3.6, 1.1)], cuelga: false, escala: 0.9, delante: 1.0 },
    suelo: 0.25,
    limites: { x: [-6, 6], y: [0.4, 9], z: [0.6, 12] },
    vista: { alta: [V(-2.0, 5.5, 8.5), V(0, 2.2, 0)], fin: [V(0, 3.0, 9), V(0, 2.4, -6)] },
    rotulo: (() => { const ro = oculto(rotuloMarca(2.0, V(0, 3.45, 1.02), { luz: 2 })), enc = ro.encender; ro.encender = k => { enc(k); anio.visible = precio.visible = !(k > 0) }; return ro })(),
    tipo: (e, i, E2) => ultima(i, E2) ? null : 'tiempo',
    tomas(tipo, e, d, ev, h) {
      if (tipo !== 'tiempo') return null
      const P = h.P
      if (e.fase === 'viaje') {
        h.toma(1.4, k => ({ p: V(0.2, 2.3, 7.5 - k * 2.5), t: V(0, 2.2, -8), fov: 60 }))
        h.toma(1.4, k => ({ p: V(0.3, 3.4, 4.0 - k * 0.3), t: V(0, 3.4, 1.0), fov: 42 }))
        h.toma(Math.max(0.3, d - 2.8), k => { const c0 = P(); return { p: c0.clone().add(V(0.4 - k * 0.2, -0.05, 2.5)), t: c0.clone().add(V(0, -0.15, 0)), fov: 38 } })
      } else if (e.fase === 'ahora') {
        h.toma(1.3, k => ({ p: V(0.9, 1.6, 4.2 - ease(k) * 0.5), t: V(0.9, 1.5, 2.2), fov: 42 }))
        h.toma(1.3, k => ({ p: V(0.2, 3.4, 4.2 - k * 0.3), t: V(0, 3.4, 1.0), fov: 42 }))
        h.toma(Math.max(0.3, d - 2.6), k => { const c0 = P(); return { p: c0.clone().add(V(-0.4 + k * 0.2, 0, 2.6)), t: c0.clone().add(V(0, -0.15, 0)), fov: 38 } })
      } else {
        h.toma(Math.min(1.8, d * 0.35), k => { const kk = easeIO(k); return { p: vmix(V(-2.0, 5.5, 8.5), V(0.5, 2.6, 5.5), kk), t: vmix(V(0, 2.2, 0), V(0, 2.5, 1.0), kk), fov: mix(56, 46, kk) } })
        h.toma(1.4, k => ({ p: V(0.2, 3.45, 4.0 - k * 0.3), t: V(0, 3.45, 1.0), fov: 40 }))
        h.toma(Math.max(0.3, d - Math.min(1.8, d * 0.35) - 1.4), k => { const c0 = P(); return { p: c0.clone().add(V(0.4 - k * 0.2, -0.1, 2.6)), t: c0.clone().add(V(0, -0.15, 0)), fov: 40 } })
      }
      return h.lista
    },
    animar(c) {
      const { e, l, t, i, tipo } = c, f = fase(e, i), viaje = tipo === 'tiempo' && f === 'viaje'
      const k = viaje ? easeIO(clamp((l - 0.3) / 2.2)) : f === 'ahora' || f === 'viaje' ? 1 : 0
      pintaCartel(anio, Math.round(et.desde + (et.hasta - et.desde) * k)); pintaCartel(precio, (et.viejo || 0) + ((et.nuevo || 0) - (et.viejo || 0)) * k)
      // Los anillos vienen hacia la cámara (muy deprisa durante el viaje)
      // (la distancia recorrida se calcula de forma cerrada: no depende del orden de los fotogramas)
      const E2 = R.g.escenas, vi = E2.findIndex(z => z.fase === 'viaje'), tv = vi >= 0 ? E2[vi].ini : 1e9
      const dist = t * 1.2 + (t > tv ? 18 * 2.6 / Math.PI * (1 - Math.cos(Math.PI * clamp((t - tv) / 2.6))) : 0)
      anillos.forEach((m, j) => { m.position.z = 2.4 - ((j * 2.8 - dist) % 44.8 + 44.8) % 44.8; m.rotation.z = t * 0.3 + j * 0.4; const s = 1 + Math.sin(t * 2 + j) * 0.03; m.scale.setScalar(s) })
      estrellas.position.z = (dist * 0.6) % 45
      plat.rotation.y = t * 0.4
      if (sel) { const pi = E2.findIndex(z => z.pct), lp = c.t - E2[pi].ini; sel.visible = pi >= 0 && i >= pi && i < E2.length - 1 && tipo === 'tiempo'; if (sel.visible) { const kk = i === pi ? back(clamp((lp - 0.5) / 0.4)) : 1; sel.position.set(0.95, 1.5, 2.25); sel.rotation.z = (-10 + (1 - kk) * 30) * Math.PI / 180; sel.scale.setScalar(Math.max(0.001, kk)) } }
    },
    sonidos(tipo, e, ev, suena, golpe) { if (tipo !== 'tiempo') return; if (e.fase === 'viaje') suena(0.3, 'whoosh', 1); if (e.fase === 'ahora') { suena(0.3, 'golpe', 1); golpe(0.3) } if (e.pct) { suena(0.5, 'golpe', 0.8); golpe(0.5, 0.5) } },
  }
}

const HACER = { mapa, rayos, ascensor, tiempo }
export default { sets: Object.keys(HACER), construir: e0 => HACER[e0.set](e0) }
