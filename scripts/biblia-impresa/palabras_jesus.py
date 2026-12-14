#!/usr/bin/env python3
"""
Calcula qué tramos del texto de Straubinger son palabras de Jesús en los
evangelios, alineando versículo a versículo con la World English Bible
(dominio público), que las marca con <wj>.

  python3 palabras_jesus.py RUTA/eng-web.usfx.xml  > palabras-jesus.json

Salida: {libro: {"c,v": "todo" | [indices de citas de primer nivel en rojo]}}
"""
import json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent.parent
LIBROS = {'mateo': 'MAT', 'marcos': 'MRK', 'lucas': 'LUK', 'juan': 'JHN'}

# ------------------------------------------------------------------ WEB
def web_versos(usfx, cod):
    i = usfx.find(f'<book id="{cod}"'); j = usfx.find('</book>', i)
    s = usfx[i:j]
    s = re.sub(r'<f\b.*?</f>', '', s, flags=re.S)
    s = re.sub(r'<x\b.*?</x>', '', s, flags=re.S)
    out = {}; c = 0; v = None; wj = False; buf = []
    for m in re.finditer(r'<(/?)(\w+)([^>]*)>|([^<]+)', s):
        if m[4] is not None:
            if v: out.setdefault((c, v), []).append((m[4], wj))
            continue
        cierre, tag, attrs = m[1], m[2], m[3]
        if tag == 'c' and not cierre:
            c = int(re.search(r'id="(\d+)"', attrs)[1]); v = None
        elif tag == 'v' and not cierre:
            v = int(re.search(r'id="(\d+)"', attrs)[1])
        elif tag == 'wj':
            wj = not cierre
    return out

def web_segmentos(trozos, estado):
    """Citas de primer nivel en un versículo WEB: lista de bool (¿wj?).
    estado['dentro'] indica si el versículo empieza dentro de una cita."""
    segs = []
    if estado['dentro']:
        segs.append([0, 0])
    for txt, wj in trozos:
        for ch in txt:
            if ch == '“':
                if not estado['dentro']:
                    estado['dentro'] = True; segs.append([0, 0])
            elif ch == '”':
                estado['dentro'] = False
            elif estado['dentro'] and not ch.isspace():
                segs[-1][0 if wj else 1] += 1
    return [a > b for a, b in segs]

def web_todo(trozos):
    j = sum(len(t.strip()) for t, w in trozos if w); n = sum(len(t.strip()) for t, w in trozos if not w)
    return j, n

# ------------------------------------------------------------ Straubinger
ABRE = {'"': '"', '«': '»', '“': '”'}

def es_apertura(prev, nxt):
    return (prev.isspace() or prev in '([{«“—–-:¿¡' or prev == '') and not (nxt.isspace() or nxt in '.,;:!?)»”')

def st_versos(html):
    """Texto plano por versículo, en orden."""
    html = re.sub(r'<a class="nr".*?</a>', '', html)
    html = re.sub(r'<h3.*?</h3>', '', html, flags=re.S)
    partes = re.split(r'<span class="n"[^>]*>(\d+)</span>', html)
    out = []
    for k in range(1, len(partes), 2):
        out.append((int(partes[k]), re.sub(r'<[^>]+>', '', partes[k + 1])))
    return out

def st_segmentos(txt, estado):
    """Citas de primer nivel: lista de (inicio, fin) en txt. estado guarda la
    comilla abierta de primer nivel que viene del versículo anterior."""
    segs = []
    pila = estado['pila']
    if pila:
        segs.append([0, None])
    for i, ch in enumerate(txt):
        prev = txt[i - 1] if i else ' '
        nxt = txt[i + 1] if i + 1 < len(txt) else ' '
        if ch == '"':
            if pila and pila[-1] == '"' and not es_apertura(prev, nxt):
                pila.pop()
                if not pila: segs[-1][1] = i
            elif es_apertura(prev, nxt) or not pila:
                if not pila: segs.append([i + 1, None])
                pila.append('"')
            else:
                pila.pop()
                if not pila: segs[-1][1] = i
        elif ch in '«“':
            if not pila: segs.append([i + 1, None])
            pila.append(ABRE[ch])
        elif ch in '»”':
            if pila and pila[-1] == ch:
                pila.pop()
                if not pila: segs[-1][1] = i
            elif pila and ch in pila:
                while pila and pila[-1] != ch: pila.pop()
                pila.pop()
                if not pila: segs[-1][1] = i
    for s in segs:
        if s[1] is None: s[1] = len(txt)
    return [tuple(s) for s in segs]

QUIEN = re.compile(r'\bJes[uú]s\b|\bel Señor\b|\bRespondi[óo]les\b|\bD[ií]joles\b')

# Casos revisados a mano: expresión regular cuyos grupos van en rojo.
A_MANO = {
    ('mateo', 13, 51): r'^(¿Habéis entendido todo esto\?)',
    ('mateo', 21, 25): r'^(.*?hombres\?)',
    ('mateo', 21, 31): r'^(.*?padre\?).*?Jesús les dijo: "(.*)$',
    ('marcos', 12, 15): r'les dijo: "(.*?)"',
    ('marcos', 12, 37): r'^(.*?hijo\?)',
    ('lucas', 5, 22): None,
    ('lucas', 9, 55): None,
    ('lucas', 20, 23): None,
    ('lucas', 10, 22): r'^(.*?)»',
    ('lucas', 17, 17): r'dijo: (.*)$',
    ('lucas', 21, 3): r'dijo: (.*)$',
    ('lucas', 22, 31): r'^(.*)$',
    ('juan', 1, 38): r'"(¿Qué queréis\?)"',
    ('juan', 12, 28): r'^(.*?nombre)"',
}

def recorta(txt, a, b):
    """Quita espacios y comillas de los extremos del tramo."""
    while a < b and (txt[a].isspace() or txt[a] in '"«“'): a += 1
    while b > a and (txt[b - 1].isspace() or txt[b - 1] in '"»”'): b -= 1
    return [a, b] if b > a else None

def main():
    usfx = Path(sys.argv[1]).read_text()
    res, dudas = {}, []
    for slug, cod in LIBROS.items():
        web = web_versos(usfx, cod)
        st = json.loads((RAIZ / 'src/data/straubinger' / f'{slug}.json').read_text())
        res[slug] = {}
        for cap in st['capitulos']:
            if not cap['id'].isdigit(): continue
            c = int(cap['id'])
            est_w = {'dentro': False}; est_s = {'pila': []}
            for v, txt in st_versos(cap['html']):
                trozos = web.get((c, v), [])
                # La WEB marca bien las citas: si allí el versículo empieza
                # fuera de cita, se corrige el arrastre del texto español.
                if not est_w['dentro']:
                    est_s['pila'] = []
                elif not est_s['pila']:
                    est_s['pila'] = ['"']
                wseg = web_segmentos(trozos, est_w)
                sseg = st_segmentos(txt, est_s)
                j, n = web_todo(trozos)
                clave = (slug, c, v)
                tramos = None
                if clave in A_MANO:
                    pat = A_MANO[clave]
                    tramos = []
                    if pat:
                        m = re.search(pat, txt)
                        assert m, clave
                        tramos = [[m.start(g), m.end(g)] for g in range(1, len(m.groups()) + 1)]
                elif not j:
                    continue
                elif n <= 2:
                    tramos = [[0, len(txt)]]
                elif len(wseg) == len(sseg) and wseg:
                    tramos = [list(sseg[k]) for k, w in enumerate(wseg) if w]
                elif wseg and all(wseg) and sseg:
                    tramos = [list(x) for x in sseg]
                else:
                    fin = 0; tramos = []
                    for k, (a, b) in enumerate(sseg):
                        if QUIEN.search(txt[fin:a]): tramos.append([a, b])
                        fin = b
                    dudas.append((slug, c, v, f'web {wseg} st {len(sseg)}', txt[:120]))
                tramos = [t for t in (recorta(txt, a, b) for a, b in tramos) if t]
                if tramos:
                    res[slug][f'{c},{v}'] = tramos
    json.dump(res, sys.stdout, ensure_ascii=False, separators=(',', ':'))
    for d in dudas: print(*d, sep=' | ', file=sys.stderr)
    print(len(dudas), 'sin resolver', file=sys.stderr)

if __name__ == '__main__':
    main()
