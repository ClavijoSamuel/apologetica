/**
 * Sección «Historia de la Iglesia»: épocas de la línea del tiempo y documentales de referencia.
 * Las páginas (principios y objeciones) están en src/content/historia.
 */

export const EPOCAS = {
  apostolica: {
    nombre: 'La Iglesia apostólica',
    fechas: '30-100',
    texto: 'Pentecostés, la predicación de los apóstoles y las primeras comunidades. Los apóstoles dejan sucesores al frente de las iglesias.',
    hitos: [
      { fecha: 'h. 30', texto: 'Pentecostés y primera predicación en Jerusalén' },
      { fecha: 'h. 49', texto: 'Concilio de Jerusalén (Hch 15)' },
      { fecha: 'h. 64-67', texto: 'Martirio de san Pedro y san Pablo en Roma' },
      { fecha: 'h. 96', texto: 'Carta de san Clemente de Roma a los Corintios' },
    ],
  },
  persecuciones: {
    nombre: 'Persecuciones y Padres antenicenos',
    fechas: '100-313',
    texto: 'La Iglesia crece perseguida. Escriben los Padres apostólicos y los apologistas, y surgen las primeras herejías y cismas.',
    hitos: [
      { fecha: 'h. 107', texto: 'Cartas de san Ignacio de Antioquía' },
      { fecha: '251', texto: 'Cisma de Novaciano en Roma' },
      { fecha: '256', texto: 'Disputa del rebautismo: san Cipriano y el papa san Esteban' },
      { fecha: '303-311', texto: 'Persecución de Diocleciano' },
    ],
  },
  concilios: {
    nombre: 'Imperio cristiano y grandes concilios',
    fechas: '313-451',
    texto: 'Paz de la Iglesia, controversias trinitarias y cristológicas, los grandes Padres y los primeros concilios ecuménicos.',
    hitos: [
      { fecha: '313', texto: 'Libertad de culto (Edicto de Milán)' },
      { fecha: '325', texto: 'Concilio de Nicea contra Arrio' },
      { fecha: '359', texto: 'Concilio de Rímini: «el orbe entero gimió al verse arriano»' },
      { fecha: '380', texto: 'Edicto de Tesalónica: la fe del papa Dámaso como norma' },
      { fecha: '381', texto: 'Concilio de Constantinopla I' },
      { fecha: '417-418', texto: 'Condena del pelagianismo por Inocencio I y Zósimo' },
      { fecha: '431', texto: 'Concilio de Éfeso' },
      { fecha: '451', texto: 'Concilio de Calcedonia' },
    ],
  },
  altomedieval: {
    nombre: 'Alta Edad Media',
    fechas: '451-1054',
    texto: 'Conversión de los pueblos de Europa, monacato, las grandes controversias con Oriente y la ruptura de 1054.',
    hitos: [
      { fecha: '589', texto: 'III Concilio de Toledo: conversión de los visigodos' },
      { fecha: '692', texto: 'Concilio Quinisexto (in Trullo)' },
      { fecha: '787', texto: 'Concilio de Nicea II' },
      { fecha: '867', texto: 'Cisma de Focio' },
      { fecha: '1054', texto: 'Ruptura entre Roma y Constantinopla' },
    ],
  },
  medieval: {
    nombre: 'Plena y baja Edad Media',
    fechas: '1054-1517',
    texto: 'Universidades y escolástica, órdenes mendicantes, concilios de unión con los griegos y Cisma de Occidente.',
    hitos: [
      { fecha: '1215', texto: 'IV Concilio de Letrán' },
      { fecha: '1264', texto: 'Santo Tomás escribe Contra los errores de los griegos' },
      { fecha: '1274', texto: 'II Concilio de Lyon' },
      { fecha: '1378-1417', texto: 'Cisma de Occidente' },
      { fecha: '1439', texto: 'Concilio de Florencia: unión con los griegos' },
    ],
  },
  reforma: {
    nombre: 'Reforma protestante y Concilio de Trento',
    fechas: '1517-1648',
    texto: 'Lutero, Zuinglio y Calvino; la respuesta del Concilio de Trento y la teología de controversia.',
    hitos: [
      { fecha: '1517', texto: 'Tesis de Lutero en Wittenberg' },
      { fecha: '1522', texto: 'Nuevo Testamento de Lutero, con Santiago al final' },
      { fecha: '1545-1563', texto: 'Concilio de Trento' },
      { fecha: '1547', texto: 'Decreto de Trento sobre la justificación' },
    ],
  },
  moderna: {
    nombre: 'Edad Moderna',
    fechas: '1648-1869',
    texto: 'Misiones en América y Asia, Ilustración, Revolución francesa y restauración de la vida de la Iglesia.',
    hitos: [
      { fecha: '1789', texto: 'Revolución francesa' },
      { fecha: '1854', texto: 'Dogma de la Inmaculada Concepción' },
    ],
  },
  vaticanoI: {
    nombre: 'Del Vaticano I al Vaticano II',
    fechas: '1869-1962',
    texto: 'Definición del primado y la infalibilidad, la cuestión social y la realeza de Cristo.',
    hitos: [
      { fecha: '1870', texto: 'Concilio Vaticano I: Dei Filius y Pastor aeternus' },
      { fecha: '1891', texto: 'Rerum novarum de León XIII' },
      { fecha: '1925', texto: 'Quas primas: la realeza de Cristo' },
      { fecha: '1950', texto: 'Dogma de la Asunción' },
    ],
  },
  actual: {
    nombre: 'El Vaticano II y la Iglesia actual',
    fechas: '1962-hoy',
    texto: 'El Concilio Vaticano II y su aplicación, el Catecismo y los pontificados recientes.',
    hitos: [
      { fecha: '1962-1965', texto: 'Concilio Vaticano II' },
      { fecha: '1992', texto: 'Catecismo de la Iglesia Católica' },
    ],
  },
} as const;

export type Epoca = keyof typeof EPOCAS;

/** Documentales resumidos para preparar la sección (canal Distinguo). */
export const DOCUMENTALES = {
  1: { titulo: 'History PROVES Catholicism', id: 'BB4YR9R74eg' },
  2: { titulo: 'The EARLIEST Church was Catholic', id: 'XFjf-2P2lk0' },
  3: { titulo: 'This Video WILL Make you Catholic', id: 'lUE4lGwgt3k' },
  4: { titulo: 'This Will END ALL of Protestantism', id: 'vA8-T5R8zDY' },
} as const;

/** Enlace a un documental en un minuto concreto («2:13:05» o «45:00»). */
export function enlaceDocumental(n: keyof typeof DOCUMENTALES, tramo: string) {
  const s = tramo.split(':').map(Number).reduce((a, b) => a * 60 + b, 0);
  return `https://www.youtube.com/watch?v=${DOCUMENTALES[n].id}&t=${s}s`;
}

/** Agrupación de las objeciones en la portada (clave del campo `grupo`). */
export const GRUPOS = {
  papado: { nombre: 'El papado y la autoridad de la Iglesia', texto: 'Roma, los concilios y el gobierno de la Iglesia a lo largo de los siglos.' },
  escritura: { nombre: 'Escritura, Tradición y canon', texto: 'Cómo se formó la Biblia, cómo se leyó y qué papel tuvo la Tradición.' },
  padres: { nombre: 'Los Padres y los primeros siglos', texto: 'Qué creían y practicaban los cristianos de la Iglesia antigua.' },
  oriente: { nombre: 'Oriente y ecumenismo', texto: 'Las relaciones con las Iglesias orientales y con las demás confesiones.' },
  fe: { nombre: 'María, sacramentos y justificación', texto: 'Doctrinas y disciplinas cuya historia se discute.' },
  mitos: { nombre: 'Mitos y leyendas negras', texto: 'Lo que casi todo el mundo «sabe» de la Iglesia y conviene comprobar.' },
} as const;
export type Grupo = keyof typeof GRUPOS;
