// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';

// Para GitHub Pages en https://<usuario>.github.io/apologetica se usa base '/apologetica'.
// Con dominio propio (p. ej. samuelclavijo.com) basta con poner SITE_URL y BASE_PATH='/'.
const site = process.env.SITE_URL ?? 'https://clavijosamuel.github.io';
const base = process.env.BASE_PATH ?? '/apologetica';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  markdown: {
    // Notas al pie en español (por defecto salen como «Footnotes» y «Back to reference»).
    // La flecha de vuelta lleva U+FE0E para que iOS no la pinte como emoji.
    processor: satteri({
      features: {
        gfm: {
          footnotes: {
            label: 'Notas',
            backLabel: 'Volver a la llamada {reference}',
            backContent: '\u21A9\uFE0E',
          },
        },
      },
    }),
  },
});
