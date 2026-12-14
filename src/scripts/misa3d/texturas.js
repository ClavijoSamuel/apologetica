// Texturas generadas por código (sin descargas): mármol, piedra, madera, damasco, vidriera, encaje.
import * as THREE from 'three';

let semilla = 1234;
export function rnd() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }
export function sembrar(s) { semilla = s; }

function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function textura(c, rep = [1, 1], color = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Normal map a partir de un mapa de alturas (canal rojo)
function normalDe(c, fuerza = 2) {
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const [n, nx] = lienzo(w, h), out = nx.createImageData(w, h), d = out.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * fuerza, dy = (H(x, y + 1) - H(x, y - 1)) * fuerza;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  nx.putImageData(out, 0, 0); return n;
}

// Motas claras y oscuras sobre el lienzo. Se escribe directamente en los píxeles (decenas de veces
// más rápido que miles de fillRect), con la misma secuencia de números aleatorios que antes.
function ruido(x, w, h, a, escala = 1) {
  const tr = x.getTransform(), ox = Math.round(tr.e), oy = Math.round(tr.f); // respeta un translate() previo
  const img = x.getImageData(ox, oy, w, h), d = img.data;
  for (let i = 0; i < w * h * 0.06 * escala; i++) {
    const v = rnd() > 0.5 ? 255 : 0, al = rnd() * a;
    const x0 = rnd() * w, y0 = rnd() * h, x1 = x0 + 1 + rnd() * 2, y1 = y0 + 1 + rnd() * 2;
    const xa = Math.round(x0), xb = Math.min(w, Math.round(x1)), ya = Math.round(y0), yb = Math.min(h, Math.round(y1));
    for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) {
      const k = (yy * w + xx) * 4;
      d[k] += (v - d[k]) * al; d[k + 1] += (v - d[k + 1]) * al; d[k + 2] += (v - d[k + 2]) * al;
      d[k + 3] += (255 - d[k + 3]) * al;
    }
  }
  x.putImageData(img, ox, oy);
}

function vetas(x, w, h, color, n, grosor) {
  x.save(); x.strokeStyle = color; x.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let px = rnd() * w, py = rnd() * h; x.lineWidth = grosor * (0.4 + rnd());
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 8; k++) { const nx2 = px + (rnd() - 0.3) * w * 0.25, ny2 = py + (rnd() - 0.5) * h * 0.18; x.quadraticCurveTo(px + (rnd() - 0.5) * 60, py + (rnd() - 0.5) * 60, nx2, ny2); px = nx2; py = ny2; }
    x.stroke();
  }
  x.restore();
}

const cache = {};
function una(nombre, fn) { return cache[nombre] || (cache[nombre] = fn()); }

// Suelo de mármol: damero crema y rojo de Alicante, con vetas
export function marmolSuelo() {
  return una('suelo', () => {
    sembrar(7);
    const N = 1024, T = N / 4, [c, x] = lienzo(N, N), [r, rx] = lienzo(N, N);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const claro = (i + j) % 2 === 0;
      x.fillStyle = claro ? '#d2c8b6' : '#6e5650'; x.fillRect(i * T, j * T, T, T);
      x.save(); x.beginPath(); x.rect(i * T, j * T, T, T); x.clip(); x.translate(i * T, j * T);
      const g = x.createRadialGradient(T * rnd(), T * rnd(), 10, T / 2, T / 2, T);
      g.addColorStop(0, claro ? 'rgba(255,250,240,.35)' : 'rgba(160,70,60,.35)'); g.addColorStop(1, 'rgba(0,0,0,.06)');
      x.fillStyle = g; x.fillRect(0, 0, T, T);
      vetas(x, T, T, claro ? 'rgba(120,100,80,.22)' : 'rgba(235,200,190,.2)', 6, 1.6);
      vetas(x, T, T, claro ? 'rgba(90,80,70,.12)' : 'rgba(40,10,10,.3)', 10, 3);
      ruido(x, T, T, 0.06);
      x.restore();
      rx.fillStyle = claro ? '#5a5a5a' : '#4a4a4a'; rx.fillRect(i * T, j * T, T, T);
    }
    x.fillStyle = 'rgba(40,30,25,.55)'; rx.fillStyle = '#c8c8c8';
    for (let k = 0; k <= 4; k++) { x.fillRect(k * T - 1.5, 0, 3, N); x.fillRect(0, k * T - 1.5, N, 3); rx.fillRect(k * T - 2, 0, 4, N); rx.fillRect(0, k * T - 2, N, 4); }
    return { map: textura(c), roughnessMap: textura(r, [1, 1], false) };
  });
}

// Sillería de piedra con relieve
export function piedra() {
  return una('piedra', () => {
    sembrar(21);
    const N = 512, [c, x] = lienzo(N, N), [h, hx] = lienzo(N, N);
    x.fillStyle = '#8a7b68'; x.fillRect(0, 0, N, N); hx.fillStyle = '#000'; hx.fillRect(0, 0, N, N);
    const fh = N / 8;
    for (let f = 0; f < 8; f++) {
      const off = f % 2 ? N / 6 : 0;
      for (let k = -1; k < 4; k++) {
        const bx = off + k * N / 3, by = f * fh, t = 0.82 + rnd() * 0.3;
        x.fillStyle = `rgb(${138 * t | 0},${123 * t | 0},${104 * t | 0})`; x.fillRect(bx + 3, by + 3, N / 3 - 6, fh - 6);
        hx.fillStyle = `rgb(${200 + rnd() * 40 | 0},0,0)`; hx.fillRect(bx + 4, by + 4, N / 3 - 8, fh - 8);
      }
    }
    ruido(x, N, N, 0.18, 3); ruido(hx, N, N, 0.25, 3);
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(60,45,35,${rnd() * 0.08})`; x.beginPath(); x.arc(rnd() * N, rnd() * N, 10 + rnd() * 40, 0, 7); x.fill(); }
    return { map: textura(c), normalMap: textura(normalDe(h, 3), [1, 1], false) };
  });
}

// Madera de nogal con veta
export function madera(oscura = false) {
  return una('madera' + oscura, () => {
    sembrar(oscura ? 5 : 9);
    const N = 512, [c, x] = lienzo(N, N);
    x.fillStyle = oscura ? '#3a2112' : '#5e3a1e'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 160; i++) {
      const y = rnd() * N, a = rnd() * 0.18;
      x.strokeStyle = rnd() > 0.5 ? `rgba(20,8,2,${a})` : `rgba(160,100,55,${a * 0.7})`; x.lineWidth = 0.5 + rnd() * 2.5;
      x.beginPath(); x.moveTo(0, y); for (let px = 0; px <= N; px += 32) x.lineTo(px, y + Math.sin(px / 70 + i) * 4 + (rnd() - 0.5) * 2); x.stroke();
    }
    ruido(x, N, N, 0.05);
    return { map: textura(c) };
  });
}

// Damasco (casulla, frontal, terciopelo)
export function damasco(fondo, dibujo, conOro = false, nombre = '') {
  return una('dam' + fondo + dibujo + conOro + nombre, () => {
    sembrar(3);
    const N = 512, [c, x] = lienzo(N, N);
    x.fillStyle = fondo; x.fillRect(0, 0, N, N);
    const p = 64; x.fillStyle = dibujo;
    for (let j = 0; j < N / p; j++) for (let i = 0; i < N / p; i++) {
      const cx = i * p + (j % 2) * p / 2, cy = j * p + p / 2;
      x.beginPath();
      for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4, r = a % 2 ? 9 : 22; x.lineTo(cx + Math.cos(ang) * r * 0.7, cy + Math.sin(ang) * r); }
      x.closePath(); x.fill();
      x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill();
    }
    ruido(x, N, N, 0.08, 2);
    if (conOro) {
      // columna central y travesaño de galón dorado (casulla de guitarra, vista de espaldas)
      const g = x.createLinearGradient(N / 2 - 40, 0, N / 2 + 40, 0);
      g.addColorStop(0, '#7a5518'); g.addColorStop(0.3, '#f1d27a'); g.addColorStop(0.6, '#b8872e'); g.addColorStop(1, '#6a4a14');
      x.fillStyle = g; x.fillRect(N / 2 - 38, 0, 76, N); x.fillRect(N / 2 - 150, N * 0.16, 300, 58);
      x.fillStyle = 'rgba(110,20,30,.55)'; x.fillRect(N / 2 - 10, 0, 20, N); x.fillRect(N / 2 - 140, N * 0.16 + 22, 280, 14);
      x.strokeStyle = '#f5dc8a'; x.lineWidth = 10; x.strokeRect(5, -10, N - 10, N + 20);
    }
    const t = textura(c); return t;
  });
}

// Vidriera emplomada
export function vidriera(tono = 0) {
  return una('vid' + tono, () => {
    sembrar(40 + tono);
    const W = 256, H = 640, [c, x] = lienzo(W, H);
    x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
    const cols = ['#b0182a', '#e0b030', '#1d50b0', '#2a8a4a', '#7a2a9a', '#d8602a', '#1a8a9a', '#c8d8e8'];
    for (let j = 0; j < 30; j++) for (let i = 0; i < 6; i++) {
      x.fillStyle = cols[(rnd() * cols.length) | 0];
      const px = i * W / 6 + 2, py = j * H / 30 + 2; x.globalAlpha = 0.75 + rnd() * 0.25;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + W / 6 - 3, py + rnd() * 4); x.lineTo(px + W / 6 - 3, py + H / 30 - 3); x.lineTo(px, py + H / 30 - 3 - rnd() * 4); x.fill();
    }
    x.globalAlpha = 1;
    // medallón con una figura
    const cy = H * 0.42; x.fillStyle = '#1a2a6a'; x.beginPath(); x.arc(W / 2, cy, 70, 0, 7); x.fill();
    x.fillStyle = '#efe0b0'; x.beginPath(); x.arc(W / 2, cy, 62, 0, 7); x.fill();
    x.fillStyle = tono ? '#2050b0' : '#a01828'; x.beginPath(); x.moveTo(W / 2 - 28, cy + 58); x.lineTo(W / 2 + 28, cy + 58); x.lineTo(W / 2 + 14, cy - 10); x.lineTo(W / 2 - 14, cy - 10); x.fill();
    x.fillStyle = '#f2d2b0'; x.beginPath(); x.arc(W / 2, cy - 22, 13, 0, 7); x.fill();
    x.strokeStyle = '#f0c040'; x.lineWidth = 5; x.beginPath(); x.arc(W / 2, cy - 22, 21, 0, 7); x.stroke();
    x.strokeStyle = '#0c0806'; x.lineWidth = 4; x.beginPath(); x.arc(W / 2, cy, 66, 0, 7); x.stroke();
    // emplomado
    x.strokeStyle = 'rgba(10,6,4,.9)'; x.lineWidth = 3;
    for (let k = 0; k <= 30; k++) { x.beginPath(); x.moveTo(0, k * H / 30); x.lineTo(W, k * H / 30 + 2); x.stroke(); }
    for (let k = 0; k <= 6; k++) { x.beginPath(); x.moveTo(k * W / 6, 0); x.lineTo(k * W / 6, H); x.stroke(); }
    ruido(x, W, H, 0.2);
    return textura(c);
  });
}

// Encaje: máscara alfa con festón abajo
export function encaje() {
  return una('encaje', () => {
    const W = 512, H = 256, [c, x] = lienzo(W, H);
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H * 0.72);
    for (let i = 0; i < 24; i++) { const cx = (i + 0.5) * W / 24; x.beginPath(); x.arc(cx, H * 0.72, W / 48, 0, Math.PI); x.fill(); }
    x.fillStyle = '#000';
    for (let j = 0; j < 3; j++) for (let i = 0; i < 48; i++) { x.beginPath(); x.arc((i + 0.5 + (j % 2) * 0.5) * W / 48, H * (0.5 + j * 0.07), 2.6, 0, 7); x.fill(); }
    const t = textura(c, [1, 1], false); t.wrapT = THREE.ClampToEdgeWrapping; return t;
  });
}

// Tela blanca con trama fina (alba, roquete, manteles)
export function lino() {
  return una('lino', () => {
    sembrar(77);
    const N = 256, [c, x] = lienzo(N, N), [h, hx] = lienzo(N, N);
    x.fillStyle = '#f4efe4'; x.fillRect(0, 0, N, N); hx.fillStyle = '#808080'; hx.fillRect(0, 0, N, N);
    for (let i = 0; i < N; i += 2) { hx.fillStyle = `rgba(255,0,0,${0.1 + rnd() * 0.1})`; hx.fillRect(i, 0, 1, N); hx.fillRect(0, i, N, 1); }
    ruido(x, N, N, 0.04);
    return { map: textura(c, [4, 4]), normalMap: textura(normalDe(h, 1.2), [4, 4], false) };
  });
}

// Mosaico dorado del ábside
export function mosaico() {
  return una('mosaico', () => {
    sembrar(99);
    const N = 512, [c, x] = lienzo(N, N);
    for (let j = 0; j < N; j += 8) for (let i = 0; i < N; i += 8) {
      const t = 0.75 + rnd() * 0.35; x.fillStyle = `rgb(${210 * t | 0},${160 * t | 0},${70 * t | 0})`; x.fillRect(i, j, 7, 7);
    }
    x.fillStyle = 'rgba(255,255,230,.9)';
    for (let k = 0; k < 60; k++) { const sx = rnd() * N, sy = rnd() * N; x.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? 3 : 8, ang = a * Math.PI / 5; x.lineTo(sx + Math.cos(ang) * r, sy + Math.sin(ang) * r); } x.fill(); }
    return textura(c, [3, 2]);
  });
}

// Destello suave para llamas, halos y polvo
export function destello() {
  return una('destello', () => {
    const N = 128, [c, x] = lienzo(N, N), g = x.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,240,200,.8)'); g.addColorStop(0.5, 'rgba(255,200,120,.25)'); g.addColorStop(1, 'rgba(255,180,100,0)');
    x.fillStyle = g; x.fillRect(0, 0, N, N); return textura(c);
  });
}
export function llama() {
  return una('llama', () => {
    const W = 64, H = 128, [c, x] = lienzo(W, H);
    const g = x.createRadialGradient(W / 2, H * 0.72, 2, W / 2, H * 0.6, H * 0.5);
    g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.25, 'rgba(255,225,130,1)'); g.addColorStop(0.6, 'rgba(255,140,40,.7)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(W / 2, 4); x.quadraticCurveTo(W * 0.95, H * 0.7, W / 2, H - 6); x.quadraticCurveTo(W * 0.05, H * 0.7, W / 2, 4); x.fill();
    return textura(c);
  });
}
// Haz de luz: degradado vertical para conos de luz
export function haz() {
  return una('haz', () => {
    const W = 64, H = 256, [c, x] = lienzo(W, H), g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.7, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const s = x.createLinearGradient(0, 0, W, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(0.25, 'rgba(0,0,0,0)'); s.addColorStop(0.75, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = s; x.fillRect(0, 0, W, H);
    return textura(c);
  });
}
