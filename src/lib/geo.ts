// Provincias y comunidades autónomas (códigos INE) y reconocimiento de ubicaciones en texto libre.
// Sirve para colocar cada precio en el mapa y, a futuro, para estudiar dónde se paga más o menos.

export const CCAA: Record<string, string> = {
  '01': 'Andalucía', '02': 'Aragón', '03': 'Asturias', '04': 'Islas Baleares', '05': 'Canarias', '06': 'Cantabria',
  '07': 'Castilla y León', '08': 'Castilla-La Mancha', '09': 'Cataluña', '10': 'Comunidad Valenciana', '11': 'Extremadura',
  '12': 'Galicia', '13': 'Comunidad de Madrid', '14': 'Región de Murcia', '15': 'Navarra', '16': 'País Vasco', '17': 'La Rioja',
  '18': 'Ceuta', '19': 'Melilla',
}

// [código INE, nombre, comunidad, otros nombres y ciudades importantes]
const P: [string, string, string, string[]][] = [
  ['01', 'Álava', '16', ['araba', 'vitoria', 'gasteiz']],
  ['02', 'Albacete', '08', []],
  ['03', 'Alicante', '10', ['alacant', 'elche', 'elx', 'benidorm', 'torrevieja', 'orihuela', 'alcoy']],
  ['04', 'Almería', '01', ['roquetas', 'el ejido']],
  ['05', 'Ávila', '07', []],
  ['06', 'Badajoz', '11', ['merida', 'don benito']],
  ['07', 'Islas Baleares', '04', ['baleares', 'illes balears', 'mallorca', 'palma', 'ibiza', 'eivissa', 'menorca', 'formentera']],
  ['08', 'Barcelona', '09', ['hospitalet', 'badalona', 'sabadell', 'terrassa', 'mataro', 'valles', 'sant cugat', 'granollers', 'manresa', 'castelldefels', 'cornella']],
  ['09', 'Burgos', '07', ['miranda de ebro', 'aranda de duero']],
  ['10', 'Cáceres', '11', ['plasencia']],
  ['11', 'Cádiz', '01', ['jerez', 'algeciras', 'san fernando', 'el puerto de santa maria', 'chiclana']],
  ['12', 'Castellón', '10', ['castello', 'villarreal', 'vila-real', 'oropesa']],
  ['13', 'Ciudad Real', '08', ['puertollano']],
  ['14', 'Córdoba', '01', []],
  ['15', 'A Coruña', '12', ['coruna', 'la coruna', 'santiago de compostela', 'ferrol']],
  ['16', 'Cuenca', '08', []],
  ['17', 'Girona', '09', ['gerona', 'figueres']],
  ['18', 'Granada', '01', ['motril']],
  ['19', 'Guadalajara', '08', []],
  ['20', 'Gipuzkoa', '16', ['guipuzcoa', 'donostia', 'san sebastian', 'irun', 'eibar']],
  ['21', 'Huelva', '01', []],
  ['22', 'Huesca', '02', []],
  ['23', 'Jaén', '01', ['linares']],
  ['24', 'León', '07', ['ponferrada']],
  ['25', 'Lleida', '09', ['lerida']],
  ['26', 'La Rioja', '17', ['logrono', 'rioja']],
  ['27', 'Lugo', '12', []],
  ['28', 'Madrid', '13', ['alcala de henares', 'mostoles', 'fuenlabrada', 'leganes', 'getafe', 'alcorcon', 'torrejon', 'las rozas', 'boadilla', 'pozuelo', 'majadahonda', 'alcobendas', 'san sebastian de los reyes', 'rivas', 'parla', 'arganda', 'aranjuez', 'collado villalba', 'tres cantos', 'mejorada del campo', 'las tablas', 'barajas', 'san martin de la vega', 'coslada', 'valdemoro']],
  ['29', 'Málaga', '01', ['marbella', 'fuengirola', 'torremolinos', 'estepona', 'benalmadena', 'velez-malaga']],
  ['30', 'Murcia', '14', ['cartagena', 'lorca', 'molina de segura']],
  ['31', 'Navarra', '15', ['pamplona', 'iruna', 'tudela']],
  ['32', 'Ourense', '12', ['orense']],
  ['33', 'Asturias', '03', ['oviedo', 'gijon', 'aviles']],
  ['34', 'Palencia', '07', []],
  ['35', 'Las Palmas', '05', ['gran canaria', 'lanzarote', 'fuerteventura', 'las palmas de gran canaria']],
  ['36', 'Pontevedra', '12', ['vigo']],
  ['37', 'Salamanca', '07', []],
  ['38', 'Santa Cruz de Tenerife', '05', ['tenerife', 'la laguna', 'la palma', 'la gomera', 'el hierro']],
  ['39', 'Cantabria', '06', ['santander', 'torrelavega']],
  ['40', 'Segovia', '07', []],
  ['41', 'Sevilla', '01', ['dos hermanas', 'alcala de guadaira']],
  ['42', 'Soria', '07', []],
  ['43', 'Tarragona', '09', ['reus']],
  ['44', 'Teruel', '02', []],
  ['45', 'Toledo', '08', ['talavera']],
  ['46', 'Valencia', '10', ['torrent', 'gandia', 'sagunto', 'paterna', 'burjassot']],
  ['47', 'Valladolid', '07', []],
  ['48', 'Bizkaia', '16', ['vizcaya', 'bilbao', 'barakaldo', 'getxo', 'leioa', 'portugalete', 'basauri']],
  ['49', 'Zamora', '07', []],
  ['50', 'Zaragoza', '02', []],
  ['51', 'Ceuta', '18', []],
  ['52', 'Melilla', '19', []],
]

export const PROVINCIAS = P.map(([c, n, a]) => ({ c, n, ccaa: a })).sort((x, y) => x.n.localeCompare(y.n, 'es'))
export const nombreProvincia = (c: string) => P.find(p => p[0] === c)?.[1] ?? ''
export const ccaaDeProvincia = (c: string) => P.find(p => p[0] === c)?.[2] ?? ''

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
// Nombres de comunidad (sin provincia concreta)
const COMUNIDADES: [string, string][] = [
  ['andalucia', '01'], ['aragon', '02'], ['principado de asturias', '03'], ['canarias', '05'], ['castilla y leon', '07'], ['castilla-la mancha', '08'], ['castilla la mancha', '08'],
  ['cataluna', '09'], ['catalunya', '09'], ['comunidad valenciana', '10'], ['comunitat valenciana', '10'], ['extremadura', '11'], ['galicia', '12'], ['comunidad de madrid', '13'],
  ['region de murcia', '14'], ['pais vasco', '16'], ['euskadi', '16'],
]
// Todas las claves de búsqueda, de la más larga a la más corta (así "castilla y leon" gana a "leon")
const CLAVES: { k: string; prov: string; ccaa: string }[] = [
  ...P.flatMap(([c, n, a, otros]) => [norm(n), ...otros].map(k => ({ k, prov: c, ccaa: a }))),
  ...COMUNIDADES.map(([k, a]) => ({ k, prov: '', ccaa: a })),
].sort((x, y) => y.k.length - x.k.length)

const cache = new Map<string, { prov: string; ccaa: string } | null>()
// "Leioa (Bizkaia)" → { prov: '48', ccaa: '16' }. "España" o "No consta" → null
export function ubicar(texto: string | undefined | null) {
  const t = norm(texto ?? '').trim()
  if (!t || t === 'espana' || t === 'no consta') return null
  if (cache.has(t)) return cache.get(t)!
  // Si el texto nombra sitios de comunidades distintas ("Madrid y Barcelona"), no se puede ubicar
  let resto = t
  const hallados: { prov: string; ccaa: string }[] = []
  for (const x of CLAVES) {
    const re = new RegExp(`(^|[^a-z])${x.k.replace(/[-]/g, '\\-')}([^a-z]|$)`)
    if (re.test(resto)) { hallados.push(x); resto = resto.replace(re, ' ') }
  }
  const comunidades = new Set(hallados.map(h => h.ccaa))
  const conProv = hallados.find(h => h.prov)
  const v = comunidades.size === 1 ? { prov: conProv?.prov ?? '', ccaa: hallados[0].ccaa } : null
  cache.set(t, v)
  return v
}
