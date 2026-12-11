import { libros } from '../../lib/biblia';

const plano = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

export function GET() {
  const out: [string, string, number, string, 0 | 1][] = [];
  for (const l of libros) {
    for (const c of l.capitulos) {
      const cuerpo = c.html
        .replace(/<h[34][^>]*>.*?<\/h[34]>/g, '')
        .replace(/<a class="nr"[^>]*>.*?<\/a>/g, '')
        .replace(/<\/p>/g, ' ');
      const partes = cuerpo.split(/<span class="n" id="[^"]*v(\d+)">\d+<\/span>/);
      if (c.id === 'introduccion') out.push([l.slug, c.id, 0, plano(partes.join(' ')), 0]);
      else for (let i = 1; i < partes.length; i += 2) out.push([l.slug, c.id, Number(partes[i]), plano(partes[i + 1]), 0]);
      for (const [, t] of c.notas) {
        const texto = plano(t);
        out.push([l.slug, c.id, Number(texto.match(/\d+, (\d+)/)?.[1] ?? 0), texto, 1]);
      }
    }
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
}
