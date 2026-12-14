// La iglesia en 3D: presbiterio, altar mayor, retablo, vidrieras, bancos y luces.
import * as THREE from 'three';
import * as TX from './texturas.js';

export const M = {}; // materiales compartidos
export function materiales() {
  if (M.oro) return M;
  const suelo = TX.marmolSuelo(), pied = TX.piedra(), mad = TX.madera(), madO = TX.madera(true), lin = TX.lino();
  suelo.map.repeat.set(24, 24); suelo.roughnessMap.repeat.set(24, 24);
  M.suelo = new THREE.MeshStandardMaterial({ map: suelo.map, roughnessMap: suelo.roughnessMap, roughness: 0.75, metalness: 0, color: 0xd8d0c4 });
  M.piedra = new THREE.MeshStandardMaterial({ map: pied.map, normalMap: pied.normalMap, roughness: 0.92, color: 0xd8ccb8 });
  const pl = TX.piedra(); M.piedraLisa = new THREE.MeshStandardMaterial({ map: pl.map, normalMap: pl.normalMap, color: 0xc4b49c, roughness: 0.85 });
  M.marmol = new THREE.MeshStandardMaterial({ color: 0xece4d4, roughness: 0.25 });
  M.marmolGris = new THREE.MeshStandardMaterial({ color: 0xc9bea8, roughness: 0.3 });
  M.madera = new THREE.MeshStandardMaterial({ map: mad.map, roughness: 0.55, color: 0xffffff });
  M.maderaOsc = new THREE.MeshStandardMaterial({ map: madO.map, roughness: 0.5 });
  M.oro = new THREE.MeshStandardMaterial({ color: 0xe0b45a, metalness: 1, roughness: 0.28 });
  M.oroMate = new THREE.MeshStandardMaterial({ color: 0xc89a48, metalness: 0.9, roughness: 0.45 });
  M.laton = new THREE.MeshStandardMaterial({ color: 0xd8b060, metalness: 1, roughness: 0.22 });
  M.lino = new THREE.MeshStandardMaterial({ map: lin.map, normalMap: lin.normalMap, roughness: 0.9, color: 0xffffff });
  M.cera = new THREE.MeshPhysicalMaterial({ color: 0xfbf6ea, roughness: 0.5, transmission: 0.0, sheen: 0.5, emissive: 0x3a2a10, emissiveIntensity: 0.25 });
  M.terciopelo = new THREE.MeshPhysicalMaterial({ map: TX.damasco('#5a0a14', '#7a1a24'), roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(0xc04050), sheenRoughness: 0.5 });
  M.frontal = new THREE.MeshPhysicalMaterial({ map: TX.damasco('#1f4a2a', '#3a7a46', false, 'frontal'), roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color(0xb0d890) });
  M.alfombra = new THREE.MeshPhysicalMaterial({ color: 0x7a1420, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xd04050) });
  M.hierro = new THREE.MeshStandardMaterial({ color: 0x1c1a18, metalness: 0.7, roughness: 0.5 });
  M.mosaico = new THREE.MeshStandardMaterial({ map: TX.mosaico(), metalness: 0.6, roughness: 0.35, color: 0xffffff });
  M.carne = new THREE.MeshPhysicalMaterial({ color: 0xe8c8a8, roughness: 0.45, sheen: 0.3, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  M.sombra = new THREE.MeshBasicMaterial({ color: 0x000000 });
  return M;
}

function caja(w, h, d, mat, x, y, z, sombra = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
  m.castShadow = sombra; m.receiveShadow = true; return m;
}
function torno(perfil, mat, seg = 32) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(p[0], p[1])), seg), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function arcoForma(w, hRecto, hArco) { // ventana gótica centrada en x=0, base en y=0
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(-r, hRecto); s.quadraticCurveTo(-r, hRecto + hArco * 0.6, 0, hRecto + hArco); s.quadraticCurveTo(r, hRecto + hArco * 0.6, r, hRecto); s.lineTo(r, 0); s.closePath();
  return s;
}

// Altura del suelo en cada punto (gradas del presbiterio)
export function alturaSuelo(X, Z) {
  if (Z < 0.1 && Math.abs(X) < 4.0) return 0.32;
  if (Z < 0.65 && Math.abs(X) < 4.6) return 0.16;
  return 0;
}

// Candelero de latón con vela
function candelero(alto) {
  const g = new THREE.Group();
  const p = [[0, 0], [0.11, 0], [0.11, 0.02], [0.06, 0.06], [0.03, 0.1], [0.025, alto * 0.4], [0.05, alto * 0.42], [0.025, alto * 0.45], [0.02, alto * 0.9], [0.07, alto * 0.95], [0.075, alto], [0, alto]];
  g.add(torno(p, M.laton, 24));
  const vela = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.55, 16), M.cera); vela.position.y = alto + 0.275; vela.castShadow = true; g.add(vela);
  return { g, puntaY: alto + 0.56 };
}

// Columna salomónica dorada
function salomonica(alto, r) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.7, alto, 16), M.oroMate); core.position.y = alto / 2; g.add(core);
  const pts = []; for (let i = 0; i <= 200; i++) { const t = i / 200, a = t * Math.PI * 2 * 6; pts.push(new THREE.Vector3(Math.cos(a) * r * 0.62, t * alto, Math.sin(a) * r * 0.62)); }
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, r * 0.42, 10), M.oro); tubo.castShadow = true; g.add(tubo);
  const cap = torno([[0, 0], [r * 1.3, 0], [r * 1.6, 0.12], [r * 1.9, 0.22], [r * 1.9, 0.3], [0, 0.3]], M.oro); cap.position.y = alto; g.add(cap);
  const bas = torno([[0, 0], [r * 1.7, 0], [r * 1.7, 0.12], [r * 1.2, 0.2], [0, 0.2]], M.oro); g.add(bas);
  return g;
}

// Crucifijo de tamaño natural (talla policromada)
function crucifijo() {
  const g = new THREE.Group(), mad = M.maderaOsc;
  g.add(caja(0.2, 3.4, 0.14, mad, 0, 1.7, 0)); g.add(caja(1.9, 0.18, 0.14, mad, 0, 2.75, 0));
  const titulo = caja(0.36, 0.16, 0.03, new THREE.MeshStandardMaterial({ color: 0xe8dcbc, roughness: 0.8 }), 0, 3.15, 0.08); g.add(titulo);
  const carne = M.carne, c = new THREE.Group(); c.position.set(0, 0, 0.13); g.add(c);
  // torso
  const torso = torno([[0, 0], [0.13, 0.02], [0.15, 0.12], [0.14, 0.26], [0.16, 0.42], [0.18, 0.5], [0.12, 0.56], [0, 0.57]], carne, 24);
  torso.scale.set(1, 1, 0.62); torso.position.y = 1.95; c.add(torso);
  // costillas sugeridas
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.13 - i * 0.005, 0.006, 6, 20, Math.PI), carne); r.position.set(0, 2.32 - i * 0.05, 0.02); r.rotation.set(0, 0, Math.PI); r.scale.z = 0.6; c.add(r); }
  // brazos en Y
  [-1, 1].forEach(s => {
    const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.14, 2.46, 0), new THREE.Vector3(s * 0.4, 2.62, 0), new THREE.Vector3(s * 0.72, 2.74, 0), new THREE.Vector3(s * 0.86, 2.78, 0)]);
    const b = new THREE.Mesh(new THREE.TubeGeometry(curva, 20, 0.045, 10), carne); b.castShadow = true; c.add(b);
    const mano = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), carne); mano.scale.set(1.4, 0.8, 0.5); mano.position.set(s * 0.9, 2.79, 0); c.add(mano);
    const clavo = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 6), M.hierro); clavo.rotation.x = Math.PI / 2; clavo.position.set(s * 0.88, 2.79, 0.04); c.add(clavo);
  });
  // piernas
  [-1, 1].forEach(s => {
    const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.07, 1.9, 0), new THREE.Vector3(s * 0.08, 1.55, 0.06), new THREE.Vector3(s * 0.03, 1.2, 0.02), new THREE.Vector3(s * 0.01, 0.95, 0.03)]);
    const p = new THREE.Mesh(new THREE.TubeGeometry(curva, 20, 0.062, 10), carne); p.castShadow = true; c.add(p);
  });
  const pies = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), carne); pies.scale.set(1.2, 0.6, 1.6); pies.position.set(0, 0.92, 0.05); c.add(pies);
  // paño de pureza
  const pano = torno([[0.16, 0.18], [0.175, 0.1], [0.18, 0.0], [0.15, -0.02]], M.lino, 24); pano.position.y = 1.82; pano.scale.z = 0.7; c.add(pano);
  const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), M.lino); nudo.position.set(0.16, 1.9, 0.03); nudo.scale.set(0.8, 1.6, 0.6); c.add(nudo);
  // cabeza inclinada con cabello, barba y corona de espinas
  const cab = new THREE.Group(); cab.position.set(0.04, 2.6, 0.04); cab.rotation.set(0.45, 0, -0.35); c.add(cab);
  const cr = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), carne); cr.scale.set(0.9, 1.15, 1); cab.add(cr);
  const pelo = new THREE.Mesh(new THREE.SphereGeometry(0.108, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0x2a180c, roughness: 0.8 }));
  pelo.scale.set(0.95, 1.15, 1.05); pelo.rotation.x = -0.3; cab.add(pelo);
  const melena = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.22, 16, 1, true, Math.PI * 0.55, Math.PI * 0.9), pelo.material); melena.position.y = -0.09; melena.rotation.y = Math.PI; cab.add(melena);
  const barba = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), pelo.material); barba.position.set(0, -0.04, 0.03); barba.scale.set(1, 1.2, 1); cab.add(barba);
  const corona = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 6, 24), new THREE.MeshStandardMaterial({ color: 0x4a3a1e, roughness: 0.9 })); corona.rotation.x = Math.PI / 2 - 0.2; corona.position.y = 0.06; cab.add(corona);
  c.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function vidrieraMesh(w, hR, hA, tono) {
  const g = new THREE.Group(), forma = arcoForma(w, hR, hA);
  const geo = new THREE.ShapeGeometry(forma, 24);
  // UV 0..1 en la caja de la forma
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / (hR + hA));
  const mat = new THREE.MeshBasicMaterial({ map: TX.vidriera(tono), color: new THREE.Color(1.15, 1.05, 1.0), toneMapped: true, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(geo, mat));
  // marco de piedra
  const marco = new THREE.Shape(); const ext = arcoForma(w + 0.5, hR, hA + 0.25); marco.setFromPoints(ext.getPoints(24)); marco.holes.push(new THREE.Path(forma.getPoints(24)));
  const mm = new THREE.Mesh(new THREE.ExtrudeGeometry(marco, { depth: 0.5, bevelEnabled: false, curveSegments: 24 }), M.piedraLisa); mm.position.z = -0.25; mm.receiveShadow = true; g.add(mm);
  const parteluz = caja(0.06, hR + hA * 0.5, 0.1, M.piedraLisa, 0, (hR + hA * 0.5) / 2, 0, false); g.add(parteluz);
  return g;
}

export function construirIglesia(escena) {
  materiales();
  const din = { velas: [], llamas: [], halos: [] };
  // suelo de mármol
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), M.suelo); suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, 0, 4); suelo.receiveShadow = true; escena.add(suelo);
  // alfombra del pasillo central
  const alf = caja(1.5, 0.012, 9.6, M.alfombra, 0, 0.006, 5.5, false); escena.add(alf);
  [-0.72, 0.72].forEach(x => escena.add(caja(0.05, 0.014, 9.6, M.oroMate, x, 0.007, 5.5, false)));

  // muros
  const pied = TX.piedra(); pied.map.repeat.set(5, 3); pied.normalMap.repeat.set(5, 3);
  const fondo = caja(22, 14, 0.6, M.piedra, 0, 7, -4.3); escena.add(fondo);
  const matLat = M.piedra.clone(); matLat.map = pied.map.clone(); matLat.map.repeat.set(6, 3); matLat.normalMap = pied.normalMap.clone(); matLat.normalMap.repeat.set(6, 3);
  [-1, 1].forEach(s => { const muro = caja(0.6, 14, 30, matLat, s * 10.3, 7, 10); escena.add(muro); });
  const techo = caja(22, 0.4, 30, M.piedraLisa, 0, 12.5, 10, false); escena.add(techo);
  // pilastras y arcos fajones
  [-8.2, 8.2].forEach(x => {
    const p = caja(1.1, 12, 0.9, M.piedraLisa, x, 6, -3.7); escena.add(p);
    escena.add(caja(1.4, 0.5, 1.1, M.piedraLisa, x, 0.25, -3.6)); escena.add(caja(1.4, 0.4, 1.1, M.piedraLisa, x, 8.2, -3.6));
  });
  [-10, 10].forEach(x => [-1.8, 4].forEach(z => {
    const p = caja(0.9, 12, 1.0, M.piedraLisa, x - Math.sign(x) * 0.25, 6, z); escena.add(p);
    escena.add(caja(1.2, 0.5, 1.3, M.piedraLisa, x - Math.sign(x) * 0.3, 0.25, z));
  }));

  // vidrieras: dos en el muro del fondo, una en cada muro lateral
  [[-5.9, 0], [5.9, 1]].forEach(([x, t]) => { const v = vidrieraMesh(1.5, 3.6, 1.4, t); v.position.set(x, 3.6, -3.98); escena.add(v); });
  [[-1, 1.2], [1, 1.2]].forEach(([s, z], k) => { const v = vidrieraMesh(1.7, 3.4, 1.5, k); v.position.set(s * 9.98, 3.8, z); v.rotation.y = -s * Math.PI / 2; escena.add(v); });

  // presbiterio: tarima y gradas de mármol
  const tarima = caja(8.0, 0.32, 4.1, M.marmolGris, 0, 0.16, -1.95); escena.add(tarima);
  const grada = caja(9.2, 0.16, 0.55, M.marmolGris, 0, 0.08, 0.375); escena.add(grada);
  escena.add(caja(8.0, 0.015, 0.03, M.marmol, 0, 0.32, 0.1, false)); escena.add(caja(9.2, 0.015, 0.03, M.marmol, 0, 0.16, 0.65, false));
  const alfP = caja(1.5, 0.01, 1.3, M.alfombra, 0, 0.325, -0.4, false); escena.add(alfP);
  const alfG = caja(1.5, 0.01, 0.55, M.alfombra, 0, 0.165, 0.375, false); escena.add(alfG);

  // altar mayor
  const ALT = new THREE.Group(); ALT.position.set(0, 0.32, -0.95); escena.add(ALT);
  ALT.add(caja(5.6, 1.0, 1.0, M.marmol, 0, 0.5, 0));
  ALT.add(caja(5.75, 0.07, 1.08, M.marmol, 0, 1.03, 0));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 0.78), M.frontal); front.position.set(0, 0.48, 0.505); ALT.add(front);
  // galón dorado del frontal
  [[0, 0.88, 4.95, 0.05], [0, 0.08, 4.95, 0.05], [-2.45, 0.48, 0.05, 0.84], [2.45, 0.48, 0.05, 0.84], [0, 0.48, 0.06, 0.5], [0, 0.56, 0.36, 0.06]].forEach(([x, y, w, h]) => ALT.add(caja(w, h, 0.02, M.oro, x, y, 0.51, false)));
  // mantel con encaje cayendo por delante
  const mantel = caja(5.8, 0.012, 1.12, M.lino, 0, 1.072, 0.0, false); ALT.add(mantel);
  const caida = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.2), new THREE.MeshStandardMaterial({ map: M.lino.map, alphaMap: TX.encaje(), transparent: true, alphaTest: 0.4, roughness: 0.9, side: THREE.DoubleSide }));
  caida.position.set(0, 0.97, 0.565); ALT.add(caida);
  // gradillas
  ALT.add(caja(4.8, 0.2, 0.4, M.marmol, 0, 1.17, -0.3)); ALT.add(caja(4.0, 0.2, 0.3, M.marmol, 0, 1.37, -0.35));
  // sagrario con conopeo
  const sag = new THREE.Group(); sag.position.set(0, 1.27, -0.2); ALT.add(sag);
  sag.add(caja(0.6, 0.62, 0.45, M.oro, 0, 0.31, 0));
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.oro); cup.position.y = 0.62; cup.scale.set(1, 0.6, 0.75); sag.add(cup);
  const cruzS = new THREE.Group(); cruzS.add(caja(0.025, 0.16, 0.025, M.oro, 0, 0.08, 0)); cruzS.add(caja(0.1, 0.025, 0.025, M.oro, 0, 0.11, 0)); cruzS.position.y = 0.8; sag.add(cruzS);
  const velo = torno([[0.1, 0.82], [0.2, 0.72], [0.34, 0.45], [0.4, 0.1], [0.42, 0.0]], new THREE.MeshPhysicalMaterial({ color: 0x2c6a3c, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(0x9ad08a), side: THREE.DoubleSide }), 40);
  velo.geometry.attributes.position.array.forEach(() => {}); velo.scale.set(1, 1, 0.75);
  // pliegues del conopeo (abierto por delante)
  const vp = velo.geometry.attributes.position; for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), z = vp.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), f = 1 + 0.06 * Math.sin(a * 12) * (1 - vp.getY(i)); vp.setXYZ(i, Math.cos(a) * r * f, vp.getY(i), Math.sin(a) * r * f); }
  vp.needsUpdate = true; velo.geometry.computeVertexNormals();
  sag.add(velo);
  sag.add(caja(0.24, 0.32, 0.02, M.laton, 0, 0.3, 0.32, false));
  sag.add(caja(0.02, 0.12, 0.01, M.oroMate, 0, 0.32, 0.335, false)); sag.add(caja(0.08, 0.02, 0.01, M.oroMate, 0, 0.34, 0.335, false));
  // candeleros sobre las gradillas
  [[-1.95, 1.27, 0.55], [-1.45, 1.47, 0.65], [-0.95, 1.47, 0.75], [0.95, 1.47, 0.75], [1.45, 1.47, 0.65], [1.95, 1.27, 0.55]].forEach(([x, y, a]) => {
    const c = candelero(a); c.g.position.set(x, y, -0.35); ALT.add(c.g);
    din.velas.push(new THREE.Vector3(x, y + c.puntaY + 0.32, -0.35 - 0.95));
  });
  // crucifijo del altar
  const crA = new THREE.Group(); crA.add(caja(0.04, 0.55, 0.03, M.oro, 0, 0.27, 0)); crA.add(caja(0.28, 0.04, 0.03, M.oro, 0, 0.4, 0));
  crA.add(torno([[0, 0], [0.09, 0], [0.04, 0.06], [0.02, 0.1], [0, 0.1]], M.oro)); crA.position.set(0, 2.1, -0.32); ALT.add(crA);
  // atril y misal
  const atril = new THREE.Group(); atril.add(caja(0.42, 0.03, 0.3, M.oroMate, 0, 0.08, 0)); atril.add(caja(0.36, 0.04, 0.26, new THREE.MeshStandardMaterial({ color: 0x6a1018, roughness: 0.6 }), 0, 0.11, 0));
  atril.rotation.x = -0.35; atril.position.set(1.4, 1.1, 0.15); ALT.add(atril);

  // retablo
  const RET = new THREE.Group(); RET.position.set(0, 0.32, -3.65); escena.add(RET);
  RET.add(caja(7.6, 1.3, 0.6, M.oroMate, 0, 0.65, 0));
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.0), M.terciopelo); panel.position.set(0, 4.3, -0.05); RET.add(panel);
  [-3.2, -2.45, 2.45, 3.2].forEach(x => { const c = salomonica(5.6, 0.16); c.position.set(x, 1.3, 0.12); RET.add(c); });
  RET.add(caja(7.8, 0.5, 0.8, M.oroMate, 0, 7.15, 0.1)); RET.add(caja(8.0, 0.14, 0.9, M.oro, 0, 7.45, 0.12));
  // frontón curvo
  const fr = new THREE.Shape(); fr.absarc(0, 0, 3.6, 0, Math.PI, false); fr.lineTo(-3.0, 0); fr.absarc(0, 0, 3.0, Math.PI, 0, true); fr.closePath();
  const fm = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, curveSegments: 40 }), M.oro); fm.scale.y = 0.42; fm.position.set(0, 7.5, -0.1); fm.castShadow = true; RET.add(fm);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 32), M.oro); disco.rotation.x = Math.PI / 2; disco.position.set(0, 8.25, 0.2); RET.add(disco);
  // nicho central con resplandor
  const nicho = new THREE.Mesh(new THREE.ShapeGeometry(arcoForma(3.4, 3.6, 1.6), 24), new THREE.MeshStandardMaterial({ color: 0x2a0a0c, roughness: 1 })); nicho.position.set(0, 1.55, -0.03); RET.add(nicho);
  const ma = new THREE.Shape(); ma.setFromPoints(arcoForma(3.7, 3.6, 1.75).getPoints(30)); ma.holes.push(new THREE.Path(arcoForma(3.4, 3.6, 1.6).getPoints(30)));
  const marco = new THREE.Mesh(new THREE.ExtrudeGeometry(ma, { depth: 0.15, bevelEnabled: false, curveSegments: 30 }), M.oro); marco.position.set(0, 1.55, -0.05); RET.add(marco);
  const rayos = new THREE.Group(); rayos.position.set(0, 4.35, 0.0); RET.add(rayos);
  for (let i = 0; i < 36; i++) { const r = caja(0.03, i % 2 ? 1.1 : 1.6, 0.02, M.oro, 0, 0, 0, false); const a = i / 36 * Math.PI * 2; r.position.set(Math.sin(a) * (0.95 + (i % 2 ? 0.55 : 0.8)), Math.cos(a) * (0.95 + (i % 2 ? 0.55 : 0.8)), 0); r.rotation.z = -a; rayos.add(r); }
  const cruc = crucifijo(); cruc.position.set(0, 1.5, 0.2); cruc.scale.setScalar(1.05); RET.add(cruc);
  // dos imágenes en las calles laterales
  [-2.82, 2.82].forEach((x, k) => {
    const pea = torno([[0, 0], [0.32, 0], [0.32, 0.25], [0.25, 0.3], [0, 0.3]], M.oro); pea.position.set(x, 1.3, 0.2); RET.add(pea);
    const fig = imagen(k); fig.position.set(x, 1.6, 0.2); RET.add(fig);
  });

  // mosaico dorado arriba, entre las pilastras
  const mos = new THREE.Mesh(new THREE.PlaneGeometry(14, 4), M.mosaico); mos.position.set(0, 10.4, -3.99); escena.add(mos);

  // lámpara del Santísimo
  const lam = new THREE.Group(); lam.position.set(-2.6, 3.3, -0.6); escena.add(lam);
  const cad = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 9, 4), M.laton); cad.position.y = 4.6; lam.add(cad);
  lam.add(torno([[0, -0.2], [0.06, -0.18], [0.13, -0.05], [0.14, 0.05], [0.1, 0.1], [0, 0.1]], M.laton));
  const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.25, 0.15) })); vaso.position.y = 0.15; lam.add(vaso);
  din.lampara = new THREE.Vector3(-2.6, 3.47, -0.6);

  // muebles
  din.sede = sede(); din.sede.position.set(-4.65, 0, -1.2); din.sede.rotation.y = Math.PI / 2 * 0.55; escena.add(din.sede);
  // el ambón mira al pueblo: el lector queda detrás, de cara a los fieles
  din.ambon = ambon(); din.ambon.position.set(5.75, 0, 1.15); din.ambon.rotation.y = -0.4; escena.add(din.ambon);
  din.credencia = mesa(2.6, 0.7, true); din.credencia.position.set(7.6, 0, 1.2); escena.add(din.credencia);
  din.sacristia = sacristia(escena);
  // puerta de la sacristía (muro izquierdo)

  // bancos
  [7.75, 9.8].forEach(z => [-1, 1].forEach(s => { const b = banco(8.6); b.position.set(s * 5.1, 0, z + 0.42); escena.add(b); }));
  return din;
}

function imagen(k) { // talla de la Virgen y de San Juan
  const g = new THREE.Group(), manto = new THREE.MeshPhysicalMaterial({ color: k ? 0x7a2a1a : 0x2a4a8a, roughness: 0.5, clearcoat: 0.4 }), tun = new THREE.MeshPhysicalMaterial({ color: k ? 0x2a5a3a : 0xc8a8a0, roughness: 0.5, clearcoat: 0.4 });
  const cuerpo = torno([[0, 0], [0.3, 0], [0.27, 0.5], [0.22, 1.0], [0.2, 1.25], [0.13, 1.4], [0, 1.42]], tun); g.add(cuerpo);
  const m = torno([[0.33, 0.02], [0.3, 0.6], [0.24, 1.15], [0.2, 1.45], [0.14, 1.62], [0.0, 1.7]], manto); m.scale.z = 0.85; g.add(m);
  const cab = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), M.carne); cab.position.y = 1.56; cab.scale.set(0.9, 1.1, 1); g.add(cab);
  const nimbo = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 6, 30), M.oro); nimbo.position.set(0, 1.62, -0.08); g.add(nimbo);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
function sede() {
  const g = new THREE.Group(), v = new THREE.MeshPhysicalMaterial({ color: 0x8a1626, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(0xe05060) });
  g.add(caja(0.72, 0.1, 0.65, M.maderaOsc, 0, 0.5, 0)); g.add(caja(0.66, 0.1, 0.6, v, 0, 0.58, 0));
  g.add(caja(0.66, 1.1, 0.08, v, 0, 1.15, 0.29)); g.add(caja(0.76, 0.08, 0.12, M.oroMate, 0, 1.74, 0.29));
  [[-0.33, -0.29], [0.33, -0.29], [-0.33, 0.29], [0.33, 0.29]].forEach(([x, z]) => g.add(caja(0.07, z > 0 ? 1.8 : 0.85, 0.07, M.maderaOsc, x, z > 0 ? 0.9 : 0.42, z)));
  [-0.36, 0.36].forEach(x => g.add(caja(0.06, 0.06, 0.62, M.maderaOsc, x, 0.82, 0)));
  return g;
}
function ambon() {
  const g = new THREE.Group();
  g.add(caja(0.8, 1.15, 0.6, M.madera, 0, 0.6, 0)); g.add(caja(0.9, 0.08, 0.7, M.maderaOsc, 0, 1.2, 0)); g.add(caja(0.9, 0.08, 0.7, M.maderaOsc, 0, 0.04, 0));
  const pano = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.7), M.frontal); pano.position.set(0, 0.82, 0.31); g.add(pano);
  g.add(caja(0.03, 0.34, 0.01, M.oro, 0, 0.86, 0.315, false)); g.add(caja(0.18, 0.03, 0.01, M.oro, 0, 0.94, 0.315, false));
  const libro = caja(0.5, 0.06, 0.36, new THREE.MeshStandardMaterial({ color: 0xf1e8d4, roughness: 0.8 }), 0, 1.3, 0); libro.rotation.x = 0.25; g.add(libro);
  return g;
}
function mesa(w, d, mantel) {
  const g = new THREE.Group();
  g.add(caja(w, 0.06, d, M.madera, 0, 0.92, 0));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(caja(0.07, 0.9, 0.07, M.maderaOsc, a * (w / 2 - 0.08), 0.45, b * (d / 2 - 0.08))));
  g.add(caja(w + 0.06, 0.012, d + 0.06, M.lino, 0, 0.956, 0, false));
  if (mantel) {
    // mantel blanco que cae hasta cerca del suelo por delante y por los lados, con encaje en el borde
    const alto = 0.8, lin = new THREE.MeshStandardMaterial({ map: M.lino.map, normalMap: M.lino.normalMap, color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
    const enc = new THREE.MeshStandardMaterial({ map: M.lino.map, alphaMap: TX.encaje(), transparent: true, alphaTest: 0.4, roughness: 0.9, side: THREE.DoubleSide });
    const pano = (ancho, x, z, ry) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto - 0.18, 24, 1), lin); const pp = p.geometry.attributes.position;
      for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 22) * 0.012 * (0.5 - pp.getY(i) / (alto - 0.18)));
      p.geometry.computeVertexNormals(); p.position.set(x, 0.96 - (alto - 0.18) / 2, z); p.rotation.y = ry; p.receiveShadow = true; g.add(p);
      const e = new THREE.Mesh(new THREE.PlaneGeometry(ancho, 0.24), enc); e.position.set(x, 0.96 - (alto - 0.18) - 0.09, z); e.rotation.y = ry; g.add(e);
    };
    pano(w + 0.06, 0, d / 2 + 0.035, 0); pano(d + 0.06, -w / 2 - 0.035, 0, Math.PI / 2); pano(d + 0.06, w / 2 + 0.035, 0, Math.PI / 2);
  } else {
    const caida = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.06, 0.24), new THREE.MeshStandardMaterial({ map: M.lino.map, alphaMap: TX.encaje(), transparent: true, alphaTest: 0.4, roughness: 0.9, side: THREE.DoubleSide }));
    caida.position.set(0, 0.84, d / 2 + 0.03); g.add(caida);
  }
  return g;
}

function rotulo(texto) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d');
  x.fillStyle = '#2a1a0c'; x.fillRect(0, 0, 512, 112); x.strokeStyle = '#d8b060'; x.lineWidth = 8; x.strokeRect(6, 6, 500, 100);
  x.fillStyle = '#f0d690'; x.font = '600 54px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Sacristía: sala aparte a la izquierda del presbiterio, con su puerta
export const SACRISTIA = { muro: -5.625, z0: 1.3, z1: 3.15 };
function sacristia(escena) {
  const g = new THREE.Group(); escena.add(g);
  const X = SACRISTIA.muro, H = 5.2, Zf = 6.7, Zb = -4.3;
  const matMuro = M.piedraLisa.clone(); matMuro.transparent = true; matMuro.opacity = 1;
  const muros = [];
  const m = (w, h, d, x, y, z) => { const b = caja(w, h, d, matMuro, x, y, z); g.add(b); muros.push(b); return b; };
  m(0.3, H, SACRISTIA.z0 - Zb, X, H / 2, (Zb + SACRISTIA.z0) / 2);
  m(0.3, H, Zf - SACRISTIA.z1, X, H / 2, (SACRISTIA.z1 + Zf) / 2);
  m(0.3, H - 2.55, SACRISTIA.z1 - SACRISTIA.z0, X, 2.55 + (H - 2.55) / 2, (SACRISTIA.z0 + SACRISTIA.z1) / 2);
  m(10.3 + X, H, 0.3, (X - 10.3) / 2, H / 2, Zf);
  const cornisa = caja(0.45, 0.2, Zf - Zb, M.piedraLisa, X, H + 0.1, (Zb + Zf) / 2); g.add(cornisa);
  // marco de piedra y puerta de nogal abierta hacia dentro
  [SACRISTIA.z0, SACRISTIA.z1].forEach(z => g.add(caja(0.42, 2.6, 0.16, M.piedraLisa, X, 1.3, z)));
  g.add(caja(0.42, 0.22, SACRISTIA.z1 - SACRISTIA.z0 + 0.3, M.piedraLisa, X, 2.62, (SACRISTIA.z0 + SACRISTIA.z1) / 2));
  const matPuerta = M.maderaOsc.clone(); matPuerta.transparent = true;
  const hoja = caja(0.07, 2.45, SACRISTIA.z1 - SACRISTIA.z0 - 0.1, matPuerta, 0, 1.23, -(SACRISTIA.z1 - SACRISTIA.z0) / 2 + 0.05);
  const bis = new THREE.Group(); bis.position.set(X - 0.1, 0, SACRISTIA.z1 - 0.05); bis.rotation.y = 1.25; bis.add(hoja); g.add(bis);
  [0.5, 2.0].forEach(y => bis.add(caja(0.08, 0.05, 0.5, M.hierro, 0.01, y, -0.3, false)));
  // rótulo
  const r = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.28), new THREE.MeshStandardMaterial({ map: rotulo('SACRISTÍA'), roughness: 0.6 }));
  r.position.set(X + 0.16, 3.05, (SACRISTIA.z0 + SACRISTIA.z1) / 2); r.rotation.y = Math.PI / 2; g.add(r);
  // cajonera para revestirse, con crucifijo encima
  const caj = new THREE.Group(); caj.position.set(-9.55, 0, 1.0); g.add(caj);
  caj.add(caja(0.8, 0.92, 2.3, M.madera, 0, 0.46, 0)); caj.add(caja(0.86, 0.05, 2.4, M.maderaOsc, 0, 0.945, 0));
  for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { caj.add(caja(0.02, 0.24, 1.05, M.maderaOsc, 0.41, 0.2 + k * 0.28, -0.55 + j * 1.1, false)); caj.add(caja(0.04, 0.03, 0.14, M.laton, 0.43, 0.2 + k * 0.28, -0.55 + j * 1.1, false)); }
  const lin = caja(0.7, 0.01, 2.1, M.lino, 0, 0.976, 0, false); caj.add(lin);
  const cas = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.75), new THREE.MeshPhysicalMaterial({ map: TX.damasco('#1e5a32', '#2f7a46', false, 'dob'), roughness: 0.6, sheen: 0.8 })); cas.position.set(0, 0.995, -0.55); caj.add(cas);
  caj.add(caja(0.36, 0.02, 0.36, M.lino, 0, 0.99, 0.6, false));
  const cr = new THREE.Group(); cr.add(caja(0.06, 0.9, 0.05, M.maderaOsc, 0, 0.45, 0)); cr.add(caja(0.5, 0.06, 0.05, M.maderaOsc, 0, 0.65, 0));
  const cuerpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.32, 4, 8), M.carne); cuerpo.position.set(0, 0.5, 0.04); cr.add(cuerpo);
  cr.position.set(-9.97, 1.7, 1.0); cr.rotation.y = Math.PI / 2; g.add(cr);
  // armario de ornamentos al fondo y reclinatorio
  const arm = caja(1.8, 2.4, 0.6, M.maderaOsc, -7.9, 1.2, -3.9); g.add(arm);
  [-0.45, 0.45].forEach(x => g.add(caja(0.8, 2.1, 0.02, M.madera, -7.9 + x, 1.2, -3.59, false)));
  const rec = new THREE.Group(); rec.add(caja(0.55, 0.12, 0.3, M.maderaOsc, 0, 0.06, 0.15)); rec.add(caja(0.55, 0.85, 0.06, M.maderaOsc, 0, 0.45, -0.12)); rec.add(caja(0.6, 0.06, 0.25, M.maderaOsc, 0, 0.9, -0.05));
  rec.position.set(-6.4, 0, -1.6); rec.rotation.y = -Math.PI / 2; g.add(rec);
  // luz cálida de la sacristía
  const luz = new THREE.PointLight(0xffd6a0, 9, 9, 2); luz.position.set(-7.8, 3.4, 1.6); g.add(luz);
  muros.push(hoja);
  return { grupo: g, muros, matMuro, matPuerta };
}
function puerta() {
  const g = new THREE.Group(), f = arcoForma(1.5, 2.2, 0.8);
  const hoja = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.08, bevelEnabled: false, curveSegments: 20 }), M.maderaOsc); hoja.receiveShadow = true; g.add(hoja);
  const ma = new THREE.Shape(); ma.setFromPoints(arcoForma(2.0, 2.2, 1.05).getPoints(24)); ma.holes.push(new THREE.Path(f.getPoints(24)));
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(ma, { depth: 0.2, bevelEnabled: false, curveSegments: 20 }), M.piedraLisa));
  g.add(caja(0.02, 3.0, 0.1, M.sombra, 0, 1.5, 0.05, false));
  [0.5, 1.6].forEach(y => [-0.55, 0.55].forEach(x => g.add(caja(0.42, 0.05, 0.03, M.hierro, x, y, 0.1, false))));
  [-0.1, 0.1].forEach(x => { const a = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16), M.laton); a.position.set(x, 1.1, 0.13); g.add(a); });
  const placa = caja(0.9, 0.2, 0.03, new THREE.MeshStandardMaterial({ color: 0x2a1a0c, roughness: 0.7 }), 0, 3.35, 0.12, false); g.add(placa);
  g.add(caja(0.92, 0.03, 0.035, M.oro, 0, 3.46, 0.12, false)); g.add(caja(0.92, 0.03, 0.035, M.oro, 0, 3.24, 0.12, false));
  return g;
}
function banco(largo) {
  const g = new THREE.Group();
  g.add(caja(largo, 0.06, 0.42, M.madera, 0, 0.45, 0));
  g.add(caja(largo, 0.36, 0.05, M.madera, 0, 0.68, 0.2)); g.add(caja(largo, 0.05, 0.09, M.maderaOsc, 0, 0.88, 0.21));
  g.add(caja(largo, 0.08, 0.16, M.maderaOsc, 0, 0.12, -0.42));
  [-1, 1].forEach(s => { const e = caja(0.07, 0.95, 0.62, M.maderaOsc, s * largo / 2, 0.475, 0.0); g.add(e); });
  return g;
}
