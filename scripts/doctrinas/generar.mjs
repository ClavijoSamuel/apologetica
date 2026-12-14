#!/usr/bin/env node
/**
 * Genera los PDF de «Doctrinas explicadas» y sus portadas a partir de los
 * textos de scripts/doctrinas/textos/*.md.
 *
 *   node scripts/doctrinas/generar.mjs            → todos
 *   node scripts/doctrinas/generar.mjs eucaristia → solo ese
 *
 * Necesita Playwright con Chromium y las fuentes EB Garamond y Cinzel
 * instaladas en el sistema (Google Fonts, licencia OFL).
 *
 * Formato de los textos:
 *   Cabecera YAML sencilla (clave: valor), luego el cuerpo.
 *   «# ETIQUETA | Título»   abre un capítulo (va al índice).
 *   «> texto — Referencia» epígrafe.
 *   «!! texto»             párrafo de entrada (cursiva granate).
 *   «?? texto»             nota menor (cursiva pequeña).
 *   «### texto»            subtítulo.
 *   Listas «- » y «1. », tablas con «|», **negrita**, *cursiva*, [enlace](url).
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';

// Playwright puede estar instalado en el proyecto o de forma global.
const { chromium } = createRequire(import.meta.url)('playwright');

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, '..', '..');
const TEXTOS = join(AQUI, 'textos');
const SALIDA_PDF = join(RAIZ, 'public', 'descargas');
const SALIDA_IMG = join(RAIZ, 'public', 'img', 'portadas');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const enLinea = (s) => esc(s)
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/ -- /g, ' – ');

function leer(archivo) {
  const bruto = readFileSync(archivo, 'utf8');
  const m = bruto.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${archivo}: falta la cabecera`);
  const meta = {};
  for (const l of m[1].split('\n')) {
    const i = l.indexOf(':');
    if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim();
  }
  return { meta, cuerpo: m[2] };
}

/** Convierte el cuerpo en HTML y devuelve también la lista de capítulos. */
function cuerpoHtml(cuerpo) {
  const lineas = cuerpo.split('\n');
  const html = [];
  const capitulos = [];
  let i = 0;
  const parrafo = [];
  let pegar = false;
  const push0 = html.push.bind(html);
  // El título de capítulo va siempre en la misma página que el bloque siguiente.
  html.push = (x) => {
    if (pegar && !x.startsWith('<header class="cap"')) {
      // Cabecera + epígrafe + párrafo de entrada van juntos.
      const previo = html.pop();
      const junto = previo.replace(/<\/div>$/, '') + x + '</div>';
      pegar = x.startsWith('<blockquote>') ? 'uno' : false;
      if (pegar === 'uno' && !previo.startsWith('<div class="junto">')) return push0(`<div class="junto">${previo}${x}</div>`);
      if (!previo.startsWith('<div class="junto">')) return push0(`<div class="junto">${previo}${x}</div>`);
      pegar = false;
      return push0(junto);
    }
    return push0(x);
  };
  const cerrar = () => {
    if (parrafo.length) { html.push(`<p>${enLinea(parrafo.join(' '))}</p>`); parrafo.length = 0; }
  };
  while (i < lineas.length) {
    const l = lineas[i];
    const t = l.trim();
    if (!t) { cerrar(); i++; continue; }
    if (t.startsWith('# ')) {
      cerrar();
      const [etiqueta, titulo] = t.slice(2).split('|').map((x) => x.trim());
      const id = `cap-${capitulos.length}`;
      capitulos.push({ id, titulo });
      pegar = true;
      html.push(`<header class="cap" id="${id}"><p class="etiqueta">${esc(etiqueta)}</p><h2>${enLinea(titulo)}</h2><div class="filete"><span>⚜</span></div></header>`);
      i++; continue;
    }
    if (t.startsWith('### ')) { cerrar(); html.push(`<h3>${enLinea(t.slice(4))}</h3>`); i++; continue; }
    if (t.startsWith('> ')) {
      cerrar();
      const [texto, ref] = t.slice(2).split(' — ');
      html.push(`<blockquote><p>${enLinea(texto)}</p>${ref ? `<cite>${enLinea(ref)}</cite>` : ''}</blockquote>`);
      i++; continue;
    }
    if (t.startsWith('!! ')) { cerrar(); html.push(`<p class="entrada">${enLinea(t.slice(3))}</p>`); i++; continue; }
    if (t.startsWith('?? ')) { cerrar(); html.push(`<p class="nota">${enLinea(t.slice(3))}</p>`); i++; continue; }
    if (t.startsWith('|')) {
      cerrar();
      const filas = [];
      while (i < lineas.length && lineas[i].trim().startsWith('|')) { filas.push(lineas[i].trim()); i++; }
      const celdas = (f) => f.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const [cab, , ...resto] = filas;
      html.push(`<table><thead><tr>${celdas(cab).map((c) => `<th>${enLinea(c)}</th>`).join('')}</tr></thead><tbody>${resto.map((f) => `<tr>${celdas(f).map((c) => `<td>${enLinea(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if (/^(- |\d+\. )/.test(t)) {
      cerrar();
      const ordenada = /^\d/.test(t);
      const items = [];
      while (i < lineas.length && /^(- |\d+\. )/.test(lineas[i].trim())) {
        items.push(lineas[i].trim().replace(/^(- |\d+\. )/, ''));
        i++;
        while (i < lineas.length && /^\s{2,}\S/.test(lineas[i]) && !/^(- |\d+\. )/.test(lineas[i].trim())) { items[items.length - 1] += ' ' + lineas[i].trim(); i++; }
      }
      const tag = ordenada ? 'ol' : 'ul';
      html.push(`<${tag}>${items.map((x) => `<li>${enLinea(x)}</li>`).join('')}</${tag}>`);
      continue;
    }
    parrafo.push(t); i++;
  }
  cerrar();
  return { html: html.join('\n'), capitulos };
}

const CRUZ = '<svg viewBox="0 0 100 100" class="cruz"><path d="M41 0h18l-4 36 36-4v18 18l-36-4 4 36H41l4-36-36 4V50 32l36 4z"/><circle cx="50" cy="50" r="4.5" fill="#5a1424"/></svg>';

const CSS = `
@page { size: A4; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: 'EB Garamond', serif; font-size: 12.6pt; line-height: 1.5; color: #2b211b; text-align: justify; hyphens: auto; }
a { color: #5a1424; text-decoration: none; }
.portada { position: relative; width: 210mm; height: 297mm; overflow: hidden; color: #f4ead6; text-align: center;
  background: radial-gradient(ellipse at 50% 45%, #7a1c36 0%, #5a1424 45%, #3a0c17 100%); }
.portada .lises { position: absolute; inset: 0; opacity: .07; font-size: 26pt; line-height: 48pt; letter-spacing: 20pt; color: #e8cf8a; word-break: break-all; text-align: left; }
.portada .marco { position: absolute; inset: 9mm; border: 1px solid #cdb267; }
.portada .marco::after { content: ''; position: absolute; inset: 2.4mm; border: 1px solid #cdb267; }
.portada .dentro { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; padding-top: 62mm; }
.portada .cruz { width: 28mm; height: 28mm; fill: #e8cf8a; }
.portada .marca1 { font-family: Cinzel; letter-spacing: .32em; color: #e8cf8a; font-size: 12pt; margin-top: 10mm; }
.portada .marca2 { font-family: Cinzel; letter-spacing: .14em; font-size: 21pt; font-weight: 600; color: #f6ecd2; }
.portada .lema { font-style: italic; font-size: 11pt; margin-top: 3mm; }
.portada .tipo { font-family: Cinzel; letter-spacing: .35em; font-size: 9pt; color: #cdb267; margin-top: 18mm; }
.portada h1 { font-weight: 400; font-size: 34pt; line-height: 1.12; margin: 6mm 0 0; color: #fbf3e2; }
.portada .raya { width: 92mm; border-top: 1px solid #cdb267; margin: 7mm 0; }
.portada .sub { font-style: italic; font-size: 13pt; line-height: 1.45; max-width: 120mm; }
.portada .amdg { font-style: italic; color: #e8cf8a; margin-top: 26mm; font-size: 11pt; }
.portada .fecha { font-variant: small-caps; letter-spacing: .14em; font-size: 10.5pt; margin-top: 1mm; }
.salto { break-before: page; }
.junto { break-inside: avoid; }
.cap { text-align: center; margin: 8mm 0 6mm; break-after: avoid; }
.cap .etiqueta { font-family: Cinzel; font-size: 8pt; letter-spacing: .4em; color: #a8872f; margin: 0; text-transform: uppercase; }
.cap h2 { font-weight: 400; font-size: 20pt; color: #5a1424; margin: 1mm 0 1.5mm; line-height: 1.2; }
.filete { display: flex; align-items: center; justify-content: center; gap: 3mm; color: #cdb267; font-size: 9pt; }
.filete::before, .filete::after { content: ''; width: 42mm; border-top: 1px solid #cdb267; }
h3 { font-size: 13.4pt; color: #5a1424; font-weight: 600; margin: 5mm 0 1.5mm; text-align: left; break-after: avoid; }
p { margin: 0 0 2.4mm; orphans: 3; widows: 3; }
.entrada { font-style: italic; color: #5a1424; font-size: 13.4pt; }
.entrada strong { font-weight: 600; }
.entrada em, .portada .sub em, blockquote p em, .nota em { font-style: normal; }
.nota { font-style: italic; font-size: 10.2pt; color: #5f544c; }
blockquote { background: #f6f1e7; border-left: 2.5px solid #5a1424; margin: 4mm 0 5mm; padding: 3.5mm 6mm; break-inside: avoid; text-align: left; }
blockquote p { font-style: italic; color: #5a1424; margin: 0; }
blockquote cite { display: block; font-style: normal; font-size: 10.2pt; color: #6b625c; margin-top: .8mm; }
ol, ul { margin: 1mm 0 3mm; padding-left: 7mm; }
li { margin-bottom: 1.2mm; }
ol li::marker { color: #a8872f; font-weight: 600; }
ul li::marker { color: #a8872f; }
table { width: 100%; border-collapse: collapse; font-size: 10.6pt; line-height: 1.38; margin: 3mm 0 5mm; text-align: left; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
th { background: #5a1424; color: #fbf3e2; font-weight: 500; padding: 2.2mm 3mm; text-align: left; }
td { border: 1px solid #ddd2bd; padding: 2.2mm 3mm; vertical-align: top; }
tbody tr:nth-child(even) td { background: #f6f1e7; }
td:first-child { font-weight: 600; }
.indice ol { list-style: none; padding: 0; margin: 6mm 0; }
.indice li { display: flex; align-items: baseline; gap: 2mm; margin-bottom: 4mm; font-size: 12.4pt; }
.indice li .p { flex: 1; border-bottom: 1px dashed #b9a27a; transform: translateY(-1mm); }
.indice li b { font-weight: 600; color: #5a1424; }
.siglas { font-size: 10.2pt; font-style: italic; color: #5f544c; margin-top: 8mm; }
.colofon { text-align: center; margin-top: 10mm; break-inside: avoid; }
.colofon .l1 { font-style: italic; color: #5a1424; }
.colofon .l2 { font-family: Cinzel; font-size: 8.5pt; letter-spacing: .2em; color: #a8872f; }
`;

function documento(meta, cuerpo, paginas) {
  const { html, capitulos } = cuerpoHtml(cuerpo);
  const lineas = (s) => (s || '').split('|').map((x) => enLinea(x.trim())).join('<br>');
  const indice = capitulos.map((c, k) => `<li><span>${enLinea(c.titulo)}</span><span class="p"></span><b>${paginas?.[k] ?? '0'}</b></li>`).join('');
  const lises = '⚜ '.repeat(900);
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(meta.titulo)}</title><style>${CSS}</style></head><body>
<section class="portada"><div class="lises">${lises}</div><div class="marco"></div><div class="dentro">
${CRUZ}
<div class="marca1">SAMUEL CLAVIJO</div><div class="marca2">APOLOGÉTICA</div>
<div class="lema">Catolicismo y diálogo con nuestros hermanos separados</div>
<div class="tipo">TRATADO DE DIVULGACIÓN</div>
<h1>${lineas(meta.tituloPortada || meta.titulo)}</h1><div class="raya"></div>
<div class="sub">${lineas(meta.subtitulo)}</div>
<div class="amdg">Ad maiorem Dei gloriam</div><div class="fecha">${esc(meta.fecha)}</div>
</div></section>
<section class="salto indice"><header class="cap"><p class="etiqueta">Índice</p><h2>Contenido</h2><div class="filete"><span>⚜</span></div></header>
<ol>${indice}</ol>${meta.siglas ? `<p class="siglas">${enLinea(meta.siglas)}</p>` : ''}</section>
<section class="salto">${html}
<div class="colofon"><div class="filete"><span>⚜</span></div><p class="l1">Omnia ad maiorem Dei gloriam</p><p class="l2">SAMUEL CLAVIJO APOLOGÉTICA</p></div>
</section></body></html>`;
}

const cabecera = (corto) => `<div style="width:100%;margin:0 19mm;padding-bottom:1.6mm;border-bottom:.6px solid #cdb267;display:flex;justify-content:space-between;font-family:'EB Garamond';font-size:7.6pt;color:#a8872f;"><span style="font-family:Cinzel;letter-spacing:.2em;">SAMUEL CLAVIJO APOLOGÉTICA</span><span style="font-style:italic;color:#5a1424;">${esc(corto)}</span></div>`;
const pie = `<div style="width:100%;margin:0 19mm;display:flex;justify-content:space-between;align-items:center;font-family:'EB Garamond';font-size:8pt;color:#5a1424;"><span class="pageNumber" style="width:30mm"></span><span style="color:#cdb267;">⚜</span><span style="width:30mm;text-align:right;font-style:italic;">Ad maiorem Dei gloriam</span></div>`;

async function generar(navegador, slug) {
  const { meta, cuerpo } = leer(join(TEXTOS, `${slug}.md`));
  const page = await navegador.newPage();
  const tmp = join(tmpdir(), `doctrina-${slug}`);
  mkdirSync(tmp, { recursive: true });
  const cuerpoPdf = async (paginas) => {
    await page.setContent(documento(meta, cuerpo, paginas), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const salida = join(tmp, 'cuerpo.pdf');
    await page.pdf({
      path: salida, format: 'A4', printBackground: true, displayHeaderFooter: true, pageRanges: '2-',
      headerTemplate: cabecera(meta.corto || meta.titulo), footerTemplate: pie,
      margin: { top: '24mm', bottom: '22mm', left: '19mm', right: '19mm' },
    });
    return salida;
  };
  // Primera pasada: averiguar en qué página empieza cada capítulo.
  const { capitulos } = cuerpoHtml(cuerpo);
  let pdf = await cuerpoPdf(null);
  const texto = execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).split('\f');
  const norm = (s) => s.replace(/\*|\[|\]\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  let desde = 1; // el índice ocupa la primera página del cuerpo
  const paginas = capitulos.map((c) => {
    const t = norm(c.titulo);
    for (let p = desde; p < texto.length; p++) {
      if (texto[p].replace(/\s+/g, ' ').includes(t)) { desde = p; return p + 2; }
    }
    throw new Error(`${slug}: no encuentro «${t}» en el PDF`);
  });
  pdf = await cuerpoPdf(paginas);
  // Portada a sangre, sin cabecera ni pie.
  await page.pdf({ path: join(tmp, 'portada.pdf'), format: 'A4', printBackground: true, pageRanges: '1', margin: { top: 0, bottom: 0, left: 0, right: 0 } });
  const destino = join(SALIDA_PDF, `${slug}.pdf`);
  execFileSync('pdfunite', [join(tmp, 'portada.pdf'), pdf, destino]);
  // Imagen de portada para la web.
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.addStyleTag({ content: '@media screen { body { margin: 0 } }' });
  const png = join(tmp, 'portada.png');
  await page.locator('.portada').screenshot({ path: png });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(png)}).convert('RGB').resize((579,819), Image.LANCZOS).save(${JSON.stringify(join(SALIDA_IMG, slug + '.jpg'))}, quality=82)`]);
  await page.close();
  const n = execFileSync('pdfinfo', [destino], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1];
  console.log(`✓ ${slug}: ${n} páginas`);
}

const pedidos = process.argv.slice(2);
const slugs = pedidos.length ? pedidos : readdirSync(TEXTOS).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
const navegador = await chromium.launch();
for (const s of slugs) await generar(navegador, s);
await navegador.close();
