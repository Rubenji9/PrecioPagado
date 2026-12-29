// Serie «Historias»: una situación que le puede pasar a cualquiera, contada en segunda persona («te quedas fuera de
// casa en Nochebuena…»), con los precios reales del trabajo. No son casos de nadie: la historia es «imagina que te pasa»;
// lo real son los precios (uno alto que alguien pagó de verdad, y lo que paga la gente normalmente) y la norma.
// Cada historia sale de combinar una situación, un momento del año y un trabajo con datos: miles de combinaciones.

// Momentos: cuándo pasa. meses: en qué meses encaja (vacío = todo el año); ambiente: el fondo del dibujo.
export const MOMENTOS = [
  { k: 'nochebuena', t: 'Nochebuena', hora: '23:40', meses: [12], ambiente: 'nieve', frio: true, fiesta: true },
  { k: 'nochevieja', t: 'Nochevieja', hora: '00:30', meses: [12, 1], ambiente: 'noche', frio: true, fiesta: true },
  { k: 'reyes', t: 'la víspera de Reyes', hora: '21:15', meses: [1], ambiente: 'noche', frio: true, fiesta: true },
  { k: 'domingo', t: 'un domingo por la tarde', hora: '18:20', meses: [], ambiente: 'dia' },
  { k: 'madrugada', t: 'un martes de madrugada', hora: '03:10', meses: [], ambiente: 'noche' },
  { k: 'lunes', t: 'un lunes a primera hora', hora: '07:45', meses: [], ambiente: 'dia' },
  { k: 'agosto', t: 'el puente de agosto', hora: '16:00', meses: [7, 8], ambiente: 'sol', calor: true },
  { k: 'ola_calor', t: 'en plena ola de calor', hora: '15:30', meses: [6, 7, 8, 9], ambiente: 'sol', calor: true },
  { k: 'helada', t: 'la primera helada del año', hora: '07:10', meses: [11, 12, 1, 2], ambiente: 'nieve', frio: true },
  { k: 'lluvia', t: 'una tarde de tormenta', hora: '19:05', meses: [3, 4, 5, 9, 10, 11], ambiente: 'lluvia' },
  { k: 'vacaciones', t: 'el primer día de vacaciones', hora: '10:30', meses: [6, 7, 8, 12], ambiente: 'sol' },
]

// Situaciones: qué pasa. trabajos: los trabajos con datos que encajan; dibujo: la escena; giro: el motivo de reclamar
// que suele salir (para la norma); cuando: qué momentos encajan (frio, calor, fiesta o todos).
export const SITUACIONES = [
  { k: 'fuera_casa', trabajos: ['cerrajeros/apertura'], dibujo: 'puerta', giro: 'sin_presupuesto', negocio: 'otro',
    pasa: 'sales un momento y la puerta se cierra de golpe con las llaves dentro', llamas: 'Buscas «cerrajero urgente» y llamas al primero que sale',
    consejos: ['Pide un precio cerrado por teléfono', 'Pregunta el recargo de noche o festivo', 'Pide factura con desglose'] },
  { k: 'coche_patina', trabajos: ['talleres/embrague'], dibujo: 'coche', giro: 'sin_presupuesto', negocio: 'taller', cuando: ['vacaciones', 'agosto', 'lunes', 'domingo', 'lluvia'],
    pasa: 'el coche empieza a patinar en las cuestas y huele a quemado', llamas: 'Lo llevas al primer taller que encuentras',
    consejos: ['Pide presupuesto por escrito antes', 'Pregunta si el kit incluye el volante', 'Que te guarden las piezas viejas'] },
  { k: 'correa', trabajos: ['talleres/distribucion'], dibujo: 'coche', giro: 'supera', negocio: 'taller', cuando: ['lunes', 'domingo', 'vacaciones', 'lluvia'],
    pasa: 'vas a pasar la revisión y te dicen que toca cambiar la correa de distribución', llamas: 'Te dan un presupuesto y lo aceptas',
    consejos: ['Pregunta si incluye la bomba de agua', 'Pide presupuesto por escrito', 'Compara con lo que paga la gente'] },
  { k: 'frenos', trabajos: ['talleres/frenos'], dibujo: 'coche', giro: 'no_pedido', negocio: 'taller', cuando: ['lunes', 'domingo', 'lluvia', 'vacaciones'],
    pasa: 'los frenos empiezan a chirriar cada vez que paras', llamas: 'Lo dejas en el taller para que lo miren',
    consejos: ['Pregunta si son pastillas o también discos', 'Que te llamen antes de cambiar nada más', 'Pide el desglose de piezas y horas'] },
  { k: 'testigo', trabajos: ['talleres/diagnosis'], dibujo: 'coche', giro: 'sin_desglose', negocio: 'taller', cuando: ['lunes', 'domingo', 'helada', 'vacaciones'],
    pasa: 'se enciende un testigo naranja en el salpicadero y no sabes qué es', llamas: 'Lo llevas a que lo conecten a la máquina',
    consejos: ['Pregunta antes cuánto cuesta la diagnosis', 'Pregunta si se descuenta de la reparación', 'Pide la factura detallada'] },
  { k: 'aire_coche', trabajos: ['talleres/aire'], dibujo: 'coche', giro: 'sin_presupuesto', negocio: 'taller', cuando: ['ola_calor', 'agosto'],
    pasa: 'pones el aire del coche y solo sale aire caliente', llamas: 'Vas al taller a que lo carguen',
    consejos: ['Pregunta si es solo recarga o hay fuga', 'Pide el precio antes', 'Pide factura con desglose'] },
  { k: 'lavadora', trabajos: ['electrodomesticos/reparar_lavadora'], dibujo: 'lavadora', giro: 'sin_presupuesto', negocio: 'aparatos',
    pasa: 'la lavadora se para a mitad y empieza a salir agua por debajo', llamas: 'Llamas a un técnico para que venga a casa',
    consejos: ['Pregunta cuánto cobran solo por venir', 'Pide presupuesto antes de reparar', 'La reparación tiene 3 meses de garantía'] },
  { k: 'nevera', trabajos: ['electrodomesticos/reparar_frigorifico'], dibujo: 'nevera', giro: 'sin_presupuesto', negocio: 'aparatos', cuando: ['ola_calor', 'agosto', 'nochebuena', 'domingo', 'vacaciones'],
    pasa: 'abres la nevera y está caliente, con toda la compra dentro', llamas: 'Llamas a un técnico de urgencia',
    consejos: ['Pregunta el desplazamiento antes', 'Pide presupuesto por escrito', 'Compara con lo que paga la gente'] },
  { k: 'horno', trabajos: ['electrodomesticos/reparar_horno'], dibujo: 'horno', giro: 'sin_presupuesto', negocio: 'aparatos', cuando: ['nochebuena', 'nochevieja', 'reyes', 'domingo'],
    pasa: 'el horno deja de calentar con la cena a medio hacer', llamas: 'Llamas a un técnico para que venga',
    consejos: ['Pregunta cuánto cobran solo por venir', 'Pide presupuesto antes de reparar', 'Pide factura detallada'] },
  { k: 'lavavajillas', trabajos: ['electrodomesticos/reparar_lavavajillas'], dibujo: 'lavadora', giro: 'garantia', negocio: 'aparatos', cuando: ['nochebuena', 'nochevieja', 'reyes', 'domingo', 'lunes'],
    pasa: 'el lavavajillas se queda lleno de agua después de la comida familiar', llamas: 'Llamas al técnico que te lo arregló hace poco',
    consejos: ['Si vuelve a fallar, tiene 3 meses de garantía', 'Avisa por escrito', 'Guarda la factura de la primera reparación'] },
  { k: 'caldera', trabajos: ['climatizacion/revision_caldera', 'climatizacion/cambio_caldera'], dibujo: 'caldera', giro: 'sin_presupuesto', negocio: 'aparatos', cuando: ['helada', 'nochebuena', 'nochevieja', 'reyes', 'lunes', 'madrugada'],
    pasa: 'te despiertas con la casa helada: la caldera se ha apagado', llamas: 'Llamas a un técnico de calderas',
    consejos: ['Pregunta el desplazamiento y la hora de trabajo', 'Pide presupuesto antes de cambiar piezas', 'La reparación tiene 3 meses de garantía'] },
  { k: 'aire_casa', trabajos: ['climatizacion/split_instalado'], dibujo: 'aire', giro: 'supera', negocio: 'aparatos', cuando: ['ola_calor', 'agosto', 'vacaciones'],
    pasa: 'el calor no te deja dormir y decides poner aire acondicionado', llamas: 'Pides un presupuesto de instalación y lo aceptas',
    consejos: ['Pregunta qué incluye la instalación', 'Pregunta por los metros de tubo de más', 'Que te avisen antes de cualquier extra'] },
  { k: 'muela', trabajos: ['dentistas/endodoncia', 'dentistas/empaste', 'dentistas/cordal'], dibujo: 'muela', giro: 'supera', negocio: 'otro',
    pasa: 'te empieza a doler una muela y no te deja ni comer', llamas: 'Pides cita en la primera clínica que tiene hueco',
    consejos: ['Pide el presupuesto por escrito y firmado', 'Pregunta qué incluye cada tratamiento', 'Cualquier extra, que te lo expliquen antes'] },
  { k: 'implante', trabajos: ['dentistas/implante', 'dentistas/implante_corona'], dibujo: 'muela', giro: 'supera', negocio: 'otro', cuando: ['lunes', 'domingo', 'lluvia'],
    pasa: 'te dicen que esa muela no se puede salvar y hay que poner un implante', llamas: 'Te dan un presupuesto y empiezas el tratamiento',
    consejos: ['Pregunta si incluye la corona', 'Pide el presupuesto firmado', 'Si lo financias, mira el total con intereses'] },
  { k: 'perro', trabajos: ['veterinarios/consulta'], dibujo: 'perro', giro: 'sin_presupuesto', negocio: 'otro',
    pasa: 'tu perro no deja de vomitar y no sabes qué le pasa', llamas: 'Vas corriendo a la clínica veterinaria',
    consejos: ['Pregunta el precio de la consulta de urgencia', 'Pide presupuesto antes de pruebas', 'Pide factura detallada'] },
  { k: 'movil', trabajos: ['electronica/pantalla_iphone'], dibujo: 'movil', giro: 'sin_presupuesto', negocio: 'otro',
    pasa: 'se te cae el móvil y la pantalla se rompe en mil trozos', llamas: 'Lo llevas a la primera tienda de reparaciones',
    consejos: ['Pregunta si la pantalla es original', 'Pide el precio cerrado antes', 'Pregunta por la garantía de la reparación'] },
  { k: 'pintar', trabajos: ['reformas/pintar_piso'], dibujo: 'pintura', giro: 'supera', negocio: 'otro', cuando: ['vacaciones', 'agosto', 'lunes', 'domingo'],
    pasa: 'decides pintar el piso antes de que llegue la familia', llamas: 'Pides presupuesto a un pintor y lo aceptas',
    consejos: ['Que el presupuesto diga metros y manos', 'Pregunta si incluye techos y material', 'Cualquier cambio, por escrito y con precio'] },
  { k: 'mudanza', trabajos: ['mudanzas/local'], dibujo: 'camion', giro: 'supera', negocio: 'otro', cuando: ['vacaciones', 'agosto', 'lunes', 'domingo'],
    pasa: 'te mudas de piso y contratas una empresa de mudanzas', llamas: 'Te dan un presupuesto cerrado y lo aceptas',
    consejos: ['Que el presupuesto diga los metros cúbicos', 'Pregunta si cobran por subir sin ascensor', 'Lo aceptado es lo que te pueden cobrar'] },
]

// Lo que dice la norma en cada giro (lo mismo que /reclamar, en una frase)
export const NORMA_GIRO = {
  sin_presupuesto: { taller: 'el taller te tiene que dar un presupuesto por escrito antes de reparar, salvo que firmes que renuncias', aparatos: 'quien repara aparatos de casa te tiene que dar presupuesto por escrito antes, y sus tarifas tienen que estar a la vista', otro: 'antes de contratar te tienen que decir el precio total, con impuestos y recargos' },
  supera: { taller: 'el presupuesto aceptado obliga: cualquier trabajo de más te lo tienen que comunicar y lo tienes que aceptar antes', aparatos: 'el presupuesto aceptado obliga, y cualquier cambio te lo tienen que decir antes', otro: 'lo que aceptaste es lo que te pueden cobrar: cualquier extra te lo tienen que decir antes' },
  no_pedido: { taller: 'no te pueden cobrar trabajos que no pediste ni aceptaste, y no contestar no cuenta como aceptar', aparatos: 'no te pueden cobrar trabajos que no pediste', otro: 'no te pueden cobrar lo que no pediste' },
  sin_desglose: { taller: 'la factura tiene que detallar cada operación, las piezas y las horas, con su importe', aparatos: 'la factura tiene que detallar lo que han hecho, las piezas y la mano de obra', otro: 'tienes derecho a una factura con cada concepto' },
  garantia: { taller: 'toda reparación de taller tiene garantía de 3 meses o 2.000 km', aparatos: 'toda reparación de un aparato de casa tiene garantía de 3 meses', otro: 'las piezas nuevas tienen su garantía legal' },
}

// Qué momentos encajan con una situación en un mes dado
export function momentosDe(sit, mes) {
  return MOMENTOS.filter(m => (!m.meses.length || m.meses.includes(mes)) && (sit.cuando ? sit.cuando.includes(m.k) : !m.calor || ['nevera', 'aire_casa', 'aire_coche'].includes(sit.k)))
}
