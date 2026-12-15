/**
 * Biblia Apologética: un archivo JSON por libro en esta carpeta (misma forma
 * que genesis.json). Se cargan todos solos y se ordenan según CANON.
 */
const ARCHIVOS = import.meta.glob<{ default: unknown }>('./*.json', { eager: true });

export type Nivel = 'solido' | 'complementario' | 'fragil';
export type Tema =
  | 'escritura' | 'iglesia' | 'pedro' | 'sacerdocio' | 'eucaristia' | 'bautismo' | 'penitencia'
  | 'matrimonio' | 'justificacion' | 'maria' | 'santos' | 'culto' | 'difuntos' | 'cristo' | 'moral';

/** Temas doctrinales, en el orden en que se presentan. */
export const TEMAS: Record<Tema, { nombre: string; descripcion: string }> = {
  cristo: { nombre: 'Cristo y la Trinidad', descripcion: 'La divinidad del Hijo, la encarnación y la lectura cristológica del Antiguo Testamento.' },
  escritura: { nombre: 'Escritura, Tradición y canon', descripcion: 'Sola Scriptura, la Tradición apostólica, la interpretación de la Biblia y los libros deuterocanónicos.' },
  iglesia: { nombre: 'La Iglesia y su autoridad', descripcion: 'Una Iglesia visible, su unidad, la sucesión apostólica y la autoridad para enseñar.' },
  pedro: { nombre: 'Pedro y el papado', descripcion: 'El primado de Pedro y su continuidad en la Iglesia.' },
  sacerdocio: { nombre: 'Sacerdocio y ministerio', descripcion: 'Sacerdocio común y ministerial, obispos, presbíteros y diáconos, celibato.' },
  eucaristia: { nombre: 'Eucaristía y sacrificio', descripcion: 'La presencia real de Cristo y la misa como sacrificio.' },
  bautismo: { nombre: 'Bautismo y sacramentos', descripcion: 'Bautismo, bautismo de niños, confirmación, unción de los enfermos y signos sacramentales.' },
  penitencia: { nombre: 'Penitencia y perdón', descripcion: 'La confesión, la pena temporal, las indulgencias, el ayuno y la limosna.' },
  justificacion: { nombre: 'Gracia, fe y justificación', descripcion: 'Fe y obras, mérito, libertad humana, perseverancia y salvación.' },
  maria: { nombre: 'La Virgen María', descripcion: 'Madre de Dios, virginidad perpetua, Inmaculada, Asunción y realeza.' },
  santos: { nombre: 'Santos, ángeles e intercesión', descripcion: 'La comunión de los santos, su intercesión, los ángeles y las reliquias.' },
  culto: { nombre: 'Culto, imágenes y liturgia', descripcion: 'Imágenes sagradas, adoración y veneración, liturgia, fiestas y gestos del culto.' },
  difuntos: { nombre: 'Difuntos y últimas realidades', descripcion: 'El purgatorio, la oración por los difuntos, el juicio y la resurrección.' },
  matrimonio: { nombre: 'Matrimonio y sexualidad', descripcion: 'Indisolubilidad, divorcio, virginidad consagrada y moral sexual.' },
  moral: { nombre: 'Moral y vida cristiana', descripcion: 'La ley moral, los mandamientos, los votos y la vida del creyente.' },
};

/** Preguntas frecuentes que llevan directamente a una ficha. */
export const PREGUNTAS: { pregunta: string; libro: string; ficha: number }[] = [
  { pregunta: '¿Fundó Cristo su Iglesia sobre Pedro?', libro: 'mateo', ficha: 1 },
  { pregunta: '¿Es la Eucaristía el cuerpo de Cristo o un símbolo?', libro: 'juan', ficha: 1 },
  { pregunta: '¿Repite la misa el sacrificio de la cruz?', libro: 'hebreos', ficha: 1 },
  { pregunta: '¿Nos salva solo la fe?', libro: 'santiago', ficha: 1 },
  { pregunta: '¿Basta la Biblia sola?', libro: '2-tesalonicenses', ficha: 1 },
  { pregunta: '¿Por qué la Biblia católica tiene más libros?', libro: '2-cronicas', ficha: 3 },
  { pregunta: '¿Por qué confesarse con un sacerdote?', libro: 'juan', ficha: 3 },
  { pregunta: '¿Está el purgatorio en la Biblia?', libro: '1-corintios', ficha: 1 },
  { pregunta: '¿Se puede pedir la intercesión de los santos?', libro: 'apocalipsis', ficha: 1 },
  { pregunta: '¿Tuvo María otros hijos?', libro: 'mateo', ficha: 3 },
  { pregunta: '¿Prohíbe la Biblia las imágenes?', libro: 'exodo', ficha: 9 },
  { pregunta: '¿Hay que bautizar a los niños?', libro: 'hechos', ficha: 3 },
  { pregunta: '¿Por qué llamar «padre» a un sacerdote?', libro: 'mateo', ficha: 6 },
  { pregunta: '¿Permite Jesús el divorcio?', libro: 'mateo', ficha: 8 },
];
/** Texto breve de un Padre de la Iglesia, cotejado con una edición publicada. */
export interface TextoPadre {
  autor: string; obra: string; ref: string;
  /** Traducción española del pasaje (a partir de la edición enlazada). */
  texto: string;
  /** Enlace al texto completo (opcional si no hay edición libre en línea). */
  url?: string;
  nota?: string;
  /** Resumen editorial (no es cita) de lo que el autor dice justo antes, para entender un texto breve. */
  contexto?: string;
}
export interface Ficha {
  n: number; pasaje: string; tema: string; fuerza: string; nivel: Nivel;
  objecion: string; respuesta: string; apoyo: string; replica: string;
  /** Alcance del argumento: qué prueba el pasaje por sí solo y dónde está su fuerza (redacción impersonal). */
  alcance?: string;
  /** Temas doctrinales de la ficha (véase TEMAS), para el índice por temas. */
  temas?: Tema[];
  padres?: TextoPadre[];
}
export interface Libro {
  slug: string; libro: string; abreviatura: string; seccion: string;
  titulo: string; subtitulo: string; autor: string;
  fichas: Ficha[];
  descartados?: { pasaje: string; motivo: string }[];
  solidos?: { pasaje: string; porque: string; ficha?: number }[];
  /** Título del bloque de «solidos» (por defecto, «Los pasajes más sólidos»). */
  solidosTitulo?: string;
  /** Lectura patrística del libro: textos de los Padres sobre pasajes no necesariamente polémicos. */
  patristica?: (TextoPadre & { pasaje: string })[];
}


export const NIVELES: Record<Nivel, { nombre: string; explicacion: string }> = {
  solido: { nombre: 'Apoyo directo', explicacion: 'El texto afirma de forma directa lo que se sostiene.' },
  complementario: { nombre: 'Apoyo convergente', explicacion: 'El texto aporta una base que se completa con otros pasajes o con la Tradición.' },
  fragil: { nombre: 'Apoyo indirecto', explicacion: 'El texto, por sí solo, no basta para probar la tesis; se recoge por su uso en la tradición o en el debate.' },
};

// Orden canónico de los libros (para la portada de la sección)
export const CANON = [
  ['Pentateuco', ['Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio']],
  ['Históricos', ['Josué', 'Jueces', 'Rut', '1 Samuel', '2 Samuel', '1 Reyes', '2 Reyes', '1 Crónicas', '2 Crónicas', 'Esdras', 'Nehemías', 'Tobías', 'Judit', 'Ester', '1 Macabeos', '2 Macabeos']],
  ['Sapienciales', ['Job', 'Salmos', 'Proverbios', 'Eclesiastés', 'Cantar de los Cantares', 'Sabiduría', 'Eclesiástico']],
  ['Proféticos', ['Isaías', 'Jeremías', 'Lamentaciones', 'Baruc', 'Ezequiel', 'Daniel', 'Oseas', 'Joel', 'Amós', 'Abdías', 'Jonás', 'Miqueas', 'Nahúm', 'Habacuc', 'Sofonías', 'Ageo', 'Zacarías', 'Malaquías']],
  ['Evangelios y Hechos', ['Mateo', 'Marcos', 'Lucas', 'Juan', 'Hechos']],
  ['Cartas y Apocalipsis', ['Romanos', '1 Corintios', '2 Corintios', 'Gálatas', 'Efesios', 'Filipenses', 'Colosenses', '1 Tesalonicenses', '2 Tesalonicenses', '1 Timoteo', '2 Timoteo', 'Tito', 'Filemón', 'Hebreos', 'Santiago', '1 Pedro', '2 Pedro', '1 Juan', '2 Juan', '3 Juan', 'Judas', 'Apocalipsis']],
] as const;

const ORDEN: string[] = CANON.flatMap(([, libros]) => [...libros]);
export const LIBROS: Libro[] = Object.values(ARCHIVOS)
  .map((m) => m.default as Libro)
  .sort((a, b) => ORDEN.indexOf(a.libro) - ORDEN.indexOf(b.libro));
