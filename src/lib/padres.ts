/**
 * Una sola ficha por Padre. Si un Padre citado en la Biblia Apologética tiene además
 * página de personaje en Historia de la Iglesia (mismo nombre), esa página es su ficha:
 * reúne la biografía y todos sus textos sobre la Escritura. Si no, la ficha es la
 * página de la Biblia Apologética.
 */
import { getCollection } from 'astro:content';
import { PADRES, slugAutor } from './biblia-notas';
import { url } from './url';

const personajes = await getCollection('historia', (e) => e.data.tipo === 'personaje');
const historiaDe = new Map(personajes.map((p) => [p.data.nombre ?? p.data.titulo, p.id]));

/** Página de personaje en Historia para este autor, si la hay. */
export const personajeDe = (autor: string) => historiaDe.get(autor);

/** Enlace a la ficha única de un autor. */
export const hrefPadre = (autor: string) => {
  const id = historiaDe.get(autor);
  return id ? url(`/historia/${id}`) : url(`/biblioteca/biblia-apologetica/padres/${slugAutor(autor)}`);
};

/** Datos y textos de un autor en la Biblia Apologética (por su nombre). */
export const padreDe = (autor: string) => PADRES.find((p) => p.nombre === autor);
