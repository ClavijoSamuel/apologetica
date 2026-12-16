#!/usr/bin/env node
/**
 * Cubierta exterior (contracubierta + lomo + cubierta) de la Biblia apologética
 * impresa, lista para imprenta: PDF a tamaño real con sangrado y vista previa PNG.
 *
 *   node scripts/biblia-impresa/cubierta.mjs --paginas 2083 --salida /tmp/cubierta
 *
 * Opciones:
 *   --paginas N     páginas del interior (por defecto, las del PDF de --interior)
 *   --interior F    PDF del interior, para leer cuántas páginas tiene
 *   --formato AxB   tamaño cortado del libro en mm (150x230)
 *   --micras M      grosor de una hoja de papel (45 = papel biblia de 40 g/m²)
 *   --lomo MM       fuerza el ancho del lomo (si la imprenta da la medida exacta)
 *   --tapa T        rustica (sangrado de 3 mm) o dura (cartón de 2,5 mm,
 *                   ceja de 3 mm, cajos de 8 mm y 15 mm de vuelta)
 *
 * Necesita Playwright con Chromium y las fuentes EB Garamond y Cinzel
 * instaladas en el sistema (licencia OFL). La flor de lis y las volutas son las
 * de src/assets (damasco.svg, marco.svg, voluta.svg). Si hay Ghostscript (gs), el
 * texto del PDF final se convierte en trazados.
 */
import { mkdirSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

// ---------------------------------------------------------------- opciones
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const salida = arg('salida', 'cubierta');
const [ANCHO, ALTO] = arg('formato', '150x230').split('x').map(Number);
const tapa = arg('tapa', 'rustica');
let paginas = Number(arg('paginas', 0));
if (!paginas && arg('interior')) paginas = Number(execFileSync('pdfinfo', [arg('interior')], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1]);
if (!paginas) { console.error('Falta --paginas o --interior'); process.exit(1); }
const micras = Number(arg('micras', 45));

// ---------------------------------------------------------------- medidas (mm)
const bloque = Math.ceil(paginas / 2) * micras / 1000;      // grosor del cuerpo del libro
const dura = tapa === 'dura';
const CARTON = 2.5, CEJA = 3, CAJO = 8, VUELTA = 15, SANGRE = 3;
const lomo = Number(arg('lomo', 0)) || +(dura ? bloque + 2 * CARTON + 2 : bloque + 1).toFixed(1);
const borde = dura ? VUELTA : SANGRE;                       // lo que se pierde por fuera
const panelW = dura ? ANCHO + CEJA - 3 : ANCHO;             // tapa visible (sin el cajo)
const panelH = dura ? ALTO + 2 * CEJA : ALTO;
const cajo = dura ? CAJO : 0;
const W = 2 * borde + 2 * panelW + 2 * cajo + lomo;
const H = 2 * borde + panelH;
const xTras = borde, xLomo = borde + panelW + cajo, xFrente = xLomo + lomo + cajo;
const yTop = borde;
const r = (n) => +n.toFixed(2);

// ---------------------------------------------------------------- ornamentos (de src/assets)
const FLOR = `<path d="M30 2C38 12 41 20 38 29C36 35 33 40 33 46H27C27 40 24 35 22 29C19 20 22 12 30 2z"/>
<path d="M27 46C25 34 19 23 10 23C3 23 0 29 1 35C2 41 8 44 13 41C9 41 6 38 7 34C8 30 13 30 16 33C20 37 22 41 22 46z"/>
<path d="M27 46C25 34 19 23 10 23C3 23 0 29 1 35C2 41 8 44 13 41C9 41 6 38 7 34C8 30 13 30 16 33C20 37 22 41 22 46z" transform="translate(60 0) scale(-1 1)"/>
<rect x="17" y="47" width="26" height="6" rx="2"/>
<path d="M27 54C27 62 22 67 15 66C18 63 20 59 20 54zM33 54C33 62 38 67 45 66C42 63 40 59 40 54zM27 54h6C33 61 33 66 30 74C27 66 27 61 27 54z"/>`;
// flor centrada en (cx, cy) con altura h (la flor mide 60 × 72 unidades)
const flor = (cx, cy, h, fill = 'url(#oro)') => { const s = h / 72; return `<g fill="${fill}" transform="translate(${r(cx - 30 * s)} ${r(cy - 38 * s)}) scale(${r(s * 1000) / 1000})">${FLOR}</g>`; };
const ESQUINA = `<path d="M8 34C8 18 18 8 34 8C24 10 19 15 20 21C21 27 29 26 28 21C27 18 24 19 24 21M8 34C10 24 15 19 21 20" fill="none" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="3.2" stroke="none"/>`;
const VOLUTA = `<g fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M118 20C100 20 96 6 82 6C68 6 66 24 78 26C88 27 90 15 82 15C78 15 77 19 79 20M118 20C98 22 90 34 62 30C44 27 34 20 4 20"/><path d="M118 20C100 20 96 6 82 6C68 6 66 24 78 26C88 27 90 15 82 15C78 15 77 19 79 20M118 20C98 22 90 34 62 30C44 27 34 20 4 20" transform="translate(240 0) scale(-1 1)"/></g><path d="M120 8l7 12-7 12-7-12z" fill="#6e1423" stroke-width="1.5"/>`;
const voluta = (cx, cy, w) => { const s = w / 240; return `<g stroke="url(#oro)" fill="url(#oro)" transform="translate(${r(cx - 120 * s)} ${r(cy - 20 * s)}) scale(${r(s * 1000) / 1000})">${VOLUTA}</g>`; };

// Marco barroco de una tapa: doble filete, filete interior y volutas en las esquinas.
function marco(x, y, w, h) {
  const m = 9, e = 0.30; // margen desde el corte y escala de las esquinas (unidades de marco.svg → mm)
  const esq = (tx, ty, sx, sy) => `<g transform="translate(${r(tx)} ${r(ty)}) scale(${sx * e} ${sy * e})" stroke="url(#oro)" fill="url(#oro)">${ESQUINA}</g>`;
  const x1 = x + m, y1 = y + m, x2 = x + w - m, y2 = y + h - m;
  return `<g fill="none" stroke="url(#oro)">
  <rect x="${r(x1)}" y="${r(y1)}" width="${r(x2 - x1)}" height="${r(y2 - y1)}" stroke-width=".7"/>
  <rect x="${r(x1 + 1.3)}" y="${r(y1 + 1.3)}" width="${r(x2 - x1 - 2.6)}" height="${r(y2 - y1 - 2.6)}" stroke-width=".3"/>
  <rect x="${r(x1 + 3.4)}" y="${r(y1 + 3.4)}" width="${r(x2 - x1 - 6.8)}" height="${r(y2 - y1 - 6.8)}" stroke-width=".18" stroke-dasharray=".1 .9" stroke-linecap="round"/>
  </g>
  ${esq(x1 + 1.3, y1 + 1.3, 1, 1)}${esq(x2 - 1.3, y1 + 1.3, -1, 1)}${esq(x1 + 1.3, y2 - 1.3, 1, -1)}${esq(x2 - 1.3, y2 - 1.3, -1, -1)}`;
}

// Medallón: la flor de lis dentro de dos círculos con un rosario de puntos.
function medallon(cx, cy, R) {
  const puntos = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * 2 * Math.PI;
    return `<circle cx="${r(cx + (R - 2.6) * Math.cos(a))}" cy="${r(cy + (R - 2.6) * Math.sin(a))}" r=".42"/>`;
  }).join('');
  const rayos = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * 2 * Math.PI, r1 = R + 1.6, r2 = R + (i % 2 ? 3.2 : 5.2);
    return `<line x1="${r(cx + r1 * Math.cos(a))}" y1="${r(cy + r1 * Math.sin(a))}" x2="${r(cx + r2 * Math.cos(a))}" y2="${r(cy + r2 * Math.sin(a))}"/>`;
  }).join('');
  return `<g stroke="url(#oro)" stroke-width=".22" opacity=".75">${rayos}</g>
  <circle cx="${cx}" cy="${cy}" r="${R}" fill="#4a0d17" stroke="url(#oro)" stroke-width=".8"/>
  <circle cx="${cx}" cy="${cy}" r="${r(R - 1.1)}" fill="none" stroke="url(#oro)" stroke-width=".25"/>
  <g fill="url(#oro)">${puntos}</g>
  <circle cx="${cx}" cy="${cy}" r="${r(R - 4.3)}" fill="none" stroke="url(#oro)" stroke-width=".25"/>
  ${flor(cx, cy + 0.6, R * 1.12)}`;
}

// Nervio del lomo: filete doble con fila de puntos.
const nervio = (x, w, y) => `<g stroke="url(#oro)"><line x1="${r(x)}" x2="${r(x + w)}" y1="${r(y - 1.1)}" y2="${r(y - 1.1)}" stroke-width=".45"/><line x1="${r(x)}" x2="${r(x + w)}" y1="${r(y + 1.1)}" y2="${r(y + 1.1)}" stroke-width=".45"/><line x1="${r(x + 1.2)}" x2="${r(x + w - 1.2)}" y1="${y}" y2="${y}" stroke-width=".9" stroke-dasharray=".01 1.6" stroke-linecap="round"/></g>`;

// ---------------------------------------------------------------- textos
const cita = 'Santificad a Cristo como Señor en vuestros corazones, y estad siempre prontos a dar respuesta a todo el que os pidiere razón de la esperanza en que vivís.';
const presentacion = [
  'Esta edición ofrece el texto completo de la Sagrada Escritura en la versión de Mons. Juan Straubinger, con sus introducciones y notas, y pone junto a los pasajes más discutidos una ficha de defensa de la fe: la objeción tal como suele plantearse, la respuesta y los textos bíblicos, patrísticos y magisteriales que la sostienen.',
  'Acompaña la lectura el testimonio de los Padres de la Iglesia, que muestra cómo leyeron estos mismos libros los cristianos de los primeros siglos. Las palabras de Jesús en los evangelios van impresas en rojo.',
];

// ---------------------------------------------------------------- dibujo
const cxF = xFrente + panelW / 2, cxT = xTras + panelW / 2, cxL = xLomo + lomo / 2;
const yC = (f) => yTop + panelH * f; // posición vertical relativa dentro de la tapa
const tituloW = Math.min(panelW - 44, 108);
const lomoU = Math.max(0.6, Math.min(1, lomo / 47)); // escala de los textos del lomo

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${r(W)}mm" height="${r(H)}mm" viewBox="0 0 ${r(W)} ${r(H)}">
<defs>
  <linearGradient id="oro" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${r(W)}" y2="${r(H)}">
    <stop offset="0" stop-color="#e8cf86"/><stop offset=".22" stop-color="#c9a447"/><stop offset=".45" stop-color="#ead38f"/>
    <stop offset=".6" stop-color="#b8923a"/><stop offset=".8" stop-color="#e3c670"/><stop offset="1" stop-color="#b38e3a"/>
  </linearGradient>
  <radialGradient id="piel" cx=".5" cy=".42" r=".75">
    <stop offset="0" stop-color="#6a1a2b"/><stop offset=".55" stop-color="#561324"/><stop offset="1" stop-color="#3a0c17"/>
  </radialGradient>
  <pattern id="damasco" width="16" height="22.4" patternUnits="userSpaceOnUse">
    ${flor(8, 5.3, 6.5, '#e9c766').replace('<g ', '<g opacity=".07" ')}
    ${flor(0, 16.5, 6.5, '#e9c766').replace('<g ', '<g opacity=".07" ')}
    ${flor(16, 16.5, 6.5, '#e9c766').replace('<g ', '<g opacity=".07" ')}
  </pattern>
  <filter id="grano" x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="7"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .09 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
</defs>

<!-- fondo granate continuo, con damasco de flores de lis muy tenue y grano de piel -->
<rect width="100%" height="100%" fill="#3a0c17"/>
<rect x="0" y="0" width="${r(xLomo)}" height="${r(H)}" fill="url(#piel)"/>
<rect x="${r(xLomo + lomo)}" y="0" width="${r(W - xLomo - lomo)}" height="${r(H)}" fill="url(#piel)"/>
<rect x="${r(xLomo)}" y="0" width="${r(lomo)}" height="${r(H)}" fill="#4a0d17"/>
<rect width="100%" height="100%" fill="url(#damasco)"/>
<rect width="100%" height="100%" fill="#000" filter="url(#grano)"/>

<!-- ======================= CUBIERTA ======================= -->
${marco(xFrente, yTop, panelW, panelH)}
<text x="${r(cxF)}" y="${r(yC(0.135))}" text-anchor="middle" font-family="Cinzel" font-weight="600" font-size="3.3" letter-spacing="1.5" fill="url(#oro)">SAGRADA ESCRITURA</text>
${voluta(cxF, yC(0.165), 46)}
<text x="${r(cxF)}" y="${r(yC(0.305))}" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="27" textLength="${r(tituloW)}" lengthAdjust="spacing" fill="url(#oro)">BIBLIA</text>
<text x="${r(cxF)}" y="${r(yC(0.38))}" text-anchor="middle" font-family="Cinzel" font-weight="600" font-size="12.4" textLength="${r(tituloW)}" lengthAdjust="spacing" fill="url(#oro)">APOLOGÉTICA</text>
${medallon(cxF, yC(0.565), 22)}
${voluta(cxF, yC(0.735), 58)}
<text x="${r(cxF)}" y="${r(yC(0.79))}" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="4.6" fill="#ecdcb0">Texto y notas de Mons. Juan Straubinger</text>
<text x="${r(cxF)}" y="${r(yC(0.823))}" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="3.7" fill="#d9c391">con fichas de defensa de la fe</text>
<text x="${r(cxF)}" y="${r(yC(0.848))}" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="3.7" fill="#d9c391">y el testimonio de los Padres de la Iglesia</text>
<text x="${r(cxF)}" y="${r(yC(0.905))}" text-anchor="middle" font-family="Cinzel" font-weight="500" font-size="2.7" letter-spacing="1.1" fill="url(#oro)">EDICIÓN DE SAMUEL CLAVIJO</text>

<!-- ======================= LOMO ======================= -->
${nervio(xLomo + 1.5, lomo - 3, yC(0.045))}
${flor(cxL, yC(0.085), 7 * lomoU)}
${nervio(xLomo + 1.5, lomo - 3, yC(0.125))}
<text x="${r(cxL)}" y="${r(yC(0.205))}" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="${r(9 * lomoU)}" textLength="${r(lomo - 10 * lomoU)}" lengthAdjust="spacing" fill="url(#oro)">BIBLIA</text>
<text x="${r(cxL)}" y="${r(yC(0.237))}" text-anchor="middle" font-family="Cinzel" font-weight="600" font-size="${r(4.3 * lomoU)}" textLength="${r(lomo - 10 * lomoU)}" lengthAdjust="spacing" fill="url(#oro)">APOLOGÉTICA</text>
${nervio(xLomo + 1.5, lomo - 3, yC(0.29))}
${medallon(cxL, yC(0.43), Math.min(12, (lomo - 12) / 2))}
${nervio(xLomo + 1.5, lomo - 3, yC(0.57))}
<text x="${r(cxL)}" y="${r(yC(0.635))}" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="${r(3.6 * lomoU)}" fill="#ecdcb0">Straubinger</text>
<text x="${r(cxL)}" y="${r(yC(0.665))}" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="${r(3 * lomoU)}" fill="#d9c391">Defensa de la fe</text>
<text x="${r(cxL)}" y="${r(yC(0.69))}" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="${r(3 * lomoU)}" fill="#d9c391">Padres de la Iglesia</text>
${nervio(xLomo + 1.5, lomo - 3, yC(0.735))}
${flor(cxL, yC(0.81), 9 * lomoU)}
${nervio(xLomo + 1.5, lomo - 3, yC(0.875))}
<text x="${r(cxL)}" y="${r(yC(0.925))}" text-anchor="middle" font-family="Cinzel" font-weight="600" font-size="${r(2.5 * lomoU)}" letter-spacing=".5" fill="url(#oro)">S. CLAVIJO</text>
${nervio(xLomo + 1.5, lomo - 3, yC(0.958))}

<!-- ======================= CONTRACUBIERTA ======================= -->
${marco(xTras, yTop, panelW, panelH)}
${flor(cxT, yC(0.12), 13)}
${voluta(cxT, yC(0.175), 52)}
<foreignObject x="${r(xTras + 24)}" y="${r(yC(0.21))}" width="${r(panelW - 48)}" height="${r(panelH * 0.6)}">
  <div xmlns="http://www.w3.org/1999/xhtml" class="tras">
    <p class="cita">«${cita}»</p>
    <p class="ref">1 Pedro 3, 15</p>
    <div class="raya"></div>
    ${presentacion.map((p) => `<p class="txt">${p}</p>`).join('\n    ')}
  </div>
</foreignObject>
${voluta(cxT, yC(0.85), 40)}
<text x="${r(cxT)}" y="${r(yC(0.895))}" text-anchor="middle" font-family="Cinzel" font-weight="600" font-size="2.6" letter-spacing="1" fill="url(#oro)">SAMUEL CLAVIJO · APOLOGÉTICA</text>
<text x="${r(cxT)}" y="${r(yC(0.918))}" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="3" fill="#cdb98a">Ad maiorem Dei gloriam</text>
</svg>`;

const guias = () => {
  const l = (x) => `<line x1="${r(x)}" x2="${r(x)}" y1="0" y2="${r(H)}"/>`;
  const plieg = [xLomo, xLomo + lomo, ...(dura ? [xLomo - cajo, xFrente] : [])];
  return `<svg class="guias" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(W)} ${r(H)}">
  <g fill="none" stroke="#00b4ff" stroke-width=".25" stroke-dasharray="1.5 1">
  <rect x="${borde}" y="${borde}" width="${r(W - 2 * borde)}" height="${r(panelH)}"/>${plieg.map(l).join('')}</g>
  <g fill="none" stroke="#ff3cc8" stroke-width=".2" stroke-dasharray=".8 .8">
  <rect x="${r(xFrente + 8)}" y="${r(yTop + 8)}" width="${r(panelW - 16)}" height="${r(panelH - 16)}"/>
  <rect x="${r(xTras + 8)}" y="${r(yTop + 8)}" width="${r(panelW - 16)}" height="${r(panelH - 16)}"/></g></svg>`;
};

const html = (conGuias) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@page { size: ${r(W)}mm ${r(H)}mm; margin: 0; }
html, body { margin: 0; padding: 0; background: #3a0c17; }
.lienzo { position: relative; width: ${r(W)}mm; height: ${r(H)}mm; overflow: hidden; }
.lienzo > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.tras { height: 100%; display: flex; flex-direction: column; justify-content: center; font-family: 'EB Garamond'; color: #ecdcb0; text-align: center; font-size: 3.65px; line-height: 1.4; hyphens: manual; }
.tras p { margin: 0; }
.cita { font-style: italic; font-size: 4.6px; line-height: 1.36; color: #f1e3bd; padding: 0 2px; }
.ref { font-family: Cinzel; font-weight: 600; font-size: 2.5px; letter-spacing: .4em; color: #d3b263; margin-top: 2.4px !important; }
.raya { width: 22px; height: .3px; background: #c9a447; margin: 7px auto 7px; }
.txt { text-align: justify; text-align-last: center; color: #e2d2a8; }
.txt + .txt { margin-top: 2.6px !important; }
</style></head><body><div class="lienzo">${svg}${conGuias ? guias() : ''}</div></body></html>`;

// ---------------------------------------------------------------- salida
mkdirSync(salida, { recursive: true });
const nombre = `cubierta-${dura ? 'tapa-dura' : 'rustica'}`;
const navegador = await chromium.launch();
const page = await navegador.newPage();
await page.setContent(html(false), { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const pdf = join(salida, `${nombre}.pdf`);
const crudo = join(salida, `${nombre}.chromium.pdf`);
await page.pdf({ path: crudo, width: `${r(W)}mm`, height: `${r(H)}mm`, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });

// Con Ghostscript, el texto pasa a trazados (la imprenta no necesita las fuentes
// y no ve fuentes Type 3) y la imagen del grano se conserva a 300 ppp.
try {
  execFileSync('gs', ['-q', '-dBATCH', '-dNOPAUSE', '-dSAFER', '-sDEVICE=pdfwrite', '-dNoOutputFonts',
    '-dCompatibilityLevel=1.6', '-dDownsampleColorImages=false', '-dDownsampleGrayImages=false',
    '-dAutoFilterColorImages=false', '-dColorImageFilter=/FlateEncode', `-sOutputFile=${pdf}`, crudo]);
  rmSync(crudo);
} catch {
  console.warn('Sin Ghostscript: el PDF conserva el texto como fuentes incrustadas.');
  renameSync(crudo, pdf);
}

// Vistas previas: plana con guías (corte, pliegues, zona segura), plana limpia y solo la cubierta.
const px = 3.7795; // px por mm a 96 ppp
const p2 = await navegador.newPage({ deviceScaleFactor: 2, viewport: { width: Math.ceil(W * px), height: Math.ceil(H * px) } });
await p2.setContent(html(true), { waitUntil: 'load' });
await p2.evaluate(() => document.fonts.ready);
await p2.addStyleTag({ content: '.guias{position:absolute;inset:0;width:100%;height:100%}' });
await p2.locator('.lienzo').screenshot({ path: join(salida, `${nombre}-guias.png`) });
await p2.setContent(html(false), { waitUntil: 'load' });
await p2.evaluate(() => document.fonts.ready);
await p2.locator('.lienzo').screenshot({ path: join(salida, `${nombre}-plana.png`) });
await p2.screenshot({
  path: join(salida, `${nombre}-frente.png`),
  clip: { x: xFrente * px, y: yTop * px, width: panelW * px, height: panelH * px },
});
await navegador.close();

const medidas = {
  paginas, micras, tapa, formato: `${ANCHO}x${ALTO}`, lomo, ancho_total: r(W), alto_total: r(H),
  sangrado_o_vuelta: borde, cajo, tapa_visible: `${r(panelW)}x${r(panelH)}`,
  posiciones_desde_la_izquierda: { contracubierta: r(xTras), lomo: r(xLomo), cubierta: r(xFrente), fin: r(W - borde) },
};
writeFileSync(join(salida, `${nombre}-medidas.json`), JSON.stringify(medidas, null, 2) + '\n');
console.log(`✓ ${pdf}: ${r(W)} × ${r(H)} mm, lomo ${lomo} mm`);
