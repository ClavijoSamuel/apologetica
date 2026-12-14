// Enlaces entre la Biblia Apologética (fichas y lecturas de los Padres) y el texto de la Biblia Straubinger.
import { LIBROS, type Libro as LibroApo, type Ficha, type TextoPadre } from '../data/biblia';
import { libro as straubinger, salmoVulgata } from './biblia';
import { url } from './url';

export interface Lugar { slug: string; cap: string; v?: number; href: string }

const OTRAS = new Map(LIBROS.map((l) => [l.abreviatura, l.slug]));

/** Primer capítulo y versículo de un pasaje («Mt 16,13-19 (con…)», «Sal 22,2 (Vg 21)») en la Straubinger. */
export function ubicar(l: LibroApo, pasaje: string): Lugar | null {
  const m = pasaje.match(/^((?:\d )?[^\s\d,]+)\s+(\d+)(?:,(\d+))?([^;(]*)/);
  if (!m) return null;
  const [, abr, c, v, resto] = m;
  if (abr !== l.abreviatura && OTRAS.has(abr)) return null; // el pasaje es de otro libro
  if (!v && /^\s*[–-]\s*\d/.test(resto)) return null; // libro entero o varios capítulos
  const s = straubinger(l.slug);
  if (!s) return null;
  const vg = pasaje.match(/\(Vg (\d+)\)/);
  const cap = l.slug === 'salmos' ? (vg ? vg[1] : salmoVulgata(Number(c))[0]) : c;
  const capitulo = s.capitulos.find((x) => x.id === cap);
  if (!capitulo) return null;
  const n = v ? Number(v) : undefined;
  const ancla = n && capitulo.html.includes(`id="${l.slug}-c${cap}v${n}"`) ? `#${l.slug}-c${cap}v${n}` : '';
  return { slug: l.slug, cap, v: ancla ? n : undefined, href: url(`/biblia-straubinger/${l.slug}/${cap}/`) + ancla };
}

export interface Nota {
  id: string; v?: number; pasaje: string;
  tipo: 'ficha' | 'padre';
  titulo: string; enlace: string;
  ficha?: Ficha; padre?: TextoPadre;
}

const porCapitulo = new Map<string, Nota[]>();
for (const l of LIBROS) {
  const poner = (lugar: Lugar | null, nota: Omit<Nota, 'v'>) => {
    if (!lugar) return;
    const k = `${lugar.slug}/${lugar.cap}`;
    if (!porCapitulo.has(k)) porCapitulo.set(k, []);
    porCapitulo.get(k)!.push({ ...nota, v: lugar.v });
  };
  for (const f of l.fichas) {
    poner(ubicar(l, f.pasaje), { id: `ba-${l.slug}-${f.n}`, pasaje: f.pasaje, tipo: 'ficha', titulo: f.tema, enlace: url(`/biblioteca/biblia-apologetica/${l.slug}#ficha-${f.n}`), ficha: f });
  }
  (l.patristica ?? []).forEach((t, i) => {
    poner(ubicar(l, t.pasaje), { id: `bp-${l.slug}-${i}`, pasaje: t.pasaje, tipo: 'padre', titulo: t.autor, enlace: url(`/biblioteca/biblia-apologetica/${l.slug}#lectura-${i}`), padre: t });
  });
}
for (const lista of porCapitulo.values()) lista.sort((a, b) => (a.v ?? 0) - (b.v ?? 0));

/** Notas de la Biblia Apologética que caen en un capítulo de la Straubinger. */
export const notasDe = (slug: string, cap: string) => porCapitulo.get(`${slug}/${cap}`) ?? [];

/** Inserta en el texto una marca junto a cada versículo comentado. */
export function marcar(html: string, slug: string, cap: string, notas: Nota[]) {
  const vistos = new Set<number>();
  for (const n of notas) {
    if (!n.v || vistos.has(n.v)) continue;
    vistos.add(n.v);
    const id = `${slug}-c${cap}v${n.v}`;
    const destino = notas.find((x) => x.v === n.v)!.id;
    html = html.replace(new RegExp(`(<span class="n" id="${id}">\\d+</span>)`), `$1<a class="ba-marca" href="#${destino}" title="Comentario de la Biblia Apologética">✠</a>`);
  }
  return html;
}
