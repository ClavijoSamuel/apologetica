#!/usr/bin/env python3
"""
Genera la maqueta impresa de la Biblia apologética (LuaLaTeX) a partir de
los datos de la web:

  src/data/straubinger/<libro>.json   texto bíblico y notas de Straubinger
  src/data/biblia/<libro>.json        fichas apologéticas, Padres, «Los Padres leen…»

Uso:
  python3 scripts/biblia-impresa/generar.py mateo 15-17 [--salida DIR]

Escribe DIR/biblia.tex y lo compila con lualatex (tres pasadas) si está
instalado. Necesita TeX Live con lualatex, lua-ul y tcolorbox, y la fuente
EB Garamond (OFL). La plantilla está en plantilla.tex, junto a este archivo.

Reglas de colocación (pensadas para escalar a la Biblia entera):
  - Cada ficha se imprime en un recuadro tras el párrafo que contiene el
    último versículo de su pasaje principal (el primero de «pasaje»).
  - Las demás referencias del mismo libro que cita la ficha (p. ej. «con
    15,1-9») reciben una llamada breve que remite a la ficha.
  - El «Testimonio de los Padres» de cada ficha va justo después de ella; las
    entradas de «patristica» del libro, tras su versículo.
  - Se resaltan con color los versículos de RESALTAR (elección editorial).
"""
import json, re, sys, subprocess, shutil, argparse
from html.parser import HTMLParser
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
DATOS = RAIZ / 'src' / 'data'

# Versículos clave elegidos a mano, además de los de las fichas («c,v-v»).
RESALTAR = {
    'mateo': ['15,8-9', '16,16-19', '16,24-25', '17,5', '18,18', '18,20'],
}

# ---------------------------------------------------------------- utilidades

def tex(s: str) -> str:
    """Escapa texto plano para LaTeX y compone comillas y guiones."""
    s = (s.replace('\\', r'\textbackslash{}').replace('&', r'\&').replace('%', r'\%')
          .replace('$', r'\$').replace('#', r'\#').replace('_', r'\_')
          .replace('{', r'\{').replace('}', r'\}').replace('~', r'\textasciitilde{}'))
    return s

def comillas(s: str) -> str:
    """Comillas rectas → «» (dobles) y ‘’ (simples), según el contexto."""
    out = []
    for i, ch in enumerate(s):
        prev = s[i - 1] if i else ' '
        nxt = s[i + 1] if i + 1 < len(s) else ' '
        if ch in '"\'':
            abre = (prev.isspace() or prev in '([{«—–-:¿¡') and not (nxt.isspace() or nxt in '.,;:!?)»')
            if ch == '"':
                out.append('«' if abre else '»')
            else:
                out.append('‘' if abre else '’')
        else:
            out.append(ch)
    return ''.join(out).replace(' »', '»')

def limpia(s: str) -> str:
    s = comillas(s)
    s = s.replace(' -- ', ' – ').replace('...', '…')
    return s

def rango(txt):
    """'16,13-19' → (16, 13, 19)."""
    m = re.match(r'\s*(\d+),(\d+)(?:[-–](\d+))?', txt)
    if not m:
        return None
    c, a, b = int(m[1]), int(m[2]), int(m[3] or m[2])
    return c, a, b

def refs_del_libro(pasaje, abrev):
    """Referencias de un mismo libro dentro de «pasaje»: [(c, v1, v2), ...].
    La primera es la principal."""
    out, libro = [], abrev
    for trozo in re.split(r'[;()]', pasaje):
        trozo = trozo.strip()
        trozo = re.sub(r'^con\s+', '', trozo)
        if not trozo:
            continue
        m = re.match(r'^((?:\d\s)?[A-ZÁÉÍÓÚ][a-záéíóúñ]+)\s+(.*)$', trozo)
        if m:
            libro, trozo = m[1], m[2]
        if libro != abrev:
            continue
        for sub in trozo.split('.'):
            r = rango(sub)
            if r:
                out.append(r)
    return out

# ------------------------------------------------------------ HTML → LaTeX

class Inline(HTMLParser):
    """Convierte HTML en línea (notas) a LaTeX."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'em': self.out.append(r'\emph{')
        elif tag == 'span' and a.get('class') == 'ref': self.out.append('\x00REF')
        elif tag == 'p' and self.out: self.out.append(r'\par ')
    def handle_endtag(self, tag):
        if tag == 'em': self.out.append('}')
        elif tag == 'span' and self.out and '\x00REF' in ''.join(self.out[-3:]):
            self.out.append('\x00/REF')
    def handle_data(self, d):
        self.out.append(tex(limpia(d)))
    def result(self):
        s = ''.join(self.out)
        # «Mateo 16, 18.» → negrita «16,18»
        s = re.sub(r'\x00REF\s*[^\x00]*?(\d+),\s*(\d+(?:[-–]\d+)?)\.?\s*\x00/REF\s*',
                   lambda m: r'\notaref{%s,%s} ' % (m[1], m[2]), s)
        s = s.replace('\x00REF', '').replace('\x00/REF', '')
        return s.strip()

def inline(html):
    p = Inline(); p.feed(html); p.close(); return p.result()


class Capitulo(HTMLParser):
    """Recorre el HTML de un capítulo y produce bloques:
       ('division', txt) ('titulo', txt) ('parrafo', [versos]) ('intro', txt)
       Cada verso: {'v': n, 'txt': latex, 'notas': [ids]}"""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.bloques = []
        self.modo = None        # 'h3-division' | 'h3-titulo' | 'p' | 'n' | 'h2'
        self.buf = []
        self.versos = None
        self.actual = None
        self.en_nr = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs); cls = a.get('class', '')
        if tag == 'h3':
            self.modo = 'h3-' + cls; self.buf = []
        elif tag == 'h2':
            self.modo = 'h2'; self.buf = []
        elif tag == 'p':
            self.modo = 'p'; self.versos = []
            self.actual = {'v': None, 'txt': [], 'notas': []}
        elif tag == 'span' and cls == 'n':
            self.modo = 'n'; self.buf = []
        elif tag == 'em' and self.modo == 'p':
            self.actual['txt'].append(r'\emph{')
        elif tag == 'a' and cls == 'nr':
            self.actual['notas'].append(a['href'].rsplit('-', 1)[-1])
            self.en_nr = True
    def handle_endtag(self, tag):
        if tag == 'h3':
            self.bloques.append((self.modo[3:], tex(limpia(''.join(self.buf)).strip())))
            self.modo = None
        elif tag == 'h2':
            self.modo = None
        elif tag == 'span' and self.modo == 'n':
            if self.actual['v'] is not None or ''.join(self.actual['txt']).strip():
                self.versos.append(self.actual)
            self.actual = {'v': int(''.join(self.buf)), 'txt': [], 'notas': []}
            self.modo = 'p'
        elif tag == 'em' and self.modo == 'p':
            self.actual['txt'].append('}')
        elif tag == 'a' and self.en_nr:
            self.en_nr = False
        elif tag == 'p':
            self.versos.append(self.actual)
            for v in self.versos:
                v['txt'] = ''.join(v['txt']).strip()
            es_intro = all(v['v'] is None for v in self.versos)
            self.bloques.append(('intro' if es_intro else 'parrafo', self.versos))
            self.modo = None
    def handle_data(self, d):
        if self.en_nr:
            return
        if self.modo in ('h3-titulo', 'h3-division', 'n', 'h2'):
            self.buf.append(d)
        elif self.modo == 'p':
            self.actual['txt'].append(tex(limpia(d)))

def capitulo(html):
    p = Capitulo(); p.feed(html); p.close(); return p.bloques

# ------------------------------------------------------------ recuadros

def caja_ficha(f, abrev):
    partes = [r'\begin{ficha}{%s}{%s}{%s}' % (tex(limpia(f['pasaje'])), tex(limpia(f['tema'])),
                                               tex(limpia(f.get('fuerza', ''))))]
    for clave, rotulo in (('objecion', 'Objeción'), ('respuesta', 'Respuesta'),
                          ('replica', 'Réplica y contrarréplica')):
        if f.get(clave):
            partes.append(r'\fichasec{%s}%s\par' % (rotulo, tex(limpia(f[clave]))))
    if f.get('apoyo'):
        partes.append(r'\fichafuentes{%s}' % tex(limpia(f['apoyo'])))
    partes.append(r'\end{ficha}')
    return '\n'.join(partes)

def caja_padres(lista, titulo='Testimonio de los Padres'):
    out = [r'\begin{padres}{%s}' % titulo]
    for p in lista:
        obra = tex(limpia(p['obra']))
        if not obra.startswith('citado'):
            obra = r'\emph{%s}' % obra
        out.append(r'\padre{%s}{%s}{%s, %s}{%s}' % (
            tex(limpia(p['texto'])), tex(limpia(p['autor'])), obra, tex(p.get('ref', '')),
            tex(limpia(p.get('nota', '')))))
    out.append(r'\end{padres}')
    return '\n'.join(out)

def llamada(f):
    tema = limpia(f['tema'])
    if not tema.startswith('«'):
        tema = r'\emph{%s}' % tex(tema)
    else:
        tema = tex(tema)
    return r'\llamada{%s}{%s}' % (tema, tex(limpia(f['pasaje'].split(' (')[0])))

# ------------------------------------------------------------ montaje

def generar(slug, cap_desde, cap_hasta):
    st = json.loads((DATOS / 'straubinger' / f'{slug}.json').read_text())
    ba = json.loads((DATOS / 'biblia' / f'{slug}.json').read_text())
    abrev = ba['abreviatura']

    # Qué va detrás de cada versículo: {(c, v): [latex, ...]}
    tras = {}
    resaltar = set()
    def poner(c, v, s): tras.setdefault((c, v), []).append(s)

    for f in ba.get('fichas', []):
        refs = refs_del_libro(f['pasaje'], abrev)
        if not refs:
            continue
        c, a, b = refs[0]
        bloque = caja_ficha(f, abrev)
        if f.get('padres'):
            bloque += '\n' + caja_padres(f['padres'])
        poner(c, b, bloque)
        for (c2, a2, b2) in refs[1:]:
            if (c2, b2) != (c, b):
                poner(c2, b2, llamada(f))
    for p in ba.get('patristica', []):
        r = refs_del_libro(p['pasaje'], abrev)
        if r:
            poner(r[0][0], r[0][2], caja_padres([p], 'Los Padres leen'))
    for txt in RESALTAR.get(slug, []):
        c, a, b = rango(txt)
        resaltar.update((c, v) for v in range(a, b + 1))

    cuerpo = []
    caps = {c['id']: c for c in st['capitulos']}

    # Apertura del libro: título a toda página y la introducción de Straubinger.
    intro = caps.get('introduccion')
    cuerpo.append(r'\aperturalibro{%s}{%s}' % (ba.get('titulo_impreso', r'Evangelio según\\san ' + tex(st['nombre'])), tex(st['nombre'])))
    if intro:
        for tipo, contenido in capitulo(intro['html']):
            if tipo in ('intro', 'parrafo'):
                cuerpo.append(' '.join(v['txt'] for v in contenido) + '\n')
    cuerpo.append(r'\saltocapitulos{%d}' % cap_desde)

    for n in range(cap_desde, cap_hasta + 1):
        cap = caps[str(n)]
        notas = {k: inline(v) for k, v in cap['notas']}
        primero = True
        pendientes = []  # recuadros a colocar al final del párrafo
        for tipo, contenido in capitulo(cap['html']):
            if tipo == 'division':
                cuerpo.append(r'\division{%s}' % contenido)
            elif tipo == 'titulo':
                cuerpo.append(r'\pericopa{%s}' % contenido)
            elif tipo == 'parrafo':
                trozos = []
                if primero:
                    trozos.append(r'\capitulo{%d}' % n)
                for v in contenido:
                    if v['v'] is None:
                        trozos.append(v['txt']); continue
                    ref = f'{n},{v["v"]}'
                    num = '' if (primero and v['v'] == 1) else r'\vn{%d}' % v['v']
                    texto = v['txt']
                    if (n, v['v']) in resaltar:
                        texto = r'\clave{%s}' % texto
                    fn = ''.join(r'\nota{%s}' % notas[k] for k in v['notas'] if k in notas)
                    trozos.append(r'\vmark{%s}%s%s%s ' % (ref, num, texto, fn))
                    pendientes += tras.get((n, v['v']), [])
                    primero = False
                cuerpo.append(''.join(trozos).rstrip() + '\n')
                for p in pendientes:
                    cuerpo.append(p + '\n')
                pendientes = []
    plantilla = (AQUI / 'plantilla.tex').read_text()
    return (plantilla.replace('%%LIBRO%%', tex(st['nombre']))
                     .replace('%%MUESTRA%%', f'{st["nombre"]} {cap_desde}–{cap_hasta}')
                     .replace('%%CUERPO%%', '\n'.join(cuerpo)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('libro')
    ap.add_argument('capitulos', help='p. ej. 15-17')
    ap.add_argument('--salida', default='/tmp/biblia-impresa')
    a = ap.parse_args()
    d, _, h = a.capitulos.partition('-')
    sal = Path(a.salida); sal.mkdir(parents=True, exist_ok=True)
    (sal / 'biblia.tex').write_text(generar(a.libro, int(d), int(h or d)))
    if shutil.which('lualatex'):
        for _ in range(3):
            r = subprocess.run(['lualatex', '-interaction=nonstopmode', '-halt-on-error', 'biblia.tex'],
                               cwd=sal, capture_output=True, text=True)
            if r.returncode:
                print(r.stdout[-3000:]); sys.exit(1)
        print(sal / 'biblia.pdf')

if __name__ == '__main__':
    main()
