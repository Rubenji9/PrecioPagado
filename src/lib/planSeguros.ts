// «Tus seguros, según tu vida»: a partir de cómo vive alguien y de lo que ya paga, qué seguros le tocan por ley,
// cuáles le protegen de verdad, cuáles le sobran o se repiten y dónde está pagando de más.
// Reglas sencillas y explicables (cada recomendación dice por qué) y precios de mercado con su fuente (guia_seguros.json).
// Es información general: no vendemos seguros, no cobramos comisiones y nunca recomendamos una compañía concreta.
import GUIA from '@/data/guia_seguros.json'
import CAT from '@/data/aseguradoras.json'

export type Tipo = keyof typeof GUIA.tipos
export type FichaTipo = { nombre: string; corto: string; cubre: string; obligatorio: { cuando: string; fuentes: string[] } | null; fijate: string[]; ahorro: string[]; conQuien: string; trampas: string[]; preguntas: { p: string; r: string; f: string[] }[] }
export const TIPOS = GUIA.tipos as unknown as Record<Tipo, FichaTipo>
export const FUENTES_SEG = GUIA.fuentes as Record<string, { t: string; u: string }>
export const GENERALES = GUIA.generales as { p: string; r: string; f: string[] }[]
export const ACTUALIZADO = GUIA.actualizado
const T = GUIA.tablas

export type Convive = 'solo' | 'pareja' | 'familia' | 'monoparental' | 'padres' | 'compartido' | ''
export type Perfil = {
  edad: number | null
  convive: Convive
  hijos: number
  vivienda: 'hipoteca' | 'propia' | 'alquiler' | 'familia' | ''
  piso: boolean               // vive en un piso (edificio con comunidad)
  deuda: number | null        // lo que queda de hipoteca
  provincia: string           // código INE de 2 cifras
  trabajo: 'asalariado' | 'autonomo' | 'funcionario' | 'paro' | 'jubilado' | 'estudiante' | ''
  mutualista: boolean         // funcionario con MUFACE, ISFAS o MUGEJU
  dependen: boolean           // alguien depende de sus ingresos
  ingresos: number | null     // lo que aporta a casa al mes, en euros netos (aprox.)
  padresMayores: boolean
  coche: 'no' | 'nuevo' | 'medio' | 'viejo' | ''
  joven: boolean              // conductor joven o con carné reciente
  moto: boolean
  patinete: boolean
  perro: 'no' | 'si' | 'ppp'
  gato: boolean
  casero: boolean             // tiene un piso alquilado a otros
  renta: number | null        // renta mensual que cobra
  segunda: boolean
  saludEmpresa: boolean
  privada: 'no' | 'aveces' | 'mucho' | ''
  dentista: boolean           // espera tratamientos dentales
  viajes: 'no' | 'espana' | 'europa' | 'fuera' | ''
  riesgo: boolean             // deportes de riesgo (montaña, esquí, buceo…)
}
export const PERFIL_VACIO: Perfil = { edad: null, convive: '', hijos: 0, vivienda: '', piso: true, deuda: null, provincia: '', trabajo: '', mutualista: false, dependen: false, ingresos: null, padresMayores: false, coche: '', joven: false, moto: false, patinete: false, perro: 'no', gato: false, casero: false, renta: null, segunda: false, saludEmpresa: false, privada: '', dentista: false, viajes: '', riesgo: false }

export type Donde = 'banco' | 'aseguradora' | 'corredor' | 'empresa' | 'tarjeta' | 'nose'
export type Contratado = { id: string; k: Tipo | 'otro'; prima: number | null; donde: Donde; modalidad?: string; capital?: number | null; personas?: number | null; compania?: string; renovacion?: string; firma?: string }
export const DONDE: Record<Donde, string> = { banco: 'Con el banco', aseguradora: 'Directo con la aseguradora', corredor: 'Con un corredor o agente', empresa: 'Me lo da la empresa', tarjeta: 'Viene con una tarjeta o cuenta', nose: 'No lo sé' }
export const MODALIDADES: Partial<Record<Tipo, [string, string][]>> = {
  coche: [['terceros', 'A terceros'], ['ampliado', 'Terceros ampliado'], ['todo_riesgo_franquicia', 'Todo riesgo con franquicia'], ['todo_riesgo', 'Todo riesgo sin franquicia']],
  moto: [['terceros', 'A terceros'], ['todo_riesgo', 'Todo riesgo']],
  salud: [['copago', 'Con copago'], ['sin_copago', 'Sin copago']],
  vida: [['anual', 'Prima anual'], ['unica', 'Prima única (pagada de una vez)']],
}

export type Nivel = 'obligatorio' | 'imprescindible' | 'recomendable' | 'valorar' | 'sobra' | 'no'
export const NIVELES: Record<Nivel, { t: string; grupo: string; c: string }> = {
  obligatorio: { t: 'Obligatorio', grupo: 'Te lo exige la ley', c: 'bg-[#B4552A] text-white' },
  imprescindible: { t: 'Imprescindible', grupo: 'Lo que más te protege', c: 'bg-azul text-white' },
  recomendable: { t: 'Recomendable', grupo: 'Te conviene', c: 'bg-[#DCE6F5] text-azul' },
  valorar: { t: 'Valóralo', grupo: 'Puede compensarte', c: 'bg-[#F6E3D3] text-[#7a3f15]' },
  sobra: { t: 'Revísalo', grupo: 'Te sobra o se repite', c: 'bg-[#F8E1D6] text-[#8a3a1c]' },
  no: { t: 'No te hace falta', grupo: 'No lo necesitas ahora', c: 'bg-[#ECE5D8] text-[#5f594d]' },
}
export const ORDEN_NIVEL: Nivel[] = ['obligatorio', 'imprescindible', 'recomendable', 'valorar', 'sobra', 'no']

export type Rango = { lo: number; hi: number; unidad: string; texto: string; fuentes: string[] }
export type Item = {
  k: Tipo; nivel: Nivel; por: string[]; consejo: string[]
  rango: Rango | null          // lo normal para su perfil, al año
  tuyo: Contratado | null      // lo que ya tiene de este tipo
  veredicto: 'caro' | 'normal' | 'barato' | null
  ahorro: [number, number] | null
  capital?: number | null      // capital recomendado (vida)
  modalidad?: string           // modalidad recomendada (coche, moto, salud)
  enlace?: { texto: string; h: string }
  fuentes: string[]
}
export type Plan = { items: Item[]; pagas: number; razonable: [number, number]; ahorro: [number, number]; avisos: { t: string; f: string[] }[]; personas: number; sinPrecio: number }

const redondea = (x: number) => x >= 100 ? Math.round(x / 10) * 10 : Math.round(x)
const rango = (lo: number, hi: number, texto: string, fuentes: string[], unidad = 'al año'): Rango => ({ lo: redondea(lo), hi: redondea(hi), unidad, texto, fuentes })
const MADRID_VALENCIA = ['28', '03', '12', '46']

// Precio de vida por edad para 100.000 € (interpolando la tabla) y escalado al capital
function vidaPrecio(edad: number, capital: number): [number, number] {
  const t = T.vida_100k.edades as number[][], e = Math.max(25, Math.min(65, edad))
  let a = t[0], b = t[t.length - 1]
  for (let i = 0; i < t.length - 1; i++) if (e >= t[i][0] && e <= t[i + 1][0]) { a = t[i]; b = t[i + 1]; break }
  if (e < t[0][0]) { a = t[0]; b = t[0] } else if (e > t[t.length - 1][0]) { a = b = t[t.length - 1] }
  const k = a === b ? 0 : (e - a[0]) / (b[0] - a[0])
  const lo = a[1] + (b[1] - a[1]) * k, hi = a[2] + (b[2] - a[2]) * k, f = capital / 100000
  return [lo * f, hi * f]
}
// Capital de vida: lo que se debe más cinco años de lo que aporta a casa (si no lo sabemos, 100.000 €)
export function capitalVida(p: Perfil) {
  const deuda = p.vivienda === 'hipoteca' ? p.deuda ?? 0 : 0
  const anos = p.ingresos ? p.ingresos * 12 * 5 : 0
  const c = deuda + anos
  if (!c) return 100000
  return Math.max(50000, Math.min(600000, Math.round(c / 10000) * 10000))
}
export const personasDe = (p: Perfil) => 1 + (p.convive === 'pareja' || p.convive === 'familia' ? 1 : 0) + (p.convive === 'familia' || p.convive === 'monoparental' ? Math.max(0, p.hijos) : 0)
const eurs = (n: number) => `${Math.round(n).toLocaleString('es-ES')} €`

export function plan(p: Perfil, ct: Contratado[]): Plan {
  const items: Item[] = []
  const tiene = (k: Tipo) => ct.filter(c => c.k === k)
  const edad = p.edad ?? 40
  const personas = personasDe(p)
  const conHijos = (p.convive === 'familia' || p.convive === 'monoparental') && p.hijos > 0
  const dependen = p.dependen || conHijos
  const avisos: Plan['avisos'] = []
  const add = (x: Omit<Item, 'tuyo' | 'veredicto' | 'ahorro' | 'fuentes'> & { fuentes?: string[] }) => {
    const ya = tiene(x.k)[0] ?? null
    items.push({ ...x, tuyo: ya, veredicto: null, ahorro: null, fuentes: x.fuentes ?? [] })
  }

  // ---------- Vehículos ----------
  if (p.coche && p.coche !== 'no') {
    const mod = p.coche === 'nuevo' ? 'todo_riesgo_franquicia' : 'ampliado'
    const r = T.coche_ano[mod as 'ampliado' | 'todo_riesgo_franquicia'] as number[]
    add({ k: 'coche', nivel: 'obligatorio', modalidad: mod,
      por: ['Todo coche matriculado tiene que estar asegurado, como mínimo a terceros.', p.coche === 'nuevo' ? 'Con un coche de menos de 5 años, un todo riesgo con franquicia protege tu inversión sin pagar el precio de un todo riesgo completo.' : p.coche === 'medio' ? 'Con un coche de 5 a 10 años, lo razonable suele ser terceros ampliado (lunas, robo e incendio).' : 'Con un coche de más de 10 años, terceros ampliado o incluso terceros: el todo riesgo deja de compensar.'],
      consejo: p.joven ? ['Como conductor joven o novel pagarás bastante más que estos precios: compara aún más y valora añadir un conductor con experiencia como habitual solo si es verdad.'] : [],
      rango: rango(r[0], r[1], p.coche === 'nuevo' ? 'Todo riesgo con franquicia, póliza nueva' : 'Terceros ampliado, póliza nueva', T.coche_ano.fuentes) })
  }
  if (p.moto) add({ k: 'moto', nivel: 'obligatorio', modalidad: 'terceros', por: ['Toda moto matriculada tiene que estar asegurada, como mínimo a terceros.'], consejo: [], rango: rango(T.moto_ano.terceros[0], T.moto_ano.terceros[1], 'Moto a terceros, póliza nueva', T.moto_ano.fuentes) })
  if (p.patinete) add({ k: 'patinete', nivel: 'obligatorio', por: ['Desde enero de 2026, la Ley 5/2025 obliga a asegurar el patinete eléctrico para circular.'], consejo: [], rango: rango(T.patinete_ano.rango[0], T.patinete_ano.rango[1], 'Patinete eléctrico, responsabilidad civil', T.patinete_ano.fuentes), fuentes: ['patinete_dgt'] })

  // ---------- Vivienda ----------
  const hogarR = rango(T.hogar_ano.rango[0], T.hogar_ano.rango[1], 'Hogar de propietario, prima media según la ciudad', T.hogar_ano.fuentes)
  if (p.vivienda === 'hipoteca') add({ k: 'hogar', nivel: 'obligatorio', rango: hogarR, fuentes: ['bde_hipoteca'],
    por: ['Con hipoteca, el banco puede exigir que la casa esté asegurada contra daños.', 'Pero no que sea con él: tiene que aceptar la póliza de otra aseguradora con coberturas equivalentes.'],
    consejo: ['Asegura el continente por lo que costaría reconstruir la casa, no por su precio de venta.'] })
  else if (p.vivienda === 'propia') add({ k: 'hogar', nivel: 'imprescindible', rango: hogarR,
    por: ['No es obligatorio sin hipoteca, pero un incendio o una fuga que estropea el piso de abajo te pueden costar miles de euros.', 'Además, el Consorcio solo paga inundaciones y otras catástrofes si tienes un seguro en vigor.'],
    consejo: ['Declara el valor real de la casa y de tus cosas: si te quedas corto, te pagan en proporción.'], fuentes: ['consorcio', 'lcs30'] })
  else if (p.vivienda === 'alquiler') add({ k: 'inquilino', nivel: 'recomendable', rango: rango(T.inquilino_ano.rango[0], T.inquilino_ano.rango[1], 'Seguro de inquilino (contenido y responsabilidad civil)', T.inquilino_ano.fuentes),
    por: ['El edificio lo asegura el dueño, pero no tus cosas ni los daños que causes: si inundas al vecino, pagas tú.'], consejo: ['Con contenido y responsabilidad civil locativa basta.'] })
  else if (p.vivienda === 'familia') add({ k: 'hogar', nivel: 'no', rango: null, por: ['Si vives en casa de tu familia, lo normal es que el seguro esté a su nombre y su responsabilidad civil te cubra como conviviente.'], consejo: ['Pídeles que lo comprueben en la póliza.'] })
  if ((p.vivienda === 'hipoteca' || p.vivienda === 'propia') && p.piso && MADRID_VALENCIA.includes(p.provincia)) avisos.push({ t: 'En la Comunidad de Madrid y en la Comunidad Valenciana la comunidad de vecinos tiene que tener seguro (al menos incendio y responsabilidad civil). Lo paga la comunidad, no tú aparte: pregunta al administrador si está al día.', f: ['comunidad_ocu'] })
  if (p.segunda) add({ k: 'segunda_vivienda', nivel: 'recomendable', rango: hogarR, por: ['Una casa vacía buena parte del año acumula riesgos: agua, robo, y daños a los vecinos de los que respondes tú.'], consejo: ['Declara que no es tu vivienda habitual.'] })
  if (p.casero) {
    add({ k: 'hogar_alquilado', nivel: 'imprescindible', rango: hogarR, por: ['Como dueño respondes del edificio y de los daños que cause a otros: el seguro del inquilino no lo cubre.'], consejo: ['Que la póliza diga que está alquilado.'] })
    const ra = p.renta ? p.renta * 12 : null
    add({ k: 'impago_alquiler', nivel: 'valorar', fuentes: ['impago_ley'],
      rango: ra ? rango(ra * T.impago_pct.rango[0] / 100, ra * T.impago_pct.rango[1] / 100, `Entre el ${T.impago_pct.rango[0]} % y el ${T.impago_pct.rango[1]} % de ${eurs(ra)} de renta al año`, T.impago_pct.fuentes) : null,
      por: ['Un inquilino que deja de pagar te puede costar muchos meses de renta y un juicio.', 'Lo pagas tú como propietario: desde el Real Decreto-ley 29/2026 no se puede exigir al inquilino.'], consejo: [] })
  }

  // ---------- Personas ----------
  const cap = capitalVida(p)
  const [vlo, vhi] = vidaPrecio(edad, cap)
  const vidaR = rango(vlo, vhi, `Vida solo fallecimiento, ${eurs(cap)} de capital, a los ${edad} años`, T.vida_100k.fuentes)
  if (dependen) add({ k: 'vida', nivel: 'imprescindible', capital: cap, rango: vidaR, fuentes: ['vida_banco'],
    por: [conHijos ? `Tienes ${p.hijos === 1 ? 'un hijo' : `${p.hijos} hijos`}: si te pasa algo, el seguro de vida es lo que sostiene a tu familia.` : 'Alguien depende de tus ingresos: si te pasa algo, el seguro de vida es lo que le protege.', p.vivienda === 'hipoteca' ? 'Con hipoteca, además, evita que tu familia tenga que seguir pagándola.' : ''].filter(Boolean),
    consejo: ['Añade invalidez permanente absoluta: si quedas sin poder trabajar, también hace falta.'] })
  else if (p.vivienda === 'hipoteca') add({ k: 'vida', nivel: (p.convive === 'pareja' ? 'imprescindible' : 'recomendable'), capital: cap, rango: vidaR, fuentes: ['bde_hipoteca', 'vida_banco'],
    por: ['Con hipoteca, si te pasa algo la deuda sigue ahí.', 'No es obligatorio: el banco puede bonificarte el interés si lo contratas, pero no imponerlo ni obligarte a que sea el suyo.'], consejo: [] })
  else add({ k: 'vida', nivel: 'no', rango: null, por: ['Si nadie depende de tus ingresos y no tienes hipoteca, un seguro de vida no protege a nadie.'], consejo: ['Revísalo si llegan hijos, una pareja que dependa de ti o una hipoteca.'] })

  if (p.trabajo === 'autonomo') {
    const b = T.baja_autonomo_mes.rango
    add({ k: 'baja_autonomo', nivel: 'recomendable', rango: rango(b[0] * 12, b[1] * 12, '30 € por día de baja', T.baja_autonomo_mes.fuentes), fuentes: ['autonomo_it'],
      por: ['Como autónomo, de baja no cobras nada los tres primeros días, el 60 % de tu base del día 4 al 20 y el 75 % desde el 21: si cotizas por la base mínima, es poco.'], consejo: [] })
    add({ k: 'rc_profesional', nivel: 'valorar', rango: null, por: ['Si un error en tu trabajo puede causar daños a un cliente, te protege. Algunas profesiones lo exigen por ley o por su colegio.'], consejo: [] })
  }
  if (p.riesgo) add({ k: 'accidentes', nivel: 'valorar', rango: null, por: ['Con deportes de riesgo, revisa que tu seguro de vida no los excluya. Si estás federado, tu licencia incluye un seguro obligatorio de accidentes deportivos: mira qué cubre (a veces no la práctica por libre).'], consejo: [], fuentes: ['federado'] })

  // Salud
  const s60 = edad >= 55
  const sr = (p.privada === 'mucho' ? T.salud_mes.sin_copago : T.salud_mes.copago) as number[]
  const sr60 = (p.privada === 'mucho' ? T.salud_mes.sin_copago_60 : T.salud_mes.copago_60) as number[]
  const saludR = rango((s60 ? sr60[0] : sr[0]) * 12 * personas, (s60 ? sr60[1] : sr[1]) * 12 * personas, `${p.privada === 'mucho' ? 'Sin copago' : 'Con copago'}, ${personas === 1 ? 'una persona' : `${personas} personas`}${s60 ? ' (a partir de los 55 sube bastante)' : ''}`, T.salud_mes.fuentes)
  if (p.saludEmpresa) add({ k: 'salud', nivel: 'no', rango: null, por: ['Ya lo tienes por tu empresa.'], consejo: ['Pregunta si puedes incluir a tu familia a precio de grupo: suele salir más barato que una póliza aparte.'], fuentes: ['salud_empresa'] })
  else if (p.mutualista) add({ k: 'salud', nivel: 'no', rango: null, por: ['Como mutualista (MUFACE, ISFAS o MUGEJU) ya eliges tu asistencia sanitaria a través de tu mutualidad.'], consejo: ['Antes de pagar otro seguro, mira qué te da la opción que elegiste.'] })
  else if (p.privada === 'no') add({ k: 'salud', nivel: 'no', rango: saludR, por: ['Si te apañas con la sanidad pública, no es necesario.'], consejo: [] })
  else add({ k: 'salud', nivel: p.trabajo === 'autonomo' || p.privada === 'mucho' ? 'recomendable' : 'valorar', rango: saludR, modalidad: p.privada === 'mucho' ? 'sin_copago' : 'copago',
    por: [p.trabajo === 'autonomo' ? 'Como autónomo, esperar a un especialista te puede costar días de trabajo; y puedes deducir hasta 500 € al año por persona.' : conHijos ? 'Con niños, el pediatra y las urgencias sin esperas son la razón principal para tenerlo.' : 'Te ahorra esperas para especialistas y pruebas.', p.privada === 'aveces' ? 'Si lo usas poco, uno con copago te sale mucho más barato al mes.' : ''].filter(Boolean),
    consejo: s60 ? ['A partir de cierta edad algunas aseguradoras no aceptan clientes nuevos y las cuotas suben mucho: si lo quieres, mejor antes.'] : [], fuentes: p.trabajo === 'autonomo' ? ['salud_autonomo'] : [] })

  const dentalR = rango(T.dental_ano.rango[0] * personas, T.dental_ano.rango[1] * personas, `Seguro dental, ${personas === 1 ? 'una persona' : `${personas} personas`}`, T.dental_ano.fuentes)
  add({ k: 'dental', nivel: p.dentista ? 'valorar' : 'no', rango: dentalR, enlace: { texto: 'Calcular si me compensa', h: 'seguro-dental' },
    por: [p.dentista ? 'Si esperas tratamientos (empastes, endodoncia, ortodoncia), puede compensarte: pagas menos por cada uno.' : 'Si solo vas a la revisión y la limpieza, normalmente no compensa pagarlo todo el año.'], consejo: ['Muchos seguros de salud ya incluyen un dental básico.'] })

  // Decesos
  const dr = T.decesos_ano.rango
  if (p.padresMayores || edad >= 55) add({ k: 'decesos', nivel: 'valorar', rango: rango(dr[0], dr[1], 'Decesos, una persona', T.decesos_ano.fuentes), enlace: { texto: 'Ver lo que cuesta un funeral', h: 'funerarias' },
    por: [edad >= 55 ? 'Evita que tu familia tenga que adelantar el dinero del funeral y hacer los trámites.' : 'Si tus padres no lo tienen, el funeral lo paga la familia.', 'Ojo: mantenido toda la vida cuesta de media más que un funeral. La alternativa es tener ese dinero ahorrado.'], consejo: [] })
  else add({ k: 'decesos', nivel: 'no', rango: null, por: ['Joven y sin familiares mayores a cargo, no es prioritario.'], consejo: [] })

  // Mascotas
  const pr = T.perro_rc_ano.rango
  if (p.perro === 'ppp') add({ k: 'perro_rc', nivel: 'obligatorio', rango: rango(pr[0], pr[1] * 2, 'Responsabilidad civil para perro potencialmente peligroso', T.perro_rc_ano.fuentes), por: ['Para perros potencialmente peligrosos, el seguro de responsabilidad civil es obligatorio.'], consejo: ['El seguro de hogar no suele cubrir a estos perros: necesitas una póliza específica.'], fuentes: ['perro_2026'] })
  else if (p.perro === 'si') add({ k: 'perro_rc', nivel: 'recomendable', rango: rango(pr[0], pr[1], 'Responsabilidad civil del perro', T.perro_rc_ano.fuentes), fuentes: ['perro_ocu'],
    por: ['La Ley de Bienestar Animal lo exige a todos los perros, pero está en suspenso hasta que se apruebe su reglamento. Algunas comunidades ya lo piden.', 'Un mordisco o un atropello por culpa de tu perro te puede costar mucho dinero.'],
    consejo: [tiene('hogar').length || tiene('inquilino').length ? 'Mira antes tu seguro de hogar: muchos ya cubren la responsabilidad civil de las mascotas.' : 'Si contratas hogar, muchos incluyen la responsabilidad civil de las mascotas.'] })
  if (p.perro !== 'no' || p.gato) add({ k: 'mascota_salud', nivel: 'valorar', enlace: { texto: 'Ver precios de veterinarios', h: 'veterinarios' },
    rango: rango(T.mascota_salud_ano.accidentes, T.mascota_salud_ano.completo, 'Veterinario: solo accidentes o accidentes y enfermedad', T.mascota_salud_ano.fuentes),
    por: ['Cubre parte del veterinario. Compensa sobre todo con animales jóvenes o razas con problemas de salud conocidos.'], consejo: [] })

  // Viajes
  const vs = T.viaje_semana
  if (p.viajes === 'fuera') add({ k: 'viaje', nivel: 'imprescindible', rango: rango(vs.europa[0], vs.eeuu_mediana, 'Por persona y semana (Estados Unidos, la mediana)', vs.fuentes, 'por semana'), fuentes: ['viaje_ocu', 'repatriacion'],
    por: ['Fuera de Europa la tarjeta sanitaria no sirve: un ingreso o una repatriación pueden costar decenas de miles de euros.'], consejo: ['Mira si alguna de tus tarjetas de crédito ya lo incluye al pagar el viaje con ella, y con qué límites.'] })
  else if (p.viajes === 'europa') add({ k: 'viaje', nivel: 'recomendable', rango: rango(vs.europa[0], vs.europa[1], 'Por persona y semana en Europa', vs.fuentes, 'por semana'), fuentes: ['viaje_ocu'],
    por: ['En Europa la tarjeta sanitaria europea te da la sanidad pública, pero no la privada ni la repatriación.'], consejo: ['Pide la tarjeta sanitaria europea (es gratis) y complétala con un seguro de viaje barato.'] })

  // ---------- Lo que ya paga y no está en el plan, o se repite ----------
  for (const c of ct) {
    if (c.k === 'otro' || items.some(i => i.k === c.k)) continue
    const k = c.k as Tipo
    if (k === 'accidentes') add({ k, nivel: tiene('vida').length ? 'sobra' : 'valorar', rango: null, por: [tiene('vida').length ? 'Ya tienes seguro de vida: el de accidentes solo añade el caso del accidente, que la vida ya cubre.' : 'Solo paga si el problema es por accidente, no por enfermedad.'], consejo: [] })
    else if (k === 'movil') add({ k, nivel: 'sobra', rango: null, fuentes: ['garantia'], por: ['Los productos comprados desde 2022 ya tienen 3 años de garantía legal contra defectos: la garantía ampliada repite parte de eso.'], consejo: ['Si lo que te preocupa es el robo o la rotura, mira si tu hogar cubre los aparatos fuera de casa.'] })
    else if (k === 'proteccion_pagos') add({ k, nivel: 'valorar', rango: null, por: ['Revisa si era condición del préstamo. Si ya tienes vida y baja, puede solaparse.'], consejo: [] })
    else if (k === 'perro_rc' || k === 'mascota_salud') add({ k, nivel: 'sobra', rango: null, por: ['No nos has dicho que tengas perro o gato.'], consejo: [] })
    else if (k === 'impago_alquiler' || k === 'hogar_alquilado') add({ k, nivel: 'valorar', rango: null, por: ['No nos has dicho que alquiles un piso a otros.'], consejo: [] })
    else if (k === 'inquilino' && p.vivienda !== 'alquiler') add({ k, nivel: 'sobra', rango: null, por: ['No vives de alquiler: si eres propietario, lo que te toca es un seguro de hogar.'], consejo: [] })
    else if (k === 'hogar' && p.vivienda === 'alquiler') add({ k, nivel: 'valorar', rango: null, por: ['Vives de alquiler: con un seguro de inquilino (tus cosas y tu responsabilidad) basta, el edificio lo asegura el dueño.'], consejo: [] })
    else add({ k, nivel: 'valorar', rango: null, por: ['Lo tienes contratado, pero con lo que nos has contado no parece necesario: revisa qué te cubre.'], consejo: [] })
  }

  // ---------- Ajustes con lo que ya tiene: duplicados, veredicto de precio y ahorro ----------
  for (const it of items) {
    const mios = tiene(it.k)
    it.tuyo = mios[0] ?? null
    const c = it.tuyo
    if (it.k === 'salud' && p.saludEmpresa && mios.some(m => m.donde !== 'empresa')) { it.nivel = 'sobra'; it.por = ['Pagas un seguro de salud aparte y además tienes el de la empresa: uno de los dos sobra.'] }
    if (it.k === 'vida' && mios.length > 1) it.consejo.unshift(`Tienes ${mios.length} seguros de vida: suma sus capitales y mira si los necesitas todos.`)
    if (it.k === 'perro_rc' && c && (tiene('hogar').length || tiene('inquilino').length)) { it.nivel = it.nivel === 'obligatorio' ? 'obligatorio' : 'sobra'; if (it.nivel === 'sobra') it.por = ['Pagas el seguro del perro aparte y tienes seguro de hogar: muchos ya incluyen la responsabilidad civil de las mascotas. Comprueba tu póliza antes de renovar.'] }
    if (it.k === 'dental' && c && (tiene('salud').length || p.saludEmpresa)) it.consejo.unshift('Tu seguro de salud puede incluir ya un dental básico: compruébalo para no pagar dos veces.')
    if (it.k === 'coche' && c?.modalidad === 'todo_riesgo' && p.coche === 'viejo') { it.consejo.unshift('Pagas todo riesgo sin franquicia en un coche de más de 10 años: pasar a terceros ampliado suele ahorrar mucho.'); }
    if (it.k === 'vida' && c?.donde === 'banco') it.consejo.unshift('Lo tienes con el banco: de media, el seguro de vida del banco cuesta un 65 % más que el de una aseguradora por lo mismo.')
    if (it.k === 'vida' && c?.modalidad === 'unica') it.consejo.push('Lo pagaste a prima única: si cancelas la hipoteca o lo cambias, tienes derecho a que te devuelvan la parte no consumida.')
    if (it.k === 'hogar' && c?.donde === 'banco' && p.vivienda === 'hipoteca') it.consejo.unshift('Lo tienes con el banco: al vencimiento puedes llevarlo a otra aseguradora y el banco debe aceptarlo. Si te bonifican el interés por tenerlo con ellos, haz la cuenta.')
    if (it.k === 'decesos' && c && it.nivel === 'no') { it.nivel = 'valorar'; it.por = ['Lo tienes contratado aunque eres joven y sin mayores a cargo. Mantenido toda la vida cuesta de media unos 6.020 €, más que un funeral.'] }
    if (it.k === 'viaje' && c && (p.viajes === 'no' || p.viajes === 'espana')) { it.nivel = 'sobra'; it.por = ['Pagas un seguro de viaje y nos dices que no sales de España.'] }
    if (c && (it.nivel === 'no') && c.prima) it.nivel = 'sobra'

    // Precio: lo comparamos con lo normal para su perfil (año completo)
    const prima = c?.prima ?? null
    if (!prima) continue
    if (it.nivel === 'sobra') { it.ahorro = [prima, prima]; continue }
    const r = it.rango
    if (!r || r.unidad !== 'al año') continue
    if (it.k === 'vida' && c?.capital && c.capital > 0) { const [a, b] = vidaPrecio(edad, c.capital); r.lo = redondea(a); r.hi = redondea(b); r.texto = `Vida solo fallecimiento, ${eurs(c.capital)} de capital, a los ${edad} años` }
    if (it.k === 'salud' && c?.personas && c.personas > 0) { const f = c.personas / personas; r.lo = redondea(r.lo * f); r.hi = redondea(r.hi * f) }
    if (it.k === 'salud' && c?.modalidad) { const m = (c.modalidad === 'sin_copago' ? (s60 ? T.salud_mes.sin_copago_60 : T.salud_mes.sin_copago) : (s60 ? T.salud_mes.copago_60 : T.salud_mes.copago)) as number[]; const n = c.personas || personas; r.lo = redondea(m[0] * 12 * n); r.hi = redondea(m[1] * 12 * n) }
    if (it.k === 'coche' && c?.modalidad && c.modalidad !== 'todo_riesgo' && (T.coche_ano as Record<string, unknown>)[c.modalidad]) { const m = (T.coche_ano as unknown as Record<string, number[]>)[c.modalidad]; r.lo = m[0]; r.hi = m[1] }
    const margen = p.joven && it.k === 'coche' ? 2 : 1.15
    if (prima > r.hi * margen) { it.veredicto = 'caro'; it.ahorro = [Math.max(0, Math.round(prima - r.hi * margen)), Math.max(0, Math.round(prima - (r.lo + r.hi) / 2))] }
    else if (prima < r.lo * 0.85) it.veredicto = 'barato'
    else it.veredicto = 'normal'
  }

  for (const it of items) { it.fuentes = [...new Set([...(it.fuentes ?? []), ...(it.rango?.fuentes ?? []), ...((TIPOS[it.k].obligatorio?.fuentes) ?? [])])] }
  items.sort((a, b) => ORDEN_NIVEL.indexOf(a.nivel) - ORDEN_NIVEL.indexOf(b.nivel))

  const pagas = ct.reduce((s, c) => s + (c.prima ?? 0), 0)
  const utiles = items.filter(i => ['obligatorio', 'imprescindible', 'recomendable'].includes(i.nivel) && i.rango && i.rango.unidad === 'al año')
  const razonable: [number, number] = [utiles.reduce((s, i) => s + i.rango!.lo, 0), utiles.reduce((s, i) => s + i.rango!.hi, 0)]
  const ahorro: [number, number] = [items.reduce((s, i) => s + (i.ahorro?.[0] ?? 0), 0), items.reduce((s, i) => s + (i.ahorro?.[1] ?? 0), 0)]
  const sinPrecio = ct.filter(c => !c.prima).length
  return { items, pagas, razonable, ahorro, avisos, personas, sinPrecio }
}

// Preguntas típicas que tocan a esta persona: las de sus seguros y las generales
export function preguntasPara(pl: Plan) {
  const ks = pl.items.filter(i => i.nivel !== 'no').map(i => i.k)
  const de = ks.flatMap(k => TIPOS[k].preguntas.map(q => ({ ...q, k })))
  return [...de, ...GENERALES.map(q => ({ ...q, k: '' as const }))]
}

// Lectura rápida del texto libre, sin IA (la IA, si está, lo afina)
export function leerTexto(t: string): { perfil: Partial<Perfil>; contratados: Omit<Contratado, 'id'>[] } {
  const s = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const has = (re: RegExp) => re.test(s)
  const o: Partial<Perfil> = {}
  const e = s.match(/(\d{2})\s*anos/) ?? s.match(/tengo\s*(\d{2})\b/); if (e && +e[1] > 15 && +e[1] < 100) o.edad = +e[1]
  if (has(/hipoteca/)) o.vivienda = 'hipoteca'
  else if (has(/(vivo|estoy|piso|casa) (de|en) alquiler|alquilado|inquilin|pago (el )?alquiler/)) o.vivienda = 'alquiler'
  else if (has(/con mis padres|en casa de mis padres/)) o.vivienda = 'familia'
  else if (has(/casa propia|piso propio|ya pagad|en propiedad|(piso|casa) pagad/)) o.vivienda = 'propia'
  const dq = s.match(/(?:quedan?|debemos|debo|pendiente)[^.\d]{0,25}(\d{1,3}(?:\.\d{3})+|\d{4,7})\s*(?:€|euros)/); if (dq && o.vivienda === 'hipoteca') o.deuda = +dq[1].replace(/\./g, '')
  if (has(/chalet|adosado|casa de campo|unifamiliar/)) o.piso = false
  const h = s.match(/(\d|un|una|dos|tres|cuatro)\s+(hij|nin|crio|peque)/)
  if (h) { const n = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4 }[h[1] as 'un'] ?? +h[1]; o.hijos = n || 1 }
  else if (has(/hij[oa]s?|bebe|ninos?\b|ninas?\b/)) o.hijos = 1
  if (o.hijos) o.convive = has(/pareja|mujer|marido|esposa?|novi[oa]/) ? 'familia' : 'monoparental'
  else if (has(/pareja|mujer|marido|esposa?|novi[oa]/)) o.convive = 'pareja'
  else if (has(/vivo sol[oa]/)) o.convive = 'solo'
  else if (has(/con mis padres/)) o.convive = 'padres'
  else if (has(/comparto piso|piso compartido/)) o.convive = 'compartido'
  if (has(/no trabaja|dependen? de mi|depende de mi/)) o.dependen = true
  if (has(/autonom|freelance|por mi cuenta/)) o.trabajo = 'autonomo'
  else if (has(/funcionari/)) o.trabajo = 'funcionario'
  else if (has(/jubilad/)) o.trabajo = 'jubilado'
  else if (has(/estudiant/)) o.trabajo = 'estudiante'
  else if (has(/en paro|desemplead/)) o.trabajo = 'paro'
  else if (has(/trabajo en|empresa|nomina|asalariad/)) o.trabajo = 'asalariado'
  if (has(/muface|isfas|mugeju/)) o.mutualista = true
  const y = s.match(/coche (de|del) (20\d\d|19\d\d)/)
  if (y) { const a = new Date().getFullYear() - +y[2]; o.coche = a < 5 ? 'nuevo' : a <= 10 ? 'medio' : 'viejo' }
  else if (has(/coche nuevo|acabo de comprar(me)? (un )?coche/)) o.coche = 'nuevo'
  else if (has(/coche viejo|coche antiguo/)) o.coche = 'viejo'
  else if (has(/\bcoche\b|furgoneta/)) o.coche = 'medio'
  if (has(/\bmoto\b|motocicleta|scooter/)) o.moto = true
  if (has(/patinete/)) o.patinete = true
  if (has(/potencialmente peligros|pitbull|rottweiler|\bppp\b/)) o.perro = 'ppp'; else if (has(/perr[oa]s?\b/)) o.perro = 'si'
  if (has(/gat[oa]s?\b/)) o.gato = true
  if (has(/mis padres (son )?mayores|padres mayores|madre mayor|padre mayor/)) o.padresMayores = true
  if (has(/(tengo|alquilo) (un )?piso alquilado|alquilo (un|mi) piso|soy casero|tengo inquilinos?/)) o.casero = true
  if (has(/segunda (casa|vivienda)|casa (del pueblo|de la playa)|apartamento en la playa/)) o.segunda = true
  if (has(/seguro (medico|de salud) (de|por) (la )?empresa|me lo paga la empresa/)) o.saludEmpresa = true
  if (has(/dentista|ortodoncia|implante|empaste/)) o.dentista = true
  if (has(/estados unidos|eeuu|asia|america|tailandia|japon|mexico|fuera de europa/)) o.viajes = 'fuera'
  else if (has(/europa|francia|italia|portugal|londres|paris|roma/)) o.viajes = 'europa'
  if (has(/escalad|alpinism|esqui|buce|paracaid|montana/)) o.riesgo = true
  // Lo que ya paga: «480 € de hogar», «el de vida, 390 € al año», «65 € al mes de seguro médico»
  const CLAVES: [RegExp, Tipo][] = [[/hogar|casa/, 'hogar'], [/coche/, 'coche'], [/\bmoto\b/, 'moto'], [/vida/, 'vida'], [/salud|medico/, 'salud'], [/dental|dentista/, 'dental'], [/decesos/, 'decesos'], [/perro|mascota/, 'perro_rc'], [/viaje/, 'viaje'], [/inquilin/, 'inquilino'], [/accidente/, 'accidentes']]
  const ct: Omit<Contratado, 'id'>[] = []
  for (const trozo of s.split(/[.;]|,(?=\s*(?:y\s+)?(?:el|la|pago|pagamos|tengo|tenemos|\d))|\sy\s(?=el|la|pago|pagamos|\d)/)) {
    const m = trozo.match(/(\d{1,3}(?:\.\d{3})*|\d+)(?:,\d+)?\s*(?:€|euros)(\s*(?:al|cada)\s*mes|\s*mensuales)?/)
    if (!m || !/segur|pag|hogar|vida|coche|salud|medico|dental|decesos/.test(trozo)) continue
    const k = CLAVES.find(([re]) => re.test(trozo.replace(/hipoteca/g, '')))?.[1] ?? (/vida/.test(trozo) ? 'vida' : null)
    if (!k || ct.some(c => c.k === k)) continue
    const v = +m[1].replace(/\./g, '') * (m[2] ? 12 : 1)
    if (v > 0 && v < 20000) ct.push({ k, prima: v, donde: /banco|caja/.test(trozo) ? 'banco' : /empresa/.test(trozo) ? 'empresa' : /corredor|agente/.test(trozo) ? 'corredor' : 'nose' })
  }
  return { perfil: o, contratados: ct }
}

// ---------- Compañías: lo que publican y cómo se llaman ----------
export type Oferta = { k: Tipo; compania: string; producto: string; precio: number; unidad: 'año' | 'mes' | 'semana'; perfil: string; destaca: string | null; fuente: string; u: string; fecha: string }
export const OFERTAS = CAT.ofertas as Oferta[]
export const NOTA_OFERTAS = CAT.nota
export const COMPANIAS = Object.keys(CAT.companias).sort((a, b) => a.localeCompare(b, 'es'))
export const anualDe = (o: Oferta) => o.unidad === 'mes' ? Math.round(o.precio * 12) : o.precio
export const ofertasDe = (k: Tipo) => OFERTAS.filter(o => o.k === k).sort((a, b) => anualDe(a) - anualDe(b))
const sinT = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
const ALIAS = Object.entries(CAT.companias as Record<string, string[]>).flatMap(([c, as]) => [[sinT(c), c], ...as.map(a => [sinT(a), c])]).sort((a, b) => b[0].length - a[0].length)
// Nombre oficial de una compañía a partir de lo que escribe la persona ('' si no la conocemos)
export function normCompania(t?: string) { const x = ` ${sinT(t || '')} `; return x.trim().length < 2 ? '' : ALIAS.find(([a]) => x.includes(` ${a} `))?.[1] ?? '' }
