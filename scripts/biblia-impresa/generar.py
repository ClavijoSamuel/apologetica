#!/usr/bin/env python3
"""
Genera la Biblia apologética para imprenta (LuaLaTeX) a partir de los datos
de la web:

  src/data/straubinger/<libro>.json   texto bíblico, introducciones y notas de Straubinger
  src/data/biblia/<libro>.json        fichas de defensa de la fe, Padres, «Los Padres leen»
  palabras-jesus.json                 palabras de Jesús en los evangelios (palabras_jesus.py)

Uso:
  python3 scripts/biblia-impresa/generar.py                 # Biblia completa
  python3 scripts/biblia-impresa/generar.py mateo 16-17     # muestra de un libro

Escribe SALIDA/biblia.tex y lo compila con lualatex (las pasadas que hagan
falta para que no cambien las referencias de página ni las cabeceras). Necesita
TeX Live (texlive-luatex, texlive-latex-extra, texlive-lang-spanish,
texlive-pictures) y la fuente EB Garamond (OFL). Plantilla: plantilla.tex.

Colocación:
  - Cada ficha va en un recuadro tras el párrafo (o la estrofa) que contiene el
    último versículo de su pasaje principal, y su Testimonio de los Padres
    justo después. Un rombo marca el versículo en que empieza el pasaje.
  - Las demás referencias del mismo libro reciben una llamada breve.
  - Las fichas que tratan el libro entero o varios capítulos van tras la
    introducción del libro.
  - En los evangelios, las palabras de Jesús van en la tinta roja.
"""
import json, re, sys, subprocess, shutil, argparse
from html.parser import HTMLParser
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
DATOS = RAIZ / 'src' / 'data'

TITULOS = {
    'genesis': 'Génesis', 'exodo': 'Éxodo', 'levitico': 'Levítico', 'numeros': 'Números',
    'deuteronomio': 'Deuteronomio', 'josue': 'Josué', 'jueces': 'Jueces', 'rut': 'Rut',
    '1-samuel': 'Primer libro de Samuel', '2-samuel': 'Segundo libro de Samuel',
    '1-reyes': 'Primer libro de los Reyes', '2-reyes': 'Segundo libro de los Reyes',
    '1-cronicas': 'Primer libro de las Crónicas', '2-cronicas': 'Segundo libro de las Crónicas',
    'esdras': 'Esdras', 'nehemias': 'Nehemías', 'tobias': 'Tobías', 'judit': 'Judit', 'ester': 'Ester',
    '1-macabeos': 'Primer libro de los Macabeos', '2-macabeos': 'Segundo libro de los Macabeos',
    'job': 'Job', 'salmos': 'Salmos', 'proverbios': 'Proverbios', 'eclesiastes': 'Eclesiastés',
    'cantar-de-los-cantares': 'Cantar de los Cantares', 'sabiduria': 'Sabiduría',
    'eclesiastico': 'Eclesiástico', 'isaias': 'Isaías', 'jeremias': 'Jeremías',
    'lamentaciones': 'Lamentaciones', 'baruc': 'Baruc', 'ezequiel': 'Ezequiel', 'daniel': 'Daniel',
    'oseas': 'Oseas', 'joel': 'Joel', 'amos': 'Amós', 'abdias': 'Abdías', 'jonas': 'Jonás',
    'miqueas': 'Miqueas', 'nahum': 'Nahúm', 'habacuc': 'Habacuc', 'sofonias': 'Sofonías',
    'ageo': 'Ageo', 'zacarias': 'Zacarías', 'malaquias': 'Malaquías',
    'mateo': 'Evangelio según san Mateo', 'marcos': 'Evangelio según san Marcos',
    'lucas': 'Evangelio según san Lucas', 'juan': 'Evangelio según san Juan',
    'hechos': 'Hechos de los Apóstoles', 'romanos': 'Carta a los Romanos',
    '1-corintios': 'Primera carta a los Corintios', '2-corintios': 'Segunda carta a los Corintios',
    'galatas': 'Carta a los Gálatas', 'efesios': 'Carta a los Efesios', 'filipenses': 'Carta a los Filipenses',
    'colosenses': 'Carta a los Colosenses', '1-tesalonicenses': 'Primera carta a los Tesalonicenses',
    '2-tesalonicenses': 'Segunda carta a los Tesalonicenses', '1-timoteo': 'Primera carta a Timoteo',
    '2-timoteo': 'Segunda carta a Timoteo', 'tito': 'Carta a Tito', 'filemon': 'Carta a Filemón',
    'hebreos': 'Carta a los Hebreos', 'santiago': 'Carta de Santiago', '1-pedro': 'Primera carta de san Pedro',
    '2-pedro': 'Segunda carta de san Pedro', '1-juan': 'Primera carta de san Juan',
    '2-juan': 'Segunda carta de san Juan', '3-juan': 'Tercera carta de san Juan',
    'judas': 'Carta de san Judas', 'apocalipsis': 'Apocalipsis',
}
# Rótulo corto para la cabecera de página.
CABECERA = {'cantar-de-los-cantares': 'Cantar', 'mateo': 'Mateo', 'marcos': 'Marcos', 'lucas': 'Lucas',
            'juan': 'Juan', 'hechos': 'Hechos'}

ROJO_INI, ROJO_FIN = '', ''

# Marcas laterales: posiciones que se repiten a lo largo del canto.
PESTANAS = 14
ORDEN = {}  # libro -> número de orden en la Biblia (se rellena en main)

# ---------------------------------------------------------------- utilidades

def tex(s: str) -> str:
    """Escapa texto plano para LaTeX."""
    return (s.replace('\\', r'\textbackslash{}').replace('&', r'\&').replace('%', r'\%')
             .replace('$', r'\$').replace('#', r'\#').replace('_', r'\_')
             .replace('{', r'\{').replace('}', r'\}').replace('~', r'\textasciitilde{}')
             .replace('^', r'\textasciicircum{}'))

def comillas(s: str) -> str:
    """Comillas rectas → «» (dobles) y ‘’ (simples), según el contexto."""
    out = []
    for i, ch in enumerate(s):
        prev = s[i - 1] if i else ' '
        nxt = s[i + 1] if i + 1 < len(s) else ' '
        if prev in (ROJO_INI, ROJO_FIN): prev = s[i - 2] if i > 1 else ' '
        if nxt in (ROJO_INI, ROJO_FIN): nxt = s[i + 2] if i + 2 < len(s) else ' '
        if ch in '"\'':
            abre = (prev.isspace() or prev in '([{«“—–-:¿¡') and not (nxt.isspace() or nxt in '.,;:!?)»”')
            if ch == '"':
                out.append('«' if abre else '»')
            else:
                out.append('‘' if abre else '’')
        else:
            out.append(ch)
    return ''.join(out).replace(' »', '»')

def limpia(s: str) -> str:
    s = comillas(s)
    return s.replace(' -- ', ' – ').replace('...', '…')

def t(s):
    return tex(limpia(s or ''))

def rojo(s: str) -> str:
    """Convierte las marcas de palabras de Jesús en \\jesus{…}."""
    if ROJO_INI not in s and ROJO_FIN not in s:
        return s
    out, i = [], 0
    for m in re.finditer(f'{ROJO_INI}(.*?){ROJO_FIN}', s, flags=re.S):
        out.append(s[i:m.start()])
        dentro = m[1]
        if dentro.count('{') == dentro.count('}'):
            out.append(r'\jesus{%s}' % dentro)
        else:
            out.append(dentro)
        i = m.end()
    out.append(s[i:])
    return ''.join(out).replace(ROJO_INI, '').replace(ROJO_FIN, '')

# ------------------------------------------------------------ palabras de Jesús

PJ = json.loads((AQUI / 'palabras-jesus.json').read_text()) if (AQUI / 'palabras-jesus.json').exists() else {}

def marcar_jesus(slug, cap, html):
    """Inserta las marcas ROJO_INI/ROJO_FIN en el HTML del capítulo, contando
    el texto de cada versículo como palabras_jesus.st_versos."""
    tramos = PJ.get(slug)
    if not tramos:
        return html
    piezas = re.split(r'(<[^>]+>)', html)
    out, v, pos, saltar = [], None, 0, 0
    en_n = False
    for p in piezas:
        if p.startswith('<'):
            if re.match(r'<a class="nr"', p) or re.match(r'<h3', p):
                saltar += 1
            elif saltar and re.match(r'</a>|</h3>', p):
                saltar -= 1
            m = re.match(r'<span class="n"[^>]*id="[^"]*-c[^"]*v(\d+)"', p)
            if m:
                en_n = True
            elif en_n and p == '</span>':
                en_n = False
            out.append(p)
            continue
        if en_n:
            v = int(p); pos = 0
            out.append(p); continue
        if saltar or v is None:
            out.append(p); continue
        rs = tramos.get(f'{cap},{v}', [])
        nuevo = []
        for k, ch in enumerate(p):
            for a, b in rs:
                if pos + k == a: nuevo.append(ROJO_INI)
                if pos + k == b: nuevo.append(ROJO_FIN)
            nuevo.append(ch)
        pos += len(p)
        for a, b in rs:
            if pos == b: nuevo.append(ROJO_FIN)
        out.append(''.join(nuevo))
    return ''.join(out)

# ------------------------------------------------------------ HTML → bloques

class Inline(HTMLParser):
    """HTML en línea (notas, introducciones) → LaTeX."""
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
        self.out.append(t(d))
    def result(self):
        s = ''.join(self.out)
        s = re.sub(r'\x00REF\s*[^\x00]*?(\d+),\s*(\d+(?:[-–]\d+)?)\.?\s*\x00/REF\s*',
                   lambda m: r'\notaref{%s,%s} ' % (m[1], m[2]), s)
        return s.replace('\x00REF', '').replace('\x00/REF', '').strip()

def inline(html):
    p = Inline(); p.feed(html); p.close(); return p.result()


class Capitulo(HTMLParser):
    """Recorre el HTML de un capítulo y produce bloques:
       ('division'|'titulo'|'rotulo'|'h2', txt), ('parrafo', [frag]), ('estrofa', [[frag]])
       Cada fragmento: {'v': n|None, 'txt': latex, 'notas': [ids]}"""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.bloques = []
        self.modo = None
        self.buf = []
        self.frags = None
        self.actual = None
        self.en_nr = False
        self.estrofa = None
    def _nuevo(self, v=None):
        self.actual = {'v': v, 'txt': [], 'notas': []}
    def _cierra_frag(self):
        if self.actual is not None and (self.actual['v'] is not None or ''.join(self.actual['txt']).strip()):
            self.actual['txt'] = ''.join(self.actual['txt'])
            self.frags.append(self.actual)
        self.actual = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs); cls = a.get('class', '')
        if tag in ('h3', 'h4', 'h2'):
            self.modo = {'h3': 'h3-' + (cls or 'titulo'), 'h4': 'h3-rotulo', 'h2': 'h3-h2'}[tag]; self.buf = []
        elif tag == 'div' and cls == 'poesia':
            self.estrofa = []
        elif tag == 'p':
            self.modo = 'p'; self.frags = []; self._nuevo()
        elif tag == 'span' and cls == 'n':
            if self.modo == 'p':
                self._cierra_frag()
            self.modo_prev = self.modo
            self.modo = 'n'; self.buf = []
        elif tag == 'em' and self.modo == 'p':
            self.actual['txt'].append(r'\emph{')
        elif tag == 'a' and cls == 'nr':
            if self.actual is not None:
                self.actual['notas'].append(a['href'].rsplit('-', 1)[-1])
            self.en_nr = True
    def handle_endtag(self, tag):
        if tag in ('h3', 'h4', 'h2') and self.modo and self.modo.startswith('h3-'):
            txt = t(''.join(self.buf)).strip()
            if txt: self.bloques.append((self.modo[3:], txt))
            self.modo = None
        elif tag == 'span' and self.modo == 'n':
            self._nuevo(int(''.join(self.buf)))
            self.modo = 'p'
        elif tag == 'em' and self.modo == 'p':
            self.actual['txt'].append('}')
        elif tag == 'a' and self.en_nr:
            self.en_nr = False
        elif tag == 'p' and self.frags is not None:
            self._cierra_frag()
            if self.frags:
                if self.estrofa is not None:
                    self.estrofa.append(self.frags)
                else:
                    self.bloques.append(('parrafo', self.frags))
            self.frags = None
            self.modo = None
        elif tag == 'div' and self.estrofa is not None:
            if self.estrofa: self.bloques.append(('estrofa', self.estrofa))
            self.estrofa = None
    def handle_data(self, d):
        if self.en_nr:
            return
        if self.modo and self.modo.startswith('h3-') or self.modo == 'n':
            self.buf.append(d)
        elif self.modo == 'p' and self.actual is not None:
            self.actual['txt'].append(t(d))

def capitulo(html):
    p = Capitulo(); p.feed(html); p.close(); return p.bloques

# ------------------------------------------------------------ recuadros

NOTAS_FUERA = [
    r'\s*Versión libre del pasaje\.',
    r'\s*Traducción propia desde la edición inglesa enlazada\.',
    r'\s*Texto de la Liturgia de las Horas \(Oficio de lectura\), traducción litúrgica oficial en español\.',
]

def nota_padre(p):
    n = p.get('nota', '') or ''
    for r in NOTAS_FUERA:
        n = re.sub(r, '', n)
    return n.strip()

# ------------------------------------------------------------ referencias cruzadas
# Para cada ficha, otras fichas relacionadas con su página: primero las que
# tratan un pasaje que esta ficha cita (en su pasaje o en sus fuentes) y
# después las del mismo tema. Se calculan antes de componer (fichas_relacionadas).
RELACION = {}
CITA = re.compile(r'(?:((?:[123]\s)?[A-ZÁÉÍÓÚ][a-záéíóúñ]+)\.?\s+)?(\d+),(\d+)(?:[-–](\d+))?')

def citas(texto, abrs):
    out, libro = [], None
    for m in CITA.finditer(texto or ''):
        if m[1]:
            libro = m[1] if m[1] in abrs else None
        if libro:
            out.append((libro, int(m[2]), int(m[3]), int(m[4] or m[3])))
    return out

def fichas_relacionadas(slugs, maximo=4):
    abrs = abrevs()
    todas = []
    for slug in slugs:
        bpath = DATOS / 'biblia' / f'{slug}.json'
        if not bpath.exists():
            continue
        for f in json.loads(bpath.read_text()).get('fichas', []):
            principal = citas(f['pasaje'].split(' (')[0], abrs)
            todas.append({'slug': slug, 'f': f, 'ref': principal[0] if principal else None,
                          'citas': citas(f['pasaje'], abrs) + citas(f.get('apoyo') if isinstance(f.get('apoyo'), str)
                                                                    else '; '.join(f.get('apoyo') or []), abrs)})
    def cubre(cita, ref):
        return ref and cita[0] == ref[0] and cita[1] == ref[1] and cita[2] <= ref[3] and ref[2] <= cita[3]
    for x in todas:
        elegidas = []
        for y in todas:
            if y is x or y in elegidas:
                continue
            if any(cubre(c, y['ref']) for c in x['citas']):
                elegidas.append(y)
        tema = (x['f'].get('temas') or [None])[0]
        for y in todas:
            if len(elegidas) >= maximo:
                break
            if y is not x and y not in elegidas and tema and tema in (y['f'].get('temas') or []):
                elegidas.append(y)
        RELACION[(x['slug'], x['f']['n'])] = [(y['slug'], y['f']) for y in elegidas[:maximo]]

def caja_ficha(slug, f):
    partes = [r'\begin{ficha}{%s}{%s}{%s}{ficha:%s:%s}' % (t(f['pasaje']), t(f['tema']), t(f.get('fuerza', '')), slug, f['n'])]
    for clave, rotulo in (('objecion', 'Cuestión'), ('respuesta', 'Respuesta'),
                          ('replica', 'Réplica y contrarréplica'),
                          ('alcance', 'Alcance del argumento')):
        if f.get(clave):
            partes.append(r'\fichasec{%s}%s\par' % (rotulo, t(f[clave])))
    if f.get('apoyo'):
        ap = f['apoyo'] if isinstance(f['apoyo'], str) else '; '.join(f['apoyo'])
        partes.append(r'\fichafuentes{%s}' % t(ap))
    rel = RELACION.get((slug, f['n']))
    if rel:
        partes.append(r'\fichavease{%s}' % '; '.join(
            r'%s, p.~{\lining\pageref{ficha:%s:%s}}' % (t(g['pasaje'].split(' (')[0]), s2, g['n']) for s2, g in rel))
    partes.append(r'\end{ficha}')
    return '\n'.join(partes)

# Índice de Padres: cada cita, con su etiqueta para el número de página.
PADRES_IDX = []

def caja_padres(lista, titulo='Testimonio de los Padres'):
    out = [r'\begin{padres}{%s}' % titulo]
    for i, p in enumerate(lista):
        if i:
            out.append(r'\separapadres')
        etiqueta = 'padre:%d' % len(PADRES_IDX)
        PADRES_IDX.append((p, etiqueta))
        out.append(r'\label{%s}' % etiqueta)
        obra = t(p['obra'])
        if not obra.startswith('citado'):
            obra = r'\emph{%s}' % obra
        ref = t(p.get('ref', ''))
        nota = t(nota_padre(p))
        if p.get('contexto'):
            nota = (nota + ' ' if nota else '') + r'\emph{Contexto:} ' + t(p['contexto'])
        out.append(r'\padre{%s}{%s}{%s%s}{%s}' % (t(p['texto']), t(p['autor']), obra,
                                                  (', ' + ref) if ref else '', nota))
    out.append(r'\end{padres}')
    return '\n'.join(out)

def llamada(slug, f):
    tema = limpia(f['tema'])
    tema = tex(tema) if tema.startswith('«') else r'\emph{%s}' % tex(tema)
    return r'\llamada{%s}{%s}{ficha:%s:%s}' % (tema, tex(limpia(f['pasaje'].split(' (')[0])), slug, f['n'])

# ------------------------------------------------------------ ubicación

def salmo_vg(n):
    # Hebrea → capítulo de la Straubinger (Vulgata). El 9 y el 113 de la
    # Vulgata están partidos en dos capítulos: 9a/9b y 113a/113b.
    if n == 9: return '9a'
    if n == 10: return '9b'
    if n == 114: return '113a'
    if n == 115: return '113b'
    if n == 116: return '114'
    if n == 147: return '146'
    return str(n - 1 if 11 <= n <= 146 else n)

ABREVS = {}
def abrevs():
    if not ABREVS:
        for f in DATOS.joinpath('biblia').glob('*.json'):
            d = json.loads(f.read_text()); ABREVS[d['abreviatura']] = d['slug']
    return ABREVS

def rango(txt):
    m = re.match(r'\s*(\d+),(\d+)(?:[-–](\d+))?', txt)
    if not m:
        return None
    return int(m[1]), int(m[2]), int(m[3] or m[2])

# Libros de un solo capítulo: se citan sin capítulo («3 Jn 13-14»).
UN_CAPITULO = {'abdias', 'filemon', '2-juan', '3-juan', 'judas'}

def refs_del_libro(pasaje, abrev, slug):
    """Referencias del libro dentro de «pasaje»: [(c, v1, v2, c_ini), ...] en
    la numeración de la Straubinger (c es el id del capítulo, texto: «16»,
    «9a»). La primera es la principal. c_ini es el primer capítulo cuando la
    referencia abarca capítulos enteros («Núm 16–18»: c = 18, v1 = 1,
    v2 = 999, c_ini = 16); si no, es igual a c."""
    out, libro = [], abrev
    vg = re.search(r'\(Vg (\d+)\)', pasaje)
    trozos = [t for x in re.split(r'[;()]', pasaje) for t in re.split(r'\s+con\s+', x)]
    for trozo in trozos:
        trozo = re.sub(r'^con\s+', '', trozo.strip())
        if not trozo or trozo.startswith('Vg '):
            continue
        m = re.match(r'^((?:\d\s)?[A-ZÁÉÍÓÚ][a-záéíóúñ]+)\s+(.*)$', trozo)
        if m:
            libro, trozo = m[1], m[2]
        if libro != abrev:
            continue
        for k, sub in enumerate(trozo.split('.')):
            r = rango(sub)
            ci = None
            if not r:
                solo = re.match(r'^\s*(\d+)(?:[-–](\d+))?\s*$', sub)
                if not solo:
                    continue
                a, b = int(solo[1]), int(solo[2] or solo[1])
                if slug in UN_CAPITULO:
                    r = (1, a, b)                 # versículos del único capítulo
                elif k == 0:
                    r, ci = (b, 1, 999), a        # capítulos enteros
                else:
                    continue                      # «3,1-8.22»: ya cubierto por rango() abajo
            c, a, b = r
            ci = c if ci is None else ci
            if slug == 'salmos':
                c = vg[1] if (vg and not out and c not in (9, 10, 114, 115)) else salmo_vg(c)
                ci = c if ci == r[0] else salmo_vg(ci)
            out.append((str(c), a, b, str(ci)))
    return out

# ------------------------------------------------------------ montaje

def bloques_intro(html):
    """Introducción de Straubinger → LaTeX (títulos y párrafos)."""
    out = []
    html = re.sub(r'</?section[^>]*>', '', html)
    html = re.sub(r'<h2>\s*Introducción\s*</h2>', '', html)
    for m in re.finditer(r'<(h2|h3|h4|p)([^>]*)>(.*?)</\1>', html, flags=re.S):
        tag, attrs, cont = m[1], m[2], m[3]
        if tag in ('h2', 'h3', 'h4'):
            out.append(r'\introtitulo{%s}' % inline(cont))
        elif 'antetitulo' in attrs:
            out.append(r'\introantetitulo{%s}' % inline(cont))
        else:
            out.append(inline(cont) + '\n')
    return '\n'.join(out)

def generar_libro(slug, desde=None, hasta=None, ficha_idx=None):
    st = json.loads((DATOS / 'straubinger' / f'{slug}.json').read_text())
    bpath = DATOS / 'biblia' / f'{slug}.json'
    ba = json.loads(bpath.read_text()) if bpath.exists() else {'fichas': [], 'patristica': [], 'abreviatura': ''}
    abrev = ba['abreviatura']
    caps = {c['id']: c for c in st['capitulos']}

    # Último versículo de cada capítulo (para pasajes fuera de rango).
    maxv = {}
    for cid, c in caps.items():
        if cid[0].isdigit():
            vs = [int(x) for x in re.findall(r'<span class="n"[^>]*>(\d+)</span>', c['html'])]
            maxv[cid] = max(vs) if vs else 1

    tras, marcas, generales = {}, set(), []
    def poner(c, v, s):
        if c not in maxv:
            generales.append(s); return
        v = min(max(v, 1), maxv[c])
        tras.setdefault((c, v), []).append(s)

    for f in ba.get('fichas', []):
        refs = refs_del_libro(f['pasaje'], abrev, slug)
        # El testimonio de los Padres se guarda aparte (tupla) para fundirlo,
        # al volcar, con las lecturas patrísticas que caigan en el mismo sitio.
        testimonio = [dict(p, pasaje=p.get('pasaje') or f['pasaje'].split(' (')[0]) for p in f.get('padres', [])]
        piezas = [caja_ficha(slug, f)] + ([('T', testimonio)] if testimonio else [])
        if ficha_idx is not None:
            ficha_idx.setdefault('_pasajes', []).append((slug, f))
        if ficha_idx is not None:
            for tema in f.get('temas', []):
                ficha_idx.setdefault(tema, []).append((slug, f))
        if not refs:
            generales.extend(piezas); continue
        c, a, b, ci = refs[0]
        # Rombo donde empieza el pasaje (si abarca capítulos enteros, en el
        # primero); la ficha va tras su último versículo.
        marcas.add((ci, 1) if ci != c or b == 999 else (c, min(a, maxv.get(c, a))))
        for pz in piezas:
            poner(c, b, pz)
        for (c2, a2, b2, _) in refs[1:]:
            if (c2, b2) != (c, b) and c2 in maxv:
                poner(c2, b2, llamada(slug, f))
    # «Los Padres leen»: todas las lecturas que caen tras el mismo versículo
    # van en un solo recuadro, con el rótulo una sola vez.
    lecturas, sueltas = {}, []
    for p in ba.get('patristica', []):
        r = refs_del_libro(p['pasaje'], abrev, slug)
        if r and r[0][0] in maxv:
            c, v = r[0][0], min(max(r[0][2], 1), maxv[r[0][0]])
            lecturas.setdefault((c, v), []).append(p)
        else:
            sueltas.append(p)
    # Se guardan como listas y se funden al volcarlas: si varios versículos de
    # un mismo párrafo tienen lecturas, sale un único recuadro tras el párrafo.
    for (c, v), lista in lecturas.items():
        poner(c, v, lista)
    if sueltas:
        generales.append(sueltas)

    def volcar(bloques):
        # Citas patrísticas seguidas → un solo recuadro con un solo rótulo:
        # «Testimonio de los Padres» si sigue a una ficha, si no «Los Padres leen».
        out, acum, testimonio = [], [], False
        for b in bloques + [None]:
            if isinstance(b, tuple):
                acum += b[1]; testimonio = True; continue
            if isinstance(b, list):
                acum += b; continue
            if acum:
                titulo = 'Testimonio de los Padres' if testimonio else 'Los Padres leen'
                out.append(caja_padres(acum, titulo) + '\n'); acum, testimonio = [], False
            if b is not None:
                out.append(b + '\n')
        return out

    cuerpo = []
    testamento = 'NUEVO TESTAMENTO' if st['testamento'] == 'NT' else 'ANTIGUO TESTAMENTO'
    cuerpo.append(r'\aperturalibro{%s}{%s}{%s}{libro:%s}{%s}{%d}' % (
        tex(TITULOS.get(slug, st['nombre'])), tex(CABECERA.get(slug, st['nombre'])), testamento, slug,
        tex(abrev or slug[:3].capitalize()), ORDEN.get(slug, 0) % PESTANAS))
    intro = caps.get('introduccion')
    if intro:
        cuerpo.append(r'\begin{introlibro}')
        cuerpo.append(bloques_intro(intro['html']))
        cuerpo.append(r'\end{introlibro}')
    cuerpo += volcar(generales)

    # Capítulos en el orden del libro (los Salmos tienen 9a, 9b, 113a, 113b).
    numero = lambda cid: int(re.match(r'\d+', cid)[0])
    numeros = [c['id'] for c in st['capitulos'] if c['id'][0].isdigit()]
    if desde:
        numeros = [n for n in numeros if desde <= numero(n) <= (hasta or desde)]
        if numeros and numero(numeros[0]) > 1:
            cuerpo.append(r'\saltocapitulos{%d}' % numero(numeros[0]))
    salmos = slug == 'salmos'
    for n in numeros:
        cap = caps[n]
        html = marcar_jesus(slug, n, cap['html'])
        notas = {k: inline(v) for k, v in cap['notas']}
        primero = True
        if salmos:
            cuerpo.append(r'\salmo{%s}' % tex(cap.get('etiqueta', f'Salmo {n}')))
        def frag_tex(fr, inicio):
            nonlocal primero
            if fr['v'] is None:
                return rojo(fr['txt'])
            ref = f'{n.upper()},{fr["v"]}'
            num = '' if (inicio and fr['v'] == 1 and not salmos) else r'\vn{%d}' % fr['v']
            if (n, fr['v']) in marcas:
                num = r'\fichamarca{}' + num
            fn = ''.join(r'\nota{%s}' % notas[k] for k in fr['notas'] if k in notas)
            return r'\vmark{%s}%s%s%s' % (ref, num, rojo(fr['txt']).strip(), fn)
        pendientes = []
        for tipo, contenido in capitulo(html):
            if tipo != 'estrofa' and not primero:
                cuerpo.append(r'\capcerrar')
            if tipo == 'division':
                cuerpo.append(r'\division{%s}' % contenido)
            elif tipo in ('titulo', 'h2'):
                cuerpo.append(r'\pericopa{%s}' % contenido)
            elif tipo == 'rotulo':
                cuerpo.append(r'\rotulo{%s}' % contenido)
            elif tipo in ('parrafo', 'estrofa'):
                lineas = [contenido] if tipo == 'parrafo' else contenido
                salida = []
                abre = primero and not salmos
                for k, linea in enumerate(lineas):
                    trozos = []
                    if primero and k == 0 and not salmos:
                        trozos.append(r'\capitulo{%d}' % numero(n))
                    for fr in linea:
                        trozos.append(frag_tex(fr, primero))
                        if fr['v'] is not None:
                            pendientes += tras.get((n, fr['v']), [])
                            primero = False
                    salida.append(' '.join(x for x in trozos if x).strip())
                if tipo == 'parrafo':
                    cuerpo.append(r'\btxt ' + salida[0] + (r'\capitulopar' if abre else r'\par') + r'\etxt' + '\n')
                else:
                    cuerpo.append(r'\begin{estrofa}' + '\n' + '\n'.join(r'\linea{%s}' % s for s in salida) + '\n' + r'\end{estrofa}' + '\n')
                if pendientes:
                    cuerpo.append(r'\capcerrar')
                cuerpo += volcar(pendientes)
                pendientes = []
        cuerpo += volcar(pendientes)
    return '\n'.join(cuerpo)


def generar_seccion(slug):
    """Introducciones generales (Nuevo Testamento, cartas paulinas, sapienciales…)."""
    st = json.loads((DATOS / 'straubinger' / f'{slug}.json').read_text())
    html = st['capitulos'][0]['html']
    return '\n'.join([r'\introgeneral{%s}' % tex(st['nombre']), r'\begin{introlibro}',
                      bloques_intro(html), r'\end{introlibro}'])


def indice_pasajes(idx):
    # Fichas en el orden de la Biblia.
    out = [r'\begin{indicepasajes}']
    libro = None
    for slug, f in idx.get('_pasajes', []):
        if slug != libro:
            libro = slug
            out.append(r'\indicetema{%s}' % tex(TITULOS.get(slug, slug)))
        out.append(r'\indiceficha{%s}{%s}{ficha:%s:%s}' % (t(f['pasaje'].split(' (')[0]), t(f['tema']), slug, f['n']))
    out.append(r'\end{indicepasajes}')
    return '\n'.join(out)


def nombre_indice(autor):
    # «San Juan Crisóstomo» → «Juan Crisóstomo, san», para ordenar por el nombre.
    m = re.match(r'^(San|Santa|Santo)\s+(.*?)(\s+\(.*\))?$', autor)
    if m and ' y ' not in m[2]:
        return '%s, %s%s' % (m[2], m[1].lower(), m[3] or '')
    return autor


def clave_orden(txt):
    import unicodedata
    s = unicodedata.normalize('NFD', txt.lower())
    return ''.join(c for c in s if not unicodedata.combining(c))


def indice_padres():
    autores = {}
    for p, etiqueta in PADRES_IDX:
        autores.setdefault(nombre_indice(p['autor'].strip()), []).append((p, etiqueta))
    out = [r'\begin{indicepadres}']
    for autor in sorted(autores, key=lambda a: clave_orden(re.sub(r'^(San|Santa|Santo) ', '', a))):
        out.append(r'\indicetema{%s}' % t(autor))
        citas = sorted(autores[autor], key=lambda x: (clave_orden(x[0]['obra']), x[1]))
        for p, etiqueta in citas:
            obra = t(p['obra'])
            obra = obra if obra.startswith('citado') else r'\emph{%s}' % obra
            ref = t(p.get('ref', ''))
            out.append(r'\indicepadre{%s%s}{%s}{%s}' % (obra, (' ' + ref) if ref else '',
                                                        t(p.get('pasaje', '').split(' (')[0]), etiqueta))
    out.append(r'\end{indicepadres}')
    return '\n'.join(out)


def indice_fichas(idx):
    temas = json.loads(subprocess.run(['node', '-e', '''
      const fs=require('fs');const s=fs.readFileSync('src/data/biblia/index.ts','utf8');
      const m=s.match(/TEMAS[^=]*=\\s*({[\\s\\S]*?\\n});/);const o=eval('('+m[1]+')');
      console.log(JSON.stringify(Object.entries(o).map(([k,v])=>[k,v.nombre])));'''],
      cwd=RAIZ, capture_output=True, text=True).stdout)
    out = [r'\begin{indicefichas}']
    for clave, nombre in temas:
        fichas = idx.get(clave, [])
        if not fichas: continue
        out.append(r'\indicetema{%s}' % tex(nombre))
        for slug, f in fichas:
            out.append(r'\indiceficha{%s}{%s}{ficha:%s:%s}' % (t(f['pasaje'].split(' (')[0]), t(f['tema']), slug, f['n']))
    out.append(r'\end{indicefichas}')
    return '\n'.join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('libro', nargs='?')
    ap.add_argument('capitulos', nargs='?', help='p. ej. 15-17')
    ap.add_argument('--salida', default='/tmp/biblia-impresa')
    ap.add_argument('--formato', default='150x230')
    ap.add_argument('--margen', type=float, default=30)
    ap.add_argument('--sin-compilar', action='store_true')
    a = ap.parse_args()
    indice = json.loads((DATOS / 'straubinger' / '_indice.json').read_text())
    for k, e in enumerate(x for x in indice if not x['intro']):
        ORDEN[e['slug']] = k
    # En una muestra de un solo libro, solo se remite a fichas del mismo libro.
    fichas_relacionadas([a.libro] if a.libro else [e['slug'] for e in indice if not e['intro']])
    idx = {}
    partes = []
    if a.libro:
        d, _, h = (a.capitulos or '').partition('-')
        partes.append(generar_libro(a.libro, int(d) if d else None, int(h or d) if d else None, idx))
        muestra = f'Muestra: {TITULOS.get(a.libro, a.libro)} {a.capitulos or ""}'.strip()
    else:
        muestra = ''
        actual = None
        for e in indice:
            if e['testamento'] != actual:
                actual = e['testamento']
                partes.append(r'\partetestamento{%s}' % ('Antiguo Testamento' if actual == 'AT' else 'Nuevo Testamento'))
            partes.append(generar_seccion(e['slug']) if e['intro'] else generar_libro(e['slug'], ficha_idx=idx))
    libros, actual = [], None
    for e in (indice if not a.libro else [x for x in indice if x['slug'] == a.libro]):
        if e['intro']: continue
        if e['testamento'] != actual:
            actual = e['testamento']
            libros.append(r'\par\addvspace{6pt}{\color{rubrica}\fontsize{7pt}{9pt}\selectfont\addfontfeature{LetterSpace=12}%s\par}\vspace{2pt}'
                          % ('ANTIGUO TESTAMENTO' if actual == 'AT' else 'NUEVO TESTAMENTO'))
        libros.append(r'%s\nobreak\dotfill\nobreak{\lining\pageref{libro:%s}}\par' % (tex(TITULOS.get(e['slug'], e['slug'])), e['slug']))
    libros.append(r'\par\addvspace{6pt}{\color{rubrica}\fontsize{7pt}{9pt}\selectfont\addfontfeature{LetterSpace=12}AL FINAL DEL VOLUMEN\par}\vspace{2pt}')
    for etiqueta, nombre in (('mapas', 'Mapas'), ('pasajes', 'Índice de pasajes'), ('temas', 'Índice de fichas por temas'),
                             ('padres', 'Índice de los Padres de la Iglesia')):
        libros.append(r'%s\nobreak\dotfill\nobreak{\lining\pageref{indice:%s}}\par' % (nombre, etiqueta))
    ancho, alto = (float(x) for x in a.formato.split('x'))
    plantilla = (AQUI / 'plantilla.tex').read_text()
    sal = Path(a.salida); sal.mkdir(parents=True, exist_ok=True)
    mapas = ''
    r = subprocess.run([sys.executable, str(AQUI / 'mapas.py'), '--salida', str(sal)], capture_output=True, text=True)
    if r.returncode == 0:
        nota = 'Costas y ríos actuales (Natural Earth). «(trad.)»: identificación tradicional, discutida.'
        mapas = '\n'.join([r'\begin{mapas}',
                           r'\paginamapa{mapa-tierra-santa.pdf}{Tierra Santa en tiempos de Jesús}{%s}' % nota,
                           r'\paginamapagirado{mapa-oriente.pdf}{Oriente antiguo: de Abrahán al destierro}{%s}' % nota,
                           r'\paginamapagirado{mapa-iglesia.pdf}{La Iglesia de los apóstoles y de los Padres}{%s}' % nota,
                           r'\end{mapas}'])
    else:
        print('Aviso: sin mapas (mapas.py falló):', r.stderr[-500:], file=sys.stderr)
    doc = (plantilla.replace('%%MAPAS%%', mapas).replace('%%ANCHO%%', f'{ancho:g}').replace('%%ALTO%%', f'{alto:g}')
                    .replace('%%MARGEN%%', f'{a.margen:g}')
                    .replace('%%PESTANAALTO%%', f'{(alto - 19 - 17) / PESTANAS:.2f}').replace('%%MUESTRA%%', muestra)
                    .replace('%%INDICEFICHAS%%', '\n'.join([indice_pasajes(idx), indice_fichas(idx), indice_padres()]))
                    .replace('%%INDICELIBROS%%', '\n'.join(libros))
                    .replace('%%CUERPO%%', '\n'.join(partes)))
    (sal / 'biblia.tex').write_text(doc)
    shutil.copy(AQUI / 'cabecera.lua', sal / 'cabecera.lua')
    if a.sin_compilar or not shutil.which('lualatex'):
        print(sal / 'biblia.tex'); return
    # Se compila hasta que las referencias de página (.aux) y las cabeceras
    # (.cab, ver cabecera.lua) dejan de cambiar: cada pasada usa lo que anotó
    # la anterior, y un número de página más largo en una llamada puede mover
    # una línea.
    def estado():
        return tuple((sal / f).read_bytes() if (sal / f).exists() else b'' for f in ('biblia.aux', 'biblia.cab'))
    for pasada in range(1, 7):
        antes = estado()
        r = subprocess.run(['lualatex', '-interaction=nonstopmode', '-halt-on-error', 'biblia.tex'],
                           cwd=sal, capture_output=True, text=True)
        if r.returncode:
            print(r.stdout[-3000:]); sys.exit(1)
        if pasada >= 2 and estado() == antes:
            break
    else:
        print('Aviso: las referencias no se estabilizaron tras 6 pasadas', file=sys.stderr)
    print(sal / 'biblia.pdf')

if __name__ == '__main__':
    main()
