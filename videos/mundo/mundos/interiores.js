// Los interiores de las historias: cocina (con la lavadora, la nevera o el horno), salón (caldera o aire), consulta
// (dentista o veterinario), tienda de reparaciones, piso (pintura o mudanza) y el taller con el coche en el elevador.
// Todos con el mismo esquema: pared del fondo en z=0, la habitación abierta hacia la cámara (+z) y el suelo en y=0.
import { THREE, RoundedBoxGeometry, R, V, vmix, mix, clamp, ease, easeIO, back, azar, toon, plano, contorno, pieza, caja, cajaR, cilindro, esfera, tubo, pintada, lienzo, redondo, brillo, ARCH, GEIST, estatico, caida, polvo, perro, luzMat } from '../nucleo.js'
import { rotuloMarca } from '../objetos.js'

// ---------- texturas ----------
function baldosa(c1, c2, n = 8, px = 512) { const l = lienzo(px, px), x = l.x, s = px / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? c1 : c2; x.fillRect(i * s, j * s, s, s) } x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, px); x.moveTo(0, i * s); x.lineTo(px, i * s); x.stroke() } l.t.needsUpdate = true; l.t.wrapS = l.t.wrapT = THREE.RepeatWrapping; return l.t }
function azulejo(c1, lin = 'rgba(0,0,0,.1)', n = 6) { const l = lienzo(256, 256), x = l.x, s = 256 / n; x.fillStyle = c1; x.fillRect(0, 0, 256, 256); x.strokeStyle = lin; x.lineWidth = 4; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, 256); x.moveTo(0, i * s); x.lineTo(256, i * s); x.stroke() } l.t.needsUpdate = true; l.t.wrapS = l.t.wrapT = THREE.RepeatWrapping; return l.t }
function parquet() { const l = lienzo(512, 512), x = l.x, r = azar(9); for (let j = 0; j < 16; j++) { let i = -r() * 200; while (i < 512) { const w = 120 + r() * 140; x.fillStyle = ['#C9985F', '#B9874F', '#D4A56B', '#BF9058'][Math.floor(r() * 4)]; x.fillRect(i, j * 32, w, 32); x.fillStyle = 'rgba(60,35,15,.25)'; x.fillRect(i, j * 32, 2, 32); i += w } x.fillStyle = 'rgba(60,35,15,.2)'; x.fillRect(0, j * 32, 512, 2) } l.t.needsUpdate = true; l.t.wrapS = l.t.wrapT = THREE.RepeatWrapping; return l.t }
function hormigon() { const l = lienzo(512, 512), x = l.x, r = azar(5); x.fillStyle = '#9AA0A8'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,40,50'},${r() * 0.06})`; x.fillRect(r() * 512, r() * 512, 2 + r() * 4, 2 + r() * 4) } for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(30,30,40,.12)'; x.beginPath(); x.ellipse(r() * 512, r() * 512, 30 + r() * 50, 15 + r() * 25, r() * 3, 0, Math.PI * 2); x.fill() } x.strokeStyle = 'rgba(40,40,50,.15)'; x.lineWidth = 3; for (const p of [128, 256, 384]) { x.beginPath(); x.moveTo(p, 0); x.lineTo(p, 512); x.moveTo(0, p); x.lineTo(512, p); x.stroke() } l.t.needsUpdate = true; l.t.wrapS = l.t.wrapT = THREE.RepeatWrapping; return l.t }
// Lo que se ve por la ventana según la luz
function exterior(luz) {
  const l = lienzo(256, 256), x = l.x, c = { dia: ['#7CC0EE', '#D8EEF8'], tarde: ['#6E5C9A', '#F6B27A'], noche: ['#0F1838', '#2C3A68'], lluvia: ['#4B5670', '#8793A6'] }[luz] || ['#7CC0EE', '#D8EEF8']
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillRect(0, 0, 256, 256)
  const r = azar(3); x.fillStyle = luz === 'noche' ? '#1A2142' : luz === 'dia' ? '#B8C9D6' : '#6A5F7A'; for (let i = 0; i < 6; i++) { const w = 30 + r() * 40, h = 60 + r() * 110; x.fillRect(i * 45 - 10, 256 - h, w, h) }
  if (luz === 'noche') { for (let i = 0; i < 40; i++) { x.fillStyle = r() < 0.5 ? '#FFC46B' : '#1A2142'; x.fillRect(r() * 256, 150 + r() * 100, 5, 6) } for (let i = 0; i < 30; i++) { x.fillStyle = '#E8EEFF'; x.fillRect(r() * 256, r() * 120, 2, 2) } }
  if (luz === 'lluvia') { x.strokeStyle = 'rgba(220,230,255,.35)'; x.lineWidth = 2; for (let i = 0; i < 60; i++) { const a = r() * 256, b = r() * 256; x.beginPath(); x.moveTo(a, b); x.lineTo(a - 4, b + 18); x.stroke() } }
  l.t.needsUpdate = true; return l.t
}

// ---------- la habitación ----------
function habitacion(o) {
  const { ancho: A = 8, fondo: D = 6.5, alto: Hh = 3.2, pared = '#EFE6D8', suelo, zocalo = '#D8CDBD', ventana, lado } = o
  const L = [], E = []
  // Suelo con su textura, y paredes (la del fondo y las dos laterales)
  const s = new THREE.Mesh(new THREE.PlaneGeometry(A, D + 4), new THREE.MeshLambertMaterial({ map: suelo?.t || null, color: suelo?.c || '#FFFFFF' })); if (suelo?.t) suelo.t.repeat.set(A / (suelo.rep || 1.6), (D + 4) / (suelo.rep || 1.6))
  s.rotation.x = -Math.PI / 2; s.position.set(0, 0, (D + 4) / 2 - 0.02); s.receiveShadow = true; R.scene.add(s)
  const vent = ventana || null
  // La pared del fondo, con el hueco de la ventana si la hay
  if (vent && !vent.lateral) {
    const { x, y, w, h } = vent
    caja(L, x - w / 2 + A / 2, Hh, 0.2, (-A / 2 + x - w / 2) / 2, Hh / 2, -0.1, pared); caja(L, A / 2 - x - w / 2, Hh, 0.2, (x + w / 2 + A / 2) / 2, Hh / 2, -0.1, pared)
    caja(L, w, y, 0.2, x, y / 2, -0.1, pared); caja(L, w, Hh - y - h, 0.2, x, y + h + (Hh - y - h) / 2, -0.1, pared)
    caja(L, w + 0.16, 0.08, 0.08, x, y - 0.02, 0.03, '#FFFFFF'); caja(L, w + 0.16, 0.08, 0.08, x, y + h + 0.02, 0.03, '#FFFFFF'); caja(L, 0.08, h, 0.08, x - w / 2, y + h / 2, 0.03, '#FFFFFF'); caja(L, 0.08, h, 0.08, x + w / 2, y + h / 2, 0.03, '#FFFFFF'); caja(L, 0.05, h, 0.05, x, y + h / 2, 0.02, '#FFFFFF')
    caja(L, w + 0.3, 0.06, 0.22, x, y - 0.06, 0.1, '#F3EEE6')
    const fuera = new THREE.Mesh(new THREE.PlaneGeometry(w * 3, h * 3), new THREE.MeshBasicMaterial({ map: exterior(R.clima.luz), toneMapped: false, color: new THREE.Color(1, 1, 1).multiplyScalar(R.clima.luz === 'noche' ? 0.9 : 1.15) })); fuera.position.set(x, y + h / 2, -1.2); R.scene.add(fuera)
  } else caja(L, A, Hh, 0.2, 0, Hh / 2, -0.1, pared)
  caja(L, 0.2, Hh, D + 1, -A / 2 - 0.1, Hh / 2, D / 2 - 0.5, lado || pared); caja(L, 0.2, Hh, D + 1, A / 2 + 0.1, Hh / 2, D / 2 - 0.5, lado || pared)
  caja(L, A, 0.12, 0.03, 0, 0.06, 0.01, zocalo); caja(L, 0.03, 0.12, D + 1, -A / 2 + 0.01, 0.06, D / 2 - 0.5, zocalo); caja(L, 0.03, 0.12, D + 1, A / 2 - 0.01, 0.06, D / 2 - 0.5, zocalo)
  // Techo: solo se ve desde abajo (desde arriba la cámara mira dentro, como en una casa de muñecas)
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(A, D + 1), new THREE.MeshLambertMaterial({ color: '#F6F1E8' })); techo.rotation.x = Math.PI / 2; techo.position.set(0, Hh, D / 2 - 0.5); R.scene.add(techo)
  return { L, E, A, D, Hh }
}
function lucesInterior(o = {}) {
  const luz = R.clima.luz, noche = luz === 'noche'
  R.scene.add(new THREE.HemisphereLight(noche ? '#9FB0E0' : '#FFF4E6', noche ? '#3B2E2E' : '#8A7A6A', noche ? 0.9 : luz === 'dia' ? 1.4 : 1.15))
  const f = new THREE.SpotLight(o.lampara || '#FFE2B8', noche ? 8 : 5, 12, 1.05, 0.8, 1.4); f.position.set(o.x ?? 0.2, (o.alto || 3.2) - 0.1, 2.3); f.target.position.set(o.x ?? 0.2, 0, 1.7)
  f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.bias = -0.0006; f.shadow.camera.near = 0.3; f.shadow.camera.far = 8
  R.scene.add(f, f.target)
  if (!noche) { const s = new THREE.DirectionalLight(luz === 'tarde' ? '#FFB27A' : luz === 'lluvia' ? '#C9D2E0' : '#FFF1D6', luz === 'lluvia' ? 0.6 : 1.3); s.position.set(-4, 6, -6); s.target.position.set(0.5, 0, 2); R.scene.add(s, s.target) }
  // La lámpara del techo
  const lam = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.18, 20, 1, true), toon(o.pantalla || '#F6F0E6', { side: THREE.DoubleSide })); lam.position.set(o.x ?? 0.2, (o.alto || 3.2) - 0.35, 2.3); R.scene.add(lam)
  const bom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), luzMat('#FFE2B8', noche ? 2.2 : 1.4)); bom.position.set(o.x ?? 0.2, (o.alto || 3.2) - 0.4, 2.3); R.scene.add(bom)
  tubo(R._L, V(o.x ?? 0.2, (o.alto || 3.2) - 0.27, 2.3), V(o.x ?? 0.2, o.alto || 3.2, 2.3), 0.012, '#20242E')
}
// Anclas comunes de los interiores
function anclas(h, extra = {}) {
  return {
    paco: { p: V(0.35, 0, 1.9), ry: 0 },
    otro: { p: V(1.6, 0, 2.45), ry: -0.75, entra: V(3.3, 0, 4.6) },
    torre: { p: V(-1.55, 0, 1.45), alto: h.Hh - 0.95, escala: 0.9, lejos: 3.8 },
    notas: { puntos: [V(-1.15, 2.5, 0.75), V(0, 2.55, 0.75), V(1.15, 2.5, 0.75)], cuelga: false, escala: 0.85, delante: 1.15 },
    limites: { x: [-h.A / 2 + 0.3, h.A / 2 - 0.3], y: [0.3, 6.5], z: [0.6, 9.5] },
    vista: { alta: [V(-1.8, 5.4, 7.6), V(0.3, 0.6, 1.2)], fin: [V(2.0, 4.6, 8.6), V(0.2, 0.9, 0.8)] },
    ...extra,
  }
}
// Una pantalla de tele/monitor en la pared, que hace de rótulo del final
function pantalla(p, ancho, ry = 0) {
  const g = new THREE.Group(); g.position.copy(p); g.rotation.y = ry; R.scene.add(g)
  pieza(g, new RoundedBoxGeometry(ancho + 0.12, ancho / 4 + 0.12 + ancho * 0.12, 0.06, 2, 0.02), '#1D212B', V(0, 0, -0.02))
  return rotuloMarca(ancho, p.clone().add(V(Math.sin(ry) * 0.02, 0, Math.cos(ry) * 0.02)), { ry, marco: false, fondo: '#1F2A48', luz: 1.5 })
}
function ventanaDe(x, y = 1.15, w = 1.4, h = 1.2) { return { x, y, w, h } }

// ---------- muebles ----------
function encimera(L, x0, x1, fondo = 0.62, alto = 0.9, frente = '#F6F0E6', piedra = '#5E6573') {
  caja(L, x1 - x0, alto - 0.1, fondo - 0.04, (x0 + x1) / 2, (alto - 0.1) / 2 + 0.1, fondo / 2 - 0.02, frente); caja(L, x1 - x0, 0.1, fondo - 0.1, (x0 + x1) / 2, 0.05, fondo / 2 - 0.05, '#3A3F4A')
  caja(L, x1 - x0 + 0.04, 0.05, fondo + 0.02, (x0 + x1) / 2, alto + 0.02, fondo / 2, piedra)
  const n = Math.max(1, Math.round((x1 - x0) / 0.6)), w = (x1 - x0) / n
  for (let i = 0; i < n; i++) { caja(L, 0.01, alto - 0.14, 0.01, x0 + w * i + 0.01, alto / 2 + 0.04, fondo + 0.005, '#C9C0B2'); caja(L, 0.14, 0.02, 0.03, x0 + w * (i + 0.5), alto - 0.15, fondo + 0.01, '#8E97A8') }
}
function altillo(L, x0, x1, y0 = 1.55, y1 = 2.3, color = '#F6F0E6') { caja(L, x1 - x0, y1 - y0, 0.35, (x0 + x1) / 2, (y0 + y1) / 2, 0.175, color); const n = Math.max(1, Math.round((x1 - x0) / 0.6)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { caja(L, 0.01, y1 - y0 - 0.04, 0.01, x0 + w * i + 0.01, (y0 + y1) / 2, 0.355, '#C9C0B2'); caja(L, 0.02, 0.12, 0.03, x0 + w * (i + 0.5) + 0.15, y0 + 0.1, 0.36, '#8E97A8') } }
function lavadora(x, z = 0.33) {
  const g = new THREE.Group(); g.position.set(x, 0, z); R.scene.add(g)
  pieza(g, new RoundedBoxGeometry(0.6, 0.85, 0.6, 2, 0.04), '#F4F6F8', V(0, 0.43, 0))
  const aro = pieza(g, new THREE.TorusGeometry(0.2, 0.035, 10, 28), '#C9CED8', V(0, 0.42, 0.3)); void aro
  const vid = new THREE.Mesh(new THREE.CircleGeometry(0.19, 28), new THREE.MeshLambertMaterial({ color: '#7FB2E5', transparent: true, opacity: 0.8 })); vid.position.set(0, 0.42, 0.305); g.add(vid)
  const tambor = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), toon('#3E4A63')); tambor.position.set(0, 0.42, 0.29); g.add(tambor)
  pieza(g, new THREE.BoxGeometry(0.56, 0.1, 0.02), '#DCE1E8', V(0, 0.78, 0.3), { linea: false })
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.02, 10), luzMat('#D2453A', 2)); led.position.set(0.22, 0.78, 0.312); g.add(led)
  pieza(g, new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), '#9AA3B2', V(0.12, 0.78, 0.31), { linea: false }).rotation.x = Math.PI / 2
  // Charco que crece en el suelo
  const charco = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshLambertMaterial({ color: '#8FC3E8', transparent: true, opacity: 0.55 })); charco.rotation.x = -Math.PI / 2; charco.position.set(0.1, 0.012, 0.75); charco.scale.setScalar(0.001); g.add(charco)
  return { g, tambor, charco, led, centro: V(x, 0.45, z + 0.3) }
}
function nevera(x, z = 0.36) {
  const g = new THREE.Group(); g.position.set(x, 0, z); R.scene.add(g)
  pieza(g, new RoundedBoxGeometry(0.8, 1.95, 0.7, 2, 0.05), '#E9EDF2', V(0, 0.98, 0))
  const dentro = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.75, 0.02), new THREE.MeshLambertMaterial({ color: '#CFE0EA' })); dentro.position.set(0, 0.98, 0.33); g.add(dentro)
  for (const y of [0.55, 0.95, 1.35]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.5), new THREE.MeshLambertMaterial({ color: '#F6FBFF', transparent: true, opacity: 0.8 })); b.position.set(0, y, 0.1); g.add(b) }
  const r = azar(6); for (let i = 0; i < 9; i++) { const y = [0.56, 0.96, 1.36][i % 3] + 0.08, m = new THREE.Mesh(i % 2 ? new THREE.CylinderGeometry(0.05, 0.05, 0.18, 10) : new THREE.BoxGeometry(0.12, 0.14, 0.1), toon(['#D2453A', '#F0C46A', '#7FC49A', '#F6F0E6', '#7FB2E5'][i % 5])); m.position.set(-0.25 + (i % 4) * 0.16 + r() * 0.03, y, 0.05 + r() * 0.1); g.add(m) }
  const bis = new THREE.Group(); bis.position.set(-0.4, 0, 0.36); g.add(bis)
  const puerta = pieza(bis, new RoundedBoxGeometry(0.8, 1.9, 0.08, 2, 0.04), '#F4F6F8', V(0.4, 0.98, 0.03)); void puerta
  pieza(bis, new THREE.BoxGeometry(0.03, 0.5, 0.05), '#9AA3B2', V(0.72, 1.2, 0.1), { linea: false })
  const luz = new THREE.PointLight('#DDF0FF', 0, 2, 1.5); luz.position.set(0, 1.2, 0.2); g.add(luz)
  return { g, bis, luz, centro: V(x, 1.1, z + 0.36) }
}
function horno(x, z = 0.33) {
  const g = new THREE.Group(); g.position.set(x, 0, z); R.scene.add(g)
  pieza(g, new RoundedBoxGeometry(0.6, 0.62, 0.58, 2, 0.03), '#2B2F3A', V(0, 0.42, 0))
  const vid = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2A1A14'), toneMapped: false })); vid.position.set(0, 0.4, 0.295); g.add(vid)
  pieza(g, new THREE.CylinderGeometry(0.015, 0.015, 0.46, 8), '#C9CED8', V(0, 0.62, 0.32), { linea: false }).rotation.z = Math.PI / 2
  const humo = polvo(V(x, 0.75, z + 0.35), 0.4, 60, '#DCDCDC')
  return { g, vid, humo, centro: V(x, 0.45, z + 0.3) }
}
function fogones(L, E, x) { caja(L, 0.6, 0.02, 0.5, x, 0.935, 0.3, '#1D212B'); for (const [dx, dz] of [[-0.14, 0.18], [0.14, 0.18], [-0.14, 0.42], [0.14, 0.42]]) cilindro(L, 0.08, 0.01, x + dx, 0.95, dz, '#3A3F4A', 16) ; caja(L, 0.7, 0.35, 0.45, x, 2.1, 0.23, '#C9CED8'); caja(L, 0.2, 0.7, 0.2, x, 2.6, 0.12, '#C9CED8') }
function fregadero(L, x) { caja(L, 0.6, 0.02, 0.4, x, 0.935, 0.3, '#C9CED8'); tubo(L, V(x, 0.93, 0.1), V(x, 1.22, 0.1), 0.018, '#9AA3B2'); tubo(L, V(x, 1.22, 0.1), V(x, 1.22, 0.28), 0.018, '#9AA3B2') }
function sofa(x, z, color = '#5E7A9A') { const g = new THREE.Group(); g.position.set(x, 0, z); R.scene.add(g); pieza(g, new RoundedBoxGeometry(2.2, 0.42, 0.9, 3, 0.1), color, V(0, 0.32, 0)); pieza(g, new RoundedBoxGeometry(2.2, 0.55, 0.25, 3, 0.1), color, V(0, 0.75, -0.33)); for (const s of [-1, 1]) pieza(g, new RoundedBoxGeometry(0.25, 0.55, 0.9, 3, 0.1), color, V(s * 1.0, 0.5, 0)); for (const s of [-0.5, 0.5]) pieza(g, new RoundedBoxGeometry(0.9, 0.16, 0.7, 3, 0.07), new THREE.Color(color).offsetHSL(0, 0, 0.06).getStyle(), V(s, 0.6, 0.05)); pieza(g, new RoundedBoxGeometry(0.4, 0.35, 0.14, 2, 0.06), '#F0C46A', V(-0.7, 0.85, -0.15)); return g }
function planta(L, x, z, alto = 1.0) { cilindro(L, 0.18, 0.32, x, 0.16, z, '#C98D72', 14); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; esfera(L, 0.2, x + Math.cos(a) * 0.15, alto - 0.2 + (k % 2) * 0.2, z + Math.sin(a) * 0.15, k % 2 ? '#5E8F5A' : '#6F9F62', 1, 1.3, 1) } esfera(L, 0.22, x, alto, z, '#5E8F5A') }
function cuadro(L, E, x, y, w, h, c) { caja(L, w + 0.08, h + 0.08, 0.04, x, y, 0.02, '#6B4A2F'); caja(L, w, h, 0.02, x, y, 0.04, c[0]); esfera(L, Math.min(w, h) * 0.2, x + w * 0.2, y + h * 0.15, 0.05, c[1], 1, 1, 0.1); caja(L, w * 0.8, h * 0.3, 0.02, x, y - h * 0.25, 0.05, c[2]) }
function persiana(L, x, y, w, h) { for (let i = 0; i < Math.round(h / 0.08); i++) caja(L, w, 0.05, 0.02, x, y + h - i * 0.08, 0.06, '#F3EEE6') }
function coche(color) {
  const g = new THREE.Group()
  pieza(g, new RoundedBoxGeometry(3.9, 0.7, 1.75, 3, 0.2), color, V(0, 0.62, 0), { w: 0.016 })
  pieza(g, new RoundedBoxGeometry(2.1, 0.62, 1.6, 3, 0.18), color, V(-0.2, 1.2, 0), { w: 0.016 })
  pieza(g, new RoundedBoxGeometry(2.0, 0.46, 1.64, 2, 0.12), '#2A3350', V(-0.2, 1.22, 0), { linea: false })
  const ruedas = []
  for (const [x, z] of [[1.25, 0.85], [-1.25, 0.85], [1.25, -0.85], [-1.25, -0.85]]) { const w = pieza(g, new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18), '#1D212B', V(x, 0.34, z)); w.rotation.x = Math.PI / 2; pieza(w, new THREE.CylinderGeometry(0.18, 0.18, 0.25, 12), '#C9CED8', V(0, 0, 0), { linea: false }); ruedas.push(w) }
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), luzMat('#FFF1D6', 1.6)); f.position.set(1.955, 0.72, s * 0.6); f.rotation.y = Math.PI / 2; g.add(f) }
  R.scene.add(g); return { g, ruedas }
}

// =====================================================================================================
function cocina(e0) {
  const v = e0.variante || e0.aparato || 'lavadora'
  const h = habitacion({ pared: '#F2EBDD', suelo: { t: baldosa('#E9E2D4', '#CFC6B6', 8), rep: 2.4 }, ventana: ventanaDe(-2.2, 1.25, 1.3, 1.05) })
  const { L, E } = h; R._L = L
  // Azulejos entre la encimera y los altillos
  const az = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.6), new THREE.MeshLambertMaterial({ map: azulejo('#DDEBEF', 'rgba(60,90,110,.15)') })); az.material.map.repeat.set(11, 1); az.position.set(0.0, 1.22, 0.005); R.scene.add(az)
  encimera(L, -3.6, 1.9)
  fregadero(L, -2.2); fogones(L, E, -0.4); altillo(L, 0.35, 1.9); altillo(L, -3.6, -2.95)
  const objetos = {}
  objetos.lavadora = lavadora(1.2, 0.33)
  objetos.nevera = nevera(2.6)
  objetos.horno = horno(-0.4, 0.33)
  // Mesa con dos sillas y el frutero
  cajaR(L, 1.1, 0.05, 0.8, -2.5, 0.76, 2.6, '#C9985F'); for (const [dx, dz] of [[-0.48, -0.33], [0.48, -0.33], [-0.48, 0.33], [0.48, 0.33]]) caja(L, 0.05, 0.74, 0.05, -2.5 + dx, 0.37, 2.6 + dz, '#A8763A')
  for (const dx of [-0.35, 0.35]) { caja(L, 0.42, 0.05, 0.42, -2.5 + dx, 0.46, 3.15, '#7A4E36'); caja(L, 0.42, 0.5, 0.05, -2.5 + dx, 0.72, 3.34, '#7A4E36') }
  cilindro(L, 0.16, 0.06, -2.5, 0.82, 2.6, '#F6F0E6', 16); for (let k = 0; k < 5; k++) esfera(L, 0.06, -2.55 + (k % 3) * 0.06, 0.9 + Math.floor(k / 3) * 0.05, 2.58 + (k % 2) * 0.05, ['#D2453A', '#F0C46A', '#7FC49A'][k % 3])
  planta(L, -3.5, 4.2, 1.2)
  cuadro(L, E, -3.98, 1.9, 0.6, 0.45, ['#BFE3F2', '#F0C46A', '#7FC49A'])
  lucesInterior()
  estatico(L, E)
  const rotulo = pantalla(V(3.9, 1.75, 3.2), 1.0, -Math.PI / 2)
  const heroe = objetos[v] || objetos.lavadora
  return { h, heroe, v, objetos, rotulo }
}

function salon(e0) {
  const v = e0.variante || 'caldera'
  const h = habitacion({ pared: '#E9DCC8', lado: '#E3D3BC', suelo: { t: parquet(), rep: 2.2 }, ventana: ventanaDe(-1.6, 0.95, 1.6, 1.5) })
  const { L, E } = h; R._L = L
  // Alfombra, sofá, mesa baja, tele (rótulo) y lámpara de pie
  const alf = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), new THREE.MeshLambertMaterial({ color: '#C98D72' })); alf.rotation.x = -Math.PI / 2; alf.position.set(-1.4, 0.01, 2.6); alf.receiveShadow = true; R.scene.add(alf)
  sofa(-2.6, 1.1, '#5E7A9A')
  cajaR(L, 1.0, 0.08, 0.55, -1.4, 0.4, 2.6, '#8A5A3C'); for (const [dx, dz] of [[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.2], [0.42, 0.2]]) caja(L, 0.05, 0.36, 0.05, -1.4 + dx, 0.18, 2.6 + dz, '#6B4A2F')
  cilindro(L, 0.08, 0.1, -1.55, 0.49, 2.6, '#F6F0E6'); tubo(L, V(-3.6, 0, 0.5), V(-3.6, 1.6, 0.5), 0.02, '#20242E')
  const pl = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.3, 20, 1, true), toon('#F6F0E6', { side: THREE.DoubleSide })); pl.position.set(-3.6, 1.7, 0.5); R.scene.add(pl)
  cilindro(L, 0.18, 0.03, -3.6, 0.015, 0.5, '#20242E')
  // Radiador bajo la ventana
  for (let i = 0; i < 12; i++) caja(L, 0.07, 0.55, 0.08, -2.2 + i * 0.11, 0.45, 0.06, '#F3F3F3')
  caja(L, 1.4, 0.05, 0.14, -1.6, 1.0, 0.08, '#F3EEE6')
  planta(L, 3.4, 0.6, 1.3); cuadro(L, E, 1.0, 2.1, 0.9, 0.6, ['#F6E7C8', '#F0A979', '#2E8B64']); cuadro(L, E, 2.2, 2.2, 0.5, 0.7, ['#BFE3F2', '#1F2A48', '#F0C46A'])
  caja(L, 1.6, 0.5, 0.45, 2.6, 0.25, 3.6, '#8A5A3C')
  const objetos = {}
  if (v === 'aire') { // El aparato del aire en lo alto de la pared
    const g = new THREE.Group(); g.position.set(0.6, 2.62, 0.14); R.scene.add(g)
    pieza(g, new RoundedBoxGeometry(1.05, 0.32, 0.24, 3, 0.08), '#F6F8FA', V(0, 0, 0))
    const alas = pieza(g, new THREE.BoxGeometry(0.9, 0.03, 0.08), '#DCE1E8', V(0, -0.13, 0.11), { linea: false })
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.015, 8), luzMat('#7FC49A', 2)); led.position.set(0.42, -0.05, 0.122); g.add(led)
    objetos.aire = { g, alas, led, centro: V(0.6, 2.55, 0.3) }
  } else { // La caldera en la pared, con su pantallita de error
    const g = new THREE.Group(); g.position.set(2.75, 1.55, 0.2); R.scene.add(g)
    pieza(g, new RoundedBoxGeometry(0.55, 0.8, 0.36, 3, 0.05), '#F6F8FA', V(0, 0, 0))
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.08), luzMat('#D2453A', 1.8)); l.position.set(0, 0.18, 0.185); g.add(l)
    for (const dx of [-0.15, -0.05, 0.05, 0.15]) tubo(L, V(2.75 + dx, 0.6, 0.15), V(2.75 + dx, 1.15, 0.15), 0.02, dx > 0 ? '#C98D4A' : '#C9CED8')
    objetos.caldera = { g, led: l, centro: V(2.75, 1.6, 0.4) }
  }
  lucesInterior({ x: 0.1 })
  estatico(L, E)
  // La tele sobre el mueble: el rótulo del final
  const rotulo = pantalla(V(2.6, 1.05, 3.6), 1.1, -Math.PI / 2)
  return { h, heroe: objetos[v] || objetos.caldera, v, objetos, rotulo }
}

function consulta(e0) {
  const v = e0.variante || 'dentista', vet = v === 'vet'
  const h = habitacion({ pared: vet ? '#DDEFE6' : '#E3EEF4', lado: vet ? '#CFE6D9' : '#D6E6EE', suelo: { t: baldosa('#EEF1F2', '#DCE2E4', 6), rep: 2.6 }, zocalo: '#B9C8CF', ventana: ventanaDe(-2.4, 1.2, 1.3, 1.1) })
  const { L, E } = h; R._L = L
  persiana(L, -2.4, 1.6, 1.3, 0.65)
  // Armario con cajones y frascos, lavabo, cartel con un diente o una huella
  caja(L, 1.8, 0.9, 0.55, 2.6, 0.45, 0.28, '#F6F8FA'); caja(L, 1.84, 0.04, 0.58, 2.6, 0.92, 0.29, '#C9CED8'); for (let i = 0; i < 3; i++) caja(L, 0.5, 0.02, 0.02, 2.0 + i * 0.6, 0.75, 0.56, '#9AA3B2')
  caja(L, 1.8, 0.8, 0.3, 2.6, 2.0, 0.15, '#F6F8FA'); for (let k = 0; k < 6; k++) cilindro(L, 0.05, 0.14, 2.0 + k * 0.22, 1.67, 0.15, ['#7FB2E5', '#F0C46A', '#7FC49A'][k % 3], 10)
  const cart = lienzo(256, 340), x = cart.x; x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 256, 340); x.fillStyle = vet ? '#2E8B64' : '#3D6FB6'
  if (vet) { x.beginPath(); x.arc(128, 190, 52, 0, Math.PI * 2); x.fill(); for (const [a, b] of [[70, 110], [108, 90], [148, 90], [186, 110]]) { x.beginPath(); x.arc(a, b, 24, 0, Math.PI * 2); x.fill() } }
  else { x.beginPath(); x.moveTo(78, 90); x.quadraticCurveTo(128, 60, 178, 90); x.quadraticCurveTo(196, 160, 168, 260); x.quadraticCurveTo(150, 280, 140, 210); x.quadraticCurveTo(128, 190, 116, 210); x.quadraticCurveTo(106, 280, 88, 260); x.quadraticCurveTo(60, 160, 78, 90); x.fill() }
  cart.t.needsUpdate = true
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.73), new THREE.MeshLambertMaterial({ map: cart.t })); cm.position.set(0.9, 2.05, 0.02); R.scene.add(cm); caja(L, 0.6, 0.78, 0.02, 0.9, 2.05, 0.005, '#6B4A2F')
  const objetos = {}
  if (vet) {
    // Mesa de exploración de acero y el perro tumbado
    caja(L, 1.3, 0.06, 0.7, -1.2, 0.86, 0.9, '#C9CED8'); tubo(L, V(-1.2, 0, 0.9), V(-1.2, 0.84, 0.9), 0.06, '#9AA3B2'); cilindro(L, 0.3, 0.04, -1.2, 0.02, 0.9, '#9AA3B2')
    const can = perro('#C98D5A'); can.position.set(-1.2, 0.89, 0.92); can.rotation.y = -0.3; R.scene.add(can)
    objetos.vet = { g: can, centro: V(-1.2, 1.2, 0.92) }
  } else {
    // El sillón del dentista con su lámpara
    const g = new THREE.Group(); g.position.set(-1.3, 0, 1.0); g.rotation.y = 0.5; R.scene.add(g)
    pieza(g, new THREE.CylinderGeometry(0.12, 0.25, 0.45, 16), '#C9CED8', V(0, 0.22, 0))
    pieza(g, new RoundedBoxGeometry(0.6, 0.14, 1.0, 3, 0.06), '#5FA8D0', V(0, 0.52, 0.1))
    const resp = pieza(g, new RoundedBoxGeometry(0.58, 0.9, 0.14, 3, 0.06), '#5FA8D0', V(0, 0.88, -0.45)); resp.rotation.x = -0.45
    pieza(g, new RoundedBoxGeometry(0.5, 0.12, 0.5, 3, 0.05), '#5FA8D0', V(0, 0.42, 0.75)).rotation.x = 0.5
    tubo(L, V(-1.9, 0, 0.6), V(-1.9, 2.1, 0.6), 0.03, '#9AA3B2'); tubo(L, V(-1.9, 2.1, 0.6), V(-1.35, 1.9, 1.15), 0.025, '#9AA3B2')
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.08, 16), toon('#F6F8FA')); lp.position.set(-1.35, 1.88, 1.15); lp.rotation.x = 0.4; R.scene.add(lp)
    const lb = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), luzMat('#FFFFFF', 2.2)); lb.position.set(-1.35, 1.835, 1.16); lb.rotation.x = Math.PI / 2 + 0.4; R.scene.add(lb)
    objetos.dentista = { g, centro: V(-1.3, 0.9, 1.0) }
  }
  planta(L, 3.5, 3.6, 1.1)
  lucesInterior({ lampara: '#F4FAFF', pantalla: '#F6F8FA' })
  estatico(L, E)
  const rotulo = pantalla(V(-3.9, 1.9, 2.8), 1.0, Math.PI / 2)
  return { h, heroe: objetos[v] || objetos.dentista, v, objetos, rotulo }
}

function tienda() {
  const h = habitacion({ pared: '#2F3B52', lado: '#3A4764', suelo: { t: baldosa('#D8DCE2', '#C4C9D1', 6), rep: 2.2 }, zocalo: '#20242E' })
  const { L, E } = h; R._L = L
  // Estanterías con cajas de móviles y fundas, y el mostrador con la alfombrilla de reparar
  for (const y of [1.0, 1.5, 2.0, 2.5]) { caja(L, 5.6, 0.04, 0.35, 0, y, 0.18, '#C9985F'); const r = azar(y * 10); let x = -2.7; while (x < 2.7) { const w = 0.12 + r() * 0.16, hh = 0.18 + r() * 0.18; cajaR(L, w, hh, 0.22, x + w / 2, y + 0.02 + hh / 2, 0.18, ['#F6F0E6', '#F0A979', '#7FB2E5', '#1F2A48', '#F0C46A', '#7FC49A'][Math.floor(r() * 6)], 0.02); x += w + 0.05 + r() * 0.06 } }
  caja(L, 3.4, 1.0, 0.7, 0.2, 0.5, 1.3, '#F6F0E6'); caja(L, 3.5, 0.05, 0.78, 0.2, 1.02, 1.3, '#20242E'); caja(L, 3.4, 0.12, 0.02, 0.2, 0.2, 1.66, '#F0A979')
  caja(L, 0.6, 0.01, 0.42, 0.9, 1.055, 1.3, '#2E8B64')
  // El móvil roto en el mostrador y unas piezas
  const mov = new THREE.Group(); mov.position.set(0.9, 1.07, 1.3); R.scene.add(mov)
  pieza(mov, new RoundedBoxGeometry(0.16, 0.015, 0.32, 2, 0.01), '#1D212B', V(0, 0, 0))
  const gri = lienzo(128, 256), gx = gri.x; gx.fillStyle = '#1B2A44'; gx.fillRect(0, 0, 128, 256); gx.strokeStyle = 'rgba(230,240,255,.85)'; gx.lineWidth = 3; const rr = azar(2); for (let i = 0; i < 14; i++) { gx.beginPath(); gx.moveTo(70, 110); let a = 70, b = 110; for (let k = 0; k < 4; k++) { a += (rr() - 0.5) * 60; b += (rr() - 0.5) * 80; gx.lineTo(a, b) } gx.stroke() } gri.t.needsUpdate = true
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.3), new THREE.MeshBasicMaterial({ map: gri.t, toneMapped: false })); pan.rotation.x = -Math.PI / 2; pan.position.set(0, 0.009, 0); mov.add(pan)
  for (let k = 0; k < 4; k++) cajaR(L, 0.04, 0.01, 0.03, 0.55 + k * 0.08, 1.06, 1.1, '#C9CED8', 0.005)
  // Vitrina con móviles expuestos
  caja(L, 1.2, 0.9, 0.5, -2.8, 0.45, 2.2, '#F6F0E6'); const vit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 0.5), new THREE.MeshLambertMaterial({ color: '#CFE6F2', transparent: true, opacity: 0.35 })); vit.position.set(-2.8, 1.1, 2.2); R.scene.add(vit)
  for (let k = 0; k < 4; k++) cajaR(L, 0.1, 0.18, 0.02, -3.2 + k * 0.26, 1.02, 2.2, '#1D212B', 0.01)
  lucesInterior({ lampara: '#F4FAFF', x: 0.3 })
  // Tubos de luz del techo
  for (const x of [-2, 2]) caja(E, 1.6, 0.05, 0.12, x, 3.12, 2.0, '#F4FAFF', 1.6)
  estatico(L, E)
  const rotulo = rotuloMarca(2.4, V(0, 2.9, 0.04), { luz: 2.0 })
  return { h, heroe: { g: mov, centro: V(0.9, 1.1, 1.3) }, rotulo, v: 'movil', tras: true }
}

function piso(e0) {
  const v = e0.variante || 'pintura'
  const h = habitacion({ pared: v === 'pintura' ? '#F2EEE6' : '#E8DFD0', suelo: { t: parquet(), rep: 2.2 }, ventana: ventanaDe(1.6, 0.9, 1.8, 1.6) })
  const { L, E } = h; R._L = L
  const objetos = {}
  if (v === 'pintura') {
    // Media pared ya pintada, la escalera, los botes y la bandeja del rodillo sobre el plástico
    const pin = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.2), new THREE.MeshLambertMaterial({ color: '#8FC3B8' })); pin.position.set(-2.5, 1.6, 0.005); R.scene.add(pin)
    const gote = lienzo(64, 512), gx = gote.x; gx.fillStyle = '#8FC3B8'; gx.fillRect(0, 0, 28, 512); const rr = azar(3); for (let i = 0; i < 8; i++) { gx.fillRect(28, rr() * 480, 6 + rr() * 12, 20 + rr() * 40) } gote.t.needsUpdate = true
    const ga = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 3.2), new THREE.MeshLambertMaterial({ map: gote.t, transparent: true })); ga.position.set(-0.93, 1.6, 0.006); R.scene.add(ga)
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.4), new THREE.MeshLambertMaterial({ color: '#E6ECF0', transparent: true, opacity: 0.8 })); pl.rotation.x = -Math.PI / 2; pl.position.set(-1.6, 0.012, 1.4); R.scene.add(pl)
    const esc = new THREE.Group(); esc.position.set(-2.2, 0, 1.0); esc.rotation.y = 0.3; R.scene.add(esc)
    for (const s of [-1, 1]) { const p = pieza(esc, new THREE.BoxGeometry(0.06, 1.9, 0.06), '#C9CED8', V(s * 0.25, 0.95, 0.3)); p.rotation.x = -0.18; const q = pieza(esc, new THREE.BoxGeometry(0.06, 1.9, 0.06), '#C9CED8', V(s * 0.25, 0.95, -0.3)); q.rotation.x = 0.18 }
    for (let k = 0; k < 5; k++) pieza(esc, new THREE.BoxGeometry(0.5, 0.03, 0.12), '#9AA3B2', V(0, 0.3 + k * 0.35, 0.28 - k * 0.055), { linea: false })
    for (const [x, c] of [[-0.8, '#8FC3B8'], [-0.45, '#F6F0E6']]) { const b = new THREE.Group(); b.position.set(x, 0, 0.8); R.scene.add(b); pieza(b, new THREE.CylinderGeometry(0.15, 0.14, 0.3, 18), '#F6F8FA', V(0, 0.15, 0)); const t = new THREE.Mesh(new THREE.CircleGeometry(0.135, 18), toon(c)); t.rotation.x = -Math.PI / 2; t.position.y = 0.31; b.add(t) }
    cajaR(L, 0.35, 0.05, 0.45, 0.0, 0.03, 0.9, '#20242E', 0.02)
    objetos.pintura = { g: esc, centro: V(-1.6, 1.6, 0.2) }
  } else {
    // Cajas de la mudanza apiladas, la alfombra enrollada y la carretilla
    const r = azar(4), torres = [[-2.6, 0.7], [-1.8, 0.6], [-2.9, 1.5], [2.6, 0.8], [3.1, 1.6], [-2.2, 2.4]]
    for (const [x, z] of torres) { let y = 0; const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const w = 0.5 + r() * 0.2, hh = 0.38 + r() * 0.12; const g = new THREE.Group(); g.position.set(x + (r() - 0.5) * 0.08, y + hh / 2, z); g.rotation.y = (r() - 0.5) * 0.3; R.scene.add(g); pieza(g, new RoundedBoxGeometry(w, hh, w * 0.85, 2, 0.02), '#C9986A', V(0, 0, 0)); const cinta = new THREE.Mesh(new THREE.BoxGeometry(w + 0.004, 0.005, 0.08), toon('#E6CFA0')); cinta.position.y = hh / 2 + 0.002; g.add(cinta); y += hh } }
    const alf = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.6, 16), toon('#C98D72')); alf.rotation.z = Math.PI / 2; alf.position.set(-0.6, 0.13, 0.7); R.scene.add(alf)
    objetos.cajas = { g: alf, centro: V(-2.2, 0.8, 1.0) }
  }
  lucesInterior({ x: 0.1 })
  estatico(L, E)
  const rotulo = pantalla(V(-3.9, 1.7, 3.0), 1.0, Math.PI / 2)
  return { h, heroe: objetos[v], v, objetos, rotulo }
}

function taller() {
  const h = habitacion({ ancho: 11, fondo: 7, alto: 4.4, pared: '#C9D2DC', lado: '#B9C4D0', suelo: { t: hormigon(), rep: 3.2 }, zocalo: '#3D6FB6' })
  const { L, E } = h; R._L = L
  caja(L, 11, 0.25, 0.02, 0, 1.2, 0.01, '#3D6FB6')
  // Panel de herramientas, banco de trabajo, neumáticos, bidón y la máquina de diagnosis
  caja(L, 2.6, 1.3, 0.03, -3.2, 1.9, 0.02, '#8A5A3C'); const r = azar(3); for (let i = 0; i < 14; i++) { const x = -4.3 + (i % 7) * 0.36, y = 2.35 - Math.floor(i / 7) * 0.6; caja(L, 0.04 + r() * 0.05, 0.25 + r() * 0.2, 0.03, x, y, 0.05, ['#D2453A', '#9AA3B2', '#F0C46A', '#20242E'][i % 4]) }
  caja(L, 2.6, 0.08, 0.7, -3.2, 0.92, 0.4, '#8A5A3C'); caja(L, 2.5, 0.85, 0.6, -3.2, 0.44, 0.38, '#3D4456')
  for (let k = 0; k < 4; k++) { const g = new THREE.TorusGeometry(0.33, 0.13, 10, 20); g.rotateX(Math.PI / 2); g.translate(4.6, 0.13 + k * 0.26, 0.8); L.push(pintada(g, '#1D212B')) }
  cilindro(L, 0.3, 0.9, 4.7, 0.45, 2.3, '#D2453A', 18); cilindro(L, 0.31, 0.04, 4.7, 0.9, 2.3, '#A8332A', 18)
  const maq = new THREE.Group(); maq.position.set(3.3, 0, 1.2); maq.rotation.y = -0.5; R.scene.add(maq)
  pieza(maq, new RoundedBoxGeometry(0.5, 0.9, 0.4, 2, 0.04), '#20242E', V(0, 0.6, 0)); pieza(maq, new RoundedBoxGeometry(0.55, 0.4, 0.06, 2, 0.02), '#3A3F4A', V(0, 1.3, 0.05))
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), luzMat('#5FD3FF', 1.1)); pant.position.set(0, 1.3, 0.085); maq.add(pant)
  // El elevador con el coche subido
  for (const s of [-1, 1]) { caja(L, 0.25, 2.6, 0.25, 0.9 + s * 1.55, 1.3, 2.0, '#D9503C'); caja(L, 0.5, 0.08, 0.5, 0.9 + s * 1.55, 0.04, 2.0, '#A8332A'); caja(L, 1.0, 0.07, 0.12, 0.9 + s * 1.05, 0.5, 2.0, '#8E97A8') }
  const car = coche('#F0C46A'); car.g.position.set(0.9, 0.55, 2.0); car.g.rotation.y = -Math.PI / 2
  for (const s of [-1, 1]) caja(L, 0.12, 0.06, 3.0, 0.9 + s * 0.6, 0.52, 2.0, '#8E97A8')
  // Puerta de persiana abierta a un lado, con la calle
  const fuera = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.5), new THREE.MeshBasicMaterial({ map: exterior(R.clima.luz), toneMapped: false })); fuera.position.set(-5.45, 1.6, 4.0); fuera.rotation.y = Math.PI / 2; R.scene.add(fuera)
  for (let i = 0; i < 8; i++) caja(L, 0.05, 0.1, 2.9, -5.35, 3.5 + i * 0.1, 4.0, '#9AA3B2')
  // Tubos fluorescentes
  for (const x of [-3, 0.6, 4]) { caja(E, 1.6, 0.06, 0.12, x, 4.3, 2.0, '#F4FAFF', 1.7) }
  R.scene.add(new THREE.HemisphereLight('#EEF4FF', '#6A6F7A', R.clima.luz === 'noche' ? 1.2 : 1.7))
  const f = new THREE.SpotLight('#F4FAFF', 14, 14, 1.0, 0.8, 1.3); f.position.set(0.6, 4.3, 3.2); f.target.position.set(0.6, 0, 1.6); f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.bias = -0.0006; R.scene.add(f, f.target)
  const rel = new THREE.PointLight('#F4FAFF', 4, 9, 1.4); rel.position.set(-1.6, 2.8, 5.0); R.scene.add(rel)
  estatico(L, E)
  const rotulo = rotuloMarca(2.4, V(0.9, 3.55, 0.04), { luz: 2.0 })
  // Humo bajo el coche si la historia es de frenos o de que huele a quemado
  const humo = polvo(V(0.9, 0.6, 3.2), 1.2, 80, '#BFC6CF')
  return { h, heroe: { g: car.g, centro: V(0.9, 1.1, 3.9), cerca: V(2.2, 0.9, 4.6), humo }, rotulo, v: 'coche', taller: true }
}

const HACER = { cocina, salon, consulta, tienda, piso, taller }

export default {
  sets: Object.keys(HACER),
  construir(e0, g) {
    R.scene.fog = null
    const x = HACER[e0.set](e0), h = x.h
    const A = anclas(h, x.taller ? { paco: { p: V(-2.0, 0, 3.4), ry: 0.35 }, otro: { p: V(-0.85, 0, 3.95), ry: -0.75, entra: V(-5.2, 0, 4.6) }, torre: { p: V(-3.4, 0, 1.7), alto: 3.2, lejos: 4.2 }, notas: { puntos: [V(-3.6, 3.4, 0.8), V(-2.4, 3.45, 0.8), V(-1.2, 3.4, 0.8)], cuelga: false, escala: 0.9, delante: 1.5 }, vista: { alta: [V(-3.2, 6.2, 9.0), V(0.2, 0.8, 1.5)], fin: [V(2.6, 5.6, 9.4), V(0.4, 1.0, 1.0)] } } : {})
    if (x.tras) { A.otro = { p: V(0.9, 0, 0.75), ry: 0.1, entra: V(-2.6, 0, 0.75) }; A.paco = { p: V(0.0, 0, 2.3), ry: 0.1 } }
    const heroe = x.heroe
    return {
      ...A, rotulo: x.rotulo,
      // Tomas de apoyo propias: el aparato o lo que ha pasado, en primer plano
      apoyo: heroe ? [
        k => { const c = heroe.centro, o = heroe.cerca || V(0.6, 0.35, 2.0); return { p: c.clone().add(o).add(V(-k * 0.3, 0, -k * 0.2)), t: c.clone(), fov: 40 } },
        k => { const c = A.paco.p.clone().add(V(0, 1.6, 0)); return { p: vmix(c.clone().add(V(-2.0, 2.2, 5.2)), c.clone().add(V(-1.4, 1.8, 5.0)), k), t: c.clone().add(V(0.3, -0.8, 0)), fov: 46 } },
        k => { const c = R.paco ? R.paco.cb.getWorldPosition(new THREE.Vector3()) : A.paco.p; return { p: c.clone().add(V(1.2 - k * 0.3, -0.35, 2.6)), t: c.clone().add(V(-0.2, -0.3, 0)), fov: 42 } },
      ] : null,
      // En la primera escena, la cámara mira primero lo que ha pasado (la lavadora que gotea, el coche subido…)
      tomas(tipo, e, d, ev, hh) {
        if (tipo !== 'inicio' || !heroe) return null
        const c = heroe.centro, t1 = Math.min(1.7, d * 0.3)
        hh.toma(t1, k => { const kk = easeIO(k), o = heroe.cerca || V(0.5, 0.3, 1.9); return { p: vmix(c.clone().add(V(-1.6, 2.6, 4.6)), c.clone().add(o), kk), t: vmix(c.clone().add(V(0.3, -0.3, 0)), c.clone(), kk), fov: mix(50, 40, kk) } })
        hh.toma(Math.min(2.0, d - t1), k => { const p = hh.P(); return { p: p.clone().add(V(0.3 - k * 0.15, 0.1, 3.3 - ease(k) * 0.35)), t: p.clone().add(V(0.14, 0.12, 0)), fov: 36 } })
        if (d - t1 - 2.0 > 0.2) hh.toma(d - t1 - 2.0, hh.alrededor(-0.5, -0.2, 3.0, -0.5, () => hh.P().add(V(0, -0.2, 0))))
        return hh.lista
      },
      eventos(tipo, e, d, ev) { if (tipo === 'inicio' && heroe) { ev.reacciona = Math.min(1.7, d * 0.3) + 0.1; ev.grito = ev.reacciona + 0.25 } },
      animar(c) {
        const t = c.t, o = x.objetos || {}
        if (o.lavadora && x.v === 'lavadora') { const L0 = o.lavadora; L0.tambor.rotation.z = t * 9; L0.charco.scale.setScalar(Math.max(0.001, 0.25 + ease(t / 6) * 0.75)); L0.led.visible = Math.floor(t * 3) % 2 === 0; L0.g.position.x = 1.2 + Math.sin(t * 40) * 0.004 }
        if (o.nevera && x.v === 'nevera') { o.nevera.bis.rotation.y = -1.2 * ease(t / 1.2) + Math.sin(t * 1.3) * 0.02 }
        if (o.horno && x.v === 'horno') { o.horno.humo.uniforms.uTau.value = (t % 1.4) * 0.9; o.horno.vid.material.color.setRGB(0.2 + Math.sin(t * 3) * 0.02, 0.12, 0.09) }
        if (o.caldera) o.caldera.led.visible = Math.floor(t * 2.5) % 2 === 0
        if (o.aire) { o.aire.alas.rotation.x = Math.sin(t * 2) * 0.4 }
        if (o.vet) { const can = o.vet.g; can.userData.cola.rotation.z = 0.7 + Math.sin(t * 7) * 0.25; can.userData.cabeza.rotation.z = Math.sin(t * 1.2) * 0.05 }
        if (heroe?.humo) heroe.humo.uniforms.uTau.value = (t % 1.6) * 0.8
      },
    }
  },
}
