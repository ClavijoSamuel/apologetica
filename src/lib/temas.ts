/**
 * Temas comunes a toda la web. Los 15 temas de la Biblia Apologética (TEMAS) clasifican
 * también la Biblioteca (temasBiblia) y la Historia de la Iglesia (temas). Cada contenido
 * vive en su sección; las páginas /temas/<tema> y /preguntas solo lo reúnen y lo enlazan.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { LIBROS, TEMAS, PREGUNTAS, type Tema, type Ficha, type Libro } from '../data/biblia';
import { AUTORES } from '../data/biblia/padres';
import { hrefPadre } from './padres';
import { url } from './url';

export const CLAVES = Object.keys(TEMAS) as Tema[];
export { TEMAS };
export type { Tema };

type Recurso = CollectionEntry<'biblioteca'>;
type Pagina = CollectionEntry<'historia'>;

const biblioteca = (await getCollection('biblioteca')).sort((a, b) => a.data.fecha.valueOf() - b.data.fecha.valueOf());
const historia = (await getCollection('historia')).sort((a, b) => a.data.orden - b.data.orden);

/** Pasaje sin los paralelos entre paréntesis: «1 Cor 3,10-15 (con …)» → «1 Cor 3,10-15». */
const pasajeCorto = (p: string) => p.replace(/\s*\(.*$/, '');

export interface Pregunta { pregunta: string; href: string; origen: 'Biblia' | 'Historia'; detalle: string; temas: Tema[] }

/** Todas las preguntas frecuentes de la web: las de la Biblia Apologética y las objeciones históricas. */
export const PREGUNTAS_TODAS: Pregunta[] = [
  ...PREGUNTAS.flatMap((q) => {
    const l = LIBROS.find((x) => x.slug === q.libro);
    const f = l?.fichas.find((x) => x.n === q.ficha);
    return l && f
      ? [{ pregunta: q.pregunta, href: url(`/biblioteca/biblia-apologetica/${l.slug}#ficha-${f.n}`), origen: 'Biblia' as const, detalle: pasajeCorto(f.pasaje), temas: f.temas ?? [] }]
      : [];
  }),
  ...historia
    .filter((p) => p.data.tipo === 'objecion')
    .map((p) => ({
      pregunta: p.data.titulo,
      href: url(`/historia/${p.id}`),
      origen: 'Historia' as const,
      detalle: p.data.fecha ? `Objeción histórica · ${p.data.fecha}` : 'Objeción histórica',
      temas: p.data.temas as Tema[],
    })),
];

export interface FichaDeTema { libro: Libro; f: Ficha; href: string; pasaje: string }
export interface PadreDeTema { nombre: string; href: string; textos: number; año: number }

export interface Contenido {
  /** Tratados de «Doctrinas explicadas»: lo que enseña la Iglesia. */
  doctrinas: Recurso[];
  preguntas: Pregunta[];
  fichas: FichaDeTema[];
  /** Hasta seis fichas para empezar: primero las de apoyo directo. */
  destacadas: FichaDeTema[];
  padres: PadreDeTema[];
  /** Artículos de la Biblioteca sobre los Padres. */
  patristica: Recurso[];
  /** Objeciones y principios de Historia de la Iglesia, y artículos históricos de la Biblioteca. */
  historia: Pagina[];
  historiaBiblioteca: Recurso[];
  /** Otras lecturas de la Biblioteca. */
  otras: Recurso[];
}

const cache = new Map<Tema, Contenido>();

export function contenidoDe(t: Tema): Contenido {
  if (cache.has(t)) return cache.get(t)!;
  const deTema = biblioteca.filter((r) => r.data.temasBiblia.includes(t));
  const doctrinas = deTema.filter((r) => r.data.seccion === 'doctrinas');
  const resto = deTema.filter((r) => r.data.seccion !== 'doctrinas');
  const fichas = LIBROS.flatMap((libro) =>
    libro.fichas
      .filter((f) => f.temas?.includes(t))
      .map((f) => ({ libro, f, href: url(`/biblioteca/biblia-apologetica/${libro.slug}#ficha-${f.n}`), pasaje: pasajeCorto(f.pasaje) })),
  );
  const destacadas = [...fichas.filter((x) => x.f.nivel === 'solido'), ...fichas.filter((x) => x.f.nivel !== 'solido')].slice(0, 6);
  const cuenta = new Map<string, number>();
  for (const { f } of fichas) for (const p of f.padres ?? []) cuenta.set(p.autor, (cuenta.get(p.autor) ?? 0) + 1);
  const padres = [...cuenta.entries()]
    .map(([nombre, textos]) => ({ nombre, textos, href: hrefPadre(nombre), año: AUTORES[nombre]?.año ?? 9999 }))
    .sort((a, b) => a.año - b.año || a.nombre.localeCompare(b.nombre, 'es'));
  const c: Contenido = {
    doctrinas,
    preguntas: PREGUNTAS_TODAS.filter((q) => q.temas.includes(t)),
    fichas,
    destacadas,
    padres,
    patristica: resto.filter((r) => r.data.tema === 'Patrística'),
    historia: historia.filter((p) => p.data.tipo !== 'personaje' && (p.data.temas as Tema[]).includes(t)),
    historiaBiblioteca: resto.filter((r) => r.data.tema === 'Historia de la Iglesia'),
    otras: resto.filter((r) => r.data.tema !== 'Patrística' && r.data.tema !== 'Historia de la Iglesia'),
  };
  cache.set(t, c);
  return c;
}
