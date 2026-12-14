/**
 * Lecturas de la biblioteca relacionadas con cada ficha de la Biblia Apologética:
 * primero las que enlazan esa ficha expresamente (verTambien), después los tratados
 * de «Doctrinas explicadas» y los artículos que tratan alguno de sus temas (temasBiblia).
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Ficha, Tema } from '../data/biblia';
import { url } from './url';

export interface Lectura { titulo: string; href: string; clase: string; directa: boolean }
type Entrada = CollectionEntry<'biblioteca'>;

const entradas = (await getCollection('biblioteca')).sort((a, b) => a.data.titulo.localeCompare(b.data.titulo, 'es'));
const clase = (e: Entrada) => (e.data.seccion === 'doctrinas' ? 'Doctrinas explicadas' : e.data.tipo === 'articulo' ? 'Artículo' : 'Documento');
const lectura = (e: Entrada, directa: boolean): Lectura => ({ titulo: e.data.titulo, href: url(`/biblioteca/${e.id}`), clase: clase(e), directa });

/** Clave «libro#ficha-n» → entradas que la enlazan expresamente. */
const directas = new Map<string, Entrada[]>();
for (const e of entradas) {
  for (const v of e.data.verTambien) {
    const m = v.ruta.match(/^\/biblioteca\/biblia-apologetica\/([a-z0-9-]+)#ficha-(\d+)$/);
    if (!m) continue;
    const k = `${m[1]}#ficha-${m[2]}`;
    directas.set(k, [...(directas.get(k) ?? []), e]);
  }
}

/** Entradas que tratan un tema: primero los tratados, luego los artículos. */
export function lecturasDeTema(tema: Tema): Lectura[] {
  const de = entradas.filter((e) => e.data.temasBiblia.includes(tema));
  return [...de.filter((e) => e.data.seccion === 'doctrinas'), ...de.filter((e) => e.data.seccion !== 'doctrinas')].map((e) => lectura(e, false));
}

/** Lecturas para una ficha (máximo `max`), sin repetir. */
export function lecturasDeFicha(libro: string, f: Pick<Ficha, 'n' | 'temas'>, max = 4): Lectura[] {
  const vistas = new Set<string>();
  const out: Lectura[] = [];
  const meter = (l: Lectura) => { if (!vistas.has(l.href) && out.length < max) { vistas.add(l.href); out.push(l); } };
  (directas.get(`${libro}#ficha-${f.n}`) ?? []).forEach((e) => meter(lectura(e, true)));
  const temas = f.temas ?? [];
  // Un tratado por tema antes que los artículos, para que cada tema quede representado.
  temas.forEach((t) => lecturasDeTema(t).filter((l) => l.clase === 'Doctrinas explicadas').forEach(meter));
  temas.forEach((t) => lecturasDeTema(t).filter((l) => l.clase !== 'Doctrinas explicadas').forEach(meter));
  return out;
}
