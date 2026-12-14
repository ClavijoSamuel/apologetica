# Biblia apologética para imprenta

Genera un PDF de toda la Biblia (texto y notas de Straubinger) con las fichas de
defensa de la fe y el testimonio de los Padres junto al versículo que comentan.

Requisitos: `texlive-luatex texlive-latex-extra texlive-lang-spanish texlive-pictures lmodern`
y la fuente EB Garamond (github.com/octaviopardo/EBGaramond12, carpeta fonts/otf, en ~/.fonts).

    python3 scripts/biblia-impresa/generar.py --salida /tmp/biblia          # toda la Biblia
    python3 scripts/biblia-impresa/generar.py mateo 15-18 --salida /tmp/mt  # muestra
    opciones: --formato 150x230 --margen 30 (margen exterior para anotar, mm) --sin-compilar

Las palabras de Jesús en rojo vienen de `palabras-jesus.json`, que se regenera con
`palabras_jesus.py` a partir de la World English Bible (USFX, dominio público, marca <wj>):

    python3 palabras_jesus.py eng-web.usfx.xml > palabras-jesus.json
