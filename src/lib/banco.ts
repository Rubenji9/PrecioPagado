// Aparcado hasta el lanzamiento: la página /banco lleva a «Lo que viene» para que la gente vote si lo quiere.
export const BANCO_ACTIVO = false

// "¿Cuánto te cobra tu banco?": la persona sube el Estado de comisiones que el banco le manda cada enero
// (o apunta lo que le cobran) y le decimos qué parte se puede ahorrar, cómo quitarla en su banco
// y qué cuentas sin comisiones encajan con su situación.
// Condiciones revisadas en diciembre de 2026 (HelpMyCash, Kelisto, elEconomista, sincomisiones.org,
// webs de los bancos y Banco de España). Cambian a menudo: se muestran siempre con la fecha.

export const REVISADO = 'diciembre de 2026'

// ---------- Lo que se lee del documento ----------
export type TipoComision = 'mantenimiento' | 'administracion' | 'tarjeta_debito' | 'tarjeta_credito' | 'transferencias' | 'cajeros' | 'descubierto' | 'reclamacion' | 'cheques' | 'correo' | 'otros'
export type Comision = { concepto: string; tipo: TipoComision; veces?: number | null; total: number }
export type Cuenta = { id: string; banco: string; cuenta: string; anio: number | null; comisiones: Comision[]; interesDescubierto: number; deDocumento: boolean }

export const TIPOS: Record<TipoComision, { t: string; evitable: 'si' | 'casi' | 'revisa' | 'no'; consejo: string }> = {
  mantenimiento: { t: 'Mantenimiento de la cuenta', evitable: 'si', consejo: 'Hay muchas cuentas que no cobran mantenimiento, con o sin nómina. Es la comisión más fácil de quitar.' },
  administracion: { t: 'Administración (por apunte)', evitable: 'si', consejo: 'Las cuentas sin comisiones tampoco cobran por cada movimiento.' },
  tarjeta_debito: { t: 'Tarjeta de débito', evitable: 'si', consejo: 'Casi todas las cuentas sin comisiones incluyen una tarjeta de débito gratis.' },
  tarjeta_credito: { t: 'Tarjeta de crédito', evitable: 'casi', consejo: 'Si apenas la usas, date de baja. Si la necesitas, varias cuentas la dan sin cuota.' },
  transferencias: { t: 'Transferencias', evitable: 'si', consejo: 'Por la app o la web suelen ser gratis. Lo que se cobra son las hechas en oficina o las urgentes.' },
  cajeros: { t: 'Sacar dinero del cajero', evitable: 'casi', consejo: 'Saca en cajeros de tu banco o de su red. En otros bancos se cobra, normalmente entre 2 y 3 € por retirada.' },
  descubierto: { t: 'Números rojos (descubierto)', evitable: 'casi', consejo: 'Se paga por quedarte en negativo. Activa avisos de saldo bajo en la app y deja un pequeño colchón.' },
  reclamacion: { t: 'Reclamación por números rojos o impagos', evitable: 'revisa', consejo: 'Según el Banco de España, solo puede cobrarse si el banco hizo una gestión real para reclamarte, no de forma automática, y no puede repetirse por el mismo descubierto. Si no es así, reclámala.' },
  cheques: { t: 'Cheques', evitable: 'no', consejo: 'Depende de cada operación. Si te los cobran a menudo, pregunta otras formas de pago.' },
  correo: { t: 'Gastos de correo', evitable: 'si', consejo: 'Pide recibir las comunicaciones por la banca online y desaparecen.' },
  otros: { t: 'Otras comisiones', evitable: 'no', consejo: 'Mira el concepto en el documento: si no sabes qué es, pregúntalo por escrito al banco.' },
}

// Documento del banco subido por "Subir": /banco lo recoge al abrirse
export const pendienteBanco: { cuenta: Cuenta | null } = { cuenta: null }
export function cuentaDeLectura(l: { banco: string; cuenta: string; anio: number | null; comisiones: { concepto: string; tipo: string; veces: number | null; total: number }[]; interes_descubierto: number }): Cuenta {
  return { id: String(Date.now()), banco: l.banco || 'Tu banco', cuenta: l.cuenta, anio: l.anio, deDocumento: true, interesDescubierto: l.interes_descubierto,
    comisiones: l.comisiones.map(x => ({ ...x, tipo: (x.tipo in TIPOS ? x.tipo : 'otros') as TipoComision })) }
}

export const totalDe = (c: Cuenta) => Math.round(c.comisiones.reduce((s, x) => s + (x.total || 0), 0) * 100) / 100

// ---------- Lo que nos cuenta la persona ----------
export type PerfilBanco = { ingresos: number | null; pension: boolean; edad: number | null; oficina: boolean; efectivo: boolean }
export const PERFIL_BANCO: PerfilBanco = { ingresos: null, pension: false, edad: null, oficina: false, efectivo: false }
export const INGRESOS: [number, string][] = [[0, 'No tengo nómina ni pensión'], [300, 'Menos de 600 €'], [600, 'De 600 a 800 €'], [800, 'De 800 a 1.000 €'], [1000, 'De 1.000 a 1.200 €'], [1200, 'Más de 1.200 €']]

// ---------- Los bancos grandes: lo que cobran y cómo quitarlo ----------
export type Banco = { k: string; nombre: string; patron: RegExp; web: string; oficinas: boolean
  cuenta?: string; cobra?: string; anual?: number; gratisSi?: string; umbral?: { nomina: number; pension: number }; online?: string }

export const BANCOS: Banco[] = [
  { k: 'santander', nombre: 'Banco Santander', patron: /santander/i, web: 'https://www.bancosantander.es', oficinas: true,
    cuenta: 'Cuenta Santander', cobra: 'hasta 20 € al mes', anual: 240,
    gratisSi: 'Baja a 0 € si domicilias nómina o paro de al menos 600 € al mes (o pensión de 300 €) y cumples el resto de condiciones de vinculación (recibos, tarjeta o productos). Si solo cumples una parte, se queda en 10 € al mes.',
    umbral: { nomina: 600, pension: 300 }, online: 'Cuenta Online Santander: sin comisiones ni nómina, con tarjeta de débito gratis. Solo se abre por internet y es para nuevos clientes.' },
  { k: 'caixabank', nombre: 'CaixaBank', patron: /caixa|la caixa|bankia/i, web: 'https://www.caixabank.es', oficinas: true,
    cuenta: 'Programa Día a Día', cobra: 'hasta 60 € al trimestre', anual: 240,
    gratisSi: '0 € si domicilias nómina de al menos 600 € al mes (o pensión de 300 €) y además cumples un requisito extra (recibos o compras con tarjeta cada trimestre). Con solo la nómina pagas 15 € al trimestre. Si todos los titulares tienen menos de 26 años, es gratis.',
    umbral: { nomina: 600, pension: 300 }, online: 'Cuenta Online Sin Comisiones: sin requisitos y con tarjeta de débito gratis. Es para nuevos clientes.' },
  { k: 'bbva', nombre: 'BBVA', patron: /bbva|bilbao vizcaya/i, web: 'https://www.bbva.es', oficinas: true,
    cuenta: 'Cuenta Nómina Va Contigo o Cuenta Elección', cobra: '40 € al trimestre', anual: 160,
    gratisSi: 'En la Cuenta Va Contigo, 0 € si domicilias nómina de al menos 800 € (o pensión o paro de 300 €), o recibes 2.500 € al trimestre desde otro banco. En la Cuenta Elección: 0 € con un ingreso, un pago y un producto; 15 € al trimestre con solo ingreso y pago.',
    umbral: { nomina: 800, pension: 300 }, online: 'Cuenta Online Sin Comisiones: sin nómina y con tarjeta Aqua de débito gratis. Es para nuevos clientes y se abre por internet.' },
  { k: 'sabadell', nombre: 'Banco Sabadell', patron: /sabadell/i, web: 'https://www.bancsabadell.com', oficinas: true,
    cuenta: 'Cuenta Sabadell', cobra: 'hasta 60 € al trimestre', anual: 240,
    gratisSi: 'Para no pagar pide una vinculación alta (fondos, plan de pensiones, seguros…). Si no la tienes, sale más a cuenta su Cuenta Online.',
    online: 'Cuenta Online: sin comisiones ni condiciones, con tarjetas de débito y crédito gratis para dos titulares. Para nuevos clientes, por internet.' },
  { k: 'ing', nombre: 'ING', patron: /\bing\b|ing direct/i, web: 'https://www.ing.es', oficinas: false,
    cuenta: 'Cuenta Nómina (Plan ING Go)', cobra: '3 € al mes', anual: 36,
    gratisSi: '0 € si tienes menos de 28 años o domicilias nómina, pensión o ingresos de al menos 700 € al mes.',
    umbral: { nomina: 700, pension: 700 } },
  { k: 'kutxabank', nombre: 'Kutxabank', patron: /kutxa/i, web: 'https://portal.kutxabank.es', oficinas: true,
    cuenta: 'Cuenta de ahorro', cobra: '35 € al trimestre', anual: 140,
    gratisSi: 'Se quita cumpliendo sus requisitos de vinculación. Pregunta en tu oficina cuáles te faltan.',
    online: 'Cuenta Remunerada: sin comisiones y sin nómina, abriéndola desde la app como nuevo cliente digital.' },
  { k: 'unicaja', nombre: 'Unicaja', patron: /unicaja|liberbank/i, web: 'https://www.unicajabanco.es', oficinas: true, online: 'Cuenta Online: sin comisiones ni condiciones, con tarjeta de débito sin coste. Para nuevos clientes.' },
  { k: 'bankinter', nombre: 'Bankinter', patron: /bankinter/i, web: 'https://www.bankinter.com', oficinas: true, online: 'Cuenta Digital: sin comisiones y sin nómina, con tarjeta de débito gratis. Para nuevos clientes.' },
  { k: 'abanca', nombre: 'Abanca', patron: /abanca/i, web: 'https://www.abanca.com', oficinas: true, online: 'Cuenta Online: 0 € de mantenimiento y transferencias online gratis. Para nuevos clientes, 100 % por internet.' },
  { k: 'ibercaja', nombre: 'Ibercaja', patron: /ibercaja/i, web: 'https://www.ibercaja.es', oficinas: true, online: 'Cuenta Vamos: sin comisiones y con tarjeta gratis si domicilias nómina de al menos 600 €.' },
  { k: 'openbank', nombre: 'Openbank', patron: /openbank/i, web: 'https://www.openbank.es', oficinas: false },
  { k: 'cajamar', nombre: 'Cajamar', patron: /cajamar/i, web: 'https://www.cajamar.es', oficinas: true },
  { k: 'rural', nombre: 'Caja Rural', patron: /caja rural|ruralvía|ruralvia/i, web: 'https://www.ruralvia.com', oficinas: true },
  { k: 'otro', nombre: 'Otro banco', patron: /^$/, web: '', oficinas: true },
]
export const bancoDe = (nombre: string) => BANCOS.find(b => b.k !== 'otro' && b.patron.test(nombre)) ?? BANCOS[BANCOS.length - 1]

// ---------- Cuentas sin comisiones ----------
// ok(p): ¿la puede abrir esta persona sin cumplir nada que no tenga? (la oficina es preferencia, no requisito)
export type Alternativa = { k: string; banco: string; cuenta: string; web: string; oficinas: boolean; nuevo: boolean
  requisitos: string; incluye: string; ok: (p: PerfilBanco) => boolean; facil: number }

const ingresosMin = (min: number, pension = min) => (p: PerfilBanco) => (p.ingresos ?? 0) >= min || (p.pension && (p.ingresos ?? 0) >= pension)
const siempre = () => true

export const ALTERNATIVAS: Alternativa[] = [
  { k: 'bbva', banco: 'BBVA', cuenta: 'Cuenta Online Sin Comisiones', web: 'https://www.bbva.es', oficinas: true, nuevo: true, requisitos: 'Ninguno. Nuevo cliente y apertura por internet.', incluye: 'Tarjeta de débito gratis para dos titulares. Sin comisión en sus 4.500 cajeros. Transferencias inmediatas y Bizum gratis.', ok: siempre, facil: 0 },
  { k: 'santander', banco: 'Banco Santander', cuenta: 'Cuenta Online', web: 'https://www.bancosantander.es', oficinas: true, nuevo: true, requisitos: 'Ninguno. Nuevo cliente y apertura por internet.', incluye: 'Tarjeta de débito gratis. Transferencias online en euros gratis (las urgentes no).', ok: siempre, facil: 0 },
  { k: 'caixabank', banco: 'CaixaBank', cuenta: 'Cuenta Online Sin Comisiones', web: 'https://www.caixabank.es', oficinas: true, nuevo: true, requisitos: 'Ninguno. Nuevo cliente.', incluye: 'Tarjeta de débito sin emisión ni mantenimiento. Red de más de 11.000 cajeros.', ok: siempre, facil: 0 },
  { k: 'sabadell', banco: 'Banco Sabadell', cuenta: 'Cuenta Online', web: 'https://www.bancsabadell.com', oficinas: true, nuevo: true, requisitos: 'Ninguno. Nuevo cliente y apertura por internet.', incluye: 'Tarjetas de débito y crédito gratis para dos titulares. Transferencias inmediatas online gratis.', ok: siempre, facil: 0 },
  { k: 'unicaja', banco: 'Unicaja', cuenta: 'Cuenta Online', web: 'https://www.unicajabanco.es', oficinas: true, nuevo: true, requisitos: 'Ninguno. Nuevo cliente.', incluye: 'Tarjeta de débito sin coste. Más de 14.000 cajeros para sacar gratis.', ok: siempre, facil: 0 },
  { k: 'kutxabank', banco: 'Kutxabank', cuenta: 'Cuenta Remunerada', web: 'https://portal.kutxabank.es', oficinas: true, nuevo: true, requisitos: 'Ninguno. Nuevo cliente, apertura desde la app.', incluye: 'Tarjeta de débito sin emisión ni mantenimiento.', ok: siempre, facil: 0 },
  { k: 'bankinter', banco: 'Bankinter', cuenta: 'Cuenta Digital', web: 'https://www.bankinter.com', oficinas: true, nuevo: true, requisitos: 'Ninguno. Nuevo cliente.', incluye: 'Tarjeta de débito gratis y tarjetas virtuales.', ok: siempre, facil: 0 },
  { k: 'abanca', banco: 'Abanca', cuenta: 'Cuenta Online', web: 'https://www.abanca.com', oficinas: true, nuevo: true, requisitos: 'Ninguno. Nuevo cliente, 100 % online.', incluye: 'Tarjetas de débito y crédito gratis el primer año. Sacar gratis en la red Abanca y asociados.', ok: siempre, facil: 0 },
  { k: 'ing', banco: 'ING', cuenta: 'Plan ING Go Nómina', web: 'https://www.ing.es', oficinas: false, nuevo: true, requisitos: 'Menos de 28 años, o nómina, pensión o ingresos de al menos 700 € al mes. Si no, 3 € al mes.', incluye: 'Tarjetas de débito y crédito gratis. Sin comisión en cajeros ING.', ok: p => (p.edad != null && p.edad < 28) || ingresosMin(700)(p), facil: 1 },
  { k: 'ibercaja', banco: 'Ibercaja', cuenta: 'Cuenta Vamos', web: 'https://www.ibercaja.es', oficinas: true, nuevo: true, requisitos: 'Domiciliar nómina de al menos 600 € al mes.', incluye: 'Sin comisiones y con tarjeta gratis.', ok: ingresosMin(600, 9e9), facil: 1 },
  { k: 'pibank', banco: 'Pibank', cuenta: 'Cuenta Nómina', web: 'https://www.pibank.es', oficinas: false, nuevo: true, requisitos: 'Nómina, pensión o ingreso recurrente de al menos 1.000 € al mes.', incluye: 'Cero comisiones y sacar dinero gratis en cualquier cajero.', ok: ingresosMin(1000), facil: 1 },
  { k: 'openbank', banco: 'Openbank', cuenta: 'Cuenta Remunerada', web: 'https://www.openbank.es', oficinas: false, nuevo: true, requisitos: 'Nuevo cliente y activar Bizum.', incluye: 'Sin apertura, mantenimiento ni cancelación. Tarjeta de débito gratis para el primer titular.', ok: siempre, facil: 0 },
  { k: 'imagin', banco: 'imagin', cuenta: 'Cuenta imagin', web: 'https://www.imagin.com', oficinas: false, nuevo: false, requisitos: 'Ninguno.', incluye: 'Tarjeta gratis, transferencias inmediatas y Bizum gratis.', ok: siempre, facil: 0 },
  { k: 'trade', banco: 'Trade Republic', cuenta: 'Cuenta', web: 'https://traderepublic.com', oficinas: false, nuevo: false, requisitos: 'Ninguno.', incluye: 'Tarjeta de débito gratis que devuelve el 1 % de los pagos.', ok: siempre, facil: 0 },
  { k: 'n26', banco: 'N26', cuenta: 'Cuenta N26', web: 'https://n26.com', oficinas: false, nuevo: false, requisitos: 'Ninguno.', incluye: 'Tarjeta virtual gratis (la física cuesta 10 €). 2 retiradas gratis al mes en la zona euro.', ok: siempre, facil: 0 },
  { k: 'revolut', banco: 'Revolut', cuenta: 'Cuenta Estándar', web: 'https://www.revolut.com', oficinas: false, nuevo: false, requisitos: 'Ninguno.', incluye: 'Tarjeta gratis (pagas el envío). Bizum y transferencias internacionales baratas.', ok: siempre, facil: 0 },
]

// Elige las cuentas que puede abrir, poniendo primero la de su propio banco (para preguntar si le cambian)
// y, si necesita oficina, las que la tienen. Sin ranking de "la mejor": todas cuestan 0 € en mantenimiento.
export function alternativas(p: PerfilBanco, bancoActual: string) {
  const xs = ALTERNATIVAS.filter(a => a.ok(p) && (!p.oficina || a.oficinas))
  return xs.sort((a, b) => Number(b.k === bancoActual) - Number(a.k === bancoActual) || Number(b.oficinas && p.efectivo) - Number(a.oficinas && p.efectivo) || a.facil - b.facil)
}

// ---------- El análisis ----------
export type Analisis = { total: number; evitable: number; revisar: Comision[]; porTipo: { tipo: TipoComision; total: number; conceptos: string[] }[]
  mantenimiento: number; banco: Banco; deberiaSerGratis: string | null; pagoBasica: boolean }

export function analizar(cuentas: Cuenta[], p: PerfilBanco): Analisis | null {
  if (!cuentas.length) return null
  const todas = cuentas.flatMap(c => c.comisiones.filter(x => x.total > 0))
  const mapa = new Map<TipoComision, { total: number; conceptos: string[] }>()
  for (const x of todas) { const v = mapa.get(x.tipo) ?? { total: 0, conceptos: [] }; v.total += x.total; if (!v.conceptos.includes(x.concepto)) v.conceptos.push(x.concepto); mapa.set(x.tipo, v) }
  const porTipo = [...mapa].map(([tipo, v]) => ({ tipo, total: Math.round(v.total * 100) / 100, conceptos: v.conceptos })).sort((a, b) => b.total - a.total)
  const total = Math.round(porTipo.reduce((s, x) => s + x.total, 0) * 100) / 100
  // Ahorro: lo que es fácil de quitar entero, más la mitad de lo que depende de cómo uses la cuenta
  const evitable = Math.round(porTipo.reduce((s, x) => s + (TIPOS[x.tipo].evitable === 'si' ? x.total : TIPOS[x.tipo].evitable === 'casi' ? x.total * 0.5 : 0), 0))
  const revisar = todas.filter(x => x.tipo === 'reclamacion')
  const mantenimiento = (mapa.get('mantenimiento')?.total ?? 0) + (mapa.get('administracion')?.total ?? 0)
  // Banco principal: el que más le cobra
  const principal = [...cuentas].sort((a, b) => totalDe(b) - totalDe(a))[0]
  const banco = bancoDe(principal.banco)
  // ¿Con sus ingresos ya debería pagar menos en su propio banco?
  let deberiaSerGratis: string | null = null
  if (mantenimiento > 0 && banco.umbral && p.ingresos != null) {
    const u = banco.umbral, ing = p.ingresos
    const cumple = ing >= u.nomina || (p.pension && ing >= u.pension) || (banco.k === 'ing' && p.edad != null && p.edad < 28)
    if (cumple) deberiaSerGratis = `Con tus ingresos cumples el requisito principal de ${banco.nombre}. Si te siguen cobrando mantenimiento, comprueba que la nómina o la pensión está domiciliada en esta misma cuenta y pregunta qué condición te falta.`
  }
  const pagoBasica = p.ingresos != null && p.ingresos < 600 && !p.pension
  return { total, evitable, revisar, porTipo, mantenimiento, banco, deberiaSerGratis, pagoBasica }
}

// ---------- Ejemplo para probar sin documento ----------
export const EJEMPLO: Cuenta = { id: 'ejemplo', banco: 'CaixaBank', cuenta: 'Cuenta corriente', anio: 2025, deDocumento: false, interesDescubierto: 4.12, comisiones: [
  { concepto: 'Cuota Día a Día (mantenimiento)', tipo: 'mantenimiento', veces: 4, total: 240 },
  { concepto: 'Tarjeta de débito', tipo: 'tarjeta_debito', veces: 1, total: 36 },
  { concepto: 'Reclamación de posiciones deudoras', tipo: 'reclamacion', veces: 2, total: 70 },
  { concepto: 'Transferencias en oficina', tipo: 'transferencias', veces: 2, total: 7.9 },
] }

// Lo que se puede apuntar a mano, en el orden en que suele aparecer en el documento
export const MANUAL: { tipo: TipoComision; t: string; ayuda: string; periodo?: boolean }[] = [
  { tipo: 'mantenimiento', t: 'Mantenimiento de la cuenta', ayuda: 'La cuota fija: cuota Día a Día, comisión de mantenimiento…', periodo: true },
  { tipo: 'tarjeta_debito', t: 'Tarjeta de débito', ayuda: 'Cuota anual o de emisión' },
  { tipo: 'tarjeta_credito', t: 'Tarjeta de crédito', ayuda: 'Cuota anual, sin contar intereses' },
  { tipo: 'transferencias', t: 'Transferencias', ayuda: 'Las hechas en oficina o urgentes' },
  { tipo: 'cajeros', t: 'Cajeros', ayuda: 'Retiradas en cajeros de otros bancos' },
  { tipo: 'reclamacion', t: 'Reclamación por números rojos', ayuda: 'Reclamación de posiciones deudoras, gastos por impago…' },
  { tipo: 'descubierto', t: 'Comisión de descubierto', ayuda: 'Por quedarte en negativo' },
  { tipo: 'otros', t: 'Otras comisiones', ayuda: 'Correo, cheques, otras' },
]
