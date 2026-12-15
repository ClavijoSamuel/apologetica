// Motor 3D de «Servir la Misa». Lee el estado del juego (public/juego-misa.js) y lo pinta en WebGL.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as TX from './texturas.js';
import { construirIglesia, alturaSuelo, materiales, M } from './iglesia.js';
import { persona, objeto, cargarCabeza } from './personas.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Calidad gráfica: «baja» en móviles y equipos modestos, «alta» en ordenadores potentes.
// Se puede forzar con ?calidad=baja|media|alta. Si el juego va a tirones, baja sola (ver vigilarRitmo).
function elegirCalidad() {
  const pedida = (location.search.match(/[?&]calidad=(baja|media|alta)/) || [])[1];
  if (pedida) return pedida;
  const movil = window.matchMedia && window.matchMedia('(hover: none)').matches;
  const nucleos = navigator.hardwareConcurrency || 4, memoria = navigator.deviceMemory || 8;
  if (movil || nucleos <= 4 || memoria <= 4) return 'baja';
  return nucleos > 6 ? 'alta' : 'media';
}

// Une en una sola malla todas las piezas fijas de la iglesia que comparten material:
// cientos de cajas y molduras pasan a unas pocas decenas de llamadas de dibujo.
function fusionarFijos(escena, desde) {
  const grupos = new Map(), quitar = [];
  escena.updateMatrixWorld(true);
  escena.children.slice(desde).forEach(raiz => raiz.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || !o.visible) return;
    const g = o.geometry, attrs = Object.keys(g.attributes).sort().join(',');
    if (g.groups.length || g.morphAttributes.position) return;
    const k = o.material.uuid + '|' + o.castShadow + o.receiveShadow + '|' + attrs + '|' + !!g.index;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(o);
  }));
  let antes = 0, despues = 0;
  grupos.forEach(lista => {
    antes += lista.length;
    if (lista.length < 2) { despues++; return; }
    const geos = lista.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld));
    const g = mergeGeometries(geos, false); geos.forEach(x => x.dispose());
    if (!g) { despues += lista.length; return; }
    const m = new THREE.Mesh(g, lista[0].material); m.castShadow = lista[0].castShadow; m.receiveShadow = lista[0].receiveShadow;
    m.matrixAutoUpdate = false; escena.add(m); despues++;
    lista.forEach(o => quitar.push(o));
  });
  quitar.forEach(o => { o.removeFromParent(); o.geometry.dispose(); });
  return { antes, despues };
}

// Del plano del juego (960 × 540) al mundo (metros)
export function aX(x) { return (x - 480) / 48; }
export function aZ(y) { return y < 340 ? -0.2 + (y - 318) / 22 * 0.4 : 0.2 + (y - 340) / 110 * 5.6; }
const lerp = (a, b, t) => a + (b - a) * t;
function angulo(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

let R = null; // estado del motor
const BASE_MODELOS = '/apologetica/modelos/';

// Devuelve el control al navegador un momento (para que pinte la barra de carga y atienda clics y
// desplazamientos) antes de seguir con el siguiente trozo de trabajo. Si la pestaña está oculta,
// requestAnimationFrame no llega: el temporizador de reserva sigue adelante igualmente.
function ceder() {
  return new Promise(ok => {
    let hecho = false; const seguir = () => { if (!hecho) { hecho = true; setTimeout(ok, 0); } };
    requestAnimationFrame(seguir); setTimeout(seguir, 60);
  });
}

// Prepara la iglesia por etapas, cediendo el control entre una y otra. avisar(porcentaje, texto).
async function init(contenedor, avisar = () => {}) {
  if (R) { contenedor.prepend(R.renderer.domElement); resize(); return true; }
  let renderer;
  const CAL = elegirCalidad(), ALTA = CAL === 'alta', BAJA = CAL === 'baja';
  avisar(12, 'Encendiendo las luces');
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
  if (!renderer.getContext()) return false;
  // Comprobar errores de los sombreadores obliga a esperar a cada uno: solo en desarrollo
  renderer.debug.checkShaderErrors = !!import.meta.env.DEV;
  renderer.domElement.className = 'g-3d';
  renderer.setPixelRatio(Math.min(ALTA ? 1.5 : BAJA ? 1 : 1.25, window.devicePixelRatio || 1));
  // PCF en todas las calidades: three.js ya no tiene PCFSoft y, si se pide, lo cambia por PCF al
  // dibujar la primera sombra, lo que obligaba a recompilar todos los sombreadores ya preparados
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  contenedor.prepend(renderer.domElement);

  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x0c0807);
  escena.fog = new THREE.FogExp2(0x1a120c, 0.028);
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.22;

  const camara = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 80);
  camara.position.set(0, 4.4, 17.6); camara.lookAt(0, 1.8, 0);

  // Luz
  escena.add(new THREE.HemisphereLight(0xffe2c0, 0x2a1a10, 0.42));
  const sol = new THREE.DirectionalLight(0xffe6c8, 3.2); sol.position.set(-7, 11, -9); sol.target.position.set(0, 0, 3);
  sol.castShadow = true; sol.shadow.mapSize.set(ALTA ? 2048 : 1024, ALTA ? 2048 : 1024); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
  Object.assign(sol.shadow.camera, { left: -13, right: 13, top: 13, bottom: -8, near: 1, far: 40 });
  escena.add(sol, sol.target);
  const relleno = new THREE.DirectionalLight(0xffc896, 0.8); relleno.position.set(5, 7, 14); escena.add(relleno);
  const foco = new THREE.SpotLight(0xffd8a8, 260, 22, 0.42, 0.7, 2); foco.position.set(0, 10, 3.5); foco.target.position.set(0, 1.2, -1.5);
  foco.castShadow = !BAJA; foco.shadow.mapSize.set(1024, 1024); foco.shadow.bias = -0.0005; escena.add(foco, foco.target);
  const focoRet = new THREE.SpotLight(0xffc890, 60, 16, 0.5, 0.8, 2); focoRet.position.set(0, 9, 1); focoRet.target.position.set(0, 4.5, -3.6); escena.add(focoRet, focoRet.target);
  const luzVelas = new THREE.PointLight(0xff9a48, 7, 9, 2); luzVelas.position.set(0, 2.6, -1.0); escena.add(luzVelas);
  const luzLampara = new THREE.PointLight(0xff3020, 1.6, 4, 2); escena.add(luzLampara);
  const luzNave = new THREE.PointLight(0xffd0a0, 18, 18, 2); luzNave.position.set(0, 6, 7); escena.add(luzNave);

  cargarCabeza(BASE_MODELOS, BAJA);
  await ceder(); avisar(18, 'Tallando la piedra y el mármol');
  materiales();
  await ceder(); avisar(30, 'Levantando el altar y el retablo');
  const desde = escena.children.length;
  const din = construirIglesia(escena);
  await ceder(); avisar(38, 'Colocando los bancos');
  const fusion = fusionarFijos(escena, desde);
  await ceder(); avisar(44, 'Encendiendo las velas');
  luzLampara.position.copy(din.lampara);
  // reflejos: una foto de la iglesia en todas direcciones para el oro, el mármol y el suelo
  const reflejos = () => {
    try {
      // 256 también en calidad baja: con otro tamaño cambiaría la variante de todos los sombreadores
      const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
      const cc = new THREE.CubeCamera(0.1, 60, rt); cc.position.set(0, 1.6, 1.5); escena.add(cc); cc.update(renderer, escena); escena.remove(cc);
      escena.environment = pmrem.fromCubemap(rt.texture).texture; escena.environmentIntensity = 0.55; rt.dispose();
    } catch (e) {}
  };

  // Llamas y halos (sprites aditivos; el bloom hace el resto)
  const matLlama = new THREE.SpriteMaterial({ map: TX.llama(), color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const matHalo = new THREE.SpriteMaterial({ map: TX.destello(), color: 0xff9a40, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 });
  const llamas = din.velas.map(p => {
    const l = new THREE.Sprite(matLlama); l.position.copy(p).add(new THREE.Vector3(0, 0.03, 0)); l.scale.set(0.045, 0.1, 1); escena.add(l);
    const h = new THREE.Sprite(matHalo); h.position.copy(p).add(new THREE.Vector3(0, 0.03, 0)); h.scale.set(0.5, 0.5, 1); escena.add(h);
    return { l, h, f: Math.random() * 7 };
  });
  const haloLamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.destello(), color: 0xff3020, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  haloLamp.position.copy(din.lampara); haloLamp.scale.set(0.7, 0.7, 1); escena.add(haloLamp);

  // Haces de luz de las vidrieras y polvo en suspensión
  const matHaz = new THREE.MeshBasicMaterial({ map: TX.haz(), color: 0xffe0b0, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const haces = [];
  [[-5.9, 6.2, -3.9, 0.9, 0.35], [5.9, 6.2, -3.9, -0.9, 0.35]].forEach(([x, y, z, dx]) => {
    const g = new THREE.CylinderGeometry(0.6, 1.9, 9, 24, 1, true); g.translate(0, -4.5, 0);
    const m = new THREE.Mesh(g, matHaz); m.position.set(x, y, z);
    const dir = new THREE.Vector3(z < -3 ? dx * 0.25 : dx * 0.9, -1, z < -3 ? 0.9 : 0.25).normalize();
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); escena.add(m); haces.push(m);
  });
  const NP = BAJA ? 200 : 500, pp = new Float32Array(NP * 3), pv = [];
  for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - 0.5) * 18; pp[i * 3 + 1] = Math.random() * 8; pp[i * 3 + 2] = -3.5 + Math.random() * 9; pv.push(Math.random()); }
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const polvo = new THREE.Points(gp, new THREE.PointsMaterial({ map: TX.destello(), size: 0.035, color: 0xffe8c8, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  escena.add(polvo);

  // Indicador de destino: un círculo de luz en el suelo
  const anillo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 48), new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  anillo.rotation.x = -Math.PI / 2; escena.add(anillo);
  const disco = new THREE.Mesh(new THREE.CircleGeometry(0.7, 48), new THREE.MeshBasicMaterial({ map: TX.destello(), color: 0xffc060, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  disco.rotation.x = -Math.PI / 2; escena.add(disco);

  // Objetos fijos en su sitio
  const fijos = {
    campanilla: objeto('campanilla'), cingulo: objeto('cingulo'), vinajeras: objeto('vinajeras'), aguamanil: objeto('aguamanil'), bandeja: objeto('bandeja')
  };
  fijos.campanilla.position.set(-3.5, 0.32, -0.15);
  fijos.cingulo.position.set(-9.45, 0.99, 1.55); fijos.cingulo.rotation.set(Math.PI / 2, 0, 0.2);
  fijos.vinajeras.position.set(7.0, 0.965, 1.25); fijos.aguamanil.position.set(7.6, 0.965, 1.2); fijos.bandeja.position.set(8.25, 0.965, 1.2);
  Object.values(fijos).forEach(o => escena.add(o));
  // reclinatorio de la comunión, ante el presbiterio (los fieles comulgan de rodillas)
  const reclinatorio = new THREE.Group(), tabla = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; reclinatorio.add(b); };
  tabla(0.95, 0.06, 0.75, M.maderaOsc, 0, 0.03, 1.8); tabla(0.9, 0.06, 0.7, M.alfombra, 0, 0.09, 1.8);
  [-0.43, 0.43].forEach(x => tabla(0.06, 0.72, 0.06, M.maderaOsc, x, 0.36, 1.3));
  tabla(1.0, 0.05, 0.2, M.maderaOsc, 0, 0.74, 1.3); tabla(0.86, 0.5, 0.025, M.madera, 0, 0.36, 1.3); tabla(0.95, 0.04, 0.05, M.maderaOsc, 0, 0.06, 1.42);
  escena.add(reclinatorio);

  // Personajes
  await ceder(); avisar(50, 'Llamando al sacerdote y al monaguillo');
  const mon = persona('monaguillo', { piel: 0, pelo: 0x2e1c10 });
  const sac = persona('sacerdote', { piel: 1, pelo: 0x9a948c, estilo: 'calvo', alto: 1.04 });
  escena.add(mon.raiz, sac.raiz);
  sac.elev = new THREE.Group(); sac.sup.add(sac.elev); sac.elev.position.set(0, 1.2, -0.16);
  sac.hostia = objeto('hostia'); sac.caliz = objeto('caliz'); sac.caliz.position.y = -0.12; sac.elev.add(sac.hostia, sac.caliz);
  const haloElev = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.destello(), color: 0xfff0c0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  haloElev.scale.set(0.45, 0.45, 1); sac.elev.add(haloElev); sac.haloElev = haloElev;

  // Posproceso (resplandor y oclusión ambiental): solo en calidad media y alta
  let composer = null, bloom = null, ao = null;
  if (!BAJA) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(escena, camara));
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 288), 0.3, 0.4, 0.92);
    if (ALTA) { ao = new GTAOPass(escena, camara, 800, 450); ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = 1.0; ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 1.0, scale: 1.2 });
      // que las llamas, halos, haces y polvo (sin profundidad) no proyecten sombra de oclusión: dejaban cuadros negros
      ao._overrideVisibility = function () { const cache = this._visibilityCache; this.scene.traverse(o => { if (o.visible && (o.isPoints || o.isLine || o.isSprite || (o.material && !Array.isArray(o.material) && o.material.depthWrite === false))) { o.visible = false; cache.push(o); } }); };
      composer.addPass(ao); }
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  R = { calidad: CAL, brillo: composer ? 1 : 1.7, // sin resplandor (bloom), halos algo más vivos
     fusion, reflejos, reclinatorio, din, renderer, escena, camara, composer, bloom, ao, contenedor, sol, foco, luzVelas, luzLampara, haloLamp, llamas, polvo, pv, anillo, disco, fijos, mon, sac, fieles: [], npc: new Map(), ultimo: 0, camX: 0, ritmo: { n: 0, suma: 0, desde: 0 } };
  resize();
  return true;
}

// Prepara todo detrás de la pantalla de carga, para que al empezar no haya ningún parón:
// iglesia por etapas, cabezas escaneadas, los fieles de la partida (ST), sombreadores compilados
// en paralelo sin bloquear, reflejos y una primera imagen de prueba (que compila sombras y efectos).
// avisar(porcentaje, texto) va informando del avance. Devuelve una promesa que resuelve true/false.
async function initAsync(contenedor, ST, avisar = () => {}) {
  const nuevo = !R;
  let ok = false;
  try { ok = await init(contenedor, avisar); } catch (e) { console.error(e); R = null; ok = false; }
  if (!ok) return false;
  if (!nuevo) { if (ST && R.st !== ST) await fielesIniciar(ST, true); return true; }
  avisar(58, 'Esperando los rostros de los personajes');
  // si la red va muy lenta, no esperar más de 12 s: las cabezas se pondrán cuando lleguen
  await Promise.race([cargarCabeza(BASE_MODELOS, R.calidad === 'baja'), new Promise(ok2 => setTimeout(ok2, 12000))]);
  await ceder(); avisar(66, 'Sentando a los fieles en los bancos');
  if (ST) await fielesIniciar(ST, true, (k, n) => avisar(66 + Math.round(14 * k / n), 'Sentando a los fieles en los bancos'));
  await ceder(); avisar(82, 'Preparando los materiales');
  await compilar();
  await ceder(); avisar(90, 'Reflejos del oro y del mármol');
  R.reflejos();
  await ceder(); avisar(95, 'Últimos retoques');
  // primera imagen fuera de la vista: sube texturas y compila sombras y posproceso ahora, no al jugar
  if (R.composer) R.composer.render(); else R.renderer.render(R.escena, R.camara);
  await ceder(); avisar(100, 'Listo');
  return true;
}

// Compila los sombreadores de toda la escena en paralelo y sin bloquear (si el navegador lo permite).
// Ojo: three.js usa variantes distintas para dibujar en pantalla y para dibujar en una textura (sin
// tono ni conversión de color). Los reflejos y el posproceso dibujan en textura; solo la calidad baja
// (sin posproceso) dibuja directamente en pantalla. Se compila exactamente lo que se va a usar.
async function compilar() {
  const { renderer, escena, camara, composer } = R;
  const tareas = [];
  try {
    if (!composer) tareas.push(renderer.compileAsync(escena, camara));
    const rt = composer ? composer.readBuffer : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    renderer.setRenderTarget(rt);
    tareas.push(renderer.compileAsync(escena, camara));
  } catch (e) {}
  renderer.setRenderTarget(null);
  await Promise.all(tareas).catch(() => {});
}

// Si los primeros segundos van a menos de ~24 imágenes por segundo, quita efectos poco a poco.
function vigilarRitmo(dt) {
  const r = R.ritmo;
  if (r.hecho || dt <= 0 || dt > 1000) return; // > 1 s: pestaña oculta o pausa, no cuenta
  if (++r.desde < 30) return; // dejar que se asiente
  r.n++; r.suma += dt;
  if (r.n < 90) return;
  const media = r.suma / r.n; r.n = 0; r.suma = 0;
  if (media < 42) { r.hecho = true; return; }
  if (R.ao) { R.ao.enabled = false; R.ao = null; return; }
  if (R.composer) { R.composer = null; R.brillo = 1.7; return; }
  if (R.foco.castShadow) { R.foco.castShadow = false; return; }
  const pr = R.renderer.getPixelRatio();
  if (pr > 0.75) { R.renderer.setPixelRatio(Math.max(0.75, pr - 0.25)); resize(); return; }
  r.hecho = true;
}

function resize() {
  if (!R) return;
  const r = R.contenedor.getBoundingClientRect(), w = Math.max(320, Math.round(r.width)), h = Math.round(w * 9 / 16);
  R.renderer.setSize(w, h, false); if (R.composer) R.composer.setSize(w, h);
  R.camara.aspect = w / h; R.camara.updateProjectionMatrix();
}

function ponerObjeto(P, nombre) {
  if (P.objNombre === nombre) return;
  P.objNombre = nombre; P.objeto.clear();
  if (nombre) { const o = objeto(nombre); if (nombre === 'cingulo') o.position.y = 0.05; P.objeto.add(o); }
}

function colorHex(c) { return new THREE.Color(c).getHex(); }
// Pone a los fieles de la partida en los bancos. Si ya estaban (otra partida, misma gente), se
// reaprovechan: así «Servir otra vez» y el comienzo tras la pantalla de carga no rehacen nada.
// Con despacio = true cede el control entre persona y persona (para la pantalla de carga).
async function fielesIniciar(ST, despacio = false, avance = null) {
  R.st = ST;
  const viejos = R.fieles; R.fieles = [];
  for (let i = 0; i < ST.fieles.length; i++) {
    const q = ST.fieles[i], firma = [q.c, q.pelo, q.piel, q.sexo, q.mantilla, i % 3].join('|');
    let P = viejos[i] && viejos[i].firma === firma ? viejos[i].P : null;
    if (!P) {
      if (viejos[i]) R.escena.remove(viejos[i].P.raiz);
      P = crearFiel(q, i);
      if (despacio) { if (avance) avance(i + 1, ST.fieles.length); await ceder(); }
    }
    let fx = aX(q.x); if (Math.abs(fx) < 1.15) fx = fx < 0 ? -1.15 : 1.15; q.X3 = fx;
    P.raiz.position.set(fx, 0, (q.fila ? 9.8 : 7.75) + 0.42);
    R.fieles.push({ q, P, firma });
  }
  viejos.slice(ST.fieles.length).forEach(f => R.escena.remove(f.P.raiz));
}
function crearFiel(q, i) {
  const P = persona('fiel', { color: colorHex(q.c), pelo: colorHex(q.pelo), piel: q.piel || 0, estilo: q.sexo === 1 ? 'largo' : (q.sexo === 2 && q.pelo === '#9a9a9a') ? 'calvo' : null, mantilla: q.mantilla ? colorHex(q.mantilla) : null, falda: q.sexo === 1, alto: q.sexo === 1 ? 0.95 : 1.0 + (i % 3) * 0.02 });
  // en calidad baja los fieles no proyectan sombra: ahorra cientos de dibujos por imagen
  if (R.calidad === 'baja') { P.cabeza.userData.sinSombra = true; P.raiz.traverse(o => { o.castShadow = false; }); }
  R.escena.add(P.raiz);
  return P;
}

// Animación genérica: andar, brazos colgando
function animar(P, mov, dt, t) {
  P.fase += mov ? dt * 0.0085 : 0;
  const s = mov ? Math.sin(P.fase) : 0, b = mov ? Math.abs(Math.sin(P.fase)) : 0;
  P.cuerpo.position.y = lerp(P.cuerpo.position.y, (P.bajar || 0) + b * 0.025, 0.35);
  P.piernas.forEach((p, i) => { if (p.isGroup) p.rotation.x = (i ? -s : s) * 0.45; });
  if (!P.pose) { P.bL.rotation.x = lerp(P.bL.rotation.x, -s * 0.35, 0.3); P.bL.rotation.z = lerp(P.bL.rotation.z, -0.08, 0.3); }
  P.sup.rotation.z = s * 0.02; P.cuerpo.rotation.y = s * 0.04;
  // respiración
  P.sup.scale.y = 1 + Math.sin(t / 900 + P.fase) * 0.004;
}

function frame(ST, PASOS, ZONAS, t, info) {
  if (!R) return;
  const dtReal = t - (R.ultimo || t), dt = Math.min(50, dtReal); R.ultimo = t;
  vigilarRitmo(dtReal);
  if (R.st !== ST) { fielesIniciar(ST); R.npc.forEach(n => R.escena.remove(n.P.raiz)); R.npc.clear(); }

  // ---- monaguillo ----
  const q = ST.p, mon = R.mon, mx = aX(q.x), mz = aZ(q.y);
  const dxm = mx - mon.raiz.position.x, dzm = mz - mon.raiz.position.z;
  mon.raiz.position.set(mx, alturaSuelo(mx, mz), mz);
  if (q.mov && Math.hypot(dxm, dzm) > 1e-4) mon.yawObj = Math.atan2(-dxm, -dzm);
  else if (!q.mov && q.yawFijo != null) mon.yawObj = q.yawFijo;
  else if (!q.mov) mon.yawObj = q.dir === 'front' ? Math.PI : (mon.yawObj !== undefined && Math.abs(mon.yawObj) > 0.01 && q.lock <= 0 && !q.kneel && !q.bow ? mon.yawObj * 0.9 : 0);
  mon.raiz.rotation.y = angulo(mon.raiz.rotation.y, mon.yawObj || 0, 0.18);
  mon.calle.visible = !q.traje; mon.sotana.visible = mon.roquete.visible = mon.encaje.visible = q.traje; mon.zapatos.forEach(z => { z.visible = q.traje; });
  mon.mangasBlancas.forEach(m => { m.material = q.traje ? m.userData.blanca : mon.mangaCalle; });
  // gesto en curso (genuflexión, coger, ofrecer, verter, dejar): 0 → 1 → 0
  const A = q.anim, at = A && A.tipo, ak = A ? Math.sin(Math.min(1, A.t / A.dur) * Math.PI) : 0, genu = at === 'genu' ? Math.min(1, ak * 1.7) : 0;
  mon.bajar = q.kneel ? -0.4 : -0.3 * genu;
  const bow = q.bow > 0 ? Math.sin(Math.min(1, q.bow / 400) * Math.PI) : 0;
  const alcanzar = at === 'coger' || at === 'dejar' ? ak : 0;
  mon.sup.rotation.x = lerp(mon.sup.rotation.x, -bow * 0.75 - alcanzar * 0.38, 0.3);
  ponerObjeto(mon, q.item);
  animar(mon, q.mov, dt, t);
  if (genu > 0) { mon.piernas.forEach((p, i) => { if (p.isGroup) p.rotation.x = (i ? -0.9 : 0.6) * genu; }); mon.cabeza.rotation.x = lerp(mon.cabeza.rotation.x, -0.3 * genu, 0.3); } else if (mon.cabeza.rotation.x) mon.cabeza.rotation.x = lerp(mon.cabeza.rotation.x, 0, 0.3);
  // brazos: llevar, tender la bandeja, ofrecer, verter
  const llevar = !!q.item, sostener = q.item === 'bandeja' && ST.i === 15 && !q.mov && q.yawFijo != null;
  let brR = q.mov ? Math.sin(mon.fase) * 0.35 : 0, brL = null, zR = 0.08, zL = null, verterK = 0;
  if (llevar) { brR = 0.9; zR = -0.15; }
  if (sostener || q.tend > 0) { brR = 1.35; zR = -0.25; }
  if (at === 'coger' || at === 'dejar') { brR = 0.5 + 0.8 * ak; zR = -0.1; }
  if (at === 'ofrecer') { brR = 0.9 + 0.55 * ak; brL = 0.3 + 0.9 * ak; zR = -0.25; zL = 0.25; }
  if (at === 'verter') { brR = 1.25; brL = 1.1; zR = -0.3; zL = 0.3; verterK = ak; }
  if (genu > 0 || (q.kneel && !llevar)) { brR = brL = 0.65; zR = -0.38; zL = 0.38; }
  mon.bR.rotation.x = lerp(mon.bR.rotation.x, brR, 0.25); mon.bR.rotation.z = lerp(mon.bR.rotation.z, zR, 0.25);
  if (brL !== null) { mon.bL.rotation.x = lerp(mon.bL.rotation.x, brL, 0.25); mon.bL.rotation.z = lerp(mon.bL.rotation.z, zL, 0.25); }
  mon.objeto.rotation.set(-mon.bR.rotation.x, 0, q.ring > 0 ? Math.sin(q.ring / 28) * 0.6 : -verterK * 1.1);

  // ---- sacerdote ----
  const s = ST.s, sac = R.sac, sx = aX(s.x), sz = aZ(s.y);
  const dxs = sx - sac.raiz.position.x, dzs = sz - sac.raiz.position.z;
  sac.raiz.position.set(sx, alturaSuelo(sx, sz), sz);
  if (s.mov && Math.hypot(dxs, dzs) > 1e-4) sac.yawObj = Math.atan2(-dxs, -dzs);
  else if (!s.mov) sac.yawObj = s.x > 700 && Math.abs(s.y - 346) < 12 ? Math.PI - 0.4 : s.mira === 'pueblo' ? Math.PI : s.mira === 'derecha' ? -Math.PI / 2 : (s.vestido ? 0 : Math.PI * 0.5);
  sac.raiz.rotation.y = angulo(sac.raiz.rotation.y, sac.yawObj || 0, 0.12);
  sac.casulla.visible = s.vestido;
  sac.pose = s.pose !== 'normal' ? s.pose : null;
  const sg = s.genu ? Math.min(1, Math.sin(Math.min(1, s.genu.t / s.genu.dur) * Math.PI) * 1.7) : 0;
  sac.bajar = -0.3 * sg;
  animar(sac, s.mov, dt, t);
  if (sg > 0) sac.piernas.forEach((p, i) => { if (p.isGroup) p.rotation.x = (i ? -0.9 : 0.6) * sg; });
  const P = s.pose, k = 0.15;
  const incl = P === 'cabeza' ? -0.28 : P === 'inclina' ? -0.75 : 0;
  sac.sup.rotation.x = lerp(sac.sup.rotation.x, incl, 0.12);
  sac.cabeza.rotation.x = lerp(sac.cabeza.rotation.x, P === 'cabeza' ? -0.45 : 0, 0.12);
  ponerObjeto(sac, P === 'comulga' ? 'hostia' : null);
  if (!sac.copon) { sac.copon = objeto('caliz'); sac.copon.scale.setScalar(1.1); sac.bL.userData.mano.add(sac.copon); sac.copon.position.set(0, 0.02, -0.04); }
  sac.copon.visible = P === 'comulga';
  if (P === 'bendice') { const c = Math.sin(t / 380); sac.bR.rotation.x = lerp(sac.bR.rotation.x, 2.1 + c * 0.25, k); sac.bR.rotation.z = lerp(sac.bR.rotation.z, Math.cos(t / 380) * 0.3, k); sac.bL.rotation.x = lerp(sac.bL.rotation.x, 0.9, k); sac.bL.rotation.z = lerp(sac.bL.rotation.z, 0.3, k); }
  else if (P === 'comulga') { const da = ST.npc.some(n => n.est === 'recibe'); sac.bL.rotation.x = lerp(sac.bL.rotation.x, 1.1, k); sac.bL.rotation.z = lerp(sac.bL.rotation.z, 0.25, k); sac.bR.rotation.x = lerp(sac.bR.rotation.x, da ? 1.55 : 1.3, k); sac.bR.rotation.z = lerp(sac.bR.rotation.z, -0.2, k); sac.sup.rotation.x = lerp(sac.sup.rotation.x, da ? -0.22 : 0, k); }
  else if (P === 'recibe') { sac.bL.rotation.x = lerp(sac.bL.rotation.x, 1.0, k); sac.bR.rotation.x = lerp(sac.bR.rotation.x, 1.0, k); sac.bL.rotation.z = lerp(sac.bL.rotation.z, 0.3, k); sac.bR.rotation.z = lerp(sac.bR.rotation.z, -0.3, k); }
  else if (P === 'lavabo') { sac.bL.rotation.x = lerp(sac.bL.rotation.x, 1.15, k); sac.bR.rotation.x = lerp(sac.bR.rotation.x, 1.15, k); sac.bL.rotation.z = lerp(sac.bL.rotation.z, 0.42, k); sac.bR.rotation.z = lerp(sac.bR.rotation.z, -0.42, k); sac.sup.rotation.x = lerp(sac.sup.rotation.x, -0.15, k); }
  else if (sg > 0) { sac.bL.rotation.x = lerp(sac.bL.rotation.x, 0.65, k); sac.bR.rotation.x = lerp(sac.bR.rotation.x, 0.65, k); sac.bL.rotation.z = lerp(sac.bL.rotation.z, 0.38, k); sac.bR.rotation.z = lerp(sac.bR.rotation.z, -0.38, k); }
  else if (P === 'manos') { sac.bL.rotation.x = lerp(sac.bL.rotation.x, 1.25, k); sac.bR.rotation.x = lerp(sac.bR.rotation.x, 1.25, k); sac.bL.rotation.z = lerp(sac.bL.rotation.z, -0.2, k); sac.bR.rotation.z = lerp(sac.bR.rotation.z, 0.2, k); }
  else if (P === 'hostia' || P === 'caliz') { sac.bL.rotation.x = lerp(sac.bL.rotation.x, 2.7, k); sac.bR.rotation.x = lerp(sac.bR.rotation.x, 2.7, k); sac.bL.rotation.z = lerp(sac.bL.rotation.z, 0.18, k); sac.bR.rotation.z = lerp(sac.bR.rotation.z, -0.18, k); }
  else { sac.bR.rotation.x = lerp(sac.bR.rotation.x, s.mov ? Math.sin(sac.fase) * 0.3 : 0.35, k); sac.bL.rotation.x = lerp(sac.bL.rotation.x, s.mov ? -Math.sin(sac.fase) * 0.3 : 0.35, k); sac.bR.rotation.z = lerp(sac.bR.rotation.z, 0.08, k); }
  const elevando = P === 'hostia' || P === 'caliz';
  sac.hostia.visible = P === 'hostia'; sac.caliz.visible = P === 'caliz';
  sac.elev.position.y = lerp(sac.elev.position.y, elevando ? 1.28 : 0.6, 0.1);
  sac.haloElev.material.opacity = lerp(sac.haloElev.material.opacity, elevando ? 0.35 + Math.sin(t / 200) * 0.06 : 0, 0.08);

  // ---- fieles en los bancos ----
  R.fieles.forEach(({ q: f, P: F }) => {
    const h = f.h;
    F.bajar = h >= 0 ? -0.47 * (1 - h) : -0.47 - (-h / 0.15) * 0.08;
    F.cuerpo.position.y = lerp(F.cuerpo.position.y, F.bajar, 0.2);
    F.raiz.position.z = (f.fila ? 9.8 : 7.75) + 0.42 - (h < 0 ? 0.32 * (-h / 0.15) : 0);
    F.sup.rotation.x = h < 0 ? -0.12 : 0;
    F.piernas.forEach(p => { if (p.isGroup) p.rotation.x = h < 0.5 ? (1 - Math.max(0, h) * 2) * 1.45 : 0; });
    if (h < 0) { F.bL.rotation.x = 0.9; F.bR.rotation.x = 0.9; F.bL.rotation.z = 0.3; F.bR.rotation.z = -0.3; } else { F.bL.rotation.x = F.bR.rotation.x = 0.0; F.bL.rotation.z = -0.08; F.bR.rotation.z = 0.08; }
  });

  // ---- fieles que van a comulgar ----
  const vivos = new Set();
  ST.npc.forEach(n => {
    vivos.add(n);
    let e = R.npc.get(n);
    if (!e) { const F = persona('fiel', { color: colorHex(n.c), pelo: colorHex(n.pelo), piel: n.piel || 1 }); R.escena.add(F.raiz); e = { P: F, x: aX(n.x), z: aZ(n.y) }; F.raiz.position.set(e.x, 0, e.z); R.npc.set(n, e); }
    const F = e.P, nx = aX(n.x), nz = aZ(n.y), dx = nx - F.raiz.position.x, dz = nz - F.raiz.position.z, mov = n.est === 'va' || n.est === 'vuelve';
    F.raiz.position.set(nx, 0, nz);
    if (mov && Math.hypot(dx, dz) > 1e-4) F.yawObj = Math.atan2(-dx, -dz); else if (!mov) F.yawObj = 0;
    F.raiz.rotation.y = angulo(F.raiz.rotation.y, F.yawObj || 0, 0.15);
    // de rodillas en el reclinatorio, con las manos juntas; al recibir, la cabeza un poco alzada
    const rec = n.est === 'espera' || n.est === 'recibe';
    F.bajar = rec ? -0.46 : 0;
    animar(F, mov, dt, t);
    if (rec) F.piernas.forEach(p => { if (p.isGroup) p.rotation.x = -1.4; });
    F.cabeza.rotation.x = lerp(F.cabeza.rotation.x, n.est === 'recibe' ? 0.22 : 0, 0.15);
    F.bR.rotation.x = lerp(F.bR.rotation.x, rec ? 0.75 : (mov ? Math.sin(F.fase) * 0.35 : 0), 0.2); F.bL.rotation.x = lerp(F.bL.rotation.x, rec ? 0.75 : (mov ? -Math.sin(F.fase) * 0.35 : 0), 0.2);
    F.bR.rotation.z = lerp(F.bR.rotation.z, rec ? -0.4 : 0.08, 0.2); F.bL.rotation.z = lerp(F.bL.rotation.z, rec ? 0.4 : -0.08, 0.2);
    F.raiz.visible = n.est !== 'fuera';
  });
  R.npc.forEach((e, n) => { if (!vivos.has(n)) { R.escena.remove(e.P.raiz); R.npc.delete(n); } });

  // ---- objetos en su sitio ----
  const i = ST.i, f = R.fijos;
  f.campanilla.visible = !(i > 12 || q.item === 'campanilla');
  f.cingulo.visible = i <= 2;
  f.vinajeras.visible = i <= 8 && q.item !== 'vinajeras';
  f.aguamanil.visible = i <= 10 && q.item !== 'aguamanil';
  f.bandeja.visible = (i <= 14 || i > 16 || (i === 16 && !q.item)) && q.item !== 'bandeja';
  R.reclinatorio.visible = i >= 14 && i <= 16;

  // ---- indicador de destino ----
  const p = PASOS[i];
  let z = null;
  if (p && info && !info.ver && p.tipo !== 'ritmo' && p.zona) {
    if (p.zona === 'sacerdote') z = [sx, sz]; else if (ZONAS[p.zona]) { const Z = ZONAS[p.zona]; z = [aX((Z.x0 + Z.x1) / 2), aZ((Z.y0 + Z.y1) / 2)]; }
  }
  R.anillo.visible = R.disco.visible = !!z;
  if (z) {
    const hY = alturaSuelo(z[0], z[1]) + 0.03, pul = 0.75 + Math.sin(t / 260) * 0.25;
    R.anillo.position.set(z[0], hY, z[1]); R.disco.position.set(z[0], hY - 0.002, z[1]);
    R.anillo.scale.setScalar(0.9 + pul * 0.15); R.anillo.material.opacity = 0.35 + pul * 0.35; R.disco.material.opacity = 0.18 + pul * 0.2;
  }

  // ---- luces vivas ----
  R.llamas.forEach((L, k2) => {
    const fl = 1 + Math.sin(t / 85 + L.f) * 0.1 + Math.sin(t / 31 + L.f * 2) * 0.06;
    L.l.scale.set(0.045 * (2 - fl), 0.1 * fl, 1); L.h.material.opacity = 0.45 * fl * R.brillo;
  });
  R.luzVelas.intensity = 7 * (1 + Math.sin(t / 90) * 0.05 + Math.sin(t / 37) * 0.04);
  const pulso = 0.85 + Math.sin(t / 420) * 0.1 + Math.sin(t / 97) * 0.05;
  R.luzLampara.intensity = 1.6 * pulso; R.haloLamp.material.opacity = 0.7 * pulso * R.brillo;
  const pa = R.polvo.geometry.attributes.position;
  for (let k3 = 0; k3 < pa.count; k3++) {
    let y = pa.getY(k3) - dt * 0.00006 * (0.4 + R.pv[k3]); if (y < 0) y = 8;
    pa.setY(k3, y); pa.setX(k3, pa.getX(k3) + Math.sin(t / 2000 + k3) * 0.0004);
  }
  pa.needsUpdate = true;

  // ---- cámara: sigue suavemente al monaguillo ----
  const objX = Math.max(-6.6, Math.min(4.6, mx * 0.8)), objZ = Math.max(0, Math.min(5.5, mz));
  R.camX = lerp(R.camX, objX, R.camIni ? 0.04 : 1); R.camZ = lerp(R.camZ || objZ, objZ, R.camIni ? 0.03 : 1); R.camIni = true;
  if (R.debugCam) { R.camara.position.set(...R.debugCam[0]); R.camara.lookAt(...R.debugCam[1]); }
  else {
    // en los momentos de seguir los gestos, la cámara se pone de lado para ver bien al sacerdote
    const lado = info && info.camara === 'altar', sacr = info && info.sacristia, gen = at === 'genu', com = ST.i === 15 && q.yawFijo != null && !q.mov;
    const pos = gen ? new THREE.Vector3(mx + 2.9, 1.9, mz + 3.4) : com ? new THREE.Vector3(-2.7, 1.9, 4.0) : lado ? new THREE.Vector3(3.6, 2.3, 4.4) : sacr ? new THREE.Vector3(-3.6, 3.9, 7.2) : new THREE.Vector3(R.camX, 3.7, 9.6 + R.camZ * 0.55);
    const mira = gen ? new THREE.Vector3(mx + 0.4, 0.85, mz - 0.3) : com ? new THREE.Vector3(0.0, 0.85, 1.1) : lado ? new THREE.Vector3(-0.4, 1.5, -0.6) : sacr ? new THREE.Vector3(-7.6, 0.9, 1.4) : new THREE.Vector3(R.camX * 0.92, 1.25, R.camZ * 0.35 - 2.2);
    if (!R.camPos) { R.camPos = pos.clone(); R.camMira = mira.clone(); }
    R.camPos.lerp(pos, gen ? 0.07 : 0.04); R.camMira.lerp(mira, gen ? 0.08 : 0.05);
    R.camara.position.copy(R.camPos); R.camara.lookAt(R.camMira);
  }
  // tabique de la sacristía: se vuelve transparente cuando estás dentro
  const sa = R.din.sacristia, op = info && info.sacristia ? 0.15 : 1;
  sa.matMuro.opacity = lerp(sa.matMuro.opacity, op, 0.1); sa.matMuro.depthWrite = sa.matMuro.opacity > 0.9;
  sa.matPuerta.opacity = sa.matMuro.opacity; sa.matPuerta.depthWrite = sa.matMuro.depthWrite;
  sa.muros.forEach(m => { m.castShadow = sa.matMuro.opacity > 0.9; });

  if (R.composer) R.composer.render(); else R.renderer.render(R.escena, R.camara);
}

// Proyección de un punto del juego (x, y en px de 960×540; alto en metros) a coordenadas del lienzo 960×540
const _v = new THREE.Vector3();
function proyectar(x, y, alto) {
  if (!R) return null;
  const X = aX(x), Z = aZ(y); _v.set(X, alturaSuelo(X, Z) + alto, Z).project(R.camara);
  return { x: (_v.x * 0.5 + 0.5) * 960, y: (-_v.y * 0.5 + 0.5) * 540 };
}

function soportado() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }

window.__render3d = { soportado, init, initAsync, resize, frame, proyectar, get R() { return R; } };
window.dispatchEvent(new Event('render3d-listo'));

// En cuanto la página está tranquila, se adelanta la descarga de las cabezas escaneadas (fotos
// decodificadas fuera del hilo principal): al pulsar «Comenzar» ya suelen estar listas.
(window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => { cargarCabeza(BASE_MODELOS, elegirCalidad() === 'baja'); }, { timeout: 3000 });
