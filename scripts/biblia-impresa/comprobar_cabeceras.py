#!/usr/bin/env python3
"""
Comprueba en el PDF ya compuesto que la cabecera de cada página dice el primer
y el último versículo que de verdad se leen en ella.

Lee el PDF como lo vería el lector (PyMuPDF): número de capítulo grande en
rojo, números de versículo pequeños en rojo y texto del cuerpo, columna por
columna. Si la página empieza con texto y no con un número, el primer
versículo es el que viene de la página anterior.

    pip install pymupdf
    python3 scripts/biblia-impresa/comprobar_cabeceras.py /tmp/biblia/biblia.pdf

Los Salmos se saltan (la cabecera usa la numeración de la Vulgata y los
rótulos «SALMO n» no se leen bien del PDF).
"""
import re, sys
import pymupdf

ROJO = 0xA61E1A
DEBUG = False
MARGENES = (12 + 30) / 25.4 * 72  # margen interior + exterior (generar.py: --margen 30)
CAB = re.compile(r'^(?P<libro>\D+?)\s*(?P<c1>\d+),(?P<v1>\d+)(?:–(?:(?P<c2>\d+),)?(?P<v2>\d+))?\s*$')


def eventos(page):
    """Texto del cuerpo y números, en orden de lectura."""
    cuerpo, nums, todo = [], [], []
    for b in page.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                txt = s['text'].strip()
                if not txt:
                    continue
                x0, y0, x1, y1 = s['bbox']
                tam = s['size']
                if x1 < 20 or x0 > page.rect.width - 20:
                    continue  # marca lateral del libro
                if y0 > 45:
                    todo.append((x0, x1))
                if 8.8 <= tam <= 9.7 and 'Bold' not in s['font']:
                    cuerpo.append((x0, y0, x1, y1))
                elif 5.2 <= tam <= 6.0 and s['color'] == ROJO and txt.isdigit():
                    nums.append(('v', int(txt), x0, (y0 + y1) / 2, x1))
                elif tam >= 14 and s['color'] == ROJO and txt.isdigit() and y0 > 45:
                    nums.append(('c', int(txt), x0, (y0 + y1) / 2, x1))
    if not cuerpo:
        return []
    # Mitad de la caja de texto: la cabecera arranca en su borde interior o
    # exterior (número de página) y la caja mide el papel menos los márgenes.
    # (No se puede deducir del texto: la última página de un libro puede
    # tener solo la columna izquierda.)
    cab = [s for b in page.get_text('dict')['blocks'] for l in b.get('lines', [])
           for s in l['spans'] if s['size'] > 9.8 and s['bbox'][1] < 45 and s['text'].strip()]
    ancho = page.rect.width - MARGENES
    if cab and page.number % 2 == 1:      # página par (izquierda)
        mitad = min(s['bbox'][0] for s in cab) + ancho / 2
    elif cab:
        mitad = max(s['bbox'][2] for s in cab) - ancho / 2
    else:
        xmin = min(c[0] for c in todo); xmax = max(c[1] for c in todo)
        mitad = (xmin + xmax) / 2
    # Columna según el centro de cada trozo (la cifra del capítulo arranca
    # pegada al borde de la columna derecha).
    col = lambda a, b: 0 if (a + b) / 2 < mitad else 1
    lineas = sorted({(col(c[0], c[2]), round((c[1] + c[3]) / 2, 0)) for c in cuerpo})

    def linea(cl, y):
        cands = [l for l in lineas if l[0] == cl]
        return min(cands, key=lambda l: abs(l[1] - y))[1] if cands else y

    ev = [(col(c[0], c[2]), linea(col(c[0], c[2]), (c[1] + c[3]) / 2), c[0], 't', None) for c in cuerpo]
    for tipo, n, x, y, x1 in nums:
        cl = col(x, x1)
        # La cifra del capítulo ocupa dos líneas: cuenta en la primera.
        yy = linea(cl, y - 6) if tipo == 'c' else linea(cl, y)
        ev.append((cl, yy, x - 0.5, tipo, n))
    ev.sort(key=lambda e: (e[0], e[1], e[2]))
    return ev


def main(ruta):
    doc = pymupdf.open(ruta)
    errores, revisadas = [], 0
    libro, c, v = None, None, None
    for i, page in enumerate(doc, 1):
        cab = None
        for b in page.get_text('dict')['blocks']:
            for l in b.get('lines', []):
                t = ''.join(s['text'] for s in l['spans'] if s['size'] > 9.8 and s['bbox'][1] < 45).strip()
                t = re.sub(r'^\d+\s+|\s+\d+$', '', t)
                if CAB.match(t):
                    cab = CAB.match(t)
        ev = eventos(page)
        if DEBUG: print(i, cab and cab.group(0), libro, c, v, ev[:2])
        if cab:
            libro = cab['libro'].replace(' ', '')
        # Título grande de libro: empieza otro libro.
        if any(s['size'] >= 15 and not s['text'].strip().isdigit() and s['text'].strip()
               for b in page.get_text('dict')['blocks'] for l in b.get('lines', []) for s in l['spans']):
            c = v = None
        primero = ultimo = None
        for _, _, _, tipo, n in ev:
            if tipo == 'c':
                c, v = n, 1
                if primero is None: primero = (c, v)
            elif tipo == 'v':
                v = n
                if primero is None: primero = (c, v)
            elif primero is None and c is not None:
                primero = (c, v)
            ultimo = (c, v)
        if not cab or libro == 'SALMOS' or primero is None or None in primero:
            continue
        revisadas += 1
        c1, v1 = int(cab['c1']), int(cab['v1'])
        c2 = int(cab['c2'] or cab['c1']); v2 = int(cab['v2'] or cab['v1'])
        if (c1, v1) != primero or (c2, v2) != ultimo:
            errores.append(f'p. {i}: cabecera {cab["libro"].strip()} {c1},{v1}–{c2},{v2}; '
                           f'en la página {primero[0]},{primero[1]}–{ultimo[0]},{ultimo[1]}')
    print(f'{revisadas} páginas revisadas, {len(errores)} discrepancias')
    for e in errores:
        print(' ', e)
    return 1 if errores else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
