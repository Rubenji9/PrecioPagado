// El motor de los mundos 3D: prepara la escena, el director reparte las tomas y pintar(t) dibuja cada fotograma.
// Todo depende solo de t: cada fotograma sale igual aunque se pinte dos veces o en otro orden.
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { THREE, R, W, H, V, vmix, mix, clamp, ease, easeIO, back, RAD, ESTILOS, personaje, posar, gesto, cabeza, mano, andar, pintaCartel, rebote } from './nucleo.js'
import { factura, movil, bocadillo, torre, notas } from './objetos.js'

const MUNDOS = {}
export function registrar(m) { for (const s of m.sets) MUNDOS[s] = m }
const setDe = e => e.set || 'portal'
// El mundo de un vídeo: el de su primer decorado que no sea el tablero (el tablero sale dentro de ese mundo)
export const principal = g => g.escenas.map(setDe).find(s => s !== 'tablero') || 'portal'

let gl = null
export function puede(g) {
  if (gl === null) { try { gl = !!document.createElement('canvas').getContext('webgl2') } catch (e) { gl = false } }
  const p = principal(g)
  return gl && (g.estilo || 1) >= 3 && g.escenas.length > 1 && !!MUNDOS[p] && g.escenas.every(e => e.tipo === 'plano' && [p, 'tablero'].includes(setDe(e)))
}

// Qué tiempo hace: la luz del guion, y nieve, lluvia o fiestas según el momento de la historia y el mes
function clima(g) {
  const e0 = g.escenas.find(e => e.luz) || g.escenas[0], luz = e0.luz || 'dia', amb = e0.clima || ''
  const hoy = new Date(Date.now() + 3600e3), mes = hoy.getUTCMonth() + 1, dia = hoy.getUTCDate()
  return { luz: amb === 'lluvia' ? 'lluvia' : luz, nieve: amb === 'nieve' || (!amb && luz === 'noche' && [12, 1, 2].includes(mes)), lluvia: amb === 'lluvia', sol: amb === 'sol', fiesta: mes === 12 || (mes === 1 && dia <= 6), mes }
}

export function preparar(g, padre) {
  for (const k in R) delete R[k]
  const canvas = document.createElement('canvas'); canvas.id = 'mundo3d'
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px'
  padre.insertBefore(canvas, padre.querySelector('.fondo'))
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  const PR = Number(window.PP_MUNDO_RES || 0.75)
  renderer.setPixelRatio(PR); renderer.setSize(W, H, false)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0
  const scene = new THREE.Scene()
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.05, 400)
  const rt = new THREE.WebGLRenderTarget(W * PR, H * PR, { type: THREE.HalfFloatType, samples: Number(window.PP_MUNDO_MSAA ?? 4) })
  const comp = new EffectComposer(renderer, rt); comp.setPixelRatio(PR); comp.setSize(W, H)
  comp.addPass(new RenderPass(scene, cam))
  const bloom = new UnrealBloomPass(new THREE.Vector2(W * PR / 2, H * PR / 2), 0.7, 0.5, 1.0); comp.addPass(bloom)
  comp.addPass(new OutputPass())
  const E = g.escenas, set = principal(g)
  // Lo que Paco busca en el móvil sale de la voz («cerrajero urgente»)
  const busca = E.map(e => String(e.voz || '').match(/«([^»]{3,30})»/)?.[1]).find(Boolean)
  Object.assign(R, { g, renderer, scene, cam, comp, bloom, PR, caidas: [], polvos: [], set, clima: clima(g), busqueda: busca, resultado: busca ? 'Servicio 24 h' : 'Servicio 24 h' })
  R.mundo = MUNDOS[set].construir(E.find(e => setDe(e) === set), g)
  const M = R.mundo
  R.paco = personaje(ESTILOS.nuestro); R.paco.g.position.copy(M.paco.p); scene.add(R.paco.g); M.vestir?.(R.paco)
  const otro = E.find(e => e.otro)?.otro
  if (otro) { R.otro = personaje(ESTILOS[otro.rol] || ESTILOS.tecnico, otro.rol); R.otro.g.position.copy(M.otro.p); R.otro.g.visible = false; scene.add(R.otro.g) }
  const ef = E.find(e => e.objeto === 'factura'); if (ef) R.factura = factura(ef)
  const et = E.find(e => e.tablero); if (et) R.torre = torre(et.tablero, M.torre)
  const en = E.find(e => e.notas?.length); if (en) R.notas = notas(en.notas, M.notas)
  const grito = E.find(e => e.quien?.grita)?.quien?.grita; if (grito) R.bocadillo = bocadillo(String(grito).replace(/\s+/g, ' '))
  if (E.some(e => ['telefono', 'llama'].includes(e.quien?.accion))) R.movil = movil()
  R.planes = planear()
}

// =====================================================================================================
// El director: qué pasa en cada escena (tipo y momentos) y sus tomas de 1,5-2 s, con la cámara siempre en movimiento
function planear() {
  const E = R.g.escenas, M = R.mundo
  return E.map((e, i) => {
    const d = e.fin - e.ini, q = e.quien || {}
    const base = e.tablero ? 'regla' : e.notas?.length ? 'notas' : i === 0 ? 'inicio' : e.objeto === 'factura' ? 'factura' : ['telefono', 'llama'].includes(q.accion) ? 'telefono' : i === E.length - 1 ? 'cierre' : 'charla'
    const tipo = (setDe(e) !== 'tablero' && M.tipo?.(e, i, E)) || base
    const ev = {}
    if (tipo === 'inicio') { ev.reacciona = 0.35; ev.grito = Math.min(1.75, d * 0.3) + 0.3 }
    if (tipo === 'factura') { ev.llega = Math.min(1.25, d * 0.2); ev.cifra = ev.llega + 0.3 }
    if (tipo === 'regla') { ev.franja = 0.3; ev.normal = 0.8; ev.tuyo = Math.min(2.6, d * 0.45) }
    if (tipo === 'notas') ev.notas = [0.6, 1.3, 2.0]
    if (tipo === 'cierre') ev.rotulo = Math.min(1.2, d * 0.3)
    M.eventos?.(tipo, e, d, ev, i)
    return { tipo, ev, tomas: partir(M.tomas?.(tipo, e, d, ev, ayuda(i)) || tomas(tipo, e, d, ev, i), i) }
  })
}
const P = () => R.paco && R.paco.g.visible !== false ? cabeza(R.paco) : (R.mundo.vista?.centro || V(0, 1.6, 1.2)).clone()
const PO = () => R.otro ? cabeza(R.otro) : P()
const alrededor = (a0, a1, dist, alto, mira) => k => { const a = (R.paco?.g.rotation.y || 0) + mix(a0, a1, k), c = mira(); return { p: V(c.x + Math.sin(a) * dist, c.y + alto, c.z + Math.cos(a) * dist), t: c, fov: 40 } }
function ayuda(i) { const lista = []; return { lista, toma: (dur, f, entera) => lista.push({ dur, f, entera }), P, PO, alrededor, i } }

function tomas(tipo, e, d, ev, i) {
  const M = R.mundo, P0 = M.paco.p, lista = [], toma = (dur, f, entera) => lista.push({ dur, f, entera })
  if (tipo === 'inicio') {
    // Grúa que baja hasta Paco, primer plano con el grito y tomas de apoyo
    const t1 = Math.min(1.75, d * 0.3), alta = M.vista?.alta || [P0.clone().add(V(-2.2, 6.0, 6.0)), P0.clone().add(V(0.2, 2.6, 0))]
    toma(t1, k => { const kk = easeIO(k), c = P(); return { p: vmix(alta[0], c.clone().add(V(1.0, -0.15, 3.4)), kk), t: vmix(alta[1], c.clone().add(V(0.05, -0.35, 0)), kk), fov: mix(52, 42, kk) } })
    toma(Math.min(2.0, d - t1), k => { const c = P(); return { p: c.clone().add(V(0.3 - k * 0.15, 0.1, 3.3 - ease(k) * 0.35)), t: c.clone().add(V(0.14, 0.12, 0)), fov: 36 } })
    if (d - t1 - 2.0 > 0.2) toma(d - t1 - 2.0, alrededor(-0.5, -0.2, 3.0, -0.5, () => P().add(V(0, -0.2, 0))))
  } else if (tipo === 'telefono') {
    const m = d * 0.55
    toma(m * 0.45, alrededor(0.5, 0.3, 2.7, -0.1, () => P().add(V(0, -0.35, 0))))
    toma(m * 0.55, k => { const f = R.movil.position.clone(), c = P(); return { p: c.clone().add(V(0.78 - k * 0.06, 0.42, -0.78 + k * 0.1)), t: f.clone().add(V(-0.05, 0.02, 0)), fov: 32 } })
    toma((d - m) * 0.5, k => { const c = P(); return { p: c.clone().add(V(0.9 - k * 0.3, -0.05, 2.2 - k * 0.2)), t: c.clone().add(V(0.05, -0.1, 0)), fov: 36 } })
    toma((d - m) * 0.5, k => { const c = P(); return { p: c.clone().add(V(-0.5 + k * 0.3, -1.0, 2.3)), t: c.clone().add(V(0, 0.1, 0)), fov: 42 } })
  } else if (tipo === 'factura') {
    const papel = Math.max(Math.min(1.9, d * 0.32), Math.min(d - ev.llega - 0.1, ev.cifra + 1.25 - ev.llega - 0.1))
    toma(ev.llega + 0.1, k => ({ p: vmix(P0.clone().add(V(3.45, 1.35, 4.4)), P0.clone().add(V(2.85, 1.3, 3.8)), k), t: P0.clone().add(V(0.75, 1.15, 0.1)), fov: 44 }))
    toma(papel, k => { const f = R.factura.position; return { p: f.clone().add(V(0.32 - k * 0.12, 0.08, 1.5 - ease(k) * 0.25)), t: f.clone().add(V(0, -0.13, 0)), fov: 38 } })
    const resto = Math.max(0.01, d - ev.llega - 0.1 - papel)
    toma(resto * 0.5, k => { const c = P(); return { p: c.clone().add(V(-0.45 + k * 0.15, 0.05, 2.7 - k * 0.3)), t: c.clone().add(V(0.05, -0.25, 0)), fov: 36 } })
    toma(resto * 0.5, alrededor(-0.5, -0.25, 3.2, 0.2, () => vmix(P(), PO(), 0.5).add(V(0, -0.45, 0))))
  } else if (tipo === 'regla') {
    // De frente a lo normal; la cámara sube por la torre mientras baja el cartel rojo; el cartel rojo; y la torre entera desde abajo
    const rg = R.torre, X = rg.X0, Z = rg.Z0, b = rg.base, yn = b + rg.Y(rg.tb.valor), yt = b + (rg.tb.tuyo ? rg.Y(rg.tb.tuyo) : rg.Y(rg.tb.valor) + 1.5)
    const t1 = Math.min(1.8, ev.tuyo - 0.5), t2 = ev.tuyo - t1 + 0.75, resto = d - t1 - t2, lejos = M.torre.lejos ?? 4.0
    toma(t1, k => ({ p: vmix(V(X + 0.55, yn + 0.1, Z + lejos), V(X + 0.45, yn, Z + lejos - 0.4), ease(k)), t: V(X + 0.42, yn - 0.2, Z), fov: 50 }))
    if (rg.tb.tuyo) {
      toma(t2, k => { const kk = easeIO(k); return { p: vmix(V(X + 0.35, yn, Z + lejos - 0.1), V(X - 0.3, yt - 0.3, Z + lejos), kk), t: vmix(V(X + 0.3, yn, Z), V(X - 0.35, yt - 0.1, Z), kk), fov: 50 } })
      toma(resto * 0.42, k => ({ p: vmix(V(X - 0.6, yt + 0.15, Z + lejos - 0.3), V(X - 0.5, yt + 0.1, Z + lejos - 0.8), ease(k)), t: V(X - 0.45, yt - 0.05, Z), fov: 46 }))
    } else toma(t2 + resto * 0.42, alrededor(0.3, 0.6, 3.0, -0.2, () => P()))
    toma(resto * 0.58, k => ({ p: vmix(V(X + 1.0, b + 0.55, Z + lejos + 0.2), V(X + 0.7, b + 0.5, Z + lejos - 0.1), k), t: V(X - 0.15, b + Math.min(2.9, rg.Y(rg.tb.tuyo || rg.tb.hi) * 0.6 + 0.4), Z), fov: 58 }), true)
  } else if (tipo === 'notas') {
    const N = R.notas || [], c0 = () => (N[1] || N[0]).centro()
    const t1 = Math.min(1.7, d * 0.3)
    toma(t1, k => { const c = c0(), kk = easeIO(k); return { p: vmix(c.clone().add(V(0.9, -2.4, 4.6)), c.clone().add(V(0.4, -1.7, 5.6)), kk), t: vmix(c.clone().add(V(0.2, -2.3, 1.0)), c.clone().add(V(0.1, -0.6, 0)), kk), fov: 50 } })
    const resto = d - t1, n = Math.max(1, N.length)
    N.forEach(nt => toma(resto / (n + 0.6), k => { const c = nt.centro(); return { p: c.clone().add(V(0.45 - k * 0.5, -0.35, 3.2 - k * 0.25)), t: c.clone().add(V(0, -0.15, 0)), fov: 38 } }))
    toma(resto * 0.6 / (n + 0.6), k => { const c = c0(); return { p: c.clone().add(V(0.3 + k * 0.3, -1.5, 6.2 + k * 0.3)), t: c.clone().add(V(0.1, -1.2, 0)), fov: 56 } })
  } else if (tipo === 'cierre') {
    const t1 = ev.rotulo - 0.1, ro = M.rotulo
    toma(t1, k => { const c = P(); return { p: c.clone().add(V(0.5 - k * 0.2, -0.25, 3.0 - k * 0.2)), t: c.clone().add(V(0.1, -0.2, 0)), fov: 40 } })
    if (ro) { const n = ro.normal || V(0, 0, 1), dist = ro.ancho * 2.75; toma(Math.min(1.6, (d - t1) * 0.4), k => ({ p: ro.p.clone().addScaledVector(n, dist - k * 0.5).add(V(-0.2 + k * 0.3, -0.35, 0)), t: ro.p.clone().add(V(0, -0.15, 0)), fov: 44 })) }
    const fin = M.vista?.fin
    toma(d - t1 - (ro ? Math.min(1.6, (d - t1) * 0.4) : 0), k => { const kk = easeIO(k), c = P(); return fin ? { p: vmix(c.clone().add(V(1.4, 0.0, 3.6)), fin[0], kk), t: vmix(c.clone().add(V(0.4, -0.2, 0)), fin[1], kk), fov: mix(42, 56, kk) } : { p: vmix(c.clone().add(V(1.4, 0.0, 3.6)), c.clone().add(V(2.0, 5.5, 6.0)), kk), t: vmix(c.clone().add(V(0.4, -0.2, 0)), c.clone().add(V(0.6, -1.2, -1.5)), kk), fov: mix(42, 56, kk) } })
  } else {
    const n = Math.max(2, Math.round(d / 1.8)), dd = d / n
    const T = [alrededor(0.4, 0.15, 2.8, 0.0, () => P().add(V(0, -0.4, 0))), k => { const c = P(); return { p: c.clone().add(V(0.2, 0, 2.6 - k * 0.2)), t: c.clone().add(V(0.05, -0.1, 0)), fov: 36 } }, alrededor(-0.35, -0.1, 4.5, 0.8, () => P().add(V(0, -0.6, 0)))]
    if (R.otro && e.otro) T.splice(1, 0, alrededor(-0.45, -0.2, 3.4, 0.0, () => vmix(P(), PO(), 0.5).add(V(0, -0.35, 0))))
    for (let j = 0; j < n; j++) toma(dd, T[j % T.length])
  }
  return lista
}
// Ninguna toma dura más de ~2,2 s: las largas se parten con tomas de apoyo
function partir(lista, i) {
  const M = R.mundo
  const APOYO = M.apoyo || [
    k => { const c = P(); return { p: vmix(V(c.x - 2.2, c.y + 3.6, c.z + 6.4), V(c.x - 1.6, c.y + 3.0, c.z + 6.2), k), t: c.clone().add(V(0, -0.9, 0)), fov: 48 } },
    alrededor(-0.6, -0.25, 2.9, -0.55, () => P().add(V(0, -0.2, 0))),
    k => { const c = P(); return { p: c.clone().add(V(1.3 - k * 0.3, -0.35, 2.6)), t: c.clone().add(V(-0.2, -0.3, 0)), fov: 42 } },
  ]
  const out = []
  lista.forEach((x, j) => {
    // Ritmo del director (config/parrilla): cortes más seguidos si la serie va «movida»
    const f = { tranquila: 1.25, normal: 1, movida: 0.8 }[R.g.escenas[i]?.ritmo] ?? 1
    if (x.dur <= 2.4 * f || (x.entera && x.dur < 3.4 * f)) return out.push(x)
    const n = Math.ceil(x.dur / (1.9 * f)), dd = x.dur / n
    out.push({ dur: dd, f: k => x.f(k / n) })
    for (let m = 1; m < n; m++) out.push({ dur: dd, f: APOYO[(m + i + j) % APOYO.length] })
  })
  let a = 0; out.forEach(x => { x.ini = a; a += x.dur })
  return out
}

// =====================================================================================================
function escenaEn(t) { const E = R.g.escenas; let i = 0; E.forEach((e, k) => { if (t >= e.ini) i = k }); return i }
export function pintar(t) {
  if (!R.g) return
  const E = R.g.escenas, i = escenaEn(t), e = E[i], l = Math.max(0, t - e.ini), d = e.fin - e.ini, pl = R.planes[i], ev = pl.ev, M = R.mundo
  const c = { t, i, e, l, d, tipo: pl.tipo, ev, E, pl }
  const paco = R.paco, q = e.quien || {}
  // --- Paco: dónde está, qué hace con los brazos y qué cara pone ---
  let pos = M.paco.p.clone(), ry = M.paco.ry || 0, pose = q.accion || 'normal', expr = q.expresion || 'normal', paso = 0
  const yS = M.suelo ?? M.paco.p.y
  if (pl.tipo === 'regla' && R.torre) { pos = V(R.torre.X0 - 1.25, yS, R.torre.Z0 - 0.25); ry = 0.45; pose = 'arriba' }
  if (pl.tipo === 'notas' && R.notas) { const n = R.notas[1] || R.notas[0]; pos = V(n.g.position.x + 0.15, yS, n.g.position.z + (M.notas.delante ?? 1.0)); ry = 0.1 }
  if (pl.tipo === 'factura') { ry = 0.3; pose = l < ev.llega + 0.15 ? 'normal' : 'sostiene'; if (l < ev.cifra + 0.4) expr = 'normal' }
  if (pl.tipo === 'cierre') ry = 0.15
  const antes = i > 0 ? (E[i - 1].quien?.accion || 'normal') : 'normal'
  let kp = ease(l / 0.35), prev = antes
  if (pl.tipo === 'inicio') { prev = 'normal'; kp = ease((l - ev.reacciona) / 0.3); if (l < ev.reacciona) { expr = 'normal' } else if (q.grita && l > ev.grito - 0.1) expr = 'grito' }
  if (pl.tipo === 'telefono' && l < d * 0.55) { pose = 'movil'; prev = antes }
  if (pl.tipo === 'telefono' && l >= d * 0.55) { prev = 'movil'; kp = ease((l - d * 0.55) / 0.35) }
  const o = { pos, ry, pose, expr, paso, kp, prev, oculto: !!e.sinQuien }
  M.colocar?.(c, o)
  paco.g.visible = !o.oculto
  paco.g.position.copy(o.pos); paco.g.rotation.y = o.ry
  posar(paco, o.pose, o.kp, o.prev, t, { paso: o.paso })
  gesto(paco, o.expr, t)
  paco.cab.scale.setScalar(0.94 + back(clamp(l / 0.3)) * 0.06)
  andar(paco, o.paso); if (!o.paso) paco.cad.position.y = 0.56 + Math.sin(t * 2.2) * 0.006
  paco.cb.rotation.set(Math.sin(t * 1.3) * 0.03 + (o.cabezaX || 0), Math.sin(t * 0.9) * 0.08, Math.sin(t * 1.1) * 0.03)
  // --- El otro: entra andando si es su primera escena y luego se queda a la derecha de Paco ---
  if (R.otro) {
    const ot = R.otro, en = E.findIndex(x => x.otro), visible = !!e.otro
    ot.g.visible = visible
    if (visible) {
      const primera = i === en, lleg = pl.tipo === 'factura' ? ev.llega : (e.otro.entra && primera ? 1.0 : 0), k = primera && lleg ? clamp(l / Math.max(0.4, lleg)) : 1
      ot.g.position.copy(vmix(M.otro.entra || M.otro.p.clone().add(V(3, 0, 0.6)), M.otro.p, easeIO(k)))
      ot.g.rotation.y = k < 1 ? -Math.PI / 2 + 0.3 : (M.otro.ry ?? -0.75)
      const ps = k < 1 ? l * 9 : 0
      const accion = pl.tipo === 'factura' ? (l < lleg + 0.5 ? 'entrega' : 'maletin') : (e.otro.accion || 'quieto')
      posar(ot, k < 1 ? 'maletin' : accion, ease((l - lleg) / 0.25), 'maletin', t, { paso: ps })
      andar(ot, ps); if (!ps) ot.cad.position.y = 0.56 + Math.sin(t * 2) * 0.005
      gesto(ot, e.otro.expresion || 'contento', t)
      ot.cb.rotation.set(0, Math.sin(t * 0.8) * 0.06, 0)
    }
  }
  // --- El móvil en la mano de Paco ---
  if (R.movil) {
    R.movil.visible = paco.g.visible && (o.pose === 'telefono' || o.pose === 'movil')
    if (R.movil.visible) { const m = mano(paco, 1), h = cabeza(paco); R.movil.position.copy(vmix(m, h, 0.12)); R.movil.up.set(0, 1, 0); R.movil.lookAt(h.x, R.movil.position.y + (o.pose === 'movil' ? 0.25 : 0), h.z) }
  }
  // --- El presupuesto: se lo da el otro (o sube solo) y la cifra rueda ---
  if (R.factura) {
    const f = R.factura, fi = E.findIndex(x => x.objeto === 'factura'), lf = t - E[fi].ini, evf = R.planes[fi].ev
    f.visible = i === fi && lf > evf.llega - 0.2
    if (f.visible) {
      const k = ease((lf - evf.llega + 0.2) / 0.5), manos = vmix(mano(paco, 0), mano(paco, 1), 0.5)
      const desde = R.otro && E[fi].otro ? mano(R.otro, 1) : manos.clone().add(V(0, -0.8, 0.3))
      f.position.copy(vmix(desde, manos.add(V(0, 0.2, 0.09)), k)); f.rotation.set(-0.15 + Math.sin(t * 2) * 0.03, paco.g.rotation.y + Math.sin(t * 1.4) * 0.04, (1 - k) * 0.5)
      const v = (E[fi].cifra || 0) * easeIO((lf - evf.cifra) / 1.1); if (Math.round(v) !== f.userData.ultimo) { f.userData.ultimo = Math.round(v); f.userData.dibuja(v) }
    }
  }
  // --- El bocadillo del grito ---
  const bo = R.bocadillo
  if (bo) { bo.visible = pl.tipo === 'inicio' && !!q.grita && l > ev.grito; if (bo.visible) { const k = back(clamp((l - ev.grito) / 0.3)); bo.position.copy(cabeza(paco).add(V(0.3, 0.5, 0.3))); bo.scale.set(0.56 * k, 0.4 * k, 1); bo.material.rotation = Math.sin(t * 9) * 0.04 } }
  // --- La torre de precios: se hunde al pasar a la escena siguiente ---
  const rg = R.torre
  if (rg) {
    const ri = E.findIndex(x => x.tablero), lr = t - E[ri].ini, evr = R.planes[ri].ev, sig = ri + 1 < E.length ? E[ri + 1].ini : 1e9
    const sal = ease((t - sig) / 0.6)
    rg.g.visible = i >= ri && sal < 1; rg.g.position.y = rg.base - sal * (rg.Y(rg.tb.max ?? rg.tb.hi * 2) + 1.5)
    if (rg.g.visible) {
      if (!rg.pintados) { rg.carteles.forEach(x => pintaCartel(x, 0)); rg.pintados = true }
      const sube = ease((lr - evr.franja) / 0.7), a = rg.Y(rg.tb.lo), b = rg.Y(Math.max(rg.tb.hi, rg.tb.lo * 1.04)), alto = Math.max(0.01, (b - a) * sube)
      rg.franja.scale.set(1, alto, 1); rg.franja.position.set(0, a + alto / 2, 0)
      rg.normal.scale.setScalar(Math.max(0.001, back(clamp((lr - evr.normal) / 0.45))))
      pintaCartel(rg.cn, rg.tb.valor * easeIO((lr - evr.normal - 0.1) / 1.0))
      if (rg.tuyo) { const kt = clamp((lr - evr.tuyo) / 0.35), yt = rg.Y(rg.tb.tuyo)
        rg.tuyo.visible = kt > 0; rg.tuyo.position.set(0, yt + (1 - easeIO(kt)) * 2.6 + (kt >= 1 ? rebote(lr - evr.tuyo - 0.35) : 0), 0.05); pintaCartel(rg.tuyo.userData.c, rg.tb.tuyo * easeIO((lr - evr.tuyo - 0.2) / 0.9)) }
    }
  }
  // --- Las notas ---
  if (R.notas) {
    const ni = E.findIndex(x => x.notas?.length), ln = t - E[ni].ini, evn = R.planes[ni].ev
    R.notas.forEach((n, j) => { const k = clamp((ln - evn.notas[j]) / 0.5); n.g.visible = i === ni && k > 0; n.g.scale.set(M.notas.cuelga ? 1 : Math.max(0.001, back(k)), Math.max(0.001, back(k)), 1); n.g.rotation.z = M.notas.cuelga ? Math.sin(t * 1.6 + j) * 0.05 + (1 - k) * 0.3 : (j - 1) * 0.04 })
  }
  // --- Lo propio de cada mundo ---
  M.animar?.(c)
  if (M.rotulo) { const ci = R.planes.findIndex(p => p.tipo === 'cierre' || p.ev.rotulo != null), lc = ci >= 0 ? t - E[ci].ini - R.planes[ci].ev.rotulo : -1; M.rotulo.encender(lc < 0 ? 0 : lc < 0.35 ? (Math.sin(lc * 70) > 0 ? 0.7 : 0.1) : 1) }
  // --- Cámara, partículas y foto ---
  camara(t, i, l)
  const esc = (H * R.PR / 2) / Math.tan(R.cam.fov * RAD / 2)
  R.caidas.forEach(m => { m.uniforms.uT.value = t + 20; m.uniforms.uEsc.value = esc }); R.polvos.forEach(m => { m.uniforms.uEsc.value = esc })
  R.comp.render()
}

function camara(t, i, l) {
  const pl = R.planes[i], M = R.mundo; let tm = pl.tomas[pl.tomas.length - 1]
  for (const x of pl.tomas) if (l >= x.ini && l < x.ini + x.dur) { tm = x; break }
  const k = clamp((l - tm.ini) / Math.max(0.01, tm.dur)), c = tm.f(k)
  // Cámara al hombro: un vaivén suave, y una sacudida en los golpes
  const s = V(Math.sin(t * 1.7) * 0.012 + Math.sin(t * 3.1) * 0.006, Math.sin(t * 2.3) * 0.01, 0)
  for (const g of R.golpes || []) { const x = t - g.t; if (x > 0 && x < 0.35) { const a = (1 - x / 0.35) * 0.05 * (g.k || 1); s.x += Math.sin(x * 90) * a; s.y += Math.cos(x * 70) * a * 0.6 } }
  const L = M.limites
  if (L) { c.p.x = clamp(c.p.x, L.x[0], L.x[1]); c.p.y = clamp(c.p.y, L.y[0], L.y[1]); c.p.z = clamp(c.p.z, L.z[0], L.z[1]) }
  const emp = 1 - ease(k * 3.2), dir = c.t.clone().sub(c.p)
  R.cam.position.copy(c.p).add(s).addScaledVector(dir, -emp * 0.08)
  R.cam.fov = c.fov || 42; R.cam.updateProjectionMatrix(); R.cam.lookAt(c.t.clone().add(s.multiplyScalar(0.5)))
}

export function sonidos(g) {
  const out = [], E = g.escenas, golpe = (t, k = 1) => (R.golpes ||= []).push({ t, k })
  R.golpes = []
  R.planes.forEach((p, j) => {
    const e = E[j], ev = p.ev, suena = (t, s, vol = 1) => out.push({ t: e.ini + t, s, vol })
    if (ev.grito && e.quien?.grita) suena(ev.grito, 'pop', 0.9)
    if (p.tipo === 'factura') { suena(ev.llega, 'pop', 0.6); suena(ev.cifra + 1.1, 'golpe', 0.8); golpe(e.ini + ev.cifra + 1.1, 0.6) }
    if (p.tipo === 'regla') { suena(ev.normal, 'pop', 0.7); suena(ev.normal + 1.1, 'ding', 0.6); if (e.tablero?.tuyo) { suena(ev.tuyo + 0.35, 'golpe', 1); golpe(e.ini + ev.tuyo + 0.35) } }
    if (p.tipo === 'notas') ev.notas.forEach(x => suena(x, 'pop', 0.6))
    if ((p.tipo === 'cierre' || ev.rotulo != null) && R.mundo.rotulo) suena(ev.rotulo, 'ding', 0.7)
    R.mundo.sonidos?.(p.tipo, e, ev, suena, t => golpe(e.ini + t), j)
  })
  return out
}
