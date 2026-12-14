// Biblia de Straubinger: datos, pasajes y lecturas del plan anual.
import indice from '../data/straubinger/_indice.json';
import { url, normalizar } from './url';

export interface Capitulo { id: string; etiqueta: string; html: string; notas: string[][] }
export interface Libro { slug: string; nombre: string; testamento: string; capitulos: Capitulo[] }

const ficheros = import.meta.glob<Libro>(['../data/straubinger/*.json', '!../data/straubinger/_indice.json'], { eager: true, import: 'default' });
const porSlug = new Map(Object.values(ficheros).map((l) => [l.slug, l]));

export { indice };
export const libros: Libro[] = indice.map((i) => porSlug.get(i.slug)!);
export const libro = (slug: string) => porSlug.get(slug)!;
export const enlazar = (html: string) => html.replaceAll('href="@/', `href="${url('/biblia-straubinger/')}`);

export const CREDITO = 'Traducción de los textos originales y comentarios de Mons. Dr. Juan Straubinger (1883-1956). Texto tomado de la edición digital de Voz Católica Ediciones (2026), todavía en proceso de corrección. En esta web los libros llevan sus nombres habituales y se han completado Eclesiástico 29, 17-18 y Hechos 8, 37 con las palabras que el propio Straubinger da en el capítulo 17 y en su nota.';

/** Salmo en numeración hebrea → capítulos de la Vulgata/Septuaginta. */
export function salmoVulgata(n: number): string[] {
  if (n === 9) return ['9a'];
  if (n === 10) return ['9b'];
  if (n === 114) return ['113a'];
  if (n === 115) return ['113b'];
  if (n === 116) return ['114', '115'];
  if (n === 147) return ['146', '147'];
  return [String(n >= 11 && n <= 146 ? n - 1 : n)];
}

export interface Trozo { slug: string; cap: string; desde?: number; hasta?: number }

/** Interpreta una lectura del plan: «Ester 15, 5–7», «Lucas 22:39–24:53», «2 Juan, 3 Juan»… */
export function trozos(lectura: string): Trozo[] {
  return lectura.split(/, (?=\d )/).flatMap((parte) => {
    const [, nombre, resto] = parte.match(/^((?:\d )?\D+?)\s*(\d.*)?$/)!;
    let slug = normalizar(nombre).replaceAll(' ', '-');
    if (slug === 'salmo') slug = 'salmos';
    const l = libro(slug);
    if (!l) throw new Error(`Lectura sin libro: ${parte}`);
    const caps = l.capitulos.filter((c) => c.id !== 'introduccion').map((c) => c.id);
    if (!resto) return caps.map((cap) => ({ slug, cap }));
    let out: Trozo[] = [];
    const versos = resto.match(/^(\d+):(\d+)–(?:(\d+):)?(\d+)$/);
    if (versos) {
      const [, c1, v1, c2, v2] = versos;
      const a = Number(c1), b = Number(c2 ?? c1);
      for (let c = a; c <= b; c++) {
        const cap = slug === 'salmos' ? salmoVulgata(c)[0] : String(c);
        out.push({ slug, cap, desde: c === a ? Number(v1) : undefined, hasta: c === b ? Number(v2) : undefined });
      }
    } else if (/^\d+–\d+:\d+$/.test(resto)) {
      const [, a, b, v] = resto.match(/^(\d+)–(\d+):(\d+)$/)!.map(Number);
      for (let c = a; c <= b; c++) out.push({ slug, cap: String(c), hasta: c === b ? v : undefined });
    } else {
      for (const tramo of resto.split(', ')) {
        const [a, b = a] = tramo.split('–').map(Number);
        for (let c = a; c <= b; c++) out.push(...(slug === 'salmos' ? salmoVulgata(c) : [String(c)]).map((cap) => ({ slug, cap })));
      }
    }
    for (const t of out) if (!caps.includes(t.cap)) throw new Error(`Lectura sin capítulo: ${parte} (${t.cap})`);
    return out;
  });
}

/** En el plan los salmos vienen en numeración hebrea; se muestran con las dos. */
export function rotuloLectura(lectura: string): string {
  const m = lectura.match(/^Salmo (\d+)(.*)$/);
  if (!m) return lectura;
  const n = Number(m[1]);
  const v = n === 9 ? '9 A' : n === 10 ? '9 B' : n === 114 ? '113 A' : n === 115 ? '113 B'
    : n === 116 ? '114–115' : n === 147 ? '146–147' : salmoVulgata(n)[0];
  return v === m[1] ? lectura : `Salmo ${v} (${n})${m[2]}`;
}

/** Texto de un capítulo (o de unos versículos) con sus notas. */
export function pasaje({ slug, cap, desde, hasta }: Trozo) {
  const l = libro(slug);
  const c = l.capitulos.find((x) => x.id === cap)!;
  let html = c.html;
  if (desde || hasta) html = recortar(html, desde ?? 0, hasta ?? 999);
  const notas = c.notas.filter(([id]) => html.includes(`href="#${slug}-${id}"`));
  const rango = desde || hasta ? `, ${desde ?? 1}–${hasta ?? 'fin'}` : '';
  const nombre = slug === 'salmos' ? c.etiqueta + rango
    : `${l.nombre} ${cap === 'introduccion' ? '' : cap}${rango}`.trim();
  return { id: `${slug}-${cap}-${desde ?? 0}`, slug, nombre, html: enlazar(html), notas: notas.map(([id, t]) => {
    const n = html.match(new RegExp(`href="#${slug}-${id}" aria-label="Nota (\\d+)"`))![1];
    return { id: `${slug}-${id}`, vuelta: `${slug}-r${id.slice(1)}`, n, html: enlazar(t) };
  }) };
}

/** Conserva solo los versículos pedidos (y los títulos que los encabezan). */
function recortar(html: string, desde: number, hasta: number): string {
  const piezas = html.split(/(<[^>]+>)/);
  const dentro = (v: number) => (v === 0 ? desde <= 1 : v >= desde && v <= hasta);
  const verso = (p: string) => p.match(/^<span class="n" id="[^"]*v(\d+)/)?.[1];
  let actual = 0, salida = '';
  for (let i = 0; i < piezas.length; i++) {
    const p = piezas[i];
    if (/^<h[34]/.test(p)) {
      let j = i;
      while (!/^<\/h[34]>/.test(piezas[j])) j++;
      const sig = piezas.slice(j).map(verso).find(Boolean);
      if (sig && dentro(Number(sig))) salida += piezas.slice(i, j + 1).join('');
      i = j;
      continue;
    }
    const v = verso(p);
    if (v) actual = Number(v);
    if (p.startsWith('<span class="n"') || p.startsWith('<a class="nr"')) {
      const fin = p.startsWith('<a') ? '</a>' : '</span>';
      const j = piezas.indexOf(fin, i);
      if (dentro(actual)) salida += piezas.slice(i, j + 1).join('');
      i = j;
      continue;
    }
    if (p.startsWith('<') || dentro(actual)) salida += p;
  }
  let antes;
  do { antes = salida; salida = salida.replace(/<(p|div|em|span)\b[^>]*>\s*<\/\1>/g, ''); } while (salida !== antes);
  return salida;
}
