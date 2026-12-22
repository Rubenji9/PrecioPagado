// "¿Te ha llegado la renovación del seguro?": compara la subida con lo que han subido los seguros de ese tipo
// y explica los plazos (Ley 50/1980 de Contrato de Seguro, art. 22: la aseguradora avisa de cambios con al menos
// 2 meses; tú puedes no renovar avisando por escrito con al menos 1 mes antes del vencimiento).
// Referencias revisadas en diciembre de 2026.

export type TipoRenovacion = { k: string; t: string; ref: number; normal: number; alta: number; fuente: string; nota?: string }

export const TIPOS_RENOVACION: TipoRenovacion[] = [
  { k: 'coche', t: 'Coche', ref: 4.5, normal: 8, alta: 15, fuente: 'IPC del INE para el seguro de vehículos (septiembre de 2026). La prima media del mercado subió un 7,45 % (Kelisto, 2.º trimestre de 2026).', nota: 'Si diste algún parte con culpa este año, es normal que suba más.' },
  { k: 'moto', t: 'Moto', ref: 4.5, normal: 8, alta: 15, fuente: 'IPC del INE para el seguro de vehículos (septiembre de 2026).', nota: 'Si diste algún parte con culpa este año, es normal que suba más.' },
  { k: 'hogar', t: 'Hogar', ref: 5.8, normal: 8, alta: 15, fuente: 'Previsión de subida del seguro de hogar para 2026 (Roams). Muchas pólizas suben también el capital asegurado cada año.', nota: 'Si diste un parte este año, la aseguradora puede subirlo más.' },
  { k: 'inquilino', t: 'Hogar de inquilino', ref: 5.8, normal: 8, alta: 15, fuente: 'Previsión de subida del seguro de hogar para 2026 (Roams).' },
  { k: 'salud', t: 'Salud', ref: 8.9, normal: 10, alta: 20, fuente: 'IPC del INE para seguros de salud (agosto de 2026). En las renovaciones se están viendo subidas del 10 % al 20 %.', nota: 'Al cumplir años y cambiar de tramo de edad, la subida puede ser mayor aunque no uses el seguro.' },
  { k: 'dental', t: 'Dental', ref: 8.9, normal: 10, alta: 20, fuente: 'IPC del INE para seguros de salud (agosto de 2026).' },
  { k: 'decesos', t: 'Decesos', ref: 6.6, normal: 8, alta: 15, fuente: 'IPC del INE para seguros de decesos y accidentes (2026).', nota: 'En muchas pólizas de decesos la prima sube con la edad cada año (prima natural).' },
  { k: 'vida', t: 'Vida', ref: 5, normal: 8, alta: 15, fuente: 'Referencia general de los seguros en 2026.', nota: 'En el seguro de vida la prima suele subir con la edad; compara también el capital asegurado.' },
  { k: 'otro', t: 'Otro seguro', ref: 5.6, normal: 8, alta: 15, fuente: 'Crecimiento de las primas de los seguros no vida, enero a septiembre de 2026 (UNESPA con datos de ICEA).' },
]
export const tipoRenovacion = (k?: string | null) => TIPOS_RENOVACION.find(t => t.k === k) ?? TIPOS_RENOVACION[TIPOS_RENOVACION.length - 1]

export type Nivel = 'baja' | 'normal' | 'alta' | 'muy'
export type AnalisisRenovacion = { tipo: TipoRenovacion; antes: number; ahora: number; subida: number; euros: number; nivel: Nivel; titulo: string; texto: string
  limite: Date | null; avisoTarde: boolean }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const fechaLarga = (d: Date) => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`
export const mesLargo = (ym: string) => { const [a, m] = ym.split('-').map(Number); return a && m ? `${MESES[m - 1]} de ${a}` : '' }

// vence: 'AAAA-MM-DD' o 'AAAA-MM'. recibida: fecha de la carta, si se sabe (para ver si avisaron con dos meses)
export function analizarRenovacion(k: string, antes: number, ahora: number, vence?: string | null, recibida?: Date | null): AnalisisRenovacion | null {
  if (!(antes > 0) || !(ahora > 0)) return null
  const tipo = tipoRenovacion(k)
  const subida = Math.round(((ahora - antes) / antes) * 1000) / 10
  const euros = Math.round((ahora - antes) * 100) / 100
  const nivel: Nivel = subida <= 0.5 ? 'baja' : subida <= tipo.normal ? 'normal' : subida <= tipo.alta ? 'alta' : 'muy'
  const titulo = { baja: subida < -0.5 ? 'Te lo han bajado' : 'Prácticamente no te lo suben', normal: 'Una subida dentro de lo normal', alta: 'Te lo suben más de lo normal', muy: 'Te lo suben mucho más de lo normal' }[nivel]
  const comp = `Los seguros de ${tipo.t.toLowerCase()} han subido alrededor de un ${String(tipo.ref).replace('.', ',')} % este año.`
  const texto = nivel === 'baja' ? 'No hace falta que hagas nada, aunque nunca está de más comparar.' : nivel === 'normal' ? `${comp} Tu subida va en esa línea. Aun así, comparar te puede ahorrar dinero: a los clientes nuevos se les suele ofrecer mejor precio.` : `${comp} La tuya está bastante por encima. Merece la pena pedir explicaciones y comparar antes de que renueve.`
  // Plazos: para no renovar, avisar por escrito al menos 1 mes antes. Si la carta llegó con menos de 2 meses, la subida se puede rechazar
  let limite: Date | null = null, avisoTarde = false
  const m = vence?.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/)
  if (m) {
    const v = new Date(+m[1], +m[2] - 1, m[3] ? +m[3] : 1)
    limite = new Date(v); limite.setMonth(limite.getMonth() - 1)
    const dos = new Date(v); dos.setMonth(dos.getMonth() - 2)
    avisoTarde = !!m[3] && !!recibida && recibida > dos
  }
  return { tipo, antes, ahora, subida, euros, nivel, titulo, texto, limite, avisoTarde }
}

// Qué hacer, en orden, según lo alta que sea la subida
export function pasos(a: AnalisisRenovacion): string[] {
  const xs: string[] = []
  if (a.avisoTarde) xs.push('La carta te llegó con menos de dos meses de margen. La ley obliga a avisar de cualquier cambio con al menos dos meses, así que puedes rechazar la subida y no renovar sin penalización. Díselo por escrito.')
  if (a.nivel !== 'baja') xs.push('Llama a tu aseguradora y pide que te mantengan el precio o te hagan un descuento. Si dices que estás comparando, muchas veces lo rebajan.')
  if (a.nivel !== 'baja') xs.push('Pide precio en otras dos o tres aseguradoras con las mismas coberturas y la misma franquicia, para comparar lo mismo.')
  if (a.nivel === 'alta' || a.nivel === 'muy') xs.push('Revisa si te han cambiado las coberturas o el capital asegurado: a veces la subida viene de ahí y puedes ajustarlo.')
  xs.push(a.limite ? `Si decides cambiarte, avisa por escrito de que no quieres renovar antes del ${fechaLarga(a.limite)} (un mes antes del vencimiento).` : 'Si decides cambiarte, avisa por escrito de que no quieres renovar al menos un mes antes de la fecha de renovación.')
  return xs
}
