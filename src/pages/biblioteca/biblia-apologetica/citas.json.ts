import { LIBROS } from '../../../data/biblia';
import { referencias } from '../../../lib/biblia-notas';
import { url } from '../../../lib/url';

/** Índice para el buscador por cita: libros, entradas (fichas y lecturas) y referencias. */
export function GET() {
  const libros = LIBROS.map((l) => [l.slug, l.libro, l.abreviatura]);
  const idx = new Map(LIBROS.map((l, i) => [l.slug, i]));
  const entradas: [string, string, string, 0 | 1][] = []; // título, pasaje, enlace, tipo (0 ficha, 1 Padres)
  const refs: number[][] = []; // libro, capítulo, v1, v2, entrada
  for (const l of LIBROS) {
    const poner = (titulo: string, pasaje: string, enlace: string, tipo: 0 | 1) => {
      const e = entradas.push([titulo, pasaje, enlace, tipo]) - 1;
      const vistos = new Set<string>();
      for (const r of referencias(pasaje, l.abreviatura)) {
        const k = `${r.slug}${r.c},${r.v1}`;
        if (vistos.has(k)) continue;
        vistos.add(k);
        refs.push([idx.get(r.slug)!, r.c, r.v1 ?? 0, r.v2 ?? 0, e]);
      }
    };
    for (const f of l.fichas) poner(f.tema, f.pasaje, url(`/biblioteca/biblia-apologetica/${l.slug}#ficha-${f.n}`), 0);
    (l.patristica ?? []).forEach((t, i) => poner(`${t.autor}, ${t.obra}`, t.pasaje, url(`/biblioteca/biblia-apologetica/${l.slug}#lectura-${i}`), 1));
  }
  return new Response(JSON.stringify({ libros, entradas, refs }), { headers: { 'Content-Type': 'application/json' } });
}
