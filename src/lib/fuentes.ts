// Sectores que se muestran "por fuentes": cada precio lleva su grupo (pagado, tarifa, seguro…)
// y nunca se calculan medias juntando grupos. Talleres va aparte (tiene su propio modelo de datos).
import DENT from '@/data/dentistas.json'
import REF from '@/data/reformas.json'
import HOG from '@/data/hogar.json'
import VET from '@/data/veterinarios.json'
import MUD from '@/data/mudanzas.json'
import CER from '@/data/cerrajeros.json'
import FUN from '@/data/funerarias.json'
import AUT from '@/data/autoescuelas.json'
import PEL from '@/data/peluqueria_canina.json'
import CLI from '@/data/climatizacion.json'
import SEG from '@/data/seguros.json'
import ELE from '@/data/electronica.json'
import ELD from '@/data/electrodomesticos.json'
import TRA from '@/data/tramites.json'
import SAL from '@/data/salud.json'
import LUZ from '@/data/luz.json'
import GAS from '@/data/gas.json'
import TEL from '@/data/telecos.json'
import AGU from '@/data/agua.json'
import OPT from '@/data/opticas.json'
import { SEGUROS_ACTIVO } from './datos'

export type Grupo = 'pagado' | 'sin' | 'seguro' | 'docente' | 'estudio' | 'guia'
export type Precio = { id: string; t: string; d: string; p: number; g: Grupo; tp: string; c: string; l: string; ce: string; f: string; fu: string; u: string; n: string; zi?: string }
export type Item = { k: string; nombre: string; nota: string; claves: string[]; porUnidad?: boolean } // porUnidad: el precio es por clase, hora, m² o m³ (una factura de 10 clases se divide entre 10)
export type InfoGrupo = { k: Grupo | 'reclamado'; nombre: string; corto: string; color: string; texto: string }

// Facturas que alguien denunció (reclamaciones públicas, arbitrajes): son reales, pero son los casos caros.
// Se enseñan aparte y no cuentan para "lo habitual", que si no saldría inflado.
export const esReclamacion = (fu: string) => /reclamaci|laudo|arbitra/i.test(fu || '')
export const GRUPO_RECLAMADO: InfoGrupo = { k: 'reclamado', nombre: 'Reclamaciones de consumo', corto: 'Reclamación', color: '#B4552A', texto: 'Facturas que alguien denunció por caras (OCU, juntas arbitrales). Son casos reales, pero no lo habitual.' }

const BASE: InfoGrupo[] = [
  { k: 'pagado', nombre: 'Lo que ha pagado la gente', corto: 'Pagado', color: '#E8894F', texto: 'Facturas y presupuestos que la gente ha contado en foros, reclamaciones públicas o arbitrajes.' },
  { k: 'sin', nombre: 'Tarifa publicada', corto: 'Tarifa', color: '#1F2A48', texto: 'Precio que publica un negocio para cualquier cliente.' },
  { k: 'seguro', nombre: 'Con seguro', corto: 'Con seguro', color: '#7C8FC4', texto: 'Lo que pagas si tienes ese seguro (además de la cuota).' },
  { k: 'docente', nombre: 'Universidad o convenio', corto: 'Universidad', color: '#4F9A72', texto: 'Clínicas universitarias y precios pactados para un colectivo.' },
  { k: 'estudio', nombre: 'Estudios', corto: 'Estudio', color: '#B58A2E', texto: 'Medias, mínimos o máximos de encuestas y comparativas (OCU, FACUA…).' },
  { k: 'guia', nombre: 'Guías de precios', corto: 'Guía', color: '#9A9283', texto: 'Estimaciones de plataformas de presupuestos. Orientan, pero nadie ha pagado exactamente eso.' },
]

export type Sector = {
  k: string; nombre: string; items: Item[]; datos: Precio[]
  grupos?: Partial<Record<Grupo, Partial<InfoGrupo>>>
  cta: string
}

export const FUENTES: Record<string, Sector> = {
  dentistas: {
    k: 'dentistas', nombre: 'Dentistas', datos: DENT as Precio[], cta: '¿Has ido al dentista hace poco?',
    grupos: { sin: { nombre: 'Tarifa sin seguro', corto: 'Sin seguro', texto: 'Precio publicado por una clínica para cualquier paciente.' }, seguro: { nombre: 'Con seguro dental', texto: 'Lo que pagas si tienes ese seguro (además de la cuota mensual).' }, docente: { texto: 'Clínicas universitarias (atienden estudiantes supervisados) y precios pactados para un colectivo.' } },
    items: [
      { k: 'empaste', nombre: 'Empaste', nota: 'Obturación de una caries. El precio sube si afecta a varias caras del diente.', claves: ['empaste', 'obturacion', 'caries'] },
      { k: 'endodoncia', nombre: 'Endodoncia', nota: 'Matar el nervio. Cuantos más conductos tiene el diente (las muelas tienen 3 o 4), más cara.', claves: ['endodoncia', 'matar el nervio', 'nervio'] },
      { k: 'limpieza', nombre: 'Limpieza dental', nota: 'Tartrectomía. Muchos seguros la incluyen gratis una vez al año.', claves: ['limpieza dental', 'tartrectomia', 'sarro', 'limpieza de boca'] },
      { k: 'extraccion', nombre: 'Extracción', nota: 'Sacar un diente o muela sin cirugía.', claves: ['extraccion', 'sacar una muela', 'sacar un diente', 'quitar una muela'] },
      { k: 'cordal', nombre: 'Muela del juicio', nota: 'Más cara si está incluida en el hueso o hay que hacer cirugía.', claves: ['muela del juicio', 'cordal', 'muelas del juicio'] },
      { k: 'corona', nombre: 'Corona o funda', nota: 'Sobre un diente propio. La de zirconio suele costar más que la de metal-cerámica.', claves: ['corona', 'funda'] },
      { k: 'implante', nombre: 'Implante (solo el tornillo)', nota: 'Solo la cirugía y el implante. La corona va aparte: súmala para comparar.', claves: ['implante'] },
      { k: 'corona_implante', nombre: 'Corona sobre implante', nota: 'La pieza que va encima del implante.', claves: ['corona sobre implante'] },
      { k: 'implante_corona', nombre: 'Implante completo', nota: 'Implante más su corona, todo junto.', claves: ['implante completo', 'implante con corona'] },
      { k: 'sobredentadura', nombre: 'Implantes con sobredentadura', nota: 'Dentadura completa que se engancha a 2-4 implantes. Pide que el presupuesto diga cuántos implantes lleva y si la prótesis definitiva va incluida.', claves: ['sobredentadura', 'dentadura sobre implantes', 'protesis sobre implantes', 'dentadura completa con implantes', 'all on four', 'all on 4'] },
      { k: 'reconstruccion', nombre: 'Reconstrucción', nota: 'Reconstruir un diente roto o tras una endodoncia, a veces con perno.', claves: ['reconstruccion', 'perno', 'incrustacion'] },
      { k: 'invisible', nombre: 'Ortodoncia invisible', nota: 'Alineadores tipo Invisalign. Depende mucho de lo complejo del caso.', claves: ['invisalign', 'alineadores', 'ortodoncia invisible'] },
      { k: 'brackets', nombre: 'Brackets', nota: 'Ortodoncia fija. El precio cambia si es una arcada o las dos.', claves: ['brackets', 'ortodoncia', 'aparato'] },
      { k: 'blanqueamiento', nombre: 'Blanqueamiento', nota: 'En clínica o con férulas en casa. Algunos precios son por arcada.', claves: ['blanqueamiento'] },
      { k: 'ferula', nombre: 'Férula de descarga', nota: 'Para el bruxismo (apretar los dientes por la noche).', claves: ['ferula', 'bruxismo'] },
      { k: 'curetaje', nombre: 'Curetaje', nota: 'Limpieza profunda de encías.', claves: ['curetaje', 'raspado'] },
      { k: 'revision', nombre: 'Revisión o primera visita', nota: 'Consulta y diagnóstico.', claves: ['revision dental', 'primera visita', 'dentista consulta'] },
    ],
  },
  reformas: {
    k: 'reformas', nombre: 'Reformas y pintura', datos: REF as Precio[], cta: '¿Has hecho una obra o has pintado hace poco?',
    items: [
      { k: 'pintar_piso', nombre: 'Pintar un piso', nota: 'Depende sobre todo de los m², del color y de si hay que reparar las paredes. Fíjate en los m² de cada caso.', claves: ['pintar piso', 'pintar el piso', 'pintar casa', 'pintar la casa', 'pintor'] },
      { k: 'pintar_habitacion', nombre: 'Pintar una habitación o pared', nota: 'Trabajos pequeños: suele haber un mínimo por desplazamiento.', claves: ['pintar habitacion', 'pintar la habitacion', 'pintar pared', 'pintar la pared', 'pintar el salon', 'pintar el bano', 'pintar la cocina'] },
      { k: 'pintura_m2', nombre: 'Pintura por m²', nota: 'Precio por metro cuadrado de pared o techo pintado.', claves: ['metro cuadrado de pintura', 'pintura por metro', 'pintura m2'], porUnidad: true },
      { k: 'alisar', nombre: 'Quitar gotelé o alisar paredes', nota: 'Cuesta bastante más que pintar: hay que rascar, emplastecer y lijar.', claves: ['gotele', 'alisar', 'papel pintado'] },
      { k: 'banera_ducha', nombre: 'Cambiar bañera por ducha', nota: 'Con plato, mampara, alicatado y fontanería. La mampara puede disparar el precio.', claves: ['banera por ducha', 'quitar la banera', 'cambiar la banera', 'plato de ducha'] },
      { k: 'plato_ducha', nombre: 'Plato de ducha y grifería', nota: 'Solo el plato y su instalación, sin obra alrededor.', claves: ['instalar plato', 'griferia'] },
      { k: 'reforma_bano', nombre: 'Reforma completa de baño', nota: 'Varía muchísimo con los m² y la calidad de azulejos y sanitarios.', claves: ['reforma bano', 'reforma del bano', 'reformar el bano', 'reformar bano'] },
      { k: 'albanil_hora', nombre: 'Albañil o pintor por hora', nota: 'Para trabajos pequeños o por administración.', claves: ['albanil', 'hora de pintor'], porUnidad: true },
      { k: 'contenedor', nombre: 'Contenedor de escombros', nota: 'Suele incluir el permiso del ayuntamiento para ocupar la calle.', claves: ['contenedor', 'escombros'] },
      { k: 'cinta_persiana', nombre: 'Cambiar la cinta de la persiana', nota: 'La avería más común y la más barata. Si además hay que cambiar el recogedor, sube algo.', claves: ['cinta de la persiana', 'cinta persiana', 'recogedor de persiana', 'recogecintas'] },
      { k: 'reparar_persiana', nombre: 'Arreglar una persiana', nota: 'Persiana atascada, descolgada, lamas rotas o polea. Pregunta si cobran el desplazamiento aparte.', claves: ['persiana', 'persianas', 'persiana atascada', 'persiana descolgada', 'lamas', 'persianista', 'polea de la persiana'] },
      { k: 'motorizar_persiana', nombre: 'Motorizar una persiana', nota: 'Motor de cinta (lo más sencillo) o tubular dentro del eje. Si hay que llevar corriente a la ventana, suma electricista.', claves: ['motorizar persiana', 'persiana electrica', 'motor de persiana', 'automatizar persiana', 'persiana motorizada'] },
    ],
  },
  hogar: {
    k: 'hogar', nombre: 'Fontanería y electricidad', datos: HOG as Precio[], cta: '¿Has llamado a un fontanero o electricista hace poco?',
    grupos: { seguro: { nombre: 'Con seguro de hogar' } },
    items: [
      { k: 'desplazamiento', nombre: 'Desplazamiento o visita', nota: 'Lo que cobran solo por venir. En urgencias puede ser varias veces más.', claves: ['desplazamiento', 'por venir', 'visita'] },
      { k: 'hora', nombre: 'Mano de obra por hora', nota: 'Precio por hora en horario normal.', claves: ['por hora', 'la hora', 'mano de obra'], porUnidad: true },
      { k: 'urgencia', nombre: 'Urgencias, noches y festivos', nota: 'Las tarifas de noche y fin de semana pueden doblar o triplicar la normal. Pide el precio antes.', claves: ['urgencia', 'urgente', 'de noche', 'madrugada', '24 horas', '24h'] },
      { k: 'fuga', nombre: 'Reparar una fuga', nota: 'Depende de si está a la vista o hay que buscarla y romper.', claves: ['fuga', 'gotea', 'perdida de agua', 'tuberia'] },
      { k: 'desatasco', nombre: 'Desatasco', nota: 'Si hace falta máquina o cambiar tubería, sube mucho.', claves: ['desatasc', 'atasco', 'atascado'] },
      { k: 'grifo_cisterna', nombre: 'Grifo o cisterna', nota: 'Cambiar una goma, un mecanismo o el grifo entero.', claves: ['grifo', 'cisterna', 'goma', 'mecanismo'] },
      { k: 'termo', nombre: 'Termo o calentador', nota: 'Reparación o cambio. El aparato nuevo va aparte. Para la caldera, mira en Calderas y aire acondicionado.', claves: ['termo', 'calentador', 'reparar caldera', 'averia caldera'] },
      { k: 'radiador', nombre: 'Radiadores y calefacción', nota: 'Llaves, detentores y purgado.', claves: ['radiador', 'calefaccion', 'detentor'] },
      { k: 'electricidad', nombre: 'Instalación eléctrica', nota: 'Desde un enchufe hasta la reforma eléctrica de un piso.', claves: ['electricista', 'enchufe', 'cuadro electrico', 'instalacion electrica', 'boletin'] },
    ],
  },
  cerrajeros: {
    k: 'cerrajeros', nombre: 'Cerrajeros', datos: CER as Precio[], cta: '¿Has llamado a un cerrajero hace poco?',
    grupos: { seguro: { nombre: 'Con seguro de hogar', texto: 'Lo que paga el seguro de hogar por una apertura (muchos la cubren).' } },
    items: [
      { k: 'apertura', nombre: 'Abrir una puerta', nota: 'De portazo es lo más barato; con la llave echada o puesta por dentro cuesta más. Pide un precio cerrado por teléfono antes de que venga.', claves: ['abrir la puerta', 'abrir puerta', 'abrir una puerta', 'apertura de puerta', 'apertura', 'portazo', 'me he quedado fuera', 'llaves dentro'] },
      { k: 'apertura_urgencia', nombre: 'Apertura urgente (noche o festivo)', nota: 'El recargo de urgencia tienen que decírtelo antes. Un día laborable por la mañana no es una urgencia, aunque tengas prisa.', claves: ['cerrajero urgente', 'cerrajero de urgencia', 'cerrajero 24 horas', 'cerrajero 24h', 'urgencia cerrajero', 'recargo de urgencia'] },
      { k: 'apertura_cambio', nombre: 'Abrir y cambiar bombín o cerradura', nota: 'Aquí salen las facturas de 600 € a 1.000 €. Muchas veces no hace falta cambiar nada: pregunta por qué y quédate la pieza vieja.', claves: ['abrir y cambiar', 'apertura y cambio', 'abrir la puerta y cambiar'] },
      { k: 'bombin', nombre: 'Cambiar el bombín', nota: 'El bombín es el cilindro donde entra la llave. Uno normal cuesta poco; uno antibumping o de alta seguridad, bastante más.', claves: ['bombin', 'bombillo', 'cilindro', 'antibumping'] },
      { k: 'cerradura', nombre: 'Cambiar la cerradura', nota: 'La cerradura entera cuesta más que el bombín. En puertas blindadas o acorazadas sube mucho.', claves: ['cerradura', 'cambiar la cerradura', 'cerradura de seguridad', 'puerta blindada', 'puerta acorazada'] },
      { k: 'desplazamiento', nombre: 'Desplazamiento', nota: 'Lo que cobran solo por venir. Pregunta si lo cobran también si al final no haces el trabajo.', claves: ['desplazamiento cerrajero', 'salida del cerrajero'] },
    ],
  },
  veterinarios: {
    k: 'veterinarios', nombre: 'Veterinarios', datos: VET as Precio[], cta: '¿Has ido al veterinario hace poco?',
    grupos: { seguro: { nombre: 'Con seguro de mascotas', texto: 'Lo que pagas si tienes ese seguro de mascotas (además de la cuota).' }, docente: { nombre: 'Hospital universitario', texto: 'Hospitales veterinarios de facultades públicas. Publican sus tarifas.' } },
    items: [
      { k: 'consulta', nombre: 'Consulta', nota: 'Revisión general sin pruebas ni medicación.', claves: ['consulta veterinario', 'veterinario consulta', 'revision veterinario', 'consulta'] },
      { k: 'urgencia', nombre: 'Urgencia', nota: 'De noche o en festivo suele costar el doble.', claves: ['urgencia veterinario', 'urgencias'] },
      { k: 'vacuna', nombre: 'Vacuna', nota: 'Rabia, polivalente o trivalente felina. A veces se cobra la consulta aparte.', claves: ['vacuna', 'vacunar', 'rabia'] },
      { k: 'microchip', nombre: 'Microchip', nota: 'Obligatorio en perros. Incluye el registro.', claves: ['microchip', 'chip'] },
      { k: 'pasaporte', nombre: 'Pasaporte europeo', nota: 'Necesario para viajar con la mascota.', claves: ['pasaporte'] },
      { k: 'castracion_perro', nombre: 'Castración de perro', nota: 'Macho. Más cara si es criptórquido.', claves: ['castrar perro', 'castracion perro', 'castrar a mi perro', 'castracion de perro'] },
      { k: 'esterilizacion_perra', nombre: 'Esterilización de perra', nota: 'El precio sube con el peso.', claves: ['esterilizar perra', 'esterilizacion perra', 'castrar perra', 'castracion perra', 'esterilizar a mi perra'] },
      { k: 'castracion_gato', nombre: 'Castración de gato', nota: 'Macho.', claves: ['castrar gato', 'castracion gato', 'castracion de un gato', 'castrar a mi gato'] },
      { k: 'esterilizacion_gata', nombre: 'Esterilización de gata', nota: 'Hembra.', claves: ['esterilizar gata', 'esterilizacion gata', 'castrar gata', 'castracion gata'] },
      { k: 'limpieza_dental', nombre: 'Limpieza dental', nota: 'Normalmente con anestesia y por ultrasonidos.', claves: ['limpieza dental', 'limpieza de boca', 'limpiar los dientes'] },
      { k: 'analitica', nombre: 'Análisis de sangre', nota: 'Hemograma, bioquímica o ambos.', claves: ['analitica', 'analisis de sangre'] },
      { k: 'alergia', nombre: 'Pruebas de alergia', nota: 'Análisis de sangre para alergias ambientales o alimentarias. Pregunta qué panel es: los completos cuestan bastante más.', claves: ['prueba de alergia', 'pruebas de alergia', 'test de alergia', 'alergia perro', 'alergia gato', 'dermatitis atopica'] },
      { k: 'radiografia', nombre: 'Radiografía', nota: 'Por placa o por estudio completo.', claves: ['radiografia', 'rayos'] },
      { k: 'ecografia', nombre: 'Ecografía', nota: 'Abdominal o localizada.', claves: ['ecografia'] },
      { k: 'hospitalizacion', nombre: 'Hospitalización por día', nota: 'Sin medicación. Sube con el peso.', claves: ['hospitalizacion', 'ingreso'] },
      { k: 'eutanasia', nombre: 'Eutanasia', nota: 'La incineración suele ir aparte.', claves: ['eutanasia', 'dormir a mi perro', 'dormir a mi gato'] },
    ],
  },
  mudanzas: {
    k: 'mudanzas', nombre: 'Mudanzas', datos: MUD as Precio[], cta: '¿Te has mudado hace poco?',
    items: [
      { k: 'local', nombre: 'Mudanza en la misma ciudad', nota: 'Depende sobre todo del volumen (m³), de si hay ascensor y de si embalan ellos.', claves: ['mudanza local', 'mudanza', 'mudarme', 'mudanza de piso'] },
      { k: 'interprovincial', nombre: 'Mudanza a otra provincia', nota: 'Se suma un precio por kilómetro a partir de unos 50 km.', claves: ['otra provincia', 'interprovincial', 'larga distancia'] },
      { k: 'hora', nombre: 'Camión con operarios por hora', nota: 'Para portes y mudanzas pequeñas.', claves: ['portes', 'por hora', 'camion'], porUnidad: true },
      { k: 'm3', nombre: 'Precio por m³', nota: 'Una habitación suele ocupar entre 5 y 10 m³.', claves: ['metro cubico', 'm3'], porUnidad: true },
      { k: 'embalaje', nombre: 'Embalaje', nota: 'Si la empresa embala por ti.', claves: ['embalaje', 'embalar', 'cajas'] },
      { k: 'guardamuebles', nombre: 'Guardamuebles al mes', nota: 'Depende del espacio que ocupes.', claves: ['guardamuebles', 'trastero'] },
    ],
  },
  funerarias: {
    k: 'funerarias', nombre: 'Funerarias', datos: FUN as Precio[], cta: '¿Has pagado un funeral hace poco? Tu factura ayuda a otras familias.',
    grupos: { sin: { nombre: 'Tarifa pública', corto: 'Tarifa', texto: 'Precio que publica un tanatorio, una funeraria o un ayuntamiento.' }, seguro: { nombre: 'Con seguro de decesos' } },
    items: [
      { k: 'entierro', nombre: 'Entierro completo', nota: 'Funeraria (féretro, tanatorio, coche y trámites) más el cementerio. El nicho y las tasas pueden ser una buena parte del total.', claves: ['entierro', 'inhumacion', 'enterrar', 'funeral', 'sepelio'] },
      { k: 'incineracion', nombre: 'Incineración completa', nota: 'Servicio funerario completo con cremación. No suele ser mucho más barata que un entierro.', claves: ['incineracion', 'incinerar', 'cremacion completa'] },
      { k: 'velatorio', nombre: 'Sala de velatorio', nota: 'Precio por 24 horas en el tanatorio. Las salas "premium" pueden costar casi el doble.', claves: ['velatorio', 'sala de velatorio', 'tanatorio'] },
      { k: 'corona_flores', nombre: 'Corona o centro de flores', nota: 'Encargadas por internet para el tanatorio. Las webs de «coronas urgentes» cobran el envío y la cinta aparte: pide el precio final.', claves: ['corona de flores', 'centro de flores', 'flores para el tanatorio', 'flores funeral', 'corona funeraria', 'coronas urgentes'] },
      { k: 'cremacion', nombre: 'Solo la cremación', nota: 'Lo que cobra el crematorio o el ayuntamiento por la cremación y una urna básica, sin el resto del servicio.', claves: ['crematorio', 'tasa de cremacion', 'cremacion'] },
      { k: 'cementerio', nombre: 'Tasas del cementerio', nota: 'Lo que cobra el ayuntamiento por enterrar y por el nicho. Cambia muchísimo de un municipio a otro.', claves: ['nicho', 'tasa de cementerio', 'tasas del cementerio', 'cementerio', 'sepultura'] },
    ],
  },
  autoescuelas: {
    k: 'autoescuelas', nombre: 'Autoescuelas', datos: AUT as Precio[], cta: '¿Te has sacado el carnet hace poco?',
    grupos: { sin: { nombre: 'Tarifa publicada', corto: 'Tarifa', texto: 'Precio que publica una autoescuela en su web, o la tasa oficial de Tráfico.' } },
    items: [
      { k: 'carnet', nombre: 'Carnet B completo', nota: 'Matrícula, teórico, prácticas y tasas. Depende sobre todo de cuántas prácticas necesites: compara siempre con el mismo número de clases.', claves: ['carnet de conducir', 'carne de conducir', 'carnet b', 'sacarme el carnet', 'sacar el carnet', 'permiso de conducir', 'carnet completo', 'pack todo incluido'] },
      { k: 'practica', nombre: 'Clase práctica', nota: 'Precio por clase. Mira cuánto dura (45 o 60 minutos) y si el bono caduca: OCU ha visto clases pagadas que se pierden.', claves: ['clase practica', 'clases practicas', 'practicas de conducir', 'bono de practicas', 'pack de practicas', 'clase de conducir', 'clases de conducir'], porUnidad: true },
      { k: 'matricula', nombre: 'Matrícula y teórico', nota: 'Suele incluir el material y el teórico. A veces mete algunas prácticas: pregunta cuántas y cuánto duran.', claves: ['matricula de autoescuela', 'matricula autoescuela', 'curso teorico', 'teorico'] },
      { k: 'presentacion', nombre: 'Presentación al examen', nota: 'Lo que cobra la autoescuela por llevarte al examen práctico en su coche. Es aparte de la tasa de Tráfico.', claves: ['presentacion a examen', 'presentacion al examen', 'llevarme al examen', 'derechos de examen'] },
      { k: 'tasa', nombre: 'Tasa de Tráfico (DGT)', nota: 'Precio oficial igual en toda España, con dos intentos de examen. Si te cobran más por "tasas", pregunta qué incluye.', claves: ['tasa dgt', 'tasa de trafico', 'tasas de trafico', 'tasa del examen'] },
    ],
  },
  peluqueria_canina: {
    k: 'peluqueria_canina', nombre: 'Peluquería canina', datos: PEL as Precio[], cta: '¿Has llevado a tu perro a la peluquería hace poco?',
    grupos: { sin: { nombre: 'Tarifa publicada', corto: 'Tarifa', texto: 'Precio que publica una peluquería canina para cualquier cliente.' } },
    items: [
      { k: 'bano_pequeno', nombre: 'Baño perro pequeño', nota: 'Hasta unos 10 kg. Baño y secado; el pelo largo o con nudos suele costar algo más.', claves: ['bañar perro pequeño', 'baño perro pequeño', 'lavar a mi perro', 'bañar a mi perro', 'baño perro'] },
      { k: 'bano_mediano', nombre: 'Baño perro mediano', nota: 'De 10 a 20-25 kg. Cada peluquería corta los tramos de peso a su manera: compara con el mismo peso.', claves: ['baño perro mediano', 'bañar perro mediano'] },
      { k: 'bano_grande', nombre: 'Baño perro grande', nota: 'Más de 20-25 kg. En perros gigantes o con mucho subpelo, bastante más.', claves: ['baño perro grande', 'bañar perro grande'] },
      { k: 'corte_pequeno', nombre: 'Baño y corte perro pequeño', nota: 'A máquina suele ser más barato que a tijera. El corte de raza (caniche, schnauzer…) cuesta más.', claves: ['corte de pelo perro pequeño', 'cortar el pelo a mi perro', 'pelar a mi perro', 'peluqueria perro', 'peluqueria canina', 'limpiar a mi perro', 'arreglar a mi perro'] },
      { k: 'corte_mediano', nombre: 'Baño y corte perro mediano', nota: 'Si el perro tiene muchos nudos, algunas cobran un suplemento por desenredar.', claves: ['corte perro mediano', 'pelar perro mediano'] },
      { k: 'corte_grande', nombre: 'Baño y corte perro grande', nota: 'El precio sube mucho con el tamaño y el tipo de pelo.', claves: ['corte perro grande', 'pelar perro grande'] },
      { k: 'deslanado', nombre: 'Deslanado', nota: 'Quitar el pelo muerto y el subpelo. Muchas veces se cobra por tiempo.', claves: ['deslanado', 'deslanar', 'quitar pelo muerto', 'stripping'] },
      { k: 'unas', nombre: 'Corte de uñas', nota: 'Suelto. En muchas peluquerías va incluido con el baño.', claves: ['cortar uñas perro', 'corte de uñas', 'uñas'] },
      { k: 'gato', nombre: 'Baño o corte de gato', nota: 'No todas las peluquerías lo hacen. Si el gato se estresa mucho, alguna lo hace con sedación en el veterinario.', claves: ['bañar gato', 'peluqueria gato', 'pelar gato', 'cortar pelo gato'] },
    ],
  },
  seguros: {
    k: 'seguros', nombre: 'Seguros', datos: SEG as Precio[], cta: '¿Te ha llegado el recibo de tu seguro?',
    grupos: { sin: { nombre: 'Precio publicado', corto: 'Precio', texto: 'Lo que publica una aseguradora o un comparador para un perfil concreto.' }, estudio: { texto: 'Primas medias de estudios del sector (ICEA, comparadores, OCU).' } },
    items: [
      { k: 'coche', nombre: 'Seguro de coche', nota: 'Al año. Depende muchísimo de tu edad, tu coche, dónde vives y la modalidad: compara siempre con tu mismo perfil. Renovar sin comparar suele salir más caro que contratar como cliente nuevo.', claves: ['seguro de coche', 'seguro del coche', 'seguro coche', 'seguro de auto', 'poliza del coche', 'todo riesgo', 'terceros ampliado'] },
      { k: 'moto', nombre: 'Seguro de moto', nota: 'Al año. A terceros es lo obligatorio; el todo riesgo cuesta tres veces más.', claves: ['seguro de moto', 'seguro moto', 'seguro de la moto'] },
      { k: 'patinete', nombre: 'Seguro de patinete eléctrico', nota: 'Al año. Obligatorio desde 2026 para circular con patinete eléctrico.', claves: ['seguro patinete', 'seguro de patinete', 'seguro vmp', 'patinete electrico seguro'] },
      { k: 'hogar', nombre: 'Seguro de hogar', nota: 'Al año, para propietarios (continente y contenido). Con hipoteca, el banco solo puede exigirte el seguro de incendios del edificio, y puedes contratarlo donde quieras.', claves: ['seguro de hogar', 'seguro de casa', 'seguro del piso', 'seguro hogar', 'multirriesgo hogar'] },
      { k: 'inquilino', nombre: 'Seguro de inquilino', nota: 'Al año. Si vives de alquiler, solo necesitas asegurar tus cosas y los daños que causes a otros: el edificio lo asegura el dueño.', claves: ['seguro de inquilino', 'seguro inquilino', 'seguro de alquiler para inquilino', 'seguro contenido'] },
      { k: 'salud', nombre: 'Seguro de salud', nota: 'Al año y por persona. Con copago es más barato pero pagas cada consulta. Ojo: la aseguradora puede subirte la cuota al renovar.', claves: ['seguro medico', 'seguro de salud', 'seguro privado', 'mutua medica', 'sanitas', 'adeslas', 'asisa'] },
      { k: 'dental', nombre: 'Seguro dental', nota: 'Al año. Incluye limpieza y poco más: el resto lo pagas a precio rebajado. Haz la cuenta con nuestra calculadora.', claves: ['seguro dental', 'seguro del dentista', 'seguro de dentista'] },
      { k: 'vida', nombre: 'Seguro de vida', nota: 'Al año, para 100.000 € de capital a los 40 años. A los 50 cuesta unas tres veces más. Con hipoteca no es obligatorio: el banco solo puede bonificarte el interés por tenerlo.', claves: ['seguro de vida', 'seguro vida', 'seguro de vida hipoteca'] },
      { k: 'decesos', nombre: 'Seguro de decesos', nota: 'Al año. Con prima natural sube cada año con la edad; a partir de cierta edad puedes acabar pagando más que lo que cuesta un funeral.', claves: ['seguro de decesos', 'decesos', 'seguro de entierro', 'seguro funerario', 'santalucia', 'ocaso'] },
      { k: 'perro_rc', nombre: 'Seguro de responsabilidad civil del perro', nota: 'Al año. Mira antes si tu seguro de hogar ya cubre a tu perro: muchos lo incluyen.', claves: ['seguro de perro', 'seguro perro', 'responsabilidad civil perro', 'seguro mascota', 'seguro de mascotas'] },
      { k: 'viaje', nombre: 'Seguro de viaje', nota: 'Por viaje de una semana en Europa. Fuera de Europa cuesta más y es imprescindible.', claves: ['seguro de viaje', 'seguro viaje', 'seguro de cancelacion'] },
      { k: 'impago_alquiler', nombre: 'Seguro de impago de alquiler', nota: 'Al año, para el propietario. Suele costar entre el 3 % y el 5 % de lo que cobras de alquiler en un año.', claves: ['seguro de impago', 'impago de alquiler', 'seguro de alquiler propietario', 'seguro de rentas'] },
    ],
  },
  climatizacion: {
    k: 'climatizacion', nombre: 'Calderas y aire acondicionado', datos: CLI as Precio[], cta: '¿Te han revisado la caldera o instalado un aire hace poco?',
    grupos: { sin: { nombre: 'Tarifa publicada', corto: 'Tarifa', texto: 'Precio que publica un instalador, una comercializadora o la Administración.' } },
    items: [
      { k: 'revision_caldera', nombre: 'Revisión de la caldera', nota: 'Obligatoria cada 2 años. La eliges tú: no tiene que ser tu compañía de gas. Nunca se paga en efectivo a alguien que llama a la puerta sin cita.', claves: ['revision caldera', 'revision de la caldera', 'revisar la caldera', 'revision del gas', 'revision calentador'] },
      { k: 'mantenimiento_caldera', nombre: 'Mantenimiento de caldera (al año)', nota: 'Contrato anual con revisión y alguna avería incluida. No es obligatorio: compara con pagar solo la revisión.', claves: ['mantenimiento caldera', 'contrato de mantenimiento', 'servigas', 'mantenimiento gas'] },
      { k: 'inspeccion_gas', nombre: 'Inspección del gas', nota: 'Obligatoria cada 5 años. La hace la distribuidora y la cobra en la factura del gas, con precio regulado.', claves: ['inspeccion del gas', 'inspeccion periodica', 'inspeccion gas'] },
      { k: 'cambio_caldera', nombre: 'Cambiar la caldera', nota: 'Caldera de condensación nueva, instalada y con la vieja retirada. Mira qué marca y potencia te ofrecen.', claves: ['cambiar caldera', 'caldera nueva', 'instalar caldera', 'cambio de caldera', 'caldera de condensacion'] },
      { k: 'split_instalado', nombre: 'Aire acondicionado con instalación', nota: 'Split 1x1 (un aparato para una habitación) con instalación básica: hasta unos 3 metros de tubo.', claves: ['aire acondicionado', 'split', 'instalar aire', 'aire con instalacion', 'aire acondicionado instalado'] },
      { k: 'instalacion_split', nombre: 'Solo la instalación del aire', nota: 'Si ya tienes el aparato. Cada metro de tubo de más, los soportes o la bomba de condensados se cobran aparte.', claves: ['instalacion aire acondicionado', 'instalar un split', 'mano de obra aire', 'instalacion split'] },
      { k: 'conductos', nombre: 'Aire acondicionado por conductos', nota: 'Una máquina para toda la casa con rejillas en cada habitación. Necesita falso techo: si no lo hay, la obra encarece mucho el precio.', claves: ['aire por conductos', 'conductos', 'aire acondicionado por conductos', 'climatizacion por conductos'] },
      { k: 'reparacion_caldera', nombre: 'Reparar la caldera', nota: 'Avería con visita: desplazamiento más mano de obra y piezas. Pide el precio antes de que empiecen; fuera de horario se cobra recargo.', claves: ['reparar caldera', 'reparacion de caldera', 'averia caldera', 'caldera no enciende', 'caldera pierde agua', 'tecnico de caldera'] },
    ],
  },

  electronica: {
    k: 'electronica', nombre: 'Móviles y ordenadores', datos: ELE as Precio[], cta: '¿Has arreglado el móvil o el ordenador hace poco?',
    grupos: { sin: { nombre: 'Tarifa publicada', corto: 'Tarifa', texto: 'Precio que publica el fabricante o un servicio técnico para cualquier cliente.' } },
    items: [
      { k: 'pantalla_iphone', nombre: 'Cambiar la pantalla de un iPhone', nota: 'Apple publica sus precios fuera de garantía. Una tienda de barrio cobra menos, pero muchas veces con pantalla compatible y el iPhone avisará de que la pieza no es original.', claves: ['pantalla iphone', 'pantalla del iphone', 'cristal del iphone', 'iphone roto', 'pantalla de iphone'] },
      { k: 'bateria_iphone', nombre: 'Cambiar la batería de un iPhone', nota: 'Si la salud de la batería baja del 80 %, compensa. Fuera de Apple suele ser más barato, con batería compatible.', claves: ['bateria iphone', 'bateria del iphone', 'bateria de iphone'] },
      { k: 'pantalla_android', nombre: 'Cambiar la pantalla de un móvil Android', nota: 'Según OCU, original cuesta el doble que compatible. Pide presupuesto por escrito con pieza y mano de obra por separado.', claves: ['pantalla del movil', 'pantalla movil', 'pantalla rota', 'pantalla samsung', 'pantalla xiaomi', 'cristal del movil', 'pantalla de mi movil'] },
      { k: 'bateria_android', nombre: 'Cambiar la batería de un móvil Android', nota: 'De las reparaciones más baratas en el servicio oficial: entre 60 y 80 € en muchos modelos.', claves: ['bateria del movil', 'bateria movil', 'bateria samsung', 'bateria xiaomi', 'bateria de mi movil'] },
      { k: 'pantalla_portatil', nombre: 'Cambiar la pantalla de un portátil', nota: 'Depende del tamaño y de si es táctil u OLED. Si también hay que cambiar bisagras o carcasa, sube.', claves: ['pantalla del portatil', 'pantalla portatil', 'pantalla del ordenador', 'portatil roto'] },
      { k: 'formatear', nombre: 'Formatear e instalar Windows', nota: 'Pregunta si incluye copia de tus archivos, drivers y programas. La licencia de Windows suele ir aparte.', claves: ['formatear', 'formateo', 'instalar windows', 'reinstalar windows', 'ordenador lento', 'quitar virus'] },
      { k: 'limpieza_pc', nombre: 'Limpieza interna del ordenador', nota: 'Quitar polvo de ventiladores y cambiar la pasta térmica. Arregla muchos ordenadores que se calientan o hacen ruido.', claves: ['limpieza del ordenador', 'limpiar el ordenador', 'pasta termica', 'ventilador del portatil'] },
    ],
  },
  electrodomesticos: {
    k: 'electrodomesticos', nombre: 'Electrodomésticos', datos: ELD as Precio[], cta: '¿Te han arreglado la lavadora o la nevera hace poco?',
    grupos: { sin: { nombre: 'Tarifa publicada', corto: 'Tarifa', texto: 'Tarifas que publican los servicios técnicos oficiales de las marcas.' } },
    items: [
      { k: 'desplazamiento', nombre: 'Desplazamiento del técnico', nota: 'Lo que cobran solo por venir. Te lo tienen que decir antes y, si aceptas el presupuesto, muchos lo descuentan.', claves: ['desplazamiento del tecnico', 'salida del tecnico', 'disposicion de servicio', 'visita del tecnico'] },
      { k: 'mano_obra_minima', nombre: 'Mano de obra mínima o diagnóstico', nota: 'Primera fracción de trabajo que se cobra aunque el arreglo dure menos. A partir de ahí, por minutos.', claves: ['mano de obra minima', 'intervencion minima', 'diagnostico', 'presupuesto del tecnico'] },
      { k: 'reparar_lavadora', nombre: 'Reparar la lavadora', nota: 'Regla de OCU: si el arreglo pasa de la mitad de una nueva y tiene más de 8–10 años, quizá no compense.', claves: ['lavadora', 'reparar la lavadora', 'bomba de la lavadora', 'rodamientos', 'goma de la lavadora', 'tambor'] },
      { k: 'instalar_lavadora', nombre: 'Instalar la lavadora o el lavavajillas', nota: 'Conectar toma de agua y desagüe. Si hay que hacer toma nueva o cambiar llaves, se cobra aparte.', claves: ['instalar lavadora', 'instalacion de lavadora', 'conectar lavadora', 'instalar lavavajillas'] },
      { k: 'reparar_frigorifico', nombre: 'Reparar el frigorífico', nota: 'El compresor o una fuga de gas son lo caro. Si solo es el termostato o la junta, es bastante menos.', claves: ['frigorifico', 'nevera', 'frigo', 'congelador', 'no enfria', 'carga de gas del frigorifico'] },
      { k: 'reparar_lavavajillas', nombre: 'Reparar el lavavajillas', nota: 'Muchas averías son filtros o bombas. Revisa el filtro antes de llamar.', claves: ['lavavajillas', 'friegaplatos'] },
      { k: 'reparar_secadora', nombre: 'Reparar la secadora', nota: 'En bomba de calor, limpiar condensador y filtros evita muchas visitas.', claves: ['secadora'] },
      { k: 'reparar_horno', nombre: 'Reparar el horno o la placa', nota: 'Resistencias, ventilador o placa electrónica. La inducción suele ser placa electrónica.', claves: ['horno', 'placa de induccion', 'vitroceramica', 'induccion', 'resistencia del horno'] },
    ],
  },
  tramites: {
    k: 'tramites', nombre: 'Notaría y gestoría', datos: TRA as Precio[], cta: '¿Has pasado por el notario o la gestoría hace poco?',
    grupos: { sin: { nombre: 'Tasa o arancel oficial', corto: 'Oficial', texto: 'Tasas de la Administración y aranceles fijados por ley, iguales en toda España.' } },
    items: [
      { k: 'transferencia', nombre: 'Cambiar el coche de nombre', nota: 'Tasa de Tráfico fija más el ITP de tu comunidad (4–8 % del valor fiscal, no del precio pactado). La gestoría cobra aparte su trabajo.', claves: ['transferencia', 'cambio de nombre', 'cambiar el coche de nombre', 'cambio de titularidad', 'transferencia del coche', 'transferencia de vehiculo'] },
      { k: 'gestoria_transferencia', nombre: 'Honorarios de la gestoría (transferencia)', nota: 'Solo lo que se queda la gestoría, sin tasas ni impuestos. Pide que te lo separen en la factura.', claves: ['honorarios de la gestoria', 'gestoria transferencia', 'honorarios gestoria'] },
      { k: 'informe_dgt', nombre: 'Informe del vehículo (DGT)', nota: 'Antes de comprar un usado: dice si tiene cargas, embargos o la ITV caducada. Se pide en la sede de la DGT.', claves: ['informe dgt', 'informe del vehiculo', 'informe de trafico'] },
      { k: 'testamento', nombre: 'Testamento ante notario', nota: 'El acto notarial más barato. El precio no depende de lo que tengas, sino de los folios y las copias.', claves: ['testamento', 'hacer testamento', 'testamento abierto'] },
      { k: 'poder', nombre: 'Poder notarial', nota: 'El arancel es el mismo en toda España; un poder general suele ser algo más largo y cuesta un poco más.', claves: ['poder notarial', 'poder general', 'poder especial', 'apoderamiento'] },
      { k: 'nota_simple', nombre: 'Nota simple del Registro', nota: 'En la sede oficial de los Registradores cuesta 9,02 € + IVA por finca. Las webs que se parecen a la oficial cobran tres o cuatro veces más por lo mismo.', claves: ['nota simple', 'nota simple registro', 'registro de la propiedad', 'nota registral', 'pedir nota simple'] },
      { k: 'acta_notoriedad', nombre: 'Acta de notoriedad', nota: 'Lo que cobra la notaría por el acta (por ejemplo, para una herencia sin testamento). La lleva el arancel notarial: varía poco entre notarías.', claves: ['acta de notoriedad', 'declaracion de herederos', 'acta notarial'] },
    ],
  },
  luz: {
    k: 'luz', nombre: 'Luz', datos: LUZ as Precio[], cta: '¿Tienes a mano tu última factura de la luz?',
    grupos: {
      sin: { nombre: 'Tarifa publicada', corto: 'Tarifa', texto: 'Precio que publica cada compañía para cualquier cliente nuevo (mercado libre), según comparadores con fecha.' },
      docente: { nombre: 'Tarifa regulada (PVPC)', corto: 'PVPC', color: '#4F9A72', texto: 'La tarifa del Gobierno: cambia cada hora con el mercado. Se enseña aparte.' },
      estudio: { texto: 'Lo que pagó de luz un hogar tipo cada mes, según OCU y FACUA (con la tarifa regulada).' },
      guia: { nombre: 'Factura estimada', corto: 'Estimada', texto: 'Lo que saldría al mes con cada tarifa para un consumo tipo, según comparadores.' },
    },
    items: [
      { k: 'kwh_luz', nombre: 'Precio del kWh de luz', nota: 'Lo que te cobran por cada kWh, sin impuestos. Míralo en tu factura en «término de energía». Si pasa de 0,18 €, casi seguro que hay algo más barato.', claves: ['precio del kwh', 'kwh', 'kilovatio hora', 'termino de energia', 'precio de la luz', 'euros el kwh', 'cuanto me cobran el kwh'] },
      { k: 'potencia_luz', nombre: 'Precio de la potencia (por kW y día)', nota: 'Lo que pagas cada día solo por tener la luz contratada, por cada kW. Sale en la factura como «término de potencia». Con 3,45 kW, 0,10 € al kW y día son unos 10 € al mes.', claves: ['potencia', 'termino de potencia', 'kw dia', 'potencia contratada'] },
      { k: 'factura_luz', nombre: 'Factura de la luz al mes', nota: 'Depende sobre todo de cuánto gastas: compara también el precio del kWh. Un hogar de 2-3 personas gasta unos 250-300 kWh al mes.', claves: ['factura de la luz', 'recibo de la luz', 'factura luz', 'cuanto pago de luz', 'luz al mes'] },
    ],
  },
  gas: {
    k: 'gas', nombre: 'Gas y butano', datos: GAS as Precio[], cta: '¿Tienes a mano tu factura del gas?',
    grupos: {
      sin: { nombre: 'Tarifa publicada', corto: 'Tarifa', texto: 'Precio que publica cada compañía para clientes nuevos (mercado libre).' },
      docente: { nombre: 'Precio regulado (TUR y butano)', corto: 'Regulado', color: '#4F9A72', texto: 'Precios que fija el Gobierno y publica el BOE: la tarifa de último recurso del gas y la bombona de butano.' },
    },
    items: [
      { k: 'kwh_gas', nombre: 'Precio del kWh de gas natural', nota: 'Sin impuestos. La tarifa regulada (TUR) suele salir bastante más barata que el mercado libre: cualquiera con menos de 50.000 kWh al año puede pedirla.', claves: ['kwh de gas', 'precio del gas', 'termino variable', 'gas natural', 'tarifa de gas', 'tarifa tur', 'tur 1', 'tur 2', 'ultimo recurso'] },
      { k: 'fijo_gas', nombre: 'Término fijo del gas (al mes)', nota: 'Lo que pagas cada mes aunque no gastes nada. En la TUR depende del tramo de consumo; en el mercado libre suele cobrarse por día.', claves: ['termino fijo del gas', 'cuota fija del gas', 'fijo del gas'] },
      { k: 'butano', nombre: 'Bombona de butano (12,5 kg)', nota: 'Precio máximo regulado: lo fija el Gobierno cada dos meses y el repartidor no puede cobrar más (sí cobrar menos).', claves: ['bombona', 'butano', 'bombona de butano', 'bombona naranja', 'propano'] },
    ],
  },
  telecos: {
    k: 'telecos', nombre: 'Fibra y móvil', datos: TEL as Precio[], cta: '¿Cuánto pagas de fibra y móvil al mes?',
    grupos: { sin: { nombre: 'Tarifa publicada', corto: 'Tarifa', texto: 'Precio con IVA que publica cada operadora para clientes nuevos, según comparadores con fecha. Si hay promoción, se cuenta el precio de después.' } },
    items: [
      { k: 'fibra', nombre: 'Solo fibra (300 a 750 Mb)', nota: 'Con IVA. Si tienes un precio de promoción, mira cuánto pagarás cuando acabe: es lo que se compara aquí. Para casa, 300-600 Mb sobran casi siempre.', claves: ['fibra', 'solo fibra', 'internet en casa', 'wifi', 'fibra optica', 'fibra 300', 'fibra 600'] },
      { k: 'fibra_1gb', nombre: 'Solo fibra de 1 Gb o más', nota: 'Con IVA. Solo compensa si en casa se descargan muchas cosas a la vez; la diferencia con 600 Mb casi no se nota.', claves: ['fibra 1 gb', 'fibra de 1 gb', '1 gb', '1000 mb', 'fibra 1000'] },
      { k: 'fibra_movil', nombre: 'Fibra y una línea móvil', nota: 'Pack de fibra con una línea móvil. Las grandes operadoras suelen meter televisión o fútbol y por eso salen más caras: mira qué incluye el tuyo.', claves: ['fibra y movil', 'fibra mas movil', 'pack de fibra', 'fibra y linea', 'paquete fibra movil', 'convergente'] },
      { k: 'movil_50gb', nombre: 'Línea móvil con unos 50 GB', nota: 'Con llamadas ilimitadas y sin permanencia. Las marcas de bajo coste usan las mismas antenas que las grandes.', claves: ['tarifa movil', 'linea movil', '50 gb', 'gigas', 'datos moviles', 'contrato movil'] },
      { k: 'movil_100gb', nombre: 'Línea móvil con 100 GB', nota: 'Con llamadas ilimitadas. Si gastas menos de 50 GB al mes, estás pagando gigas que no usas.', claves: ['100 gb', 'cien gigas', 'movil 100'] },
      { k: 'movil_ilimitado', nombre: 'Línea móvil con gigas ilimitados', nota: 'Con llamadas ilimitadas. Pregunta si hay límite de uso razonable o si baja la velocidad a partir de cierto consumo.', claves: ['gigas ilimitados', 'datos ilimitados', 'movil ilimitado', 'ilimitada'] },
    ],
  },
  agua: {
    k: 'agua', nombre: 'Agua', datos: AGU as Precio[], cta: '¿Tienes a mano tu recibo del agua?',
    grupos: { sin: { nombre: 'Tarifa de la ciudad', corto: 'Tarifa', texto: 'Lo que sale al año con la tarifa de cada ciudad para el mismo consumo, según OCU.' } },
    items: [
      { k: 'agua_anual', nombre: 'Agua del grifo al año (3 personas)', nota: '150 m³ al año, lo que gastan unas tres personas. Incluye cuota fija, consumo y saneamiento. No puedes cambiar de compañía: depende de tu ayuntamiento, pero sí pedir la bonificación social si te corresponde.', claves: ['agua', 'recibo del agua', 'factura del agua', 'agua al año', 'agua del grifo', 'm3', 'metros cubicos'] },
    ],
  },
  salud: {
    k: 'salud', nombre: 'Fisio, podólogo y psicólogo', datos: SAL as Precio[], cta: '¿Has ido al fisio, al podólogo o al psicólogo hace poco?',
    items: [
      { k: 'fisioterapia', nombre: 'Sesión de fisioterapia', nota: 'Por sesión de 45–60 min. Los bonos de 5 o 10 sesiones salen más baratos; a domicilio, más caro.', porUnidad: true, claves: ['fisioterapia', 'fisio', 'fisioterapeuta', 'sesion de fisio', 'rehabilitacion', 'osteopata', 'osteopatia'] },
      { k: 'podologo', nombre: 'Podólogo (visita o quiropodia)', nota: 'La quiropodia es cortar uñas y quitar callos y durezas. Plantillas o estudio de la pisada van aparte y cuestan bastante más.', claves: ['podologo', 'podologa', 'podologia', 'quiropodia', 'callos', 'una encarnada', 'uña encarnada'] },
      { k: 'psicologo', nombre: 'Sesión de psicología', nota: 'Precio libre; la primera sesión a veces es más larga o más cara. Online suele ser algo más barata.', porUnidad: true, claves: ['psicologo', 'psicologa', 'psicologia', 'terapia', 'sesion de terapia', 'psicoterapia'] },
    ],
  },
  opticas: {
    k: 'opticas', nombre: 'Ópticas', datos: OPT as Precio[], cta: '¿Te has hecho gafas hace poco?',
    items: [
      { k: 'progresivas', nombre: 'Gafas progresivas', nota: 'Las ofertas de «progresivas desde 59 €» suelen ser lentes estándar con campo de visión estrecho; el antirreflejante y el endurecido se cobran aparte. Pide el precio final con todo.', claves: ['progresivas', 'gafas progresivas', 'lentes progresivas', 'multifocales', 'vista cansada'] },
      { k: 'gafas_graduadas', nombre: 'Gafas graduadas', nota: 'Montura y cristales monofocales. Lo que más sube el precio son los cristales: más finos, antirreflejante o filtro de luz azul.', claves: ['gafas graduadas', 'gafas de ver', 'gafas de vista', 'cristales graduados', 'monofocales', 'gafas de sol graduadas', 'optica', 'gafas'] },
    ],
  },
}
if (!SEGUROS_ACTIVO) delete FUENTES.seguros

export const sectorFuentes = (k: string): Sector | undefined => FUENTES[k]
export const gruposDe = (s: Sector): InfoGrupo[] => BASE.map(g => ({ ...g, ...(s.grupos?.[g.k as Grupo] ?? {}) }))
export const grupoDe = (s: Sector, g: Grupo) => gruposDe(s).find(x => x.k === g)!

const norm = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
// Busca el trabajo de un sector en un texto libre. Prueba primero las claves más largas.
export function itemDe(s: Sector, texto: string) {
  const t = norm(texto)
  const pares = s.items.flatMap(x => x.claves.map(c => [x.k, c] as const)).sort((a, b) => b[1].length - a[1].length)
  return pares.find(([, c]) => new RegExp(`(^|[^a-z0-9])${c}`).test(t))?.[0] ?? null
}

// Rango por grupo para un trabajo (sin mezclar grupos)
export function rangosDe(s: Sector, k: string) {
  const ps = s.datos.filter(x => x.t === k)
  return gruposDe(s).map(g => {
    const v = ps.filter(x => x.g === g.k && x.tp !== 'presupuesto').map(x => x.p)
    return { g, n: v.length, min: v.length ? Math.min(...v) : 0, max: v.length ? Math.max(...v) : 0 }
  }).filter(r => r.n)
}

export const pagadosDe = (s: Sector) => s.datos.filter(x => x.g === 'pagado' && x.tp === 'pagado').length

// Al saltar desde el buscador: qué trabajo abrir en la página del sector
export const pendienteFuente = { k: '' }

// Precio comparable de un trabajo: si se cobra por unidad (clase, hora, m², m³), el total entre las unidades
export const porUnidad = (sector: string, k: string) => !!FUENTES[sector]?.items.find(x => x.k === k)?.porUnidad
export const precioComparable = (sector: string, k: string, precio: number, unidades?: number | null) => porUnidad(sector, k) && unidades && unidades > 1 ? Math.round((precio / unidades) * 100) / 100 : precio
