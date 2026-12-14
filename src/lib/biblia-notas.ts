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

// ---- Índice de Padres ----
import { AUTORES } from '../data/biblia/padres';
import { normalizar } from './url';

export interface Cita { libro: LibroApo; pasaje: string; texto: TextoPadre; enlace: string; ficha?: Ficha }
export const slugAutor = (a: string) => normalizar(a).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const citas = new Map<string, Cita[]>();
for (const l of LIBROS) {
  const poner = (c: Cita) => { if (!citas.has(c.texto.autor)) citas.set(c.texto.autor, []); citas.get(c.texto.autor)!.push(c); };
  for (const f of l.fichas) for (const t of f.padres ?? []) poner({ libro: l, pasaje: f.pasaje, texto: t, ficha: f, enlace: url(`/biblioteca/biblia-apologetica/${l.slug}#ficha-${f.n}`) });
  (l.patristica ?? []).forEach((t, i) => poner({ libro: l, pasaje: t.pasaje, texto: t, enlace: url(`/biblioteca/biblia-apologetica/${l.slug}#lectura-${i}`) }));
}

/** Autores en orden cronológico, con sus citas. */
export const PADRES = [...citas.entries()]
  .map(([nombre, lista]) => ({ nombre, slug: slugAutor(nombre), info: AUTORES[nombre], citas: lista }))
  .sort((a, b) => (a.info?.año ?? 9999) - (b.info?.año ?? 9999) || a.nombre.localeCompare(b.nombre));

// ---- Citas contenidas en un pasaje (para el buscador por cita) ----
const ABR = new Map(LIBROS.map((l) => [l.abreviatura, l.slug]));
for (const [alias, slug] of [['Dn', 'daniel'], ['Jer', 'jeremias'], ['Lev', 'levitico']]) ABR.set(alias, slug);

export interface Ref { slug: string; c: number; v1?: number; v2?: number }

/** Todas las referencias de un pasaje: «Mt 16,13-19 (con Is 22,20-22; Jn 1,42)» → Mt 16,13-19; Is 22,20-22; Jn 1,42. */
export function referencias(pasaje: string, abrInicial: string): Ref[] {
  const out: Ref[] = [];
  let actual = ABR.get(abrInicial);
  const re = /(?:((?:\d )?[A-ZÁÉÍÓÚ][a-záéíóúñ]+)\s+)?(\d+)(?:,(\d+)(?:\s*-\s*(\d+))?)?/g;
  for (const m of pasaje.matchAll(re)) {
    const [, abr, c, v1, v2] = m;
    if (abr) {
      if (!ABR.has(abr)) { actual = undefined; continue; }
      actual = ABR.get(abr);
    }
    if (!actual) continue;
    out.push({ slug: actual, c: Number(c), v1: v1 ? Number(v1) : undefined, v2: v2 ? Number(v2) : v1 ? Number(v1) : undefined });
  }
  return out;
}
