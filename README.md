# Samuel Clavijo · Apologética Católica

Web personal de Samuel Clavijo, apologeta católico de YouTube
([@samuelclavijoapologetica](https://www.youtube.com/@samuelclavijoapologetica)).

Está hecha con [Astro](https://astro.build): una web estática, rápida y sin
base de datos, que se publica gratis en GitHub Pages.

## Secciones

| Sección | Ruta | Qué contiene |
| --- | --- | --- |
| Inicio | `/` | Tablón de anuncios, último vídeo y vídeo destacado del canal, y recursos destacados |
| Biblioteca | `/biblioteca` | Documentos, libros, infografías y artículos con buscador y filtros |
| El Canal | `/canal` | Últimos vídeos y temas del canal |
| Devocionario | `/devocionario` | Oraciones en latín y castellano y el Santo Rosario |
| Liturgia de las Horas | `/liturgia-de-las-horas` | Reloj de las horas canónicas, enlaces al oficio del día e himno de Completas |
| Gregoriano | `/gregoriano` | Introducción, los ocho modos y enlace a Breviarium Gregorianum |
| ¿Dudas vocacionales? | `/vocacion` | Orientación para discernir y botón para escribirme por correo |
| Acerca de mí | `/acerca-de-mi` | Presentación y contacto |

## Cómo añadir contenido (sin programar)

Todo el contenido son archivos de texto en `src/content/`. Se pueden crear o
editar desde la propia web de GitHub (botón **Add file → Create new file**).
Al guardar, la web se vuelve a publicar sola en un par de minutos.

### Un recurso de la biblioteca

Crea un archivo en `src/content/biblioteca/`, por ejemplo `rerum-novarum.md`
(el nombre del archivo será la dirección de la página):

```markdown
---
titulo: Rerum novarum
tipo: documento          # documento | libro | infografia | articulo
tema: Magisterio         # ver la lista de temas en src/content.config.ts
autor: León XIII
epoca: "1891"            # opcional
fecha: 2026-12-15        # fecha en que se añade a la web
descripcion: Encíclica sobre la situación de los obreros.
enlace: https://www.vatican.va/...      # opcional: leer en línea
descarga: /descargas/rerum-novarum.pdf  # opcional: archivo descargable
portada: /img/rerum-novarum.jpg         # opcional: si no, se dibuja una
etiquetas: [doctrina social, trabajo]
destacado: false         # true para que salga en la portada
---

Aquí va un comentario o, si es un artículo, el texto completo.
```

- Los **PDF y EPUB** para descargar se suben a `public/descargas/`.
- Las **imágenes de portada** se suben a `public/img/`.
- Cuidado con los dos puntos (`:`) dentro de un texto: si un título o
  descripción los lleva, pon el texto entre comillas.

### Un anuncio del tablón

Archivo en `src/content/anuncios/`:

```markdown
---
titulo: Directo el viernes a las 21:00
fecha: 2026-12-15
caduca: 2026-12-20     # opcional: deja de mostrarse después
enlace: https://www.youtube.com/@samuelclavijoapologetica   # opcional
textoEnlace: Ir al canal                                     # opcional
fijado: false          # true para que salga siempre el primero
---

Texto del anuncio.
```

### Una oración del devocionario

Archivo en `src/content/devocionario/` (mira `salve-regina.md` como modelo
del formato a dos columnas latín/castellano).

### Últimos vídeos

No hay que hacer nada: se leen automáticamente del canal cada vez que se
publica la web, y la web se reconstruye sola cada día. El **vídeo destacado**
de la portada se elige a mano en `src/config.ts` (`youtube.destacado`).

### Biblia Apologética

Un archivo JSON por libro en `src/data/biblia/` (mira `genesis.json`): cada
ficha lleva pasaje, tema, fuerza (`solido`, `complementario` o `fragil`),
objeción, respuesta, apoyo y réplica. Después se añade el libro a la lista
`LIBROS` de `src/data/biblia/index.ts` y aparece solo en
`/biblioteca/biblia-apologetica`.

## Ajustes generales

En `src/config.ts`: nombre, lema, canal de YouTube, vídeo destacado y correo
de contacto (los botones «Escríbeme» abren el correo del visitante; no hay
formulario).

## Publicación

1. En GitHub: **Settings → Pages → Source: GitHub Actions**.
2. Cada cambio en la rama `main` publica la web en
   `https://clavijosamuel.github.io/apologetica`.
3. Para usar un dominio propio, añadirlo en **Settings → Pages** y cambiar
   `SITE_URL` y `BASE_PATH` en `.github/workflows/deploy.yml`.

## Desarrollo local

```sh
npm install
npm run dev      # http://localhost:4321/apologetica
npm run build    # genera la web en dist/
```

## Más adelante

- **Panel de edición:** si se prefiere editar desde un panel en lugar de
  archivos, se puede añadir [Decap CMS](https://decapcms.org) o
  [TinaCMS](https://tina.io) sobre esta misma estructura.
- **Buscador de texto completo** (dentro de los PDF y artículos) con Pagefind,
  si la biblioteca crece mucho.
