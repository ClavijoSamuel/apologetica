/**
 * Biblia Apologética: un archivo JSON por libro en esta carpeta (misma forma
 * que genesis.json). Se cargan todos solos y se ordenan según CANON.
 */
const ARCHIVOS = import.meta.glob<{ default: unknown }>('./*.json', { eager: true });

export type Nivel = 'solido' | 'complementario' | 'fragil';
/** Texto breve de un Padre de la Iglesia, cotejado con una edición publicada. */
export interface TextoPadre {
  autor: string; obra: string; ref: string;
  /** Traducción española del pasaje (a partir de la edición enlazada). */
  texto: string;
  /** Enlace al texto completo (opcional si no hay edición libre en línea). */
  url?: string;
  nota?: string;
}
export interface Ficha {
  n: number; pasaje: string; tema: string; fuerza: string; nivel: Nivel;
  objecion: string; respuesta: string; apoyo: string; replica: string;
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
