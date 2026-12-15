// Personas en 3D: sacerdote, monaguillo y fieles, con vestiduras de tela y animación sencilla.
import * as THREE from 'three';
import * as TX from './texturas.js';
import { M } from './iglesia.js';

// Cabeza escaneada (Lee Perry-Smith, CC BY 3.0): se carga una vez y sustituye a la cabeza simple
const CABEZAS = []; let ESCANEO = null, CARGA = null;
// Devuelve una promesa (la misma si se llama otra vez) que se cumple cuando la cabeza está lista o ha fallado.
// Las fotos se decodifican fuera del hilo principal (ImageBitmap) para no congelar la página.
export function cargarCabeza(base, ligera = false) {
  if (CARGA) return CARGA;
  const suf = ligera ? '-512' : '';
  const foto = (nombre, srgb) => {
    const t = new THREE.Texture(); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const listo = fetch(base + nombre + suf + '.jpg').then(r => r.blob())
      .then(b => createImageBitmap(b, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .catch(() => new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = mal; im.src = base + nombre + suf + '.jpg'; }))
      .then(img => { t.image = img; t.needsUpdate = true; });
    return [t, listo];
  };
  const [color, colorListo] = foto('cabeza-color', true), [normal, normalListo] = foto('cabeza-normal', false);
  const arr = (b64, T) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
  // cabeza.json (formato 2): ya recortada y en su sitio; posiciones y uv en 16 bits, normales en 8 bits
  const desc = (q, n, min, max) => { const f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) { const c = i % n; f[i] = min[c] + q[i] / 65535 * (max[c] - min[c]); } return f; };
  const geometria = fetch(base + 'cabeza.json').then(r => r.json()).then(d => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(desc(arr(d.pos, Uint16Array), 3, d.posMin, d.posMax), 3));
    const nq = arr(d.nor, Int8Array), nf = new Float32Array(nq.length); for (let i = 0; i < nq.length; i++) nf[i] = nq[i] / 127;
    geo.setAttribute('normal', new THREE.BufferAttribute(nf, 3)); geo.normalizeNormals();
    geo.setAttribute('uv', new THREE.BufferAttribute(desc(arr(d.uv, Uint16Array), 2, d.uvMin, d.uvMax), 2));
    geo.setIndex(new THREE.BufferAttribute(arr(d.idx, Uint16Array), 1));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    // versión simplificada (unos 3000 triángulos en vez de 15 500) para los fieles, que se ven de lejos
    const geoLod = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) geoLod.setAttribute(k, geo.attributes[k]);
    geoLod.setIndex(d.idxLod ? new THREE.BufferAttribute(arr(d.idxLod, Uint16Array), 1) : geo.index);
    geoLod.boundingBox = geo.boundingBox; geoLod.boundingSphere = geo.boundingSphere;
    // pelo: la misma cabeza un poco más grande, solo la zona del cuero cabelludo
    const pelo = (zona, base = geo) => {
      const g2 = base.clone(), p2 = g2.attributes.position, ix2 = g2.index.array, keep = [], top = 0.118;
      const dentro = (i) => { const y = p2.getY(i) - top, z = p2.getZ(i); return zona === 'calvo' ? (z < 0.0 && y < -0.05 && y > -0.13) : zona === 'largo' ? (y > -0.085 || (z < 0.01 && y > -0.19)) : (y > -0.075 || (z < -0.015 && y > -0.15)); };
      for (let i = 0; i < ix2.length; i += 3) if (dentro(ix2[i]) && dentro(ix2[i + 1]) && dentro(ix2[i + 2])) keep.push(ix2[i], ix2[i + 1], ix2[i + 2]);
      g2.setIndex(keep); g2.translate(0, -0.03, 0); g2.scale(1.06, 1.05, 1.06); g2.translate(0, 0.03 + 0.004, 0); return g2;
    };
    ESCANEO = { geo, geoLod, color, normal, pelo: { corto: pelo('corto'), largo: pelo('largo'), calvo: pelo('calvo') },
      peloLod: { corto: pelo('corto', geoLod), largo: pelo('largo', geoLod), calvo: pelo('calvo', geoLod) } };
    CABEZAS.forEach(ponerEscaneo);
  });
  CARGA = Promise.all([geometria, colorListo, normalListo]).then(() => true, () => false);
  return CARGA;
}
function ponerEscaneo(cab) {
  if (!ESCANEO || cab.userData.escaneo) return;
  const mat = new THREE.MeshPhysicalMaterial({ map: ESCANEO.color, normalMap: ESCANEO.normal, color: cab.userData.tinte, roughness: 0.6, sheen: 0.15, sheenColor: new THREE.Color(0xff9a80) });
  const lod = cab.userData.lod, m = new THREE.Mesh(lod ? ESCANEO.geoLod : ESCANEO.geo, mat); m.castShadow = !cab.userData.sinSombra; m.rotation.y = Math.PI; m.position.set(0, 0, 0.01);
  cab.add(m); cab.userData.escaneo = m;
  const ph = new THREE.Mesh((lod ? ESCANEO.peloLod : ESCANEO.pelo)[cab.userData.estilo || 'corto'], new THREE.MeshStandardMaterial({ color: cab.userData.pelo, roughness: 0.7, normalMap: ESCANEO.normal, side: THREE.DoubleSide }));
  ph.rotation.y = Math.PI; ph.position.copy(m.position); ph.castShadow = !cab.userData.sinSombra; cab.add(ph);
  cab.children.forEach(o => { if (o.userData.rasgo || o.userData.peloSimple) o.visible = false; });
}

const PIELES = [0xe8c0a0, 0xd8a47e, 0xc08a62, 0xf0d0b4, 0xa87452];
function piel(i) { return new THREE.MeshPhysicalMaterial({ color: PIELES[i % PIELES.length], roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color(0xff9a80), clearcoat: 0.08 }); }
function telaMat(color, rugo = 0.85, sheen = 0.4) { return new THREE.MeshPhysicalMaterial({ color, roughness: rugo, sheen, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.4), side: THREE.DoubleSide }); }

// Túnica: torno con pliegues verticales que se abren hacia el bajo
function tunica(perfil, mat, pliegues = 14, amp = 0.05, seg = 64, aplastar = 0.78) {
  const geo = new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(p[0], p[1])), seg);
  const pos = geo.attributes.position, yMin = perfil[perfil.length - 1][1], yMax = perfil[0][1];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z);
    const t = 1 - (y - yMin) / (yMax - yMin || 1);
    const f = 1 + amp * t * (Math.sin(a * pliegues) * 0.7 + Math.sin(a * pliegues * 2.3 + 1) * 0.3);
    pos.setXYZ(i, Math.cos(a) * r * f, y, Math.sin(a) * r * f * aplastar);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
function esfera(r, mat, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat); m.scale.set(sx, sy, sz); m.castShadow = true; return m; }
function capsula(r, l, mat) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), mat); m.castShadow = true; return m; }

// Cabeza con cara, orejas y pelo
function cabeza(pielMat, pelo, estilo, lod = false) {
  const g = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: pelo, roughness: 0.75 });
  const n0 = () => g.children.length;
  const inicio = n0();
  g.add(esfera(0.1, pielMat, 0.88, 1.08, 0.98));
  const menton = esfera(0.06, pielMat, 1, 0.9, 0.9); menton.position.set(0, -0.06, -0.03); g.add(menton);
  [-1, 1].forEach(s => { const o = esfera(0.024, pielMat, 0.5, 1, 0.8); o.position.set(s * 0.088, 0, 0.0); g.add(o); });
  const nariz = esfera(0.018, pielMat, 0.8, 1.2, 1.1); nariz.position.set(0, -0.005, -0.098); g.add(nariz);
  const ojoM = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.2 });
  [-1, 1].forEach(s => { const o = esfera(0.011, ojoM); o.position.set(s * 0.035, 0.022, -0.088); g.add(o); const c = esfera(0.03, pielMat, 1.2, 0.35, 0.6); c.position.set(s * 0.035, 0.045, -0.085); g.add(c); });
  g.children.slice(inicio).forEach(o => { o.userData.rasgo = true; });
  g.userData.tinte = new THREE.Color(0xffffff).lerp(new THREE.Color(pielMat.color).multiplyScalar(1 / 0.91), 0.5);
  g.userData.estilo = estilo; g.userData.pelo = pelo; const nPelo = g.children.length;
  if (estilo !== 'calvo') {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.106, 24, 16, 0, Math.PI * 2, 0, Math.PI * (estilo === 'largo' ? 0.62 : 0.52)), pm);
    p.scale.set(0.92, 1.08, 1.04); p.rotation.x = 0.35; p.position.y = 0.006; p.castShadow = true; g.add(p);
    const nuca = new THREE.Mesh(new THREE.SphereGeometry(0.104, 20, 12, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.3, Math.PI * 0.4), pm); nuca.rotation.y = 0; nuca.scale.set(0.92, 1.08, 1.04); g.add(nuca);
    if (estilo === 'largo') { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.3, 20, 1, true, -Math.PI * 0.1, Math.PI * 1.2), pm); l.position.set(0, -0.12, 0.02); l.material.side = THREE.DoubleSide; g.add(l); l.userData.melena = true; }
  } else {
    // corona de pelo canoso alrededor (sacerdote mayor)
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.03, 10, 30, Math.PI * 1.3), pm); c.rotation.set(Math.PI / 2, 0, Math.PI * 0.35 + Math.PI); c.position.y = 0.01; c.scale.z = 1.1; g.add(c);
  }
  g.children.slice(nPelo).forEach(o => { if (!o.userData.melena) o.userData.peloSimple = true; });
  g.userData.lod = lod; CABEZAS.push(g); ponerEscaneo(g);
  return g;
}

// Brazo con pivote en el hombro: manga + mano
function brazo(manga, pielMat, ancha) {
  const g = new THREE.Group();
  const m = ancha ? tunica([[0.03, 0.02], [0.06, 0], [0.075, -0.1], [0.1, -0.28], [0.135, -0.44], [0.12, -0.46]], manga, 7, 0.1, 32, 0.9) : capsula(0.048, 0.42, manga);
  if (!ancha) m.position.y = -0.24; g.add(m);
  const mano = esfera(0.042, pielMat, 0.8, 1.15, 0.55); mano.position.y = -0.52; g.add(mano); g.userData.mano = mano;
  return g;
}

export function persona(tipo, o = {}) {
  const raiz = new THREE.Group(), cuerpo = new THREE.Group(), sup = new THREE.Group();
  raiz.add(cuerpo); cuerpo.add(sup); sup.position.y = 0.95; // pivote en la cintura
  const pm = piel(o.piel || 0), P = { raiz, cuerpo, sup, tipo, piernas: [] };
  const H = (y) => y - 0.95; // altura absoluta a local de la parte superior
  let manga, ancha = false;
  if (tipo === 'sacerdote') {
    const alba = tunica([[0.05, 1.5], [0.17, 1.46], [0.21, 1.4], [0.22, 1.1], [0.25, 0.7], [0.3, 0.25], [0.34, 0.02]], new THREE.MeshPhysicalMaterial({ map: M.lino.map, normalMap: M.lino.normalMap, color: 0xfbf8f0, roughness: 0.85, sheen: 0.5, side: THREE.DoubleSide }), 16, 0.06);
    cuerpo.add(alba);
    // encaje del alba
    const enc = tunica([[0.31, 0.34], [0.335, 0.1], [0.345, 0.02]], new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: TX.encaje(), transparent: true, alphaTest: 0.35, roughness: 0.9, side: THREE.DoubleSide }), 16, 0.06);
    cuerpo.add(enc);
    // casulla de guitarra: paneles curvos por delante y por detrás
    const cas = casulla(); sup.add(cas); P.casulla = cas;
    const amito = esfera(0.09, M.lino, 1.5, 0.5, 1.2); amito.position.y = H(1.48); sup.add(amito);
    manga = new THREE.MeshPhysicalMaterial({ color: 0xfbf8f0, roughness: 0.85, sheen: 0.5, side: THREE.DoubleSide }); ancha = true;
    [-1, 1].forEach(s => { const z = esfera(0.06, M.hierro, 1.3, 0.5, 2); z.position.set(s * 0.09, 0.02, -0.02); cuerpo.add(z); });
  } else if (tipo === 'monaguillo') {
    const sot = tunica([[0.05, 1.46], [0.15, 1.42], [0.19, 1.36], [0.2, 1.1], [0.21, 0.7], [0.25, 0.25], [0.28, 0.02]], telaMat(0x9a1a26, 0.75, 0.8), 12, 0.04);
    cuerpo.add(sot); P.sotana = sot;
    const roq = tunica([[0.05, 1.47], [0.17, 1.43], [0.22, 1.36], [0.25, 1.1], [0.3, 0.8], [0.34, 0.62]], new THREE.MeshPhysicalMaterial({ map: M.lino.map, normalMap: M.lino.normalMap, color: 0xffffff, roughness: 0.85, sheen: 0.6, side: THREE.DoubleSide }), 18, 0.08);
    roq.position.y = 0; sup.add(roq); roq.position.y = -0.95; P.roquete = roq;
    const enc = tunica([[0.33, 0.72], [0.345, 0.64], [0.35, 0.58]], new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: TX.encaje(), transparent: true, alphaTest: 0.35, roughness: 0.9, side: THREE.DoubleSide }), 18, 0.08);
    enc.position.y = -0.95; sup.add(enc); P.encaje = enc;
    const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 16), telaMat(0x7a1018)); cuello.position.y = H(1.46); sup.add(cuello);
    // ropa de calle, antes de vestirse
    const calle = new THREE.Group(); P.calle = calle; cuerpo.add(calle);
    const jersey = tunica([[0.05, 1.5], [0.12, 1.46], [0.19, 1.4], [0.19, 1.15], [0.18, 0.9], [0.18, 0.85]], telaMat(0xa8402e, 0.9, 0.6), 8, 0.02); calle.add(jersey);
    [-1, 1].forEach(s => {
      const pierna = new THREE.Group(); pierna.position.set(s * 0.085, 0.9, 0); calle.add(pierna);
      const pa = capsula(0.07, 0.72, telaMat(0x34507a, 0.9, 0.3)); pa.position.y = -0.44; pierna.add(pa);
      const za = esfera(0.06, new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.6 }), 1, 0.6, 1.9); za.position.set(0, -0.86, -0.04); pierna.add(za);
      P.piernas.push(pierna);
    });
    manga = telaMat(0xffffff, 0.85, 0.6); ancha = true; P.mangaCalle = telaMat(0xa8402e, 0.9, 0.6);
    [-1, 1].forEach(s => { const z = esfera(0.055, M.hierro, 1.2, 0.5, 1.9); z.position.set(s * 0.08, 0.02, -0.03); cuerpo.add(z); P.zapatos = (P.zapatos || []).concat(z); });
  } else { // fiel
    const ropa = telaMat(o.color || 0x3a4a6a, 0.85, 0.5);
    const torso = tunica([[0.05, 1.51], [0.12, 1.47], [0.2, 1.41], [0.21, 1.2], [0.19, 0.95], [0.2, o.falda ? 0.35 : 0.8]], ropa, 8, 0.02);
    cuerpo.add(torso);
    if (!o.falda) [-1, 1].forEach(s => {
      const pierna = new THREE.Group(); pierna.position.set(s * 0.09, 0.9, 0); cuerpo.add(pierna);
      const pa = capsula(0.075, 0.72, telaMat(0x26262c, 0.8, 0.3)); pa.position.y = -0.44; pierna.add(pa);
      const za = esfera(0.06, new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.35 }), 1, 0.6, 1.9); za.position.set(0, -0.86, -0.04); pierna.add(za);
      P.piernas.push(pierna);
    });
    else [-1, 1].forEach(s => { const pa = capsula(0.05, 0.3, pm); pa.position.set(s * 0.08, 0.2, 0); cuerpo.add(pa); P.piernas.push(pa); });
    manga = ropa;
  }
  const cuelloP = capsula(0.048, 0.06, pm); cuelloP.position.y = H(1.52); sup.add(cuelloP);
  const cab = cabeza(pm, o.pelo || 0x3a2616, o.estilo, tipo === 'fiel'); cab.position.y = H(1.64); sup.add(cab); P.cabeza = cab;
  if (o.mantilla) {
    const mt = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: o.mantilla, alphaMap: TX.encaje(), transparent: true, opacity: 0.92, roughness: 0.8, side: THREE.DoubleSide }));
    mt.scale.set(1, 1.6, 1.05); mt.rotation.x = 0.25; mt.position.set(0, 0.0, 0.01); cab.add(mt);
  }
  // brazos
  const bL = brazo(manga, pm, ancha), bR = brazo(manga, pm, ancha);
  bL.position.set(-0.21, H(1.43), 0); bR.position.set(0.21, H(1.43), 0); bL.rotation.z = -0.08; bR.rotation.z = 0.08;
  sup.add(bL); sup.add(bR); P.bL = bL; P.bR = bR;
  if (P.mangaCalle) { P.mangasBlancas = [bL.children[0], bR.children[0]]; P.mangasBlancas.forEach(m => { m.userData.blanca = m.material; }); }
  // escala
  const k = tipo === 'monaguillo' ? 0.84 : (o.alto || 1); raiz.scale.setScalar(k); P.k = k;
  raiz.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  P.mano = bR.userData.mano;
  P.objeto = new THREE.Group(); P.mano.add(P.objeto); P.objeto.position.set(0, -0.04, -0.05);
  P.yaw = 0; P.fase = Math.random() * 6;
  return P;
}

function casulla() {
  const g = new THREE.Group(), tex = TX.damasco('#1e5a32', '#2f7a46', true, 'casulla');
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.55, sheen: 0.8, sheenColor: new THREE.Color(0xd8f0b0), side: THREE.DoubleSide });
  // silueta de guitarra (ancho por altura)
  const perfil = [[0.0, 0.25], [0.08, 0.3], [0.2, 0.26], [0.35, 0.2], [0.5, 0.19], [0.65, 0.26], [0.82, 0.3], [0.95, 0.31], [1.0, 0.3]];
  [1, -1].forEach(lado => { // 1 = espalda (+z), -1 = pecho
    const seg = 24, filas = perfil.length, pos = [], uv = [], idx = [];
    for (let j = 0; j < filas; j++) {
      const [t, hw] = perfil[j], y = 1.47 - t * 1.0;
      for (let i = 0; i <= seg; i++) {
        const u = i / seg, ang = (u - 0.5) * Math.min(2.6, hw / 0.21 * 1.25), r = 0.245 + t * 0.1;
        const x = Math.sin(ang) * r, z = Math.cos(ang) * r * 0.86 * lado;
        pos.push(x, y - 0.95, z + lado * (t < 0.08 ? 0 : 0.01)); uv.push(u, 1 - t);
      }
    }
    for (let j = 0; j < filas - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m);
  });
  // hombros
  [-1, 1].forEach(s => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat); h.position.set(s * 0.13, 1.44 - 0.95, 0); h.scale.set(1.1, 0.4, 1.9); g.add(h); });
  return g;
}

// ---- Objetos litúrgicos que se llevan en la mano o están en la credencia ----
export function objeto(nombre) {
  const g = new THREE.Group();
  const vidrio = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.02, ior: 1.5, transparent: true, opacity: 0.6 });
  const tor = (p, m) => { const x = new THREE.Mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), 24), m); x.castShadow = true; return x; };
  const vinajera = (liq) => { const v = new THREE.Group(); v.add(tor([[0, 0], [0.035, 0], [0.04, 0.05], [0.03, 0.1], [0.015, 0.13], [0.018, 0.15], [0, 0.15]], vidrio)); const l = tor([[0, 0.005], [0.032, 0.005], [0.036, 0.05], [0.027, 0.08], [0, 0.08]], new THREE.MeshStandardMaterial({ color: liq, roughness: 0.1, transparent: true, opacity: 0.85 })); v.add(l); const t = tor([[0, 0], [0.02, 0], [0.012, 0.03], [0, 0.03]], M.laton); t.position.y = 0.15; v.add(t); return v; };
  if (nombre === 'vinajeras') { const a = vinajera(0xdce8ee), b = vinajera(0x6a0c1c); a.position.x = -0.05; b.position.x = 0.05; g.add(a, b); const bd = tor([[0, 0], [0.13, 0], [0.13, 0.01], [0, 0.01]], M.laton); bd.scale.z = 0.6; g.add(bd); }
  if (nombre === 'aguamanil') { g.add(tor([[0, 0], [0.04, 0], [0.06, 0.02], [0.17, 0.05], [0.17, 0.06], [0, 0.03]], M.laton)); const j = tor([[0, 0.02], [0.05, 0.02], [0.06, 0.08], [0.04, 0.14], [0.05, 0.19], [0, 0.19]], M.laton); g.add(j); const asa = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 16, Math.PI), M.laton); asa.position.set(0.055, 0.12, 0); asa.rotation.z = -Math.PI / 2; g.add(asa); }
  if (nombre === 'bandeja') { const b = tor([[0, 0], [0.1, 0], [0.11, 0.01], [0, 0.01]], M.oro); g.add(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), M.oro); m.rotation.z = Math.PI / 2; m.position.set(0.17, 0.0, 0); g.add(m); }
  if (nombre === 'campanilla') { const c = tor([[0, 0.11], [0.03, 0.1], [0.045, 0.05], [0.07, 0.0], [0.072, -0.01], [0.0, 0.0]], M.oro); c.material = M.oro; g.add(c); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.12, 10), M.maderaOsc); m.position.y = 0.17; g.add(m); g.userData.campana = true; }
  if (nombre === 'cingulo') { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new THREE.Vector3(Math.sin(t * 9) * 0.06, -t * 0.45, Math.cos(t * 9) * 0.03)); } const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.01, 6), M.lino); g.add(c); const bo = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), M.lino); bo.position.y = -0.47; bo.scale.y = 1.6; g.add(bo); }
  if (nombre === 'hostia') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.004, 32), new THREE.MeshStandardMaterial({ color: 0xfffdf2, emissive: 0xfff0c0, emissiveIntensity: 0.35, roughness: 0.8 })); h.rotation.x = Math.PI / 2; g.add(h); }
  if (nombre === 'caliz') { g.add(tor([[0, 0], [0.07, 0], [0.065, 0.015], [0.018, 0.05], [0.015, 0.12], [0.028, 0.13], [0.016, 0.14], [0.02, 0.16], [0.055, 0.2], [0.06, 0.26], [0.0, 0.26]], M.oro)); }
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return g;
}
