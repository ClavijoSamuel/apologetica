// @ts-check
import { defineConfig } from 'astro/config';

// Para GitHub Pages en https://<usuario>.github.io/apologetica se usa base '/apologetica'.
// Con dominio propio (p. ej. samuelclavijo.com) basta con poner SITE_URL y BASE_PATH='/'.
const site = process.env.SITE_URL ?? 'https://clavijosamuel.github.io';
const base = process.env.BASE_PATH ?? '/apologetica';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
