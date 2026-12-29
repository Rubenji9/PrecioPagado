// Las series de Paco: cada una con su decorado, sus colores y su animación encima.
// Se carga después de historia.js y añade decorados (DECORADOS) y lo que va encima (EXTRA).
/* global DECORADOS, EXTRA, SUELO, LINEA, H, W, esc, ease, easeIO, back, clamp, suena, miles */

;(() => {
Object.assign(QDEF, { concurso: { x: 540 }, juicio: { x: 540, escala: 0.85 }, rayos: { x: 935, escala: 0.6, mira: 'izq' }, anuncio: { x: 540, escala: 0.55 }, ascensor: { x: 460, escala: 0.85 }, tiempo: { x: 540, escala: 0.7 }, pizarra: { x: 970, escala: 0.56, mira: 'izq' } })
const fmt = v => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`
// Paletas: el director puede cambiar el color de cada serie (0, 1 o 2)
const PAL = {
  concurso: [['#3B1E6E', '#5B2C9E', '#F0C46A'], ['#0F3B4C', '#13617A', '#F0A979'], ['#5A1530', '#8C2147', '#FFD98A']],
  juicio: [['#5B3A29', '#7A4E36', '#C9A26B'], ['#2F3B4F', '#45556F', '#C9A26B'], ['#4A2C3A', '#6B3F53', '#E0B77A']],
  mapa: [['#9CD3F2', '#F6E7C8', '#7FC49A'], ['#1F2A48', '#E7D7BE', '#F0A979'], ['#BFE3F2', '#FBEFD5', '#F2B66D']],
  rayos: [['#0B1E3A', '#10325C', '#5FD3FF'], ['#0E2A2A', '#124545', '#6CF2C2'], ['#1D1238', '#2E1D5C', '#B48CFF']],
  anuncio: [['#FFE3A8', '#F06B8C', '#1F2A48'], ['#BFF0DA', '#3D6FB6', '#1F2A48'], ['#FFD1BA', '#8C2147', '#1F2A48']],
  ascensor: [['#C9A26B', '#7A5A3A', '#F0C46A'], ['#9AA6BF', '#4A5477', '#F0A979'], ['#B9D4D6', '#3E6B6E', '#F0C46A']],
  tiempo: [['#120F2E', '#3B2C7A', '#6CF2C2'], ['#2A0F2E', '#6B2C7A', '#FFD98A'], ['#0F242E', '#1F5A6E', '#F0A979']],
  pizarra: [['#2F4F3A', '#3D6B4D', '#F6F0E6'], ['#2B2F4A', '#3A4064', '#F6F0E6'], ['#4A3A2F', '#6B5440', '#F6F0E6']],
}
const pal = (s, e) => PAL[s][(e.paleta ?? 0) % 3]
const txt = (x, y, t, { size = 48, color = '#F6F0E6', peso = 800, ancla = 'middle', fam = 'Archivo', extra = '' } = {}) => `<text x="${x}" y="${y}" text-anchor="${ancla}" font-family="${fam}" font-weight="${peso}" font-size="${size}" fill="${color}" ${extra}>${esc(t)}</text>`
// Corta un texto en líneas de unos n caracteres
const lineas = (t, n) => { const out = []; let a = ''; for (const w of String(t).split(/\s+/)) { if ((a + ' ' + w).trim().length > n && a) { out.push(a); a = w } else a = (a + ' ' + w).trim() } if (a) out.push(a); return out }
const suelo = (c1, c2) => `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="${c1}"/><rect x="-400" y="${SUELO}" width="1880" height="18" fill="${c2}"/>`

// ---------- 1. El concurso: plató con luces, pantalla y tres pulsadores ----------
DECORADOS.concurso = (luz, id, _v, e = {}) => {
  const [a, b, c] = pal('concurso', e)
  return {
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="${a}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${-400 + i * 170} 0 q40 ${SUELO / 2} 0 ${SUELO}" fill="none" stroke="${b}" stroke-width="60" opacity=".6"/>`).join('')}
      ${Array.from({ length: 18 }, (_, i) => `<circle data-bombilla="${i}" cx="${60 + i * 56}" cy="230" r="14" fill="${c}"/>`).join('')}
      <g data-foco><path d="M140 -40 L40 ${SUELO} H340 Z" fill="#FFFFFF" opacity=".07"/><path d="M940 -40 L740 ${SUELO} H1040 Z" fill="#FFFFFF" opacity=".07"/></g>`,
    medio: `<g transform="translate(120 470)"><rect width="840" height="330" rx="36" fill="#120A26" stroke="${LINEA}" stroke-width="10"/><rect x="18" y="18" width="804" height="294" rx="24" fill="${b}" opacity=".55"/></g>
`,
    suelo: suelo('#1A1033', c),
  }
}
EXTRA.concurso = {
  capa(e) {
    const ops = e.opciones || [], colores = ['#D9503C', '#3D6FB6', '#2E8B64']
    const preg = lineas(e.pregunta || '', 22)
    return `<g data-c-preg>${preg.slice(0, 3).map((l, i) => txt(540, 650 + i * 74 - (preg.length - 1) * 37, l, { size: 60 })).join('')}</g>
      ${ops.length ? `<g data-c-ops>${ops.map((v, i) => `<g data-c-op="${i}" transform="translate(${250 + i * 290} 640)" opacity="0"><rect x="-130" y="-70" width="260" height="140" rx="30" fill="${colores[i]}" stroke="${LINEA}" stroke-width="9"/>${txt(0, 22, fmt(v), { size: v >= 1000 ? 50 : 60, color: '#fff', peso: 900 })}<circle cx="-112" cy="-56" r="34" fill="#F6F0E6" stroke="${LINEA}" stroke-width="6"/>${txt(-112, -42, 'ABC'[i], { size: 40, color: LINEA })}</g>`).join('')}</g>` : ''}
      ${e.fase === 'pregunta' ? `<g data-c-cuenta transform="translate(880 470)"><circle r="92" fill="#F0C46A" stroke="${LINEA}" stroke-width="9"/><g transform="translate(0 44)">${txt(0, 0, '3', { size: 130, color: '#F0C46A', peso: 900, extra: 'data-c-num fill="#1A2238"' })}</g></g>` : ''}
      ${e.fase === 'revela' ? `<g data-c-conf>${Array.from({ length: 36 }, (_, i) => `<rect data-cf="${i}" x="${(i * 97) % 1080}" y="-40" width="18" height="30" rx="4" fill="${['#F0C46A', '#D9503C', '#7FC49A', '#7FB2E5', '#F6F0E6'][i % 5]}"/>`).join('')}</g>` : ''}`
  },
  delante: e => { const [, b, c] = pal('concurso', e); return `<rect x="260" y="${SUELO - 300}" width="560" height="300" rx="24" fill="${b}" stroke="${LINEA}" stroke-width="9"/><rect x="260" y="${SUELO - 300}" width="560" height="44" rx="20" fill="${c}" stroke="${LINEA}" stroke-width="8"/>${txt(540, SUELO - 130, 'PACO', { size: 60, color: c, peso: 900 })}<g transform="translate(540 ${SUELO - 300})"><rect x="-80" y="-70" width="160" height="80" rx="16" fill="#3A3A3A" stroke="${LINEA}" stroke-width="7"/><ellipse data-c-pulsa cx="0" cy="-74" rx="62" ry="30" fill="#D9503C" stroke="${LINEA}" stroke-width="7"/></g>` },
  preparar(o) { const q = s => o.el.querySelector(s), qa = s => [...o.el.querySelectorAll(s)]; o.c = { ops: qa('[data-c-op]'), num: q('[data-c-num]'), conf: qa('[data-cf]'), bomb: qa('[data-bombilla]'), pulsa: q('[data-c-pulsa]'), preg: q('[data-c-preg]') } },
  sonidos(e) { if (e.fase === 'pregunta') [0.9, 1.9, 2.9].forEach(t => suena(e.ini + t, 'pop', .8)); if (e.fase === 'revela') suena(e.ini + .3, 'golpe', 1) },
  mover(o, l) {
    const e = o.e, c = o.c
    c.bomb.forEach((b, i) => b.setAttribute('opacity', (Math.floor(l * 6) + i) % 3 === 0 ? 1 : .35))
    if (c.preg && c.ops.length) c.preg.setAttribute('opacity', e.fase === 'pregunta' || e.fase === 'revela' ? 0 : 1)
    c.ops.forEach((g, i) => {
      const k = back(clamp((l - 0.2 - i * 0.25) / 0.4)), ok = i === e.correcta
      const fuera = e.fase === 'revela' && !ok ? clamp((l - 0.3) / 0.3) : 0
      g.setAttribute('opacity', (clamp((l - 0.2 - i * 0.25) / 0.1) * (1 - fuera * 0.75)).toFixed(2))
      const s = (0.5 + k * 0.5) * (e.fase === 'revela' && ok ? 1 + back(clamp((l - 0.3) / 0.4)) * 0.25 : 1)
      g.setAttribute('transform', `translate(${250 + i * 290} ${e.fase === 'revela' && ok ? 640 - ease(clamp((l - .3) / .4)) * 30 : 640}) scale(${s.toFixed(3)})`)
    })
    if (c.num) { const n = 3 - Math.floor(clamp((l - 0.6) / 3) * 3); c.num.textContent = l < 3.6 ? String(Math.max(1, n)) : '¡YA!'; c.num.setAttribute('font-size', l < 3.6 ? 130 : 64); c.num.setAttribute('transform', `scale(${(1.25 - ((l - 0.6) % 1) * 0.25).toFixed(3)})`) }
    c.conf.forEach((x, i) => { const t = Math.max(0, l - 0.3 - (i % 6) * 0.05); x.setAttribute('y', (-40 + t * (500 + (i % 5) * 120)).toFixed(1)); x.setAttribute('transform', `rotate(${(t * 300 + i * 40).toFixed(0)} ${x.getAttribute('x')} ${x.getAttribute('y')})`) })
    if (c.pulsa) { const p = e.fase === 'pregunta' && l > 3.4 && l < 3.6 ? 10 : 0; c.pulsa.setAttribute('cy', -74 + p) }
  },
}

// ---------- 2. El juicio: sala con estrado, Paco de juez y el mazo ----------
DECORADOS.juicio = (luz, id, _v, e = {}) => {
  const [a, b, c] = pal('juicio', e)
  return {
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="${a}"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${-400 + i * 200}" y="380" width="170" height="${SUELO - 520}" rx="10" fill="${b}" stroke="${LINEA}" stroke-width="6" opacity=".9"/>`).join('')}
      <rect x="-400" y="300" width="1880" height="60" fill="${c}" stroke="${LINEA}" stroke-width="7"/>
      <g transform="translate(540 520)"><circle r="120" fill="${c}" stroke="${LINEA}" stroke-width="8"/><path d="M0 -70 v140 M-70 -30 h140 M-70 -30 l-30 60 h60z M70 -30 l-30 60 h60z" fill="#F6F0E6" stroke="${LINEA}" stroke-width="7" stroke-linejoin="round"/></g>`,
    medio: '',
    suelo: suelo('#3E2A1E', c),
  }
}
EXTRA.juicio = {
  capa(e) {
    const p = e.papel
    return `${e.caso ? `<g transform="translate(540 820)"><rect x="-200" y="-50" width="400" height="80" rx="16" fill="#F6F0E6" stroke="${LINEA}" stroke-width="7"/>${txt(0, 6, `CASO Nº ${e.caso}`, { size: 44, color: LINEA, peso: 900 })}</g>` : ''}
      ${p ? `<g data-j-papel opacity="0"><g transform="translate(140 490)"><rect width="800" height="${130 + p.lineas.length * 90}" rx="22" fill="#FFFDF6" stroke="${LINEA}" stroke-width="9"/>${txt(60, 90, p.titulo, { size: 46, color: '#8a5a3c', ancla: 'start' })}${p.lineas.map((l, i) => `<g data-j-linea="${i}" opacity="0">${lineas(l, 30).slice(0, 2).map((x, j) => txt(60, 165 + i * 90 + j * 42, x, { size: 40, color: LINEA, peso: 700, fam: 'Geist', ancla: 'start' })).join('')}</g>`).join('')}</g></g>` : ''}
      ${e.veredicto ? `<g data-j-sello transform="translate(540 700)" opacity="0"><rect x="-330" y="-110" width="660" height="200" rx="30" fill="none" stroke="${{ si: '#2E8B64', depende: '#D9822B', poco: '#C4462F' }[e.veredicto]}" stroke-width="18"/>${txt(0, 30, { si: 'PUEDES RECLAMAR', depende: 'DEPENDE', poco: 'DIFÍCIL' }[e.veredicto], { size: e.veredicto === 'si' ? 76 : 110, color: { si: '#2E8B64', depende: '#D9822B', poco: '#C4462F' }[e.veredicto], peso: 900 })}</g>` : ''}`
  },
  // El estrado por delante de Paco, y el mazo
  delante: e => { const [, b, c] = pal('juicio', e); return `<g transform="translate(540 ${SUELO})"><rect x="-430" y="-380" width="860" height="380" rx="18" fill="${b}" stroke="${LINEA}" stroke-width="10"/><rect x="-460" y="-400" width="920" height="50" rx="14" fill="${c}" stroke="${LINEA}" stroke-width="8"/><rect x="-120" y="-300" width="240" height="200" rx="14" fill="${c}" opacity=".5" stroke="${LINEA}" stroke-width="6"/></g>
    <g data-j-mazo transform="translate(760 ${SUELO - 420})"><rect x="-10" y="-150" width="20" height="150" rx="8" fill="#8A5A3C" stroke="${LINEA}" stroke-width="6"/><rect x="-60" y="-190" width="120" height="60" rx="16" fill="#8A5A3C" stroke="${LINEA}" stroke-width="7"/></g>` },
  preparar(o) { const q = s => o.el.querySelector(s); o.j = { papel: q('[data-j-papel]'), lineas: [...o.el.querySelectorAll('[data-j-linea]')], sello: q('[data-j-sello]'), mazo: q('[data-j-mazo]') } },
  sonidos(e) { if (e.veredicto) { suena(e.ini + .5, 'golpe', 1.1); suena(e.ini + 1.1, 'golpe', 1) } },
  sacudida(e, l) { return e.veredicto && l > 1.1 && l < 1.4 ? Math.sin(l * 95) * 18 * (1 - (l - 1.1) / .3) : 0 },
  mover(o, l) {
    const j = o.j, e = o.e
    if (j.papel) { const k = back(clamp((l - .2) / .5)); j.papel.setAttribute('opacity', clamp((l - .2) / .1)); j.papel.setAttribute('transform', `translate(0 ${((1 - k) * 300).toFixed(1)})`); j.lineas.forEach((x, i) => x.setAttribute('opacity', clamp((l - .7 - i * .55) / .2))) }
    // El mazo: golpea dos veces en el veredicto; si no, se queda quieto
    const golpe = t => { const d = l - t; return d > -0.25 && d < 0 ? -40 * (1 + d / .25) : d >= 0 && d < .15 ? -40 * (1 - d / .15) * 0 : 0 }
    if (j.mazo) { const a = e.veredicto ? (l < .5 ? -45 * ease(l / .4) : l < .6 ? -45 + 75 * ((l - .5) / .1) : l < 1.0 ? 30 - 75 * ease((l - .6) / .4) : l < 1.1 ? -45 + 75 * ((l - 1) / .1) : 30) : -10 + Math.sin(l * 1.5) * 3; j.mazo.setAttribute('transform', `translate(760 ${SUELO - 420}) rotate(${a.toFixed(1)} 0 0)`); void golpe }
    if (j.sello) { const k = back(clamp((l - 1.15) / .3)); j.sello.setAttribute('opacity', clamp((l - 1.15) / .06)); j.sello.setAttribute('transform', `translate(540 700) rotate(${(-8 + (1 - k) * -20).toFixed(1)}) scale(${(2.2 - k * 1.2).toFixed(3)})`) }
  },
}

// ---------- 3. Paco de viaje: mapa de España con chinchetas de precio y su coche ----------
// El contorno es un dibujo aproximado (no un mapa exacto); las ciudades van con su latitud y longitud
const LON0 = -9.6, LAT0 = 44.2, KX = 93 * 0.766, KY = 93
const proy = (lat, lon) => [70 + (lon - LON0) * KX, 360 + (LAT0 - lat) * KY]
const COSTA = [[43.37, -8.4], [42.88, -9.27], [42.2, -8.85], [41.87, -8.87], [41.95, -6.6], [41.4, -6.3], [40.9, -6.85], [40.0, -7.0], [39.0, -7.3], [38.2, -7.1], [37.2, -7.42], [37.2, -6.9], [36.5, -6.3], [36.0, -5.6], [36.15, -5.4], [36.7, -4.4], [36.73, -3.5], [36.83, -2.45], [36.72, -2.19], [37.6, -0.98], [37.63, -0.69], [38.34, -0.48], [38.73, 0.23], [39.47, -0.33], [39.98, -0.02], [40.7, 0.85], [41.1, 1.25], [41.38, 2.17], [42.32, 3.32], [42.43, 3.17], [42.7, 1.5], [42.8, 0.0], [43.05, -1.0], [43.35, -1.78], [43.3, -2.95], [43.46, -3.8], [43.54, -5.66], [43.66, -5.85], [43.54, -7.04], [43.79, -7.69], [43.48, -8.23]]
const ISLAS = [[[39.95, 2.8], [39.6, 3.45], [39.35, 3.05], [39.55, 2.4]], [[40.05, 3.8], [39.9, 4.3], [39.85, 3.85]], [[39.1, 1.2], [38.85, 1.55], [38.9, 1.25]]]
DECORADOS.mapa = (luz, id, _v, e = {}) => {
  const [mar, tierra, verde] = pal('mapa', e), d = COSTA.map(([la, lo], i) => `${i ? 'L' : 'M'}${proy(la, lo).map(v => v.toFixed(0)).join(' ')}`).join(' ') + 'Z'
  return {
    fondo: `<rect x="-400" y="0" width="1880" height="${H}" fill="${mar}"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${-200 + (i % 4) * 330} ${420 + Math.floor(i / 4) * 900} q40 -20 80 0 t80 0" fill="none" stroke="#FFFFFF" stroke-width="6" opacity=".35"/>`).join('')}`,
    medio: `<path d="${d}" fill="${tierra}" stroke="${LINEA}" stroke-width="10" stroke-linejoin="round"/>${ISLAS.map(isla => `<path d="${isla.map(([la, lo], i) => `${i ? 'L' : 'M'}${proy(la, lo).map(v => v.toFixed(0)).join(' ')}`).join(' ')}Z" fill="${tierra}" stroke="${LINEA}" stroke-width="7"/>`).join('')}
      <path d="M300 700 q60 -40 120 10 t140 -20 M260 900 q90 30 180 -10" fill="none" stroke="${verde}" stroke-width="12" stroke-linecap="round" opacity=".5"/>
      <g transform="translate(60 1180)"><rect width="230" height="150" rx="16" fill="none" stroke="${LINEA}" stroke-width="5" stroke-dasharray="14 10"/><ellipse cx="70" cy="80" rx="30" ry="18" fill="${tierra}" stroke="${LINEA}" stroke-width="5"/><ellipse cx="150" cy="70" rx="26" ry="16" fill="${tierra}" stroke="${LINEA}" stroke-width="5"/>${txt(115, 135, 'Canarias', { size: 26, color: LINEA, peso: 700, fam: 'Geist' })}</g>`,
    suelo: '',
  }
}
EXTRA.mapa = {
  capa(e) {
    const zs = e.zonas || [], hasta = e.hasta ?? zs.length
    return `${zs.length > 1 ? `<path data-m-ruta d="${zs.map((z, i) => `${i ? 'L' : 'M'}${z.x} ${z.y}`).join(' ')}" fill="none" stroke="#1A2238" stroke-width="8" stroke-dasharray="20 16" opacity=".55"/>` : ''}
      ${zs.map((z, i) => `<g data-m-pin="${i}" transform="translate(${z.x} ${z.y})" opacity="${i < hasta ? 1 : 0}"><path d="M0 0 c-30 -40 -40 -60 -40 -80 a40 40 0 1 1 80 0 c0 20 -10 40 -40 80z" fill="${z.caro ? '#D9503C' : z.barato ? '#2E8B64' : '#F0A979'}" stroke="${LINEA}" stroke-width="7"/><circle cy="-80" r="16" fill="#fff"/>
        <g transform="translate(0 -140)"><rect x="-150" y="-62" width="300" height="104" rx="22" fill="#FFFFFF" stroke="${LINEA}" stroke-width="7"/>${txt(0, -18, z.t, { size: 30, color: '#5f594d', peso: 700, fam: 'Geist' })}${txt(0, 26, fmt(z.v), { size: 46, color: LINEA, peso: 900 })}</g></g>`).join('')}
      <g data-m-coche transform="translate(${zs[0]?.x ?? 540} ${zs[0]?.y ?? 800})"><g transform="translate(-60 -40)"><rect x="0" y="10" width="120" height="44" rx="16" fill="#F0A979" stroke="${LINEA}" stroke-width="6"/><path d="M25 12 l14 -22 h44 l14 22z" fill="#BFE3F2" stroke="${LINEA}" stroke-width="5"/><circle cx="28" cy="56" r="14" fill="${LINEA}"/><circle cx="92" cy="56" r="14" fill="${LINEA}"/></g></g>
      ${e.compara ? `<g data-m-comp opacity="0" transform="translate(540 1460)"><rect x="-420" y="-90" width="840" height="170" rx="34" fill="#1F2A48" stroke="${LINEA}" stroke-width="8"/>${txt(0, -18, `${e.compara.caro} paga`, { size: 40, color: '#F6F0E6', peso: 700, fam: 'Geist' })}${txt(0, 52, `un ${e.compara.pct} % más que ${e.compara.barato}`, { size: 50, color: '#F0A979', peso: 900 })}</g>` : ''}`
  },
  preparar(o) { o.m = { pins: [...o.el.querySelectorAll('[data-m-pin]')], coche: o.el.querySelector('[data-m-coche]'), comp: o.el.querySelector('[data-m-comp]') } },
  sonidos(e) { (e.zonas || []).forEach((_, i) => { if (i >= (e.desde ?? 0) && i < (e.hasta ?? 0)) suena(e.ini + 0.9 + (i - (e.desde ?? 0)) * 1.1, 'pop', .8) }) },
  mover(o, l) {
    const e = o.e, zs = e.zonas || [], desde = e.desde ?? 0, hasta = e.hasta ?? zs.length
    // El coche va de chincheta en chincheta: cada tramo, 1,1 s
    const k = clamp((l - 0.3) / Math.max(1, (hasta - desde)) / 1.1 * Math.max(1, (hasta - desde))), tramo = Math.min(hasta - 1, desde + Math.floor((l - 0.3) / 1.1)), f = easeIO(((l - 0.3) % 1.1) / 1.1)
    if (o.m.coche && zs.length) {
      const a = zs[Math.max(0, Math.min(zs.length - 1, tramo - 1 < desde - 1 ? desde - 1 : tramo - 1))] ?? zs[0], b = zs[Math.max(0, tramo)] ?? zs[0]
      const [x, y] = l < 0.3 || hasta <= desde ? [zs[Math.max(0, desde - 1)]?.x ?? zs[0].x, zs[Math.max(0, desde - 1)]?.y ?? zs[0].y] : [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f]
      o.m.coche.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + Math.sin(l * 14) * 3).toFixed(1)})`)
      void k
    }
    o.m.pins.forEach((p, i) => { if (i < desde) { p.setAttribute('opacity', 1); return } if (i >= hasta) { p.setAttribute('opacity', 0); return } const t = l - 0.9 - (i - desde) * 1.1, s = back(clamp(t / .35)); p.setAttribute('opacity', clamp(t / .08)); p.setAttribute('transform', `translate(${zs[i].x} ${zs[i].y}) scale(${s.toFixed(3)})`) })
    if (o.m.comp) { const s = back(clamp((l - .4) / .4)); o.m.comp.setAttribute('opacity', clamp((l - .4) / .1)); o.m.comp.setAttribute('transform', `translate(540 1460) scale(${s.toFixed(3)})`) }
  },
}

// ---------- 4. Rayos X: una factura gigante que se escanea línea a línea ----------
DECORADOS.rayos = (luz, id, _v, e = {}) => {
  const [a, b, c] = pal('rayos', e)
  return {
    fondo: `<rect x="-400" y="0" width="1880" height="${H}" fill="${a}"/>${Array.from({ length: 30 }, (_, i) => `<rect x="${-400 + i * 70}" y="0" width="2" height="${H}" fill="${c}" opacity=".12"/><rect x="-400" y="${i * 70}" width="1880" height="2" fill="${c}" opacity=".12"/>`).join('')}`,
    medio: '', suelo: '',
  }
}
EXTRA.rayos = {
  capa(e) {
    const [, b, c] = pal('rayos', e), ls = e.lineas || []
    return `<g transform="translate(140 470)"><rect width="800" height="${360 + ls.length * 130}" rx="18" fill="${b}" stroke="${c}" stroke-width="6"/>
      ${txt(60, 90, e.cabecera || 'FACTURA', { size: 42, color: c, ancla: 'start', fam: 'Geist', peso: 700 })}${txt(740, 90, e.lugar || '', { size: 32, color: c, ancla: 'end', fam: 'Geist', peso: 600, extra: 'opacity=".7"' })}
      <rect x="60" y="120" width="680" height="4" fill="${c}" opacity=".4"/>
      ${ls.map((x, i) => `<g data-r-linea="${i}"><rect x="40" y="${150 + i * 130}" width="720" height="110" rx="16" fill="${c}" opacity="0" data-r-luz="${i}"/>${txt(70, 222 + i * 130, x.t, { size: 46, color: '#F6F0E6', ancla: 'start', fam: 'Geist', peso: 700 })}${txt(730, 222 + i * 130, x.v ? fmt(x.v) : '', { size: 52, color: '#F6F0E6', ancla: 'end' })}${x.nota ? txt(70, 254 + i * 130, x.nota, { size: 28, color: c, ancla: 'start', fam: 'Geist', peso: 600 }) : ''}</g>`).join('')}
      <rect x="60" y="${170 + ls.length * 130}" width="680" height="4" fill="${c}" opacity=".4"/>
      <g data-r-total opacity="${e.fase === 'total' ? 0 : 0.25}">${txt(70, 260 + ls.length * 130, 'TOTAL', { size: 50, color: c, ancla: 'start' })}${txt(730, 270 + ls.length * 130, fmt(e.total || 0), { size: 90, color: '#FFFFFF', ancla: 'end', peso: 900 })}</g>
      <rect data-r-barra x="-20" y="0" width="840" height="16" rx="8" fill="${c}" opacity="0"/></g>
      ${e.normal ? `<g data-r-normal opacity="0" transform="translate(540 ${470 + 420 + ls.length * 130})"><rect x="-330" y="-60" width="660" height="120" rx="28" fill="#F6F0E6" stroke="${LINEA}" stroke-width="7"/>${txt(0, 18, `Lo normal: ${fmt(e.normal)}`, { size: 52, color: LINEA, peso: 900 })}</g>` : ''}`
  },
  preparar(o) { o.r = { luces: [...o.el.querySelectorAll('[data-r-luz]')], barra: o.el.querySelector('[data-r-barra]'), total: o.el.querySelector('[data-r-total]'), normal: o.el.querySelector('[data-r-normal]') } },
  sonidos(e) { if (e.fase === 'total') suena(e.ini + .4, 'golpe', 1) },
  mover(o, l) {
    const e = o.e, ls = e.lineas || [], foco = e.foco ?? -1, alto = 360 + ls.length * 130
    if (e.fase === 'escaneo' || e.fase === 'intro') { const y = ((l * 0.55) % 1) * alto; o.r.barra.setAttribute('y', y.toFixed(1)); o.r.barra.setAttribute('opacity', '.8') } else o.r.barra.setAttribute('opacity', 0)
    o.r.luces.forEach((x, i) => x.setAttribute('opacity', i === foco ? (0.25 + Math.abs(Math.sin(l * 4)) * 0.2).toFixed(2) : 0))
    if (e.fase === 'total') { const k = back(clamp((l - .3) / .4)); o.r.total.setAttribute('opacity', clamp((l - .3) / .1)); o.r.total.setAttribute('transform', `translate(${(1 - k) * 80} 0)`) }
    if (o.r.normal) { const k = back(clamp((l - 1.2) / .4)); o.r.normal.setAttribute('opacity', clamp((l - 1.2) / .1)); o.r.normal.setAttribute('transform', `translate(540 ${470 + 420 + ls.length * 130}) scale(${k.toFixed(3)})`) }
  },
}

// ---------- 5. Lo que anuncian y lo que pagas: pantalla partida, cartel brillante contra factura ----------
DECORADOS.anuncio = (luz, id, _v, e = {}) => {
  const [a, b] = pal('anuncio', e)
  return {
    fondo: `<rect x="-400" y="0" width="940" height="${H}" fill="${a}"/><rect x="540" y="0" width="940" height="${H}" fill="#2B2F4A"/><rect x="530" y="0" width="20" height="${H}" fill="${LINEA}"/>
      ${Array.from({ length: 10 }, (_, i) => `<circle data-a-brillo="${i}" cx="${60 + (i * 53) % 440}" cy="${400 + (i * 131) % 700}" r="10" fill="#FFFFFF"/>`).join('')}`,
    medio: `<g transform="translate(70 410)"><rect width="420" height="560" rx="28" fill="#FFFFFF" stroke="${LINEA}" stroke-width="9"/><rect x="0" y="0" width="420" height="110" rx="28" fill="${b}" stroke="${LINEA}" stroke-width="9"/>${txt(210, 72, '¡OFERTA!', { size: 52, color: '#fff', peso: 900 })}</g>
      <g transform="translate(590 410)"><rect width="420" height="600" rx="10" fill="#F6F0E6" stroke="${LINEA}" stroke-width="9"/>${[0, 1, 2, 3].map(i => `<rect x="40" y="${70 + i * 46}" width="${340 - (i % 2) * 90}" height="18" rx="9" fill="#C9CED8"/>`).join('')}${txt(210, 320, 'TOTAL', { size: 40, color: '#8a7f6e' })}</g>`,
    suelo: '',
  }
}
EXTRA.anuncio = {
  capa(e) {
    return `<g transform="translate(0 50)"><g data-a-cartel opacity="0">${txt(280, 560, 'Desde', { size: 54, color: LINEA, fam: 'Geist', peso: 700 })}${txt(280, 700, fmt(e.anunciado || 0), { size: 120, color: pal('anuncio', e)[1], peso: 900 })}${txt(280, 790, e.nombre || '', { size: 34, color: '#5f594d', fam: 'Geist', peso: 700 })}</g>
      <g data-a-factura opacity="0">${txt(800, 800, fmt(e.real || 0), { size: 110, color: '#D9503C', peso: 900 })}${txt(800, 880, 'lo que se paga', { size: 34, color: '#5f594d', fam: 'Geist', peso: 700 })}</g></g>
      ${e.pct ? `<g data-a-pct opacity="0" transform="translate(540 1010)"><circle r="125" fill="#D9503C" stroke="${LINEA}" stroke-width="10"/>${txt(0, 10, `+${e.pct} %`, { size: 82, color: '#fff', peso: 900 })}${txt(0, 66, 'de más', { size: 34, color: '#fff', fam: 'Geist', peso: 700 })}</g>` : ''}`
  },
  preparar(o) { const q = s => o.el.querySelector(s); o.a = { cartel: q('[data-a-cartel]'), factura: q('[data-a-factura]'), pct: q('[data-a-pct]'), brillos: [...o.el.querySelectorAll('[data-a-brillo]')] } },
  sonidos(e) { if (e.pct) suena(e.ini + .5, 'golpe', 1) },
  mover(o, l) {
    const e = o.e, ver = e.fase !== 'cartel' ? 1 : 0
    o.a.brillos.forEach((b, i) => { const k = (l * 1.2 + i / 10) % 1; b.setAttribute('r', (4 + Math.sin(k * Math.PI) * 14).toFixed(1)); b.setAttribute('opacity', Math.sin(k * Math.PI).toFixed(2)) })
    o.a.cartel.setAttribute('opacity', clamp((l - .2) / .2)); o.a.cartel.setAttribute('transform', `translate(0 ${((1 - back(clamp((l - .2) / .4))) * 60).toFixed(1)})`)
    o.a.factura.setAttribute('opacity', e.fase === 'cartel' ? 0 : e.fase === 'factura' ? clamp((l - .4) / .2) : 1)
    if (e.fase === 'factura') o.a.factura.setAttribute('transform', `translate(0 ${((1 - back(clamp((l - .4) / .4))) * 80).toFixed(1)})`)
    if (o.a.pct) { const k = back(clamp((l - .5) / .4)); o.a.pct.setAttribute('opacity', clamp((l - .5) / .1)); o.a.pct.setAttribute('transform', `translate(540 1010) rotate(${(-10 + (1 - k) * 30).toFixed(1)}) scale(${(k).toFixed(3)})`) }
    void ver
  },
}

// ---------- 6. El ascensor de precios: cada piso, un trabajo más caro ----------
DECORADOS.ascensor = (luz, id, _v, e = {}) => {
  const [a, b, c] = pal('ascensor', e)
  return {
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="${a}"/><rect x="80" y="300" width="920" height="${SUELO - 300}" rx="20" fill="${b}" stroke="${LINEA}" stroke-width="10"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${110 + i * 150}" y="330" width="130" height="${SUELO - 360}" rx="12" fill="${a}" opacity=".25"/>`).join('')}`,
    medio: `<g transform="translate(830 480)"><rect width="140" height="420" rx="20" fill="#2B2F4A" stroke="${LINEA}" stroke-width="7"/>${[0, 1, 2, 3, 4].map(i => `<circle data-as-boton="${i}" cx="70" cy="${370 - i * 78}" r="26" fill="#F6F0E6" stroke="${LINEA}" stroke-width="5"/>${txt(70, 384 - i * 78, String(i + 1), { size: 34, color: LINEA })}`).join('')}</g>
      <g transform="translate(160 470)"><rect width="640" height="150" rx="20" fill="#0B0F1C" stroke="${LINEA}" stroke-width="8"/>${txt(320, 96, 'BAJO', { size: 70, color: c, fam: 'Doto, Archivo', extra: 'data-as-piso' })}</g>`,
    suelo: suelo('#5B4632', c),
  }
}
EXTRA.ascensor = {
  capa(e) {
    const ps = e.pisos || []
    return `<g data-as-ficha opacity="0" transform="translate(160 650)"><rect width="640" height="260" rx="26" fill="#F6F0E6" stroke="${LINEA}" stroke-width="8"/><text data-as-nombre x="320" y="100" text-anchor="middle" font-family="Geist" font-weight="700" font-size="46" fill="${LINEA}"></text><text data-as-precio x="320" y="210" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="96" fill="#D9503C"></text></g>${ps.length ? '' : ''}`
  },
  preparar(o) { const q = s => o.el.querySelector(s); o.as = { piso: q('[data-as-piso]'), ficha: q('[data-as-ficha]'), nombre: q('[data-as-nombre]'), precio: q('[data-as-precio]'), botones: [...o.el.querySelectorAll('[data-as-boton]')] } },
  sonidos(e) { const n = (e.hasta ?? 0) - (e.desde ?? 0); for (let i = 0; i < n; i++) suena(e.ini + 0.4 + i * 1.5, 'pop', .9) },
  sacudida(e, l) { const n = (e.hasta ?? 0) - (e.desde ?? 0); for (let i = 0; i < n; i++) { const t = 0.4 + i * 1.5; if (l > t && l < t + .2) return Math.sin(l * 80) * 6 } return 0 },
  mover(o, l) {
    const e = o.e, ps = e.pisos || [], desde = e.desde ?? 0, hasta = e.hasta ?? ps.length
    if (!ps.length || hasta <= desde) return
    const i = Math.min(hasta - 1, desde + Math.floor(Math.max(0, l - 0.4) / 1.5)), p = ps[i], t = (l - 0.4 - (i - desde) * 1.5)
    o.as.piso.textContent = `PISO ${i + 1}`
    o.as.botones.forEach((b, k) => b.setAttribute('fill', k === i ? '#F0C46A' : '#F6F0E6'))
    o.as.nombre.textContent = p.t; o.as.precio.textContent = fmt(p.v * easeIO(clamp(t / .6)))
    const k = back(clamp(t / .35)); o.as.ficha.setAttribute('opacity', l > 0.4 ? 1 : 0); o.as.ficha.setAttribute('transform', `translate(160 ${(650 + (1 - k) * 60).toFixed(1)})`)
  },
}

// ---------- 7. La máquina del tiempo: el año y el precio giran a la vez ----------
DECORADOS.tiempo = (luz, id, _v, e = {}) => {
  const [a, b, c] = pal('tiempo', e)
  return {
    fondo: `<rect x="-400" y="0" width="1880" height="${H}" fill="${a}"/>${Array.from({ length: 14 }, (_, i) => `<circle data-t-anillo="${i}" cx="540" cy="980" r="${80 + i * 60}" fill="none" stroke="${i % 2 ? c : b}" stroke-width="10" opacity=".25"/>`).join('')}`,
    medio: `<g transform="translate(540 980)"><circle r="340" fill="none" stroke="${c}" stroke-width="18" opacity=".8"/><circle data-t-portal r="300" fill="${b}" opacity=".5"/></g>`,
    suelo: suelo('#0B0A1E', c),
  }
}
EXTRA.tiempo = {
  capa(e) {
    const [, , c] = pal('tiempo', e)
    return `<g transform="translate(540 570)"><rect x="-300" y="-80" width="600" height="140" rx="26" fill="#0B0F1C" stroke="${c}" stroke-width="6"/>${txt(0, 28, '', { size: 96, color: c, fam: 'Doto, Archivo', extra: 'data-t-anio' })}</g>
      <g transform="translate(540 750)"><rect x="-330" y="-80" width="660" height="140" rx="26" fill="#F6F0E6" stroke="${LINEA}" stroke-width="8"/>${txt(0, 30, '', { size: 92, color: '#D9503C', peso: 900, extra: 'data-t-precio' })}</g>
      ${e.pct ? `<g data-t-pct opacity="0" transform="translate(860 1220)"><circle r="110" fill="#D9503C" stroke="${LINEA}" stroke-width="8"/>${txt(0, 18, `+${e.pct} %`, { size: 56, color: '#fff', peso: 900 })}</g>` : ''}`
  },
  preparar(o) { const q = s => o.el.querySelector(s); o.t = { anio: q('[data-t-anio]'), precio: q('[data-t-precio]'), pct: q('[data-t-pct]'), anillos: [...o.el.querySelectorAll('[data-t-anillo]')], portal: q('[data-t-portal]') } },
  sonidos(e) { if (e.fase === 'ahora') suena(e.ini + .3, 'golpe', 1) },
  mover(o, l) {
    const e = o.e, viaje = e.fase === 'viaje', k = viaje ? easeIO(clamp((l - .3) / 2.2)) : e.fase === 'ahora' ? 1 : 0
    o.t.anio.textContent = String(Math.round(e.desde + (e.hasta - e.desde) * k))
    o.t.precio.textContent = fmt(e.viejo + (e.nuevo - e.viejo) * k)
    o.t.anillos.forEach((a, i) => { const r = 80 + ((i * 60 + l * (viaje ? 420 : 40)) % 840); a.setAttribute('r', r.toFixed(1)) })
    o.t.portal.setAttribute('opacity', (0.35 + Math.abs(Math.sin(l * (viaje ? 9 : 2))) * 0.35).toFixed(2))
    if (o.t.pct) { const s = back(clamp((l - .5) / .4)); o.t.pct.setAttribute('opacity', clamp((l - .5) / .1)); o.t.pct.setAttribute('transform', `translate(860 1220) scale(${s.toFixed(3)})`) }
  },
}

// ---------- 8. Paco hace cuentas: pizarra con los gastos apilándose ----------
DECORADOS.pizarra = (luz, id, _v, e = {}) => {
  const [a, b] = pal('pizarra', e)
  return {
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="#E9DCC6"/><rect x="40" y="300" width="1000" height="${SUELO - 420}" rx="20" fill="#8A5A3C" stroke="${LINEA}" stroke-width="10"/><rect x="70" y="330" width="940" height="${SUELO - 480}" rx="10" fill="${a}"/><rect x="40" y="${SUELO - 140}" width="1000" height="30" rx="10" fill="#8A5A3C" stroke="${LINEA}" stroke-width="7"/>`,
    medio: '', suelo: suelo('#C9B697', b),
  }
}
EXTRA.pizarra = {
  capa(e) {
    const bs = e.bloques || [], max = Math.max(1, ...bs.map(x => x.v)), colores = ['#F0A979', '#7FB2E5', '#7FC49A', '#F0C46A', '#E8826B']
    return `${e.titulo ? txt(540, 540, e.titulo, { size: 52, color: '#F6F0E6', fam: 'Geist', peso: 700 }) : ''}
      ${bs.map((x, i) => `<g data-p-bloque="${i}" opacity="0" transform="translate(110 ${600 + i * 120})">${txt(0, 44, x.t, { size: 40, color: '#F6F0E6', ancla: 'start', fam: 'Geist', peso: 700 })}<rect y="64" width="${Math.max(40, (x.v / max) * 500)}" height="30" rx="15" fill="${colores[i % 5]}" stroke="${LINEA}" stroke-width="5"/>${txt(740, 84, fmt(x.v), { size: 54, color: '#F6F0E6', ancla: 'end' })}</g>`).join('')}
      ${e.total ? `<g data-p-total opacity="0" transform="translate(540 ${640 + bs.length * 120})"><rect x="-400" y="-10" width="800" height="6" fill="#F6F0E6"/>${txt(-430, 90, e.totalTxt || 'Total', { size: 46, color: '#F6F0E6', ancla: 'start', fam: 'Geist', peso: 700 })}${txt(310, 100, fmt(e.total), { size: 84, color: '#F0C46A', ancla: 'end', peso: 900 })}</g>` : ''}`
  },
  preparar(o) { o.p = { bloques: [...o.el.querySelectorAll('[data-p-bloque]')], total: o.el.querySelector('[data-p-total]') } },
  sonidos(e) { (e.bloques || []).forEach((_, i) => suena(e.ini + .3 + i * .5, 'pop', .7)); if (e.total) suena(e.ini + .4 + (e.bloques || []).length * .5, 'golpe', .9) },
  mover(o, l) {
    o.p.bloques.forEach((b, i) => { const k = back(clamp((l - .3 - i * .5) / .35)); b.setAttribute('opacity', clamp((l - .3 - i * .5) / .08)); b.setAttribute('transform', `translate(${(110 - (1 - k) * 200).toFixed(1)} ${600 + i * 120})`) })
    if (o.p.total) { const t = .4 + o.p.bloques.length * .5, k = back(clamp((l - t) / .4)); o.p.total.setAttribute('opacity', clamp((l - t) / .1)); o.p.total.setAttribute('transform', `translate(540 ${640 + o.p.bloques.length * 120}) scale(${k.toFixed(3)})`) }
  },
}

})()
