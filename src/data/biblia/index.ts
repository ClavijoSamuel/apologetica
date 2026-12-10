/**
 * Biblia Apologética: un archivo JSON por libro en esta carpeta.
 * Para añadir un libro nuevo, crear p. ej. exodo.json con la misma forma que
 * genesis.json e importarlo abajo en LIBROS.
 */
import genesis from './genesis.json';
import exodo from './exodo.json';
import levitico from './levitico.json';
import numeros from './numeros.json';
import deuteronomio from './deuteronomio.json';
import josue from './josue.json';
import jueces from './jueces.json';
import rut from './rut.json';
import samuel1 from './1-samuel.json';
import samuel2 from './2-samuel.json';
import reyes1 from './1-reyes.json';
import reyes2 from './2-reyes.json';
import cronicas1 from './1-cronicas.json';
import cronicas2 from './2-cronicas.json';
import esdras from './esdras.json';
import nehemias from './nehemias.json';
import tobias from './tobias.json';

export type Nivel = 'solido' | 'complementario' | 'fragil';
export interface Ficha {
  n: number; pasaje: string; tema: string; fuerza: string; nivel: Nivel;
  objecion: string; respuesta: string; apoyo: string; replica: string;
}
export interface Libro {
  slug: string; libro: string; abreviatura: string; seccion: string;
  titulo: string; subtitulo: string; autor: string;
  fichas: Ficha[];
  descartados?: { pasaje: string; motivo: string }[];
  solidos?: { pasaje: string; porque: string; ficha?: number }[];
  /** Título del bloque de «solidos» (por defecto, «Los pasajes más sólidos»). */
  solidosTitulo?: string;
}

export const LIBROS = [
  genesis, exodo, levitico, numeros, deuteronomio, josue, jueces, rut, samuel1, samuel2, reyes1, reyes2, cronicas1, cronicas2, esdras, nehemias, tobias,
] as Libro[];

export const NIVELES: Record<Nivel, { nombre: string; explicacion: string }> = {
  solido: { nombre: 'Sólido', explicacion: 'El texto afirma directamente lo que se sostiene.' },
  complementario: { nombre: 'Complementario', explicacion: 'El texto aporta una base que necesita otros pasajes o la Tradición para sostener la doctrina.' },
  fragil: { nombre: 'Frágil', explicacion: 'El texto, por sí solo, no demuestra la tesis; conviene usarlo con cautela o sustituirlo por mejores textos.' },
};

// Orden canónico de los libros (para la portada de la sección)
export const CANON = [
  ['Pentateuco', ['Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio']],
  ['Históricos', ['Josué', 'Jueces', 'Rut', '1 Samuel', '2 Samuel', '1 Reyes', '2 Reyes', '1 Crónicas', '2 Crónicas', 'Esdras', 'Nehemías', 'Tobías', 'Judit', 'Ester', '1 Macabeos', '2 Macabeos']],
  ['Sapienciales', ['Job', 'Salmos', 'Proverbios', 'Eclesiastés', 'Cantar de los Cantares', 'Sabiduría', 'Eclesiástico']],
  ['Proféticos', ['Isaías', 'Jeremías', 'Lamentaciones', 'Baruc', 'Ezequiel', 'Daniel', 'Oseas', 'Joel', 'Amós', 'Abdías', 'Jonás', 'Miqueas', 'Nahún', 'Habacuc', 'Sofonías', 'Ageo', 'Zacarías', 'Malaquías']],
  ['Evangelios y Hechos', ['Mateo', 'Marcos', 'Lucas', 'Juan', 'Hechos']],
  ['Cartas y Apocalipsis', ['Romanos', '1 Corintios', '2 Corintios', 'Gálatas', 'Efesios', 'Filipenses', 'Colosenses', '1 Tesalonicenses', '2 Tesalonicenses', '1 Timoteo', '2 Timoteo', 'Tito', 'Filemón', 'Hebreos', 'Santiago', '1 Pedro', '2 Pedro', '1 Juan', '2 Juan', '3 Juan', 'Judas', 'Apocalipsis']],
] as const;
