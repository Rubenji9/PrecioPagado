// Cómo se dice cada trabajo en una frase, con su contexto: «¿Cuánto cuesta ___?».
// Los nombres de la web («Consulta», «Frenos», «Precio por hora») son etiquetas para una lista con su sector al lado;
// en un vídeo hace falta la frase entera («una consulta en el veterinario», «cambiar las pastillas de freno»).
// Si un trabajo no está aquí, el vídeo usa el nombre con el sector («consulta (veterinarios)»): mejor añadirlo.
export const QUE = {
  talleres: {
    embrague: 'cambiar el embrague del coche', distribucion: 'cambiar la correa de distribución', aceite: 'el cambio de aceite y la revisión del coche',
    frenos: 'cambiar los frenos del coche', amortiguadores: 'cambiar los amortiguadores', aire: 'recargar el aire acondicionado del coche',
    neumaticos: 'cambiar los neumáticos', bateria: 'cambiar la batería del coche', motor: 'arreglar el turbo, los inyectores o el FAP',
    diagnosis: 'una diagnosis en el taller', hora: 'una hora de mecánico', lunas: 'cambiar el parabrisas', chapa: 'chapa y pintura en el taller',
    electricidad: 'arreglar las luces del coche', llaves: 'una llave nueva del coche', itv: 'pasar la ITV',
  },
  dentistas: {
    empaste: 'un empaste en el dentista', endodoncia: 'una endodoncia', limpieza: 'una limpieza dental', extraccion: 'sacar una muela',
    cordal: 'sacar una muela del juicio', corona: 'una corona o funda dental', implante: 'un implante dental (solo el tornillo)',
    corona_implante: 'la corona de un implante', implante_corona: 'un implante dental completo', sobredentadura: 'una dentadura sobre implantes',
    reconstruccion: 'reconstruir un diente', invisible: 'la ortodoncia invisible', brackets: 'ponerse brackets', blanqueamiento: 'un blanqueamiento dental',
    ferula: 'una férula de descarga', curetaje: 'un curetaje de encías', revision: 'una revisión en el dentista',
  },
  reformas: {
    pintar_piso: 'pintar un piso entero', pintar_habitacion: 'pintar una habitación', pintura_m2: 'pintar un metro cuadrado de pared',
    alisar: 'quitar el gotelé', banera_ducha: 'cambiar la bañera por un plato de ducha', plato_ducha: 'poner un plato de ducha con grifería',
    reforma_bano: 'reformar un baño entero', albanil_hora: 'una hora de albañil o pintor', contenedor: 'un contenedor de escombros',
    cinta_persiana: 'cambiar la cinta de una persiana', reparar_persiana: 'arreglar una persiana', motorizar_persiana: 'motorizar una persiana',
  },
  hogar: {
    desplazamiento: 'que venga el fontanero o el electricista a casa', hora: 'una hora de fontanero o electricista', urgencia: 'un fontanero de urgencia por la noche',
    fuga: 'arreglar una fuga de agua', desatasco: 'un desatasco', grifo_cisterna: 'cambiar un grifo o una cisterna', termo: 'cambiar el termo o el calentador',
    radiador: 'arreglar un radiador', electricidad: 'una instalación eléctrica en casa',
  },
  cerrajeros: {
    apertura: 'que un cerrajero te abra la puerta', apertura_urgencia: 'un cerrajero de urgencia por la noche', apertura_cambio: 'abrir la puerta y cambiar la cerradura',
    bombin: 'cambiar el bombín de la puerta', cerradura: 'cambiar la cerradura de la puerta', desplazamiento: 'que venga un cerrajero a casa',
  },
  veterinarios: {
    consulta: 'una consulta en el veterinario', urgencia: 'una urgencia en el veterinario', vacuna: 'vacunar a tu mascota', microchip: 'ponerle el microchip a tu mascota',
    pasaporte: 'el pasaporte europeo de tu mascota', castracion_perro: 'castrar a un perro', esterilizacion_perra: 'esterilizar a una perra',
    castracion_gato: 'castrar a un gato', esterilizacion_gata: 'esterilizar a una gata', limpieza_dental: 'una limpieza dental a tu perro o gato',
    analitica: 'un análisis de sangre a tu mascota', alergia: 'las pruebas de alergia a tu mascota', radiografia: 'una radiografía en el veterinario',
    ecografia: 'una ecografía en el veterinario', hospitalizacion: 'un día de hospital en el veterinario', eutanasia: 'la eutanasia de una mascota',
  },
  mudanzas: {
    local: 'una mudanza en la misma ciudad', interprovincial: 'una mudanza a otra provincia', hora: 'una hora de camión con operarios',
    m3: 'mudar un metro cúbico de cosas', embalaje: 'que te embalen la mudanza', guardamuebles: 'un guardamuebles al mes',
  },
  funerarias: {
    entierro: 'un entierro completo', incineracion: 'una incineración completa', velatorio: 'una sala de velatorio', corona_flores: 'una corona de flores para un funeral',
    cremacion: 'solo la cremación', cementerio: 'las tasas del cementerio',
  },
  autoescuelas: {
    carnet: 'sacarse el carnet de coche', practica: 'una clase práctica de autoescuela', matricula: 'la matrícula de la autoescuela',
    presentacion: 'que la autoescuela te presente al examen', tasa: 'la tasa de Tráfico para el carnet',
  },
  peluqueria_canina: {
    bano_pequeno: 'bañar a un perro pequeño en la peluquería', bano_mediano: 'bañar a un perro mediano en la peluquería', bano_grande: 'bañar a un perro grande en la peluquería',
    corte_pequeno: 'el baño y corte de un perro pequeño', corte_mediano: 'el baño y corte de un perro mediano', corte_grande: 'el baño y corte de un perro grande',
    deslanado: 'deslanar a un perro', unas: 'cortarle las uñas a tu perro', gato: 'bañar o cortar el pelo a un gato',
  },
  seguros: {
    coche: 'el seguro del coche al año', moto: 'el seguro de la moto al año', patinete: 'el seguro del patinete eléctrico', hogar: 'el seguro de hogar al año',
    inquilino: 'el seguro de inquilino', salud: 'un seguro de salud', dental: 'un seguro dental', vida: 'un seguro de vida', decesos: 'un seguro de decesos',
    perro_rc: 'el seguro obligatorio del perro', viaje: 'un seguro de viaje', impago_alquiler: 'un seguro de impago del alquiler',
  },
  climatizacion: {
    revision_caldera: 'la revisión de la caldera', mantenimiento_caldera: 'el mantenimiento de la caldera al año', inspeccion_gas: 'la inspección del gas',
    cambio_caldera: 'cambiar la caldera', split_instalado: 'un aire acondicionado instalado', instalacion_split: 'instalar un aire acondicionado que ya tienes',
    conductos: 'un aire acondicionado por conductos', reparacion_caldera: 'arreglar la caldera',
  },
  electronica: {
    pantalla_iphone: 'cambiar la pantalla de un iPhone', bateria_iphone: 'cambiar la batería de un iPhone', pantalla_android: 'cambiar la pantalla de un móvil Android',
    bateria_android: 'cambiar la batería de un móvil Android', pantalla_portatil: 'cambiar la pantalla de un portátil', formatear: 'formatear el ordenador',
    limpieza_pc: 'limpiar el ordenador por dentro',
  },
  electrodomesticos: {
    desplazamiento: 'que venga el técnico de electrodomésticos', mano_obra_minima: 'que el técnico te mire un electrodoméstico', reparar_lavadora: 'arreglar la lavadora',
    instalar_lavadora: 'instalar una lavadora o un lavavajillas', reparar_frigorifico: 'arreglar el frigorífico', reparar_lavavajillas: 'arreglar el lavavajillas',
    reparar_secadora: 'arreglar la secadora', reparar_horno: 'arreglar el horno o la placa',
  },
  tramites: {
    transferencia: 'cambiar un coche de nombre', gestoria_transferencia: 'que la gestoría te cambie el coche de nombre', informe_dgt: 'el informe de un coche en la DGT',
    testamento: 'hacer testamento en el notario', poder: 'un poder notarial', nota_simple: 'una nota simple del Registro', acta_notoriedad: 'un acta de notoriedad',
  },
  luz: { kwh_luz: 'el kilovatio hora de luz', potencia_luz: 'la potencia de la luz', factura_luz: 'la factura de la luz al mes' },
  gas: { kwh_gas: 'el kilovatio hora de gas', fijo_gas: 'el término fijo del gas', butano: 'una bombona de butano' },
  telecos: {
    fibra: 'la fibra al mes', fibra_1gb: 'la fibra de 1 giga al mes', fibra_movil: 'la fibra con una línea móvil al mes', movil_50gb: 'una tarifa de móvil de 50 gigas',
    movil_100gb: 'una tarifa de móvil de 100 gigas', movil_ilimitado: 'una tarifa de móvil con gigas ilimitados',
  },
  agua: { agua_anual: 'el agua del grifo de un año para tres personas' },
  salud: { fisioterapia: 'una sesión de fisio', podologo: 'ir al podólogo', psicologo: 'una sesión con el psicólogo' },
  opticas: { progresivas: 'unas gafas progresivas', gafas_graduadas: 'unas gafas graduadas' },
}

// Trabajos que no valen para adivinar un precio en el concurso: tarifas técnicas o tasas fijas que nadie paga «suelto»
export const NO_CONCURSO = new Set(['reformas/pintura_m2', 'mudanzas/m3', 'luz/kwh_luz', 'luz/potencia_luz', 'gas/kwh_gas', 'gas/fijo_gas', 'autoescuelas/tasa', 'funerarias/cementerio', 'funerarias/cremacion', 'veterinarios/eutanasia', 'tramites/acta_notoriedad'])

// La frase de un tema: con su sector y clave (s, k); si no, el nombre en minúscula con el sector entre paréntesis
const sk = t => { if (t?.s && t?.k) return [t.s, t.k]; const m = /^[a-z]+:([a-z_]+)\/([a-z0-9_]+)$/.exec(String(t?.clave || '')); return m ? [m[1], m[2]] : [] }
export const queEs = t => { const [s, k] = sk(t); return QUE[s]?.[k] || (t?.nombre ? `${String(t.nombre).charAt(0).toLowerCase()}${String(t.nombre).slice(1)}${t.sector ? ` (${String(t.sector).toLowerCase()})` : ''}` : '') }
export const sectorYClave = sk

// Orden del concurso: un sector distinto cada día (en este orden) y, dentro de cada sector, lo más corriente primero.
// Así cada episodio tiene sentido (algo que de verdad se paga) y no se repite nada hasta haber pasado por todos.
// (Sin funerarias: un concurso con confeti no es la forma de hablar de un entierro.)
export const ORDEN_SECTORES = ['talleres', 'dentistas', 'veterinarios', 'hogar', 'electronica', 'cerrajeros', 'reformas', 'electrodomesticos', 'peluqueria_canina',
  'climatizacion', 'salud', 'mudanzas', 'autoescuelas', 'opticas', 'tramites', 'telecos', 'seguros', 'luz', 'gas', 'agua']
// Lo más corriente de cada sector va primero (el resto, en el orden de QUE)
const PRIMERO = {
  talleres: ['frenos', 'aceite', 'neumaticos', 'bateria', 'itv', 'diagnosis', 'embrague', 'distribucion', 'aire', 'amortiguadores', 'lunas'],
  dentistas: ['empaste', 'limpieza', 'extraccion', 'endodoncia', 'blanqueamiento', 'brackets', 'invisible', 'implante_corona', 'cordal'],
  veterinarios: ['consulta', 'vacuna', 'castracion_gato', 'esterilizacion_perra', 'urgencia', 'microchip', 'analitica'],
  hogar: ['desatasco', 'fuga', 'termo', 'grifo_cisterna', 'urgencia', 'hora'],
  electronica: ['pantalla_iphone', 'bateria_iphone', 'pantalla_android', 'bateria_android'],
  cerrajeros: ['apertura', 'bombin', 'apertura_urgencia', 'cerradura'],
  reformas: ['pintar_habitacion', 'alisar', 'banera_ducha', 'reforma_bano', 'pintar_piso'],
  electrodomesticos: ['reparar_lavadora', 'reparar_frigorifico', 'reparar_lavavajillas', 'instalar_lavadora', 'reparar_horno'],
  peluqueria_canina: ['corte_mediano', 'bano_pequeno', 'unas', 'corte_grande'],
  climatizacion: ['revision_caldera', 'split_instalado', 'cambio_caldera', 'reparacion_caldera'],
}
export const ORDEN_CONCURSO = (() => {
  const colas = ORDEN_SECTORES.map(s => [...new Set([...(PRIMERO[s] || []), ...Object.keys(QUE[s] || {})])].map(k => `${s}/${k}`).filter(c => !NO_CONCURSO.has(c)))
  const out = []
  for (let i = 0; colas.some(c => c.length > i); i++) for (const c of colas) if (c[i]) out.push(c[i])
  return out
})()
