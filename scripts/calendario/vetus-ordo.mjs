#!/usr/bin/env node
/**
 * Calendario de la forma extraordinaria (Misal de 1962) para «Hoy en la liturgia», generado con el
 * motor libre de Divinum Officium (rúbricas de 1960) y ajustado al Propio de España según el
 * calendario tradicional de Una Voce Sevilla.
 *
 * Uso: node scripts/calendario/vetus-ordo.mjs <ruta-a-divinum-officium> [desde] [hasta]
 * (necesita web/cgi-bin, web/www/Tabulae, web/www/missa y web/www/horas de Divinum Officium)
 * Escribe src/data/calendario-1962.json.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const raiz = resolve(process.argv[2] ?? '');
const desde = process.argv[3] ?? '2026-11-29';
const hasta = process.argv[4] ?? '2027-12-31';
const cgi = join(raiz, 'web/cgi-bin/missa');
const www = join(raiz, 'web/www');
if (!existsSync(join(cgi, 'missa.pl'))) throw new Error(`No está Divinum Officium en ${raiz}`);

function misa(fecha, lang1) {
  const [a, m, d] = fecha.split('-').map(Number);
  const qs = new URLSearchParams({ command: 'praySanctaMissa', date: `${m}-${d}-${a}`, version: 'Rubrics 1960 - 1960', lang1, lang2: 'Latin', content: '1' });
  const r = spawnSync('perl', ['missa.pl'], { cwd: cgi, env: { ...process.env, REQUEST_METHOD: 'GET', QUERY_STRING: qs.toString() }, encoding: 'utf8', maxBuffer: 30 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${fecha}: ${r.stderr?.slice(0, 300)}`);
  return r.stdout;
}

const texto = (html) => html.replace(/<br\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&emsp;/g, ' | ').replace(/&nbsp;/g, ' ').replace(/[ \t]+/g, ' ');

const ORD = { I: 'I', II: 'II', III: 'III', IV: 'IV', V: 'V', VI: 'VI' };
/** Conmemoraciones de ferias y octavas, en castellano; las de santos quedan en latín. */
function traducir(c) {
  c = c.replace(/^:\s*/, '');
  if (/^Feria .* Adventus/.test(c)) return 'de la feria de Adviento';
  if (/^Feria .* Quadragesim|Passionis/.test(c)) return 'de la feria de Cuaresma';
  if (/infra Octavam Nativitatis/.test(c)) return 'de la octava de Navidad';
  if (/^Dominica/.test(c)) return 'del domingo';
  return c;
}

function cabecera(html) {
  const t = texto(html.slice(0, html.indexOf("Missatop") > 0 ? html.indexOf("Missatop") : 3000)).split('\n').map((s) => s.trim()).filter(Boolean);
  const [titulo, clase] = (t.find((l) => /classis|Feria|Dominica|Domingo/.test(l)) ?? t[0]).split(' | ').map((s) => s.trim());
  const com = t.filter((l) => /^Commemoratio/.test(l)).map((l) => traducir(l.replace(/^Commemoratio\s*:?\s*/, '').trim()));
  const limpio = (titulo ?? '').replace(/\s+[IV]+\. (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|Ianuarii|Februarii|Augusti|Septembris|Octobris|Novembris)$/i, '')
    .replace(/^Sanctæ Mariæ Sabbato$/, 'Santa María en sábado')
    .replace(/^Dominica ([IVX]+) Post Pentecosten$/, 'Domingo $1 después de Pentecostés');
  return { titulo: limpio, clase: ((clase ?? '').match(/\b(I{1,3}|IV)\. classis/) ?? ['', ''])[1], com: com.filter((c) => !/ad Laudes tantum/.test(c)) };
}

/** ¿Se dice esta parte (Gloria, Credo)? Divinum Officium pone «omit.» cuando no. */
function seDice(html, parte) {
  const i = html.indexOf(`<I>${parte}</I>`);
  if (i < 0) return false;
  return !/^\s*omit\./.test(texto(html.slice(i + parte.length + 7, i + 600)).replace(/^\s+/, ''));
}

const REF = /\n\s*((?:[1-4] )?(?!Ps\b)[A-Z][a-z]{1,8}\.? \d+:[\d\-–,; :.ab]+)\s*\n/;
const ref = (html, cab) => {
  const i = html.indexOf(`<I>${cab}</I>`);
  if (i < 0) return undefined;
  const m = texto(html.slice(i, i + 3000)).match(REF);
  return m ? m[1].trim().replace(/[.;,]$/, '').replace(/:/g, ', ').replace(/\s+/g, ' ') : undefined;
};
const lecturas = (html) => [ref(html, 'Lectio'), ref(html, 'Evangelium')].filter(Boolean);

function leer(ruta) { try { return readFileSync(ruta, 'utf8'); } catch { return ''; } }
function seccion(txt, nombre) {
  const m = txt.match(new RegExp(`^\\[${nombre}\\][^\\n]*\\n([\\s\\S]*?)(?=^\\[|(?![\\s\\S]))`, 'm'));
  return m ? m[1].trim() : '';
}

/** Lección hagiográfica del Breviario (1960: Lectio94; si no, lecciones 4-6) en castellano. */
function vida(fecha, tituloLatin) {
  const mmdd = fecha.slice(5);
  for (const suf of ['', 'r']) {
    const lat = leer(join(www, `horas/Latin/Sancti/${mmdd}${suf}.txt`));
    if (!lat || seccion(lat, 'Officium').split('\n')[0].trim() !== tituloLatin) continue;
    const es = leer(join(www, `horas/Espanol/Sancti/${mmdd}${suf}.txt`));
    let v = seccion(es, 'Lectio94');
    if (!v || v.startsWith('@')) v = ['Lectio4', 'Lectio5', 'Lectio6'].map((s) => seccion(es, s)).filter((x) => x && !x.startsWith('@')).join(' ');
    v = v.replace(/^\s*&teDeum.*$/gm, '').replace(/^[$&!@].*$/gm, '').replace(/\s+/g, ' ').trim();
    return v.length > 80 ? v : undefined;
  }
  return undefined;
}

function color(t) {
  // Igual que Divinum Officium (DivinumOfficium::Main::liturgical_color), traducido a colores reales
  if (/(?:Beat|Sanct)(?:ae|æ) Mari/.test(t) && !/Vigil/.test(t)) return 'blanco';
  if (/Vigilia Pentecostes|Quattuor Temporum Pentecostes|Decollatione|Martyr|Reliquia/i.test(t)) return 'rojo';
  if (/Defunctorum|Parasceve|Morte/i.test(t)) return 'negro';
  if (/^In Vigilia Ascensionis|^In Vigilia Epiphaniæ/.test(t)) return 'blanco';
  if (/^Dominica III Adventus|^Dominica IV in Quadragesima/.test(t)) return 'morado|rosa';
  if (/Vigilia|Quattuor|Rogatio|Passion|Palmis|gesim|(?:Majoris )?Hebdomadæ(?: Sanctæ)?|Sabbato Sancto|Dolorum|Ciner|Adventus|Quadragesim/i.test(t) && !/commemoratione|votivum/i.test(t)) return 'morado';
  if (/Conversione|Dedicatione|Cathedra|oann|Pasch|Confessor|Ascensio|Cena/i.test(t)) return 'blanco';
  if (/Pentecosten(?!.*infra octavam)|Epiphaniam|post octavam/i.test(t)) return 'verde';
  if (/Pentecostes|Evangel|Innocentium|Sanguinis|Cruc|Apostol/i.test(t)) return 'rojo';
  if (/heri|cras|Augustis|Septembris|Octobris|Novembris|curr/i.test(t)) return 'verde';
  return 'blanco';
}

/** Propio de España (calendario de Una Voce Sevilla). */
const ESPANA = {
  '02-27': { com: ['S. Leandro de Sevilla, Obispo y Confesor'], quitarCom: /Gabriel/ },
  '02-28': { quitarCom: /./ },
  '05-15': { titulo: 'S. Isidro Labrador, Confesor', clase: 'III. classis', color: 'blanco', latin: 'S. Isidori Agricolae Confessoris' },
  '07-16': { titulo: 'Bienaventurada Virgen María del Monte Carmelo', clase: 'III. classis', color: 'blanco', latin: 'Beatæ Mariæ Virginis de Monte Carmelo' },
  '07-25': { titulo: 'Santiago, Apóstol, Patrón de las Españas', clase: 'I. classis', color: 'rojo', latin: 'S. Jacobi Apostoli', precepto: true },
  '10-12': { titulo: 'Bienaventurada Virgen María del Pilar', clase: 'I. classis', color: 'blanco', latin: 'Beatæ Mariæ Virginis a Columna' },
  '12-08': { colores: ['blanco', 'azul'] },
  '12-18': { com: ['Expectación del Parto de la Bienaventurada Virgen María'] },
};

const out = {};
for (let t = Date.parse(`${desde}T00:00:00Z`); t <= Date.parse(`${hasta}T00:00:00Z`); t += 86400000) {
  const f = new Date(t).toISOString().slice(0, 10);
  const es = misa(f, 'Espanol');
  const la = misa(f, 'Latin');
  const ce = cabecera(es), cl = cabecera(la);
  const dia = {
    titulo: ce.titulo, latin: cl.titulo, clase: ce.clase,
    colores: color(cl.titulo).split('|'), conmemoraciones: ce.com,
    gloria: /lória in excélsis Deo/.test(la), credo: seDice(la, 'Credo'), lecturas: lecturas(la),
    vida: vida(f, cl.titulo),
  };
  const p = ESPANA[f.slice(5)];
  if (p) {
    if (p.titulo) {
      const rango = (c) => ({ I: 1, II: 2, III: 3, IV: 4 })[c] ?? 4;
      const propio = rango(p.clase.replace(/\.?\s*classis/, ''));
      const esTiempo = /semana|Témporas|Domingo|Dominica|Vigilia|Feria|Octava/i.test(dia.titulo);
      const gana = rango(dia.clase) > propio || (rango(dia.clase) === propio && propio >= 3 && !esTiempo);
      if (gana) {
        const antes = dia.titulo;
        Object.assign(dia, { titulo: p.titulo, latin: p.latin, clase: p.clase.replace(/\.?\s*classis/, ''), colores: [p.color], vida: undefined,
          gloria: true, credo: propio === 1 || /Domingo|Dominica/.test(antes), lecturas: [] });
        dia.conmemoraciones = rango(ce.clase) <= 2 || /Domingo|Dominica/.test(antes) ? [antes.replace(/^/, '')] : [];
      } else {
        dia.conmemoraciones.push(p.titulo);
      }
    }
    if (p.quitarCom) dia.conmemoraciones = dia.conmemoraciones.filter((c) => !p.quitarCom.test(c));
    if (p.com && dia.clase !== 'I') dia.conmemoraciones.push(...p.com);
    if (p.colores) dia.colores = p.colores;
    if (p.precepto) dia.precepto = true;
  }
  out[f] = dia;
  if (f.endsWith('-01')) console.error(f, dia.titulo);
}
writeFileSync('src/data/calendario-1962.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'días');
