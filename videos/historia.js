// Historias de Precio Pagado: dibujos animados a pantalla completa con nuestro personaje.
// Se carga después del script de plantilla.html y añade el tipo de escena «plano» (V2.plano).
// Todo se dibuja en SVG y se mueve con mover(o, l): depende solo del tiempo, así el vídeo sale igual siempre.
//
// Un plano: { tipo: 'plano', set, luz, camara, quien: { accion, expresion, mira }, otro: { rol, accion }, objeto, cifra,
//             tablero: { titulo, valor, lo, hi, med, tuyo, n }, notas: [..], texto, voz }

/* global V2, $, esc, ease, easeIO, back, clamp, cinetico, moverCinetico, tam, suena, G */
const LINEA = '#1A2238'
const W = 1080, H = 1920, SUELO = 1560
// En las historias los subtítulos van más abajo, sobre el suelo del decorado
document.head.insertAdjacentHTML('beforeend', '<style>body.historia #subs { top: 1640px }</style>')

// ---------- Personajes ----------
// Un personaje con rig: piernas, cuerpo, brazos de dos piezas (hombro y codo), cabeza con ojos, cejas, boca y mejillas.
// p: colores y detalles. Nuestro personaje lleva sudadera melocotón con el logo y el pelo con un mechón.
const PIEL = '#F3C9A4'
const ESTILOS = {
  nuestro: { ropa: '#F0A979', sombra: '#DD8C5A', pantalon: '#33406B', pelo: '#2B2F4A', logo: true, mechon: true, cabeza: 150 },
  cerrajero: { ropa: '#7D8597', sombra: '#646B7C', pantalon: '#3D4456', pelo: '#5B3B2A', gorra: '#2E8B64', cabeza: 125 },
  mecanico: { ropa: '#3D6FB6', sombra: '#2F5A97', pantalon: '#2F5A97', pelo: '#2A2A2A', gorra: '#D9503C', cabeza: 125 },
  tecnico: { ropa: '#2E8B64', sombra: '#24714F', pantalon: '#3D4456', pelo: '#6B4A2F', cabeza: 125 },
  bata: { ropa: '#FFFFFF', sombra: '#DCE3EC', pantalon: '#7FB2E5', pelo: '#3A2A20', cabeza: 125, bata: true },
  repartidor: { ropa: '#D9503C', sombra: '#B8402F', pantalon: '#33406B', pelo: '#2A2A2A', gorra: '#F6F0E6', cabeza: 125 },
  vet: { ropa: '#7FC49A', sombra: '#5FA97C', pantalon: '#5FA97C', pelo: '#6B4A2F', cabeza: 125, bata: true },
  pintor: { ropa: '#F6F0E6', sombra: '#DCD3C4', pantalon: '#F6F0E6', pelo: '#3A2A20', gorra: '#F0C46A', cabeza: 125 },
}
function personaje(id, st) {
  const R = st.cabeza, cy = -440 - R * 0.95
  const brazo = lado => `<g data-${id}-h${lado} transform="translate(${lado === 'i' ? -108 : 108} -405)">
      <rect x="-26" y="-10" width="52" height="138" rx="26" fill="${st.ropa}" stroke="${LINEA}" stroke-width="8"/>
      <g data-${id}-c${lado} transform="translate(0 118)"><rect x="-24" y="-8" width="48" height="128" rx="24" fill="${st.ropa}" stroke="${LINEA}" stroke-width="8"/>
        <g data-${id}-mano${lado} transform="translate(0 124)"><circle r="33" fill="${PIEL}" stroke="${LINEA}" stroke-width="8"/></g></g></g>`
  return `<g data-${id}>
    <ellipse cx="0" cy="4" rx="150" ry="22" fill="#000" opacity=".16"/>
    <rect x="-66" y="-200" width="54" height="190" rx="24" fill="${st.pantalon}" stroke="${LINEA}" stroke-width="8"/><rect x="12" y="-200" width="54" height="190" rx="24" fill="${st.pantalon}" stroke="${LINEA}" stroke-width="8"/>
    <ellipse cx="-44" cy="-12" rx="54" ry="26" fill="#F6F0E6" stroke="${LINEA}" stroke-width="8"/><ellipse cx="44" cy="-12" rx="54" ry="26" fill="#F6F0E6" stroke="${LINEA}" stroke-width="8"/>
    ${brazo('i')}
    <g data-${id}-cuerpo>
      <path d="M-112 -428 Q0 -472 112 -428 L132 -196 Q0 -160 -132 -196 Z" fill="${st.ropa}" stroke="${LINEA}" stroke-width="8" stroke-linejoin="round"/>
      <path d="M40 -455 Q100 -445 112 -428 L132 -196 Q90 -182 60 -178 Q80 -320 40 -455Z" fill="${st.sombra}" opacity=".7"/>
      ${st.bata ? `<path d="M0 -450 L0 -170" stroke="${LINEA}" stroke-width="6"/><rect x="-80" y="-360" width="50" height="40" rx="8" fill="none" stroke="${LINEA}" stroke-width="6"/>` : `<path d="M-70 -260 Q0 -240 70 -260" fill="none" stroke="${LINEA}" stroke-width="6" stroke-linecap="round" opacity=".6"/>`}
      ${st.logo ? `<rect x="-36" y="-372" width="72" height="72" rx="20" fill="#1F2A48"/><path d="M-16 -336 l12 13 l22 -26" fill="none" stroke="#F0A979" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      <g data-${id}-cabeza transform="translate(0 ${cy})">
        <circle cx="${-R}" cy="10" r="${R * 0.22}" fill="${PIEL}" stroke="${LINEA}" stroke-width="8"/><circle cx="${R}" cy="10" r="${R * 0.22}" fill="${PIEL}" stroke="${LINEA}" stroke-width="8"/>
        <circle r="${R}" fill="${PIEL}" stroke="${LINEA}" stroke-width="8"/>
        <path d="M${-R * 0.2} ${R * 0.9} Q0 ${R * 1.02} ${R * 0.2} ${R * 0.9}" fill="none" stroke="${LINEA}" stroke-width="6" opacity=".25"/>
        ${st.gorra ? `<path d="M${-R * 1.02} ${-R * 0.18} Q${-R} ${-R * 1.1} 0 ${-R * 1.08} Q${R} ${-R * 1.1} ${R * 1.02} ${-R * 0.18} Z" fill="${st.gorra}" stroke="${LINEA}" stroke-width="8"/><path d="M${R * 0.4} ${-R * 0.25} Q${R * 1.3} ${-R * 0.3} ${R * 1.45} ${-R * 0.05} L${R * 0.9} ${-R * 0.05}Z" fill="${st.gorra}" stroke="${LINEA}" stroke-width="8"/>`
          : `<path d="M${-R * 1.0} ${-R * 0.1} Q${-R * 1.08} ${-R * 1.05} 0 ${-R * 1.02} Q${R * 1.08} ${-R * 1.05} ${R * 1.02} ${-R * 0.12} Q${R * 0.8} ${-R * 0.55} ${R * 0.25} ${-R * 0.5} Q${R * 0.35} ${-R * 0.72} ${R * 0.05} ${-R * 0.7} Q${-R * 0.2} ${-R * 0.5} ${-R * 0.6} ${-R * 0.55} Q${-R * 0.9} ${-R * 0.45} ${-R * 1.0} ${-R * 0.1}Z" fill="${st.pelo}" stroke="${LINEA}" stroke-width="8" stroke-linejoin="round"/>`}
        ${st.mechon ? `<path d="M${-R * 0.05} ${-R * 1.0} Q${R * 0.1} ${-R * 1.45} ${R * 0.45} ${-R * 1.3} Q${R * 0.2} ${-R * 1.25} ${R * 0.18} ${-R * 0.98}" fill="${st.pelo}" stroke="${LINEA}" stroke-width="8" stroke-linejoin="round"/>` : ''}
        <ellipse cx="${-R * 0.62}" cy="${R * 0.38}" rx="${R * 0.17}" ry="${R * 0.1}" fill="#E8826B" opacity=".45"/><ellipse cx="${R * 0.62}" cy="${R * 0.38}" rx="${R * 0.17}" ry="${R * 0.1}" fill="#E8826B" opacity=".45"/>
        <g data-${id}-ojos>${[-1, 1].map(s => `<g transform="translate(${s * R * 0.36} ${-R * 0.02})"><g data-${id}-ojo><ellipse rx="${R * 0.21}" ry="${R * 0.25}" fill="#fff" stroke="${LINEA}" stroke-width="7"/><g data-${id}-pupila><circle r="${R * 0.1}" fill="${LINEA}"/><circle cx="${R * 0.035}" cy="${-R * 0.04}" r="${R * 0.035}" fill="#fff"/></g></g></g>`).join('')}</g>
        ${[-1, 1].map(s => `<path data-${id}-ceja${s < 0 ? 'i' : 'd'} d="M${-R * 0.13} 0 Q0 ${-R * 0.06} ${R * 0.13} 0" transform="translate(${s * R * 0.36} ${-R * 0.36})" fill="none" stroke="${LINEA}" stroke-width="10" stroke-linecap="round"/>`).join('')}
        <g data-${id}-boca transform="translate(0 ${R * 0.42})"></g>
        <path data-${id}-sudor d="M${R * 0.75} ${-R * 0.55} q${R * 0.12} ${R * 0.2} 0 ${R * 0.3} q${-R * 0.12} ${-R * 0.1} 0 ${-R * 0.3}z" fill="#9CD3F2" stroke="${LINEA}" stroke-width="6" opacity="0"/>
      </g>
    </g>
    ${brazo('d')}
  </g>`
}

// Bocas: una por expresión (y abierta cuando habla)
const BOCAS = {
  normal: R => `<path d="M${-R * 0.18} 0 Q0 ${R * 0.12} ${R * 0.18} 0" fill="none" stroke="${LINEA}" stroke-width="9" stroke-linecap="round"/>`,
  contento: R => `<path d="M${-R * 0.26} ${-R * 0.04} Q0 ${R * 0.34} ${R * 0.26} ${-R * 0.04} Z" fill="${LINEA}"/><path d="M${-R * 0.12} ${R * 0.12} Q0 ${R * 0.2} ${R * 0.12} ${R * 0.12}" fill="#E8826B"/>`,
  sorpresa: R => `<ellipse rx="${R * 0.13}" ry="${R * 0.19}" cy="${R * 0.06}" fill="${LINEA}"/>`,
  preocupado: R => `<path d="M${-R * 0.2} ${R * 0.06} q${R * 0.07} ${-R * 0.08} ${R * 0.13} 0 q${R * 0.07} ${R * 0.08} ${R * 0.13} 0 q${R * 0.07} ${-R * 0.08} ${R * 0.13} 0" fill="none" stroke="${LINEA}" stroke-width="8" stroke-linecap="round"/>`,
  enfadado: R => `<path d="M${-R * 0.18} ${R * 0.08} Q0 ${-R * 0.06} ${R * 0.18} ${R * 0.08}" fill="none" stroke="${LINEA}" stroke-width="9" stroke-linecap="round"/>`,
  habla: R => `<ellipse rx="${R * 0.15}" ry="${R * 0.1}" cy="${R * 0.04}" fill="${LINEA}"/><ellipse rx="${R * 0.08}" ry="${R * 0.04}" cy="${R * 0.1}" fill="#E8826B"/>`,
  // Bocas para hablar de verdad (Rhubarb): A cerrada (m, b, p) · B entreabierta con dientes · C abierta (e) ·
  // D muy abierta (a) · E redonda (o) · F fruncida (u, w) · G dientes sobre el labio (f, v) · H lengua arriba (l)
  vA: R => `<path d="M${-R * 0.13} ${R * 0.03} Q0 ${R * 0.07} ${R * 0.13} ${R * 0.03}" fill="none" stroke="${LINEA}" stroke-width="10" stroke-linecap="round"/>`,
  vB: R => `<rect x="${-R * 0.15}" y="${-R * 0.02}" width="${R * 0.3}" height="${R * 0.13}" rx="${R * 0.06}" fill="${LINEA}"/><rect x="${-R * 0.11}" y="${-R * 0.005}" width="${R * 0.22}" height="${R * 0.045}" rx="${R * 0.02}" fill="#fff"/>`,
  vC: R => `<ellipse rx="${R * 0.16}" ry="${R * 0.1}" cy="${R * 0.05}" fill="${LINEA}"/><rect x="${-R * 0.1}" y="${-R * 0.035}" width="${R * 0.2}" height="${R * 0.035}" rx="${R * 0.015}" fill="#fff"/><ellipse rx="${R * 0.08}" ry="${R * 0.035}" cy="${R * 0.11}" fill="#E8826B"/>`,
  vD: R => `<ellipse rx="${R * 0.18}" ry="${R * 0.16}" cy="${R * 0.08}" fill="${LINEA}"/><rect x="${-R * 0.11}" y="${-R * 0.065}" width="${R * 0.22}" height="${R * 0.04}" rx="${R * 0.015}" fill="#fff"/><ellipse rx="${R * 0.1}" ry="${R * 0.055}" cy="${R * 0.17}" fill="#E8826B"/>`,
  vE: R => `<ellipse rx="${R * 0.11}" ry="${R * 0.13}" cy="${R * 0.06}" fill="${LINEA}"/><ellipse rx="${R * 0.06}" ry="${R * 0.035}" cy="${R * 0.13}" fill="#E8826B"/>`,
  vF: R => `<ellipse rx="${R * 0.07}" ry="${R * 0.075}" cy="${R * 0.05}" fill="${LINEA}" stroke="#C9614E" stroke-width="5"/>`,
  vG: R => `<rect x="${-R * 0.14}" y="${-R * 0.01}" width="${R * 0.28}" height="${R * 0.11}" rx="${R * 0.05}" fill="${LINEA}"/><rect x="${-R * 0.1}" y="${-R * 0.005}" width="${R * 0.2}" height="${R * 0.05}" rx="${R * 0.015}" fill="#fff"/>`,
  vH: R => `<ellipse rx="${R * 0.15}" ry="${R * 0.11}" cy="${R * 0.05}" fill="${LINEA}"/><ellipse rx="${R * 0.07}" ry="${R * 0.04}" cy="${R * 0.0}" fill="#E8826B"/>`,
}
// Cejas: inclinación de cada una (izquierda, derecha) y altura
const CEJAS = { normal: [0, 0, 0], contento: [-8, 8, -6], sorpresa: [-6, 6, -22], preocupado: [-18, 18, -8], enfadado: [22, -22, 6], pensando: [10, -14, -4] }

// Poses de los brazos: [hombro, codo] de cada brazo (grados). 0 = colgando. Positivo en el izquierdo = hacia fuera.
const POSES = {
  quieto: { i: [12, -6], d: [-12, 6] },
  saluda: { i: [12, -6], d: [-140, 55] },
  cabeza: { i: [150, 70], d: [-150, -70] },
  telefono: { i: [12, -6], d: [-100, -130] },  // el móvil en la oreja, sin tapar la boca
  señala: { i: [12, -6], d: [-100, 0] },
  sostiene: { i: [40, -95], d: [-40, 95] },
  encoge: { i: [60, -100], d: [-60, 100] },
  pensando: { i: [12, -6], d: [-40, 150] },
  llama: { i: [12, -6], d: [-75, -40] },
  explica: { i: [20, -40], d: [-80, -30] },
}

// ---------- Decorados ----------
// Cada decorado: capas de fondo (se mueven poco con la cámara) y de suelo. luz: dia, noche, tarde.
const CIELO = { dia: ['#BFE3F2', '#F6F0E6'], noche: ['#1B2440', '#2E3A63'], tarde: ['#F6C9A0', '#F3E3CF'] }
function cielo(luz, id) {
  const [a, b] = CIELO[luz] || CIELO.dia
  return `<defs><linearGradient id="cielo-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="-400" y="0" width="1880" height="${SUELO}" fill="url(#cielo-${id})"/>
    ${luz === 'noche' ? `${Array.from({ length: 24 }, (_, i) => `<circle data-estrella cx="${(i * 173) % 1700 - 300}" cy="${(i * 97) % 600 + 120}" r="${3 + (i % 3)}" fill="#F6F0E6"/>`).join('')}<circle cx="860" cy="380" r="70" fill="#F6F0E6"/><circle cx="888" cy="360" r="62" fill="${a}"/>` : luz === 'dia' ? '<circle cx="880" cy="380" r="80" fill="#FFE3A8"/>' : '<circle cx="820" cy="520" r="110" fill="#F0A979" opacity=".8"/>'}`
}
const PT = SUELO - 560 // arriba de la puerta del portal
const DECORADOS = {
  // La calle de noche delante de un portal
  portal: (luz, id) => ({
    fondo: `${cielo(luz, id)}
      <rect x="-420" y="560" width="520" height="${SUELO - 560}" fill="#3A4670" stroke="${LINEA}" stroke-width="8"/><rect x="980" y="620" width="520" height="${SUELO - 620}" fill="#3A4670" stroke="${LINEA}" stroke-width="8"/>
      ${[0, 1, 2].map(i => `<rect x="${-360 + i * 140}" y="640" width="90" height="120" rx="8" fill="${luz === 'noche' ? '#FFD98A' : '#BFE3F2'}" stroke="${LINEA}" stroke-width="6" opacity="${i === 1 ? .5 : 1}"/>`).join('')}
      <rect x="80" y="520" width="920" height="${SUELO - 520}" fill="#E7D7BE" stroke="${LINEA}" stroke-width="8"/>
      ${[0, 1, 2, 3].map(i => `<rect x="${140 + i * 220}" y="590" width="140" height="170" rx="10" fill="${luz === 'noche' ? (i === 2 ? '#FFD98A' : '#3E4C7C') : '#BFE3F2'}" stroke="${LINEA}" stroke-width="7"/><rect x="${130 + i * 220}" y="750" width="160" height="16" rx="6" fill="#C9B697" stroke="${LINEA}" stroke-width="5"/>`).join('')}`,
    medio: `<rect x="580" y="${PT - 14}" width="300" height="${SUELO - PT + 14}" rx="14" fill="#8A5A3C" stroke="${LINEA}" stroke-width="8"/>
      <g data-puerta transform="translate(594 ${PT})"><rect width="272" height="${SUELO - PT}" rx="8" fill="#B5764E" stroke="${LINEA}" stroke-width="7"/><rect x="30" y="40" width="212" height="210" rx="10" fill="#9A6040" stroke="${LINEA}" stroke-width="5"/><rect x="30" y="290" width="212" height="210" rx="10" fill="#9A6040" stroke="${LINEA}" stroke-width="5"/><circle cx="236" cy="${(SUELO - PT) / 2}" r="15" fill="#F0C46A" stroke="${LINEA}" stroke-width="5"/><rect x="226" y="${(SUELO - PT) / 2 + 26}" width="12" height="24" rx="5" fill="${LINEA}"/></g>
      <rect x="640" y="${PT - 80}" width="180" height="48" rx="10" fill="#F6F0E6" stroke="${LINEA}" stroke-width="6"/><text x="730" y="${PT - 44}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="34" fill="${LINEA}">14</text>
      <g transform="translate(200 0)"><rect x="-10" y="560" width="20" height="${SUELO - 560}" fill="#2B3352"/><path d="M-10 570 q-60 0 -80 40 h60" fill="none" stroke="#2B3352" stroke-width="16"/><circle data-farola cx="-80" cy="640" r="30" fill="${luz === 'noche' ? '#FFD98A' : '#F6F0E6'}" stroke="${LINEA}" stroke-width="6"/>${luz === 'noche' ? '<circle data-halo cx="-80" cy="640" r="110" fill="#FFD98A" opacity=".18"/>' : ''}</g>`,
    suelo: `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="#4A5477"/><rect x="-400" y="${SUELO}" width="1880" height="22" fill="#5E688D"/>`,
  }),
  // Un plató con un tablero grande donde salen los datos reales
  tablero: (luz, id) => ({
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="#24305A"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${-400 + i * 220}" y="0" width="110" height="${SUELO}" fill="#2A3766"/>`).join('')}<circle cx="540" cy="760" r="620" fill="#F0A979" opacity=".08"/>`,
    medio: `<g data-pantalla transform="translate(50 560)"><rect width="660" height="640" rx="40" fill="#141B33" stroke="${LINEA}" stroke-width="10"/><rect x="22" y="22" width="616" height="596" rx="26" fill="#1F2A48"/></g>
      <rect x="340" y="1200" width="80" height="${SUELO - 1200}" fill="#141B33"/>`,
    suelo: `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="#1A2342"/><ellipse cx="540" cy="${SUELO + 40}" rx="520" ry="60" fill="#F0A979" opacity=".1"/>`,
  }),
  // Cocina con un electrodoméstico (lavadora, nevera u horno)
  cocina: (luz, id, aparato = 'lavadora') => ({
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="#F3E6D3"/>${Array.from({ length: 12 }, (_, f) => Array.from({ length: 14 }, (_, c) => `<rect x="${-400 + c * 140}" y="${560 + f * 70}" width="136" height="66" fill="#EAD9C1"/>`).join('')).slice(0, 9).join('')}
      <rect x="120" y="260" width="300" height="260" rx="16" fill="${luz === 'noche' ? '#24305A' : '#BFE3F2'}" stroke="${LINEA}" stroke-width="8"/><path d="M270 260 V520 M120 390 H420" stroke="${LINEA}" stroke-width="7"/>
      <rect x="-400" y="${SUELO - 420}" width="1880" height="40" fill="#C9B697" stroke="${LINEA}" stroke-width="7"/>`,
    medio: `<rect x="-400" y="${SUELO - 380}" width="680" height="380" fill="#FFFFFF" stroke="${LINEA}" stroke-width="7"/>${[0, 1, 2].map(i => `<rect x="${-380 + i * 220}" y="${SUELO - 360}" width="200" height="340" rx="8" fill="#F6F0E6" stroke="${LINEA}" stroke-width="5"/><rect x="${-300 + i * 220}" y="${SUELO - 340}" width="40" height="12" rx="6" fill="${LINEA}"/>`).join('')}
      ${APARATOS[aparato] ? APARATOS[aparato]() : ''}`,
    suelo: `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="#D9C3A2"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${-400 + i * 200}" y="${SUELO}" width="6" height="${H - SUELO}" fill="#C7AE8A"/>`).join('')}`,
  }),
  // Taller con el coche en el elevador
  taller: (luz, id) => ({
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="#C9CED8"/><rect x="-400" y="0" width="1880" height="200" fill="#A9B0BF"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${-300 + i * 320}" y="60" width="200" height="90" rx="8" fill="#E8EEF5" stroke="${LINEA}" stroke-width="6"/>`).join('')}
      <rect x="-300" y="380" width="420" height="300" rx="10" fill="#8C95A8" stroke="${LINEA}" stroke-width="7"/>${[0, 1, 2, 3].map(i => `<rect x="${-270 + i * 95}" y="420" width="22" height="${120 + (i % 2) * 50}" rx="10" fill="#4A5270"/>`).join('')}<circle cx="60" cy="470" r="34" fill="none" stroke="#4A5270" stroke-width="14"/>
      <rect x="200" y="300" width="1000" height="${SUELO - 300}" fill="#B6BCC9" stroke="${LINEA}" stroke-width="7"/>${Array.from({ length: 14 }, (_, i) => `<rect x="200" y="${330 + i * 70}" width="1000" height="6" fill="#9EA5B5"/>`).join('')}`,
    medio: `<rect x="330" y="${SUELO - 820}" width="36" height="820" fill="#F0C46A" stroke="${LINEA}" stroke-width="7"/><rect x="920" y="${SUELO - 820}" width="36" height="820" fill="#F0C46A" stroke="${LINEA}" stroke-width="7"/><rect x="300" y="${SUELO - 830}" width="690" height="30" rx="8" fill="#8C95A8" stroke="${LINEA}" stroke-width="7"/><g data-coche transform="translate(310 ${SUELO - 1150})"><path d="M0 220 q10-110 130-120 l70-80 q24-24 70-24 h170 q46 0 70 34 l60 70 q96 12 106 120 v40 h-676z" fill="#D9503C" stroke="${LINEA}" stroke-width="8" stroke-linejoin="round"/>
        <path d="M220 30 h140 v90 h-200z M380 30 h96 l60 90 h-156z" fill="#BFE3F2" stroke="${LINEA}" stroke-width="6"/><g data-rueda transform="translate(150 262)"><circle r="62" fill="#2B2F4A" stroke="${LINEA}" stroke-width="7"/><circle r="26" fill="#C9CED8"/></g><g data-rueda transform="translate(520 262)"><circle r="62" fill="#2B2F4A" stroke="${LINEA}" stroke-width="7"/><circle r="26" fill="#C9CED8"/></g>
        ${[0, 1, 2].map(i => `<circle data-humo="${i}" cx="60" cy="110" r="40" fill="#8C95A8" opacity="0"/>`).join('')}</g>`,
    suelo: `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="#8C93A3"/><ellipse cx="300" cy="${SUELO + 120}" rx="160" ry="30" fill="#5B6275" opacity=".5"/><rect x="-400" y="${SUELO + 60}" width="1880" height="14" fill="#F0C46A"/>`,
  }),
}
// Ventana de una habitación según la luz
const ventana = (x, y, w, h, luz) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${luz === 'noche' ? '#24305A' : luz === 'tarde' ? '#F6C9A0' : '#BFE3F2'}" stroke="${LINEA}" stroke-width="8"/>${luz === 'noche' ? `<circle cx="${x + w * 0.7}" cy="${y + h * 0.3}" r="26" fill="#F6F0E6"/>` : ''}<path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="${LINEA}" stroke-width="7"/>`
Object.assign(DECORADOS, {
  // Salón con sofá, y en la pared la caldera o el aire acondicionado
  salon: (luz, id, aparato = 'caldera') => ({
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="#E8DDF0"/><rect x="-400" y="${SUELO - 160}" width="1880" height="160" fill="#D8CBE3"/>${ventana(560, 560, 360, 330, luz)}
      <rect x="140" y="560" width="220" height="280" rx="10" fill="#F6F0E6" stroke="${LINEA}" stroke-width="7"/><rect x="170" y="590" width="160" height="220" rx="6" fill="#F0A979" opacity=".5"/>`,
    medio: `${aparato === 'aire' ? `<g data-aparato transform="translate(120 470)"><rect width="380" height="120" rx="30" fill="#FFFFFF" stroke="${LINEA}" stroke-width="8"/><rect x="30" y="80" width="320" height="14" rx="7" fill="${LINEA}" opacity=".3"/>${[0, 1, 2].map(i => `<path data-onda="${i}" d="M${80 + i * 110} 180 q20 -25 0 -50 q-20 -25 0 -50" fill="none" stroke="#D9503C" stroke-width="9" stroke-linecap="round" opacity="0"/>`).join('')}</g>`
      : `<g data-aparato transform="translate(130 860)"><rect width="230" height="310" rx="24" fill="#FFFFFF" stroke="${LINEA}" stroke-width="8"/><rect x="36" y="40" width="158" height="74" rx="14" fill="#1F2A48"/><text data-temp x="115" y="94" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="50" fill="#7FB2E5">12°</text><path data-llama d="M115 260 q-40-40 0-90 q40 50 0 90z" fill="#F0A979" stroke="${LINEA}" stroke-width="5"/></g>`}
      <g transform="translate(520 ${SUELO - 260})"><rect x="0" y="60" width="520" height="200" rx="40" fill="#5B6FB5" stroke="${LINEA}" stroke-width="8"/><rect x="20" y="0" width="480" height="120" rx="40" fill="#6E82C8" stroke="${LINEA}" stroke-width="8"/><rect x="40" y="250" width="30" height="40" fill="${LINEA}"/><rect x="450" y="250" width="30" height="40" fill="${LINEA}"/></g>`,
    suelo: `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="#C9A882"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${-400 + i * 200}" y="${SUELO}" width="6" height="${H - SUELO}" fill="#B8966F"/>`).join('')}<ellipse cx="560" cy="${SUELO + 90}" rx="420" ry="50" fill="#F0A979" opacity=".35"/>`,
  }),
  // Consulta (dentista o veterinario): camilla o sillón, lámpara y armarios
  consulta: (luz, id, tipo = 'dentista') => ({
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="#E4F1F2"/><rect x="-400" y="${SUELO - 120}" width="1880" height="120" fill="#CFE5E7"/>${ventana(140, 520, 300, 300, luz)}
      <rect x="560" y="520" width="380" height="240" rx="14" fill="#FFFFFF" stroke="${LINEA}" stroke-width="7"/>${tipo === 'dentista' ? `<path d="M700 600 q30-20 60 0 q30-20 60 0 q20 30 0 80 q-10 60 -30 60 q-15 0 -20 -50 q-10 -10 -20 0 q-5 50 -20 50 q-20 0 -30 -60 q-20 -50 0 -80z" fill="#F6F0E6" stroke="${LINEA}" stroke-width="6"/>` : `<circle cx="760" cy="640" r="60" fill="#7FC49A" stroke="${LINEA}" stroke-width="6"/><path d="M760 600 v80 M720 640 h80" stroke="#fff" stroke-width="16" stroke-linecap="round"/>`}`,
    medio: tipo === 'dentista' ? `<g transform="translate(620 ${SUELO - 420})"><path d="M0 300 q0-180 120-200 l200 0 q30 0 30 30 v40 h-180 q-40 0 -40 60 v70z" fill="#7FB2E5" stroke="${LINEA}" stroke-width="8"/><rect x="100" y="370" width="60" height="50" fill="${LINEA}"/><g data-lampara transform="translate(260 -120)"><path d="M-80 -200 v120" stroke="${LINEA}" stroke-width="12"/><ellipse cx="-80" cy="-70" rx="70" ry="34" fill="#FFE3A8" stroke="${LINEA}" stroke-width="7"/></g></g>`
      : `<g transform="translate(560 ${SUELO - 330})"><rect width="440" height="80" rx="14" fill="#C9CED8" stroke="${LINEA}" stroke-width="8"/><rect x="40" y="80" width="30" height="250" fill="${LINEA}"/><rect x="370" y="80" width="30" height="250" fill="${LINEA}"/><g data-perro transform="translate(220 -40)"><ellipse rx="140" ry="55" fill="#F0A979" stroke="${LINEA}" stroke-width="7"/><circle cx="140" cy="-30" r="55" fill="#F0A979" stroke="${LINEA}" stroke-width="7"/><ellipse cx="170" cy="-80" rx="20" ry="40" fill="#C97A48" stroke="${LINEA}" stroke-width="6" transform="rotate(25 170 -80)"/><path d="M128 -30 q10 10 22 0" fill="none" stroke="${LINEA}" stroke-width="6" stroke-linecap="round"/></g></g>`,
    suelo: `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="#B9D4D6"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${-400 + i * 160}" y="${SUELO}" width="5" height="${H - SUELO}" fill="#A6C4C6"/>`).join('')}`,
  }),
  // Tienda de reparación de móviles
  tienda: (luz, id) => ({
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="#F0E4F0"/>${[0, 1, 2].map(f => `<rect x="-300" y="${520 + f * 170}" width="1500" height="18" fill="#C9B6C9" stroke="${LINEA}" stroke-width="5"/>${Array.from({ length: 9 }, (_, c) => `<rect x="${-260 + c * 160}" y="${420 + f * 170}" width="60" height="100" rx="12" fill="${['#1F2A48', '#7FB2E5', '#F0A979'][(c + f) % 3]}" stroke="${LINEA}" stroke-width="5"/>`).join('')}`).join('')}`,
    medio: `<rect x="-400" y="${SUELO - 340}" width="1880" height="340" fill="#FFFFFF" stroke="${LINEA}" stroke-width="8"/><rect x="-400" y="${SUELO - 340}" width="1880" height="40" fill="#F0A979" stroke="${LINEA}" stroke-width="8"/>
      <g data-movilroto transform="translate(540 ${SUELO - 380})"><rect x="-60" y="-110" width="120" height="220" rx="22" fill="#1F2A48" stroke="${LINEA}" stroke-width="6"/><rect x="-48" y="-96" width="96" height="190" rx="12" fill="#7FB2E5"/><path d="M0 0 l-40 -70 M0 0 l44 -50 M0 0 l-30 90 M0 0 l40 80 M0 0 l-46 8" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`,
    suelo: `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="#CDB9CD"/>`,
  }),
  // Piso: paredes a medio pintar y cajas de mudanza
  piso: (luz, id, tipo = 'pintura') => ({
    fondo: `<rect x="-400" y="0" width="1880" height="${SUELO}" fill="#EFE8DC"/><rect data-pintado x="-400" y="0" width="0" height="${SUELO}" fill="#F0A979" opacity=".55"/>${ventana(600, 560, 340, 320, luz)}`,
    medio: tipo === 'cajas' ? `${[[60, 0], [260, 0], [140, -170], [760, 0], [900, -0]].map(([x, y], i) => `<g data-caja="${i}" transform="translate(${x} ${SUELO - 170 + y})"><rect width="190" height="170" rx="8" fill="#D9A86C" stroke="${LINEA}" stroke-width="7"/><path d="M0 50 h190 M95 0 v50" stroke="${LINEA}" stroke-width="6"/></g>`).join('')}`
      : `<g transform="translate(120 ${SUELO - 160})"><path d="M0 0 h140 l-14 160 h-112z" fill="#F6F0E6" stroke="${LINEA}" stroke-width="8"/><ellipse cx="70" cy="0" rx="70" ry="18" fill="#F0A979" stroke="${LINEA}" stroke-width="6"/></g><g data-rodillo transform="translate(860 900)"><rect x="-26" y="-70" width="52" height="140" rx="22" fill="#F0A979" stroke="${LINEA}" stroke-width="8"/><rect x="-7" y="70" width="14" height="200" rx="7" fill="${LINEA}"/></g>`,
    suelo: `<rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="#C9B79C"/><rect x="-400" y="${SUELO}" width="1880" height="${H - SUELO}" fill="url(#cielo-${id})" opacity="0"/>`,
  }),
})
const APARATOS = {
  lavadora: () => `<g data-aparato transform="translate(400 ${SUELO - 420})"><rect width="320" height="420" rx="26" fill="#FFFFFF" stroke="${LINEA}" stroke-width="8"/><rect x="24" y="24" width="140" height="34" rx="17" fill="#E3E8EF"/><circle cx="270" cy="42" r="16" fill="#D9503C"/><circle cx="160" cy="245" r="118" fill="#E3E8EF" stroke="${LINEA}" stroke-width="7"/><circle cx="160" cy="245" r="90" fill="#7FB2E5"/><g data-tambor transform="translate(160 245)"><rect x="-70" y="-6" width="140" height="12" rx="6" fill="#fff" opacity=".8"/><rect x="-6" y="-70" width="12" height="140" rx="6" fill="#fff" opacity=".8"/></g></g><ellipse data-charco cx="560" cy="${SUELO + 30}" rx="20" ry="26" fill="#7FB2E5" opacity=".85"/>`,
  nevera: () => `<g data-aparato transform="translate(410 ${SUELO - 760})"><rect width="300" height="760" rx="30" fill="#FFFFFF" stroke="${LINEA}" stroke-width="8"/><rect y="270" width="300" height="10" fill="${LINEA}"/><rect x="250" y="90" width="16" height="110" rx="8" fill="${LINEA}"/><rect x="250" y="330" width="16" height="140" rx="8" fill="${LINEA}"/></g>`,
  horno: () => `<g data-aparato transform="translate(395 ${SUELO - 400})"><rect width="330" height="400" rx="22" fill="#FFFFFF" stroke="${LINEA}" stroke-width="8"/>${[0, 1, 2].map(i => `<circle cx="${70 + i * 70}" cy="50" r="18" fill="${LINEA}" opacity=".35"/>`).join('')}<rect x="30" y="100" width="270" height="250" rx="18" fill="#1F2A48"/><rect data-luzhorno x="30" y="100" width="270" height="250" rx="18" fill="#F0A979" opacity=".6"/></g>`,
}

// ---------- Objetos y efectos ----------
// La factura: un papel con el total que se desenrolla
const factura = (cifra, titulo) => `<g data-factura opacity="0"><g data-papel><rect x="-170" y="-40" width="340" height="520" rx="14" fill="#FFFFFF" stroke="${LINEA}" stroke-width="8"/>
  <rect x="-130" y="10" width="160" height="18" rx="9" fill="#C9CED8"/><rect x="-130" y="50" width="220" height="14" rx="7" fill="#E3E8EF"/><rect x="-130" y="80" width="190" height="14" rx="7" fill="#E3E8EF"/><rect x="-130" y="110" width="240" height="14" rx="7" fill="#E3E8EF"/>
  <text x="0" y="200" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="34" fill="#8a7f6e">${esc(titulo || 'TOTAL')}</text>
  <text data-cifra x="0" y="300" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="104" fill="#D9503C">0 €</text>
  <path d="M-170 480 l28 26 l28 -26 l28 26 l28 -26 l28 26 l28 -26 l28 26 l28 -26 l28 26 l28 -26 l28 26 l28 -26" fill="#FFFFFF" stroke="${LINEA}" stroke-width="6"/></g></g>`
const telefono = () => `<g data-telefono><rect x="-36" y="-66" width="72" height="132" rx="16" fill="#1F2A48" stroke="${LINEA}" stroke-width="6"/><rect x="-26" y="-52" width="52" height="96" rx="8" fill="#7FB2E5"/></g>`
const llaves = () => `<g data-llaves><circle r="22" fill="none" stroke="#F0C46A" stroke-width="10"/><rect x="16" y="-6" width="60" height="12" rx="6" fill="#F0C46A"/><rect x="58" y="4" width="10" height="18" fill="#F0C46A"/></g>`
// Burbuja de pensamiento o de grito sobre la cabeza
const burbuja = (t) => `<g data-burbuja opacity="0"><circle cx="-60" cy="40" r="16" fill="#fff" stroke="${LINEA}" stroke-width="6"/><circle cx="-30" cy="0" r="24" fill="#fff" stroke="${LINEA}" stroke-width="6"/><rect x="-10" y="-190" width="${Math.max(220, t.length * 34 + 60)}" height="150" rx="60" fill="#fff" stroke="${LINEA}" stroke-width="8"/><text x="${-10 + Math.max(220, t.length * 34 + 60) / 2}" y="-92" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="72" fill="${LINEA}">${esc(t)}</text></g>`

// El tablero con los datos: la cifra normal, la franja de la mitad y dónde cae lo tuyo
const miles = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
function tablero(tb) {
  const X = v => 70 + ((v - tb.min) / (tb.max - tb.min || 1)) * 520
  const t = String(tb.titulo || 'Lo normal'), pal = t.split(' '), corte = t.length > 22 ? Math.ceil(pal.length / 2) : pal.length
  return `<g data-tablero transform="translate(50 560)">
    <text x="330" y="96" text-anchor="middle" font-family="Geist" font-weight="700" font-size="40" fill="#F6F0E6" opacity=".75">${esc(pal.slice(0, corte).join(' '))}</text>${corte < pal.length ? `<text x="330" y="146" text-anchor="middle" font-family="Geist" font-weight="700" font-size="40" fill="#F6F0E6" opacity=".75">${esc(pal.slice(corte).join(' '))}</text>` : ''}
    <text data-tbvalor x="330" y="${tb.tuyo ? 282 : 320}" text-anchor="middle" font-family="Doto, Archivo" font-weight="900" font-size="${tb.valor >= 1000 ? (tb.tuyo ? 112 : 124) : (tb.tuyo ? 146 : 170)}" fill="#F0A979">0 €</text>
    <rect x="70" y="400" width="520" height="34" rx="17" fill="#F6F0E6" opacity=".14"/>
    <rect data-tbfranja x="${X(tb.lo)}" y="400" width="${Math.max(20, X(tb.hi) - X(tb.lo))}" height="34" rx="17" fill="#F0A979" opacity=".85"/>
    <text x="330" y="490" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="36" fill="#F6F0E6" opacity=".75">La mitad, entre ${miles(tb.lo)} y ${miles(tb.hi)} €</text>
    ${tb.tuyo ? `<g transform="translate(${Math.min(560, Math.max(100, X(Math.min(tb.max, tb.tuyo))))} 390)"><g data-tbtuyo opacity="0"><path d="M0 0 l-22 -36 h44z" fill="#D9503C"/><rect x="${tb.tuyo >= 1000 ? -96 : -76}" y="-96" width="${tb.tuyo >= 1000 ? 192 : 152}" height="62" rx="18" fill="#D9503C"/><text y="-52" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="38" fill="#fff">${miles(tb.tuyo)} €</text></g></g>` : ''}
    <text x="330" y="575" text-anchor="middle" font-family="Geist" font-weight="600" font-size="32" fill="#F6F0E6" opacity=".6">${esc(tb.pie || '')}</text>
  </g>`
}
// Notas adhesivas con los consejos (salen una a una)
const notas = xs => `<g data-notas>${xs.slice(0, 3).map((t, i) => { const pal = t.split(' '), mitad = Math.ceil(pal.length / 2); return `<g data-nota="${i}" opacity="0" transform="translate(70 ${610 + i * 190}) rotate(${[-3, 2, -2][i]})"><rect width="620" height="160" rx="18" fill="${['#FFE3A8', '#F6F0E6', '#FFD1BA'][i]}" stroke="${LINEA}" stroke-width="7"/><circle cx="70" cy="80" r="40" fill="${LINEA}"/><text x="70" y="96" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="46" fill="#F6F0E6">${i + 1}</text><text x="140" y="${pal.length > 3 ? 70 : 96}" font-family="Geist" font-weight="700" font-size="40" fill="${LINEA}">${esc(pal.slice(0, pal.length > 3 ? mitad : pal.length).join(' '))}</text>${pal.length > 3 ? `<text x="140" y="124" font-family="Geist" font-weight="700" font-size="40" fill="${LINEA}">${esc(pal.slice(mitad).join(' '))}</text>` : ''}</g>` }).join('')}</g>`

// Cada serie puede añadir su decorado (DECORADOS) y lo que va encima: EXTRA[set] = { capa(e): svg en el decorado,
// delante(e): svg por delante de los personajes, preparar(o), mover(o, l, dur), sonidos(e), sacudida(e, l) }
const EXTRA = {}
// Dónde y de qué tamaño sale Paco por defecto en cada decorado de serie
const QDEF = {}
// Ritmo de cámara que decide el director: tranquila, normal o movida
const EMPUJE = { tranquila: 0.025, normal: 0.05, movida: 0.1 }

// ---------- La escena «plano» ----------
const CAMARA = { general: { s: 1 }, medio: { s: 1.4, y: 520 }, cerca: { s: 1.9, y: 520 }, tablero: { s: 1 } }
const POS = { izq: 230, centro: 540, der: 850, tablero: 890 }
const habla = (e, l) => { const t = e.ini + l, P = G?.palabras || []; return P.some(p => t >= p.ini && t < p.fin) }
// La forma de la boca en este momento según Rhubarb (null si este vídeo no la trae)
const visema = (e, l) => { const V = G?.visemas; if (!V?.length) return null; const t = e.ini + l, c = V.find(c => t >= c.ini && t < c.fin); return c ? c.v : 'X' }

V2.plano = {
  min: 2.6,
  hacer(e) {
    const id = `s${Math.random().toString(36).slice(2, 7)}`
    const d = (DECORADOS[e.set] || DECORADOS.portal)(e.luz || 'dia', id, e.aparato || e.variante, e)
    const q = { ...(QDEF[e.set] || {}), ...(e.quien || {}) }, o = e.otro
    const X = EXTRA[e.set]
    const xq = typeof q.x === 'number' ? q.x : POS[e.set === 'tablero' ? 'tablero' : q.pos || (o || ['cocina', 'taller'].includes(e.set) ? 'izq' : 'centro')] ?? 540, xo = POS[o?.pos || 'der'], escala = q.escala ?? (e.set === 'tablero' ? 0.82 : 1)
    const esTablero = e.set === 'tablero'
    const el = $(`<div style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;will-change:transform,opacity">
      <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;inset:0;overflow:visible">
        <g data-mundo>
          <g data-capa="fondo">${d.fondo}</g>
          <g data-capa="medio">${d.medio}${esTablero && e.tablero ? tablero(e.tablero) : ''}${(esTablero || e.notasEn) && e.notas ? notas(e.notas) : ''}${X?.capa ? X.capa(e) : ''}</g>
          <g data-capa="suelo">${d.suelo}</g>
          ${o ? `<g data-otro transform="translate(${xo} ${SUELO + 10}) scale(${-0.95} 0.95)">${personaje('o', ESTILOS[o.rol] || ESTILOS.tecnico)}</g>` : ''}
          ${e.sinQuien ? '' : `<g data-quien transform="translate(${xq} ${SUELO + 10}) scale(${(q.mira === 'izq' || e.set === 'tablero' ? -1 : 1) * escala} ${escala})">${personaje('q', ESTILOS.nuestro)}</g>`}
          ${X?.delante ? X.delante(e) : ''}
          <g data-cosa>${e.objeto === 'factura' ? factura(e.cifra, e.titulo) : ''}</g>
          ${q.grita ? `<g transform="translate(${xq + 150} ${SUELO - 690})">${burbuja(q.grita)}</g>` : ''}
        </g>
      </svg>
      ${e.texto ? `<div data-rotulo style="position:absolute;left:70px;right:70px;top:250px;color:#fff;text-shadow:0 6px 0 ${LINEA},0 -3px 0 ${LINEA},4px 0 0 ${LINEA},-4px 0 0 ${LINEA},0 10px 30px rgba(0,0,0,.35)">${cinetico(e.texto, tam(e.texto, 104))}</div>` : ''}
    </div>`)
    const sel = s => el.querySelector(s), all = s => [...el.querySelectorAll(s)]
    const rig = p => ({ g: sel(`[data-${p}]`), cuerpo: sel(`[data-${p}-cuerpo]`), cabeza: sel(`[data-${p}-cabeza]`), ojos: all(`[data-${p}-ojo]`), pupilas: all(`[data-${p}-pupila]`), cejas: [sel(`[data-${p}-cejai]`), sel(`[data-${p}-cejad]`)], boca: sel(`[data-${p}-boca]`), sudor: sel(`[data-${p}-sudor]`), h: { i: sel(`[data-${p}-hi]`), d: sel(`[data-${p}-hd]`) }, c: { i: sel(`[data-${p}-ci]`), d: sel(`[data-${p}-cd]`) }, mano: { i: sel(`[data-${p}-manoi]`), d: sel(`[data-${p}-manod]`) } })
    document.body.classList.add('historia')
    const o2 = { escala, el, e, mundo: sel('[data-mundo]'), capas: all('[data-capa]'), quien: sel('[data-quien]'), otro: sel('[data-otro]'), q: rig('q'), o: o ? rig('o') : null, xq, xo,
      ws: [...el.querySelectorAll('.w')], hls: [...el.querySelectorAll('.hl')], tHl: 0.45 + (e.texto || '').split(/\s+/).length * 0.085, R: { q: ESTILOS.nuestro.cabeza, o: (ESTILOS[o?.rol] || ESTILOS.tecnico).cabeza }, bocaAct: {} }
    // Un objeto en la mano derecha (teléfono o llaves)
    if (q.accion === 'telefono') o2.q.mano.d.insertAdjacentHTML('beforeend', telefono())
    if (e.objeto === 'llaves') o2.q.mano.i.insertAdjacentHTML('beforeend', llaves())
    o2.factura = sel('[data-factura]'); o2.cifra = sel('[data-cifra]'); o2.burbuja = sel('[data-burbuja]')
    o2.tb = { valor: sel('[data-tbvalor]'), franja: sel('[data-tbfranja]'), tuyo: sel('[data-tbtuyo]') }; o2.notas = all('[data-nota]')
    X?.preparar?.(o2)
    return o2
  },
  sonidos(e) {
    EXTRA[e.set]?.sonidos?.(e)
    if (e.efecto === 'golpe') suena(e.ini + 0.35, 'golpe', 1)
    if (e.objeto === 'factura') suena(e.ini + 1.3, 'golpe', .9)
    if (e.notas) e.notas.forEach((_, i) => suena(e.ini + 0.6 + i * 0.7, 'pop', .6))
    if (e.tablero?.tuyo) suena(e.ini + 2.2, 'golpe', .8)
  },
  sacudida(e, l) { const x = EXTRA[e.set]?.sacudida?.(e, l); if (x) return x; const t0 = e.efecto === 'golpe' ? .35 : e.objeto === 'factura' ? 1.3 : -1; return t0 > 0 && l > t0 && l < t0 + .3 ? Math.sin(l * 95) * 16 * (1 - (l - t0) / .3) : 0 },
  mover(o, l, dur) {
    const e = o.e, q = { ...(QDEF[e.set] || {}), ...(e.quien || {}) }
    // Cámara: el encuadre del plano con un acercamiento lento, y las capas de fondo un poco más quietas (profundidad)
    // El plano medio y el primer plano encuadran la cabeza del personaje justo debajo del rótulo
    const c = CAMARA[e.camara] || CAMARA.general, empuje = 1 + clamp(l / (dur || 4)) * (EMPUJE[e.ritmo] ?? 0.05), s = c.s * empuje
    const cabeza = SUELO + 10 - 440 - ESTILOS.nuestro.cabeza * 2.05
    const [fx, fy, X, Y] = c.s > 1.01 ? [o.xq * 0.75 + 540 * 0.25, cabeza, 540, c.y] : [540, 960, 540, 960]
    o.mundo.setAttribute('transform', `translate(${(X - fx * s).toFixed(1)} ${(Y - fy * s).toFixed(1)}) scale(${s.toFixed(4)})`)
    const deriva = Math.sin(l * 0.4) * 14
    o.capas.forEach(k => { const f = k.dataset.capa === 'fondo' ? 0.4 : k.dataset.capa === 'medio' ? 0.75 : 1; k.setAttribute('transform', `translate(${(deriva * (1 - f)).toFixed(1)} 0)`) })
    // Personajes
    EXTRA[e.set]?.mover?.(o, l, dur)
    if (o.quien) animar(o, o.q, 'q', q, l, o.xq, (q.mira === 'izq' || e.set === 'tablero' ? -1 : 1) * o.escala, e, o.escala)
    if (o.o) animar(o, o.o, 'o', e.otro, l, o.xo, -0.95, e, 0.95)
    // La factura: sube desde abajo, se desenrolla y la cifra gira hasta el total
    if (o.factura) {
      const k = back(clamp((l - 0.5) / 0.6)), x = o.xq + (o.o ? 150 : 0)
      o.factura.setAttribute('opacity', clamp((l - 0.5) / 0.1))
      o.factura.setAttribute('transform', `translate(${x} ${SUELO - 430 + (1 - k) * 400}) rotate(${(1 - k) * -10 + Math.sin(l * 2) * 1.5 + 4}) scale(${(0.4 + k * 0.28).toFixed(3)})`)
      const v = e.cifra * easeIO(clamp((l - 0.9) / 0.9)); o.cifra.textContent = `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`
    }
    if (o.burbuja) { const k = back(clamp((l - 0.9) / 0.35)); o.burbuja.setAttribute('opacity', clamp((l - 0.9) / 0.1)); o.burbuja.setAttribute('transform', `scale(${k.toFixed(3)})`) }
    // El tablero: la cifra rueda, la franja se abre y cae la marca de lo tuyo
    if (o.tb.valor) {
      const tb = e.tablero, v = tb.valor * easeIO(clamp((l - 0.4) / 1.1))
      o.tb.valor.textContent = `${miles(v)} €`
      o.tb.franja.setAttribute('transform', `translate(${o.tb.franja.getAttribute('x')} 0) scale(${ease(clamp((l - 1.1) / 0.6)).toFixed(3)} 1) translate(${-o.tb.franja.getAttribute('x')} 0)`)
      if (o.tb.tuyo) { const k = back(clamp((l - 2.2) / 0.4)); o.tb.tuyo.setAttribute('opacity', clamp((l - 2.2) / 0.1)); o.tb.tuyo.setAttribute('transform', `translate(0 ${((1 - k) * -140).toFixed(1)})`) }
    }
    o.notas.forEach((n, i) => { const k = back(clamp((l - 0.6 - i * 0.7) / 0.4)); n.setAttribute('opacity', clamp((l - 0.6 - i * 0.7) / 0.1)); n.style.transformOrigin = '310px 80px'; n.style.transformBox = 'fill-box'; n.style.scale = (0.4 + k * 0.6).toFixed(3) })
    // Estrellas y farola
    o.el.querySelectorAll('[data-estrella]').forEach((x, i) => x.setAttribute('opacity', (.4 + .6 * Math.abs(Math.sin(l * 1.8 + i))).toFixed(2)))
    const halo = o.el.querySelector('[data-halo]'); if (halo) halo.setAttribute('opacity', (.14 + Math.sin(l * 3) * .04).toFixed(3))
    // Puerta que se cierra de golpe, coche echando humo, lavadora girando
    const pu = o.el.querySelector('[data-puerta]'); if (pu && e.efecto === 'golpe') { const k = ease(clamp((l - 0.05) / 0.3)); pu.setAttribute('transform', `translate(594 ${PT}) scale(${(0.15 + 0.85 * k).toFixed(3)} 1)`) }
    o.el.querySelectorAll('[data-humo]').forEach((h, i) => { const k = ((l * 0.7 + i / 3) % 1); h.setAttribute('cy', (110 - k * 260).toFixed(1)); h.setAttribute('cx', (60 - k * 90).toFixed(1)); h.setAttribute('r', (30 + k * 70).toFixed(1)); h.setAttribute('opacity', (Math.sin(k * Math.PI) * .6).toFixed(2)) })
    const tam = o.el.querySelector('[data-tambor]'); if (tam) tam.setAttribute('transform', `translate(160 245) rotate(${(l * 220).toFixed(1)})`)
    const ch = o.el.querySelector('[data-charco]'); if (ch) ch.setAttribute('rx', (20 + ease(clamp(l / 2.5)) * 320).toFixed(1))
    o.el.querySelectorAll('[data-onda]').forEach((w, i) => { const k = (l * .9 + i / 3) % 1; w.setAttribute('opacity', (Math.sin(k * Math.PI) * .9).toFixed(2)); w.setAttribute('transform', `translate(0 ${(-k * 40).toFixed(1)})`) })
    const ll = o.el.querySelector('[data-llama]'); if (ll) ll.setAttribute('opacity', clamp(1 - l / 1.2).toFixed(2))
    const tp = o.el.querySelector('[data-temp]'); if (tp) tp.textContent = `${Math.round(19 - ease(clamp(l / 2)) * 7)}°`
    const pi = o.el.querySelector('[data-pintado]'); if (pi) pi.setAttribute('width', (ease(clamp(l / 3)) * 900).toFixed(1))
    const ro = o.el.querySelector('[data-rodillo]'); if (ro) ro.setAttribute('transform', `translate(${(-380 + ease(clamp(l / 3)) * 900 + 380).toFixed(1)} ${(900 + Math.sin(l * 6) * 160).toFixed(1)})`)
    const pe = o.el.querySelector('[data-perro]'); if (pe) pe.setAttribute('transform', `translate(220 ${(-40 + Math.sin(l * 3) * 3).toFixed(1)})`)
    o.el.querySelectorAll('[data-caja]').forEach((c, i) => { const k = back(clamp((l - i * .15) / .4)); c.setAttribute('opacity', clamp((l - i * .15) / .1)) })
    const lh = o.el.querySelector('[data-luzhorno]'); if (lh) lh.setAttribute('opacity', (.6 * (1 - ease(clamp((l - .3) / 1)))).toFixed(2))
    // Rótulo
    if (o.ws.length) moverCinetico(o, l, 0.08, 0.15)
  },
}

// Un personaje en un instante: entra andando, respira, parpadea, mira, pone cara y mueve los brazos (con un poco de vaivén)
function animar(o, r, p, q, l, x, sx, e, sy = 1) {
  if (!r.g || !(p === 'q' ? o.quien : o.otro)) return
  const acc = q?.accion || 'quieto', pose = POSES[acc] || POSES.quieto, expr = q?.expresion || 'normal', R = o.R[p]
  const entra = q?.entra ? (1 - ease(clamp(l / 0.9))) * (q.entra === 'izq' ? -700 : 700) : 0
  const paso = q?.entra && l < 0.9 ? Math.abs(Math.sin(l * 14)) * -22 : 0
  const resp = Math.sin(l * 3.2) * 5, salto = acc === 'cabeza' || expr === 'sorpresa' ? Math.max(0, Math.sin(clamp(l / .35) * Math.PI)) * -40 : 0
  const tiembla = expr === 'preocupado' || acc === 'cabeza' ? Math.sin(l * 46) * 2.5 : 0
  const contenedor = p === 'q' ? o.quien : o.otro
  contenedor.setAttribute('transform', `translate(${(x + entra + tiembla).toFixed(1)} ${(SUELO + 10 + paso + salto).toFixed(1)}) scale(${sx} ${sy})`)
  r.cuerpo.setAttribute('transform', `translate(0 ${resp.toFixed(1)}) rotate(${(acc === 'encoge' ? Math.sin(l * 4) * 2 : 0).toFixed(1)})`)
  // Cabeza: un poco de balanceo, y asiente al hablar
  const vis = p === 'q' && (q?.habla ?? true) ? visema(e, l) : null
  const hablaYa = p === 'q' && (q?.habla ?? true) && (vis ? vis !== 'X' : habla(e, l))
  r.cabeza.setAttribute('transform', `translate(0 ${(-440 - R * 0.95 + (hablaYa ? Math.sin(l * 18) * 3 : 0)).toFixed(1)}) rotate(${(Math.sin(l * 1.3) * 3 + (acc === 'pensando' ? 8 : 0)).toFixed(1)})`)
  // Ojos: parpadeo cada pocos segundos y pupilas que miran
  const ciclo = (l + (p === 'q' ? 0 : 1.3)) % 3.4, cerrado = ciclo > 3.2 ? 0.12 : expr === 'sorpresa' ? 1.18 : 1
  r.ojos.forEach(ojo => ojo.setAttribute('transform', `scale(1 ${cerrado})`))
  const mx = acc === 'señala' || acc === 'explica' ? 6 : q?.miraA === 'arriba' ? 0 : Math.sin(l * 0.8) * 3, my = q?.miraA === 'arriba' || acc === 'pensando' ? -10 : acc === 'sostiene' ? 9 : 0
  r.pupilas.forEach(pu => pu.setAttribute('transform', `translate(${mx} ${my}) scale(${expr === 'sorpresa' ? 0.7 : 1})`))
  const [ci, cd, cy] = CEJAS[expr] || CEJAS.normal
  r.cejas[0].setAttribute('transform', `translate(${-R * 0.36} ${-R * 0.36 + cy}) rotate(${ci})`)
  r.cejas[1].setAttribute('transform', `translate(${R * 0.36} ${-R * 0.36 + cy}) rotate(${cd})`)
  // Boca: la de la expresión, y abierta en las sílabas cuando habla
  const reposo = BOCAS[expr] ? expr : 'normal'
  const boca = vis ? (vis === 'X' ? reposo : 'v' + vis) : hablaYa && Math.floor(l * 9) % 2 === 0 ? 'habla' : reposo
  if (o.bocaAct[p] !== boca) { r.boca.innerHTML = BOCAS[boca](R); o.bocaAct[p] = boca }
  r.sudor.setAttribute('opacity', expr === 'preocupado' || acc === 'cabeza' ? 1 : 0)
  if (expr === 'preocupado' || acc === 'cabeza') r.sudor.setAttribute('transform', `translate(0 ${((l * 30) % 30).toFixed(1)})`)
  // Brazos: la pose con vaivén (saludar mueve la mano, el teléfono tiembla, señalar insiste)
  const vaiv = acc === 'saluda' ? Math.sin(l * 10) * 22 : acc === 'señala' || acc === 'explica' ? Math.sin(l * 5) * 6 : acc === 'cabeza' ? Math.sin(l * 8) * 5 : Math.sin(l * 2.4) * 3
  const ent = ease(clamp(l / 0.35))
  for (const lado of ['i', 'd']) {
    const [h, c] = pose[lado], base = lado === 'i' ? [12, -6] : [-12, 6]
    const hh = base[0] + (h - base[0]) * ent + (lado === 'd' ? vaiv : acc === 'cabeza' ? -vaiv : 0), cc = base[1] + (c - base[1]) * ent
    r.h[lado].setAttribute('transform', `translate(${lado === 'i' ? -108 : 108} -405) rotate(${hh.toFixed(1)})`)
    r.c[lado].setAttribute('transform', `translate(0 118) rotate(${cc.toFixed(1)})`)
  }
}
