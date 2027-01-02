// La calle: el portal de Paco entre edificios, de día, de tarde, con lluvia o de noche (con nieve y guirnaldas en invierno).
import { THREE, RoundedBoxGeometry, R, V, vmix, mix, clamp, ease, easeIO, azar, toon, plano, contorno, caja, tubo, juntar, pintada, lienzo, redondo, brillo, ARCH, cielo, caida, polvo, estatico } from '../nucleo.js'
import { rotuloMarca } from '../objetos.js'

const FACHADAS = ['#E9DCC4', '#D9A77C', '#C98D72', '#B9C5CB', '#E3C6A0', '#D8C9B0', '#A9B7A0']
let K // colores según el tiempo

function edificio(L, E, x0, w, h, color, semilla, lado, opc = {}) {
  // Se construye con la fachada en z=0 mirando a +z y luego se lleva a su sitio
  const a = [], e = [], bs = [], r = azar(semilla), pisos = Math.round(h / 3)
  const zocalo = new THREE.Color(color).multiplyScalar(0.78).getStyle()
  if (opc.hueco) {
    const hw = 0.75, hd = 2.95, lw = w / 2 - hw
    caja(a, lw, h, 7, -(w / 2 + hw) / 2, h / 2, -3.5, color); caja(a, lw, h, 7, (w / 2 + hw) / 2, h / 2, -3.5, color); caja(a, 2 * hw, h - hd, 7, 0, hd + (h - hd) / 2, -3.5, color)
    caja(a, lw, 0.95, 0.06, -(w / 2 + hw) / 2, 0.47, 0.03, zocalo); caja(a, lw, 0.95, 0.06, (w / 2 + hw) / 2, 0.47, 0.03, zocalo)
  } else { caja(a, w, h, 7, 0, h / 2, -3.5, color); caja(a, w + 0.02, 0.95, 0.06, 0, 0.47, 0.03, zocalo) }
  caja(a, w + 0.34, 0.32, 0.5, 0, h + 0.05, 0.1, '#EFE7DA'); caja(a, w + 0.3, 0.12, 0.46, 0, h + 0.27, 0.1, K.nieve)
  caja(a, w + 0.1, 0.12, 0.2, 0, 3.02, 0.08, '#EFE7DA')
  tubo(a, V(w / 2 - 0.2, 0, 0.1), V(w / 2 - 0.2, h, 0.1), 0.045, '#5E6573')
  const cols = Math.max(1, Math.floor((w - 0.8) / 2.1)), paso = w / cols
  for (let f = 1; f < pisos; f++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + paso * (c + 0.5), y = f * 3 + 0.55, ww = 1.05, hh = 1.75
    const luz = r(), balcon = r() < 0.55, azul = r() < 0.2, kl = 1.35 + r() * 0.5
    caja(a, ww + 0.2, hh + 0.2, 0.08, x, y + hh / 2, 0.02, '#F1EBE1')
    if (luz < K.encendidas) { caja(e, ww, hh, 0.04, x, y + hh / 2, 0.05, azul ? '#9CC0FF' : '#FFB766', kl); caja(a, ww * 0.42, hh * 0.8, 0.03, x - ww * 0.28, y + hh * 0.45, 0.075, '#F4E2C4') }
    else { caja(a, ww, hh, 0.04, x, y + hh / 2, 0.05, K.cristal); caja(a, ww * 0.4, hh * 0.85, 0.03, x + ww * 0.25, y + hh * 0.5, 0.075, K.cortina) }
    caja(a, 0.06, hh, 0.05, x, y + hh / 2, 0.09, '#F1EBE1'); caja(a, ww, 0.06, 0.05, x, y + hh * 0.62, 0.09, '#F1EBE1')
    const ps = r() * 0.45; if (ps > 0.05) caja(a, ww + 0.04, hh * ps, 0.07, x, y + hh * (1 - ps / 2), 0.1, r() < 0.5 ? '#C9B79C' : '#5E7A66')
    if (balcon) {
      caja(a, 1.7, 0.12, 0.72, x, y - 0.02, 0.36, '#E6DED0'); caja(a, 1.66, 0.07, 0.68, x, y + 0.075, 0.36, K.nieve)
      caja(a, 1.7, 0.05, 0.05, x, y + 1.0, 0.7, '#232836')
      for (let k = 0; k <= 12; k++) caja(a, 0.025, 0.96, 0.025, x - 0.84 + k * 0.14, y + 0.52, 0.7, '#232836')
      caja(a, 0.025, 0.96, 0.7, x - 0.84, y + 0.52, 0.36, '#232836'); caja(a, 0.025, 0.96, 0.7, x + 0.84, y + 0.52, 0.36, '#232836')
      caja(a, 1.7, 0.04, 0.04, x, y + 1.045, 0.7, K.nieve)
      if (r() < 0.35 && K.fiesta) for (let k = 0; k < 9; k++) bs.push([V(x - 0.8 + k * 0.2, y + 0.98 - Math.sin(k / 8 * Math.PI) * 0.12, 0.74), k % 3])
      else if (r() < 0.4) { for (let k = 0; k < 3; k++) { const g = new THREE.SphereGeometry(0.16, 8, 6); g.scale(1, 0.8, 1); g.translate(x - 0.5 + k * 0.5, y + 0.25, 0.4); a.push(pintada(g, ['#5E8F5A', '#7FA86A', '#D2453A'][k])) } }
    } else { caja(a, ww + 0.3, 0.08, 0.24, x, y - 0.04, 0.12, '#E6DED0'); caja(a, ww + 0.26, 0.05, 0.22, x, y + 0.02, 0.12, K.nieve) }
  }
  if (!opc.bajo) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + paso * (c + 0.5); if (opc.hueco && Math.abs(x) < 1.3) continue
    const y = 0.9, ww = 1.0, hh = 1.5, luz = r() < K.encendidas
    caja(luz ? e : a, ww, hh, 0.04, x, y + hh / 2, 0.05, luz ? '#FFB766' : K.cristal, 1.3)
    caja(a, ww + 0.16, hh + 0.16, 0.06, x, y + hh / 2, 0.02, '#F1EBE1')
    for (let k = 0; k < 6; k++) caja(a, 0.03, hh, 0.03, x - ww / 2 + 0.08 + k * 0.17, y + hh / 2, 0.12, '#232836')
    caja(a, ww, 0.04, 0.04, x, y + 0.1, 0.12, '#232836'); caja(a, ww, 0.04, 0.04, x, y + hh - 0.1, 0.12, '#232836')
  }
  const m = new THREE.Matrix4().makeRotationY(lado > 0 ? 0 : Math.PI).setPosition(x0 + w / 2, 0, lado > 0 ? 0 : 8.2)
  for (const g of a) { g.applyMatrix4(m); L.push(g) } for (const g of e) { g.applyMatrix4(m); E.push(g) } for (const [p, c] of bs) R.bombillas.push([p.applyMatrix4(m), c])
}

function luces(cl) {
  const { scene } = R, noche = cl.luz === 'noche'
  if (noche) {
    scene.add(new THREE.HemisphereLight('#6F86CF', '#3B2E2E', 1.5))
    const luna = new THREE.DirectionalLight('#A9BEFF', 1.1); luna.position.set(-8, 14, 10); scene.add(luna)
  } else {
    const [cieloC, suelo, inten, sol] = { dia: ['#CFE6FF', '#C9B79C', 2.0, ['#FFF1D6', 2.6]], tarde: ['#F2B6A0', '#5B4A5A', 1.5, ['#FFB27A', 2.0]], lluvia: ['#9AA6BA', '#4A4F5A', 1.7, ['#C9D2E0', 0.8]] }[cl.luz] || ['#CFE6FF', '#C9B79C', 2.0, ['#FFF1D6', 2.6]]
    scene.add(new THREE.HemisphereLight(cieloC, suelo, inten))
    const s = new THREE.DirectionalLight(sol[0], sol[1]); s.position.set(cl.luz === 'tarde' ? -14 : 6, cl.luz === 'tarde' ? 6 : 16, 12); s.target.position.set(0, 0, 2)
    s.castShadow = true; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -8, right: 8, top: 8, bottom: -4, near: 1, far: 40 }); s.shadow.bias = -0.0008
    scene.add(s, s.target)
  }
  if (noche || cl.luz === 'tarde' || cl.luz === 'lluvia') {
    const s = new THREE.SpotLight('#FFC68A', noche ? 24 : 10, 16, 0.8, 0.6, 1.5); s.position.set(2.7, 4.05, 2.0); s.target.position.set(1.2, 0, 1.6)
    if (noche) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0006; s.shadow.camera.near = 0.5; s.shadow.camera.far = 9 }
    scene.add(s, s.target)
    const puerta = new THREE.PointLight('#FFB877', 1.4, 6, 1.6); puerta.position.set(0, 2.95, 0.45); scene.add(puerta)
    if (noche) for (const [x, z] of [[-9.5, 2], [12, 6]]) { const p = new THREE.PointLight('#FFC68A', 6, 12, 1.5); p.position.set(x, 4, z); scene.add(p) }
  }
  R.pasillo = new THREE.PointLight('#FFB06A', 0, 7, 1.4); R.pasillo.position.set(0, 2.3, -2.3); scene.add(R.pasillo)
}

function suelo(cl) {
  const { scene } = R, L = []
  caja(L, 90, 0.15, 2.2, 0, 0.075, 1.1, K.acera); caja(L, 90, 0.16, 0.14, 0, 0.08, 2.2, '#8E97A8')
  caja(L, 90, 0.15, 2.4, 0, 0.075, 7.0, K.acera); caja(L, 90, 0.16, 0.14, 0, 0.08, 5.8, '#8E97A8')
  const rod = lienzo(1024, 128), x = rod.x, r = azar(3)
  x.fillStyle = K.calzada; x.fillRect(0, 0, 1024, 128)
  if (cl.nieve) {
    for (const y0 of [30, 50, 78, 98]) for (let i = 0; i < 1024; i += 2) { x.fillStyle = `rgba(70,84,112,${0.18 + r() * 0.1})`; x.fillRect(i, y0 + Math.sin(i / 70) * 2 + r() * 2, 3, 7 + r() * 3) }
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.5})`; x.fillRect(r() * 1024, r() * 128, 2 + r() * 5, 2 + r() * 3) }
  } else {
    for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.06})`; x.fillRect(r() * 1024, r() * 128, 2, 2) }
    x.fillStyle = 'rgba(246,240,230,.75)'; for (let i = 0; i < 1024; i += 64) x.fillRect(i, 62, 34, 5)
    if (cl.lluvia) for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(150,170,200,.25)'; x.beginPath(); x.ellipse(r() * 1024, r() * 128, 20 + r() * 40, 4 + r() * 6, 0, 0, Math.PI * 2); x.fill() }
  }
  rod.t.needsUpdate = true; rod.t.wrapS = THREE.RepeatWrapping; rod.t.repeat.set(6, 1)
  const calzada = new THREE.Mesh(new THREE.PlaneGeometry(90, 3.6), new THREE.MeshLambertMaterial({ map: rod.t }))
  calzada.rotation.x = -Math.PI / 2; calzada.position.set(0, 0.01, 4.0); calzada.receiveShadow = true; scene.add(calzada)
  if (cl.nieve) for (let i = 0; i < 70; i++) { const rad = 0.3 + r() * 0.35, xx = -40 + r() * 80, z = r() < 0.5 ? 0.15 + r() * 0.2 : 8.0 - r() * 0.2; if (Math.abs(xx) < 1.6 && z < 1) continue; const g = new THREE.SphereGeometry(rad, 10, 6); g.scale(1.6, 0.35, 1); g.translate(xx, 0.15, z); L.push(pintada(g, '#EEF3FB')) }
  // Árboles en alcorque (fuera de invierno, con hojas)
  if (!cl.nieve) for (const xx of [-6.5, 9.5, -14, 16]) { tubo(L, V(xx, 0.15, 1.75), V(xx, 2.2, 1.75), 0.08, '#6B4A2F'); for (let k = 0; k < 5; k++) { const g = new THREE.SphereGeometry(0.7 + r() * 0.3, 10, 8); g.translate(xx + (r() - 0.5) * 0.8, 2.6 + r() * 0.7, 1.75 + (r() - 0.5) * 0.8); L.push(pintada(g, cl.mes >= 10 || cl.mes <= 3 ? ['#C98D4A', '#D9A45A', '#A8763A'][k % 3] : ['#5E8F5A', '#6F9F62', '#4E7F4A'][k % 3])) } }
  estatico(L)
}

function calle() {
  const L = [], E = []; R.bombillas = []
  let xx = -44, k = 0
  while (xx < 44) { const w = 5.6 + azar(k + 11)() * 2.4, h = [9, 12, 12, 15][k % 4]; const hero = xx < 0 && xx + w > 0
    if (hero) { edificio(L, E, -3.6, 7.2, 12, '#E9DCC4', 99, 1, { hueco: true }); xx = 3.6; k++; continue }
    edificio(L, E, xx, w, h, FACHADAS[k % FACHADAS.length], k + 1, 1, xx > 3 && xx < 4 ? { bajo: true } : {}); xx += w; k++ }
  xx = -44; k = 3
  while (xx < 44) { const w = 5.4 + azar(k + 31)() * 2.6, h = [12, 9, 15, 12][k % 4]; edificio(L, E, xx, w, h, FACHADAS[(k + 3) % FACHADAS.length], k + 50, -1); xx += w; k++ }
  for (const [fx, fz] of [[-9.5, 1.9], [12, 6.3], [-21, 6.3], [22, 1.9]]) { tubo(L, V(fx, 0, fz), V(fx, 3.7, fz), 0.07, '#20242E'); caja(K.farolas ? E : L, 0.3, 0.36, 0.3, fx, 3.9, fz, K.farolas ? '#FFC68A' : '#DDE3EA', 2.2); caja(L, 0.42, 0.08, 0.42, fx, 4.12, fz, '#20242E') }
  estatico(L, E)
}

function portal(cl) {
  const { scene } = R, L = [], E = []
  caja(L, 0.22, 2.9, 0.16, -0.86, 1.6, 0.06, '#F1EADD'); caja(L, 0.22, 2.9, 0.16, 0.86, 1.6, 0.06, '#F1EADD'); caja(L, 1.94, 0.26, 0.2, 0, 3.08, 0.07, '#F1EADD')
  caja(L, 1.6, 0.12, 0.5, 0, 0.2, 0.2, '#C9C2B6')
  caja(L, 1.5, 2.8, 0.05, 0, 1.55, -3.0, '#E8C9A0'); caja(L, 0.05, 2.8, 3.0, -0.75, 1.55, -1.5, '#E3C095'); caja(L, 0.05, 2.8, 3.0, 0.75, 1.55, -1.5, '#E3C095')
  caja(L, 1.5, 0.04, 3.0, 0, 0.16, -1.5, '#B8866A'); caja(L, 1.5, 0.05, 3.0, 0, 2.95, -1.5, '#F2E6D2')
  caja(L, 0.5, 0.05, 0.3, 0.45, 0.95, -0.9, '#7A4E36'); caja(L, 0.05, 0.8, 0.05, 0.25, 0.55, -0.78, '#7A4E36'); caja(L, 0.05, 0.8, 0.05, 0.65, 0.55, -0.78, '#7A4E36')
  caja(E, 0.6, 0.3, 0.03, 0, 2.6, -2.97, '#FFE2B8', 1.2)
  estatico(L, E)
  const llaves = new THREE.Group(); llaves.position.set(0.45, 0.99, -0.9)
  const oro = new THREE.MeshLambertMaterial({ color: '#E8B64A', emissive: '#6B4A10' })
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 16), oro); aro.rotation.x = Math.PI / 2; llaves.add(aro)
  for (const [a, l] of [[0.3, 0.12], [-0.5, 0.1]]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.008, l), oro); k.position.set(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09); k.rotation.y = a; llaves.add(k) }
  scene.add(llaves)
  const bis = new THREE.Group(); bis.position.set(-0.75, 0.15, 0.03); scene.add(bis)
  const hoja = new THREE.Group(); hoja.position.x = 0.75; bis.add(hoja)
  const lam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.78, 0.08), toon('#2F5E4E')); lam.position.y = 1.39; lam.castShadow = true; hoja.add(lam)
  for (const [px, py] of [[-0.36, 0.7], [0.36, 0.7], [-0.36, 1.95], [0.36, 1.95]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.03), toon('#3C7260')); p.position.set(px, py, 0.05); hoja.add(p) }
  const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshLambertMaterial({ color: '#E0B050', emissive: '#4A3208' })); pomo.position.set(0.58, 1.15, 0.09); hoja.add(pomo)
  const placa = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.015), pomo.material); placa.position.set(0.58, 0.98, 0.05); hoja.add(placa)
  if (cl.fiesta) {
    const corona = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 8, 24), toon('#2F7A4C')); corona.position.set(0, 1.95, 0.12); hoja.add(corona)
    corona.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 24), contorno(0.012)))
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), plano(i % 2 ? '#FFD27A' : '#D2453A', { toneMapped: false })); b.position.set(Math.cos(a) * 0.2, 1.95 + Math.sin(a) * 0.2, 0.18); hoja.add(b) }
    const lazo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), toon('#D2453A')); lazo.scale.set(1.6, 0.8, 0.6); lazo.position.set(0, 1.74, 0.16); hoja.add(lazo)
  }
  R.puerta = bis
  const encendido = cl.luz !== 'dia'
  const farol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.26, 6), encendido ? plano('#FFC68A', { toneMapped: false }) : toon('#E8E0D0')); if (encendido) farol.material.color = new THREE.Color('#FFC68A').multiplyScalar(2.2); farol.position.set(0, 3.26, 0.32); scene.add(farol)
  const tapa = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 6), toon('#20242E')); tapa.position.set(0, 3.45, 0.32); scene.add(tapa)
  if (encendido) { const g1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo('#FFC68A'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 })); g1.position.copy(farol.position); g1.scale.set(1.3, 1.3, 1); scene.add(g1) }
  const num = lienzo(256, 256); num.x.fillStyle = '#FFFFFF'; redondo(num.x, 8, 8, 240, 240, 26); num.x.fill(); num.x.strokeStyle = '#2C57A8'; num.x.lineWidth = 12; redondo(num.x, 24, 24, 208, 208, 16); num.x.stroke()
  num.x.fillStyle = '#2C57A8'; num.x.font = ARCH(800, 150); num.x.textAlign = 'center'; num.x.textBaseline = 'middle'; num.x.fillText('12', 128, 138); num.t.needsUpdate = true
  const pn = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshLambertMaterial({ map: num.t })); pn.position.set(1.2, 2.35, 0.03); scene.add(pn)
  const tel = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.34, 0.05, 2, 0.02), new THREE.MeshLambertMaterial({ color: '#9AA3B2' })); tel.position.set(1.2, 1.45, 0.04); scene.add(tel)
}

function farola(cl) {
  const { scene } = R, L = [], x = 2.7, z = 2.0, encendida = cl.luz !== 'dia'
  tubo(L, V(x, 0, z), V(x, 3.7, z), 0.075, '#20242E', 10); tubo(L, V(x, 0, z), V(x, 0.55, z), 0.17, '#20242E', 10); tubo(L, V(x, 3.6, z), V(x, 3.75, z), 0.13, '#20242E', 10)
  caja(L, 0.5, 0.09, 0.5, x, 4.3, z, '#20242E'); caja(L, 0.44, 0.07, 0.44, x, 4.38, z, K.nieve)
  estatico(L)
  const lint = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.5, 6), encendida ? new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFC68A').multiplyScalar(cl.luz === 'noche' ? 2.4 : 1.6), toneMapped: false }) : toon('#E8EEF2')); lint.position.set(x, 4.02, z); scene.add(lint)
  if (!encendida) return
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo('#FFC68A'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: cl.luz === 'noche' ? 0.7 : 0.4 })); gl.position.set(x, 4.0, z); gl.scale.set(2.4, 2.4, 1); scene.add(gl)
  if (cl.luz !== 'noche') return
  const cono = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.9, 40, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { k: { value: new THREE.Color('#FFC68A') } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 k; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(vN, vV)), 1.5); float a = smoothstep(0.0, 1.0, vY) * 0.055 * f; gl_FragColor = vec4(k * a, a); }',
  }))
  cono.position.set(x - 0.35, 2.05, z - 0.1); cono.rotation.z = -0.1; scene.add(cono)
}

// Guirnaldas cruzando la calle (en fiestas) y la de la fachada, de la que cuelgan las notas
function guirnaldas(cl) {
  const { scene } = R, L = []
  const cadena = (a, b, baja, n) => { const out = []; for (let i = 0; i <= n; i++) { const k = i / n; const p = vmix(a, b, k); p.y -= Math.sin(k * Math.PI) * baja; out.push(p) } return out }
  const estrellas = []
  if (cl.fiesta) for (const x of [-16, -10, -4, 2, 8, 14, 20]) {
    const ps = cadena(V(x, 6.3, 0.2), V(x + 1.2, 6.7, 8.0), 0.9, 40)
    for (let i = 0; i < ps.length - 1; i++) tubo(L, ps[i], ps[i + 1], 0.01, '#1B1F2A', 4)
    ps.forEach((p, i) => { if (i % 2 === 0 && i > 0 && i < ps.length - 1) R.bombillas.push([p.clone().add(V(0, -0.06, 0)), i % 3]) })
    estrellas.push(ps[20].clone().add(V(0, -0.35, 0)))
  }
  const f = cadena(V(-3.4, 4.7, 1.0), V(3.4, 4.7, 1.0), 0.35, 34)
  for (let i = 0; i < f.length - 1; i++) tubo(L, f[i], f[i + 1], 0.01, '#1B1F2A', 4)
  f.forEach((p, i) => { if (i % 2 === 1) R.bombillas.push([p.clone().add(V(0, -0.05, 0.02)), i % 3]) })
  R.cadenaNotas = f
  estatico(L)
  const k = cl.luz === 'noche' ? 1 : cl.luz === 'dia' ? 0.45 : 0.75
  const COL = [new THREE.Color('#FFD08A').multiplyScalar(2.6 * k), new THREE.Color('#FFB35C').multiplyScalar(2.4 * k), new THREE.Color('#FFF1D6').multiplyScalar(2.2 * k)]
  if (!cl.fiesta) COL.splice(0, 3, new THREE.Color('#F0A979').multiplyScalar(1.8 * k), new THREE.Color('#F6F0E6').multiplyScalar(1.8 * k), new THREE.Color('#FFC46B').multiplyScalar(1.8 * k))
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), R.bombillas.length)
  const m = new THREE.Matrix4(); R.bombillas.forEach(([p, c], i) => { m.makeTranslation(p.x, p.y, p.z); inst.setMatrixAt(i, m); inst.setColorAt(i, COL[c]) })
  scene.add(inst)
  const forma = new THREE.Shape(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 0.13 : 0.3, a = i / 10 * Math.PI * 2 + Math.PI / 2; forma[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr) }
  const ge = new THREE.ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: false }); ge.translate(0, 0, -0.025)
  const me = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD27A').multiplyScalar(2.2 * k), toneMapped: false })
  R.estrellas = estrellas.map(p => { const s = new THREE.Mesh(ge, me); s.position.copy(p); s.rotation.y = Math.PI / 2; scene.add(s); return s })
}

function coche(color, x, z, nieve) {
  const g = new THREE.Group()
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(3.9, 0.7, 1.75, 3, 0.2), toon(color)); cuerpo.position.y = 0.62; g.add(cuerpo)
  const cab = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.62, 1.6, 3, 0.18), toon(color)); cab.position.set(-0.2, 1.2, 0); g.add(cab)
  const cristal = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.46, 1.64, 2, 0.12), toon('#2A3350')); cristal.position.set(-0.2, 1.22, 0); g.add(cristal)
  for (const [wx, wz] of [[1.25, 0.85], [-1.25, 0.85], [1.25, -0.85], [-1.25, -0.85]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), toon('#1D212B')); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.34, wz); g.add(w) }
  if (nieve) { const techo = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.14, 1.45, 2, 0.06), toon('#F3F7FF')); techo.position.set(-0.2, 1.55, 0); g.add(techo); const capo = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.08, 1.5, 2, 0.04), toon('#F3F7FF')); capo.position.set(1.4, 0.99, 0); g.add(capo) }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } })
  g.position.set(x, 0.02, z); R.scene.add(g); return g
}

function tienda(cl) {
  const ve = lienzo(512, 320), y = ve.x, gr = y.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#FFE2BC'); gr.addColorStop(1, '#F2B27A'); y.fillStyle = gr; y.fillRect(0, 0, 512, 320)
  const rr = azar(12); for (const yy of [90, 180, 270]) { y.fillStyle = 'rgba(90,52,34,.55)'; y.fillRect(20, yy, 472, 10); let xx = 30; while (xx < 470) { const w = 18 + rr() * 34, h = 24 + rr() * 50; y.fillStyle = ['rgba(31,42,72,.55)', 'rgba(210,69,58,.5)', 'rgba(46,139,100,.5)', 'rgba(90,52,34,.5)'][Math.floor(rr() * 4)]; y.fillRect(xx, yy - h, w, h); xx += w + 6 + rr() * 14 } }
  y.fillStyle = 'rgba(255,255,255,.18)'; y.beginPath(); y.moveTo(300, 0); y.lineTo(380, 0); y.lineTo(230, 320); y.lineTo(150, 320); y.fill(); ve.t.needsUpdate = true
  const esc = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: ve.t, color: new THREE.Color(0.25, 0.25, 0.25), toneMapped: false })); esc.position.set(5.4, 1.35, 0.06); R.scene.add(esc)
  const mar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 0.05), toon('#20242E')); mar.position.set(5.4, 1.35, 0.03); R.scene.add(mar)
  const base = cl.luz === 'dia' ? 0.7 : 0.3
  return rotuloMarca(2.8, V(5.4, 2.75, 0.06), { luz: 2.5, extra: k => esc.material.color.setScalar(base + k * 0.6) })
}

export default {
  sets: ['portal'],
  construir(e0, g) {
    const cl = R.clima, noche = cl.luz === 'noche'
    R.diaFuera = cl.luz === 'dia'
    K = {
      nieve: cl.nieve ? '#F3F7FF' : '#DCD3C4', acera: cl.nieve ? '#E3EAF5' : cl.lluvia ? '#8D94A3' : '#C9C2B6', calzada: cl.nieve ? '#D9E1EE' : cl.lluvia ? '#3C4250' : '#5A5F6B',
      encendidas: noche ? 0.42 : cl.luz === 'dia' ? 0 : 0.25, cristal: noche ? '#1C2440' : '#6F8CAB', cortina: noche ? '#1C2440' : '#E6DCCB', farolas: !cl.luz.startsWith('dia'), fiesta: cl.fiesta,
    }
    R.scene.fog = new THREE.FogExp2(noche ? '#182342' : cl.luz === 'dia' ? '#CFE3F2' : cl.luz === 'tarde' ? '#C9A0A0' : '#7A8598', noche ? 0.032 : 0.022)
    cielo(cl.luz); luces(cl); suelo(cl); calle(); portal(cl); farola(cl); guirnaldas(cl)
    coche(cl.luz === 'dia' ? '#3D6FB6' : '#A8443A', -8.6, 5.0, cl.nieve)
    if (cl.nieve) caida('nieve', 4200); if (cl.lluvia) caida('lluvia', 3000, [-10, 10, 0, 14, -1, 10])
    R.polvoPuerta = polvo(V(0, 2.95, 0.15), 1.5, 160, cl.nieve ? '#F4F7FF' : '#D9D2C6')
    const rotulo = tienda(cl)
    return {
      paco: { p: V(0.35, 0.15, 1.2), ry: 0 },
      otro: { p: V(1.55, 0.15, 1.75), ry: -0.75, entra: V(4.6, 0.15, 2.3) },
      torre: { p: V(-0.9, 0, 3.6), alto: 5.2 },
      notas: { puntos: [11, 17, 23].map(i => R.cadenaNotas[i].clone().add(V(0, -0.04, 0.03))), cuelga: true },
      rotulo,
      limites: { x: [-30, 30], y: [0.3, 14], z: [-2, 7.9] },
      vista: { fin: [V(2.6, 7.6, 7.7), V(3.0, 2.0, -0.5)] },
      // El portal: la puerta se cierra de golpe nada más salir Paco (si la historia empieza con un golpe)
      eventos(tipo, e, d, ev) { if (tipo === 'inicio' && (e.efecto === 'golpe' || e.quien?.grita)) { ev.portazo = Math.min(1.9, d * 0.34); ev.grito = ev.portazo + 0.35; ev.reacciona = ev.portazo + 0.25 } },
      tomas(tipo, e, d, ev, h) {
        if (tipo !== 'inicio' || !ev.portazo) return null
        const t1 = ev.portazo - 0.12
        h.toma(t1, k => { const kk = easeIO(k); return { p: vmix(V(-2.4, 8.6, 7.4), V(1.5, 1.6, 5.4), kk), t: vmix(V(0.6, 4.4, 1.2), V(0.1, 1.5, 0.6), kk), fov: mix(52, 40, kk) } })
        h.toma(1.05, k => ({ p: vmix(V(-1.9, 0.55, 2.4), V(-1.75, 0.6, 2.2), k), t: V(0.1, 1.6, 0.1), fov: 46 }))
        h.toma(d - t1 - 1.05, k => { const c = h.P(); return { p: c.clone().add(V(0.3 - k * 0.15, 0.1, 3.3 - ease(k) * 0.35)), t: c.clone().add(V(0.14, 0.12, 0)), fov: 36 } })
        return h.lista
      },
      colocar(c, o) {
        if (c.tipo !== 'inicio' || !c.ev.portazo) return
        const { l, ev } = c, base = V(0.35, 0.15, 1.2), sale = clamp(l / Math.max(0.5, ev.portazo - 0.35))
        o.pos = vmix(V(0.05, 0.15, -1.1), base, easeIO(sale))
        if (sale < 1) { o.paso = l * 9; o.pose = 'normal'; o.expr = 'contento' }
        if (l < ev.portazo + 0.25) { o.pose = 'normal'; o.expr = l > ev.portazo ? 'sorpresa' : 'contento' }
        o.ry = sale < 1 ? 0 : -0.5 * ease((l - ev.portazo) / 0.3) + 0.5 * ease((l - ev.portazo - 0.6) / 0.5)
        if (l > ev.portazo) o.cabezaX = -0.15 * ease((l - ev.portazo) / 0.3)
      },
      animar(c) {
        const E = c.E, e0 = R.planes[0].ev.portazo ?? -1
        let ang = 0
        if (e0 > 0) { const lt = c.t - E[0].ini; ang = lt < e0 - 0.2 ? 1.35 : lt < e0 ? mix(1.35, 0, easeIO((lt - (e0 - 0.2)) / 0.2)) : Math.sin((lt - e0) * 30) * 0.05 * Math.exp(-(lt - e0) * 7) }
        R.puerta.rotation.y = ang; R.pasillo.intensity = clamp(ang / 1.35) * 4
        R.polvoPuerta.uniforms.uTau.value = e0 > 0 ? c.t - E[0].ini - e0 : -1
        R.estrellas?.forEach((s, j) => s.rotation.y = Math.PI / 2 + Math.sin(c.t * 0.8 + j) * 0.5)
      },
      sonidos(tipo, e, ev, suena, golpe) { if (tipo === 'inicio' && ev.portazo) { suena(ev.portazo, 'golpe', 1.1); golpe(ev.portazo) } },
    }
  },
}
