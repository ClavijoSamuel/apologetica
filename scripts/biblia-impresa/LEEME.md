# Biblia apologética para imprenta

Genera un PDF de toda la Biblia (texto y notas de Straubinger) con las fichas de
defensa de la fe y el testimonio de los Padres junto al versículo que comentan.

Requisitos: `texlive-luatex texlive-latex-extra texlive-lang-spanish texlive-pictures lmodern`
y la fuente EB Garamond (github.com/octaviopardo/EBGaramond12, carpeta fonts/otf, en ~/.fonts).

    python3 scripts/biblia-impresa/generar.py --salida /tmp/biblia          # toda la Biblia
    python3 scripts/biblia-impresa/generar.py mateo 15-18 --salida /tmp/mt  # muestra
    opciones: --formato 150x230 --margen 30 (margen exterior para anotar, mm) --sin-compilar

Lleva además cronología al principio, marcas laterales por libro en el canto,
«Véase también» en cada ficha, tres mapas (`mapas.py`, con costas de Natural
Earth; necesita `pip install matplotlib shapely`) e índices finales de pasajes,
de fichas por temas y de Padres por autor, con número de página.

La cabecera de cada página (primer y último versículo que se leen en ella) la
calcula `cabecera.lua` al componer; para revisarla en el PDF ya hecho:

    pip install pymupdf
    python3 scripts/biblia-impresa/comprobar_cabeceras.py /tmp/biblia/biblia.pdf

Las palabras de Jesús en rojo vienen de `palabras-jesus.json`, que se regenera con
`palabras_jesus.py` a partir de la World English Bible (USFX, dominio público, marca <wj>):

    python3 palabras_jesus.py eng-web.usfx.xml > palabras-jesus.json

## Cubierta exterior

`cubierta.mjs` dibuja contracubierta, lomo y cubierta en una sola pieza (granate,
dorado y flor de lis, como la web) y calcula el lomo por el número de páginas:

    node scripts/biblia-impresa/cubierta.mjs --interior /tmp/biblia/biblia-apologetica-completa.pdf --salida /tmp/cubierta
    node scripts/biblia-impresa/cubierta.mjs --paginas 2083 --tapa dura --salida /tmp/cubierta
    opciones: --micras 45 (grosor de hoja; papel biblia de 40 g) --lomo 48 (medida de la imprenta) --formato 150x230

Saca el PDF a tamaño real (rústica: 3 mm de sangrado; tapa dura: 15 mm de vuelta y
cajos de 8 mm), vistas previas PNG (plana, con guías y solo la cubierta) y un JSON
con las medidas. Necesita Playwright con Chromium, EB Garamond y Cinzel; con
Ghostscript (`gs`) el texto del PDF se convierte en trazados.
