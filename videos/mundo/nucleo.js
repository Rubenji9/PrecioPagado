// Piezas comunes de los mundos 3D: utilidades, materiales, texturas dibujadas, personajes y objetos de las historias.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export { THREE, RoundedBoxGeometry }

export const W = 1080, H = 1920
export const LINEA = '#1A2238', PIEL = '#F3C9A4'
export const ESTILOS = {
  nuestro: { ropa: '#F0A979', pantalon: '#33406B', pelo: '#2B2F4A', logo: true, mechon: true, cabeza: 150 },
  cerrajero: { ropa: '#7D8597', pantalon: '#3D4456', pelo: '#5B3B2A', gorra: '#2E8B64', cabeza: 125 },
  mecanico: { ropa: '#3D6FB6', pantalon: '#2F5A97', pelo: '#2A2A2A', gorra: '#D9503C', cabeza: 125 },
  tecnico: { ropa: '#2E8B64', pantalon: '#3D4456', pelo: '#6B4A2F', cabeza: 125 },
  repartidor: { ropa: '#D9503C', pantalon: '#33406B', pelo: '#2A2A2A', gorra: '#F6F0E6', cabeza: 125 },
  pintor: { ropa: '#F6F0E6', pantalon: '#F6F0E6', pelo: '#3A2A20', gorra: '#F0C46A', cabeza: 125 },
  vet: { ropa: '#7FC49A', pantalon: '#5FA97C', pelo: '#6B4A2F', cabeza: 125, bata: '#FFFFFF' },
  bata: { ropa: '#7FB2E5', pantalon: '#7FB2E5', pelo: '#3A2A20', cabeza: 125, bata: '#FFFFFF' },
}
// Lo que lleva cada profesional en la mano
const HERRAMIENTA = { cerrajero: 'maletin', tecnico: 'caja', mecanico: 'llave', pintor: 'rodillo', repartidor: 'paquete', vet: 'carpeta', bata: 'carpeta' }

// Estado compartido del mundo que se está pintando
export const R = {}

// ---------- utilidades ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const ease = x => 1 - Math.pow(1 - clamp(x), 3)
export const easeIO = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }
export const back = x => { x = clamp(x); const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
export const mix = (a, b, k) => a + (b - a) * k
export const V = (x, y, z) => new THREE.Vector3(x, y, z)
export const vmix = (a, b, k) => a.clone().lerp(b, k)
export const RAD = Math.PI / 180
export function azar(semilla) { let s = (semilla * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
export const miles = v => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`
export const rebote = (x, f = 26, a = 0.06, d = 6) => x > 0 ? Math.sin(x * f) * a * Math.exp(-x * d) : 0

// ---------- materiales ----------
const escalon = v => { const t = new THREE.DataTexture(new Uint8Array(v), v.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t }
export const grad = escalon([105, 185, 255]), gradSuave = escalon([165, 212, 255])
const cache = {}
export const piel = color => cache['p' + color] ||= new THREE.MeshToonMaterial({ color, gradientMap: gradSuave })
export const toon = (color, o = {}) => cache['t' + color + JSON.stringify(o)] ||= new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o })
export const plano = (color, o = {}) => cache['b' + color + JSON.stringify(o)] ||= new THREE.MeshBasicMaterial({ color, ...o })
export const lambert = (color, o = {}) => cache['l' + color + JSON.stringify(o)] ||= new THREE.MeshLambertMaterial({ color, ...o })
export const luzMat = (color, k = 2.2) => cache['e' + color + k] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false })
// Contorno de «recortable»: la misma pieza un poco más gorda, vista por dentro y en el azul de la línea
export function contorno(w) {
  return cache['c' + w] ||= (() => {
    const m = new THREE.MeshBasicMaterial({ color: LINEA, side: THREE.BackSide })
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${w.toFixed(4)};`) }
    m.customProgramCacheKey = () => 'contorno' + w
    return m
  })()
}
// Pieza con contorno (para lo que tiene que parecer dibujo: personajes y objetos protagonistas)
export function pieza(padre, geo, color, pos, o = {}) {
  const m = new THREE.Mesh(geo, o.mat || (color === PIEL ? piel(color) : toon(color)))
  if (pos) m.position.copy(pos)
  m.castShadow = o.sombra !== false; m.receiveShadow = !!o.recibe
  padre.add(m); if (o.linea !== false) m.add(new THREE.Mesh(geo, contorno(o.w || 0.011)))
  return m
}
const col = new THREE.Color()
// Geometrías estáticas: cada pieza lleva su color en los vértices y al final se juntan todas en una sola malla
export function pintada(geo, color, k = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n * 3)
  col.set(color); for (let i = 0; i < n; i++) { a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
  return g
}
export function caja(L, w, h, d, x, y, z, color, k = 1) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); L.push(pintada(g, color, k)) }
export function cajaR(L, w, h, d, x, y, z, color, r = 0.04) { const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)); g.translate(x, y, z); L.push(pintada(g, color)) }
export function cilindro(L, r, h, x, y, z, color, lados = 16, rx = 0, rz = 0) { const g = new THREE.CylinderGeometry(r, r, h, lados); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); L.push(pintada(g, color)) }
export function esfera(L, r, x, y, z, color, sx = 1, sy = 1, sz = 1) { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx, sy, sz); g.translate(x, y, z); L.push(pintada(g, color)) }
export function tubo(L, a, b, r, color, lados = 6) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), lados)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  L.push(pintada(g, color))
}
export function juntar(L, mat, sombra = true) { if (!L.length) return new THREE.Group(); const m = new THREE.Mesh(mergeGeometries(L), mat); m.receiveShadow = sombra; m.castShadow = false; return m }
// Añade al mundo lo estático (una malla iluminada y otra que brilla)
export function estatico(L, E = []) { if (L.length) R.scene.add(juntar(L, new THREE.MeshLambertMaterial({ vertexColors: true }))); if (E.length) R.scene.add(juntar(E, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false)) }

// ---------- texturas dibujadas ----------
export function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, x, t } }
export function redondo(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r) }
export function brillo(color) { const { x, t } = lienzo(128, 128); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(.25, color + 'aa'); g.addColorStop(1, color + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); t.needsUpdate = true; return t }
export function partir(x, txt, ancho) { const out = []; let l = ''; for (const w of String(txt).split(/\s+/)) { const p = l ? l + ' ' + w : w; if (x.measureText(p).width > ancho && l) { out.push(l); l = w } else l = p } if (l) out.push(l); return out }
export const ARCH = (peso, px) => `${peso} ${px}px Archivo, Geist, sans-serif`
export const GEIST = (peso, px) => `${peso} ${px}px Geist, sans-serif`
export const MONO = px => `600 ${px}px ui-monospace, "DejaVu Sans Mono", monospace`
// El texto más grande que cabe en un ancho
export function ajusta(x, txt, ancho, max, fuente = ARCH, peso = 800) { let s = max; do { x.font = fuente(peso, s); s -= 2 } while (x.measureText(txt).width > ancho && s > 12); return s + 2 }
// Un cartel plano con su lienzo: pinta(x, v) dibuja; pintaCartel(m, v) solo repinta si cambia v
export function cartel(ancho, alto, pinta, o = {}) {
  const l = lienzo(o.px || 512, Math.round((o.px || 512) * alto / ancho))
  const mat = o.brilla ? new THREE.MeshBasicMaterial({ map: l.t, toneMapped: false, transparent: true, color: new THREE.Color(1, 1, 1).multiplyScalar(o.brilla) })
    : new THREE.MeshLambertMaterial({ map: l.t, emissive: '#FFFFFF', emissiveMap: l.t, emissiveIntensity: o.luz ?? (R.diaFuera ? 0.18 : 0.45), transparent: true, side: o.doble ? THREE.DoubleSide : THREE.FrontSide })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat); m.userData = { l, pinta, ultimo: undefined }
  return m
}
export function pintaCartel(m, v) { const u = m.userData, r = v == null ? null : typeof v === 'number' ? Math.round(v) : v; if (u.ultimo === r) return; u.ultimo = r; const l = u.l; l.x.clearRect(0, 0, l.c.width, l.c.height); u.pinta(l.x, v, l.c.width, l.c.height); l.t.needsUpdate = true }
export const tarjeta = (x, w, h, fondo, r) => { x.fillStyle = fondo; redondo(x, 0, 0, w, h, r); x.fill() }
export function chequeo(x, X, Y, s, fondo = '#F0A979', raya = '#1F2A48') { x.fillStyle = fondo; redondo(x, X, Y, s, s, s * 0.28); x.fill(); x.strokeStyle = raya; x.lineWidth = s * 0.14; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(X + s * 0.26, Y + s * 0.52); x.lineTo(X + s * 0.45, Y + s * 0.7); x.lineTo(X + s * 0.76, Y + s * 0.3); x.stroke() }

// ---------- cielo y tiempo ----------
export const CIELOS = {
  noche: ['#0B1230', '#25305A', '#4A3F66'], dia: ['#5FA8E0', '#A8D8F2', '#F6E7CF'], tarde: ['#3C3F7A', '#C9728A', '#F6B27A'], lluvia: ['#2B3447', '#59667E', '#8793A6'],
}
export function cielo(tipo) {
  const [a, b, c] = CIELOS[tipo] || CIELOS.noche
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, c: { value: new THREE.Color(c) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 a, b, c; varying vec3 vP; void main(){ float h = vP.y; vec3 k = mix(c, b, smoothstep(-0.02, 0.22, h)); k = mix(k, a, smoothstep(0.22, 0.85, h)); gl_FragColor = vec4(k, 1.0); }',
  })
  const cup = new THREE.Mesh(new THREE.SphereGeometry(160, 32, 16), m); cup.renderOrder = -10; R.scene.add(cup)
  if (tipo === 'noche') {
    const r = azar(7), n = 700, p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const th = r() * Math.PI * 2, y = 0.12 + r() * 0.88, q = Math.sqrt(1 - y * y); p.set([Math.cos(th) * q * 150, y * 150, Math.sin(th) * q * 150], i * 3) }
    const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.BufferAttribute(p, 3))
    R.scene.add(new THREE.Points(gs, new THREE.PointsMaterial({ color: '#E8EEFF', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })))
    const luna = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo('#FFF6E0'), fog: false, toneMapped: false, color: new THREE.Color(1.6, 1.55, 1.4), depthWrite: false }))
    luna.position.set(-40, 70, -110); luna.scale.set(16, 16, 1); R.scene.add(luna)
    const disco = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.3), fog: false, toneMapped: false }))
    disco.position.copy(luna.position); disco.lookAt(0, 0, 0); R.scene.add(disco)
  }
  if (tipo === 'dia') {
    const sol = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo('#FFF3D0'), fog: false, toneMapped: false, color: new THREE.Color(2, 1.9, 1.6), depthWrite: false }))
    sol.position.set(50, 80, -100); sol.scale.set(30, 30, 1); R.scene.add(sol)
    const r = azar(4); for (let i = 0; i < 9; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(3 + r() * 3, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF', fog: false, transparent: true, opacity: 0.85 })); s.position.set(k * 4 - 8, r() * 2, r() * 2); s.scale.y = 0.6; g.add(s) } const a = -1.2 + i * 0.55; g.position.set(Math.sin(a) * 120, 45 + r() * 30, -Math.cos(a) * 120); g.lookAt(0, 50, 0); R.scene.add(g) }
  }
}

// Partículas que caen según t (en el propio shader): nieve, lluvia o confeti
export function caida(tipo, n, caja = [-14, 14, 0, 16, -1, 12]) {
  const p = new Float32Array(n * 3), s = new Float32Array(n * 4), r = azar(tipo === 'lluvia' ? 31 : 21), [x0, x1, y0, y1, z0, z1] = caja
  for (let i = 0; i < n; i++) { p.set([mix(x0, x1, r()), mix(y0, y1, r()), mix(z0, z1, r())], i * 3); s.set([r(), r(), r(), r()], i * 4) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('semilla', new THREE.BufferAttribute(s, 4))
  const alto = (y1 - y0).toFixed(2), vel = tipo === 'lluvia' ? '9.0 + semilla.x * 4.0' : tipo === 'confeti' ? '1.4 + semilla.x * 1.2' : '0.45 + semilla.x * 0.65'
  const tam = tipo === 'lluvia' ? '0.05' : tipo === 'confeti' ? '0.07 + semilla.w * 0.05' : '0.022 + semilla.w * 0.03'
  const frag = tipo === 'lluvia'
    ? 'vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.08, 0.0, abs(c.x)) * smoothstep(0.5, 0.2, abs(c.y)) * vA * 0.5;'
    : tipo === 'confeti' ? 'vec2 c = gl_PointCoord - 0.5; float a = step(abs(c.x), 0.22 + 0.2 * vG) * step(abs(c.y), 0.45 - 0.2 * vG) * vA;'
    : 'float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * vA * 0.85;'
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uEsc: { value: 1000 }, uOn: { value: 1 }, uCol: { value: new THREE.Color(tipo === 'lluvia' ? '#B9C8E6' : '#F4F8FF') } },
    vertexShader: `attribute vec4 semilla; uniform float uT, uEsc; varying float vA; varying float vG; varying vec3 vC;
      void main(){ vec3 p = position; float vel = ${vel};
        p.y = mod(p.y - uT * vel, ${alto}) + ${y0.toFixed(2)};
        p.x += sin(uT * (0.5 + semilla.y) + semilla.z * 6.283) * ${tipo === 'lluvia' ? '0.0' : '0.35'}; p.z += cos(uT * (0.4 + semilla.y * 0.6) + semilla.w * 6.283) * ${tipo === 'lluvia' ? '0.0' : '0.25'};
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float d = -mv.z; gl_PointSize = (${tam}) * uEsc / max(d, 0.1) * ${tipo === 'lluvia' ? '3.0' : '1.0'};
        vG = abs(sin(uT * (3.0 + semilla.y * 4.0) + semilla.z * 6.283));
        vC = semilla.z < 0.2 ? vec3(1.0, 0.77, 0.42) : semilla.z < 0.4 ? vec3(0.85, 0.31, 0.24) : semilla.z < 0.6 ? vec3(0.5, 0.77, 0.6) : semilla.z < 0.8 ? vec3(0.5, 0.7, 0.9) : vec3(0.96, 0.94, 0.9);
        vA = smoothstep(34.0, 6.0, d) * smoothstep(0.25, 1.2, d); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uOn; varying float vA; varying float vG; varying vec3 vC; void main(){ ${frag} a *= uOn; if (a < 0.01) discard; gl_FragColor = vec4(${tipo === 'confeti' ? 'vC * (0.7 + 0.5 * vG)' : 'uCol'}, a); }`,
  })
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; R.scene.add(pts)
  R.caidas.push(m); return m
}
// Un estallido de polvo (al cerrar una puerta de golpe, al caer algo…): uTau = segundos desde el golpe
export function polvo(centro, ancho, n = 160, color = '#F4F7FF') {
  const q = new Float32Array(n * 3), v = new Float32Array(n * 3), rr = azar(8)
  for (let i = 0; i < n; i++) { q.set([centro.x - ancho / 2 + rr() * ancho, centro.y, centro.z + rr() * 0.1], i * 3); v.set([(rr() - 0.5) * 1.6, rr() * 1.2, 0.6 + rr() * 1.6], i * 3) }
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(q, 3)); gp.setAttribute('vel', new THREE.BufferAttribute(v, 3))
  const c = new THREE.Color(color)
  const mp = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTau: { value: -1 }, uEsc: { value: 1000 }, uC: { value: c } },
    vertexShader: `attribute vec3 vel; uniform float uTau, uEsc; varying float vA; void main(){ float t = max(uTau, 0.0); vec3 p = position + vel * t + vec3(0.0, -2.2, 0.0) * t * t; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 0.05 * uEsc / max(-mv.z, 0.1); vA = uTau < 0.0 ? 0.0 : (1.0 - smoothstep(0.2, 1.1, t)); }`,
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(uC, a); }`,
  })
  const pp = new THREE.Points(gp, mp); pp.frustumCulled = false; R.scene.add(pp); R.polvos.push(mp); return mp
}

// ---------- personajes ----------
function sobre(Rc, yaw, pitch, f = 1) { return V(Rc * f * Math.cos(pitch) * Math.sin(yaw), Rc * f * Math.sin(pitch), Rc * f * Math.cos(pitch) * Math.cos(yaw)) }
export function personaje(st, rol) {
  const Rc = 0.36 * st.cabeza / 150, g = new THREE.Group()
  const cad = new THREE.Group(); cad.position.y = 0.56; g.add(cad)
  const piernas = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.115, 0.02, 0); cad.add(p)
    pieza(p, new THREE.CapsuleGeometry(0.1, 0.3, 4, 12), st.pantalon, V(0, -0.24, 0))
    const z = pieza(p, new THREE.SphereGeometry(0.11, 14, 10), '#2B2F4A', V(0, -0.5, 0.05)); z.scale.set(1, 0.62, 1.45); return p })
  const tor = new THREE.Group(); cad.add(tor)
  const tronco = pieza(tor, new THREE.CapsuleGeometry(0.26, 0.2, 6, 20), st.ropa, V(0, 0.31, 0)); tronco.scale.set(1, 1, 0.84)
  const cadera = pieza(tor, new THREE.SphereGeometry(0.265, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), st.pantalon, V(0, 0.2, 0)); cadera.scale.set(1, 0.75, 0.86)
  if (st.bata) { // bata abierta que baja por debajo de la cintura
    const b = pieza(tor, new THREE.CylinderGeometry(0.275, 0.33, 0.62, 20, 1, true, 0.5, Math.PI * 2 - 1.0), st.bata, V(0, 0.2, 0), { mat: toon(st.bata, { side: THREE.DoubleSide }) }); b.scale.z = 0.86
    const h = pieza(tor, new THREE.SphereGeometry(0.272, 20, 10, 0.5, Math.PI * 2 - 1.0, 0, Math.PI / 2), st.bata, V(0, 0.5, 0), { mat: toon(st.bata, { side: THREE.DoubleSide }) }); h.scale.set(1, 0.5, 0.86)
  }
  if (st.logo) {
    const l = lienzo(128, 128); chequeo(l.x, 4, 4, 120, '#1F2A48', '#F0A979'); l.t.needsUpdate = true
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshToonMaterial({ map: l.t, gradientMap: grad, transparent: true })); lg.position.set(0, 0.42, 0.228); tor.add(lg)
  }
  if (rol === 'cerrajero' || rol === 'mecanico') { const cin = pieza(tor, new THREE.TorusGeometry(0.25, 0.03, 6, 24), '#3D4456', V(0, 0.08, 0), { linea: false }); cin.rotation.x = Math.PI / 2; cin.scale.set(1, 0.84, 1) }
  // Brazos: hombro y codo
  const brazos = [-1, 1].map(s => {
    const h = new THREE.Group(); h.position.set(s * 0.27, 0.55, 0); tor.add(h)
    pieza(h, new THREE.CapsuleGeometry(0.078, 0.2, 4, 12), st.bata || st.ropa, V(0, -0.16, 0))
    const c = new THREE.Group(); c.position.y = -0.33; h.add(c)
    pieza(c, new THREE.CapsuleGeometry(0.072, 0.18, 4, 12), st.bata || st.ropa, V(0, -0.14, 0))
    const mano = pieza(c, new THREE.SphereGeometry(0.09, 14, 10), PIEL, V(0, -0.33, 0))
    return { h, c, mano, s }
  })
  // Cabeza
  const cb = new THREE.Group(); cb.position.y = 0.68 + Rc * 0.86; tor.add(cb)
  const cab = new THREE.Group(); cb.add(cab)
  pieza(cab, new THREE.SphereGeometry(Rc, 36, 24), PIEL, V(0, 0, 0), { w: 0.013 })
  for (const s of [-1, 1]) pieza(cab, new THREE.SphereGeometry(Rc * 0.21, 12, 8), PIEL, V(s * Rc * 0.97, -Rc * 0.05, -Rc * 0.05))
  if (st.gorra) {
    const gr = pieza(cab, new THREE.SphereGeometry(Rc * 1.05, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), st.gorra, V(0, Rc * 0.02, 0), { w: 0.012 }); gr.rotation.x = -0.18
    const vis = pieza(cab, new THREE.CylinderGeometry(Rc * 0.78, Rc * 0.78, 0.03, 24, 1, false, -Math.PI / 2, Math.PI), st.gorra, V(0, Rc * 0.3, Rc * 0.62)); vis.rotation.x = 0.12
  } else {
    const pelo = pieza(cab, new THREE.SphereGeometry(Rc * 1.035, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), st.pelo, V(0, 0, 0), { w: 0.012 }); pelo.rotation.x = -0.42
    if (st.mechon) { const m = pieza(cab, new THREE.SphereGeometry(Rc * 0.3, 14, 10), st.pelo, sobre(Rc, 0.22, 0.78, 0.98)); m.scale.set(1.5, 0.62, 0.9); m.rotation.z = -0.4 }
  }
  // Cara: ojos, cejas, mofletes y bocas (una para cada gesto)
  const cara = new THREE.Group(); cab.add(cara)
  const enCara = (m, yaw, pitch, f = 1.002) => { m.position.copy(sobre(Rc, yaw, pitch, f)); m.lookAt(m.position.clone().multiplyScalar(3)); cara.add(m); return m }
  const ojos = [-1, 1].map(s => { const o = new THREE.Group(); enCara(o, s * 0.34, 0.08, 0.99)
    const n = new THREE.Mesh(new THREE.SphereGeometry(Rc * 0.115, 14, 10), plano(LINEA)); n.scale.set(0.82, 1, 0.45); o.add(n)
    const b = new THREE.Mesh(new THREE.SphereGeometry(Rc * 0.035, 8, 6), plano('#FFFFFF')); b.position.set(-Rc * 0.03, Rc * 0.04, Rc * 0.045); o.add(b); return o })
  const cejas = [-1, 1].map(s => { const c = new THREE.Group(); enCara(c, s * 0.34, 0.33, 1.0)
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(Rc * 0.028, Rc * 0.15, 3, 8), plano(st.pelo)); m.rotation.z = Math.PI / 2; c.add(m); return { c, s } })
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(Rc * 0.11, 20), plano('#F19A8A', { transparent: true, opacity: 0.55 })); enCara(m, s * 0.5, -0.2, 1.004) }
  pieza(cab, new THREE.SphereGeometry(Rc * 0.075, 10, 8), '#EDB48E', sobre(Rc, 0, -0.05, 0.99), { linea: false })
  const bocas = {}
  const bg = new THREE.Group(); enCara(bg, 0, -0.33, 1.003)
  const arco = (r, abierta) => { const gr = new THREE.Group(); if (abierta) { gr.add(new THREE.Mesh(new THREE.CircleGeometry(r, 20, Math.PI, Math.PI), plano('#7A2E3A'))) } const l = new THREE.Mesh(new THREE.TorusGeometry(r, Rc * 0.026, 5, 20, Math.PI), plano(LINEA)); l.rotation.z = Math.PI; gr.add(l); if (abierta) gr.add(new THREE.Mesh(new THREE.BoxGeometry(r * 2, Rc * 0.045, 0.002), plano(LINEA))); return gr }
  bocas.contento = arco(Rc * 0.17, true)
  bocas.normal = arco(Rc * 0.11, false); bocas.normal.position.y = Rc * 0.04
  bocas.preocupado = arco(Rc * 0.1, false); bocas.preocupado.rotation.z = Math.PI; bocas.preocupado.position.y = -Rc * 0.06
  bocas.enfadado = arco(Rc * 0.12, false); bocas.enfadado.rotation.z = Math.PI; bocas.enfadado.scale.y = 0.5; bocas.enfadado.position.y = -Rc * 0.04
  bocas.pensando = arco(Rc * 0.08, false); bocas.pensando.position.set(Rc * 0.08, Rc * 0.02, 0); bocas.pensando.rotation.z = 0.35; bocas.pensando.scale.y = 0.45
  { const s = new THREE.Group(); const f = new THREE.Mesh(new THREE.CircleGeometry(Rc * 0.1, 20), plano('#7A2E3A')); f.scale.y = 1.3; s.add(f); const l = new THREE.Mesh(new THREE.TorusGeometry(Rc * 0.1, Rc * 0.024, 5, 24), plano(LINEA)); l.scale.y = 1.3; s.add(l); bocas.sorpresa = s; s.position.y = -Rc * 0.03 }
  { const s = arco(Rc * 0.15, true); s.rotation.z = Math.PI; s.scale.y = 0.9; bocas.grito = s; s.position.y = -Rc * 0.1 }
  for (const k in bocas) bg.add(bocas[k])
  const p = { g, cad, tor, piernas, brazos, cb, cab, ojos, cejas, bocas, Rc, st, rol }
  // La herramienta del oficio, en la mano izquierda
  const mano = brazos[0].c, her = HERRAMIENTA[rol]
  if (her === 'maletin' || her === 'caja') { const caj = pieza(mano, new THREE.BoxGeometry(0.4, 0.22, 0.18), her === 'maletin' ? '#D2453A' : '#F0C46A', V(0, -0.43, 0)); pieza(caj, new THREE.TorusGeometry(0.07, 0.015, 5, 12, Math.PI), '#20242E', V(0, 0.11, 0), { linea: false }); p.herramienta = caj }
  if (her === 'llave') { const k = new THREE.Group(); k.position.set(0, -0.4, 0.02); mano.add(k); pieza(k, new THREE.BoxGeometry(0.04, 0.3, 0.02), '#A9B2C2', V(0, 0, 0)); const c = pieza(k, new THREE.TorusGeometry(0.05, 0.02, 6, 12, Math.PI * 1.5), '#A9B2C2', V(0, -0.17, 0)); c.rotation.z = Math.PI * 0.75; p.herramienta = k }
  if (her === 'rodillo') { const k = new THREE.Group(); k.position.set(0, -0.36, 0.05); mano.add(k); pieza(k, new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), '#20242E', V(0, -0.1, 0)); const r = pieza(k, new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), '#8FC3E8', V(0, -0.27, 0.06)); r.rotation.z = Math.PI / 2; p.herramienta = k }
  if (her === 'paquete') { const caj = pieza(mano, new RoundedBoxGeometry(0.42, 0.32, 0.32, 2, 0.02), '#C9986A', V(0, -0.45, 0.05)); p.herramienta = caj }
  if (her === 'carpeta') { const k = pieza(mano, new THREE.BoxGeometry(0.22, 0.3, 0.02), '#8A5A3C', V(0, -0.34, 0.1)); pieza(k, new THREE.PlaneGeometry(0.18, 0.24), '#FFFDF8', V(0, -0.01, 0.012), { linea: false }); k.rotation.x = -0.5; p.herramienta = k }
  return p
}

// Posturas de brazos: f = adelante, a = hacia fuera, cx = codo hacia delante, cz = codo hacia dentro (grados)
export const POSES = {
  normal: { i: [4, 9, 12, 0], d: [4, 9, 12, 0] },
  cabeza: { i: [20, 148, 10, 92], d: [20, 148, 10, 92] },
  telefono: { i: [4, 9, 12, 0], d: [12, 82, 0, 128] },
  movil: { i: [4, 9, 12, 0], d: [72, 4, 92, 22] },
  sostiene: { i: [62, 12, 42, 12], d: [62, 12, 42, 12] },
  explica: { i: [4, 9, 12, 0], d: [40, 22, 75, 10] },
  señala: { i: [4, 9, 12, 0], d: [12, 88, 4, 0] },
  arriba: { i: [4, 9, 12, 0], d: [22, 135, 6, 0] },
  saluda: { i: [4, 9, 12, 0], d: [12, 150, 10, 28] },
  pensando: { i: [30, 18, 100, 40], d: [45, 14, 128, 48] },
  encoge: { i: [18, 38, 85, -40], d: [18, 38, 85, -40] },
  brazos: { i: [8, 40, 20, 0], d: [8, 40, 20, 0] },
  maletin: { i: [2, 6, 4, 0], d: [4, 9, 12, 0] },
  entrega: { i: [2, 6, 4, 0], d: [62, 16, 20, -6] },
  golpea: { i: [4, 9, 12, 0], d: [60, 30, 80, 0] },
  pulsa: { i: [4, 9, 12, 0], d: [55, 14, 30, 8] },
}
POSES.quieto = POSES.normal; POSES.llama = POSES.telefono
export function posar(p, pose, k = 1, prev = null, t = 0, opc = {}) {
  const A = POSES[pose] || POSES.normal, B = POSES[prev || pose] || A
  const lleva = p.herramienta && !['entrega', 'sostiene', 'cabeza', 'encoge', 'pensando'].includes(pose)
  for (const b of p.brazos) {
    const lado = b.s < 0 ? 'i' : 'd'
    let [f, a, cx, cz] = (lleva && lado === 'i' ? POSES.maletin.i : A[lado]).map((v, j) => mix((lleva && lado === 'i' ? POSES.maletin.i : B[lado])[j], v, k))
    if (pose === 'saluda' && lado === 'd') cz += Math.sin(t * 11) * 24 * k
    if (pose === 'explica' && lado === 'd') { cx += Math.sin(t * 5) * 10; f += Math.sin(t * 2.5) * 6 }
    if (pose === 'cabeza') a += Math.sin(t * 7) * 3
    if (pose === 'encoge') cx += Math.sin(t * 3) * 6
    if (opc.paso) f += Math.sin(opc.paso) * 24 * (lado === 'i' ? 1 : -1)
    b.h.rotation.set(-f * RAD, 0, b.s * a * RAD); b.c.rotation.set(-cx * RAD, 0, b.s * cz * RAD)
  }
  if (p.herramienta) p.herramienta.visible = !['entrega', 'sostiene', 'cabeza', 'encoge', 'pensando'].includes(pose)
}
export function gesto(p, cual, t) {
  const c = p.bocas[cual] ? cual : 'normal'
  for (const k in p.bocas) p.bocas[k].visible = k === c
  const C = { normal: [0, 0], contento: [8, 0.02], preocupado: [-22, 0.03], enfadado: [24, -0.01], sorpresa: [-8, 0.07], grito: [-18, 0.06], pensando: [-14, 0.06] }[cual] || [0, 0]
  p.cejas.forEach(({ c: cj, s }) => { const k = cual === 'pensando' && s > 0 ? [10, 0] : C; cj.rotation.z = s * k[0] * RAD; cj.position.y = p.Rc * (Math.sin(0.33) + k[1]) })
  const ciclo = (t + (p.rol ? 1.3 : 0)) % 3.7, cierra = ciclo < 0.12 ? 1 - Math.abs(ciclo - 0.06) / 0.06 : 0
  p.ojos.forEach(o => { o.scale.y = 1 - cierra * 0.9; o.scale.x = cual === 'sorpresa' || cual === 'grito' ? 1.15 : 1; o.scale.z = o.scale.x })
}
export function cabeza(p) { return p.cb.getWorldPosition(new THREE.Vector3()) }
export function mano(p, lado = 1) { return p.brazos[lado].mano.getWorldPosition(new THREE.Vector3()) }
// Andar: piernas y un botecito
export function andar(p, paso) {
  p.piernas.forEach((q, j) => q.rotation.x = paso ? Math.sin(paso + j * Math.PI) * 0.5 : 0)
  p.cad.position.y = 0.56 + (paso ? Math.abs(Math.sin(paso)) * 0.03 : 0)
}

// Un perro sencillo (para la consulta del veterinario)
export function perro(color = '#C98D5A') {
  const g = new THREE.Group()
  const c = pieza(g, new THREE.CapsuleGeometry(0.16, 0.34, 4, 12), color, V(0, 0.3, 0)); c.rotation.z = Math.PI / 2
  const k = pieza(g, new THREE.SphereGeometry(0.15, 16, 12), color, V(0.33, 0.42, 0))
  pieza(k, new THREE.SphereGeometry(0.08, 12, 8), '#E9C9A3', V(0.11, -0.04, 0))
  pieza(k, new THREE.SphereGeometry(0.03, 8, 6), LINEA, V(0.19, -0.01, 0), { linea: false })
  for (const s of [-1, 1]) { pieza(k, new THREE.SphereGeometry(0.022, 8, 6), LINEA, V(0.1, 0.05, s * 0.07), { linea: false }); const o = pieza(k, new THREE.SphereGeometry(0.07, 10, 8), '#8A5A3C', V(-0.02, 0.03, s * 0.13)); o.scale.set(0.6, 1.3, 0.4) }
  for (const [x, z] of [[0.2, 0.09], [0.2, -0.09], [-0.2, 0.09], [-0.2, -0.09]]) pieza(g, new THREE.CapsuleGeometry(0.045, 0.14, 3, 8), color, V(x, 0.12, z))
  const cola = pieza(g, new THREE.CapsuleGeometry(0.03, 0.16, 3, 8), color, V(-0.34, 0.42, 0)); cola.rotation.z = 0.7
  g.userData = { cola, cabeza: k }
  return g
}
