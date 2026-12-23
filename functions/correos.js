// Diseño de los correos de Precio Pagado. HTML para clientes de correo: tablas y estilos en línea, sin SVG
// ni fuentes externas (Gmail y Outlook los quitan). Todo enlaza de vuelta a la web.
const SITIO = 'https://preciopagado.es'
const C = { azul: '#1F2A48', noche: '#172038', melocoton: '#F0A979', suave: '#F6F0E6', crema: '#FBF7F0', arena: '#EADBC5', texto: '#4a4538', gris: '#8a7f6e', verde: '#2E8B64', verdeClaro: '#E3F0E1' }
const F = "Helvetica,Arial,sans-serif"
export const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
export const eur = v => { const e = Math.floor(Math.abs(v)), c = Math.round((Math.abs(v) - e) * 100); return `${v < 0 ? '-' : ''}${String(e).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${c ? ',' + String(c).padStart(2, '0') : ''} €` }

// Plantilla común. `bloque` es el trozo propio de cada correo (tarjeta de precio, pasos, lista…)
export function correo({ previo = '', titulo, texto, bloque = '', boton, enlace, secundario, baja, motivo = 'Recibes este email porque lo pediste en Precio Pagado.' }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:${C.arena};font-family:${F};color:${C.azul};-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(previo)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.arena}"><tr><td align="center" style="padding:28px 12px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td style="background:${C.noche};border-radius:24px 24px 0 0;padding:22px 32px">
    <a href="${SITIO}" style="text-decoration:none;color:${C.suave}"><img src="${SITIO}/icono-192.png" width="30" height="30" alt="" style="vertical-align:middle;border-radius:8px;border:0"> <span style="vertical-align:middle;font-size:17px;font-weight:bold;letter-spacing:-.2px;color:${C.suave}">precio pagado</span></a>
  </td></tr>
  <tr><td style="background:${C.crema};padding:34px 32px 8px">
    <h1 style="margin:0;font-size:30px;line-height:1.1;font-weight:bold;letter-spacing:-.6px;color:${C.azul}">${esc(titulo)}</h1>
    <p style="margin:14px 0 0;font-size:16px;line-height:1.6;color:${C.texto}">${texto}</p>
  </td></tr>
  ${bloque ? `<tr><td style="background:${C.crema};padding:22px 32px 0">${bloque}</td></tr>` : ''}
  <tr><td style="background:${C.crema};padding:28px 32px 34px;border-radius:0 0 24px 24px">
    <a href="${enlace}" style="display:inline-block;background:${C.azul};color:#ffffff;text-decoration:none;padding:16px 28px;border-radius:999px;font-size:16px;font-weight:bold">${esc(boton)}</a>
    ${secundario ? `<p style="margin:16px 0 0;font-size:14px"><a href="${secundario.enlace}" style="color:${C.azul};text-decoration:underline">${esc(secundario.texto)}</a></p>` : ''}
  </td></tr>
  <tr><td style="padding:22px 32px 0;font-size:12.5px;line-height:1.6;color:${C.gris}">
    <b style="color:${C.azul}">Precio Pagado</b> · lo que de verdad paga la gente. Sin publicidad y sin vender datos.<br>
    ¿Tienes otra factura? Reenvíala a <a href="mailto:hola@preciopagado.es" style="color:${C.azul}">hola@preciopagado.es</a> y la subimos por ti.<br>
    ${esc(motivo)}${baja ? ` <a href="${baja}" style="color:${C.gris}">Darme de baja</a>.` : ''}
  </td></tr>
</table></td></tr></table></body></html>`
}

// Tarjeta de un precio con la barra de lo que paga la gente (min, la mitad central y max) y dónde cae este
export function bloquePrecio({ nombre, zona, precio, min, p25, p75, max, n, etiqueta = 'Precio publicado' }) {
  const hayRango = n >= 3 && max > min
  const pos = v => Math.max(0, Math.min(100, Math.round(((v - min) / (max - min)) * 100)))
  const a = hayRango ? pos(p25) : 0, b = hayRango ? Math.max(4, pos(p75) - pos(p25)) : 0, x = hayRango ? pos(precio) : 0
  const barra = hayRango ? `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr>
      ${x > 0 ? `<td width="${x}%" style="font-size:0;line-height:0">&nbsp;</td>` : ''}<td style="font-size:11px;font-weight:bold;color:${C.azul};white-space:nowrap">&#9660;&nbsp;este</td>
    </tr></table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:4px;border-radius:99px;overflow:hidden"><tr>
      ${a > 0 ? `<td width="${a}%" height="10" style="background:#E4D8C4;font-size:0;line-height:0">&nbsp;</td>` : ''}<td width="${b}%" height="10" style="background:${C.melocoton};font-size:0;line-height:0">&nbsp;</td><td height="10" style="background:#E4D8C4;font-size:0;line-height:0">&nbsp;</td>
    </tr></table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;font-size:12.5px;color:${C.gris}"><tr><td>${eur(min)}</td><td align="center" style="color:${C.azul}">la mitad paga ${eur(p25)}–${eur(p75)}</td><td align="right">${eur(max)}</td></tr></table>
    <p style="margin:12px 0 0;font-size:12.5px;color:${C.gris}">Con ${n} precios publicados.</p>` : ''
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:18px;border:1px solid ${C.arena}"><tr><td style="padding:20px 22px">
    <p style="margin:0;font-size:13px;color:${C.gris}">${esc(etiqueta)}${zona ? ` · ${esc(zona)}` : ''}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px"><tr>
      <td style="font-size:17px;font-weight:bold;color:${C.azul};line-height:1.3">${esc(nombre)}</td>
      <td align="right" style="font-size:34px;font-weight:bold;color:${C.azul};letter-spacing:-1px;white-space:nowrap">${eur(precio)}</td>
    </tr></table>${barra}
  </td></tr></table>`
}

// Pasos de la factura: hecho / ahora / pendiente
export function bloquePasos(pasos, actual) {
  const filas = pasos.map((p, i) => {
    const hecho = i < actual, ahora = i === actual
    const punto = hecho ? `background:${C.verde};color:#fff` : ahora ? `background:${C.melocoton};color:${C.azul}` : `background:#ffffff;color:${C.gris};border:1px solid ${C.arena}`
    return `<tr><td width="34" valign="top" style="padding:0 0 ${i < pasos.length - 1 ? 14 : 0}px"><div style="width:26px;height:26px;line-height:26px;border-radius:13px;text-align:center;font-size:13px;font-weight:bold;${punto}">${hecho ? '&#10003;' : i + 1}</div></td>
      <td valign="top" style="padding:3px 0 ${i < pasos.length - 1 ? 14 : 0}px 10px"><span style="font-size:15px;font-weight:bold;color:${hecho || ahora ? C.azul : C.gris}">${esc(p.t)}</span>${ahora ? ` <span style="font-size:11.5px;background:${C.melocoton};color:${C.azul};border-radius:99px;padding:2px 8px;font-weight:bold">ahora</span>` : ''}<br><span style="font-size:13.5px;line-height:1.5;color:${C.gris}">${esc(p.d)}</span></td></tr>`
  }).join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:18px;border:1px solid ${C.arena}"><tr><td style="padding:20px 22px"><table role="presentation" cellpadding="0" cellspacing="0">${filas}</table></td></tr></table>`
}

// Ticket con los trabajos publicados (sin datos personales)
export function bloqueTicket(lineas, pie) {
  const filas = lineas.map(l => `<tr><td style="padding:9px 0;border-bottom:1px dashed ${C.arena};font-size:14.5px;color:${C.azul}">${esc(l.t)}</td><td align="right" style="padding:9px 0;border-bottom:1px dashed ${C.arena};font-size:14.5px;font-weight:bold;color:${C.azul};white-space:nowrap">${eur(l.v)}</td></tr>`).join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:18px;border:1px solid ${C.arena}"><tr><td style="padding:18px 22px">
    <p style="margin:0 0 4px;font-size:13px;color:${C.gris}">Lo que se publica</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${filas}</table>
    ${pie ? `<p style="margin:12px 0 0;font-size:12.5px;line-height:1.5;color:${C.gris}">${esc(pie)}</p>` : ''}
  </td></tr></table>`
}

// Lista de facturas con su estado
export function bloqueFacturas(filas) {
  const color = { publicado: [C.verdeClaro, '#2f6b3a', 'Publicada'], revision: ['#FBE9D9', '#8a4a1c', 'En revisión'], pendiente: ['#EFE5D4', '#6b6455', 'Recibida'], rechazado: ['#F3E1DC', '#8a3a1c', 'No publicada'] }
  return filas.map(f => { const [bg, fg, txt] = color[f.estado] || color.pendiente; return `<a href="${f.enlace}" style="display:block;text-decoration:none;margin-bottom:8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;border:1px solid ${C.arena}"><tr>
    <td style="padding:14px 18px"><span style="font-size:15px;font-weight:bold;color:${C.azul}">${esc(f.t)}</span><br><span style="font-size:13px;color:${C.gris}">${esc(f.fecha)}${f.consultas ? ` · ${f.consultas} consultas` : ''}</span></td>
    <td align="right" style="padding:14px 18px"><span style="font-size:12px;font-weight:bold;background:${bg};color:${fg};border-radius:99px;padding:4px 10px;white-space:nowrap">${txt}</span></td></tr></table></a>` }).join('')
}

// Tres pasos cortos con número (para «sube tu factura»)
export function bloqueTres(items) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${items.map((t, i) => `<td width="${Math.floor(100 / items.length)}%" valign="top" style="padding:${i ? '0 0 0 6px' : '0 6px 0 0'}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;border:1px solid ${C.arena}"><tr><td style="padding:14px 12px"><div style="font-size:22px;font-weight:bold;color:${C.melocoton}">${i + 1}</div><div style="margin-top:4px;font-size:13.5px;line-height:1.4;color:${C.azul}">${esc(t)}</div></td></tr></table></td>`).join('')}</tr></table>`
}

// Aviso destacado (fondo melocotón suave)
export const bloqueNota = html => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBE9D9;border-radius:16px"><tr><td style="padding:16px 20px;font-size:14.5px;line-height:1.55;color:${C.azul}">${html}</td></tr></table>`

// Comparación línea a línea (respuesta a las facturas por email): veredicto, lo habitual y qué hacer
const NIVEL_EMAIL = {
  bien: ['Buen precio', C.verdeClaro, '#2f6b4b'], normal: ['Lo habitual', '#efe5d4', C.azul], caro: ['Caro', '#f8dcc6', '#8f4517'],
  muy: ['Muy caro', '#f6d2c2', '#9b3b14'], pocos: ['Pocos casos', '#efe5d4', '#6b6455'], sin: ['Sin datos aún', '#efe5d4', C.gris],
}
export function bloqueAnalisis(filas, titular, sitio) {
  const lineas = filas.map((f, i) => {
    const [t, fondo, color] = NIVEL_EMAIL[f.nivel] || NIVEL_EMAIL.sin
    const borde = i < filas.length - 1 ? `border-bottom:1px solid ${C.arena};` : ''
    return `<tr><td style="padding:14px 0;${borde}" valign="top">
      <div style="font-size:15.5px;font-weight:bold;color:${C.azul}">${esc(f.nombre)}</div>
      <span style="display:inline-block;margin-top:6px;font-size:12px;font-weight:bold;padding:3px 9px;border-radius:10px;background:${fondo};color:${color}">${t}</span>
      <div style="margin-top:7px;font-size:13.5px;line-height:1.45;color:${C.texto}">${esc(f.consejo)}${f.pagina ? ` <a href="${sitio}/${f.pagina}" style="color:${C.azul}">Ver precios</a>` : ''}</div></td>
      <td align="right" valign="top" style="padding:14px 0 14px 12px;${borde}white-space:nowrap"><div style="font-size:19px;font-weight:bold;color:${C.azul}">${eur(Math.round(f.precio))}</div>${f.med != null ? `<div style="margin-top:4px;font-size:12px;color:${C.gris}">Lo habitual: ${eur(Math.round(f.med))}</div>` : ''}</td></tr>`
  }).join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:18px;border:1px solid ${C.arena}"><tr><td style="padding:18px 22px 6px">
    ${titular ? `<div style="font-size:20px;line-height:1.25;font-weight:bold;color:${C.azul}">${esc(titular)}</div>` : ''}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:4px">${lineas}</table></td></tr></table>`
}
