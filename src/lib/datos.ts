import raw from '@/data/precios.json'

export type Registro = {
  g: string; t: string; d: string; c: string; tt: string; ca: string; l: string
  p: number | null; mn: number | null; mx: number | null; iva: string
  mo: number | null; h: number | null; ph: number | null; pz: number | null
  tr: string; fe: string; fp: string; fu: string; u: string; n: string
  zi?: string // zona aproximada (solo en los precios de facturas publicadas)
}

export const REGISTROS = raw as Registro[]

export type Trabajo = {
  k: string; nombre: string; titulo: string; incluye: string; preguntas: string[]; porHora?: boolean
}

export const TRABAJOS: Trabajo[] = [
  { k: 'embrague', nombre: 'Embrague', titulo: 'Cuánto cuesta cambiar el embrague', incluye: 'Disco, plato (maza) y cojinete. Si el coche lleva volante bimasa y hay que cambiarlo, el precio casi se duplica. La mayor parte es mano de obra: hay que desmontar la caja de cambios.', preguntas: ['¿Incluye el volante bimasa o solo el kit?', '¿Cuántas horas de mano de obra y a qué precio la hora?', '¿Qué marca de kit vais a montar?', 'Si al desmontar el bimasa está bien, ¿me lo descontáis?'] },
  { k: 'distribucion', nombre: 'Distribución', titulo: 'Cuánto cuesta cambiar la correa de distribución', incluye: 'Correa, tensores y rodillos. En muchos motores también la bomba de agua: la mueve la misma correa y la mano de obra es la misma.', preguntas: ['¿Incluye bomba de agua y refrigerante?', '¿El kit es original o de qué marca?', '¿Cambiáis también la correa de accesorios?', '¿Mi motor lleva la correa bañada en aceite? Es más cara.'] },
  { k: 'aceite', nombre: 'Aceite y revisión', titulo: 'Cuánto cuesta el cambio de aceite y la revisión', incluye: 'Aceite y filtro de aceite. Una revisión suele sumar filtros de aire, polen o combustible y varias comprobaciones.', preguntas: ['¿Qué aceite, cuántos litros y a cuánto el litro?', '¿Qué filtros cambiáis exactamente?', '¿Me selláis el libro de mantenimiento?'] },
  { k: 'frenos', nombre: 'Frenos', titulo: 'Cuánto cuesta cambiar pastillas y discos de freno', incluye: 'Pastillas y, si están por debajo de la medida mínima, discos. Se cambian por ejes: las dos ruedas delanteras o las dos traseras.', preguntas: ['¿El precio es por eje o por las cuatro ruedas?', '¿Los discos están de verdad bajo el mínimo? Pide la medida.', '¿Incluye cambiar el líquido de frenos?'] },
  { k: 'amortiguadores', nombre: 'Amortiguadores', titulo: 'Cuánto cuesta cambiar los amortiguadores', incluye: 'Se cambian por parejas del mismo eje. Suelen sumarse copelas y alineado de la dirección.', preguntas: ['¿Es por pareja o los cuatro?', '¿Incluye copelas y alineado?', '¿Qué marca de amortiguador?'] },
  { k: 'aire', nombre: 'Aire acondicionado', titulo: 'Cuánto cuesta recargar el aire acondicionado', incluye: 'Vaciado, prueba de vacío y carga de gas y aceite. Los coches más nuevos usan un gas más caro (R1234yf).', preguntas: ['¿Qué gas lleva mi coche?', '¿Hacéis prueba de fugas?', '¿Cobráis por gramos o es precio cerrado?'] },
  { k: 'neumaticos', nombre: 'Neumáticos', titulo: 'Cuánto cuesta montar neumáticos', incluye: 'Montaje en la llanta, válvula, equilibrado y tasa de reciclaje. El alineado va aparte.', preguntas: ['¿El precio es por rueda o por las cuatro?', '¿Incluye válvula, equilibrado y tasa?', 'Si llevo yo las ruedas, ¿cuánto cobráis por montarlas?'] },
  { k: 'bateria', nombre: 'Batería', titulo: 'Cuánto cuesta cambiar la batería', incluye: 'Batería y montaje. En coches con start-stop hay que registrar la nueva en la centralita.', preguntas: ['¿Es EFB o AGM?', '¿Incluye el registro en la centralita?'] },
  { k: 'motor', nombre: 'Turbo, inyectores y FAP', titulo: 'Cuánto cuesta reparar turbo, inyectores o filtro de partículas', incluye: 'Averías caras. Muchas veces hay alternativa a la pieza nueva: limpiarla, una reconstruida o una de intercambio.', preguntas: ['¿Se puede limpiar o reparar en vez de cambiar?', '¿Pieza nueva, reconstruida o de intercambio?', '¿Habéis buscado la causa para que no se repita?'] },
  { k: 'diagnosis', nombre: 'Diagnosis', titulo: 'Cuánto cuesta una diagnosis en el taller', incluye: 'Lectura de averías con máquina y comprobaciones. Muchos talleres la descuentan si reparas con ellos.', preguntas: ['¿Cuánto cuesta y se descuenta si reparo aquí?', '¿Me dais por escrito el código de avería?'] },
  { k: 'hora', nombre: 'Precio por hora', titulo: 'Cuánto cobra un taller por hora', incluye: 'Lo que cobra el taller por cada hora de trabajo. Es la base de casi cualquier factura.', preguntas: ['¿Cuál es vuestro precio por hora sin IVA?', '¿Las horas salen del tiempo oficial del fabricante?'], porHora: true },
  { k: 'lunas', nombre: 'Parabrisas y lunas', titulo: 'Cuánto cuesta cambiar el parabrisas', incluye: 'Luna nueva, montaje y, en coches con cámara o sensores, la calibración. Un impacto pequeño a veces se repara sin cambiarla.', preguntas: ['¿Se puede reparar en vez de cambiar?', '¿Incluye la calibración de la cámara?', '¿Es luna original u homologada?', '¿Lo cubre mi seguro de lunas?'] },
  { k: 'chapa', nombre: 'Chapa y pintura', titulo: 'Cuánto cuesta pintar una pieza del coche', incluye: 'Preparar, pintar y barnizar una pieza (paragolpes, puerta, aleta, capó). Si hay bollo o hay que cambiar la pieza, sube.', preguntas: ['¿El precio es por pieza?', '¿Incluye igualar el color con las piezas de al lado?', '¿Es pintura metalizada?', '¿Desmontan la pieza o la pintan montada?'] },
  { k: 'electricidad', nombre: 'Luces y faros', titulo: 'Cuánto cuesta cambiar las luces del coche (también LED)', incluye: 'Bombillas, montaje y reglaje. Las LED tienen que estar homologadas para tu modelo o no pasas la ITV. Un faro LED entero es otra liga.', preguntas: ['¿Las bombillas LED están homologadas para mi coche?', '¿Hay que desmontar el paragolpes?', '¿Incluye el reglaje de faros?', '¿Se cambia la bombilla o el faro entero?'] },
  { k: 'llaves', nombre: 'Llave del coche', titulo: 'Cuánto cuesta una copia de la llave del coche con mando', incluye: 'Tallar la llave, copiar o programar el chip y emparejar el mando. Sin ninguna llave de muestra cuesta bastante más.', preguntas: ['¿Lleva chip, mando o es manos libres?', '¿La programación está incluida?', '¿Me la hacéis en el momento?', '¿Es mando original o compatible?'] },
  { k: 'itv', nombre: 'ITV', titulo: 'Cuánto cuesta pasar la ITV en 2026', incluye: 'Tarifas oficiales por comunidad autónoma. No es un precio de taller: cada comunidad fija la suya y en algunas cada estación pone su precio.', preguntas: [] },
]

export const PAGADO = ['factura_pagada', 'factura_publicada']
export const CUENTA = ['presupuesto', ...PAGADO]
export const TIPO: Record<string, string> = { presupuesto: 'Presupuesto', factura_pagada: 'Pagado', factura_publicada: 'Factura publicada', estudio_media: 'Estudio', precio_publicado: 'Precio anunciado', tarifa_oficial: 'Tarifa oficial', contrato_publico: 'Contrato público' }
export const TALLER: Record<string, string> = { oficial: 'Taller oficial', independiente: 'Taller independiente', cadena: 'Cadena', estacion_itv: 'Estación ITV', contrato_publico: 'Flota pública' }

export const valor = (r: Registro) => (r.g === 'hora' ? r.ph : r.p)
export const anio = (r: Registro) => parseInt((r.fe || '').slice(0, 4)) || 0
export const aprox = (r: Registro) => /estimad|aproxim|desconoc/.test(r.fp || '')
// Redondeo para enseñar un precio: euros enteros a partir de 10 €, céntimos por debajo y 4 decimales si no llega a 1 € (el kWh de la luz)
export const redondo = (v: number) => (Math.abs(v) >= 10 ? Math.round(v) : Math.abs(v) >= 1 ? Math.round(v * 100) / 100 : Math.round(v * 10000) / 10000)
export const eur = (v: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: Math.abs(v) < 1 && v ? 4 : v < 100 && v % 1 ? 2 : 0, useGrouping: 'always' } as Intl.NumberFormatOptions).format(v)

export function cuantil(s: number[], q: number) {
  const a = [...s].sort((x, y) => x - y); const i = (a.length - 1) * q; const lo = Math.floor(i)
  return a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo)
}

export type Resumen = { n: number; pagados: number; min: number; max: number; med: number; p25: number; p75: number; pocos: boolean; valores: number[] }
export function resumen(rs: Registro[]): Resumen | null {
  const c = rs.filter(r => CUENTA.includes(r.tr) && valor(r) != null)
  const v = c.map(r => valor(r) as number)
  if (!v.length) return null
  return { n: v.length, pagados: c.filter(r => PAGADO.includes(r.tr)).length, min: Math.min(...v), max: Math.max(...v), med: cuantil(v, .5), p25: cuantil(v, .25), p75: cuantil(v, .75), pocos: v.length < 5, valores: v }
}

export type Veredicto = { tono: 'bien' | 'ojo' | 'caro' | 'info'; titulo: string; texto: string }
export function veredicto(x: number, s: Resumen): Veredicto {
  if (s.pocos) return { tono: 'info', titulo: 'Aún hay pocos casos', texto: s.n === 1 || s.min === s.max ? `De momento solo tenemos ${s.n === 1 ? 'un precio' : `${s.n} precios iguales`} de referencia: ${eur(s.min)}.` : `Con ${s.n} casos solo podemos decirte que ${s.pagados ? 'se ha pagado' : 'se cobra'} entre ${eur(s.min)} y ${eur(s.max)}.` }
  if (x < s.p25) return { tono: 'bien', titulo: 'Por debajo de lo habitual', texto: `Es más barato que 3 de cada 4 casos. Confirma qué incluye para que no falte nada.` }
  if (x <= s.p75) return { tono: 'bien', titulo: 'Dentro de lo normal', texto: `La mitad de los casos está entre ${eur(s.p25)} y ${eur(s.p75)}.` }
  if (x <= s.max) return { tono: 'ojo', titulo: 'Por encima de lo habitual', texto: `Es más caro que 3 de cada 4 casos. Pregunta por el desglose y pide otro presupuesto.` }
  return { tono: 'caro', titulo: 'Más caro que todos los casos', texto: `Nadie en nuestra base ha pagado más de ${eur(s.max)}. Pide el desglose y compara antes de aceptar.` }
}

export type Sector = { k: string; nombre: string; ejemplo: string; activo?: boolean; pagina?: boolean; claves: string[] } // pagina: tiene página propia aunque aún no sea un sector completo
// Seguros queda aparcado para más adelante (sale en «Lo que viene»). Ponlo a true para volver a mostrarlo.
export const SEGUROS_ACTIVO = true
const TODOS_SECTORES: Sector[] = [
  { k: 'talleres', nombre: 'Talleres', ejemplo: 'Embrague, frenos, revisión…', activo: true, claves: ['coche', 'taller', 'moto', 'furgoneta', 'recargar', 'recarga', 'gas del aire'] },
  { k: 'reformas', nombre: 'Reformas y pintura', ejemplo: 'Pintar, alicatar, cocina…', pagina: true, claves: ['pintar', 'pintura', 'pared', 'baño', 'bano', 'reforma', 'alicatar', 'azulejo', 'cocina', 'suelo', 'parquet', 'albañil', 'albanil', 'techo', 'tabique', 'obra'] },
  { k: 'hogar', nombre: 'Fontanería y electricidad', ejemplo: 'Fuga, enchufe, termo…', pagina: true, claves: ['fontanero', 'fontaneria', 'fuga', 'tuberia', 'grifo', 'electricista', 'enchufe', 'cuadro', 'boletin', 'calentador', 'termo', 'cisterna', 'desatasc', 'atasco', 'radiador', 'grifo'] },
  { k: 'cerrajeros', nombre: 'Cerrajeros', ejemplo: 'Abrir la puerta, bombín…', pagina: true, claves: ['cerrajero', 'cerrajeria', 'cerradura', 'bombin', 'bombillo', 'abrir la puerta', 'apertura de puerta', 'me he quedado fuera', 'portazo'] },
  { k: 'climatizacion', nombre: 'Calderas y aire acondicionado', ejemplo: 'Revisión de caldera, aire…', pagina: true, claves: ['caldera', 'calefaccion', 'aire acondicionado', 'split', 'climatizacion', 'revision del gas', 'calentador de gas'] },
  { k: 'dentistas', nombre: 'Dentistas', ejemplo: 'Empaste, implante, limpieza…', pagina: true, claves: ['dentista', 'empaste', 'implante', 'muela', 'diente', 'endodoncia', 'ortodoncia', 'limpieza dental', 'brackets', 'corona', 'blanqueamiento', 'invisalign', 'alineadores', 'ferula', 'cordal', 'muela del juicio', 'caries'] },
  { k: 'veterinarios', nombre: 'Veterinarios', ejemplo: 'Vacunas, castración…', pagina: true, claves: ['veterinario', 'perro', 'perra', 'gato', 'gata', 'mi perro', 'mi perra', 'mi gato', 'mi gata', 'vacuna', 'castracion', 'castrar', 'esterilizacion', 'esterilizar', 'mascota', 'microchip'] },
  { k: 'peluqueria_canina', nombre: 'Peluquería canina', ejemplo: 'Baño, corte, deslanado…', pagina: true, claves: ['peluqueria canina', 'peluqueria perro', 'bañar perro', 'baño perro', 'cortar pelo perro', 'deslanado', 'groomer', 'limpiar a mi perro'] },
  { k: 'seguros', nombre: 'Seguros', ejemplo: 'Coche, hogar, salud, vida…', pagina: true, claves: ['seguro', 'poliza', 'aseguradora', 'prima', 'recibo del seguro'] },
  { k: 'mudanzas', nombre: 'Mudanzas', ejemplo: 'Piso, guardamuebles…', pagina: true, claves: ['mudanza', 'mudarme', 'guardamuebles', 'portes', 'trasteo'] },
  { k: 'funerarias', nombre: 'Funerarias', ejemplo: 'Entierro, incineración…', pagina: true, claves: ['funeraria', 'funerario', 'entierro', 'incineracion', 'tanatorio', 'velatorio', 'nicho', 'cementerio', 'feretro', 'ataud', 'crematorio', 'sepelio'] },
  { k: 'autoescuelas', nombre: 'Autoescuelas', ejemplo: 'Carnet, clases prácticas…', pagina: true, claves: ['autoescuela', 'carnet de conducir', 'carne de conducir', 'clases de conducir', 'practicas de conducir', 'permiso de conducir', 'clase practica'] },
  { k: 'electronica', nombre: 'Móviles y ordenadores', ejemplo: 'Pantalla, batería, formatear…', pagina: true, claves: ['movil', 'iphone', 'samsung', 'xiaomi', 'pantalla del movil', 'pantalla rota', 'bateria del movil', 'portatil', 'ordenador', 'formatear', 'tablet', 'ipad', 'servicio tecnico del movil'] },
  { k: 'electrodomesticos', nombre: 'Electrodomésticos', ejemplo: 'Lavadora, frigorífico, horno…', pagina: true, claves: ['lavadora', 'frigorifico', 'nevera', 'lavavajillas', 'secadora', 'horno', 'vitroceramica', 'placa de induccion', 'microondas', 'electrodomestico', 'servicio tecnico de la lavadora'] },
  { k: 'tramites', nombre: 'Notaría y gestoría', ejemplo: 'Transferencia, testamento…', pagina: true, claves: ['notario', 'notaria', 'gestoria', 'gestor', 'testamento', 'poder notarial', 'transferencia', 'cambio de nombre del coche', 'cambio de titularidad', 'escritura'] },
  { k: 'luz', nombre: 'Luz', ejemplo: 'Precio del kWh, potencia, factura…', pagina: true, claves: ['luz', 'factura de la luz', 'recibo de la luz', 'kwh', 'kilovatio', 'electricidad de casa', 'pvpc', 'compania de luz', 'tarifa de luz', 'potencia contratada', 'iberdrola', 'endesa', 'naturgy', 'holaluz', 'octopus'] },
  { k: 'gas', nombre: 'Gas y butano', ejemplo: 'Gas natural, TUR, bombona…', pagina: true, claves: ['gas natural', 'factura del gas', 'recibo del gas', 'tarifa de gas', 'tarifa tur', 'ultimo recurso', 'bombona', 'butano', 'propano'] },
  { k: 'telecos', nombre: 'Fibra y móvil', ejemplo: 'Fibra, tarifa móvil, packs…', pagina: true, claves: ['fibra', 'internet', 'wifi', 'router', 'tarifa movil', 'linea movil', 'datos moviles', 'gigas', 'movistar', 'vodafone', 'orange', 'digi', 'lowi', 'o2', 'masmovil', 'pepephone', 'simyo', 'jazztel', 'yoigo', 'finetwork', 'operadora', 'compania de telefono'] },
  { k: 'agua', nombre: 'Agua', ejemplo: 'Recibo del agua por ciudad…', pagina: true, claves: ['agua', 'recibo del agua', 'factura del agua', 'canal de isabel ii', 'aguas de', 'saneamiento', 'metros cubicos', 'm3 de agua'] },
  { k: 'salud', nombre: 'Fisio, podólogo y psicólogo', ejemplo: 'Sesión de fisio, quiropodia…', pagina: true, claves: ['fisio', 'fisioterapia', 'fisioterapeuta', 'podologo', 'podologia', 'quiropodia', 'psicologo', 'psicologa', 'terapia', 'osteopata'] },
  { k: 'opticas', nombre: 'Ópticas', ejemplo: 'Gafas progresivas, graduadas…', pagina: true, claves: ['optica', 'opticas', 'gafas', 'gafas graduadas', 'progresivas', 'cristales de las gafas', 'graduarme la vista'] },
]
export const SECTORES = TODOS_SECTORES.filter(s => SEGUROS_ACTIVO || s.k !== 'seguros')
// Sectores agrupados para menús y pie: así crecen sin que la lista se haga eterna.
// Un sector nuevo que no esté en ningún grupo cae solo en «Trámites y más».
const GRUPOS: { k: string; nombre: string; sectores: string[] }[] = [
  { k: 'facturas', nombre: 'Facturas de casa', sectores: ['luz', 'gas', 'telecos', 'agua'] },
  { k: 'casa', nombre: 'Casa', sectores: ['reformas', 'hogar', 'cerrajeros', 'climatizacion', 'electrodomesticos', 'mudanzas'] },
  { k: 'coche', nombre: 'Coche', sectores: ['talleres', 'autoescuelas'] },
  { k: 'salud', nombre: 'Salud', sectores: ['dentistas', 'salud', 'opticas'] },
  { k: 'mascotas', nombre: 'Mascotas', sectores: ['veterinarios', 'peluqueria_canina'] },
  { k: 'otros', nombre: 'Trámites y más', sectores: ['tramites', 'electronica', 'funerarias', 'seguros'] },
]
export function gruposSector() {
  const usados = new Set(GRUPOS.flatMap(g => g.sectores))
  return GRUPOS.map(g => ({ ...g, sectores: [...g.sectores, ...(g.k === 'otros' ? SECTORES.filter(x => !usados.has(x.k)).map(x => x.k) : [])].map(k => SECTORES.find(x => x.k === k)).filter((x): x is Sector => !!x) })).filter(g => g.sectores.length)
}
// precio que el buscador de la portada deja preparado para el comprobador de un trabajo
export const pendiente = { precio: '' }
