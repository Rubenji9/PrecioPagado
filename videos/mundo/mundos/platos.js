// Los platós de las series: el concurso, el juicio de Paco, lo que anuncian y lo que pagas, y Paco hace cuentas (la pizarra).
import { THREE, RoundedBoxGeometry, R, V, vmix, mix, clamp, ease, easeIO, back, azar, toon, plano, contorno, pieza, caja, cajaR, cilindro, esfera, tubo, pintada, lienzo, redondo, brillo, partir, ARCH, GEIST, MONO, miles, estatico, caida, luzMat, cartel, pintaCartel, tarjeta, ajusta, rebote, LINEA } from '../nucleo.js'
import { rotuloMarca, sello } from '../objetos.js'

// Las mismas paletas que los dibujos (el director puede cambiarlas con e.paleta)
const PAL = {
  concurso: [['#3B1E6E', '#5B2C9E', '#F0C46A'], ['#0F3B4C', '#13617A', '#F0A979'], ['#5A1530', '#8C2147', '#FFD98A']],
  juicio: [['#5B3A29', '#7A4E36', '#C9A26B'], ['#2F3B4F', '#45556F', '#C9A26B'], ['#4A2C3A', '#6B3F53', '#E0B77A']],
  anuncio: [['#FFE3A8', '#F06B8C', '#1F2A48'], ['#BFF0DA', '#3D6FB6', '#1F2A48'], ['#FFD1BA', '#8C2147', '#1F2A48']],
  pizarra: [['#2F4F3A', '#3D6B4D', '#F6F0E6'], ['#2B2F4A', '#3A4064', '#F6F0E6'], ['#4A3A2F', '#6B5440', '#F6F0E6']],
}
const pal = (s, e) => PAL[s][(e.paleta ?? 0) % 3]
const limpio = t => String(t || '').replace(/\*/g, '')
const ultima = (i, E) => i === E.length - 1
// Bombillas que se encienden en cadena (un marco de luces)
function marcoLuces(x0, y0, w, h, paso, color, z) {
  const ps = []; for (let x = x0; x <= x0 + w + 1e-6; x += paso) { ps.push(V(x, y0, z), V(x, y0 + h, z)) } for (let y = y0 + paso; y < y0 + h - 1e-6; y += paso) { ps.push(V(x0, y, z), V(x0 + w, y, z)) }
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), ps.length), m = new THREE.Matrix4()
  ps.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); inst.setMatrixAt(i, m) }); R.scene.add(inst)
  const on = new THREE.Color(color).multiplyScalar(2.4), off = new THREE.Color(color).multiplyScalar(0.35), c = new THREE.Color()
  return t => { ps.forEach((p, i) => { inst.setColorAt(i, (Math.floor(t * 6) + i) % 3 === 0 ? on : off) }); inst.instanceColor.needsUpdate = true; void c }
}
// Cono de luz de foco de plató (aditivo, se desvanece hacia abajo)
function conoLuz(color, alto, radio) {
  return new THREE.Mesh(new THREE.ConeGeometry(radio, alto, 32, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: new THREE.Color(color) }, a: { value: 0.07 } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 k; uniform float a; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(vN, vV)), 1.5); float q = smoothstep(0.0, 1.0, vY) * a * f; gl_FragColor = vec4(k * q, q); }',
  }))
}
function estudio(hemi = ['#C9B8F0', '#2A1A3A', 1.2]) { R.scene.fog = null; R.scene.add(new THREE.HemisphereLight(...hemi)) }
function foco(color, p, t, inten, sombra = false) { const s = new THREE.SpotLight(color, inten, 16, 0.6, 0.6, 1.3); s.position.copy(p); s.target.position.copy(t); if (sombra) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0006 } R.scene.add(s, s.target); return s }
// Pantalla grande con su lienzo: dibuja(fn) repinta solo si cambia la clave
function pantallaGrande(w, h, pos, px = 1024) {
  const l = lienzo(px, Math.round(px * h / w)), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: l.t, toneMapped: false })); m.position.copy(pos); R.scene.add(m)
  let clave = null
  return { m, l, dibuja(k, fn) { if (k === clave) return; clave = k; l.x.clearRect(0, 0, l.c.width, l.c.height); fn(l.x, l.c.width, l.c.height); l.t.needsUpdate = true } }
}
function marca(x, w, h) { x.fillStyle = '#1F2A48'; x.fillRect(0, 0, w, h); const s = Math.min(w, h) * 0.22; x.fillStyle = '#F0A979'; redondo(x, w / 2 - s * 2.6, h / 2 - s / 2, s, s, s * 0.28); x.fill(); x.strokeStyle = '#1F2A48'; x.lineWidth = s * 0.14; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(w / 2 - s * 2.6 + s * 0.26, h / 2 - s / 2 + s * 0.52); x.lineTo(w / 2 - s * 2.6 + s * 0.45, h / 2 - s / 2 + s * 0.7); x.lineTo(w / 2 - s * 2.6 + s * 0.76, h / 2 - s / 2 + s * 0.3); x.stroke(); x.fillStyle = '#F6F0E6'; ajusta(x, 'preciopagado.es', w * 0.62, h * 0.3); x.textBaseline = 'middle'; x.fillText('preciopagado.es', w / 2 - s * 1.35, h / 2 + 4); x.textBaseline = 'alphabetic' }
// Un rótulo que es la propia pantalla (para el cierre)
function rotuloPantalla(p, ancho, pinta) { return { p, ancho, normal: V(0, 0, 1), encender: k => pinta(k) } }

// =====================================================================================================
// 1. El concurso: plató con luces, pantalla gigante, tres respuestas y el pulsador de Paco
function concurso(e0) {
  const [a, b, c] = pal('concurso', e0)
  estudio([new THREE.Color(b).lerp(new THREE.Color('#FFFFFF'), 0.5).getStyle(), '#1A1033', 1.1])
  const L = [], E = []
  caja(L, 30, 12, 0.3, 0, 6, -0.6, a)
  for (let i = 0; i < 14; i++) caja(E, 0.08, 9, 0.05, -7 + i * 1.08, 4.5, -0.44, b, 0.6)
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshLambertMaterial({ color: '#1A1033' })); piso.rotation.x = -Math.PI / 2; piso.position.z = 8; piso.receiveShadow = true; R.scene.add(piso)
  const tarima = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.2, 64), toon(b)); tarima.position.set(0, 0.1, 1.8); tarima.receiveShadow = true; R.scene.add(tarima)
  const aro = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.04, 8, 96), luzMat(c, 2.2)); aro.rotation.x = Math.PI / 2; aro.position.set(0, 0.2, 1.8); R.scene.add(aro)
  const aro2 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.03, 8, 64), luzMat(c, 1.6)); aro2.rotation.x = Math.PI / 2; aro2.position.set(0, 0.205, 1.8); R.scene.add(aro2)
  estatico(L, E)
  const pant = pantallaGrande(3.0, 1.7, V(0, 4.35, -0.4))
  const marco = new THREE.Mesh(new RoundedBoxGeometry(3.3, 2.0, 0.15, 2, 0.08), toon('#120A26')); marco.position.set(0, 4.35, -0.5); R.scene.add(marco)
  const luces = marcoLuces(-1.75, 3.25, 3.5, 2.2, 0.25, c, -0.35)
  // Las tres respuestas, grandes, delante de la pantalla
  const colores = ['#D9503C', '#3D6FB6', '#2E8B64']
  const resp = [0, 1, 2].map(i => { const g = new THREE.Group(); g.position.set(-0.95 + i * 0.95, 2.95, 0.6); R.scene.add(g)
    pieza(g, new RoundedBoxGeometry(0.86, 0.6, 0.14, 3, 0.08), colores[i], V(0, 0, 0), { w: 0.014, mat: toon(colores[i], { emissive: colores[i], emissiveIntensity: 0.25 }) })
    const c2 = cartel(0.78, 0.52, (x, v) => { x.fillStyle = '#FFFFFF'; x.font = ARCH(900, 70); x.fillText('ABC'[i], 30, 90); const s = ajusta(x, miles(v), 450, 150, ARCH, 900); x.font = ARCH(900, s); x.textAlign = 'center'; x.fillText(miles(v), 256, 265); x.textAlign = 'left' }, { brilla: 1.0 })
    c2.position.z = 0.09; g.add(c2); g.visible = false; return { g, c: c2 } })
  // El atril de Paco con su pulsador
  const atril = new THREE.Group(); atril.position.set(0, 0.2, 2.95); R.scene.add(atril)
  pieza(atril, new RoundedBoxGeometry(1.3, 1.0, 0.6, 3, 0.08), b, V(0, 0.5, 0), { w: 0.014 })
  pieza(atril, new RoundedBoxGeometry(1.34, 0.14, 0.64, 2, 0.05), c, V(0, 1.02, 0))
  const nombre = cartel(1.1, 0.34, x => { x.fillStyle = c; ajusta(x, 'PACO', 380, 130, ARCH, 900); x.textAlign = 'center'; x.fillText('PACO', 256, 125); x.textAlign = 'left' }, { brilla: 1.2 }); nombre.position.set(0, 0.52, 0.31); atril.add(nombre)
  const boton = pieza(atril, new THREE.CylinderGeometry(0.16, 0.18, 0.1, 24), '#D9503C', V(0.2, 1.14, 0.08), { mat: toon('#D9503C', { emissive: '#D9503C', emissiveIntensity: 0.3 }) })
  // Focos que barren el plató
  const conos = [[-2.6, c], [2.6, '#FFFFFF']].map(([x, col]) => { const k = conoLuz(col, 7.5, 1.6); k.position.set(x, 3.75, 1.6); R.scene.add(k); return k })
  foco('#FFF1DC', V(0, 6, 6), V(0, 1.2, 2.5), 16, true); foco(c, V(-4, 5, 3), V(0, 2.4, 0.6), 7); foco('#B9C8FF', V(4, 5, 3), V(0, 2.4, 0.6), 6)
  const confeti = caida('confeti', 900, [-4, 4, 0, 7, -0.2, 5]); confeti.uniforms.uOn.value = 0
  const pinta = (e, l) => {
    const E = R.g.escenas
    if (e.opciones && e.fase === 'pregunta') { const n = l < 0.6 ? 3 : Math.max(1, 3 - Math.floor(clamp((l - 0.6) / 3) * 3)), txt = l > 3.6 ? '¡YA!' : String(n)
      pant.dibuja('n' + txt, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = '#FFFFFF'; x.font = GEIST(700, 56); x.textAlign = 'center'; x.fillText(limpio(E.find(z => z.pregunta)?.pregunta || '¿Cuánto cuesta?').slice(0, 40), w / 2, 90); x.fillStyle = c; x.font = ARCH(900, txt.length > 1 ? 260 : 380); x.fillText(txt, w / 2, h / 2 + 150); x.textAlign = 'left' }) }
    else if (e.fase === 'revela') pant.dibuja('r' + e.correcta, (x, w, h) => { x.fillStyle = colores[e.correcta] || b; x.fillRect(0, 0, w, h); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.font = ARCH(900, 150); x.fillText(`¡La ${'ABC'[e.correcta]}!`, w / 2, 230); x.font = ARCH(900, 200); x.fillText(miles(e.opciones?.[e.correcta] || 0), w / 2, 470); x.textAlign = 'left' })
    else { const p = limpio(e.pregunta || e.texto || ''); pant.dibuja('p' + p, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.strokeStyle = c; x.lineWidth = 10; redondo(x, 24, 24, w - 48, h - 48, 30); x.stroke(); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; const s = 96; x.font = ARCH(900, s); const ls = partir(x, p, w - 160).slice(0, 3); ls.forEach((t, j) => x.fillText(t, w / 2, h / 2 + (j - (ls.length - 1) / 2) * s * 1.05 + s * 0.35)); x.textAlign = 'left' }) }
  }
  return {
    paco: { p: V(0, 0.2, 2.4), ry: 0 },
    otro: { p: V(1.6, 0.2, 2.8), ry: -0.75 },
    torre: { p: V(2.3, 0.2, 2.0), alto: 4.2, lejos: 4.2 },
    notas: { puntos: [V(-1.15, 3.1, 0.75), V(0, 3.15, 0.75), V(1.15, 3.1, 0.75)], cuelga: false, escala: 0.9, delante: 1.6 },
    limites: { x: [-7, 7], y: [0.4, 9], z: [0.9, 11] },
    vista: { alta: [V(-3.0, 6.5, 9.5), V(0, 2.2, 1.0)], fin: [V(0, 5.5, 10.5), V(0, 2.5, 0)] },
    rotulo: rotuloPantalla(V(0, 4.35, -0.38), 2.4, k => { if (k > 0.5) pant.dibuja('marca', (x, w, h) => marca(x, w, h)) }),
    tipo: (e, i, E) => ultima(i, E) ? null : 'concurso',
    tomas(tipo, e, d, ev, h) {
      if (tipo !== 'concurso') return null
      const P = h.P
      if (e.opciones && e.fase === 'pregunta') {
        h.toma(1.2, k => ({ p: vmix(V(-0.6, 3.1, 5.4), V(0.6, 3.1, 5.2), easeIO(k)), t: vmix(V(-0.3, 3.0, 0.6), V(0.3, 3.0, 0.6), easeIO(k)), fov: 44 }))
        h.toma(1.4, k => ({ p: V(0.1, 4.0, 5.8 - k * 0.6), t: V(0, 4.0, -0.4), fov: 46 }))
        h.toma(1.4, k => { const c0 = P(); return { p: c0.clone().add(V(0.35 - k * 0.15, 0.05, 2.6 - k * 0.2)), t: c0.clone().add(V(0.05, -0.1, 0)), fov: 38 } })
        h.toma(Math.max(0.3, d - 4.0), k => ({ p: V(0.3, 2.8 + k * 0.2, 7.6 - k * 0.6), t: V(0, 2.8, 0.8), fov: 52 }))
      } else if (e.fase === 'revela') {
        const x = -0.95 + (e.correcta || 0) * 0.95
        h.toma(1.3, k => ({ p: V(x + 0.2, 3.15, 3.9 - ease(k) * 0.5), t: V(x, 3.1, 0.6), fov: 44 }))
        h.toma(1.8, k => ({ p: vmix(V(-1.8, 5.0, 8.6), V(-1.0, 3.8, 7.6), easeIO(k)), t: V(0, 2.9, 0.8), fov: 54 }))
        h.toma(Math.max(0.3, d - 3.1), k => { const c0 = P(); return { p: c0.clone().add(V(-0.4 + k * 0.2, 0, 2.6 - k * 0.2)), t: c0.clone().add(V(0, -0.15, 0)), fov: 38 } })
      } else {
        h.toma(Math.min(1.8, d * 0.35), k => { const kk = easeIO(k); return { p: vmix(V(-2.4, 6.5, 10.0), V(0.4, 3.0, 7.6), kk), t: vmix(V(0, 2.4, 1.0), V(0, 2.9, 0.6), kk), fov: mix(56, 52, kk) } })
        h.toma(1.6, k => ({ p: V(0.1, 4.2, 5.9 - k * 0.5), t: V(0, 4.25, -0.4), fov: 46 }))
        h.toma(Math.max(0.3, d - Math.min(1.8, d * 0.35) - 1.6), k => { const c0 = P(); return { p: c0.clone().add(V(0.4 - k * 0.2, -0.1, 2.7)), t: c0.clone().add(V(0, -0.2, 0)), fov: 40 } })
      }
      return h.lista
    },
    colocar(c, o) { if (c.tipo === 'concurso' && c.e.opciones && c.e.fase === 'pregunta' && c.l > 3.35 && c.l < 3.75) o.pose = 'pulsa' },
    animar(c) {
      const { e, l, t, tipo, E, i } = c
      luces(t)
      conos.forEach((k, j) => { k.rotation.z = Math.sin(t * 0.7 + j * 2) * 0.35 + (j ? -0.25 : 0.25) })
      if (tipo === 'concurso' || tipo === 'notas' || tipo === 'regla') pinta(tipo === 'concurso' ? e : { texto: E.find(z => z.pregunta)?.pregunta }, l)
      const ops = e.opciones
      resp.forEach((r, j) => {
        r.g.visible = tipo === 'concurso' && !!ops
        if (!r.g.visible) return
        pintaCartel(r.c, ops[j])
        const k = back(clamp((l - 0.2 - j * 0.25) / 0.4)), ok = j === e.correcta, rev = e.fase === 'revela'
        const s = (e.fase === 'pregunta' ? 0.5 + k * 0.5 : 1) * (rev && ok ? 1 + back(clamp((l - 0.3) / 0.4)) * 0.2 : rev ? 1 - ease((l - 0.3) / 0.3) * 0.25 : 1)
        r.g.scale.setScalar(Math.max(0.001, s)); r.g.position.y = 2.95 + (rev && ok ? ease((l - 0.3) / 0.4) * 0.25 : 0) + Math.sin(t * 2 + j) * 0.02
        r.g.children[0].material.opacity = 1
      })
      boton.position.y = 1.14 - (tipo === 'concurso' && ops && e.fase === 'pregunta' && l > 3.4 && l < 3.6 ? 0.04 : 0)
      const rv = E.findIndex(z => z.fase === 'revela'); confeti.uniforms.uOn.value = rv >= 0 && (i === rv || i === E.length - 1) ? 1 : 0
    },
    sonidos(tipo, e, ev, suena, golpe) { if (tipo !== 'concurso') return; if (e.opciones && e.fase === 'pregunta') { [0.9, 1.9, 2.9].forEach(t => suena(t, 'tic', 0.8)); suena(3.45, 'pop', 0.9) } if (e.fase === 'revela') { suena(0.3, 'golpe', 1); suena(0.35, 'ding', 0.8); golpe(0.3) } if (!e.opciones) suena(0.25, 'pop', 0.5) },
  }
}

// =====================================================================================================
// 2. El juicio: sala de madera, estrado, Paco de juez con toga y el mazo
function juicio(e0) {
  const [a, b, c] = pal('juicio', e0)
  estudio(['#FFE8CC', '#3A2518', 1.15])
  const L = [], E = []
  caja(L, 16, 7, 0.3, 0, 3.5, -0.3, a)
  for (let i = 0; i < 9; i++) { const x = -6 + i * 1.5; caja(L, 1.2, 2.6, 0.06, x, 1.7, -0.13, b); caja(L, 1.0, 2.3, 0.04, x, 1.7, -0.09, new THREE.Color(b).multiplyScalar(0.9).getStyle()) }
  caja(L, 16, 0.3, 0.2, 0, 3.15, -0.05, c); caja(L, 16, 0.5, 0.25, 0, 0.25, -0.05, new THREE.Color(a).multiplyScalar(0.8).getStyle())
  for (const x of [-3.2, 3.2]) { cilindro(L, 0.28, 4.6, x, 2.3, 0.2, c, 24); cilindro(L, 0.4, 0.25, x, 0.12, 0.2, c, 24); cilindro(L, 0.4, 0.25, x, 4.55, 0.2, c, 24) }
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshLambertMaterial({ color: '#3E2A1E' })); suelo.rotation.x = -Math.PI / 2; suelo.position.z = 6; suelo.receiveShadow = true; R.scene.add(suelo)
  const alf = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 12), new THREE.MeshLambertMaterial({ color: '#8C2A2A' })); alf.rotation.x = -Math.PI / 2; alf.position.set(0, 0.01, 7); R.scene.add(alf)
  // Bancos del público a los lados
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { caja(L, 2.4, 0.5, 0.5, s * 2.6, 0.45, 3.8 + k * 1.3, b); caja(L, 2.4, 0.8, 0.1, s * 2.6, 0.8, 4.05 + k * 1.3, b) }
  // El emblema de la balanza
  const em = lienzo(512, 512), x = em.x; x.fillStyle = c; x.beginPath(); x.arc(256, 256, 240, 0, Math.PI * 2); x.fill(); x.strokeStyle = LINEA; x.lineWidth = 16; x.stroke(); x.strokeStyle = '#F6F0E6'; x.lineWidth = 22; x.lineCap = x.lineJoin = 'round'
  x.beginPath(); x.moveTo(256, 120); x.lineTo(256, 390); x.moveTo(140, 180); x.lineTo(372, 180); x.moveTo(140, 180); x.lineTo(95, 290); x.lineTo(185, 290); x.closePath(); x.moveTo(372, 180); x.lineTo(327, 290); x.lineTo(417, 290); x.closePath(); x.moveTo(190, 390); x.lineTo(322, 390); x.stroke(); em.t.needsUpdate = true
  const emb = new THREE.Mesh(new THREE.CircleGeometry(0.7, 40), new THREE.MeshLambertMaterial({ map: em.t })); emb.position.set(0, 4.1, -0.12); R.scene.add(emb)
  estatico(L, E)
  // El estrado, con la placa del caso
  const estr = new THREE.Group(); estr.position.set(0, 0, 1.15); R.scene.add(estr)
  pieza(estr, new RoundedBoxGeometry(3.6, 1.35, 0.9, 3, 0.06), b, V(0, 0.68, 0), { w: 0.016, recibe: true })
  pieza(estr, new RoundedBoxGeometry(3.8, 0.12, 1.05, 2, 0.04), c, V(0, 1.4, 0))
  for (const x of [-1.2, 0, 1.2]) pieza(estr, new THREE.BoxGeometry(0.9, 0.8, 0.03), new THREE.Color(b).multiplyScalar(0.85).getStyle(), V(x, 0.62, 0.46), { linea: false })
  const caso = cartel(1.2, 0.34, (k, v) => { tarjeta(k, 512, 145, '#F6F0E6', 24); k.fillStyle = LINEA; k.textAlign = 'center'; ajusta(k, `CASO Nº ${v}`, 440, 90, ARCH, 900); k.fillText(`CASO Nº ${v}`, 256, 104); k.textAlign = 'left' }); caso.position.set(0, 0.95, 0.48); estr.add(caso)
  pintaCartel(caso, R.g.escenas.find(z => z.caso)?.caso || 1)
  // Tarima detrás para que el juez asome por encima
  const tar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 1.0), toon(a)); tar.position.set(0, 0.25, 0.3); R.scene.add(tar)
  // El mazo
  const mazo = new THREE.Group(); mazo.position.set(0.75, 1.565, 1.35); R.scene.add(mazo)
  const gir = new THREE.Group(); mazo.add(gir)
  pieza(gir, new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), '#8A5A3C', V(0.21, 0, 0)).rotation.z = Math.PI / 2
  pieza(gir, new THREE.CylinderGeometry(0.08, 0.08, 0.24, 14), '#8A5A3C', V(0.44, 0, 0)).rotation.x = Math.PI / 2
  pieza(mazo, new THREE.CylinderGeometry(0.12, 0.13, 0.05, 16), '#6B4A2F', V(0.44, -0.08, 0))
  foco('#FFE2B8', V(0, 6, 5), V(0, 1.6, 1.0), 14, true); foco('#FFD29A', V(-4, 4, 4), V(0, 2.0, 1.0), 5)
  // El papel (lo que dice el caso) y el sello del veredicto
  const papeles = {}
  R.g.escenas.forEach((e, i) => { if (!e.papel) return
    const n = e.papel.lineas.length, m = cartel(1.6, 0.35 + n * 0.25, (k, v) => { const w = 512, hh = k.canvas.height; k.fillStyle = '#FFFDF6'; redondo(k, 0, 0, w, hh, 22); k.fill(); k.strokeStyle = LINEA; k.lineWidth = 8; redondo(k, 4, 4, w - 8, hh - 8, 20); k.stroke(); k.fillStyle = '#8a5a3c'; ajusta(k, e.papel.titulo, 440, 34, GEIST, 800); k.fillText(e.papel.titulo, 30, 52); e.papel.lineas.slice(0, v).forEach((t, j) => { k.fillStyle = '#1F2A48'; const ls = partir(k, t, 400); k.font = GEIST(700, 26); const l1 = partir(k, t, 430); k.fillText('•', 30, 100 + j * 80); l1.slice(0, 2).forEach((s, q) => k.fillText(s, 56, 100 + j * 80 + q * 30)); void ls }) }, { px: 512, doble: true })
    m.position.set(0, 1.6, 2.3); m.visible = false; R.scene.add(m); papeles[i] = m })
  const ve = R.g.escenas.find(z => z.veredicto)?.veredicto
  const sel = ve ? sello({ si: 'PUEDES RECLAMAR', depende: 'DEPENDE', poco: 'DIFÍCIL' }[ve], { si: '#2E8B64', depende: '#D9822B', poco: '#C4462F' }[ve], { ancho: 1.5 }) : null
  return {
    paco: { p: V(0, 0.5, 0.55), ry: 0 },
    otro: { p: V(1.6, 0, 2.6), ry: -0.75 },
    torre: { p: V(2.2, 0, 2.6), alto: 3.8, lejos: 4.2 },
    notas: { puntos: [V(-1.15, 3.35, 1.0), V(0, 3.4, 1.0), V(1.15, 3.35, 1.0)], cuelga: false, escala: 0.9, delante: 1.6 },
    suelo: 0,
    limites: { x: [-6, 6], y: [0.4, 7], z: [1.2, 11] },
    vista: { alta: [V(-2.5, 5.2, 9.5), V(0, 1.8, 0.8)], fin: [V(0, 4.8, 10.5), V(0, 2.2, 0.5)] },
    rotulo: rotuloMarca(1.8, V(-2.2, 2.35, 0.0), { luz: 1.5 }),
    // Tomas de apoyo de la sala (el papel flota delante del estrado: que no tape la cámara)
    apoyo: [
      k => ({ p: vmix(V(-0.4, 2.3, 7.8), V(0.2, 2.1, 7.2), k), t: V(0, 1.7, 1.5), fov: 48 }),
      k => ({ p: V(-2.4 + k * 0.4, 2.1, 5.8), t: V(0, 1.75, 1.6), fov: 46 }),
      k => ({ p: V(1.9 - k * 0.3, 1.9, 5.4), t: V(0, 1.7, 1.6), fov: 46 }),
    ],
    vestir(p) { // toga negra de juez
      const t = pieza(p.tor, new THREE.CylinderGeometry(0.29, 0.36, 0.72, 20), '#20242E', V(0, 0.3, 0)); t.scale.z = 0.88
      pieza(p.tor, new THREE.SphereGeometry(0.29, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#20242E', V(0, 0.62, 0)).scale.set(1, 0.45, 0.88)
      pieza(p.tor, new THREE.BoxGeometry(0.12, 0.2, 0.02), '#F6F0E6', V(0, 0.56, 0.26), { linea: false })
      for (const b of p.brazos) { b.h.children[0].material = toon('#20242E'); b.c.children[0].material = toon('#20242E') }
    },
    tipo: (e, i, E) => ultima(i, E) ? null : 'juicio',
    tomas(tipo, e, d, ev, h) {
      if (tipo !== 'juicio') return null
      const P = h.P
      if (e.papel) {
        h.toma(1.2, k => { const c0 = P(); return { p: c0.clone().add(V(0.5 - k * 0.2, 0.1, 3.0)), t: c0.clone().add(V(0, -0.3, 0)), fov: 42 } })
        h.toma(Math.max(0.6, d - 2.6), k => ({ p: V(0.1, 1.75, 6.3 - ease(k) * 0.4), t: V(0, 1.6, 2.3), fov: 50 }))
        h.toma(1.4, k => ({ p: V(-1.6 + k * 0.4, 2.2, 5.2), t: V(0, 1.7, 1.6), fov: 46 }))
      } else if (e.veredicto) {
        h.toma(1.15, k => ({ p: V(1.4, 1.85, 2.8 - k * 0.2), t: V(1.1, 1.6, 1.35), fov: 40 }))
        h.toma(1.5, k => ({ p: V(0.2, 2.0, 6.6 - ease(k) * 0.6), t: V(0, 1.9, 2.0), fov: 48 }))
        h.toma(Math.max(0.3, d - 2.65), k => { const c0 = P(); return { p: c0.clone().add(V(-0.4 + k * 0.2, 0, 2.7)), t: c0.clone().add(V(0, -0.15, 0)), fov: 38 } })
      } else {
        h.toma(Math.min(1.8, d * 0.35), k => { const kk = easeIO(k); return { p: vmix(V(-2.5, 5.2, 9.5), V(0.4, 2.0, 5.2), kk), t: vmix(V(0, 1.8, 0.8), V(0, 1.6, 1.0), kk), fov: mix(54, 44, kk) } })
        h.toma(1.3, k => ({ p: V(0.3, 1.1, 4.7 - k * 0.3), t: V(0, 1.0, 1.6), fov: 42 }))
        h.toma(Math.max(0.3, d - Math.min(1.8, d * 0.35) - 1.3), k => { const c0 = P(); return { p: c0.clone().add(V(0.4 - k * 0.2, -0.05, 2.8)), t: c0.clone().add(V(0, -0.2, 0)), fov: 40 } })
      }
      return h.lista
    },
    colocar(c, o) { if (c.tipo === 'juicio' && c.e.veredicto && c.l < 1.5) o.pose = 'golpea' },
    animar(c) {
      const { e, l, i, tipo } = c
      // El mazo: golpea dos veces en el veredicto; si no, quieto sobre su base
      let a0 = 0.15
      if (tipo === 'juicio' && e.veredicto) a0 = l < 0.4 ? 0.15 + 0.8 * ease(l / 0.4) : l < 0.5 ? mix(0.95, -0.05, (l - 0.4) / 0.1) : l < 0.95 ? mix(-0.05, 0.95, ease((l - 0.5) / 0.4)) : l < 1.05 ? mix(0.95, -0.05, (l - 0.95) / 0.1) : -0.05 + rebote(l - 1.05, 30, 0.05)
      gir.rotation.z = a0
      for (const k in papeles) { const m = papeles[k], vis = +k === i; m.visible = vis; if (vis) { const kk = back(clamp((l - 0.2) / 0.5)); m.position.y = 1.6 + (1 - kk) * -1.5; m.rotation.x = (1 - kk) * 0.6; pintaCartel(m, Math.max(0, Math.min(e.papel.lineas.length, Math.floor((l - 0.7) / 0.45) + 1))) } }
      if (sel) { const vi = R.g.escenas.findIndex(z => z.veredicto), lv = c.t - R.g.escenas[vi].ini; sel.visible = i === vi && lv > 1.15; if (sel.visible) { const k = back(clamp((lv - 1.15) / 0.3)); sel.position.set(0, 2.0, 2.1); sel.rotation.set(0, 0, (-8 + (1 - k) * -20) * Math.PI / 180); sel.scale.setScalar(2.2 - k * 1.2) } }
    },
    sonidos(tipo, e, ev, suena, golpe) { if (tipo !== 'juicio') return; if (e.veredicto) { suena(0.5, 'golpe', 1.1); suena(1.05, 'golpe', 1); golpe(0.5, 0.6); golpe(1.05, 1) } if (e.papel) e.papel.lineas.forEach((_, j) => suena(0.7 + j * 0.45, 'pop', 0.5)) },
  }
}

// =====================================================================================================
// 3. Lo que anuncian y lo que pagas: el cartel de oferta con bombillas frente a la factura de verdad
function anuncio(e0) {
  const [a, b] = pal('anuncio', e0)
  estudio(['#FFF1E0', '#3A2A3A', 1.0])
  const L = [], E = []
  caja(L, 8, 8, 0.3, -4, 4, -0.3, a); caja(L, 8, 8, 0.3, 4, 4, -0.3, '#2B2F4A'); caja(L, 0.2, 8, 0.4, 0, 4, -0.25, LINEA)
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshLambertMaterial({ color: '#E9DCC6' })); suelo.rotation.x = -Math.PI / 2; suelo.position.z = 6; suelo.receiveShadow = true; R.scene.add(suelo)
  const r = azar(2); for (let i = 0; i < 24; i++) esfera(E, 0.04 + r() * 0.05, -3.8 + r() * 3.4, 0.6 + r() * 4.5, -0.1, '#FFFFFF', 1, 1, 0.3)
  estatico(L, E)
  const E0 = R.g.escenas.find(z => z.set === 'anuncio') || e0
  // El cartel de oferta
  const of = new THREE.Group(); of.position.set(-1.05, 1.55, 0.35); R.scene.add(of)
  pieza(of, new RoundedBoxGeometry(1.75, 2.3, 0.14, 3, 0.08), '#FFFFFF', V(0, 0, 0), { w: 0.016 })
  const co = cartel(1.6, 2.15, (x) => { const w = 512, h = x.canvas.height; x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h); x.fillStyle = b; redondo(x, 0, 0, w, 150, 30); x.fill(); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; ajusta(x, '¡OFERTA!', 420, 96, ARCH, 900); x.fillText('¡OFERTA!', w / 2, 108); x.fillStyle = LINEA; x.font = GEIST(700, 52); x.fillText('Desde', w / 2, 300); x.fillStyle = b; ajusta(x, miles(E0.anunciado || 0), 460, 170, ARCH, 900); x.fillText(miles(E0.anunciado || 0), w / 2, 470); x.fillStyle = '#5f594d'; x.font = GEIST(700, 36); partir(x, E0.nombre || '', 440).slice(0, 2).forEach((s, j) => x.fillText(s, w / 2, 570 + j * 44)); x.textAlign = 'left' }, { brilla: 1.0 })
  co.position.z = 0.075; of.add(co); pintaCartel(co, 0)
  const luces = marcoLuces(-1.95, 0.35, 1.8, 2.4, 0.2, '#FFD27A', 0.45)
  // La factura de verdad, gris, al otro lado
  const fa = new THREE.Group(); fa.position.set(1.05, 1.5, 0.35); R.scene.add(fa)
  const cf = cartel(1.6, 2.15, (x, v) => { const w = 512, h = x.canvas.height; x.fillStyle = '#F6F0E6'; redondo(x, 0, 0, w, h, 14); x.fill(); x.fillStyle = '#C9CED8'; for (let i = 0; i < 4; i++) { x.fillRect(40, 80 + i * 60, 340 - (i % 2) * 90, 20); x.fillRect(400, 80 + i * 60, 70, 20) } x.fillStyle = '#5f594d'; x.font = GEIST(700, 44); x.textAlign = 'center'; x.fillText('TOTAL', w / 2, 400); if (v > 0) { x.fillStyle = '#D9503C'; ajusta(x, miles(E0.real || 0), 460, 150, ARCH, 900); x.fillText(miles(v), w / 2, 560); x.fillStyle = '#5f594d'; x.font = GEIST(700, 36); x.fillText('lo que se paga', w / 2, 630) } x.textAlign = 'left' }, { luz: 0.5 })
  cf.position.z = 0.02; fa.add(cf)
  pieza(fa, new THREE.BoxGeometry(1.64, 2.19, 0.03), '#F6F0E6', V(0, 0, -0.01), { w: 0.012 })
  const pct = E0.pct ? sello(`+${E0.pct} %`, '#D9503C', { redondo: true, ancho: 1.1, sub: 'de más' }) : null
  foco('#FFF1DC', V(0, 6, 6), V(0, 1.2, 2.2), 11, true); foco('#FFE3A8', V(-4, 4, 4), V(-1, 1.6, 0.4), 5); foco('#B9C8FF', V(4, 4, 4), V(1, 1.6, 0.4), 4)
  return {
    paco: { p: V(0, 0, 2.3), ry: 0 },
    otro: { p: V(1.5, 0, 2.7), ry: -0.75 },
    torre: { p: V(2.3, 0, 2.3), alto: 4.0, lejos: 4.2 },
    notas: { puntos: [V(-1.15, 3.5, 1.0), V(0, 3.55, 1.0), V(1.15, 3.5, 1.0)], cuelga: false, escala: 0.9, delante: 1.3 },
    limites: { x: [-6, 6], y: [0.4, 8], z: [1.0, 11] },
    vista: { alta: [V(-2.0, 5.0, 9.0), V(0, 1.6, 0.8)], fin: [V(0, 4.6, 10), V(0, 2.0, 0.5)] },
    rotulo: rotuloMarca(2.2, V(0, 3.5, 0.0), { luz: 2 }),
    tipo: (e, i, E) => ultima(i, E) ? null : 'anuncio',
    tomas(tipo, e, d, ev, h) {
      if (tipo !== 'anuncio') return null
      const P = h.P
      if (e.fase === 'cartel') {
        h.toma(Math.min(1.8, d * 0.35), k => { const kk = easeIO(k); return { p: vmix(V(-3.0, 4.5, 8.0), V(-1.0, 1.7, 4.2), kk), t: vmix(V(0, 1.5, 0.5), V(-1.05, 1.55, 0.35), kk), fov: mix(52, 44, kk) } })
        h.toma(1.6, k => ({ p: V(-0.9, 1.6, 3.6 - k * 0.5), t: V(-1.05, 1.5, 0.35), fov: 44 }))
        h.toma(Math.max(0.3, d - Math.min(1.8, d * 0.35) - 1.6), k => { const c0 = P(); return { p: c0.clone().add(V(-0.5 + k * 0.2, 0, 2.7)), t: c0.clone().add(V(-0.2, -0.2, 0)), fov: 40 } })
      } else if (e.fase === 'factura') {
        h.toma(Math.min(2.0, d * 0.4), k => ({ p: V(1.15, 1.55, 3.9 - ease(k) * 0.6), t: V(1.05, 1.4, 0.35), fov: 44 }))
        h.toma(1.5, k => { const c0 = P(); return { p: c0.clone().add(V(0.4 - k * 0.2, 0, 2.6)), t: c0.clone().add(V(0.1, -0.15, 0)), fov: 38 } })
        h.toma(Math.max(0.3, d - Math.min(2.0, d * 0.4) - 1.5), k => ({ p: V(0, 1.9, 6.6 - k * 0.5), t: V(0, 1.5, 0.35), fov: 46 }))
      } else {
        h.toma(1.2, k => ({ p: V(0, 1.9, 7.0 - k * 0.5), t: V(0, 1.5, 0.35), fov: 46 }))
        h.toma(1.5, k => ({ p: V(0.15, 2.6, 5.2 - ease(k) * 0.5), t: V(0, 2.6, 1.2), fov: 44 }))
        h.toma(Math.max(0.3, d - 2.7), k => { const c0 = P(); return { p: c0.clone().add(V(-0.4 + k * 0.2, 0, 2.6)), t: c0.clone().add(V(0, -0.15, 0)), fov: 38 } })
      }
      return h.lista
    },
    animar(c) {
      const { e, l, t, tipo, i, E } = c
      luces(t)
      const fi = E.findIndex(z => z.fase === 'factura'), lf = fi >= 0 ? c.t - E[fi].ini : -1
      pintaCartel(cf, i < fi || fi < 0 ? 0 : i > fi ? (E0.real || 0) : (E0.real || 0) * easeIO((lf - 0.4) / 1.0))
      of.position.y = 1.55 + (tipo === 'anuncio' && e.fase === 'cartel' ? (1 - back(clamp((l - 0.2) / 0.4))) * -0.4 : 0)
      if (pct) { const di = E.findIndex(z => z.pct), ld = c.t - E[di].ini; pct.visible = di >= 0 && i >= di && i < E.length - 1; if (pct.visible) { const k = i === di ? back(clamp((ld - 0.5) / 0.4)) : 1; pct.position.set(0, 2.95, 1.2); pct.rotation.z = (-10 + (1 - k) * 30) * Math.PI / 180; pct.scale.setScalar(Math.max(0.001, k)) } }
    },
    sonidos(tipo, e, ev, suena, golpe) { if (tipo !== 'anuncio') return; if (e.fase === 'cartel') suena(0.2, 'pop', 0.7); if (e.fase === 'factura') { suena(0.4, 'pop', 0.7); suena(1.4, 'golpe', 0.7) } if (e.pct) { suena(0.5, 'golpe', 1); golpe(0.5) } },
  }
}

// =====================================================================================================
// 4. Paco hace cuentas: la pizarra del aula, con los gastos apilándose en tiza
function pizarra(e0) {
  const [a, b] = pal('pizarra', e0)
  R.scene.fog = null
  R.scene.add(new THREE.HemisphereLight('#FFF4E6', '#8A7A6A', 1.3))
  const L = [], E = []
  caja(L, 12, 5, 0.2, 0, 2.5, -0.1, '#E9DCC6'); caja(L, 12, 1.0, 0.03, 0, 0.5, 0.01, '#C9B697')
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshLambertMaterial({ color: '#B9874F' })); suelo.rotation.x = -Math.PI / 2; suelo.position.z = 5; suelo.receiveShadow = true; R.scene.add(suelo)
  caja(L, 3.2, 2.05, 0.08, -0.4, 2.2, 0.03, '#8A5A3C'); caja(L, 3.2, 0.08, 0.2, -0.4, 1.15, 0.1, '#8A5A3C')
  for (let k = 0; k < 3; k++) caja(L, 0.12, 0.03, 0.03, -1.4 + k * 0.3, 1.2, 0.12, ['#F6F0E6', '#F0A979', '#7FB2E5'][k])
  // Mesa del profe, una planta y un reloj
  caja(L, 1.6, 0.06, 0.8, 2.6, 0.78, 1.6, '#C9985F'); caja(L, 1.5, 0.7, 0.7, 2.6, 0.38, 1.6, '#A8763A')
  cilindro(L, 0.25, 0.04, 2.9, 3.6, 0.03, '#F6F0E6', 24, Math.PI / 2)
  estatico(L, E)
  const E0 = R.g.escenas.find(z => z.set === 'pizarra' && z.bloques?.length) || e0
  const pz = pantallaGrande(3.0, 1.85, V(-0.4, 2.2, 0.08), 1024); pz.m.material = new THREE.MeshLambertMaterial({ map: pz.l.t, emissive: '#FFFFFF', emissiveMap: pz.l.t, emissiveIntensity: 0.25 })
  const colores = ['#F0A979', '#7FB2E5', '#7FC49A', '#F0C46A', '#E8826B']
  const tiza = (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); const r = azar(5); for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.035})`; x.fillRect(r() * w, r() * h, 3 + r() * 10, 2) } }
  const dibuja = (e, l) => {
    const bs = e.bloques || [], max = Math.max(1, ...bs.map(z => z.v)), n = bs.filter((_, j) => l > 0.3 + j * 0.5).length, tot = e.total && l > 0.4 + bs.length * 0.5
    const vTot = tot ? e.total * easeIO((l - 0.4 - bs.length * 0.5) / 0.8) : 0
    pz.dibuja(`${e.titulo}|${n}|${Math.round(vTot)}|${bs.map(z => z.t).join()}`, (x, w, h) => {
      tiza(x, w, h); x.fillStyle = '#F6F0E6'; x.font = GEIST(700, 52); x.fillText(String(e.titulo || ''), 60, 90)
      x.fillRect(60, 110, w - 120, 4)
      bs.slice(0, n).forEach((z, j) => { const y = 170 + j * 100; x.fillStyle = '#F6F0E6'; x.font = GEIST(700, 40); x.fillText(z.t, 60, y + 20); x.fillStyle = colores[j % 5]; redondo(x, 60, y + 36, Math.max(40, (z.v / max) * 560), 34, 17); x.fill(); x.fillStyle = '#F6F0E6'; x.font = ARCH(800, 46); x.textAlign = 'right'; x.fillText(miles(z.v), w - 70, y + 66); x.textAlign = 'left' })
      if (tot) { const y = 190 + bs.length * 100; x.fillStyle = '#F6F0E6'; x.fillRect(60, y, w - 120, 5); x.font = GEIST(700, 44); x.fillText(e.totalTxt || 'Total', 60, y + 70); x.font = ARCH(900, 90); x.textAlign = 'right'; x.fillStyle = '#F0C46A'; x.fillText(miles(vTot), w - 70, y + 90); x.textAlign = 'left' }
    })
  }
  foco('#FFF1DC', V(0.5, 5.5, 5.5), V(0.3, 1.5, 1.2), 9, true)
  return {
    paco: { p: V(2.05, 0, 1.55), ry: -0.45 },
    otro: { p: V(3.0, 0, 2.2), ry: -0.75 },
    torre: { p: V(2.2, 0, 2.6), alto: 3.2, lejos: 4.0 },
    notas: { puntos: [V(-1.55, 2.9, 0.2), V(-0.4, 2.95, 0.2), V(0.75, 2.9, 0.2)], cuelga: false, escala: 0.9, delante: 1.4 },
    limites: { x: [-5.5, 5.5], y: [0.4, 6], z: [1.0, 10] },
    vista: { alta: [V(-2.5, 4.5, 8.0), V(0, 1.6, 0.8)], fin: [V(0.5, 4.2, 9), V(0, 1.8, 0.5)] },
    rotulo: rotuloMarca(1.3, V(2.6, 2.75, 0.02), { luz: 1.5 }),
    tipo: (e, i, E) => ultima(i, E) ? null : 'pizarra',
    tomas(tipo, e, d, ev, h) {
      if (tipo !== 'pizarra') return null
      const P = h.P, nb = (e.bloques || []).length
      h.toma(Math.min(1.7, d * 0.3), k => { const kk = easeIO(k); return { p: vmix(V(-2.5, 4.5, 8.5), V(0.3, 2.1, 6.2), kk), t: vmix(V(0, 1.6, 0.8), V(0.2, 1.9, 0.1), kk), fov: mix(56, 52, kk) } })
      if (nb) h.toma(Math.max(1.2, 0.5 + nb * 0.5), k => ({ p: V(-0.9 + k * 1.0, 2.2, 4.0), t: V(-0.8 + k * 0.8, 2.2, 0.1), fov: 42 }))
      h.toma(1.4, k => { const c0 = P(); return { p: c0.clone().add(V(-0.6 + k * 0.2, -0.05, 2.5)), t: c0.clone().add(V(0, -0.2, 0)), fov: 38 } })
      const usado = Math.min(1.7, d * 0.3) + (nb ? Math.max(1.2, 0.5 + nb * 0.5) : 0) + 1.4
      if (d - usado > 0.3) h.toma(d - usado, k => ({ p: V(-0.1, 2.0, 5.6 - ease(k) * 0.5), t: V(-0.3, e.total ? 1.7 : 2.2, 0.1), fov: 46 }))
      return h.lista
    },
    animar(c) { const { e, l, tipo, E, i } = c; if (tipo === 'pizarra') dibuja(e, l); else if (i > 0) { const k = [...E.slice(0, i)].reverse().find(z => z.set === 'pizarra'); if (k) dibuja(k, 99) } else dibuja(E0, 0) },
    sonidos(tipo, e, ev, suena, golpe) { if (tipo !== 'pizarra') return; (e.bloques || []).forEach((_, j) => suena(0.3 + j * 0.5, 'pop', 0.7)); if (e.total) { suena(0.4 + (e.bloques || []).length * 0.5, 'golpe', 0.9); golpe(0.4 + (e.bloques || []).length * 0.5, 0.5) } },
  }
}

const HACER = { concurso, juicio, anuncio, pizarra }
export default { sets: Object.keys(HACER), construir: e0 => HACER[e0.set](e0) }
