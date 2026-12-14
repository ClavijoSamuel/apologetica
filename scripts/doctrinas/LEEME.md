# Doctrinas explicadas: textos y PDF

Cada tratado de la sección «Doctrinas explicadas» se escribe en `textos/<slug>.md`
y se maqueta con:

```sh
node scripts/doctrinas/generar.mjs            # todos
node scripts/doctrinas/generar.mjs eucaristia-presencia-real
```

El script crea `public/descargas/<slug>.pdf` y la portada
`public/img/portadas/<slug>.jpg`. La ficha de la web va aparte, en
`src/content/biblioteca/<slug>.md`, con `seccion: doctrinas`.

Requisitos: Playwright con Chromium, `pdftotext`, `pdfunite` y `pdfinfo` (poppler),
Python con Pillow, y las fuentes EB Garamond y Cinzel instaladas en el sistema
(Google Fonts, licencia OFL).

El formato de los textos se explica al principio de `generar.mjs`. Criterio editorial:
tono académico y respetuoso; solo citas comprobadas en la fuente, con referencia exacta
y enlace en «Textos en línea consultados».
