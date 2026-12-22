// Interruptor: el asesor "¿Qué seguros necesito?" está apagado por ahora (queda el código para recuperarlo).
// Con false: sin pestaña en la portada y /seguros enseña solo la renovación y los precios.
export const ASESOR_ACTIVO = false

// Asesor de seguros: a partir de cómo vive alguien, qué seguros le tocan, cuáles le convienen y cuáles no.
// Es información general, no una venta: no recomendamos aseguradoras concretas ni cobramos comisiones.
// Las reglas son sencillas y explicables; cada recomendación dice por qué.

export type Vivienda = 'hipoteca' | 'propia' | 'alquiler' | 'familia' | ''
export type Perfil = {
  edad: number | null
  vivienda: Vivienda
  alquilaPiso: boolean        // es casero: tiene un piso alquilado a otros
  coche: '' | 'nuevo' | 'viejo'
  moto: boolean
  patinete: boolean
  perro: boolean
  gato: boolean
  hijos: boolean
  dependen: boolean           // alguien depende de sus ingresos (pareja sin ingresos, hijos…)
  padresMayores: boolean
  autonomo: boolean
  saludEmpresa: boolean       // ya tiene seguro de salud por la empresa
  dentista: boolean           // va mucho al dentista o espera tratamientos
  viajaFuera: boolean         // viaja fuera de Europa
  viaja: boolean              // viaja por Europa
}
// Texto escrito en la portada: /seguros lo recoge y lo lee al abrirse
export const pendienteSeguros: { texto: string; renovacion: { tipo?: string; antes?: number; ahora?: number } | null } = { texto: '', renovacion: null }

export const PERFIL_VACIO: Perfil = { edad: null, vivienda: '', alquilaPiso: false, coche: '', moto: false, patinete: false, perro: false, gato: false, hijos: false, dependen: false, padresMayores: false, autonomo: false, saludEmpresa: false, dentista: false, viajaFuera: false, viaja: false }

export type Nivel = 'obligatorio' | 'recomendable' | 'valorar' | 'no'
export type Recomendacion = { k: string; nombre: string; nivel: Nivel; por: string; consejo: string; ficha?: string; enlace?: { texto: string; h: string } }

export const NIVELES: Record<Nivel, { t: string; c: string }> = {
  obligatorio: { t: 'Obligatorio', c: 'bg-[#B4552A] text-white' },
  recomendable: { t: 'Te conviene', c: 'bg-azul text-white' },
  valorar: { t: 'Valóralo', c: 'bg-melocoton/40 text-[#7a3f15]' },
  no: { t: 'No te hace falta', c: 'bg-[#e8e0d2] text-[#5f594d]' },
}

// Lo que cuesta un funeral según nuestros datos de funerarias, para comparar con el seguro de decesos
const FUNERAL = 'Un funeral completo con incineración ronda los 2.700 € en nuestros datos'

export function recomendar(p: Perfil): Recomendacion[] {
  const r: Recomendacion[] = []
  const add = (x: Recomendacion) => r.push(x)
  const mayor = (p.edad ?? 0) >= 60

  // Vehículos
  if (p.coche) add({ k: 'coche', nombre: 'Seguro de coche', nivel: 'obligatorio', ficha: 'seguros/coche',
    por: 'Todo coche que circule o esté aparcado en la calle tiene que tener al menos el seguro a terceros.',
    consejo: p.coche === 'nuevo'
      ? 'Con un coche de menos de 4-5 años, un todo riesgo con franquicia suele compensar. Pide precio cada año: renovar sin comparar sale de media más caro que contratar nuevo.'
      : 'Con un coche de más años, un terceros ampliado (con lunas, robo e incendio) suele ser lo razonable: el todo riesgo deja de compensar cuando el coche vale poco.' })
  if (p.moto) add({ k: 'moto', nombre: 'Seguro de moto', nivel: 'obligatorio', ficha: 'seguros/moto', por: 'Igual que el coche: el seguro a terceros es obligatorio.', consejo: 'El todo riesgo cuesta unas tres veces más. Si la moto es nueva y cara, valóralo; si no, terceros.' })
  if (p.patinete) add({ k: 'patinete', nombre: 'Seguro de patinete', nivel: 'obligatorio', ficha: 'seguros/patinete', por: 'Desde 2026 el patinete eléctrico tiene que estar registrado en la DGT y asegurado para circular.', consejo: 'Uno básico de responsabilidad civil ronda los 30 €. Mira antes si tu seguro de hogar ya cubre el patinete: algunos lo incluyen.' })

  // Vivienda
  if (p.vivienda === 'hipoteca') add({ k: 'hogar', nombre: 'Seguro de hogar', nivel: 'obligatorio', ficha: 'seguros/hogar',
    por: 'Con hipoteca, la ley obliga a asegurar el edificio contra incendios y daños. Pero solo eso: ni el contenido ni que sea con el banco.',
    consejo: 'Puedes contratarlo con la aseguradora que quieras y presentárselo al banco. Si te lo vendió el banco, compara al renovar: suele ser más caro.' })
  else if (p.vivienda === 'propia') add({ k: 'hogar', nombre: 'Seguro de hogar', nivel: 'recomendable', ficha: 'seguros/hogar',
    por: 'No es obligatorio sin hipoteca, pero un incendio, una fuga al vecino de abajo o un robo te pueden costar miles de euros.',
    consejo: 'No asegures de más: declara el valor real de la casa (sin el suelo) y de tus cosas. Pagar de más no te da más indemnización.' })
  else if (p.vivienda === 'alquiler') add({ k: 'inquilino', nombre: 'Seguro de inquilino', nivel: 'recomendable', ficha: 'seguros/inquilino',
    por: 'El edificio lo asegura el dueño, pero no tus cosas ni los daños que causes (si se te sale el agua y estropeas el piso de abajo, pagas tú).',
    consejo: 'Con asegurar tu contenido y la responsabilidad civil basta. Los hay por unos 100 € al año.' })
  else if (p.vivienda === 'familia') add({ k: 'hogar', nombre: 'Seguro de hogar', nivel: 'no', ficha: 'seguros/hogar', por: 'Si vives con tu familia, lo normal es que el seguro de la casa ya esté a su nombre.', consejo: 'Comprueba que ese seguro cubre también tu responsabilidad civil como persona de la casa.' })
  if (p.alquilaPiso) add({ k: 'impago_alquiler', nombre: 'Seguro de impago de alquiler', nivel: 'valorar', ficha: 'seguros/impago_alquiler',
    por: 'Si alquilas un piso, un inquilino que deja de pagar te puede costar muchos meses de renta y un juicio.',
    consejo: 'Cuesta entre el 3 % y el 5 % de la renta anual (con 1.000 € al mes, unos 360-600 €). Lo paga el propietario. Y no olvides tu seguro de hogar como propietario del piso.' })

  // Personas
  if (p.dependen || p.hijos || p.vivienda === 'hipoteca') add({ k: 'vida', nombre: 'Seguro de vida', nivel: 'recomendable', ficha: 'seguros/vida',
    por: p.vivienda === 'hipoteca' && !p.dependen && !p.hijos ? 'Con hipoteca, si te pasa algo la deuda sigue ahí. No es obligatorio, pero protege a quien herede la casa o firme contigo.' : 'Si alguien depende de tus ingresos, es lo que más protege a tu familia por menos dinero.',
    consejo: 'El de riesgo (solo fallecimiento) cuesta unos 40-110 € al año a los 40 años por 100.000 €. Con hipoteca no tiene que ser el del banco: si te lo exigen para bonificarte el interés, compara lo que te ahorras con lo que pagas de más.' })
  else add({ k: 'vida', nombre: 'Seguro de vida', nivel: 'no', ficha: 'seguros/vida', por: 'Si nadie depende de tus ingresos ni tienes hipoteca, no protege a nadie.', consejo: 'Revísalo cuando tengas hijos, pareja que dependa de ti o una hipoteca.' })

  if (p.saludEmpresa) add({ k: 'salud', nombre: 'Seguro de salud', nivel: 'no', ficha: 'seguros/salud', por: 'Ya lo tienes por tu empresa.', consejo: 'Mira si puedes incluir a tu familia a precio de colectivo: suele ser bastante más barato que contratarlo por tu cuenta.' })
  else add({ k: 'salud', nombre: 'Seguro de salud', nivel: 'valorar', ficha: 'seguros/salud',
    por: p.autonomo ? 'Como autónomo, una baja larga por esperar a un especialista te cuesta dinero; y la cuota es en parte deducible.' : p.hijos ? 'Con niños, las consultas al pediatra sin esperas es lo que más se usa.' : 'No es necesario: la sanidad pública cubre lo mismo. Se paga por no esperar.',
    consejo: mayor ? 'A partir de los 60 la cuota sube mucho y algunas aseguradoras no aceptan clientes nuevos a partir de cierta edad. Si lo quieres, mejor antes.' : 'Uno sin copago ronda los 46 € al mes; con copago, menos, pero pagas cada consulta. La aseguradora puede subirte la cuota cada año.' })

  add({ k: 'dental', nombre: 'Seguro dental', nivel: p.dentista || p.hijos ? 'valorar' : 'no', ficha: 'seguros/dental',
    por: p.dentista ? 'Si vas a necesitar tratamientos, puede compensarte: pagas menos por cada uno.' : p.hijos ? 'Algunos son gratis para menores de 14 años si el adulto está asegurado.' : 'Si solo vas a la revisión y la limpieza, pagarlas sueltas suele salir más barato que la cuota del año.',
    consejo: 'Haz la cuenta con los tratamientos que necesitas.', enlace: { texto: 'Calcular si me compensa', h: 'seguro-dental' } })

  // Mascotas
  if (p.perro) add({ k: 'perro_rc', nombre: 'Seguro de responsabilidad civil del perro', nivel: 'recomendable', ficha: 'seguros/perro_rc',
    por: 'La Ley de Bienestar Animal lo exige para todos los perros, pero a nivel estatal falta el reglamento que lo concreta. Mira si tu comunidad o tu ayuntamiento ya lo piden. Para perros potencialmente peligrosos es obligatorio desde 2002.',
    consejo: 'Antes de contratarlo, mira si tu seguro de hogar ya cubre a tu perro: muchos lo incluyen gratis. Si no, los hay desde unos 20-30 € al año.' })
  if (p.perro || p.gato) add({ k: 'mascota_salud', nombre: 'Seguro veterinario', nivel: 'valorar',
    por: 'Cubre parte del veterinario. Compensa sobre todo con animales jóvenes y razas con problemas de salud conocidos.',
    consejo: 'Compara la cuota con lo que gastas al año en el veterinario: una consulta ronda los 37 € y una esterilización, 160-210 € en nuestros datos.', enlace: { texto: 'Ver precios de veterinarios', h: 'veterinarios' } })

  // Familia mayor
  if (p.padresMayores || mayor) add({ k: 'decesos', nombre: 'Seguro de decesos', nivel: 'valorar', ficha: 'seguros/decesos',
    por: mayor ? 'Evita que tu familia tenga que adelantar el dinero del funeral.' : 'Si tus padres no lo tienen, el funeral lo pagaréis la familia.',
    consejo: `${FUNERAL}. Con prima natural la cuota sube cada año: a partir de cierta edad puedes acabar pagando más que el funeral. La alternativa es tener ese dinero ahorrado.`, enlace: { texto: 'Ver precios de funerarias', h: 'funerarias' } })
  else add({ k: 'decesos', nombre: 'Seguro de decesos', nivel: 'no', ficha: 'seguros/decesos', por: 'Joven y sin familiares a cargo, no es prioritario.', consejo: 'Si en tu casa ya hay uno familiar, mira si estás incluido.' })

  // Viajes
  if (p.viajaFuera) add({ k: 'viaje', nombre: 'Seguro de viaje', nivel: 'recomendable', ficha: 'seguros/viaje', por: 'Fuera de Europa la tarjeta sanitaria no te cubre, y un ingreso hospitalario puede costar decenas de miles de euros (en Estados Unidos, mucho más).', consejo: 'Contrata uno con un límite de gastos médicos alto. Mira antes si tu tarjeta de crédito ya incluye uno.' })
  else if (p.viaja) add({ k: 'viaje', nombre: 'Seguro de viaje', nivel: 'valorar', ficha: 'seguros/viaje', por: 'En Europa la tarjeta sanitaria europea te cubre la sanidad pública, pero no la repatriación ni la cancelación.', consejo: 'Pide la tarjeta sanitaria europea (es gratis). Para una semana, un seguro de viaje ronda los 20-50 €.' })

  if (p.autonomo) add({ k: 'accidentes', nombre: 'Seguro de baja laboral o accidentes', nivel: 'valorar', por: 'Como autónomo, la baja de la Seguridad Social cubre poco y tarda.', consejo: 'Uno de baja diaria te paga una cantidad por cada día que no puedes trabajar. Compara bien las carencias.' })

  const orden: Nivel[] = ['obligatorio', 'recomendable', 'valorar', 'no']
  return r.sort((a, b) => orden.indexOf(a.nivel) - orden.indexOf(b.nivel))
}

// Lectura del texto libre sin IA: palabras clave sencillas. La IA, si está disponible, lo afina.
export function leerTexto(t: string): Partial<Perfil> {
  const s = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const tiene = (re: RegExp) => re.test(s)
  const out: Partial<Perfil> = {}
  const e = s.match(/(\d{2})\s*anos/) ?? s.match(/tengo\s*(\d{2})/); if (e) out.edad = +e[1]
  if (tiene(/hipoteca/)) out.vivienda = 'hipoteca'
  else if (tiene(/(vivo|estoy|piso|casa) (de|en) alquiler|alquilado|de inquilino|pago alquiler/)) out.vivienda = 'alquiler'
  else if (tiene(/con mis padres|en casa de mis padres|con la familia/)) out.vivienda = 'familia'
  else if (tiene(/casa propia|piso propio|mi casa es mia|ya pagada|tengo (una )?casa|tengo (un )?piso/)) out.vivienda = 'propia'
  if (tiene(/(tengo|alquilo) (un )?piso alquilado|alquilo (un|mi) piso|soy casero|tengo inquilinos?/)) out.alquilaPiso = true
  if (tiene(/coche (nuevo|de este ano|del ano)|acabo de comprar(me)? (un )?coche/)) out.coche = 'nuevo'
  else if (tiene(/coche|auto\b|furgoneta/)) out.coche = 'viejo'
  if (tiene(/\bmoto\b|motocicleta|scooter/)) out.moto = true
  if (tiene(/patinete/)) out.patinete = true
  if (tiene(/perr[oa]s?\b/)) out.perro = true
  if (tiene(/gat[oa]s?\b/)) out.gato = true
  if (tiene(/hij[oa]s?|bebe|ninos?\b|ninas?\b/)) { out.hijos = true; out.dependen = true }
  if (tiene(/(mi )?(pareja|mujer|marido) no trabaja|dependen? de mi/)) out.dependen = true
  if (tiene(/mis padres|padre|madre|abuel/)) out.padresMayores = true
  if (tiene(/autonom[oa]|freelance|por mi cuenta/)) out.autonomo = true
  if (tiene(/seguro (medico|de salud) (de|por) (la )?empresa|me lo paga la empresa/)) out.saludEmpresa = true
  if (tiene(/dentista|ortodoncia|implante|muelas?|brackets/)) out.dentista = true
  if (tiene(/estados unidos|eeuu|asia|america|tailandia|japon|mexico|fuera de europa|viajo (mucho )?fuera/)) out.viajaFuera = true
  if (tiene(/viaj/)) out.viaja = true
  return out
}
