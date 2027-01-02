// Objetos que salen en cualquier mundo: el presupuesto, el móvil, el bocadillo del grito, la torre de precios y las notas.
import { THREE, RoundedBoxGeometry, R, V, clamp, back, lienzo, redondo, partir, ARCH, GEIST, MONO, miles, toon, plano, contorno, cartel, tarjeta, chequeo, LINEA, ajusta } from './nucleo.js'

export function factura(e) {
  const l = lienzo(512, 760), g = new THREE.Group()
  const m = new THREE.MeshLambertMaterial({ map: l.t, emissive: '#FFFFFF', emissiveMap: l.t, emissiveIntensity: 0.32, transparent: true, side: THREE.DoubleSide })
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.68), m))
  const dibuja = v => {
    const x = l.x; x.clearRect(0, 0, 512, 760)
    x.fillStyle = '#FFFDF8'; x.beginPath(); x.moveTo(0, 24); x.quadraticCurveTo(0, 0, 24, 0); x.lineTo(488, 0); x.quadraticCurveTo(512, 0, 512, 24); x.lineTo(512, 730)
    for (let i = 0; i < 16; i++) { x.lineTo(512 - i * 32 - 16, 760); x.lineTo(512 - (i + 1) * 32, 730) } x.closePath(); x.fill()
    x.fillStyle = '#8a7f6e'; x.font = MONO(30); x.fillText(String(e.titulo || 'PRESUPUESTO').toUpperCase(), 40, 70)
    x.fillStyle = '#E6DCCB'; for (let i = 0; i < 4; i++) { x.fillRect(40, 130 + i * 92, [300, 250, 330, 210][i], 22); x.fillRect(380, 130 + i * 92, 92, 22); x.fillRect(40, 178 + i * 92, 432, 3) }
    x.fillStyle = '#1F2A48'; x.font = GEIST(800, 40); x.fillText('TOTAL', 40, 560)
    ajusta(x, miles(e.cifra || 0), 440, 124); x.textAlign = 'right'; x.fillText(miles(v), 480, 690); x.textAlign = 'left'
    l.t.needsUpdate = true
  }
  g.userData = { dibuja, ultimo: -1 }
  R.scene.add(g); g.visible = false
  return g
}

export function movil() {
  const g = new THREE.Group(), l = lienzo(256, 512)
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.17, 0.014, 2, 0.01), toon('#1D212B')))
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.152), new THREE.MeshBasicMaterial({ map: l.t, toneMapped: false, color: new THREE.Color(1.05, 1.05, 1.05) })); pant.position.z = 0.0075; g.add(pant)
  const x = l.x, busca = R.busqueda || 'precio urgente'
  x.fillStyle = '#F6F0E6'; x.fillRect(0, 0, 256, 512)
  x.fillStyle = '#FFFFFF'; redondo(x, 16, 30, 224, 46, 23); x.fill(); x.fillStyle = '#1F2A48'; ajusta(x, busca, 190, 22, GEIST, 600); x.fillText(busca, 34, 60)
  for (let i = 0; i < 3; i++) { x.fillStyle = '#FFFFFF'; redondo(x, 16, 96 + i * 120, 224, 104, 16); x.fill(); x.fillStyle = '#1F2A48'; x.font = GEIST(700, 22); x.fillText(R.resultado || 'Servicio 24 h', 30, 130 + i * 120); x.fillStyle = '#8a7f6e'; x.font = GEIST(500, 18); x.fillText('Abierto ahora', 30, 158 + i * 120); x.fillStyle = '#2E8B64'; redondo(x, 168, 136 + i * 120, 56, 40, 20); x.fill() }
  l.t.needsUpdate = true
  g.scale.setScalar(1.35); g.visible = false; R.scene.add(g); return g
}

export function bocadillo(txt) {
  const l = lienzo(512, 360), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: l.t, depthTest: false, transparent: true }))
  s.renderOrder = 10; s.visible = false; R.scene.add(s)
  const x = l.x; x.lineJoin = 'round'
  x.beginPath(); x.ellipse(256, 160, 220, 130, 0, 0, Math.PI * 2); x.moveTo(150, 250); x.lineTo(110, 345); x.lineTo(215, 270)
  x.fillStyle = '#FFFFFF'; x.fill(); x.lineWidth = 16; x.strokeStyle = LINEA; x.stroke()
  x.beginPath(); x.ellipse(256, 160, 212, 122, 0, 0, Math.PI * 2); x.fillStyle = '#FFFFFF'; x.fill()
  x.fillStyle = '#D2453A'; const s0 = ajusta(x, txt, 380, 150, ARCH, 900); x.font = ARCH(900, s0); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 172); l.t.needsUpdate = true
  return s
}

// La torre de precios: la franja de lo normal crece, la cifra rueda y el cartel rojo de lo que le pidieron baja hasta su altura
export function torre(tb, ancla) {
  const g = new THREE.Group(), alto = ancla.alto ?? 5.2, esc = ancla.escala ?? 1
  const max = tb.max ?? Math.max(tb.hi, tb.tuyo || 0) * 1.15, Y = v => 0.25 + clamp(v / max) * alto
  g.position.copy(ancla.p); g.rotation.y = ancla.ry || 0
  const columna = new THREE.Mesh(new RoundedBoxGeometry(0.42, Y(max) + 0.1, 0.42, 2, 0.06), toon('#1F2A48')); columna.position.y = (Y(max) + 0.1) / 2; columna.add(new THREE.Mesh(columna.geometry, contorno(0.014))); columna.castShadow = true; g.add(columna)
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.2, 0.9, 2, 0.06), toon('#1F2A48')); base.position.y = 0.1; base.add(new THREE.Mesh(base.geometry, contorno(0.014))); g.add(base)
  for (let i = 1; i <= 10; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.02), plano('#F6F0E6')); m.position.set(-0.1, Y(max * i / 10), 0.215); g.add(m) }
  const franja = new THREE.Mesh(new RoundedBoxGeometry(0.56, 1, 0.56, 2, 0.05), toon('#F0A979', { emissive: '#F0A979', emissiveIntensity: 0.45 })); franja.add(new THREE.Mesh(franja.geometry, contorno(0.014))); franja.castShadow = true; g.add(franja)
  const normal = new THREE.Group(); normal.position.set(0, Y(tb.valor), 0.05); g.add(normal)
  const cn = cartel(0.95 * esc, 0.62 * esc, (x, v) => { tarjeta(x, 512, 331, '#F6F0E6', 36); x.fillStyle = '#1F2A48'; x.font = GEIST(700, 40); x.fillText('Lo normal', 36, 64); ajusta(x, miles(tb.valor), 440, 150); x.fillText(miles(v), 30, 210); x.fillStyle = '#8a7f6e'; x.font = GEIST(600, 32); x.fillText(String(tb.pie || ''), 36, 290) })
  cn.position.set(0.62 * esc, 0, 0.27); normal.add(cn)
  let tuyo = null
  if (tb.tuyo) {
    tuyo = new THREE.Group(); g.add(tuyo)
    const anillo = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.12, 0.52, 2, 0.03), toon('#D2453A')); anillo.add(new THREE.Mesh(anillo.geometry, contorno(0.012))); tuyo.add(anillo)
    const c2 = cartel(0.95 * esc, 0.62 * esc, (x, v) => { tarjeta(x, 512, 331, '#D2453A', 36); x.fillStyle = '#FFFFFF'; x.font = GEIST(700, 40); x.fillText('Le pidieron', 36, 64); ajusta(x, miles(tb.tuyo), 440, 150); x.fillText(miles(v), 30, 210); x.font = GEIST(600, 32); x.globalAlpha = .85; x.fillText(`${(tb.tuyo / tb.valor).toFixed(1).replace('.', ',')} veces lo normal`, 36, 290); x.globalAlpha = 1 })
    c2.position.set(-0.62 * esc, 0, 0.3); tuyo.add(c2); tuyo.userData.c = c2
  }
  const arriba = cartel(0.5, 0.25, k => { tarjeta(k, 512, 256, '#F6F0E6', 60); k.fillStyle = '#1F2A48'; ajusta(k, miles(max), 440, 140); k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(miles(max), 256, 134); k.textAlign = 'left'; k.textBaseline = 'alphabetic' }); arriba.position.set(0, Y(max) + 0.34, 0.23); g.add(arriba)
  R.scene.add(g); g.visible = false
  return { g, franja, normal, cn, tuyo, carteles: [arriba], Y, tb, X0: ancla.p.x, Z0: ancla.p.z, base: ancla.p.y }
}

// Notas: colgadas de un hilo (cuelga) o clavadas en una pared o un tablón
export function notas(lista, ancla) {
  return lista.slice(0, 3).map((txt, i) => {
    const l = lienzo(512, 340), x = l.x
    x.fillStyle = ancla.papel || '#FFFDF8'; redondo(x, 0, 0, 512, 340, 30); x.fill()
    chequeo(x, 30, 34, 86)
    x.fillStyle = '#1F2A48'; x.font = ARCH(800, 46); partir(x, txt, 440).slice(0, 4).forEach((s, j) => x.fillText(s, 34, 178 + j * 50)); l.t.needsUpdate = true
    const g = new THREE.Group(), p = ancla.puntos[i]; g.position.copy(p); g.rotation.y = ancla.ry || 0
    const esc = ancla.escala ?? 1
    if (ancla.cuelga) { const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.36, 4), plano('#1B1F2A')); hilo.position.y = -0.18; g.add(hilo) }
    else { const chin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), toon('#D2453A')); chin.position.set(0, -0.08, 0.03); g.add(chin) }
    const c = new THREE.Mesh(new THREE.PlaneGeometry(1.05 * esc, 0.7 * esc), new THREE.MeshLambertMaterial({ map: l.t, emissive: '#FFFFFF', emissiveMap: l.t, emissiveIntensity: R.diaFuera ? 0.18 : 0.5, transparent: true, side: THREE.DoubleSide }))
    c.position.y = ancla.cuelga ? -0.71 : -0.35 * esc; g.add(c)
    R.scene.add(g); g.visible = false
    return { g, c, centro: () => c.getWorldPosition(new THREE.Vector3()) }
  })
}

// Un sello que se estampa (veredicto, +95 %…): un círculo o un rectángulo con el texto
export function sello(texto, color, o = {}) {
  const l = lienzo(512, o.redondo ? 512 : 256), x = l.x, w = 512, h = o.redondo ? 512 : 256
  if (o.redondo) { x.fillStyle = color; x.beginPath(); x.arc(256, 256, 240, 0, Math.PI * 2); x.fill(); x.strokeStyle = LINEA; x.lineWidth = 18; x.stroke(); x.fillStyle = '#FFFFFF'; const s = ajusta(x, texto, 380, 150, ARCH, 900); x.font = ARCH(900, s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, o.sub ? 230 : 262); if (o.sub) { x.font = GEIST(700, 56); x.fillText(o.sub, 256, 340) } }
  else { x.strokeStyle = color; x.lineWidth = 26; redondo(x, 20, 20, w - 40, h - 40, 40); x.stroke(); x.fillStyle = color; const s = ajusta(x, texto, 420, 150, ARCH, 900); x.font = ARCH(900, s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, 136) }
  l.t.needsUpdate = true
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.ancho || 1.2, (o.ancho || 1.2) * h / w), new THREE.MeshBasicMaterial({ map: l.t, transparent: true, toneMapped: false, depthWrite: false }))
  m.renderOrder = 5; m.visible = false; R.scene.add(m); return m
}

// El rótulo de preciopagado.es (letrero, pantalla o caja de luz): se enciende en el cierre
export function rotuloMarca(ancho, pos, o = {}) {
  const s = lienzo(1024, 256), x = s.x
  x.fillStyle = o.fondo || '#1F2A48'; redondo(x, 0, 0, 1024, 256, 40); x.fill()
  chequeo(x, 60, 58, 140, '#F0A979', '#1F2A48')
  x.fillStyle = '#F6F0E6'; const fs = ajusta(x, 'preciopagado.es', 740, 104); x.font = ARCH(800, fs); x.textBaseline = 'middle'; x.fillText('preciopagado.es', 236, 134); s.t.needsUpdate = true
  const m = new THREE.MeshBasicMaterial({ map: s.t, toneMapped: false, color: new THREE.Color(0.18, 0.18, 0.2) })
  const g = new THREE.Group(); g.position.copy(pos); if (o.ry) g.rotation.y = o.ry
  const r = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho / 4), m); r.position.z = 0.06; g.add(r)
  if (o.marco !== false) { const caj = new THREE.Mesh(new THREE.BoxGeometry(ancho * 1.05, ancho / 4 * 1.17, 0.1), toon(o.marco || '#20242E')); g.add(caj) }
  R.scene.add(g)
  const normal = V(Math.sin(o.ry || 0), 0, Math.cos(o.ry || 0))
  const luz = o.luz ? new THREE.PointLight('#FFD2A0', 0, 5, 1.5) : null
  if (luz) { luz.position.copy(pos).addScaledVector(normal, 0.8); R.scene.add(luz) }
  return { p: pos.clone().addScaledVector(normal, 0.06), ancho, normal, g, encender: k => { m.color.setScalar(0.16 + k * 1.05); if (luz) luz.intensity = k * (o.luz || 2.5); o.extra?.(k) } }
}
