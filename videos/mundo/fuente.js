// Mundos 3D de Precio Pagado (three.js). Esto es el código fuente: `npm run mundo` lo empaqueta en mundo/mundo.js,
// que es lo que carga plantilla.html (así funciona desde file:// sin servidor).
//
// Primer mundo: la calle de noche en invierno (decorados «portal» y «tablero» de las historias de Paco).
// Todo depende solo del tiempo t: cada fotograma se pinta igual aunque se pinte dos veces o en otro orden.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const W = 1080, H = 1920
const LINEA = '#1A2238', PIEL = '#F3C9A4'
const ESTILOS = {
  nuestro: { ropa: '#F0A979', pantalon: '#33406B', pelo: '#2B2F4A', logo: true, mechon: true, cabeza: 150 },
  cerrajero: { ropa: '#7D8597', pantalon: '#3D4456', pelo: '#5B3B2A', gorra: '#2E8B64', cabeza: 125 },
  mecanico: { ropa: '#3D6FB6', pantalon: '#2F5A97', pelo: '#2A2A2A', gorra: '#D9503C', cabeza: 125 },
  tecnico: { ropa: '#2E8B64', pantalon: '#3D4456', pelo: '#6B4A2F', cabeza: 125 },
  repartidor: { ropa: '#D9503C', pantalon: '#33406B', pelo: '#2A2A2A', gorra: '#F6F0E6', cabeza: 125 },
  pintor: { ropa: '#F6F0E6', pantalon: '#F6F0E6', pelo: '#3A2A20', gorra: '#F0C46A', cabeza: 125 },
  vet: { ropa: '#7FC49A', pantalon: '#5FA97C', pelo: '#6B4A2F', cabeza: 125 },
  bata: { ropa: '#FFFFFF', pantalon: '#7FB2E5', pelo: '#3A2A20', cabeza: 125 },
}
const SETS = ['portal', 'tablero']

// ---------- utilidades ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = x => 1 - Math.pow(1 - clamp(x), 3)
const easeIO = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }
const back = x => { x = clamp(x); const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
const mix = (a, b, k) => a + (b - a) * k
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const vmix = (a, b, k) => a.clone().lerp(b, k)
const RAD = Math.PI / 180
function azar(semilla) { let s = (semilla * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
const miles = v => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`

// ---------- materiales ----------
const gradSuave = (() => { const t = new THREE.DataTexture(new Uint8Array([165, 212, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([105, 185, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const cache = {}
const piel = color => cache['p' + color] ||= new THREE.MeshToonMaterial({ color, gradientMap: gradSuave })
const toon = (color, o = {}) => cache['t' + color + JSON.stringify(o)] ||= new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o })
const plano = (color, o = {}) => cache['b' + color + JSON.stringify(o)] ||= new THREE.MeshBasicMaterial({ color, ...o })
// Contorno de «recortable»: la misma pieza un poco más gorda, vista por dentro y en el azul de la línea
function contorno(w) {
  return cache['c' + w] ||= (() => {
    const m = new THREE.MeshBasicMaterial({ color: LINEA, side: THREE.BackSide })
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${w.toFixed(4)};`) }
    m.customProgramCacheKey = () => 'contorno' + w
    return m
  })()
}
const col = new THREE.Color()
// Geometrías estáticas: cada pieza lleva su color en los vértices y al final se juntan todas en una sola malla
function pintada(geo, color, k = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n * 3)
  col.set(color); for (let i = 0; i < n; i++) { a[i * 3] = col.r * k; a[i * 3 + 1] = col.g * k; a[i * 3 + 2] = col.b * k }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
  return g
}
function caja(L, w, h, d, x, y, z, color, k = 1) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); L.push(pintada(g, color, k)) }
function tubo(L, a, b, r, color, lados = 6) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), lados)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  L.push(pintada(g, color))
}
function juntar(L, mat, sombra = true) { const m = new THREE.Mesh(mergeGeometries(L), mat); m.receiveShadow = sombra; m.castShadow = false; return m }

// ---------- texturas dibujadas ----------
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, x, t } }
function redondo(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
function brillo(color) { const { c, x, t } = lienzo(128, 128); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(.25, color + 'aa'); g.addColorStop(1, color + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); t.needsUpdate = true; return t }
function partir(x, txt, ancho) { const out = []; let l = ''; for (const w of String(txt).split(/\s+/)) { const p = l ? l + ' ' + w : w; if (x.measureText(p).width > ancho && l) { out.push(l); l = w } else l = p } if (l) out.push(l); return out }
const ARCH = (peso, px) => `${peso} ${px}px Archivo, Geist, sans-serif`
const GEIST = (peso, px) => `${peso} ${px}px Geist, sans-serif`

// =====================================================================================================
let R = null // estado del mundo

let gl = null
function puede(g) {
  if (gl === null) { try { gl = !!document.createElement('canvas').getContext('webgl2') } catch (e) { gl = false } }
  return gl && (g.estilo || 1) >= 3 && g.escenas.length > 1 && g.escenas.every(e => e.tipo === 'plano' && SETS.includes(e.set || 'portal') && (e.luz || 'noche') === 'noche') && g.escenas.some(e => (e.set || 'portal') === 'portal')
}

function preparar(g, padre) {
  const canvas = document.createElement('canvas'); canvas.id = 'mundo3d'
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px'
  padre.insertBefore(canvas, padre.querySelector('.fondo'))
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  const PR = Number(window.PP_MUNDO_RES || 0.75)
  renderer.setPixelRatio(PR); renderer.setSize(W, H, false)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2('#182342', 0.032)
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.05, 400)
  const rt = new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: Number(window.PP_MUNDO_MSAA ?? 4) })
  const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(PR); comp.setSize(W, H)
  comp.addPass(new RenderPass(scene, cam))
  const bloom = new UnrealBloomPass(new THREE.Vector2(W * PR / 2, H * PR / 2), 0.7, 0.5, 1.0); comp.addPass(bloom)
  comp.addPass(new OutputPass())
  R = { g, renderer, scene, cam, comp, PR, din: [], primera: true }

  luces(); cielo(); calle(); portal(); farola(); guirnaldas(); coche(); nieve(); tienda()
  R.paco = personaje(ESTILOS.nuestro); R.paco.g.position.set(0.35, 0.15, 1.2); scene.add(R.paco.g)
  const otro = g.escenas.find(e => e.otro)?.otro
  if (otro) { R.otro = personaje(ESTILOS[otro.rol] || ESTILOS.tecnico, otro.rol); R.otro.g.position.set(1.9, 0.15, 1.6); scene.add(R.otro.g) }
  const ef = g.escenas.find(e => e.objeto === 'factura'); if (ef) R.factura = factura(ef)
  const et = g.escenas.find(e => e.tablero); if (et) R.regla = regla(et.tablero)
  const en = g.escenas.find(e => e.notas?.length); if (en) R.notas = notas(en.notas)
  R.bocadillo = bocadillo()
  R.movil = movil()
  planear()
}

// ---------- luz ----------
function luces() {
  const { scene } = R
  scene.add(new THREE.HemisphereLight('#6F86CF', '#3B2E2E', 1.5))
  const luna = new THREE.DirectionalLight('#A9BEFF', 1.1); luna.position.set(-8, 14, 10); scene.add(luna)
  const s = new THREE.SpotLight('#FFC68A', 24, 16, 0.8, 0.6, 1.5); s.position.set(2.7, 4.05, 2.0); s.target.position.set(1.2, 0, 1.6)
  s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0006; s.shadow.camera.near = 0.5; s.shadow.camera.far = 9
  scene.add(s, s.target); R.foco = s
  const puerta = new THREE.PointLight('#FFB877', 1.4, 6, 1.6); puerta.position.set(0, 2.95, 0.45); scene.add(puerta)
  R.pasillo = new THREE.PointLight('#FFB06A', 0, 7, 1.4); R.pasillo.position.set(0, 2.3, -2.3); scene.add(R.pasillo)
  const lejos = new THREE.PointLight('#FFC68A', 6, 12, 1.5); lejos.position.set(-9.5, 4, 2); scene.add(lejos)
  const otra = new THREE.PointLight('#FFC68A', 6, 12, 1.5); otra.position.set(12, 4, 6); scene.add(otra)
  R.tiendaLuz = new THREE.PointLight('#FFD2A0', 0, 6, 1.5); R.tiendaLuz.position.set(5.2, 2.6, 1.3); scene.add(R.tiendaLuz)
}

function cielo() {
  const { scene } = R
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color('#0B1230') }, b: { value: new THREE.Color('#25305A') }, c: { value: new THREE.Color('#4A3F66') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 a, b, c; varying vec3 vP; void main(){ float h = vP.y; vec3 k = mix(c, b, smoothstep(-0.02, 0.22, h)); k = mix(k, a, smoothstep(0.22, 0.85, h)); gl_FragColor = vec4(k, 1.0); }',
  })
  const cup = new THREE.Mesh(new THREE.SphereGeometry(160, 32, 16), m); cup.renderOrder = -10; scene.add(cup)
  const r = azar(7), n = 700, p = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const th = r() * Math.PI * 2, y = 0.12 + r() * 0.88, q = Math.sqrt(1 - y * y); p.set([Math.cos(th) * q * 150, y * 150, Math.sin(th) * q * 150], i * 3) }
  const gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.BufferAttribute(p, 3))
  scene.add(new THREE.Points(gs, new THREE.PointsMaterial({ color: '#E8EEFF', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })))
  const luna = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo('#FFF6E0'), fog: false, toneMapped: false, color: new THREE.Color(1.6, 1.55, 1.4), depthWrite: false }))
  luna.position.set(-40, 70, -110); luna.scale.set(16, 16, 1); scene.add(luna)
  const disco = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.3), fog: false, toneMapped: false }))
  disco.position.copy(luna.position); disco.lookAt(0, 0, 0); scene.add(disco)
}

// ---------- la calle ----------
const FACHADAS = ['#E9DCC4', '#D9A77C', '#C98D72', '#B9C5CB', '#E3C6A0', '#D8C9B0', '#A9B7A0']
function edificio(L, E, x0, w, h, color, semilla, lado, opc = {}) {
  // Se construye con la fachada en z=0 mirando a +z y luego se lleva a su sitio
  const a = [], e = [], bs = [], r = azar(semilla), pisos = Math.round(h / 3)
  const zocalo = new THREE.Color(color).multiplyScalar(0.78).getStyle()
  if (opc.hueco) { // el hueco del portal: la fachada en tres piezas para que se vea el pasillo
    const hw = 0.75, hd = 2.95, lw = w / 2 - hw
    caja(a, lw, h, 7, -(w / 2 + hw) / 2, h / 2, -3.5, color); caja(a, lw, h, 7, (w / 2 + hw) / 2, h / 2, -3.5, color); caja(a, 2 * hw, h - hd, 7, 0, hd + (h - hd) / 2, -3.5, color)
    caja(a, lw, 0.95, 0.06, -(w / 2 + hw) / 2, 0.47, 0.03, zocalo); caja(a, lw, 0.95, 0.06, (w / 2 + hw) / 2, 0.47, 0.03, zocalo)
  } else { caja(a, w, h, 7, 0, h / 2, -3.5, color); caja(a, w + 0.02, 0.95, 0.06, 0, 0.47, 0.03, zocalo) }
  caja(a, w + 0.34, 0.32, 0.5, 0, h + 0.05, 0.1, '#EFE7DA'); caja(a, w + 0.3, 0.12, 0.46, 0, h + 0.27, 0.1, '#F2F6FF')
  caja(a, w + 0.1, 0.12, 0.2, 0, 3.02, 0.08, '#EFE7DA')
  tubo(a, V(w / 2 - 0.2, 0, 0.1), V(w / 2 - 0.2, h, 0.1), 0.045, '#5E6573')
  const cols = Math.max(1, Math.floor((w - 0.8) / 2.1)), paso = w / cols
  for (let f = 1; f < pisos; f++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + paso * (c + 0.5), y = f * 3 + 0.55, ww = 1.05, hh = 1.75
    const luz = r(), balcon = r() < 0.55
    caja(a, ww + 0.2, hh + 0.2, 0.08, x, y + hh / 2, 0.02, '#F1EBE1')
    if (luz < 0.42) { caja(e, ww, hh, 0.04, x, y + hh / 2, 0.05, r() < 0.2 ? '#9CC0FF' : '#FFB766', 1.35 + r() * 0.5) ; caja(a, ww * 0.42, hh * 0.8, 0.03, x - ww * 0.28, y + hh * 0.45, 0.075, '#F4E2C4') }
    else caja(a, ww, hh, 0.04, x, y + hh / 2, 0.05, '#1C2440')
    caja(a, 0.06, hh, 0.05, x, y + hh / 2, 0.09, '#F1EBE1'); caja(a, ww, 0.06, 0.05, x, y + hh * 0.62, 0.09, '#F1EBE1')
    const ps = r() * 0.45; if (ps > 0.05) caja(a, ww + 0.04, hh * ps, 0.07, x, y + hh * (1 - ps / 2), 0.1, r() < 0.5 ? '#C9B79C' : '#5E7A66')
    if (balcon) {
      caja(a, 1.7, 0.12, 0.72, x, y - 0.02, 0.36, '#E6DED0'); caja(a, 1.66, 0.07, 0.68, x, y + 0.075, 0.36, '#F3F7FF')
      caja(a, 1.7, 0.05, 0.05, x, y + 1.0, 0.7, '#232836')
      for (let k = 0; k <= 12; k++) caja(a, 0.025, 0.96, 0.025, x - 0.84 + k * 0.14, y + 0.52, 0.7, '#232836')
      caja(a, 0.025, 0.96, 0.7, x - 0.84, y + 0.52, 0.36, '#232836'); caja(a, 0.025, 0.96, 0.7, x + 0.84, y + 0.52, 0.36, '#232836')
      caja(a, 1.7, 0.04, 0.04, x, y + 1.045, 0.7, '#F3F7FF')
      if (r() < 0.35) for (let k = 0; k < 9; k++) bs.push([V(x - 0.8 + k * 0.2, y + 0.98 - Math.sin(k / 8 * Math.PI) * 0.12, 0.74), k % 3])
    } else { caja(a, ww + 0.3, 0.08, 0.24, x, y - 0.04, 0.12, '#E6DED0'); caja(a, ww + 0.26, 0.05, 0.22, x, y + 0.02, 0.12, '#F3F7FF') }
  }
  // Planta baja: ventanas con reja o escaparate (menos en el hueco del portal)
  if (!opc.bajo) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + paso * (c + 0.5); if (opc.hueco && Math.abs(x) < 1.3) continue
    const y = 0.9, ww = 1.0, hh = 1.5, luz = r() < 0.5
    caja(luz ? e : a, ww, hh, 0.04, x, y + hh / 2, 0.05, luz ? '#FFB766' : '#1C2440', 1.3)
    caja(a, ww + 0.16, hh + 0.16, 0.06, x, y + hh / 2, 0.02, '#F1EBE1')
    for (let k = 0; k < 6; k++) caja(a, 0.03, hh, 0.03, x - ww / 2 + 0.08 + k * 0.17, y + hh / 2, 0.12, '#232836')
    caja(a, ww, 0.04, 0.04, x, y + 0.1, 0.12, '#232836'); caja(a, ww, 0.04, 0.04, x, y + hh - 0.1, 0.12, '#232836')
  }
  const m = new THREE.Matrix4().makeRotationY(lado > 0 ? 0 : Math.PI).setPosition(x0 + w / 2, 0, lado > 0 ? 0 : 8.2)
  for (const g of a) { g.applyMatrix4(m); L.push(g) } for (const g of e) { g.applyMatrix4(m); E.push(g) } for (const [p, c] of bs) R.bombillas.push([p.applyMatrix4(m), c])
}

function calle() {
  const { scene } = R, L = [], E = []; R.bombillas = []
  // Aceras con nieve y bordillo; la calzada lleva las rodadas en una textura
  caja(L, 90, 0.15, 2.2, 0, 0.075, 1.1, '#E3EAF5'); caja(L, 90, 0.16, 0.14, 0, 0.08, 2.2, '#8E97A8')
  caja(L, 90, 0.15, 2.4, 0, 0.075, 7.0, '#E3EAF5'); caja(L, 90, 0.16, 0.14, 0, 0.08, 5.8, '#8E97A8')
  const rod = lienzo(1024, 128), x = rod.x
  x.fillStyle = '#D9E1EE'; x.fillRect(0, 0, 1024, 128)
  const r = azar(3)
  for (const y0 of [30, 50, 78, 98]) for (let i = 0; i < 1024; i += 2) { x.fillStyle = `rgba(70,84,112,${0.18 + r() * 0.1})`; x.fillRect(i, y0 + Math.sin(i / 70) * 2 + r() * 2, 3, 7 + r() * 3) }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.5})`; x.fillRect(r() * 1024, r() * 128, 2 + r() * 5, 2 + r() * 3) }
  rod.t.needsUpdate = true; rod.t.wrapS = THREE.RepeatWrapping; rod.t.repeat.set(6, 1)
  const calzada = new THREE.Mesh(new THREE.PlaneGeometry(90, 3.6), new THREE.MeshLambertMaterial({ map: rod.t }))
  calzada.rotation.x = -Math.PI / 2; calzada.position.set(0, 0.01, 4.0); calzada.receiveShadow = true; scene.add(calzada)
  // Montoncitos de nieve junto a las fachadas
  for (let i = 0; i < 70; i++) { const rad = 0.3 + r() * 0.35, x = -40 + r() * 80, z = r() < 0.5 ? 0.15 + r() * 0.2 : 8.0 - r() * 0.2; if (Math.abs(x) < 1.6 && z < 1) continue; const g = new THREE.SphereGeometry(rad, 10, 6); g.scale(1.6, 0.35, 1); g.translate(x, 0.15, z); L.push(pintada(g, '#EEF3FB')) }
  // Dos filas de edificios
  let xx = -44, k = 0
  while (xx < 44) { const w = 5.6 + azar(k + 11)() * 2.4, h = [9, 12, 12, 15][k % 4]; const hero = xx < 0 && xx + w > 0
    if (hero) { const w0 = 7.2; edificio(L, E, -3.6, w0, 12, '#E9DCC4', 99, 1, { hueco: true }); xx = 3.6; k++; continue }
    edificio(L, E, xx, w, h, FACHADAS[k % FACHADAS.length], k + 1, 1, xx > 3 && xx < 4 ? { bajo: true } : {}); xx += w; k++ }
  xx = -44; k = 3
  while (xx < 44) { const w = 5.4 + azar(k + 31)() * 2.6, h = [12, 9, 15, 12][k % 4]; edificio(L, E, xx, w, h, FACHADAS[(k + 3) % FACHADAS.length], k + 50, -1); xx += w; k++ }
  // Farolas lejanas
  for (const [fx, fz] of [[-9.5, 1.9], [12, 6.3], [-21, 6.3], [22, 1.9]]) { tubo(L, V(fx, 0, fz), V(fx, 3.7, fz), 0.07, '#20242E'); caja(E, 0.3, 0.36, 0.3, fx, 3.9, fz, '#FFC68A', 2.2); caja(L, 0.42, 0.08, 0.42, fx, 4.12, fz, '#20242E') }
  scene.add(juntar(L, new THREE.MeshLambertMaterial({ vertexColors: true })))
  scene.add(juntar(E, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false))
}

// El portal de Paco: puerta verde con corona, lámpara, número y el pasillo iluminado detrás
function portal() {
  const { scene } = R, L = [], E = []
  caja(L, 0.22, 2.9, 0.16, -0.86, 1.6, 0.06, '#F1EADD'); caja(L, 0.22, 2.9, 0.16, 0.86, 1.6, 0.06, '#F1EADD'); caja(L, 1.94, 0.26, 0.2, 0, 3.08, 0.07, '#F1EADD')
  caja(L, 1.6, 0.12, 0.5, 0, 0.2, 0.2, '#C9C2B6')
  // Pasillo: paredes cálidas, suelo de baldosa y la mesita con las llaves
  caja(L, 1.5, 2.8, 0.05, 0, 1.55, -3.0, '#E8C9A0'); caja(L, 0.05, 2.8, 3.0, -0.75, 1.55, -1.5, '#E3C095'); caja(L, 0.05, 2.8, 3.0, 0.75, 1.55, -1.5, '#E3C095')
  caja(L, 1.5, 0.04, 3.0, 0, 0.16, -1.5, '#B8866A'); caja(L, 1.5, 0.05, 3.0, 0, 2.95, -1.5, '#F2E6D2')
  caja(L, 0.5, 0.05, 0.3, 0.45, 0.95, -0.9, '#7A4E36'); caja(L, 0.05, 0.8, 0.05, 0.25, 0.55, -0.78, '#7A4E36'); caja(L, 0.05, 0.8, 0.05, 0.65, 0.55, -0.78, '#7A4E36')
  caja(E, 0.6, 0.3, 0.03, 0, 2.6, -2.97, '#FFE2B8', 1.2)
  scene.add(juntar(L, new THREE.MeshLambertMaterial({ vertexColors: true })), juntar(E, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false))
  const llaves = new THREE.Group(); llaves.position.set(0.45, 0.99, -0.9)
  const oro = new THREE.MeshLambertMaterial({ color: '#E8B64A', emissive: '#6B4A10' })
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 16), oro); aro.rotation.x = Math.PI / 2; llaves.add(aro)
  for (const [a, l] of [[0.3, 0.12], [-0.5, 0.1]]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.008, l), oro); k.position.set(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09); k.rotation.y = a; llaves.add(k) }
  scene.add(llaves)
  // La hoja de la puerta gira sobre la bisagra
  const bis = new THREE.Group(); bis.position.set(-0.75, 0.15, 0.03); scene.add(bis)
  const hoja = new THREE.Group(); hoja.position.x = 0.75; bis.add(hoja)
  const verde = toon('#2F5E4E'), marco = toon('#3C7260')
  const lam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.78, 0.08), verde); lam.position.y = 1.39; lam.castShadow = true; hoja.add(lam)
  for (const [px, py] of [[-0.36, 0.7], [0.36, 0.7], [-0.36, 1.95], [0.36, 1.95]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.03), marco); p.position.set(px, py, 0.05); hoja.add(p) }
  const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshLambertMaterial({ color: '#E0B050', emissive: '#4A3208' })); pomo.position.set(0.58, 1.15, 0.09); hoja.add(pomo)
  const placa = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.015), pomo.material); placa.position.set(0.58, 0.98, 0.05); hoja.add(placa)
  const corona = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 8, 24), toon('#2F7A4C')); corona.position.set(0, 1.95, 0.12); hoja.add(corona)
  const cb = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 24), contorno(0.012)); corona.add(cb)
  const r = azar(5); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), plano(i % 2 ? '#FFD27A' : '#D2453A', { toneMapped: false })); b.position.set(Math.cos(a) * 0.2, 1.95 + Math.sin(a) * 0.2, 0.18); hoja.add(b) }
  const lazo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), toon('#D2453A')); lazo.scale.set(1.6, 0.8, 0.6); lazo.position.set(0, 1.74, 0.16); hoja.add(lazo)
  R.puerta = bis
  // Lámpara de pared, número de la casa y telefonillo
  const farol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.26, 6), plano('#FFC68A', { toneMapped: false })); farol.material.color.multiplyScalar(2.2); farol.position.set(0, 2.98 + 0.28, 0.32); scene.add(farol)
  const tapa = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 6), toon('#20242E')); tapa.position.set(0, 3.45, 0.32); scene.add(tapa)
  const g1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo('#FFC68A'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 })); g1.position.copy(farol.position); g1.scale.set(1.3, 1.3, 1); scene.add(g1)
  const num = lienzo(256, 256); num.x.fillStyle = '#FFFFFF'; redondo(num.x, 8, 8, 240, 240, 26); num.x.fill(); num.x.strokeStyle = '#2C57A8'; num.x.lineWidth = 12; redondo(num.x, 24, 24, 208, 208, 16); num.x.stroke()
  num.x.fillStyle = '#2C57A8'; num.x.font = ARCH(800, 150); num.x.textAlign = 'center'; num.x.textBaseline = 'middle'; num.x.fillText('12', 128, 138); num.t.needsUpdate = true
  const pn = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshLambertMaterial({ map: num.t })); pn.position.set(1.2, 2.35, 0.03); scene.add(pn)
  const tel = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.34, 0.05, 2, 0.02), new THREE.MeshLambertMaterial({ color: '#9AA3B2' })); tel.position.set(1.2, 1.45, 0.04); scene.add(tel)
  R.llaves = llaves
}

function farola() {
  const { scene } = R, L = []
  const x = 2.7, z = 2.0
  tubo(L, V(x, 0, z), V(x, 3.7, z), 0.075, '#20242E', 10); tubo(L, V(x, 0, z), V(x, 0.55, z), 0.17, '#20242E', 10); tubo(L, V(x, 3.6, z), V(x, 3.75, z), 0.13, '#20242E', 10)
  caja(L, 0.5, 0.09, 0.5, x, 4.3, z, '#20242E'); caja(L, 0.44, 0.07, 0.44, x, 4.38, z, '#F2F6FF')
  scene.add(juntar(L, new THREE.MeshLambertMaterial({ vertexColors: true })))
  const lint = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.5, 6), plano('#FFC68A', { toneMapped: false })); lint.material.color = new THREE.Color('#FFC68A').multiplyScalar(2.4); lint.position.set(x, 4.02, z); scene.add(lint)
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo('#FFC68A'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 })); gl.position.set(x, 4.0, z); gl.scale.set(2.4, 2.4, 1); scene.add(gl)
  // Cono de luz con la nieve cayendo dentro: se desvanece hacia el suelo
  const cono = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.9, 40, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { k: { value: new THREE.Color('#FFC68A') } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 k; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(vN, vV)), 1.5); float a = smoothstep(0.0, 1.0, vY) * 0.055 * f; gl_FragColor = vec4(k * a, a); }',
  }))
  cono.position.set(x - 0.35, 4.0 - 1.95, z - 0.1); cono.rotation.z = -0.1; scene.add(cono)
}

// Guirnaldas de luces cruzando la calle, con estrellas colgando
function guirnaldas() {
  const { scene } = R, L = []
  const cadena = (a, b, baja, n) => { const out = []; for (let i = 0; i <= n; i++) { const k = i / n; const p = vmix(a, b, k); p.y -= Math.sin(k * Math.PI) * baja; out.push(p) } return out }
  const estrellas = []
  for (const x of [-16, -10, -4, 2, 8, 14, 20]) {
    const a = V(x, 6.3, 0.2), b = V(x + 1.2, 6.7, 8.0), ps = cadena(a, b, 0.9, 40)
    for (let i = 0; i < ps.length - 1; i++) tubo(L, ps[i], ps[i + 1], 0.01, '#1B1F2A', 4)
    ps.forEach((p, i) => { if (i % 2 === 0 && i > 0 && i < ps.length - 1) R.bombillas.push([p.clone().add(V(0, -0.06, 0)), i % 3]) })
    estrellas.push(ps[20].clone().add(V(0, -0.35, 0)))
  }
  // Guirnalda a lo largo de la fachada (de la que cuelgan las notas)
  const f = cadena(V(-3.4, 4.7, 1.0), V(3.4, 4.7, 1.0), 0.35, 34)
  for (let i = 0; i < f.length - 1; i++) tubo(L, f[i], f[i + 1], 0.01, '#1B1F2A', 4)
  f.forEach((p, i) => { if (i % 2 === 1) R.bombillas.push([p.clone().add(V(0, -0.05, 0.02)), i % 3]) })
  R.cadenaNotas = f
  scene.add(juntar(L, new THREE.MeshLambertMaterial({ vertexColors: true }), false))
  const COL = [new THREE.Color('#FFD08A').multiplyScalar(2.6), new THREE.Color('#FFB35C').multiplyScalar(2.4), new THREE.Color('#FFF1D6').multiplyScalar(2.2)]
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), R.bombillas.length)
  const m = new THREE.Matrix4(); R.bombillas.forEach(([p, c], i) => { m.makeTranslation(p.x, p.y, p.z); inst.setMatrixAt(i, m); inst.setColorAt(i, COL[c]) })
  scene.add(inst)
  const forma = new THREE.Shape(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 0.13 : 0.3, a = i / 10 * Math.PI * 2 + Math.PI / 2; forma[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr) }
  const ge = new THREE.ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: false }); ge.translate(0, 0, -0.025)
  const me = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD27A').multiplyScalar(2.2), toneMapped: false })
  R.estrellas = estrellas.map((p, i) => { const s = new THREE.Mesh(ge, me); s.position.copy(p); s.rotation.y = Math.PI / 2; scene.add(s); return s })
}

function coche() {
  const { scene } = R, g = new THREE.Group()
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(3.9, 0.7, 1.75, 3, 0.2), toon('#A8443A')); cuerpo.position.y = 0.62; g.add(cuerpo)
  const cab = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.62, 1.6, 3, 0.18), toon('#A8443A')); cab.position.set(-0.2, 1.2, 0); g.add(cab)
  const cristal = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.46, 1.64, 2, 0.12), toon('#2A3350')); cristal.position.set(-0.2, 1.22, 0); g.add(cristal)
  for (const [x, z] of [[1.25, 0.85], [-1.25, 0.85], [1.25, -0.85], [-1.25, -0.85]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), toon('#1D212B')); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); g.add(w) }
  const techo = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.14, 1.45, 2, 0.06), toon('#F3F7FF')); techo.position.set(-0.2, 1.55, 0); g.add(techo)
  const capo = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.08, 1.5, 2, 0.04), toon('#F3F7FF')); capo.position.set(1.4, 0.99, 0); g.add(capo)
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } })
  g.position.set(-8.6, 0.02, 5.0); scene.add(g)
}

// Copos: cada uno cae y se balancea según t (en el propio shader)
function nieve() {
  const n = 4200, p = new Float32Array(n * 3), s = new Float32Array(n * 4), r = azar(21)
  for (let i = 0; i < n; i++) { p.set([-14 + r() * 28, r() * 16, -1 + r() * 13], i * 3); s.set([r(), r(), r(), r()], i * 4) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('semilla', new THREE.BufferAttribute(s, 4))
  g.boundingSphere = new THREE.Sphere(V(0, 8, 5), 40)
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uEsc: { value: 1000 }, uCol: { value: new THREE.Color('#F4F8FF') } },
    vertexShader: `attribute vec4 semilla; uniform float uT, uEsc; varying float vA;
      void main(){ vec3 p = position; float vel = 0.45 + semilla.x * 0.65;
        p.y = mod(p.y - uT * vel, 16.0) - 0.5;
        p.x += sin(uT * (0.5 + semilla.y) + semilla.z * 6.283) * 0.35; p.z += cos(uT * (0.4 + semilla.y * 0.6) + semilla.w * 6.283) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float d = -mv.z; gl_PointSize = (0.022 + semilla.w * 0.03) * uEsc / max(d, 0.1);
        vA = smoothstep(34.0, 6.0, d) * smoothstep(0.25, 1.2, d); }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, d) * vA * 0.85; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a); }`,
  })
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; R.scene.add(pts); R.nieve = m
  // Polvo de nieve que salta de la puerta al cerrarse de golpe
  const k = 160, q = new Float32Array(k * 3), v = new Float32Array(k * 3), rr = azar(8)
  for (let i = 0; i < k; i++) { q.set([-0.75 + rr() * 1.5, 2.95, 0.15 + rr() * 0.1], i * 3); v.set([(rr() - 0.5) * 1.6, rr() * 1.2, 0.6 + rr() * 1.6], i * 3) }
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(q, 3)); gp.setAttribute('vel', new THREE.BufferAttribute(v, 3))
  const mp = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTau: { value: -1 }, uEsc: { value: 1000 } },
    vertexShader: `attribute vec3 vel; uniform float uTau, uEsc; varying float vA; void main(){ float t = max(uTau, 0.0); vec3 p = position + vel * t + vec3(0.0, -2.2, 0.0) * t * t; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 0.05 * uEsc / max(-mv.z, 0.1); vA = uTau < 0.0 ? 0.0 : (1.0 - smoothstep(0.2, 1.1, t)); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(0.96, 0.97, 1.0, a); }`,
  })
  const pp = new THREE.Points(gp, mp); pp.frustumCulled = false; R.scene.add(pp); R.polvo = mp
}

// La tienda de al lado: su rótulo se enciende al final
function tienda() {
  const s = lienzo(1024, 256), x = s.x
  x.fillStyle = '#1F2A48'; redondo(x, 0, 0, 1024, 256, 40); x.fill()
  x.fillStyle = '#F0A979'; redondo(x, 60, 58, 140, 140, 34); x.fill()
  x.strokeStyle = '#1F2A48'; x.lineWidth = 16; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(96, 130); x.lineTo(122, 156); x.lineTo(166, 102); x.stroke()
  x.fillStyle = '#F6F0E6'; let fs = 104; do { x.font = ARCH(800, fs); fs -= 4 } while (x.measureText('preciopagado.es').width > 740 && fs > 40); x.textBaseline = 'middle'; x.fillText('preciopagado.es', 236, 134); s.t.needsUpdate = true
  const m = new THREE.MeshBasicMaterial({ map: s.t, toneMapped: false, color: new THREE.Color(0.18, 0.18, 0.2) })
  const r = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), m); r.position.set(5.4, 2.75, 0.12); R.scene.add(r)
  const caj = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.82, 0.1), toon('#20242E')); caj.position.set(5.4, 2.75, 0.06); R.scene.add(caj)
  const ve = lienzo(512, 320), y = ve.x, gr = y.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#FFE2BC'); gr.addColorStop(1, '#F2B27A'); y.fillStyle = gr; y.fillRect(0, 0, 512, 320)
  const rr = azar(12); for (const yy of [90, 180, 270]) { y.fillStyle = 'rgba(90,52,34,.55)'; y.fillRect(20, yy, 472, 10); let xx = 30; while (xx < 470) { const w = 18 + rr() * 34, h = 24 + rr() * 50; y.fillStyle = ['rgba(31,42,72,.55)', 'rgba(210,69,58,.5)', 'rgba(46,139,100,.5)', 'rgba(90,52,34,.5)'][Math.floor(rr() * 4)]; y.fillRect(xx, yy - h, w, h); xx += w + 6 + rr() * 14 } }
  y.fillStyle = 'rgba(255,255,255,.18)'; y.beginPath(); y.moveTo(300, 0); y.lineTo(380, 0); y.lineTo(230, 320); y.lineTo(150, 320); y.fill(); ve.t.needsUpdate = true
  const esc = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: ve.t, color: new THREE.Color(0.25, 0.25, 0.25), toneMapped: false })); esc.position.set(5.4, 1.35, 0.06); R.scene.add(esc)
  const mar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 0.05), toon('#20242E')); mar.position.set(5.4, 1.35, 0.03); R.scene.add(mar)
  R.rotulo = { m, esc }
}

// ---------- personajes ----------
function sobre(Rc, yaw, pitch, f = 1) { return V(Rc * f * Math.cos(pitch) * Math.sin(yaw), Rc * f * Math.sin(pitch), Rc * f * Math.cos(pitch) * Math.cos(yaw)) }
function personaje(st, rol) {
  const Rc = 0.36 * st.cabeza / 150, g = new THREE.Group(), O = 0.011
  const pieza = (padre, geo, color, pos, o = {}) => { const m = new THREE.Mesh(geo, o.mat || (color === PIEL ? piel(color) : toon(color))); m.position.copy(pos); m.castShadow = true; padre.add(m); if (o.linea !== false) m.add(new THREE.Mesh(geo, contorno(o.w || O))); return m }
  const cad = new THREE.Group(); cad.position.y = 0.56; g.add(cad)
  const piernas = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.115, 0.02, 0); cad.add(p)
    pieza(p, new THREE.CapsuleGeometry(0.1, 0.3, 4, 12), st.pantalon, V(0, -0.24, 0))
    const z = pieza(p, new THREE.SphereGeometry(0.11, 14, 10), '#2B2F4A', V(0, -0.5, 0.05)); z.scale.set(1, 0.62, 1.45); return p })
  const tor = new THREE.Group(); cad.add(tor)
  const tronco = pieza(tor, new THREE.CapsuleGeometry(0.26, 0.2, 6, 20), st.ropa, V(0, 0.31, 0)); tronco.scale.set(1, 1, 0.84)
  const cadera = pieza(tor, new THREE.SphereGeometry(0.265, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), st.pantalon, V(0, 0.2, 0)); cadera.scale.set(1, 0.75, 0.86)
  if (st.logo) {
    const l = lienzo(128, 128); l.x.fillStyle = '#1F2A48'; redondo(l.x, 4, 4, 120, 120, 34); l.x.fill(); l.x.strokeStyle = '#F0A979'; l.x.lineWidth = 14; l.x.lineCap = l.x.lineJoin = 'round'; l.x.beginPath(); l.x.moveTo(34, 66); l.x.lineTo(56, 88); l.x.lineTo(94, 42); l.x.stroke(); l.t.needsUpdate = true
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshToonMaterial({ map: l.t, gradientMap: grad, transparent: true })); lg.position.set(0, 0.42, 0.228); tor.add(lg)
  }
  if (rol === 'cerrajero') { const cin = pieza(tor, new THREE.TorusGeometry(0.25, 0.03, 6, 24), '#3D4456', V(0, 0.08, 0), { linea: false }); cin.rotation.x = Math.PI / 2; cin.scale.set(1, 0.84, 1) }
  // Brazos: hombro y codo
  const brazos = [-1, 1].map(s => {
    const h = new THREE.Group(); h.position.set(s * 0.27, 0.55, 0); tor.add(h)
    pieza(h, new THREE.CapsuleGeometry(0.078, 0.2, 4, 12), st.ropa, V(0, -0.16, 0))
    const c = new THREE.Group(); c.position.y = -0.33; h.add(c)
    pieza(c, new THREE.CapsuleGeometry(0.072, 0.18, 4, 12), st.ropa, V(0, -0.14, 0))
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
  const nariz = pieza(cab, new THREE.SphereGeometry(Rc * 0.075, 10, 8), '#EDB48E', sobre(Rc, 0, -0.05, 0.99), { linea: false })
  const bocas = {}
  const bg = new THREE.Group(); enCara(bg, 0, -0.33, 1.003)
  const arco = (r, abierta) => { const gr = new THREE.Group(); if (abierta) { const f = new THREE.Mesh(new THREE.CircleGeometry(r, 20, Math.PI, Math.PI), plano('#7A2E3A')); gr.add(f) } const l = new THREE.Mesh(new THREE.TorusGeometry(r, Rc * 0.026, 5, 20, Math.PI), plano(LINEA)); l.rotation.z = Math.PI; gr.add(l); if (abierta) { const t = new THREE.Mesh(new THREE.BoxGeometry(r * 2, Rc * 0.045, 0.002), plano(LINEA)); gr.add(t) } return gr }
  bocas.contento = arco(Rc * 0.17, true)
  bocas.normal = arco(Rc * 0.11, false); bocas.normal.position.y = Rc * 0.04
  bocas.preocupado = arco(Rc * 0.1, false); bocas.preocupado.rotation.z = Math.PI; bocas.preocupado.position.y = -Rc * 0.06
  bocas.enfadado = arco(Rc * 0.12, false); bocas.enfadado.rotation.z = Math.PI; bocas.enfadado.scale.y = 0.5; bocas.enfadado.position.y = -Rc * 0.04
  { const s = new THREE.Group(); const f = new THREE.Mesh(new THREE.CircleGeometry(Rc * 0.1, 20), plano('#7A2E3A')); f.scale.y = 1.3; s.add(f); const l = new THREE.Mesh(new THREE.TorusGeometry(Rc * 0.1, Rc * 0.024, 5, 24), plano(LINEA)); l.scale.y = 1.3; s.add(l); bocas.sorpresa = s; s.position.y = -Rc * 0.03 }
  { const s = arco(Rc * 0.15, true); s.rotation.z = Math.PI; s.scale.y = 0.9; bocas.grito = s; s.position.y = -Rc * 0.1 }
  for (const k in bocas) bg.add(bocas[k])
  const p = { g, cad, tor, piernas, brazos, cb, cab, ojos, cejas, bocas, Rc, st, rol }
  if (rol === 'cerrajero') { const caj = pieza(brazos[0].c, new THREE.BoxGeometry(0.4, 0.22, 0.18), '#D2453A', V(0, -0.43, 0)); pieza(caj, new THREE.TorusGeometry(0.07, 0.015, 5, 12, Math.PI), '#20242E', V(0, 0.11, 0), { linea: false }); p.maletin = caj }
  return p
}

// Posturas de brazos: f = adelante, a = hacia fuera, cx = codo hacia delante, cz = codo hacia dentro (grados)
const POSES = {
  normal: { i: [4, 9, 12, 0], d: [4, 9, 12, 0] },
  cabeza: { i: [20, 148, 10, 92], d: [20, 148, 10, 92] },
  telefono: { i: [4, 9, 12, 0], d: [12, 82, 0, 128] },
  movil: { i: [4, 9, 12, 0], d: [72, 4, 92, 22] },
  sostiene: { i: [62, 12, 42, 12], d: [62, 12, 42, 12] },
  explica: { i: [4, 9, 12, 0], d: [40, 22, 75, 10] },
  señala: { i: [4, 9, 12, 0], d: [12, 88, 4, 0] },
  arriba: { i: [4, 9, 12, 0], d: [22, 135, 6, 0] },
  saluda: { i: [4, 9, 12, 0], d: [12, 150, 10, 28] },
  brazos: { i: [8, 40, 20, 0], d: [8, 40, 20, 0] },
  maletin: { i: [2, 6, 4, 0], d: [4, 9, 12, 0] },
  entrega: { i: [2, 6, 4, 0], d: [62, 16, 20, -6] },
}
function posar(p, pose, k = 1, prev = null, t = 0, opc = {}) {
  const A = POSES[pose] || POSES.normal, B = POSES[prev || pose] || A
  for (const b of p.brazos) {
    const lado = b.s < 0 ? 'i' : 'd', x = A[lado].map((v, j) => mix(B[lado][j], v, k))
    let [f, a, cx, cz] = x
    if (pose === 'saluda' && lado === 'd') cz += Math.sin(t * 11) * 24 * k
    if (pose === 'explica' && lado === 'd') { cx += Math.sin(t * 5) * 10; f += Math.sin(t * 2.5) * 6 }
    if (pose === 'cabeza') { a += Math.sin(t * 7) * 3 }
    if (opc.paso) f += Math.sin(opc.paso) * 24 * (lado === 'i' ? 1 : -1)
    b.h.rotation.set(-f * RAD, 0, b.s * a * RAD); b.c.rotation.set(-cx * RAD, 0, b.s * cz * RAD)
  }
}
function gesto(p, cual, t) {
  for (const k in p.bocas) p.bocas[k].visible = k === cual || (cual === 'sorpresa' && false)
  if (!p.bocas[cual]) p.bocas.normal.visible = true
  const C = { normal: [0, 0], contento: [8, 0.02], preocupado: [-22, 0.03], enfadado: [24, -0.01], sorpresa: [-8, 0.07], grito: [-18, 0.06] }[cual] || [0, 0]
  p.cejas.forEach(({ c, s }) => { c.rotation.z = s * C[0] * RAD; c.position.y = p.Rc * (Math.sin(0.33) + C[1]) })
  // Parpadeo
  const ciclo = (t + (p.rol ? 1.3 : 0)) % 3.7, cierra = ciclo < 0.12 ? 1 - Math.abs(ciclo - 0.06) / 0.06 : 0
  p.ojos.forEach(o => { o.scale.y = 1 - cierra * 0.9; o.scale.x = cual === 'sorpresa' || cual === 'grito' ? 1.15 : 1; o.scale.z = o.scale.x })
}

// ---------- objetos de la historia ----------
function factura(e) {
  const l = lienzo(512, 760), g = new THREE.Group()
  const m = new THREE.MeshLambertMaterial({ map: l.t, emissive: '#FFFFFF', emissiveMap: l.t, emissiveIntensity: 0.32, transparent: true, side: THREE.DoubleSide })
  const papel = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.68), m); g.add(papel)
  const dibuja = v => {
    const x = l.x; x.clearRect(0, 0, 512, 760)
    x.fillStyle = '#FFFDF8'; x.beginPath(); x.moveTo(0, 24); x.quadraticCurveTo(0, 0, 24, 0); x.lineTo(488, 0); x.quadraticCurveTo(512, 0, 512, 24); x.lineTo(512, 730)
    for (let i = 0; i < 16; i++) { x.lineTo(512 - i * 32 - 16, 760); x.lineTo(512 - (i + 1) * 32, 730) } x.closePath(); x.fill()
    x.fillStyle = '#8a7f6e'; x.font = '600 30px ui-monospace, "DejaVu Sans Mono", monospace'; x.fillText(String(e.titulo || 'PRESUPUESTO').toUpperCase(), 40, 70)
    x.fillStyle = '#E6DCCB'; for (let i = 0; i < 4; i++) { x.fillRect(40, 130 + i * 92, [300, 250, 330, 210][i], 22); x.fillRect(380, 130 + i * 92, 92, 22); x.fillRect(40, 178 + i * 92, 432, 3) }
    x.fillStyle = '#1F2A48'; x.font = GEIST(800, 40); x.fillText('TOTAL', 40, 560)
    x.font = ARCH(800, 124); x.textAlign = 'right'; x.fillText(miles(v), 480, 690); x.textAlign = 'left'
    l.t.needsUpdate = true
  }
  g.userData = { dibuja, ultimo: -1 }
  R.scene.add(g); g.visible = false
  return g
}
function movil() {
  const g = new THREE.Group(), l = lienzo(256, 512)
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.17, 0.014, 2, 0.01), toon('#1D212B')); g.add(cuerpo); g.scale.setScalar(1.35)
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.152), new THREE.MeshBasicMaterial({ map: l.t, toneMapped: false, color: new THREE.Color(1.05, 1.05, 1.05) })); pant.position.z = 0.0075; g.add(pant)
  const x = l.x
  x.fillStyle = '#F6F0E6'; x.fillRect(0, 0, 256, 512)
  x.fillStyle = '#FFFFFF'; redondo(x, 16, 30, 224, 46, 23); x.fill(); x.fillStyle = '#1F2A48'; x.font = GEIST(600, 22); x.fillText('cerrajero urgente', 34, 60)
  for (let i = 0; i < 3; i++) { x.fillStyle = '#FFFFFF'; redondo(x, 16, 96 + i * 120, 224, 104, 16); x.fill(); x.fillStyle = '#1F2A48'; x.font = GEIST(700, 22); x.fillText('Cerrajero 24 h', 30, 130 + i * 120); x.fillStyle = '#8a7f6e'; x.font = GEIST(500, 18); x.fillText('Abierto ahora', 30, 158 + i * 120); x.fillStyle = '#2E8B64'; redondo(x, 168, 136 + i * 120, 56, 40, 20); x.fill() }
  l.t.needsUpdate = true
  g.visible = false; R.scene.add(g); return g
}
function bocadillo() {
  const l = lienzo(512, 360), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: l.t, depthTest: false, transparent: true }))
  s.renderOrder = 10; s.visible = false; R.scene.add(s)
  s.userData.dibuja = txt => {
    const x = l.x; x.clearRect(0, 0, 512, 360); x.lineJoin = 'round'
    x.beginPath(); x.ellipse(256, 160, 220, 130, 0, 0, Math.PI * 2); x.moveTo(150, 250); x.lineTo(110, 345); x.lineTo(215, 270)
    x.fillStyle = '#FFFFFF'; x.fill(); x.lineWidth = 16; x.strokeStyle = LINEA; x.stroke()
    x.beginPath(); x.ellipse(256, 160, 212, 122, 0, 0, Math.PI * 2); x.fillStyle = '#FFFFFF'; x.fill()
    x.fillStyle = '#D2453A'; x.font = ARCH(900, 150); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 172); l.t.needsUpdate = true
  }
  return s
}
// La torre de precios plantada en la calle (en vertical cabe entera): la franja de lo normal crece,
// la cifra rueda y el cartel rojo de lo que le pidieron baja por la torre hasta su altura
function regla(tb) {
  const g = new THREE.Group(), X0 = -0.9, Z0 = 3.6
  const max = tb.max ?? Math.max(tb.hi, tb.tuyo || 0) * 1.15, Y = v => 0.25 + clamp(v / max) * 5.2
  g.position.set(X0, 0, Z0)
  const torre = new THREE.Mesh(new RoundedBoxGeometry(0.42, Y(max) + 0.1, 0.42, 2, 0.06), toon('#1F2A48')); torre.position.y = (Y(max) + 0.1) / 2; torre.add(new THREE.Mesh(torre.geometry, contorno(0.014))); torre.castShadow = true; g.add(torre)
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.2, 0.9, 2, 0.06), toon('#1F2A48')); base.position.y = 0.1; base.add(new THREE.Mesh(base.geometry, contorno(0.014))); g.add(base)
  for (let i = 1; i <= 10; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.02), plano('#F6F0E6')); m.position.set(-0.1, Y(max * i / 10), 0.215); g.add(m) }
  const franja = new THREE.Mesh(new RoundedBoxGeometry(0.56, 1, 0.56, 2, 0.05), toon('#F0A979', { emissive: '#F0A979', emissiveIntensity: 0.45 })); franja.add(new THREE.Mesh(franja.geometry, contorno(0.014))); franja.castShadow = true; g.add(franja)
  const cartel = (ancho, alto, pinta) => { const l = lienzo(512, Math.round(512 * alto / ancho)); const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshLambertMaterial({ map: l.t, emissive: '#FFFFFF', emissiveMap: l.t, emissiveIntensity: 0.5, transparent: true })); m.userData = { l, pinta, ultimo: null }; return m }
  const tarjeta = (x, w, h, fondo, r) => { x.fillStyle = fondo; redondo(x, 0, 0, w, h, r); x.fill() }
  // Cartel de lo normal, a la izquierda de la torre, con un brazo que lo une
  const normal = new THREE.Group(); normal.position.set(0, Y(tb.valor), 0.05); g.add(normal)
    const cn = cartel(0.95, 0.62, (x, v) => { tarjeta(x, 512, 331, '#F6F0E6', 36); x.fillStyle = '#1F2A48'; x.font = GEIST(700, 40); x.fillText('Lo normal', 36, 64); x.font = ARCH(800, 150); x.fillText(miles(v), 30, 210); x.fillStyle = '#8a7f6e'; x.font = GEIST(600, 32); x.fillText(String(tb.pie || ''), 36, 290) })
  cn.position.set(0.62, 0, 0.27); normal.add(cn)
  let tuyo = null
  if (tb.tuyo) {
    tuyo = new THREE.Group(); g.add(tuyo)
        const anillo = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.12, 0.52, 2, 0.03), toon('#D2453A')); anillo.add(new THREE.Mesh(anillo.geometry, contorno(0.012))); tuyo.add(anillo)
    const c2 = cartel(0.95, 0.62, (x, v) => { tarjeta(x, 512, 331, '#D2453A', 36); x.fillStyle = '#FFFFFF'; x.font = GEIST(700, 40); x.fillText('Le pidieron', 36, 64); x.font = ARCH(800, 150); x.fillText(miles(v), 30, 210); x.font = GEIST(600, 32); x.globalAlpha = .85; x.fillText(`${(tb.tuyo / tb.valor).toFixed(1).replace('.', ',')} veces lo normal`, 36, 290); x.globalAlpha = 1 })
    c2.position.set(-0.62, 0, 0.3); tuyo.add(c2); tuyo.userData.c = c2
  }
  const extremos = [[0, Y(0) + 0.02], [max, Y(max) + 0.16]].map(([v, y]) => { const c = cartel(0.5, 0.25, k => { tarjeta(k, 512, 256, '#F6F0E6', 60); k.fillStyle = '#1F2A48'; k.font = ARCH(800, 140); k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(miles(v), 256, 134); k.textAlign = 'left'; k.textBaseline = 'alphabetic' }); c.position.set(0, y + 0.18, 0.23); g.add(c); return c })
  extremos[0].visible = false
  // Pancarta con el título, colgada sobre la calle
  let panc = null
  if (false && tb.titulo) { panc = cartel(4.6, 0.9, x => { tarjeta(x, 512, 100, '#F6F0E6', 18); x.fillStyle = '#1F2A48'; const s = tb.titulo.length > 30 ? 36 : 42; x.font = ARCH(800, s); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tb.titulo, 256, 54); x.textAlign = 'left'; x.textBaseline = 'alphabetic' }); panc.position.set(-X0 + 1.2, 6.2, 0.3); g.add(panc) }
  R.scene.add(g); g.visible = false
  return { g, franja, normal, cn, tuyo, extremos, panc, Y, tb, X0, Z0 }
}
function notas(lista) {
  const f = R.cadenaNotas, sitios = [11, 17, 23]
  return lista.slice(0, 3).map((txt, i) => {
    const l = lienzo(512, 340), x = l.x
    x.fillStyle = '#FFFDF8'; redondo(x, 0, 0, 512, 340, 30); x.fill()
    x.fillStyle = '#F0A979'; redondo(x, 30, 34, 86, 86, 24); x.fill(); x.strokeStyle = '#1F2A48'; x.lineWidth = 12; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(52, 78); x.lineTo(70, 96); x.lineTo(98, 58); x.stroke()
    x.fillStyle = '#1F2A48'; x.font = ARCH(800, 46); partir(x, txt, 440).slice(0, 4).forEach((s, j) => x.fillText(s, 34, 178 + j * 50)); l.t.needsUpdate = true
    const g = new THREE.Group(), p = f[sitios[i]]; g.position.set(p.x, p.y - 0.04, p.z + 0.03)
    const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.36, 4), plano('#1B1F2A')); hilo.position.y = -0.18; g.add(hilo)
    const c = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.7), new THREE.MeshLambertMaterial({ map: l.t, emissive: '#FFFFFF', emissiveMap: l.t, emissiveIntensity: 0.5, transparent: true, side: THREE.DoubleSide })); c.position.y = -0.36 - 0.35; g.add(c)
    R.scene.add(g); g.visible = false
    return { g, c }
  })
}

// =====================================================================================================
// El director: reparte cada escena en tomas de 1,5-2 s, con la cámara siempre en movimiento
function planear() {
  const esc = R.g.escenas
  R.planes = esc.map((e, i) => {
    const d = e.fin - e.ini, set = e.set || 'portal', q = e.quien || {}
    const tipo = i === 0 ? 'inicio' : e.objeto === 'factura' ? 'factura' : e.tablero ? 'regla' : e.notas?.length ? 'notas' : i === esc.length - 1 ? 'cierre' : q.accion === 'telefono' ? 'telefono' : 'charla'
    const ev = {}
    if (tipo === 'inicio') { ev.portazo = Math.min(1.9, d * 0.34); ev.grito = ev.portazo + 0.35 }
    if (tipo === 'factura') { ev.llega = Math.min(1.25, d * 0.2); ev.cifra = ev.llega + 0.3 }
    if (tipo === 'regla') { ev.franja = 0.3; ev.normal = 0.8; ev.tuyo = Math.min(2.6, d * 0.45) }
    if (tipo === 'notas') ev.notas = [0.6, 1.3, 2.0]
    if (tipo === 'cierre') ev.rotulo = Math.min(1.2, d * 0.3)
    return { tipo, ev, tomas: tomas(tipo, d, ev, e, i) }
  })
}

// Cada toma: de dónde a dónde va la cámara (posición, punto al que mira y apertura)
function tomas(tipo, d, ev, e, i) {
  const P = () => cabeza(R.paco), PO = () => R.otro ? cabeza(R.otro) : P()
  const lista = []
  const toma = (dur, f, entera) => lista.push({ dur, f, entera })
  const alrededor = (a0, a1, dist, alto, mira) => k => { const a = R.paco.g.rotation.y + mix(a0, a1, k), c = mira(); return { p: V(c.x + Math.sin(a) * dist, c.y + alto, c.z + Math.cos(a) * dist), t: c, fov: 40 } }
  if (tipo === 'inicio') {
    const t1 = ev.portazo - 0.12
    toma(t1, k => { const kk = easeIO(k); return { p: vmix(V(-2.4, 8.6, 7.4), V(1.5, 1.6, 5.4), kk), t: vmix(V(0.6, 4.4, 1.2), V(0.1, 1.5, 0.6), kk), fov: mix(52, 40, kk) } })
    toma(1.05, k => ({ p: vmix(V(-1.9, 0.55, 2.4), V(-1.75, 0.6, 2.2), k), t: V(0.1, 1.6, 0.1), fov: 46 }))
    toma(d - t1 - 1.05, k => { const c = P(); return { p: c.clone().add(V(0.3 - k * 0.15, 0.1, 3.3 - ease(k) * 0.35)), t: c.clone().add(V(0.14, 0.12, 0)), fov: 36 } })
  } else if (tipo === 'telefono') {
    // Primero mira el móvil (toma por encima del hombro a la pantalla), luego se lo lleva a la oreja
    const m = d * 0.55
    toma(m * 0.45, alrededor(0.5, 0.3, 2.7, -0.1, () => P().add(V(0, -0.35, 0))))
    toma(m * 0.55, k => { const f = R.movil.position.clone(), c = P(); return { p: c.clone().add(V(0.78 - k * 0.06, 0.42, -0.78 + k * 0.1)), t: f.clone().add(V(-0.05, 0.02, 0)), fov: 32 } })
    toma((d - m) * 0.5, k => { const c = P(); return { p: c.clone().add(V(0.9 - k * 0.3, -0.05, 2.2 - k * 0.2)), t: c.clone().add(V(0.05, -0.1, 0)), fov: 36 } })
    toma((d - m) * 0.5, k => { const c = P(); return { p: c.clone().add(V(-0.5 + k * 0.3, -1.0, 2.3)), t: c.clone().add(V(0, 0.1, 0)), fov: 42 } })
  } else if (tipo === 'factura') {
    toma(ev.llega + 0.1, k => ({ p: vmix(V(3.8, 1.5, 5.6), V(3.2, 1.45, 5.0), k), t: V(1.1, 1.3, 1.3), fov: 44 }))
    toma(Math.max(Math.min(1.9, d * 0.32), Math.min(d - ev.llega - 0.1, ev.cifra + 1.25 - ev.llega - 0.1)), k => { const f = R.factura.position; return { p: f.clone().add(V(0.32 - k * 0.12, 0.08, 1.5 - ease(k) * 0.25)), t: f.clone().add(V(0, -0.13, 0)), fov: 38 } })
    const resto = Math.max(0.01, d - ev.llega - 0.1 - Math.max(Math.min(1.9, d * 0.32), Math.min(d - ev.llega - 0.1, ev.cifra + 1.25 - ev.llega - 0.1)))
    toma(resto * 0.5, k => { const c = P(); return { p: c.clone().add(V(-0.45 + k * 0.15, 0.05, 2.7 - k * 0.3)), t: c.clone().add(V(0.05, -0.25, 0)), fov: 36 } })
    toma(resto * 0.5, alrededor(-0.5, -0.25, 3.2, 0.2, () => vmix(P(), PO(), 0.5).add(V(0, -0.45, 0))))
  } else if (tipo === 'regla') {
    // De frente a lo normal; la cámara sube por la torre mientras baja el cartel rojo; el cartel rojo; y la torre entera desde abajo
    const rg = R.regla, X = rg.X0, Z = rg.Z0, yn = rg.Y(rg.tb.valor), yt = rg.tb.tuyo ? rg.Y(rg.tb.tuyo) : yn + 2
    const t1 = Math.min(1.8, ev.tuyo - 0.5), t2 = ev.tuyo - t1 + 0.75, resto = d - t1 - t2
    toma(t1, k => ({ p: vmix(V(X + 0.55, yn + 0.1, 7.6), V(X + 0.45, yn, 7.2), ease(k)), t: V(X + 0.42, yn - 0.2, Z), fov: 50 }))
    toma(t2, k => { const kk = easeIO(k); return { p: vmix(V(X + 0.35, yn, 7.5), V(X - 0.3, yt - 0.3, 7.6), kk), t: vmix(V(X + 0.3, yn, Z), V(X - 0.35, yt - 0.1, Z), kk), fov: 50 } })
    toma(resto * 0.42, k => ({ p: vmix(V(X - 0.6, yt + 0.15, 7.3), V(X - 0.5, yt + 0.1, 6.8), ease(k)), t: V(X - 0.45, yt - 0.05, Z), fov: 46 }))
    toma(resto * 0.58, k => ({ p: vmix(V(X + 1.0, 0.55, 7.8), V(X + 0.7, 0.5, 7.5), k), t: V(X - 0.15, 2.9, Z), fov: 58 }), true)
  } else if (tipo === 'notas') {
    const N = R.notas || []
    toma(Math.min(1.7, d * 0.3), k => ({ p: vmix(V(0.9, 1.2, 5.6), V(0.4, 1.9, 6.6), easeIO(k)), t: vmix(V(0.2, 1.3, 2.0), V(0.1, 3.0, 1.0), easeIO(k)), fov: 50 }))
    const resto = d - Math.min(1.7, d * 0.3), n = Math.max(1, N.length)
    N.forEach((nt, j) => toma(resto / (n + 0.6), k => { const c = nt.g.position.clone().add(V(0, -0.76, 0)); return { p: c.clone().add(V(0.45 - k * 0.5, -0.35, 3.2 - k * 0.25)), t: c.clone().add(V(0, -0.15, 0)), fov: 38 } }))
    toma(resto * 0.6 / (n + 0.6), k => ({ p: V(0.3 + k * 0.3, 2.1, 7.2 + k * 0.3), t: V(0.1, 2.4, 1.0), fov: 56 }))
  } else if (tipo === 'cierre') {
    const t1 = ev.rotulo - 0.1
    toma(t1, k => { const c = P(); return { p: c.clone().add(V(0.5 - k * 0.2, -0.25, 3.0 - k * 0.2)), t: c.clone().add(V(0.1, -0.2, 0)), fov: 40 } })
    toma(Math.min(1.6, (d - t1) * 0.4), k => ({ p: V(5.0 + k * 0.3, 1.9, 7.6 - k * 0.5), t: V(5.4, 2.2, 0.1), fov: 44 }))
    toma(d - t1 - Math.min(1.6, (d - t1) * 0.4), k => { const kk = easeIO(k); return { p: vmix(V(1.8, 1.7, 5.0), V(2.6, 7.6, 7.7), kk), t: vmix(V(0.8, 1.5, 0.5), V(3.0, 2.0, -0.5), kk), fov: mix(42, 56, kk) } })
  } else {
    const n = Math.max(2, Math.round(d / 1.8)), dd = d / n
    const T = [alrededor(0.4, 0.15, 2.8, 0.0, () => P().add(V(0, -0.4, 0))), k => { const c = P(); return { p: c.clone().add(V(0.2, 0, 1.4 - k * 0.2)), t: c, fov: 36 } }, alrededor(-0.35, -0.1, 4.5, 0.8, () => P().add(V(0, -0.6, 0)))]
    for (let j = 0; j < n; j++) toma(dd, T[j % T.length])
  }
  const APOYO = [
    k => { const c = P(); return { p: vmix(V(c.x - 2.2, 5.2, 7.6), V(c.x - 1.6, 4.6, 7.4), k), t: c.clone().add(V(0, -0.9, 0)), fov: 48 } },
    alrededor(-0.6, -0.25, 2.9, -0.55, () => P().add(V(0, -0.2, 0))),
    k => { const c = P(); return { p: c.clone().add(V(1.3 - k * 0.3, -0.35, 2.6)), t: c.clone().add(V(-0.2, -0.3, 0)), fov: 42 } },
  ]
  const out = []
  lista.forEach((x, j) => {
    if (x.dur <= 2.4 || (x.entera && x.dur < 3.4)) return out.push(x)
    const n = Math.ceil(x.dur / 1.9), dd = x.dur / n
    out.push({ dur: dd, f: k => x.f(k / n) })
    for (let m = 1; m < n; m++) out.push({ dur: dd, f: APOYO[(m + i + j) % APOYO.length] })
  })
  let a = 0; out.forEach(x => { x.ini = a; a += x.dur })
  return out
}
function cabeza(p) { return p.cb.getWorldPosition(new THREE.Vector3()) }

// =====================================================================================================
// Animación de la historia según t
function escenaEn(t) { const E = R.g.escenas; let i = 0; E.forEach((e, k) => { if (t >= e.ini) i = k }); return i }
function pintar(t) {
  if (!R) return
  const E = R.g.escenas, i = escenaEn(t), e = E[i], l = Math.max(0, t - e.ini), d = e.fin - e.ini, pl = R.planes[i], ev = pl.ev
  if (R.primera) { R.primera = false; R.bocadillo.userData.dibuja((e.quien?.grita || E.find(x => x.quien?.grita)?.quien?.grita || '¡NO!').replace(/\s+/g, ' ')) ; refrescarCarteles(true) }
  const paco = R.paco, q = e.quien || {}
  // --- Paco ---
  let pose = q.accion || 'normal', expr = q.expresion || 'normal', paso = 0
  const base = V(0.35, 0.15, 1.2)
  paco.g.position.copy(base); paco.g.rotation.y = 0
  if (pl.tipo === 'inicio') {
    const sale = clamp(l / Math.max(0.5, ev.portazo - 0.35))
    paco.g.position.copy(vmix(V(0.05, 0.15, -1.1), base, easeIO(sale)))
    if (sale < 1) { paso = l * 9; pose = 'normal'; expr = 'contento' }
    if (l < ev.portazo + 0.25) { pose = sale < 1 ? 'normal' : 'normal'; expr = l > ev.portazo ? 'sorpresa' : 'contento' }
    else expr = q.grita ? 'grito' : expr
    paco.g.rotation.y = sale < 1 ? 0 : -0.5 * ease((l - ev.portazo) / 0.3) + 0.5 * ease((l - ev.portazo - 0.6) / 0.5)
  }
  if (pl.tipo === 'factura') { pose = l < ev.llega + 0.15 ? 'normal' : 'sostiene'; if (l < ev.cifra + 0.4) expr = 'normal'; paco.g.rotation.y = 0.3 }
  if (pl.tipo === 'regla') { paco.g.position.set(-2.15, 0.15, 3.35); paco.g.rotation.y = 0.45; pose = 'arriba' }
  if (pl.tipo === 'notas') { paco.g.position.set(0.15, 0.15, 2.0); paco.g.rotation.y = 0.1 }
  if (pl.tipo === 'cierre') paco.g.rotation.y = 0.15
  const kpose = ease(l / 0.35)
  const antes = i > 0 ? (E[i - 1].quien?.accion || 'normal') : 'normal'
  let kp = kpose, prev = antes
  if (pl.tipo === 'inicio') { prev = 'normal'; kp = ease((l - ev.portazo - 0.25) / 0.3); if (kp <= 0) pose = 'normal' }
  if (pl.tipo === 'telefono' && l < d * 0.55) { pose = 'movil'; prev = antes }
  if (pl.tipo === 'telefono' && l >= d * 0.55) { prev = 'movil'; kp = ease((l - d * 0.55) / 0.35) }
  posar(paco, pose, kp, prev, t, { paso })
  gesto(paco, expr, t)
  // Respira, y al cambiar de gesto la cabeza da un pequeño salto
  const salto = back(clamp(l / 0.3)); paco.cab.scale.setScalar(0.94 + salto * 0.06)
  paco.cad.position.y = 0.56 + Math.sin(t * 2.2) * 0.006 + (paso ? Math.abs(Math.sin(paso)) * 0.03 : 0)
  paco.piernas.forEach((p, j) => p.rotation.x = paso ? Math.sin(paso + j * Math.PI) * 0.5 : 0)
  paco.cb.rotation.set(Math.sin(t * 1.3) * 0.03, Math.sin(t * 0.9) * 0.08, Math.sin(t * 1.1) * 0.03)
  if (pl.tipo === 'inicio' && l > ev.portazo) paco.cb.rotation.x -= 0.15 * ease((l - ev.portazo) / 0.3)
  // --- El otro (el cerrajero): llega andando con el maletín y entrega el presupuesto ---
  if (R.otro) {
    const o = R.otro, en = E.findIndex(x => x.otro), li = t - (E[en]?.ini ?? 0)
    o.g.visible = i >= en && en >= 0 && (i === en || pl.tipo !== 'cierre')
    if (o.g.visible) {
      const ll = i === en ? li : 99, lleg = i === en ? R.planes[en].ev.llega : 0
      const k = clamp(ll / Math.max(0.4, lleg))
      o.g.position.copy(vmix(V(4.6, 0.15, 2.3), V(1.55, 0.15, 1.75), easeIO(k)))
      o.g.rotation.y = k < 1 ? -Math.PI / 2 + 0.3 : -0.75
      const ps = k < 1 ? ll * 9 : 0
      posar(o, k < 1 ? 'maletin' : ll < lleg + 0.5 ? 'entrega' : 'maletin', ease((ll - lleg) / 0.25), 'maletin', t, { paso: ps })
      o.piernas.forEach((p, j) => p.rotation.x = ps ? Math.sin(ps + j * Math.PI) * 0.5 : 0)
      o.cad.position.y = 0.56 + (ps ? Math.abs(Math.sin(ps)) * 0.03 : Math.sin(t * 2) * 0.005)
      gesto(o, i === en ? (e.otro?.expresion || 'contento') : 'contento', t)
      o.cb.rotation.set(0, Math.sin(t * 0.8) * 0.06, 0)
    }
  }
  // --- La puerta: abierta al principio, portazo con rebote ---
  const e0 = R.planes[0].ev.portazo ?? -1
  let ang = 0
  if (e0 > 0) { const lt = t - E[0].ini; ang = lt < e0 - 0.2 ? 1.35 : lt < e0 ? mix(1.35, 0, easeIO((lt - (e0 - 0.2)) / 0.2)) : Math.sin((lt - e0) * 30) * 0.05 * Math.exp(-(lt - e0) * 7) }
  R.puerta.rotation.y = ang; R.pasillo.intensity = clamp(ang / 1.35) * 4
  R.polvo.uniforms.uTau.value = e0 > 0 ? t - E[0].ini - e0 : -1
  // --- El móvil en la mano de Paco ---
  R.movil.visible = pose === 'telefono' || pose === 'movil'
  if (R.movil.visible) { const m = paco.brazos[1].mano.getWorldPosition(V(0, 0, 0)), c = cabeza(paco); R.movil.position.copy(vmix(m, c, 0.12)); R.movil.up.set(0, 1, 0); R.movil.lookAt(c.x, R.movil.position.y + (pose === 'movil' ? 0.25 : 0), c.z) }
  // --- El presupuesto ---
  if (R.factura) {
    const f = R.factura, fi = E.findIndex(x => x.objeto === 'factura'), lf = t - E[fi].ini, evf = R.planes[fi].ev
    f.visible = i === fi && lf > evf.llega - 0.2
    if (f.visible) {
      const k = ease((lf - evf.llega + 0.2) / 0.5), manos = vmix(paco.brazos[0].mano.getWorldPosition(V(0, 0, 0)), paco.brazos[1].mano.getWorldPosition(V(0, 0, 0)), 0.5)
      const delOtro = R.otro ? R.otro.brazos[1].mano.getWorldPosition(V(0, 0, 0)) : manos
      f.position.copy(vmix(delOtro, manos.add(V(0, 0.2, 0.09)), k)); f.rotation.set(-0.15 + Math.sin(t * 2) * 0.03, 0.3 + Math.sin(t * 1.4) * 0.04, (1 - k) * 0.5)
      const v = (e.cifra || 0) * easeIO((lf - evf.cifra) / 1.1); if (Math.round(v) !== f.userData.ultimo) { f.userData.ultimo = Math.round(v); f.userData.dibuja(v) }
    }
  }
  // --- El bocadillo del grito ---
  const bo = R.bocadillo; bo.visible = pl.tipo === 'inicio' && !!q.grita && l > ev.grito
  if (bo.visible) { const k = back(clamp((l - ev.grito) / 0.3)); bo.position.copy(cabeza(paco).add(V(0.3, 0.5, 0.3))); bo.scale.set(0.56 * k, 0.4 * k, 1); bo.material.rotation = Math.sin(t * 9) * 0.04 }
  // --- La torre de precios: se hunde en la nieve al pasar a la escena siguiente ---
  const rg = R.regla
  if (rg) {
    const ri = E.findIndex(x => x.tablero), lr = t - E[ri].ini, evr = R.planes[ri].ev, sig = ri + 1 < E.length ? E[ri + 1].ini : 1e9
    const sal = ease((t - sig) / 0.6)
    rg.g.visible = i >= ri && sal < 1; rg.g.position.y = -sal * 6.5
    if (rg.g.visible) {
      const sube = ease((lr - evr.franja) / 0.7), a = rg.Y(rg.tb.lo), b = rg.Y(rg.tb.hi), alto = Math.max(0.01, (b - a) * sube)
      rg.franja.scale.set(1, alto, 1); rg.franja.position.set(0, a + alto / 2, 0)
      const kn = back(clamp((lr - evr.normal) / 0.45)); rg.normal.scale.setScalar(Math.max(0.001, kn))
      pintaCartel(rg.cn, rg.tb.valor * easeIO((lr - evr.normal - 0.1) / 1.0))
      if (rg.tuyo) { const kt = clamp((lr - evr.tuyo) / 0.35), yt = rg.Y(rg.tb.tuyo), rebote = kt >= 1 ? Math.sin((lr - evr.tuyo - 0.35) * 26) * 0.06 * Math.exp(-(lr - evr.tuyo - 0.35) * 6) : 0
        rg.tuyo.visible = kt > 0; rg.tuyo.position.set(0, yt + (1 - easeIO(kt)) * 2.6 + rebote, 0.05); pintaCartel(rg.tuyo.userData.c, rg.tb.tuyo * easeIO((lr - evr.tuyo - 0.2) / 0.9)) }
    }
  }
  // --- Las notas colgadas de la guirnalda ---
  if (R.notas) {
    const ni = E.findIndex(x => x.notas?.length), ln = t - E[ni].ini, evn = R.planes[ni].ev
    R.notas.forEach((n, j) => { const k = clamp((ln - evn.notas[j]) / 0.5); n.g.visible = i === ni && k > 0; n.g.scale.y = Math.max(0.001, back(k)); n.g.rotation.z = Math.sin(t * 1.6 + j) * 0.05 + (1 - k) * 0.3 })
  }
  // --- El rótulo de la tienda se enciende al final ---
  const ci = R.planes.findIndex(p => p.tipo === 'cierre'), lc = ci >= 0 ? t - E[ci].ini - R.planes[ci].ev.rotulo : -1
  const on = lc < 0 ? 0 : lc < 0.35 ? (Math.sin(lc * 70) > 0 ? 0.7 : 0.1) : 1
  R.rotulo.m.color.setScalar(0.16 + on * 1.05); R.rotulo.esc.material.color.setScalar(0.3 + on * 0.75); R.tiendaLuz.intensity = on * 2.5
  // Estrellas que giran despacio
  R.estrellas.forEach((s, j) => s.rotation.y = Math.PI / 2 + Math.sin(t * 0.8 + j) * 0.5)
  // --- Cámara ---
  camara(t, i, l)
  R.nieve.uniforms.uT.value = t + 20
  const esc = (H * R.PR / 2) / Math.tan(R.cam.fov * RAD / 2); R.nieve.uniforms.uEsc.value = esc; R.polvo.uniforms.uEsc.value = esc
  R.comp.render()
}
const ultimoCartel = new Map()
function pintaCartel(m, v) { const u = m.userData, r = v == null ? null : Math.round(v); if (u.ultimo === r) return; u.ultimo = r; const l = u.l; l.x.clearRect(0, 0, l.c.width, l.c.height); u.pinta(l.x, v); l.t.needsUpdate = true }
function refrescarCarteles() { const rg = R.regla; if (!rg) return; rg.extremos.forEach(c => pintaCartel(c, 0)); if (rg.panc) pintaCartel(rg.panc, 0) }

function camara(t, i, l) {
  const pl = R.planes[i]; let tm = pl.tomas[pl.tomas.length - 1]
  for (const x of pl.tomas) if (l >= x.ini && l < x.ini + x.dur) { tm = x; break }
  const k = clamp((l - tm.ini) / Math.max(0.01, tm.dur)), c = tm.f(k)
  // Cámara al hombro: un vaivén suave, y una sacudida en los golpes
  const s = V(Math.sin(t * 1.7) * 0.012 + Math.sin(t * 3.1) * 0.006, Math.sin(t * 2.3) * 0.01, 0)
  const golpes = []
  const p0 = R.planes[0].ev.portazo; if (p0) golpes.push(R.g.escenas[0].ini + p0)
  R.planes.forEach((p, j) => { if (p.ev.tuyo) golpes.push(R.g.escenas[j].ini + p.ev.tuyo + 0.35) })
  for (const g of golpes) { const x = t - g; if (x > 0 && x < 0.35) { const a = (1 - x / 0.35) * 0.05; s.x += Math.sin(x * 90) * a; s.y += Math.cos(x * 70) * a * 0.6 } }
  // Empujón al empezar cada toma (entra con energía y se asienta)
  if (c.p.z > 7.9) c.p.z = 7.9
  const emp = 1 - ease(k * 3.2), dir = c.t.clone().sub(c.p)
  R.cam.position.copy(c.p).add(s).addScaledVector(dir, -emp * 0.08)
  R.cam.fov = c.fov || 42; R.cam.updateProjectionMatrix(); R.cam.lookAt(c.t.clone().add(s.multiplyScalar(0.5)))
}

function sonidos(g) {
  const out = [], E = g.escenas
  R.planes.forEach((p, j) => {
    const e = E[j], ev = p.ev
    if (ev.portazo) out.push({ t: e.ini + ev.portazo, s: 'golpe', vol: 1.1 })
    if (ev.grito) out.push({ t: e.ini + ev.grito, s: 'pop', vol: 0.9 })
    if (ev.cifra) { out.push({ t: e.ini + ev.llega, s: 'pop', vol: 0.6 }); out.push({ t: e.ini + ev.cifra + 1.1, s: 'golpe', vol: 0.8 }) }
    if (ev.normal) out.push({ t: e.ini + ev.normal, s: 'pop', vol: 0.7 }), out.push({ t: e.ini + ev.normal + 1.1, s: 'ding', vol: 0.6 })
    if (ev.tuyo && e.tablero?.tuyo) out.push({ t: e.ini + ev.tuyo + 0.35, s: 'golpe', vol: 1 })
    if (ev.notas) ev.notas.forEach(x => out.push({ t: e.ini + x, s: 'pop', vol: 0.6 }))
    if (ev.rotulo) out.push({ t: e.ini + ev.rotulo, s: 'ding', vol: 0.7 })
  })
  return out
}

window.MUNDO = { puede, preparar, pintar, sonidos, _R: () => R, POSES, posar, cabeza }
