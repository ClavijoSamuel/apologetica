import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { EPOCAS, DOCUMENTALES, GRUPOS } from './data/historia';

/** Tipos de recurso de la biblioteca. */
export const TIPOS = {
  documento: { nombre: 'Documento', plural: 'Documentos', signo: '✠' },
  libro: { nombre: 'Libro', plural: 'Libros', signo: '❦' },
  infografia: { nombre: 'Infografía', plural: 'Infografías', signo: '✦' },
  articulo: { nombre: 'Artículo', plural: 'Artículos', signo: '✒' },
} as const;

/** Temas disponibles. Para añadir uno nuevo, basta con escribirlo aquí. */
export const TEMAS = [
  'Magisterio',
  'Sagrada Escritura',
  'Patrística',
  'Apologética',
  'Liturgia',
  'Espiritualidad',
  'Historia de la Iglesia',
  'Moral',
  'Mariología',
] as const;

const biblioteca = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/biblioteca' }),
  schema: z.object({
    titulo: z.string(),
    tipo: z.enum(Object.keys(TIPOS) as [keyof typeof TIPOS, ...(keyof typeof TIPOS)[]]),
    tema: z.enum(TEMAS),
    /** Sección especial de la biblioteca en la que aparece. */
    seccion: z.enum(['doctrinas']).optional(),
    autor: z.string(),
    /** Año o fecha de la obra (texto libre: «1907», «s. IV»…). */
    epoca: z.string().optional(),
    /** Fecha en que se añadió a la web (para ordenar por novedad). */
    fecha: z.coerce.date(),
    descripcion: z.string(),
    /** Imagen de portada en /public/img (opcional; si no hay, se dibuja una). */
    portada: z.string().optional(),
    /** PDF o EPUB descargable, en /public/descargas o en una web externa. */
    descarga: z.string().optional(),
    /** Enlace para leer en línea (Vaticano, Wikisource…) o página interna. */
    enlace: z.string().optional(),
    etiquetas: z.array(z.string()).default([]),
    destacado: z.boolean().default(false),
    /** Artículo propio basado en otro: autor, título y enlace del original. */
    fuente: z
      .object({
        autor: z.string(),
        titulo: z.string(),
        sitio: z.string(),
        url: z.string(),
        fecha: z.coerce.string().optional(),
        nota: z.string().optional(),
      })
      .optional(),
    /** Otras fuentes del mismo artículo, además de la principal. */
    otrasFuentes: z.array(z.object({ autor: z.string(), titulo: z.string(), sitio: z.string(), url: z.string() })).default([]),
    /** Enlaces internos para seguir leyendo (ruta sin la base, p. ej. /biblioteca/…). */
    verTambien: z.array(z.object({ texto: z.string(), ruta: z.string() })).default([]),
    /** Temas de la Biblia Apologética que trata (claves de TEMAS en src/data/biblia): enlaza desde sus fichas. */
    temasBiblia: z.array(z.string()).default([]),
  }),
});

const anuncios = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/anuncios' }),
  schema: z.object({
    titulo: z.string(),
    fecha: z.coerce.date(),
    /** Si se indica, el anuncio deja de mostrarse después de esa fecha. */
    caduca: z.coerce.date().optional(),
    enlace: z.string().optional(),
    textoEnlace: z.string().optional(),
    fijado: z.boolean().default(false),
  }),
});

const devocionario = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/devocionario' }),
  schema: z.object({
    titulo: z.string(),
    latin: z.string().optional(),
    categoria: z.enum([
      'Oraciones fundamentales', 'Oraciones a la Virgen', 'Santo Rosario', 'Oraciones diversas', 'Examen de conciencia',
      'Letanías', 'Coronillas', 'Devociones clásicas', 'Santísimo Sacramento', 'Sagrado Corazón y Divina Misericordia',
      'Penitencia y confesión', 'Espíritu Santo', 'Santos Ángeles', 'Por los difuntos', 'Por la Iglesia',
      'San José y los santos', 'Oraciones de los santos', 'Novenas',
    ]),
    orden: z.number().default(100),
    // Posición en «Las oraciones de cada día», la sección preferente de la portada del devocionario.
    destacada: z.number().optional(),
    resumen: z.string(),
  }),
});

/** Historia de la Iglesia: principios para leerla y objeciones históricas con su respuesta. */
const historia = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/historia' }),
  schema: z.object({
    titulo: z.string(),
    tipo: z.enum(['principio', 'objecion', 'personaje']),
    orden: z.number().default(100),
    resumen: z.string(),
    /** Época de la línea del tiempo a la que pertenece (objeciones). */
    epoca: z.enum(Object.keys(EPOCAS) as [string, ...string[]]).optional(),
    /** Fecha o años del hecho discutido («359», «417-418»). */
    fecha: z.string().optional(),
    /** Grupo temático en la portada (solo en tipo «objecion»). */
    grupo: z.enum(Object.keys(GRUPOS) as [string, ...string[]]).optional(),
    /** Respuesta en pocas líneas, antes del desarrollo (solo en tipo «objecion»). */
    breve: z.string().optional(),
    /** La objeción, formulada con honradez (solo en tipo «objecion»). */
    objecion: z.string().optional(),
    /** Límites del argumento, en tono impersonal. */
    alcance: z.string().optional(),
    /** Fuentes y ediciones citadas, con enlace cuando lo hay. */
    fuentes: z.array(z.object({ texto: z.string(), url: z.string().optional() })).default([]),
    /** Documentales de referencia (n.º de DOCUMENTALES) y minuto en que empieza el tema. */
    documentales: z
      .array(z.object({ n: z.number().refine((n) => n in DOCUMENTALES), desde: z.string() }))
      .default([]),
    verTambien: z.array(z.object({ texto: z.string(), ruta: z.string() })).default([]),
    /** Personajes: nombre breve para tarjetas y listas («San Optato»). */
    nombre: z.string().optional(),
    /** Personajes: textos que, si aparecen en otra página de la sección, la enlazan («Optato»). */
    buscar: z.array(z.string()).default([]),
    /** Temas doctrinales que trata (claves de TEMAS en src/data/biblia): la página aparece en /temas/<tema>. */
    temas: z.array(z.string()).default([]),
  }),
});

export const collections = { biblioteca, anuncios, devocionario, historia };
