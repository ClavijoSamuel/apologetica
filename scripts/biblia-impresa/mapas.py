#!/usr/bin/env python3
"""
Mapas de la Biblia apologética impresa (PDF vectorial, dos tintas).

  1. Tierra Santa en tiempos de Jesús
  2. Oriente antiguo: de Abrahán al destierro
  3. La Iglesia de los apóstoles y de los Padres

Costas, lagos y ríos: Natural Earth (dominio público), 1:10 millones. Se
descargan la primera vez de github.com/nvkelso/natural-earth-vector y se
guardan en ~/.cache/natural-earth. Las posiciones de los lugares son las de
los yacimientos o ciudades actuales que se identifican con ellos; donde la
identificación es discutida (Emaús, Sinaí, Betania del Jordán) se sigue la
tradicional y se marca con «(trad.)».

Necesita: pip install matplotlib shapely, y la fuente EB Garamond en ~/.fonts.

    python3 scripts/biblia-impresa/mapas.py --salida /tmp/biblia
"""
import argparse, json, math, urllib.request
from pathlib import Path

import matplotlib
matplotlib.use('pdf')
import matplotlib.pyplot as plt
from matplotlib import font_manager
from shapely.geometry import shape, box

CACHE = Path.home() / '.cache' / 'natural-earth'
URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{}.geojson'

ROJO = '#A61E1A'
MAR = '#E4E4E4'
TIERRA = '#FFFFFF'
COSTA = '#555555'
RIO = '#8A8A8A'

LAGOS = {'Sea of Galilee', 'Dead Sea', 'Lake Van', 'Lake Urmia', 'Lake Tuz', 'Lake Beysehir', 'Lake Egirdir',
         'Lake Bardawil', 'Lake Qarun', 'Lake Manzala', 'Lake Burullus', 'Lake Maryut', 'Lake Garda',
         'Lake Maggiore', 'Lake Como', 'Lake Geneva', 'Lake Constance', 'Lake Ohrid', 'Lake Prespa'}
RIOS = {'Jordan', 'Tigris', 'Dicle', 'Euphrates', 'Firat', 'Al Furat', 'Nile', 'Rosetta Branch',
        'Damietta Branch', 'Shatt al Arab', 'Orontes', 'Asi', 'Tiber', 'Tevere', 'Rhône', 'Rhone', 'Po',
        'Danube', 'Halys', 'Kizilirmak', 'Byk Menderes'}


def capa(nombre):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f'{nombre}.geojson'
    if not f.exists():
        urllib.request.urlretrieve(URL.format(nombre), f)
    return json.loads(f.read_text())['features']


def fuente():
    for f in font_manager.findSystemFonts([str(Path.home() / '.fonts')]):
        font_manager.fontManager.addfont(f)
    plt.rcParams['font.family'] = 'EB Garamond'
    plt.rcParams['pdf.fonttype'] = 42


def dibujar_geom(ax, g, **kw):
    polys = getattr(g, 'geoms', [g])
    for p in polys:
        if p.geom_type == 'Polygon':
            x, y = p.exterior.xy
            ax.fill(x, y, **kw)
            for i in p.interiors:
                x, y = i.xy
                ax.fill(x, y, facecolor=MAR, edgecolor=kw.get('edgecolor', 'none'), linewidth=kw.get('linewidth', 0))
        elif p.geom_type in ('LineString', 'MultiLineString'):
            for l in getattr(p, 'geoms', [p]):
                x, y = l.xy
                ax.plot(x, y, **kw)


def base(ax, ext, tierra_capa='ne_10m_land'):
    marco = box(ext[0], ext[2], ext[1], ext[3])
    ax.set_facecolor(MAR)
    for f in capa(tierra_capa):
        g = shape(f['geometry'])
        if g.intersects(marco):
            dibujar_geom(ax, g.intersection(marco), facecolor=TIERRA, edgecolor=COSTA, linewidth=.35)
    for f in capa('ne_10m_rivers_lake_centerlines'):
        if f['properties'].get('name') in RIOS:
            g = shape(f['geometry'])
            if g.intersects(marco):
                dibujar_geom(ax, g.intersection(marco), color=RIO, linewidth=.6)
    for f in capa('ne_10m_lakes'):
        if f['properties'].get('name') in LAGOS:
            g = shape(f['geometry'])
            if g.intersects(marco):
                dibujar_geom(ax, g.intersection(marco), facecolor=MAR, edgecolor=COSTA, linewidth=.35)
    ax.set_xlim(ext[0], ext[1]); ax.set_ylim(ext[2], ext[3])
    ax.set_aspect(1 / math.cos(math.radians((ext[2] + ext[3]) / 2)))
    ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values():
        s.set_linewidth(.6); s.set_color('#222222')


def lugar(ax, nombre, lat, lon, pos='r', tam=7, color='#111111', marca='o', ms=2.2, dx=0, dy=0):
    ax.plot(lon, lat, marca, color=color, markersize=ms, markeredgewidth=0, zorder=5)
    desp = {'r': (4, 0, 'left', 'center'), 'l': (-4, 0, 'right', 'center'), 'a': (0, 3.5, 'center', 'bottom'),
            'b': (0, -3.5, 'center', 'top'), 'ar': (3, 2.5, 'left', 'bottom'), 'al': (-3, 2.5, 'right', 'bottom'),
            'br': (3, -2.5, 'left', 'top'), 'bl': (-3, -2.5, 'right', 'top')}[pos]
    ax.annotate(nombre, (lon, lat), xytext=(desp[0] + dx, desp[1] + dy), textcoords='offset points',
                ha=desp[2], va=desp[3], fontsize=tam, color=color, zorder=6)


def region(ax, nombre, lat, lon, tam=8, rot=0, color=ROJO):
    ax.text(lon, lat, ' '.join(nombre.upper()) if len(nombre) < 14 else nombre.upper(), fontsize=tam,
            color=color, ha='center', va='center', rotation=rot, zorder=4)


def agua(ax, nombre, lat, lon, tam=7.5, rot=0):
    ax.text(lon, lat, nombre, fontsize=tam, color='#555555', style='italic', ha='center', va='center',
            rotation=rot, zorder=4)


def leyenda(ax, filas, x=.02, y=.02):
    for k, (marca, color, txt) in enumerate(filas):
        yy = y + (len(filas) - 1 - k) * .035
        ax.plot([x + .01], [yy + .012], marca, color=color, markersize=3.2, transform=ax.transAxes, zorder=7)
        ax.text(x + .03, yy + .012, txt, transform=ax.transAxes, fontsize=6.8, va='center', zorder=7)


def tierra_santa(ruta):
    ext = (34.2, 36.25, 30.95, 33.65)
    fig = plt.figure(figsize=figura(ext, 108))
    ax = fig.add_axes([0, 0, 1, 1])
    base(ax, ext)
    for n, la, lo in (('Galilea', 32.99, 35.27), ('Samaria', 32.43, 35.30), ('Judea', 31.62, 34.95),
                      ('Idumea', 31.22, 34.80), ('Perea', 31.95, 35.75), ('Decápolis', 32.42, 36.00),
                      ('Fenicia', 33.38, 35.42), ('Iturea', 33.50, 35.95)):
        region(ax, n, la, lo, tam=7.5)
    agua(ax, 'Mar Mediterráneo', 32.15, 34.47, tam=9, rot=72)
    agua(ax, 'Mar de\nGalilea', 32.83, 35.74, tam=6.5)
    agua(ax, 'Mar\nMuerto', 31.45, 35.62, tam=6.5)
    agua(ax, 'Jordán', 32.30, 35.62, tam=6.5, rot=-82)
    for args in (('Jerusalén', 31.778, 35.235, 'l', 8.5), ('Belén', 31.705, 35.202, 'bl'),
                 ('Betania', 31.771, 35.262, 'b', 6.2), ('Nazaret', 32.700, 35.298, 'l'),
                 ('Caná', 32.746, 35.342, 'l'), ('Cafarnaún', 32.881, 35.575, 'al'),
                 ('Betsaida', 32.910, 35.630, 'ar'), ('Magdala', 32.825, 35.515, 'l', 6.2),
                 ('Tiberíades', 32.790, 35.535, 'bl', 6.2), ('Naín', 32.633, 35.348, 'b', 6.2),
                 ('Monte Tabor', 32.687, 35.390, 'r', 6.2), ('Monte Carmelo', 32.730, 35.050, 'l', 6.2),
                 ('Jericó', 31.871, 35.444, 'r'), ('Siquén (Sicar)', 32.213, 35.282, 'l'),
                 ('Samaría', 32.276, 35.193, 'l'), ('Cesarea', 32.500, 34.892, 'r'),
                 ('Cesarea de Filipo', 33.248, 35.694, 'r'), ('Jope', 32.054, 34.752, 'r'),
                 ('Lida', 31.951, 34.888, 'r', 6.2), ('Gaza', 31.504, 34.464, 'r'),
                 ('Hebrón', 31.532, 35.095, 'l'), ('Gadara', 32.655, 35.679, 'r'),
                 ('Gerasa', 32.281, 35.891, 'r'), ('Tiro', 33.271, 35.196, 'r'),
                 ('Sidón', 33.563, 35.369, 'r'), ('Emaús (trad.)', 31.839, 34.989, 'l', 6.2),
                 ('Maqueronte', 31.561, 35.626, 'r', 6.2), ('Qumrán', 31.741, 35.459, 'l', 6.2),
                 ('Betania del Jordán (trad.)', 31.837, 35.553, 'r', 6.2)):
        lugar(ax, *args)
    escala(ax, ext, 20)
    fig.savefig(ruta)
    plt.close(fig)


def oriente(ruta):
    ext = (29.0, 49.5, 28.0, 38.0)
    fig = plt.figure(figsize=figura(ext, 188))
    ax = fig.add_axes([0, 0, 1, 1])
    base(ax, ext)
    for n, la, lo, t in (('Egipto', 28.7, 30.25, 9), ('Canaán', 31.15, 35.0, 7.5), ('Aram', 34.6, 37.6, 7.5),
                         ('Asiria', 35.8, 44.9, 8.5), ('Babilonia', 31.6, 45.6, 8.5), ('Persia', 30.45, 47.9, 8.5),
                         ('Arabia', 30.0, 40.5, 9), ('Sinaí', 29.75, 33.55, 7.5), ('Media', 35.8, 48.3, 8)):
        region(ax, n, la, lo, tam=t)
    agua(ax, 'Mar Mediterráneo', 33.6, 31.0, tam=9)
    agua(ax, 'Golfo Pérsico', 29.25, 49.0, tam=7, rot=-40)
    agua(ax, 'Nilo', 29.3, 30.95, tam=7, rot=80)
    agua(ax, 'Éufrates', 34.55, 40.5, tam=7, rot=-35)
    agua(ax, 'Tigris', 34.9, 43.75, tam=7, rot=-60)
    for args in (('Ur', 30.962, 46.103, 'r'), ('Harán', 36.865, 39.031, 'r'), ('Babilonia', 32.536, 44.421, 'l'),
                 ('Nínive', 36.359, 43.153, 'r'), ('Asur', 35.457, 43.263, 'l'), ('Susa', 32.189, 48.258, 'l'),
                 ('Damasco', 33.513, 36.292, 'r'), ('Jerusalén', 31.778, 35.235, 'l'), ('Samaría', 32.276, 35.193, 'l'),
                 ('Tiro', 33.271, 35.196, 'l'), ('Menfis', 29.849, 31.255, 'r'),
                 ('Ramsés', 30.799, 31.834, 'r'), ('Monte Sinaí (trad.)', 28.539, 33.975, 'r'),
                 ('Cadés Barnea', 30.613, 34.425, 'r', 6.5), ('Carquemis', 36.829, 38.014, 'l'),
                 ('Mari', 34.550, 40.888, 'r', 6.5), ('Ecbatana', 34.798, 48.515, 'l')):
        lugar(ax, *args)
    escala(ax, ext, 200)
    fig.savefig(ruta)
    plt.close(fig)


def iglesia(ruta):
    ext = (2.0, 44.0, 29.5, 47.0)
    fig = plt.figure(figsize=figura(ext, 194))
    ax = fig.add_axes([0, 0, 1, 1])
    base(ax, ext, 'ne_50m_land')
    agua(ax, 'Mar Mediterráneo', 34.0, 18.0, tam=10)
    agua(ax, 'Mar Negro', 43.3, 34.5, tam=9)
    agua(ax, 'Mar Egeo', 38.6, 25.0, tam=7.5, rot=-70)
    for n, la, lo in (('Italia', 41.2, 15.7), ('Galia', 46.5, 3.6), ('Grecia', 39.3, 21.8), ('Asia', 39.0, 29.2),
                      ('Galacia', 39.7, 32.6), ('Capadocia', 39.95, 36.4), ('Siria', 34.9, 37.4), ('Egipto', 30.0, 31.9),
                      ('África', 34.6, 9.6), ('Mesopotamia', 35.6, 41.8)):
        region(ax, n, la, lo, tam=7, color='#777777')
    # Rojo: ciudades de los Hechos y de las cartas. Negro: sedes y ciudades de los Padres.
    for args in (('Jerusalén', 31.778, 35.235, 'l'), ('Antioquía', 36.202, 36.160, 'r'), ('Tarso', 36.918, 34.893, 'a'),
                 ('Damasco', 33.513, 36.292, 'r'), ('Éfeso', 37.941, 27.342, 'bl'), ('Troas', 39.751, 26.159, 'l'),
                 ('Filipos', 41.013, 24.284, 'a'), ('Tesalónica', 40.640, 22.944, 'l'),
                 ('Atenas', 37.975, 23.735, 'b'), ('Corinto', 37.906, 22.879, 'l'), ('Roma', 41.890, 12.492, 'a', 8),
                 ('Malta', 35.900, 14.450, 'b'), ('Pafos', 34.757, 32.410, 'b'),
                 ('Antioquía de Pisidia', 38.303, 31.189, 'a', 6.3), ('Iconio', 37.871, 32.485, 'b'),
                 ('Colosas', 37.783, 29.257, 'b', 6.3),
                 ('Cesarea', 32.500, 34.892, 'l')):
        lugar(ax, *args[:4], tam=args[4] if len(args) > 4 else 7, color=ROJO, ms=2.6)
    for args in (('Alejandría', 31.200, 29.918, 'b'), ('Cartago', 36.853, 10.323, 'a'), ('Hipona', 36.882, 7.750, 'a'),
                 ('Lyon', 45.764, 4.836, 'r'), ('Milán', 45.464, 9.190, 'a'), ('Constantinopla', 41.008, 28.978, 'a'),
                 ('Nicea', 40.429, 29.720, 'br'), ('Esmirna', 38.419, 27.129, 'r'),
                 ('Cesarea de Capadocia', 38.722, 35.488, 'b', 6.3), ('Edesa', 37.159, 38.791, 'a'),
                 ('Nisibis', 37.074, 41.215, 'b'), ('Belén', 31.705, 35.202, 'b', 6),
                 ('Tagaste', 36.286, 7.951, 'b', 6.3), ('Arlés', 43.677, 4.630, 'b', 6.3), ('Rávena', 44.418, 12.204, 'r', 6.3),
                 ('Sirmio', 44.968, 19.611, 'a', 6.3)):
        lugar(ax, *args[:4], tam=args[4] if len(args) > 4 else 7, ms=2.4)
    leyenda(ax, [('o', ROJO, 'Lugares de los Hechos y de las cartas'), ('o', '#111111', 'Sedes y ciudades de los Padres')])
    escala(ax, ext, 500)
    fig.savefig(ruta)
    plt.close(fig)


def figura(ext, ancho_mm):
    # Alto de la figura para que el mapa llene el ancho sin bandas en blanco.
    k = math.cos(math.radians((ext[2] + ext[3]) / 2))
    alto = ancho_mm * (ext[3] - ext[2]) / ((ext[1] - ext[0]) * k)
    return ancho_mm / 25.4, alto / 25.4


def escala(ax, ext, km):
    lat = ext[2] + (ext[3] - ext[2]) * .06
    deg = km / (111.32 * math.cos(math.radians(lat)))
    x0 = ext[1] - (ext[1] - ext[0]) * .05 - deg
    ax.plot([x0, x0 + deg], [lat, lat], color='#111111', linewidth=1.1, zorder=7, solid_capstyle='butt')
    ax.text(x0 + deg / 2, lat + (ext[3] - ext[2]) * .012, f'{km} km', ha='center', va='bottom', fontsize=6.5, zorder=7)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--salida', default='/tmp/biblia-impresa')
    a = ap.parse_args()
    sal = Path(a.salida); sal.mkdir(parents=True, exist_ok=True)
    fuente()
    tierra_santa(sal / 'mapa-tierra-santa.pdf')
    oriente(sal / 'mapa-oriente.pdf')
    iglesia(sal / 'mapa-iglesia.pdf')
    print(sal)


if __name__ == '__main__':
    main()
