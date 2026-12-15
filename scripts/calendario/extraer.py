"""Extrae del Calendario Litúrgico-Pastoral de la CEE (texto de `pdftotext -layout`)
los datos objetivos de cada día: celebración, grado, color, lecturas (solo las citas),
Gloria/Credo, oficio, semana del salterio, días de precepto y jornadas.
No copia los comentarios ni los elogios del Martirologio (derechos de la CEE):
los resúmenes de vidas van aparte, redactados a mano, en src/data/santoral.json.

Uso: python3 -I scripts/calendario/extraer.py calendario.txt src/data/calendario-liturgico.json
"""
import json, re, sys
from datetime import date, timedelta

MESES = {'ENERO': 1, 'FEBRERO': 2, 'MARZO': 3, 'ABRIL': 4, 'MAYO': 5, 'JUNIO': 6, 'JULIO': 7,
         'AGOSTO': 8, 'SEPTIEMBRE': 9, 'OCTUBRE': 10, 'NOVIEMBRE': 11, 'DICIEMBRE': 12}
ORD = {'primera': 1, 'segunda': 2, 'tercera': 3, 'cuarta': 4}
COLORES = ['morado', 'blanco', 'rojo', 'verde', 'rosa', 'azul', 'negro', 'dorado']

src, dst = sys.argv[1], sys.argv[2]
lineas = open(src, encoding='utf-8').read().split('\n')

# Quitar cabeceras y pies de página («30 – Diciembre», «I Semana de Adviento – 29») y saltos de página
limpias = []
for l in lineas:
    l = l.replace('\f', '').replace('\uf0ae', '').replace('\uf03d', '')
    s = l.strip()
    if re.fullmatch(r'\d+ – \S.*', s) or re.fullmatch(r'.+ – \d+', s):
        continue
    limpias.append(l.rstrip())

inicio = next(i for i, l in enumerate(limpias) if 'MES DE NOVIEMBRE 2026' in l)
ano, mes = 2026, 11
dias = []  # (fecha, parte, [lineas])
actual = None
ultimo = None
for l in limpias[inicio:]:
    m = re.search(r'MES DE ([A-ZÁÉÍÓÚ]+)', l)
    if m and m.group(1) in MESES:
        nuevo = MESES[m.group(1)]
        if nuevo < mes: ano += 1
        mes = nuevo
        continue
    m = re.match(r'^(\d{1,2}) (0 )?([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ .].*)$', l)
    if m:
        d = int(m.group(1))
        try:
            f = date(ano, mes, d)
        except ValueError:
            f = None
        if f and (ultimo is None or f in (ultimo, ultimo + timedelta(days=1))):
            ultimo = f
            actual = {'fecha': f, 'precepto': bool(m.group(2)), 'lineas': [m.group(3)]}
            dias.append(actual)
            if f == date(2027, 12, 31) and 'Después' in l:
                pass
            continue
    if actual is not None:
        actual['lineas'].append(l)
    if ultimo == date(2027, 12, 31) and actual and len(actual['lineas']) > 60:
        break


def unir(ls):
    t = ' '.join(x.strip() for x in ls)
    t = re.sub(r'(\w)- (\w)', r'\1\2', t)
    return re.sub(r'\s+', ' ', t).strip()


def ref_de(t):
    m = re.match(r'^((?:Salmo: )?(?:\d )?[A-ZÁÉÍÓÚ][a-záéíóúü]*\.? ?[\d][\d,;\s.\-—–abcdef]*?)\.\s+(?=[A-ZÁÉÍÓÚ¡¿«R])', t)
    return m.group(1).replace('Salmo: ', '').strip() if m else None


PROPIOS = ['España', 'San Pedro', 'Santos Lugares', 'Sagrada Familia', 'Acción Católica', 'Apostolado Seglar',
           'Infancia Misionera', 'Vida Consagrada', 'Pro Orantibus', 'Vocaciones Nativas', 'Domund', 'Iglesia Diocesana']


def jornada(t):
    t = re.sub(r'\s*\((?:pontificia|mundial)[^)]*\)', '', t).strip()
    t = t[:1] + t[1:].lower()
    for p in PROPIOS:
        t = re.sub(re.escape(p.lower()), p, t)
    return t


salida = {}
salterio = None
pendiente = None
for b in dias:
    ls = b['lineas']
    cab = ls[0]
    tarde = bool(re.search(r'Después de la Hora Nona|por la tarde|En la noche', cab))
    texto = '\n'.join(ls)
    # Semana del salterio: la marca aparece en las I Vísperas o en el propio día
    m = re.search(r'(Primera|Segunda|Tercera|Cuarta) semana del [sS]alterio', texto)
    if m:
        # La marca vale desde el día en que aparece si es domingo; si no, desde el día siguiente
        if tarde or b['fecha'].weekday() != 6: pendiente = (ORD[m.group(1).lower()], b['fecha'])
        else: salterio = ORD[m.group(1).lower()]
    if tarde:
        continue
    if pendiente and b['fecha'] > pendiente[1]:
        salterio, pendiente = pendiente[0], None
    hasta = bool(re.search(r'Hasta la (Hora (de )?Nona|noche)', cab))
    # Cabecera: primera línea + continuaciones sangradas hasta línea en blanco o texto a columna 0
    tit = [] if hasta else [cab]
    i = 1
    while i < len(ls) and ls[i].startswith(' ') and ls[i].strip() and not ls[i].strip().startswith(('Misa', 'MISAL')):
        tit.append(ls[i]); i += 1
    titulo = unir(tit)
    if titulo.startswith('0 '):
        b['precepto'] = True
        titulo = titulo[2:]
    penitencia = None
    m = re.search(r'\s*(Ayuno y abstinencia|Abstinencia|Ayuno \(recomendado\))\s*$', titulo)
    if m:
        penitencia = m.group(1)
        titulo = titulo[:m.start()].strip()
    titulo = re.sub(r'^(LUNES|MARTES|MIÉRCOLES|JUEVES|VIERNES|SÁBADO|DOMINGO)\. ', '', titulo)
    # Opciones «o SAN ...»
    partes = [p.strip(' ,') for p in re.split(r'\s+o (?=[A-ZÁÉÍÓÚ]{2,}|San |Santa |Beat)', titulo)]
    # Colores (líneas «Misa de ...»)
    misa = []
    for j, l in enumerate(ls):
        if l.startswith('Misa '):
            k = j
            while k < len(ls) and ls[k].strip() and not ls[k].strip().startswith(('MISAL', 'Liturgia', 'LECC')):
                misa.append(ls[k]); k += 1
            break
    misa_t = unir(misa)
    colores = []
    for c in re.findall(r'\(([a-z ]+?)\)', misa_t):
        for x in re.split(r' o | y ', c):
            if x in COLORES and x not in colores: colores.append(x)
    misal = unir([l for l in ls if 'MISAL:' in l][:1] + [])
    mi = texto.find('MISAL:')
    misal = unir(texto[mi:texto.find('LECC', mi) if texto.find('LECC', mi) > 0 else mi + 300].split('\n')) if mi >= 0 else ''
    gloria = bool(re.search(r'(?<!sin )Gl\.', misal))
    credo = bool(re.search(r'(?<!sin )Cr\.', misal))
    # Lecturas: primer juego de citas
    lect = []
    li = texto.find('LECC')
    if li >= 0:
        bloque = texto[li:].split('\n')
        items, cur, sangria, saltar = [], None, 99, False
        for l in bloque[1:]:
            s = l.strip()
            sang = len(l) - len(l.lstrip())
            if s.startswith('- '):
                if cur: items.append(cur)
                cur, sangria, saltar = s[2:], sang, False
                continue
            if s.startswith('o bien') and (cur or items) and 'cf. vol' not in s:
                # lectura alternativa de la anterior: se omite
                if cur: items.append(cur)
                cur, saltar = None, True
                continue
            if saltar and sang > sangria and s:
                continue
            if cur is not None and s and sang > sangria + 1 and not re.match(r'[A-ZÁÉÍÓÚ]', s) and not cur.rstrip().endswith('.'):
                cur += ' ' + s
                continue
            if cur is not None and s and sang > sangria + 1 and not cur.rstrip().endswith('.') and len(cur) < 120:
                cur += ' ' + s
                continue
            if cur is not None and s and sang > sangria + 1 and re.match(r'[a-záéíóú]', s):
                cur += ' ' + s
                continue
            if items or cur:
                break
        if cur: items.append(cur)
        for it in items:
            r = ref_de(it)
            if r: lect.append(r)
    # Liturgia de las Horas
    lh = ''
    m = re.search(r'Liturgia de las Horas: (.*?)(?:\nMartirologio|\n\s*CALENDARIOS|\Z)', texto, re.S)
    if m: lh = unir(m.group(1).split('\n'))
    antifona = None
    m2 = re.search(r'[aA]nt\.\s*Mag\.\s*«([^»]+)»', lh)
    if m2: antifona = m2.group(1)
    oficio = re.split(r'\. |, ant| \(', lh)[0].rstrip('.') if lh else ''
    oficio = re.sub(r'\bprop$', 'propio', oficio)
    tedeum = 'Te Deum' in lh
    # Jornadas
    jornadas = []
    for m in re.finditer(r'\n\s*((?:JORNADA|DÍA|CAMPAÑA|COLECTA)[^:]*?)\s*\(([^)]*)\)\s*:', texto):
        jornadas.append(jornada(unir(m.group(1).split('\n'))))
    # Elogio (solo para saber que existe; no se copia)
    elogio = 'Martirologio Romano)' in unir(texto.split('\n'))
    f = b['fecha'].isoformat()
    salida[f] = {
        'titulo': partes[0], 'opciones': partes[1:], 'colores': colores,
        'precepto': b['precepto'], 'gloria': gloria, 'credo': credo, 'lecturas': lect,
        'oficio': oficio, 'teDeum': tedeum, 'antifonaO': antifona, 'jornadas': jornadas,
        'salterio': salterio, 'elogio': elogio, 'penitencia': penitencia,
    }

# Días que el texto maqueta de forma especial (varias misas, Triduo)
for f in ('2026-12-25', '2027-12-25'):
    salida[f].update(titulo='NATIVIDAD DEL SEÑOR, solemnidad', precepto=True, oficio='oficio de la solemnidad',
                     nota='Hay tres misas propias: de medianoche, de la aurora y del día.')
salida['2027-03-21']['lecturas'] = ['Mc 11, 1-10', 'Is 50, 4-7', 'Sal 21', 'Flp 2, 6-11', 'Mc 14, 1 — 15, 47']
salida['2027-03-21']['nota'] = 'Antes de la misa se bendicen los ramos y se hace la procesión (evangelio: Mc 11, 1-10).'
salida['2027-03-25'].update(titulo='JUEVES SANTO', credo=False,
                            nota='Por la mañana, misa crismal en la catedral; por la tarde, misa de la Cena del Señor, con la que empieza el Triduo pascual.')
salida['2027-03-26'].update(colores=['rojo'], oficio='oficio propio',
                            nota='No se celebra la misa: se celebra la Pasión del Señor, con la adoración de la Cruz y la comunión.')
salida['2027-03-27'].update(colores=[], oficio='oficio propio',
                            nota='No se celebra la misa durante el día: la Iglesia aguarda junto al sepulcro hasta la Vigilia pascual de la noche.')

# Citas que el texto maqueta sin guion o con letras sueltas
salida['2027-02-18']['lecturas'] = ['Est 4, 17k. l-z', 'Sal 137', 'Mt 7, 7-12']
salida['2027-07-20']['lecturas'] = ['Ex 14, 21 — 15, 1', 'Ex 15, 8-9. 10 y 12. 17', 'Mt 12, 46-50']
salida['2027-08-12']['lecturas'] = ['Jos 3, 7-10a. 11. 13-17', 'Sal 113 A', 'Mt 18, 21 — 19, 1']
salida['2027-10-13']['lecturas'] = ['Rom 2, 1-11', 'Sal 61', 'Lc 11, 42-46']
salida['2027-11-02']['nota'] = 'Cada sacerdote puede celebrar hoy tres misas por los difuntos; las lecturas se eligen entre las de las misas de difuntos.'

# Tiempo litúrgico, semana y ciclo de lecturas (calculados por la fecha)
ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII',
       'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI',
       'XXXII', 'XXXIII', 'XXXIV']
D = lambda s: date.fromisoformat(s)
ADV1, NAV, BAU, CEN, CUA1, RAMOS, JS, PASCUA, PENT, CREY, ADV2 = map(D, [
    '2026-11-29', '2026-12-25', '2027-01-10', '2027-02-10', '2027-02-14', '2027-03-21', '2027-03-25', '2027-03-28',
    '2027-05-16', '2027-11-21', '2027-11-28'])


def tiempo_de(f):
    sem = lambda desde: (f - desde).days // 7 + 1
    if ADV1 <= f < NAV:
        return 'adviento', f'{ROM[sem(ADV1)]} semana de Adviento'
    if NAV <= f <= BAU:
        return 'navidad', 'Octava de Navidad' if f <= NAV + timedelta(days=7) else 'Tiempo de Navidad'
    if BAU < f < CEN:
        return 'ordinario', f'{ROM[(f - BAU).days // 7 + 1]} semana del Tiempo Ordinario'
    if CEN <= f < CUA1:
        return 'cuaresma', 'Comienzo de la Cuaresma'
    if CUA1 <= f < RAMOS:
        return 'cuaresma', f'{ROM[sem(CUA1)]} semana de Cuaresma'
    if RAMOS <= f < JS + timedelta(days=1):
        return 'cuaresma', 'Semana Santa'
    if JS < f < PASCUA:
        return 'triduo', 'Triduo pascual'
    if PASCUA <= f <= PENT:
        if f < PASCUA + timedelta(days=7):
            return 'pascua', 'Octava de Pascua'
        return 'pascua', f'{ROM[sem(PASCUA)]} semana de Pascua'
    if PENT < f < ADV2:
        domingo = f - timedelta(days=(f.weekday() + 1) % 7)
        return 'ordinario', f'{ROM[34 - (CREY - domingo).days // 7]} semana del Tiempo Ordinario'
    if ADV2 <= f < D('2027-12-25'):
        return 'adviento', f'{ROM[sem(ADV2)]} semana de Adviento'
    return 'navidad', 'Octava de Navidad'


for f, v in salida.items():
    fd = D(f)
    v['tiempo'], v['semana'] = tiempo_de(fd)
    v['ciclo'] = 'B' if fd < ADV2 else 'C'
    v['anoFerial'] = 'I' if fd < ADV2 else 'II'
    if NAV <= fd <= NAV + timedelta(days=7) or D('2027-12-25') <= fd or JS < fd < PASCUA + timedelta(days=7):
        v['salterio'] = None
    v.setdefault('nota', None)

json.dump(salida, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(salida), 'días', min(salida), max(salida))
