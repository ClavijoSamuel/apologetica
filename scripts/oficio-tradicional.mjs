#!/usr/bin/env node
/**
 * Genera el Oficio Divino tradicional (Breviarium Romanum, rúbricas de 1960)
 * en latín y castellano para los próximos días, usando el motor libre de
 * Divinum Officium (https://github.com/DivinumOfficium/divinum-officium, MIT).
 *
 * Uso: node scripts/oficio-tradicional.mjs <ruta-a-divinum-officium> [días]
 *
 * Escribe fragmentos HTML ya limpios en public/oficio/AAAA-MM-DD/<hora>.html
 * y un índice en public/oficio/indice.json. Si algo falla, no detiene la
 * construcción de la web: la página muestra un enlace a divinumofficium.com.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const raiz = resolve(process.argv[2] ?? '');
const dias = Number(process.argv[3] ?? 10);
const cgi = join(raiz, 'web/cgi-bin/horas');
const salida = resolve('public/oficio');

export const HORAS = [
  { id: 'matutinum', cmd: 'Matutinum', nombre: 'Maitines' },
  { id: 'laudes', cmd: 'Laudes', nombre: 'Laudes' },
  { id: 'prima', cmd: 'Prima', nombre: 'Prima' },
  { id: 'tertia', cmd: 'Tertia', nombre: 'Tercia' },
  { id: 'sexta', cmd: 'Sexta', nombre: 'Sexta' },
  { id: 'nona', cmd: 'Nona', nombre: 'Nona' },
  { id: 'vesperae', cmd: 'Vesperae', nombre: 'Vísperas' },
  { id: 'completorium', cmd: 'Completorium', nombre: 'Completas' },
];

if (!existsSync(join(cgi, 'officium.pl'))) {
  console.warn(`[oficio] No se encuentra Divinum Officium en ${raiz}; se omite.`);
  process.exit(0);
}

function ejecutar(hora, fecha) {
  const [a, m, d] = fecha.split('-');
  const qs = new URLSearchParams({
    command: `pray${hora}`,
    date: `${Number(m)}-${Number(d)}-${a}`,
    version: 'Rubrics 1960 - 1960',
    lang2: 'Espanol',
    content: '1',
  });
  const r = spawnSync('perl', ['officium.pl'], {
    cwd: cgi,
    env: { ...process.env, REQUEST_METHOD: 'GET', QUERY_STRING: qs.toString() },
    encoding: 'utf8',
    timeout: 120000,
    maxBuffer: 20 * 1024 * 1024,
  });
  if (r.status !== 0) throw new Error(r.stderr?.slice(0, 500) || `código ${r.status}`);
  return r.stdout.replace(/^Content-type:[^\n]*\n\s*/i, '');
}

/** Convierte el HTML antiguo de Divinum Officium en marcado limpio y propio. */
function limpiar(html) {
  let s = html
    .replace(/<DIV ALIGN='right'>[\s\S]*?<\/DIV>/gi, '')
    .replace(/<A (?:ID|HREF)='[^']*'>(?:Top|Next)?<\/A>/gi, '')
    .replace(/<A HREF="#" onclick="[^"]*">([\s\S]*?)<\/A>/gi, '$1')
    .replace(/&nbsp;&nbsp;/g, '')
    // Capitulares: una sola letra roja grande al principio de una estrofa o párrafo
    // (en los himnos, cada estrofa trae la suya con SIZE='+1'; no son títulos).
    .replace(/<FONT SIZE='\+[12]' COLOR="red"><B><I>(\p{Lu})<\/I><\/B><\/FONT>/giu, '<span class="ini">$1</span>')
    .replace(/<FONT SIZE='\+1' COLOR="red"><B><I>([\s\S]*?)<\/I><\/B><\/FONT>\s*(<br\/>)?/gi, '<h4>$1</h4>')
    .replace(/<FONT SIZE='\+2' COLOR="red"><B><I>([\s\S]*?)<\/I><\/B><\/FONT>/gi, '<span class="ini">$1</span>')
    .replace(/<FONT SIZE='1' COLOR="red">([\s\S]*?)<\/FONT>/gi, '<sup class="v">$1</sup>')
    .replace(/<FONT SIZE='-1'\s*>([\s\S]*?)<\/FONT>/gi, '<span class="nota">$1</span>')
    .replace(/<FONT COLOR="red">([\s\S]*?)<\/FONT>/gi, '<span class="r">$1</span>')
    .replace(/<FONT COLOR=["']?(\w+)["']?\s*>([\s\S]*?)<\/FONT>/gi, '<span class="c-$1">$2</span>')
    .replace(/<\/?FONT[^>]*>/gi, '')
    .replace(/<span style='color:red; font-size:1.25em'>✠<\/span>/g, '<span class="r cruz">✠</span>')
    .replace(/<SPAN STYLE="color:maroon;">/gi, '<span class="clase">')
    .replace(/<SPAN STYLE="font-size:82%;">/gi, '<span class="peq">')
    .replace(/<SPAN STYLE="[^"]*">/gi, '<span>')
    .replace(/<(\/?)(B|I|P|BR|SPAN|H2|TABLE|TR|TD)\b/g, (_, b, t) => `<${b}${t.toLowerCase()}`)
    .replace(/<a [^>]*><\/a>/gi, '');

  const cabecera = (s.match(/<p ALIGN=CENTER>([\s\S]*?)<\/p>/i)?.[1] ?? '').trim();
  const filas = [...s.matchAll(/<tr>([\s\S]*?)<\/tr>/gi)].map(([, f]) =>
    [...f.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(([, c]) => c.trim()),
  );
  const cuerpo = filas
    .map(([lat = '', es = '']) => `<section class="parte"><div class="lat">${lat}</div><div class="es" lang="es">${es}</div></section>`)
    .join('\n');
  return { cabecera, cuerpo, partes: filas.length };
}

const hoy = new Date();
const fechas = Array.from({ length: dias + 1 }, (_, i) => {
  const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() + i - 1));
  return d.toISOString().slice(0, 10);
});

rmSync(salida, { recursive: true, force: true });
const indice = { generado: new Date().toISOString(), version: 'Breviarium Romanum (rúbricas de 1960)', horas: HORAS.map(({ id, nombre }) => ({ id, nombre })), dias: {} };

for (const fecha of fechas) {
  const dir = join(salida, fecha);
  mkdirSync(dir, { recursive: true });
  for (const h of HORAS) {
    try {
      const { cabecera, cuerpo, partes } = limpiar(ejecutar(h.cmd, fecha));
      if (!partes) throw new Error('sin contenido');
      writeFileSync(join(dir, `${h.id}.html`), `<header class="dia">${cabecera}</header>\n${cuerpo}\n`);
      if (h.id === 'laudes') indice.dias[fecha] = cabecera.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    } catch (e) {
      console.warn(`[oficio] ${fecha} ${h.nombre}: ${e.message}`);
    }
  }
}
writeFileSync(join(salida, 'indice.json'), JSON.stringify(indice, null, 1));
console.log(`[oficio] Generados ${Object.keys(indice.dias).length} días en ${salida}`);
