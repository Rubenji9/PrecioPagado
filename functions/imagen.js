// Imagen para compartir un resultado (1200×630): el trabajo, el veredicto, tu precio en LED y dónde cae
// frente a lo que paga la gente. Se dibuja con satori (HTML→SVG) y resvg (SVG→PNG), sin navegador.
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'
import { readFileSync } from 'node:fs'

const f = n => readFileSync(new URL(`./fuentes/${n}`, import.meta.url))
const FUENTES = [
  { name: 'Archivo', data: f('archivo-latin-800-normal.woff'), weight: 800, style: 'normal' },
  { name: 'Geist', data: f('geist-latin-400-normal.woff'), weight: 400, style: 'normal' },
  { name: 'Geist', data: f('geist-latin-600-normal.woff'), weight: 600, style: 'normal' },
  { name: 'Doto', data: f('doto-latin-800-normal.woff'), weight: 800, style: 'normal' },
]
const AZUL = '#131a2e', CREMA = '#F6F0E6', MELOCOTON = '#F0A979', VERDE = '#7FB596'
const eur = v => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.flat().filter(c => c !== null && c !== false) } })

const ETIQUETA = { bien: ['BUEN PRECIO', VERDE], normal: ['LO HABITUAL', CREMA], caro: ['CARO', MELOCOTON], muy: ['MUY CARO', '#E2774A'], pocos: ['POCOS CASOS', CREMA] }

export async function pintar({ nombre, sector, precio, s }) {
  const nivel = !s ? null : s.pocos ? 'pocos' : !precio ? null : precio < s.p25 ? 'bien' : precio <= s.p75 ? 'normal' : precio <= s.max ? 'caro' : 'muy'
  const [txt, color] = nivel ? ETIQUETA[nivel] : ['', CREMA]
  // Barra: rango total, la mitad central y tu precio
  let barra = null
  if (s && !s.pocos) {
    const lo = Math.min(s.min, precio || s.min) * 0.9, hi = Math.max(s.max, precio || 0) * 1.06, W = 1040
    const x = v => Math.round(((v - lo) / (hi - lo)) * W)
    barra = h('div', { position: 'relative', width: W, height: 70, marginTop: 34 },
      h('div', { position: 'absolute', left: 0, top: 26, width: W, height: 6, borderRadius: 6, backgroundColor: 'rgba(246,240,230,.15)' }),
      h('div', { position: 'absolute', left: x(s.p25), top: 21, width: Math.max(8, x(s.p75) - x(s.p25)), height: 16, borderRadius: 16, backgroundImage: `linear-gradient(90deg, ${VERDE}, ${CREMA}, ${MELOCOTON})` }),
      precio ? h('div', { position: 'absolute', left: x(precio) - 15, top: 14, width: 30, height: 30, borderRadius: 30, backgroundColor: '#fff', border: `6px solid ${AZUL}`, boxShadow: '0 0 24px rgba(255,255,255,.9)' }) : null,
      h('div', { position: 'absolute', left: 0, top: 48, fontSize: 20, color: 'rgba(246,240,230,.5)' }, eur(s.min)),
      h('div', { position: 'absolute', left: Math.min(W - 260, Math.max(0, x(s.med) - 130)), top: 48, width: 260, justifyContent: 'center', fontSize: 20, color: 'rgba(246,240,230,.7)' }, `lo habitual ${eur(s.med)}`),
      h('div', { position: 'absolute', right: 0, top: 48, fontSize: 20, color: 'rgba(246,240,230,.5)' }, eur(s.max)),
    )
  }
  const titulo = precio ? `Me piden ${eur(precio)}` : s ? `Lo habitual: ${eur(s.med)}` : 'Mira lo que paga la gente'
  const nodo = h('div', { position: 'relative', width: 1200, height: 630, flexDirection: 'column', padding: '54px 80px', backgroundColor: AZUL, backgroundImage: 'radial-gradient(circle at 92% 0%, rgba(240,169,121,.35), rgba(240,169,121,0) 45%)', color: CREMA, fontFamily: 'Geist' },
    h('div', { width: 1040, alignItems: 'center', justifyContent: 'space-between' },
      h('div', { alignItems: 'center', gap: 14 },
        h('svg', { width: 46, height: 46 }, ),
        h('div', { fontFamily: 'Archivo', fontSize: 28, letterSpacing: -1 }, 'precio pagado')),
      h('div', { fontSize: 22, color: 'rgba(246,240,230,.6)' }, sector)),
    h('div', { marginTop: 44, fontFamily: 'Archivo', fontSize: nombre.length > 26 ? 58 : 74, lineHeight: 1, letterSpacing: -2 }, nombre),
    h('div', { marginTop: 26, alignItems: 'center', gap: 26 },
      h('div', { fontFamily: 'Doto', fontSize: 92, color: MELOCOTON, lineHeight: 1 }, precio ? eur(precio) : s ? eur(s.med) : ''),
      txt ? h('div', { padding: '10px 22px', borderRadius: 40, fontSize: 26, fontWeight: 600, letterSpacing: 2, color: AZUL, backgroundColor: color }, txt) : null),
    h('div', { marginTop: 14, fontSize: 26, color: 'rgba(246,240,230,.75)' }, s && !s.pocos ? `${titulo}. La mitad de la gente paga entre ${eur(s.p25)} y ${eur(s.p75)}.` : titulo),
    barra,
    h('div', { position: 'absolute', left: 80, top: 548, width: 1040, justifyContent: 'space-between', alignItems: 'center', fontSize: 22, color: 'rgba(246,240,230,.55)' },
      h('div', {}, '¿Te están cobrando de más? Compruébalo gratis'),
      h('div', { color: MELOCOTON, fontWeight: 600 }, 'Precio Pagado')),
  )
  // El logo (etiqueta con ✓) se dibuja como SVG dentro del nodo
  nodo.props.children[0].props.children[0].props.children[0] = { type: 'svg', props: { width: 46, height: 46, viewBox: '0 0 40 40', children: [
    { type: 'path', props: { d: 'M11 4.5 L33 4.5 Q37 4.5 37 8.5 L37 31.5 Q37 35.5 33 35.5 L11 35.5 L3.5 26.5 L3.5 13.5 Z', fill: CREMA, transform: 'rotate(-8 20 20)' } },
    { type: 'circle', props: { cx: 10.2, cy: 12.4, r: 2.3, fill: AZUL, transform: 'rotate(-8 20 20)' } },
    { type: 'path', props: { d: 'M14.5 21.5 L19.5 26.5 L29 15', fill: 'none', stroke: MELOCOTON, strokeWidth: 3.6, strokeLinecap: 'round', strokeLinejoin: 'round', transform: 'rotate(-8 20 20)' } },
  ] } }
  const svg = await satori(nodo, { width: 1200, height: 630, fonts: FUENTES })
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
}

// Imagen para compartir el resultado de una calculadora (1200×630): de qué calculadora es, la cifra en LED y la frase
export async function pintarCalculadora({ calculadora, cifra, frase }) {
  const nodo = h('div', { position: 'relative', width: 1200, height: 630, flexDirection: 'column', padding: '54px 80px', backgroundColor: AZUL, color: CREMA, fontFamily: 'Geist' },
    h('div', { width: 1040, alignItems: 'center', justifyContent: 'space-between' },
      h('div', { alignItems: 'center', gap: 14 }, h('div', { fontFamily: 'Archivo', fontSize: 28, letterSpacing: -1 }, 'precio pagado')),
      h('div', { fontSize: 22, color: 'rgba(246,240,230,.6)' }, 'Calculadora')),
    h('div', { marginTop: 46, fontSize: 30, color: 'rgba(246,240,230,.75)' }, calculadora),
    cifra ? h('div', { marginTop: 18, fontFamily: 'Doto', fontSize: cifra.length > 9 ? 96 : 132, color: MELOCOTON, lineHeight: 1 }, cifra) : null,
    h('div', { marginTop: cifra ? 26 : 70, fontFamily: 'Archivo', fontSize: cifra ? (frase.length > 40 ? 48 : 60) : 84, lineHeight: 1.05, letterSpacing: -1.5, width: 1040 }, frase),
    h('div', { position: 'absolute', left: 80, top: 548, width: 1040, justifyContent: 'space-between', alignItems: 'center', fontSize: 22, color: 'rgba(246,240,230,.55)' },
      h('div', {}, 'Hazla con tus números, gratis'),
      h('div', { color: MELOCOTON, fontWeight: 600 }, 'Precio Pagado')),
  )
  const svg = await satori(nodo, { width: 1200, height: 630, fonts: FUENTES })
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
}
