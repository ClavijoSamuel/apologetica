/* Servir la Misa: videojuego 2D en canvas. Misa ad orientem (forma ordinaria), vista de lado/frontal sobre el altar. */
(function () {
  'use strict';
  var W = 960, H = 540;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('g-canvas'), ctx = canvas.getContext('2d');
  var KEY = 'juego-misa-mejor';
  var mejor = 0; try { mejor = +localStorage.getItem(KEY) || 0; } catch (e) {}
  if (mejor) $('g-mejor').textContent = 'Tu mejor marca: ' + mejor + ' puntos.';

  /* ---------- Utilidades ---------- */
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
  function circ(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  function poly(pts, c, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); if (c) { ctx.fillStyle = c; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function linea(x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w || 1; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  /* ---------- Sonido (síntesis simple) ---------- */
  var audio = null, sonido = true;
  function ac() { if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return audio; }
  function tono(f, d, tipo, vol, f2) {
    if (!sonido) return; var a = ac(); if (!a) return;
    try {
      var o = a.createOscillator(), g = a.createGain(); o.type = tipo || 'sine'; o.frequency.value = f;
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + d);
      g.gain.setValueAtTime(vol || 0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d);
      o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d);
    } catch (e) {}
  }
  function sBien() { tono(660, 0.12, 'triangle', 0.12); setTimeout(function () { tono(880, 0.18, 'triangle', 0.12); }, 90); }
  function sMal() { tono(200, 0.25, 'sawtooth', 0.08, 120); }
  function sCampana() { [[1, 1.8, 0.13], [2.01, 1.2, 0.06], [2.76, 0.9, 0.05], [5.4, 0.5, 0.025], [0.5, 1.4, 0.03]].forEach(function (p) { tono(1180 * p[0], p[1], 'sine', p[2]); }); setTimeout(function () { tono(1240, 1.4, 'sine', 0.07); tono(3400, 0.4, 'sine', 0.02); }, 110); }
  function sPaso() { tono(500, 0.07, 'square', 0.04); }

  /* ---------- Estado ---------- */
  var ST = null;          // partida
  var keys = { left: 0, right: 0, up: 0, down: 0 };
  var raf = 0, ultimo = 0, jugando = false, r3d = null;
  var pedir2D = /[?&]graficos=2d/.test(location.search);

  var ZONAS = {
    frente:     { x0: 380, x1: 580, y0: 385, y1: 452, nom: 'ante el altar' },
    puerta:     { x0: 110, x1: 205, y0: 345, y1: 430, nom: 'la sacristía, junto a la puerta' },
    mesa:       { x0: 30,  x1: 125, y0: 318, y1: 380, nom: 'la cajonera de la sacristía' },
    credencia:  { x0: 760, x1: 925, y0: 330, y1: 430, nom: 'la credencia' },
    ambon:      { x0: 610, x1: 720, y0: 350, y1: 450, nom: 'el ambón' },
    altar_der:  { x0: 560, x1: 690, y0: 318, y1: 372, nom: 'el lado derecho del altar, junto al sacerdote' },
    grada:      { x0: 250, x1: 380, y0: 330, y1: 430, nom: 'la grada de la campanilla' },
    comulgatorio: { x0: 400, x1: 560, y0: 340, y1: 400, nom: 'el reclinatorio de la comunión' }
  };
  var POS = { sacristia: [120, 415], altar: [480, 340], ambon: [745, 346], comunion: [480, 352], altar_der: [590, 325], reclinatorio: [480, 367] };
  // Mismas cuentas que el render 3D (px del juego → metros) para orientar a los personajes
  var PI = Math.PI;
  function mX(x) { return (x - 480) / 48; }
  function mZ(y) { return y < 340 ? -0.2 + (y - 318) / 22 * 0.4 : 0.2 + (y - 340) / 110 * 5.6; }
  function yawHacia(x0, y0, x1, y1) { return Math.atan2(-(mX(x1) - mX(x0)), -(mZ(y1) - mZ(y0))); }
  var ANCLA_COMUNION = [454, 356, yawHacia(454, 356, 480, 367)];
  var DUR = { genu: 1800, coger: 800, dejar: 800, ofrecer: 900, verter: 1200 };
  var MURO = 210, PUERTA = [362, 398]; // tabique de la sacristía y hueco de la puerta
  function cruzaMuro(x0, x1, y) { return ((x0 < MURO) !== (x1 < MURO) || Math.abs(x1 - MURO) < 8) && (y < PUERTA[0] || y > PUERTA[1]); }
  function dentro(p, z) { z = ZONAS[z]; return p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1; }

  var OBJ_NOM = { cingulo: 'el cíngulo', vinajeras: 'las vinajeras', aguamanil: 'el aguamanil y la jofaina', campanilla: 'la campanilla', bandeja: 'la bandeja de comunión' };

  /* ---------- Guion ---------- */
  function Paso(o) { return o; }
  var PASOS = [
    Paso({ fase: 'Antes de la Misa', obj: 'Llegas a la iglesia. Ve ante el altar y haz genuflexión al sagrario.', zona: 'frente', acc: 'Genuflexión', voz: ['Narrador', 'Llegas con tiempo. En el sagrario, la lamparilla roja indica que Jesús está presente.'], porque: 'Saludamos a Jesús en el sagrario con genuflexión al llegar: la rodilla derecha llega al suelo.', ancla: [470, 392, 0], gesto: 'genu' }),
    Paso({ fase: 'Antes de la Misa', obj: 'Entra en la sacristía (la puerta de la izquierda) y ponte el traje de monaguillo.', zona: 'puerta', acc: 'Ponerte el traje', porque: 'Llegas pronto y te vistes con el traje de monaguillo, limpio y con las manos lavadas.', fin: function () { ST.p.traje = true; } }),
    Paso({ fase: 'Antes de la Misa', obj: 'Coge el cíngulo de la cajonera de la sacristía, al fondo.', zona: 'mesa', acc: 'Coger el cíngulo', da: 'cingulo', ancla: [56, 366, PI / 2], gesto: 'coger', porque: 'El cíngulo es el cordón que ajusta el alba a la cintura.', voz: ['Sacerdote', 'Se está poniendo el alba. ¿Me pasas el cíngulo?'] }),
    Paso({ fase: 'Antes de la Misa', obj: 'Acércate al sacerdote y pásale el cíngulo doblado por la mitad.', zona: 'sacerdote', acc: 'Pasar el cíngulo', req: 'cingulo', quita: 'cingulo', ancla: function () { return [ST.s.x + 30, ST.s.y, PI / 2]; }, gesto: 'ofrecer', porque: 'Se pasa doblado por la mitad, por la espalda, a la altura de la cintura. Después se coloca la estola y la casulla.', fin: function () { ST.s.vestido = true; ST.s.pose = 'normal'; } }),
    Paso({ fase: 'Ritos iniciales', obj: 'Procesión de entrada: camina delante del sacerdote hasta el altar y haz genuflexión junto a él.', zona: 'frente', acc: 'Genuflexión', sigue: true, ancla: [455, 392, 0], gesto: 'genu', conSac: [505, 392], porque: 'Los monaguillos preceden al sacerdote. Como el sagrario está en el presbiterio, al llegar al altar se hace genuflexión junto con él (sin sagrario sería inclinación profunda).', voz: ['Pueblo', 'Canto de entrada… (todos de pie)'], ini: function () { setFieles('pie'); }, fin: function () { ST.s.destino = POS.altar; ST.s.sigue = false; } }),
    Paso({ fase: 'Ritos iniciales', obj: 'Gloria: inclina la cabeza cada vez que se diga «Jesucristo».', tipo: 'ritmo', tecla: 'Inclinar la cabeza', porque: 'En el Gloria se inclina la cabeza al nombre de Jesús.',
      lineas: [[0, 'Pueblo', 'Gloria a Dios en el cielo, y en la tierra paz a los hombres que ama el Señor…'], [3800, 'Pueblo', 'Señor, Hijo único, <mark>Jesucristo</mark>…'], [7600, 'Pueblo', '…Tú solo Santo, tú solo Señor, tú solo Altísimo, <mark>Jesucristo</mark>, con el Espíritu Santo…']],
      cues: [{ t: 3800, w: 2500, anim: function () { ST.s.pose = 'cabeza'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Bien: inclinación de cabeza al nombre de Jesús.', tarde: 'Has llegado tarde al nombre de Jesús.' }, { t: 7600, w: 2500, anim: function () { ST.s.pose = 'cabeza'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Muy bien, otra vez al nombre de Jesús.', tarde: 'Se te pasó el segundo «Jesucristo».' }],
      onHit: function () { ST.p.bow = 600; } }),
    Paso({ fase: 'Liturgia de la Palabra', obj: 'Aleluya: el sacerdote va al ambón. Colócate a su lado y gírate hacia él.', zona: 'ambon', acc: 'Girarte hacia el ambón', ancla: function () { return [690, 372, yawHacia(690, 372, POS.ambon[0], POS.ambon[1])]; }, porque: 'Con el Aleluya nos ponemos de pie y nos giramos hacia el ambón, donde se proclama el Evangelio.', voz: ['Pueblo', 'Aleluya, aleluya… (de pie)'], ini: function () { ST.s.destino = POS.ambon; setFieles('pie'); }, fin: function () { toast('El sacerdote proclama el Evangelio. Después, homilía (sentados).'); setFieles('sentado'); } }),
    Paso({ fase: 'Liturgia de la Palabra', obj: 'Credo: haz inclinación profunda en «y por obra del Espíritu Santo».', tipo: 'ritmo', tecla: 'Inclinación profunda', porque: 'En el Credo se hace inclinación profunda en «y por obra del Espíritu Santo se encarnó…»: Dios se hizo hombre.',
      ini: function () { setFieles('pie'); ST.s.destino = POS.altar; },
      lineas: [[0, 'Pueblo', 'Creo en un solo Dios, Padre todopoderoso, creador del cielo y de la tierra…'], [3600, 'Pueblo', '…que por nosotros, los hombres, y por nuestra salvación bajó del cielo, <mark>y por obra del Espíritu Santo se encarnó de María, la Virgen, y se hizo hombre</mark>.']],
      cues: [{ t: 3600, w: 3200, anim: function () { ST.s.pose = 'inclina'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Muy bien: inclinación profunda ante la Encarnación.', tarde: 'Se te pasó la inclinación profunda.' }],
      onHit: function () { ST.p.bow = 1200; } }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Presentación de los dones: coge las vinajeras en la credencia (a la derecha).', zona: 'credencia', acc: 'Coger las vinajeras', da: 'vinajeras', ancla: [816, 375, 0], gesto: 'coger', porque: 'Para el ofertorio llevas al altar el vino y el agua en las vinajeras.', ini: function () { setFieles('sentado'); } }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Lleva las vinajeras al lado derecho del altar, donde te espera el sacerdote: dale el vino y después el agua.', zona: 'altar_der', acc: 'Dar las vinajeras', req: 'vinajeras', quita: 'vinajeras', veces: 2, acc2: ['Dar el vino', 'Dar el agua'], ancla: [626, 325, PI / 2], gesto: 'ofrecer', conSac: POS.altar_der, antes: function () { ST.s.pose = 'recibe'; },
      ini: function () { ST.s.destino = POS.altar_der; ST.s.mira = 'derecha'; },
      porque: 'Se presentan las vinajeras al sacerdote en el lado derecho del altar, de cara a él: primero el vino y después el agua, ofreciendo el asa.', fin: function () { ST.s.pose = 'normal'; } }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Lavabo: coge el aguamanil y la jofaina en la credencia.', zona: 'credencia', acc: 'Coger aguamanil', da: 'aguamanil', ancla: [845, 375, 0], gesto: 'coger', porque: 'El sacerdote se lava las manos pidiendo ser purificado.' }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Vuelve junto al sacerdote, al lado derecho del altar, y vierte agua sobre sus manos.', zona: 'altar_der', acc: 'Verter el agua', req: 'aguamanil', quita: 'aguamanil', ancla: [626, 325, PI / 2], gesto: 'verter', conSac: POS.altar_der, antes: function () { ST.s.mira = 'derecha'; ST.s.pose = 'lavabo'; }, porque: 'Con la mano derecha viertes el agua sobre sus manos y con la izquierda sostienes la jofaina; luego le das el manutergio.', fin: function () { ST.s.pose = 'normal'; ST.s.mira = null; ST.s.destino = POS.altar; ST.s.alLlegar = function () { mirarPueblo(3500); }; voz('Sacerdote', 'Orad, hermanos, para que este sacrificio, mío y vuestro, sea agradable a Dios, Padre todopoderoso.'); } }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Santo: coge la campanilla de la grada, a la izquierda del altar.', zona: 'grada', acc: 'Coger la campanilla', da: 'campanilla', ancla: [312, 344, 0], gesto: 'coger', porque: 'La campanilla se prepara durante el Santo, para tocarla en la consagración.', ini: function () { setFieles('pie'); }, fin: function () { setFieles('rodillas'); colocar([300, 352, 0], null, null, null, function () { ST.p.kneel = true; ST.p.lock = 99999; }); } }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Consagración. Fíjate en el sacerdote: toca la campanilla en cada gesto que te indique.', tipo: 'ritmo', tecla: 'Tocar la campanilla', campana: true, porque: 'Se toca la campanilla cuando el sacerdote extiende las manos sobre las ofrendas y en cada elevación, para que todos adoren.',
      lineas: [[600, 'Sacerdote', '…Por eso te pedimos que santifiques estos dones con la efusión de tu Espíritu…'], [3800, 'Sacerdote', '…Tomad y comed todos de él, porque esto es mi Cuerpo…'], [7800, 'Sacerdote', '…Tomad y bebed todos de él, porque este es el cáliz de mi Sangre…']],
      cues: [
        { t: 1200, w: 2600, anim: function () { ST.s.pose = 'manos'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Epíclesis: la campanilla avisa de que se arrodillen y atiendan.', tarde: 'No tocaste en la epíclesis (cuando extiende las manos).' },
        { t: 4600, w: 2600, anim: function () { ST.s.pose = 'hostia'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Elevación del Cuerpo de Cristo: ¡adoramos!', tarde: 'Se te pasó la elevación de la Hostia.' },
        { t: 8600, w: 2600, anim: function () { ST.s.pose = 'caliz'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Elevación del cáliz: ¡adoramos!', tarde: 'Se te pasó la elevación del cáliz.' }],
      onHit: function () { ST.p.ring = 500; }, fin: function () { ST.p.kneel = false; ST.p.lock = 0; ST.p.item = null; } }),
    Paso({ fase: 'Rito de la comunión', obj: 'Comunión: coge la bandeja de comunión en la credencia.', zona: 'credencia', acc: 'Coger la bandeja', da: 'bandeja', ancla: [876, 375, 0], gesto: 'coger', porque: 'La bandeja se coloca bajo la boca o las manos de quien comulga para que no caiga el Cuerpo de Cristo.', ini: function () { setFieles('pie'); } }),
    Paso({ fase: 'Rito de la comunión', obj: 'Ponte junto al reclinatorio, al lado del sacerdote, y sostén la bandeja bajo la barbilla de cada fiel que se arrodille.', tipo: 'comunion', zona: 'comulgatorio', acc: 'Poner la bandeja', ini: function () { ST.s.destino = POS.comunion; ST.s.mira = 'pueblo'; ST.s.pose = 'comulga'; ST.s.alLlegar = null; voz('Sacerdote', 'Este es el Cordero de Dios, que quita el pecado del mundo. Dichosos los invitados a la cena del Señor.'); }, porque: 'Los fieles comulgan de rodillas en el reclinatorio. Tú, al lado del sacerdote y de cara al fiel, sostienes la bandeja bajo su barbilla por si cae la Sagrada Forma.' }),
    Paso({ fase: 'Rito de la comunión', obj: 'Deja la bandeja en la credencia.', zona: 'credencia', acc: 'Dejar la bandeja', req: 'bandeja', quita: 'bandeja', ancla: [876, 375, 0], gesto: 'dejar', porque: 'Tras la comunión se recoge todo y se purifican los vasos.', ini: function () { setFieles('rodillas'); ST.s.destino = POS.altar; ST.s.mira = null; ST.s.pose = 'normal'; } }),
    Paso({ fase: 'Ritos de conclusión', obj: 'Bendición. Después ve ante el altar y haz genuflexión junto al sacerdote.', zona: 'frente', acc: 'Genuflexión', ancla: [455, 392, 0], gesto: 'genu', conSac: [505, 392], porque: 'Antes de retirarse, el sacerdote y los monaguillos hacen genuflexión al sagrario, todos a la vez.', voz: ['Sacerdote', 'La bendición de Dios todopoderoso, Padre, Hijo + y Espíritu Santo, descienda sobre vosotros. — Podéis ir en paz.'],
      ini: function () { setFieles('pie'); ST.s.mira = 'pueblo'; ST.s.pose = 'bendice'; ST.s.luego = { t: ST.t + 4200, fn: function () { ST.s.pose = 'normal'; ST.s.mira = null; } }; }, fin: function () { ST.s.sigue = true; } }),
    Paso({ fase: 'Ritos de conclusión', obj: 'Procesión de salida: guía al sacerdote hasta la sacristía.', tipo: 'salida', zona: 'puerta', acc: 'Entrar en la sacristía', sigue: true, porque: 'La Misa termina con una misión: «Demos gracias a Dios». Los monaguillos preceden al sacerdote en la salida.', voz: ['Pueblo', 'Demos gracias a Dios.'] })
  ];

  /* ---------- Entidades ---------- */
  var COL = ['#6b4a3a', '#3e5a7a', '#7a3e5a', '#4a6b4a', '#8a7a3a', '#5a4a7a', '#7a5a3a', '#3a6b6b', '#6b3a3a', '#555a66'];
  function nuevaPartida() {
    var f = [];
    for (var r = 0; r < 2; r++) for (var i = 0; i < (r ? 9 : 8); i++) {
      var sx = (i + r) % 3; f.push({ x: (r ? 70 : 105) + i * (r ? 100 : 108) + (i > 3 ? 30 : 0), fila: r, c: COL[(i * 3 + r * 5) % COL.length], pelo: ['#2a1a10', '#6b4a22', '#9a9a9a', '#1a1a1a', '#b88a4a'][(i + r) % 5], piel: (i * 2 + r) % 5, h: 0, th: 0, sexo: sx, mantilla: sx === 1 && (i + r) % 2 === 0 ? (i % 4 ? '#111' : '#f4efe4') : null });
    }
    ST = {
      i: -1, pts: 0, errores: [], aciertos: 0,
      p: { x: 730, y: 440, dir: 'back', walk: 0, mov: false, kneel: false, bow: 0, ring: 0, lock: 0, traje: false, item: null, mira: null },
      s: { x: POS.sacristia[0], y: POS.sacristia[1], vestido: false, pose: 'normal', destino: null, sigue: false, walk: 0, mov: false },
      fieles: f, npc: [], pst: null, msg: 0, t: 0
    };
    ST.fieles.forEach(function (q) { q.h = q.th = 0; });
    ST.fieles.forEach(function (q) { q.th = 0; q.h = 0; q.est = 'sentado'; });
  }
  // El monaguillo va solo a su sitio exacto, se orienta y hace el gesto; después se cumple la acción
  function colocar(a, gesto, conSac, antes, luego) { ST.p.auto = { x: a[0], y: a[1], yaw: a[2], gesto: gesto, conSac: conSac, antes: antes, luego: luego, fase: 'va' }; }
  function moverAuto(dt) {
    var p = ST.p, s = ST.s, A = p.auto, f = dt / 1000;
    if (A.fase === 'va') {
      var dX = mX(A.x) - mX(p.x), dZ = mZ(A.y) - mZ(p.y), d = Math.hypot(dX, dZ);
      if (d < 0.03) { p.x = A.x; p.y = A.y; A.fase = 'espera'; p.yawFijo = A.yaw; var c = Math.cos(A.yaw); p.dir = c < -0.5 ? 'front' : 'back'; p.face = -Math.sin(A.yaw) >= 0 ? 1 : -1; }
      else { var k = Math.min(1, 2.4 * f / d); p.x += (A.x - p.x) * k; p.y += (A.y - p.y) * k; p.mov = true; p.dir = Math.abs(A.x - p.x) > Math.abs(A.y - p.y) * 2 ? 'back' : (A.y > p.y ? 'front' : 'back'); p.face = A.x > p.x ? 1 : -1; p.walk += f * 9; if (Math.floor(p.walk) !== Math.floor(p.walk - f * 9)) sPaso(); }
      return;
    }
    if (A.fase === 'espera') {
      if (A.conSac) {
        if (!s.luego && !A.sacPuesto) { s.sigue = false; s.destino = A.conSac; A.sacPuesto = true; }
        if (!A.sacPuesto || s.destino || s.mov) return;
      }
      if (A.antes) A.antes();
      if (A.gesto) { p.anim = { tipo: A.gesto, t: 0, dur: DUR[A.gesto] || 800 }; if (A.gesto === 'genu' && A.conSac) s.genu = { t: 0, dur: DUR.genu }; A.fase = 'gesto'; return; }
      A.fase = 'fin';
    }
    if (A.fase === 'gesto') { p.anim.t += dt; if (p.anim.t < p.anim.dur) return; p.anim = null; }
    p.auto = null; if (A.luego) A.luego();
  }
  function mirarPueblo(ms) { ST.s.mira = 'pueblo'; ST.s.miraHasta = ST.t + ms; }
  function setFieles(est) {
    ST.fieles.forEach(function (q) { q.est = est; });
  }

  /* ---------- HUD ---------- */
  var toastT = 0, vozT = [];
  function toast(txt, tipo) {
    var ul = $('g-avisos'); if (!ul) return;
    var li = document.createElement('li'); li.className = 'g-aviso' + (tipo ? ' ' + tipo : ''); li.innerHTML = txt;
    ul.insertBefore(li, ul.firstChild);
    while (ul.children.length > 4) ul.removeChild(ul.lastChild);
    clearTimeout(toastT); toastT = setTimeout(function () { li.classList.add('viejo'); }, 6000);
  }
  function voz(q, tx) { var v = $('g-voz'); v.innerHTML = '<b>' + esc(q) + ':</b> ' + tx; v.scrollTop = 0; }
  function puntos(n) { ST.pts = Math.max(0, ST.pts + n); $('g-pts').textContent = ST.pts; }
  function fallo(txt, porque) { puntos(-15); ST.errores.push(txt + ' ' + porque); toast(txt, 'mal'); sMal(); }

  /* ---------- Lógica de pasos ---------- */
  function iniciarPaso(n) {
    ST.i = n;
    if (n >= PASOS.length) return terminar();
    var p = PASOS[n]; ST.pst = { veces: 0, t0: performance.now(), ci: 0, lh: [], cd: [], fin: 0, npcs: 0, servidos: 0, fallosRit: 0 };
    $('g-fase').textContent = p.fase + ' · ' + (n + 1) + ' de ' + PASOS.length;
    $('g-obj').textContent = p.obj; $('g-obj').scrollTop = 0;
    if (p.voz) voz(p.voz[0], p.voz[1]);
    if (p.sigue !== undefined) ST.s.sigue = p.sigue;
    if (p.ini) p.ini();
    if (p.tipo === 'comunion') { ST.npc = []; }
  }
  function completar(extra) {
    var p = PASOS[ST.i];
    puntos(100 + (extra || 0)); ST.aciertos++; sBien();
    if (p.da) ST.p.item = p.da;
    if (p.quita) ST.p.item = null;
    if (p.fin) p.fin();
    toast('✓ ' + esc(p.porque), 'bien');
    iniciarPaso(ST.i + 1);
  }
  function actuar() {
    if (!ST || ST.i < 0 || ST.i >= PASOS.length) return;
    var p = PASOS[ST.i], q = ST.p, s = ST.pst;
    if (q.auto && p.tipo !== 'ritmo') return;
    if (q.lock > 5000) { if (p.tipo !== 'ritmo') return; }
    else if (q.lock > 0 && p.tipo !== 'ritmo') return;
    if (p.tipo === 'ritmo') return actuarRitmo(p);
    if (p.tipo === 'comunion') return actuarComunion(p);
    var ok;
    if (p.zona === 'sacerdote') ok = Math.abs(q.x - ST.s.x) < 90 && Math.abs(q.y - ST.s.y) < 60;
    else ok = dentro(q, p.zona);
    if (!ok) { toast('Todavía no: ve a ' + ZONAS[p.zona === 'sacerdote' ? 'puerta' : p.zona].nom.replace('la puerta de la sacristía', 'la sacristía, junto al sacerdote') + '.'); return; }
    if (p.req && q.item !== p.req) { toast('Te falta ' + OBJ_NOM[p.req] + '.'); return; }
    var hacer = function () {
      if (p.veces) { s.veces++; sPaso(); if (s.veces < p.veces) { toast(p.acc2[s.veces - 1] + ': hecho. Ahora: ' + p.acc2[s.veces].toLowerCase() + '.'); return; } }
      completar();
    };
    if (p.ancla) colocar(typeof p.ancla === 'function' ? p.ancla() : p.ancla, p.gesto, p.conSac, p.antes, hacer); else hacer();
  }
  function actuarRitmo(p) {
    var now = performance.now() - ST.pst.t0, s = ST.pst, ac = null, i;
    for (i = 0; i < p.cues.length; i++) { var c = p.cues[i]; if (s.lh[i] === undefined && now >= c.t - 250 && now <= c.t + c.w) { ac = i; break; } }
    if (p.campana) { ST.p.ring = 500; sCampana(); }
    if (ac !== null) { s.lh[ac] = true; puntos(30); toast('✓ ' + p.cues[ac].hit, 'bien'); if (!p.campana) sBien(); if (p.onHit) p.onHit(); }
    else if (now - (s.ult || -9999) > 500) { s.ult = now; var pre = p.cues.some(function (c, k) { return s.lh[k] === undefined && now < c.t; }); puntos(-10); toast(pre ? 'Demasiado pronto: espera al gesto.' : 'Ahora no toca.', 'mal'); sMal(); }
  }
  function actuarComunion() {
    var s = ST.pst, q = ST.p;
    if (!dentro(q, 'comulgatorio')) { toast('Colócate junto al reclinatorio, al lado del sacerdote.'); return; }
    var servir = function () {
      var cand = null;
      ST.npc.forEach(function (n) { if (n.est === 'espera') cand = n; });
      if (cand) { cand.est = 'recibe'; cand.t = 0; s.servidos++; puntos(40); sBien(); toast('✓ «El Cuerpo de Cristo.» — «Amén.»', 'bien'); q.ring = 0; q.tend = 900; }
      else toast('Ya estás en tu sitio. Espera a que el fiel se arrodille en el reclinatorio.');
    };
    if (Math.abs(q.x - ANCLA_COMUNION[0]) > 2 || Math.abs(q.y - ANCLA_COMUNION[1]) > 2) colocar(ANCLA_COMUNION, null, null, null, function () { if (ST.npc.some(function (n) { return n.est === 'espera'; })) servir(); });
    else servir();
  }

  function actualizarPaso(dt) {
    var p = PASOS[ST.i]; if (!p) return; var s = ST.pst, now = performance.now() - s.t0, i;
    if (p.tipo === 'ritmo') {
      if (p.lineas) for (i = 0; i < p.lineas.length; i++) { if (s.cd['l' + i] === undefined && now >= p.lineas[i][0]) { s.cd['l' + i] = 1; voz(p.lineas[i][1], p.lineas[i][2]); } }
      for (i = 0; i < p.cues.length; i++) {
        var c = p.cues[i];
        if (s.cd[i] === undefined && now >= c.t) { s.cd[i] = 1; if (c.anim) c.anim(); }
        if (s.cd[i] === 1 && now > c.t + c.w) {
          s.cd[i] = 2; if (c.fin) c.fin();
          if (s.lh[i] === undefined) { s.lh[i] = false; s.fallosRit++; puntos(-15); ST.errores.push(c.tarde + ' ' + p.porque); toast(c.tarde, 'mal'); sMal(); }
        }
      }
      var fin = p.cues.every(function (c, k) { return s.cd[k] === 2; });
      if (fin) { s.fin += dt; if (s.fin > 1000) { var h = s.lh.filter(function (x) { return x; }).length; if (p.fin) p.fin(); puntos(h === p.cues.length ? 40 : 0); ST.aciertos += h === p.cues.length ? 1 : 0; iniciarPaso(ST.i + 1); } }
    } else if (p.tipo === 'comunion') {
      if (s.npcs < 3 && (s.npcs === 0 ? now > 800 : ST.npc.every(function (n) { return n.est === 'fuera' || (n.est === 'vuelve' && n.y > 395); }) && now - (s.ultSpawn || 0) > 1200)) {
        var f = ST.fieles[[2, 11, 5][s.npcs]]; s.ultSpawn = now;
        ST.npc.push({ x: f.x, y: 470, tx: POS.reclinatorio[0], ty: POS.reclinatorio[1], est: 'va', c: f.c, pelo: f.pelo, piel: f.piel, w: 0, ori: f.x, t: 0, espera: 0 }); s.npcs++;
        voz('Sacerdote', 'El Cuerpo de Cristo. <i>(Un fiel se arrodilla en el reclinatorio: pon la bandeja bajo su barbilla y pulsa Actuar.)</i>');
      }
      ST.npc.forEach(function (n) {
        n.w += dt;
        if (n.est === 'va') { var dx = n.tx - n.x, dy = n.ty - n.y, dd = Math.hypot(dx, dy); if (dd < 4) { n.est = 'espera'; n.espera = 0; } else { n.x += dx / dd * 90 * dt / 1000; n.y += dy / dd * 90 * dt / 1000; } }
        else if (n.est === 'espera') { n.espera += dt; if (n.espera > 9000) { n.est = 'vuelve'; puntos(-15); ST.errores.push('Un fiel se marchó sin que le acompañaras con la bandeja. ' + p.porque); toast('Un fiel se marchó sin recibir con la bandeja.', 'mal'); sMal(); } }
        else if (n.est === 'recibe') { n.t += dt; if (n.t > 900) n.est = 'vuelve'; }
        else if (n.est === 'vuelve') { var ex = n.ori - n.x, ey = 470 - n.y, ed = Math.hypot(ex, ey); if (ed < 4) n.est = 'fuera'; else { n.x += ex / ed * 90 * dt / 1000; n.y += ey / ed * 90 * dt / 1000; } }
      });
      if (s.npcs === 3 && ST.npc.every(function (n) { return n.est === 'fuera'; })) { var ex = s.servidos === 3 ? 30 : 0; p.fin && p.fin(); puntos(100 + ex); ST.aciertos += s.servidos === 3 ? 1 : 0; sBien(); toast('✓ ' + esc(p.porque), 'bien'); ST.npc = []; iniciarPaso(ST.i + 1); }
    } else if (p.tipo === 'salida') {
      if (dentro(ST.p, 'puerta') && ST.s.x < 260) { /* espera a actuar */ }
    }
  }
  // La salida se completa al llegar a la puerta con el sacerdote detrás
  function actuarSalida() {
    var p = PASOS[ST.i]; if (!p || p.tipo !== 'salida') return false;
    if (dentro(ST.p, 'puerta') && ST.s.x < 300) { completar(50); return true; }
    toast('Guía al sacerdote hasta la puerta de la sacristía; que te siga.'); return true;
  }

  /* ---------- Actualización ---------- */
  function actualizar(dt) {
    var p = ST.p, s = ST.s, f = dt / 1000;
    ST.t += dt;
    var dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    p.mov = false;
    if (p.auto) moverAuto(dt);
    else if (p.lock > 0) { p.lock -= dt; if (p.lock <= 0) { p.lock = 0; if (p.kneel && ST.i !== 13) p.kneel = false; } }
    else if (dx || dy) {
      p.yawFijo = null;
      var m = Math.hypot(dx, dy), v = 190, ox = p.x; p.x = clamp(p.x + dx / m * v * f, 40, 920); p.y = clamp(p.y + dy / m * v * f * 0.8, 318, 450); p.mov = true;
      if (cruzaMuro(ox, p.x, p.y)) p.x = ox;
      if (dy < 0 && !dx) p.dir = 'back'; else if (dy > 0 && !dx) p.dir = 'front'; else p.dir = 'back';
      p.face = dx ? (dx > 0 ? 1 : -1) : (p.face || 1);
      p.walk += f * 9; if (Math.floor(p.walk) !== Math.floor(p.walk - f * 9)) sPaso();
    }
    if (p.bow > 0) p.bow -= dt; if (p.ring > 0) p.ring -= dt; if (p.tend > 0) p.tend -= dt;
    // sacerdote
    s.mov = false;
    var tx = null, ty = null;
    if (s.sigue) {
      var pa = PASOS[ST.i]; var hacia = (pa && pa.tipo === 'salida') ? -1 : 1;
      tx = p.x - hacia * 75; ty = p.y + 8; if (hacia < 0) { tx = p.x + 75; }
      if (Math.abs(tx - s.x) < 8 && Math.abs(ty - s.y) < 8) tx = null;
    } else if (s.destino) { tx = s.destino[0]; ty = s.destino[1]; if (Math.hypot(tx - s.x, ty - s.y) < 2) { s.x = tx; s.y = ty; s.destino = null; tx = null; if (s.alLlegar) { var al = s.alLlegar; s.alLlegar = null; al(); } } }
    if (tx !== null && (s.x < MURO) !== (tx < MURO) && Math.abs(s.y - 380) > 10) { tx = s.x < MURO ? MURO - 20 : MURO + 20; ty = 380; }
    if (s.miraHasta && ST.t > s.miraHasta) { s.mira = null; s.miraHasta = 0; }
    if (s.luego && ST.t > s.luego.t) { var lf = s.luego.fn; s.luego = null; lf(); }
    if (s.genu) { s.genu.t += dt; if (s.genu.t > s.genu.dur) s.genu = null; }
    if (tx !== null) { var ddx = tx - s.x, ddy = ty - s.y, dd = Math.hypot(ddx, ddy), sp = s.sigue ? 175 : 110; if (dd > 1) { s.x += ddx / dd * Math.min(sp * f, dd); s.y += ddy / dd * Math.min(sp * f, dd); s.mov = true; s.walk += f * 8; } }
    // fieles
    ST.fieles.forEach(function (q) { q.th = q.est === 'pie' ? 1 : q.est === 'rodillas' ? -0.15 : 0; q.h = lerp(q.h, q.th, Math.min(1, f * 6)); });
    if (ST.i >= 0 && ST.i < PASOS.length) actualizarPaso(dt);
  }

  /* ---------- Dibujo: utilidades de luz y color ---------- */
  function gl(x0, y0, x1, y1, st) { var g = ctx.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function gr(x, y, r0, r1, st, x1, y1) { var g = ctx.createRadialGradient(x, y, r0, x1 === undefined ? x : x1, y1 === undefined ? y : y1, r1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function halo(x, y, r, rgb, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr(x, y, 0, r, [[0, 'rgba(' + rgb + ',' + a + ')'], [0.35, 'rgba(' + rgb + ',' + (a * 0.35) + ')'], [1, 'rgba(' + rgb + ',0)']]); ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
  function elipse(x, y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 7); ctx.fill(); }
  function camino(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
  var semilla = 11;
  function rnd() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }
  function arcoOjival(x0, x1, ySpring, yBase) { // arco apuntado (gótico)
    var w = x1 - x0, cx = (x0 + x1) / 2, h = w * 0.85;
    ctx.beginPath(); ctx.moveTo(x0, yBase); ctx.lineTo(x0, ySpring);
    ctx.quadraticCurveTo(x0, ySpring - h * 0.55, cx, ySpring - h); ctx.quadraticCurveTo(x1, ySpring - h * 0.55, x1, ySpring);
    ctx.lineTo(x1, yBase); ctx.closePath();
  }
  var ORO = function (y0, y1) { return gl(0, y0, 0, y1, [[0, '#f7e39a'], [0.35, '#c99a3a'], [0.6, '#8a6420'], [1, '#e5c46a']]); };
  var ORO_H = function (x0, x1) { return gl(x0, 0, x1, 0, [[0, '#7a561a'], [0.3, '#e9cc78'], [0.55, '#b88a30'], [1, '#6a4a14']]); };

  /* ---------- Perspectiva del suelo ---------- */
  var HZ = 60, FOC = 480; // horizonte y focal: y = HZ + FOC / z
  function pz(z) { return HZ + FOC / z; }
  function px(u, z) { return 480 + u / z; }

  /* ---------- Escenario estático (se pinta una vez por tamaño) ---------- */
  var bg = null, velo = null;
  function lienzoAparte() {
    var c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    var x = c.getContext('2d'); x.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); return { c: c, x: x };
  }
  function pintarEn(destino, fn) { var prev = ctx; ctx = destino; try { fn(); } finally { ctx = prev; } }
  function prepararEscena() {
    semilla = 11;
    var a = lienzoAparte(); pintarEn(a.x, function () { pintarIglesia(a.c); }); bg = a.c;
    var b = lienzoAparte(); pintarEn(b.x, pintarVelo); velo = b.c;
  }

  function pintarIglesia(propio) {
    // muro de sillería
    ctx.fillStyle = gl(0, 0, 0, 340, [[0, '#120c0c'], [0.5, '#2a1e1b'], [1, '#3b2c26']]); ctx.fillRect(0, 0, W, 340);
    for (var fy = 0, f = 0; fy < 340; fy += 26, f++) {
      for (var fx = (f % 2) * -30; fx < W; fx += 60) {
        var tono = 0.02 + rnd() * 0.05; ctx.fillStyle = 'rgba(255,225,190,' + tono + ')'; ctx.fillRect(fx + 1, fy + 1, 58, 24);
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(fx, fy + 24, 60, 2); ctx.fillRect(fx + 58, fy, 2, 26);
      }
    }
    // bóveda en sombra
    ctx.fillStyle = gl(0, 0, 0, 120, [[0, 'rgba(0,0,0,.75)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, 0, W, 120);
    // pilastras laterales con fuste y capitel
    [150, 810].forEach(function (x) {
      ctx.fillStyle = gl(x - 16, 0, x + 16, 0, [[0, '#1a1210'], [0.35, '#5a463c'], [0.6, '#3e2f28'], [1, '#140e0c']]); ctx.fillRect(x - 16, 0, 32, 340);
      ctx.fillStyle = gl(x - 22, 0, x + 22, 0, [[0, '#2a1e1a'], [0.4, '#6a5446'], [1, '#1c1412']]); ctx.fillRect(x - 22, 60, 44, 12); ctx.fillRect(x - 22, 318, 44, 14);
      for (var k = -10; k <= 10; k += 7) linea(x + k, 72, x + k, 318, 'rgba(0,0,0,.25)', 1.2);
    });
    vidriera(60, 92); vidriera(740, 92);
    puertaSacristia();

    // arco triunfal y ábside
    ctx.save(); arcoOjival(300, 660, 150, 330); ctx.clip();
    ctx.fillStyle = gr(480, 210, 20, 330, [[0, '#6a4426'], [0.45, '#3a2418'], [1, '#120a08']]); ctx.fillRect(300, 0, 360, 330);
    // curvatura del ábside
    ctx.fillStyle = gl(300, 0, 660, 0, [[0, 'rgba(0,0,0,.6)'], [0.22, 'rgba(0,0,0,0)'], [0.78, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.6)']]); ctx.fillRect(300, 0, 360, 330);
    // semicúpula dorada con estrellas
    ctx.fillStyle = gr(480, 40, 10, 190, [[0, 'rgba(240,200,110,.55)'], [1, 'rgba(120,70,20,0)']]); ctx.fillRect(300, -100, 360, 230);
    for (var s = 0; s < 40; s++) { var sx = 330 + rnd() * 300, sy = 0 + rnd() * 70; if (Math.hypot(sx - 480, sy + 60) < 170) circ(sx, sy, 0.8 + rnd() * 0.9, 'rgba(255,230,160,' + (0.4 + rnd() * 0.5) + ')'); }
    retablo();
    ctx.restore();
    // molduras del arco triunfal
    for (var m = 0; m < 3; m++) { arcoOjival(300 - m * 9, 660 + m * 9, 150, 330); ctx.strokeStyle = m === 1 ? ORO(0, 330) : 'rgba(90,70,55,.9)'; ctx.lineWidth = m === 1 ? 3 : 6; ctx.stroke(); }
    [[282, 300], [660, 678]].forEach(function (p) {
      ctx.fillStyle = gl(p[0] - 6, 0, p[1] + 6, 0, [[0, '#1e1512'], [0.4, '#6e5848'], [1, '#2a1e18']]); ctx.fillRect(p[0] - 6, 150, p[1] - p[0] + 12, 180);
      ctx.fillStyle = ORO(140, 160); ctx.fillRect(p[0] - 9, 142, p[1] - p[0] + 18, 10);
    });

    // suelo de mármol en perspectiva
    var Z = [1.78, 1.68, 1.58, 1.49, 1.40, 1.32, 1.24, 1.16, 1.08, 1.0, 0.93, 0.86];
    for (var r = 0; r < Z.length - 1; r++) {
      var z0 = Z[r], z1 = Z[r + 1], y0 = pz(z0), y1 = Math.min(H, pz(z1));
      for (var u = -16; u < 16; u++) {
        var U0 = u * 56, U1 = (u + 1) * 56, claro = (u + r) % 2 === 0;
        camino([[px(U0, z0), y0], [px(U1, z0), y0], [px(U1, z1), y1], [px(U0, z1), y1]]);
        ctx.fillStyle = claro ? '#9c8c74' : '#4a2624'; ctx.fill();
        ctx.fillStyle = claro ? 'rgba(255,250,235,' + (0.05 + rnd() * 0.08) + ')' : 'rgba(0,0,0,' + (0.05 + rnd() * 0.1) + ')'; ctx.fill();
        // vetas
        ctx.save(); ctx.clip(); ctx.strokeStyle = claro ? 'rgba(110,90,70,.1)' : 'rgba(200,150,140,.07)'; ctx.lineWidth = 0.6;
        var vx = px(U0, z0) + rnd() * 40, vy = y0; ctx.beginPath(); ctx.moveTo(vx, vy); ctx.bezierCurveTo(vx + 20, vy + 10, vx - 10, y1 - 10, vx + 30, y1); ctx.stroke(); ctx.restore();
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.7; ctx.stroke();
      }
    }
    // reflejo del presbiterio en el mármol
    var tmp = document.createElement('canvas'); tmp.width = propio.width; tmp.height = propio.height; tmp.getContext('2d').drawImage(propio, 0, 0);
    var sxk = propio.width / W, syk = propio.height / H;
    ctx.save(); ctx.globalAlpha = 0.16; ctx.translate(0, 330 * 2); ctx.scale(1, -1);
    ctx.drawImage(tmp, 0, 150 * syk, propio.width, 180 * syk, 0, 150, W, 180); ctx.restore();
    // oscurecer el suelo hacia el espectador
    ctx.fillStyle = gl(0, 330, 0, 540, [[0, 'rgba(20,10,5,.42)'], [0.45, 'rgba(10,5,3,.3)'], [1, 'rgba(0,0,0,.7)']]); ctx.fillRect(0, 330, W, 210);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 329, W, 2);

    // alfombra central
    camino([[px(-44, 1.78), 354], [px(44, 1.78), 354], [px(62, 0.89), 540], [px(-62, 0.89), 540]]);
    ctx.fillStyle = gl(0, 354, 0, 540, [[0, '#6a1420'], [1, '#3a0a12']]); ctx.fill();
    ctx.strokeStyle = ORO(354, 540); ctx.lineWidth = 2; ctx.stroke();

    // gradas de mármol
    function grada(x0, x1, y0, y1) {
      ctx.fillStyle = gl(0, y0, 0, y1, [[0, '#d9ccb4'], [0.18, '#b9aa90'], [1, '#6e6150']]); ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = 'rgba(255,250,235,.55)'; ctx.fillRect(x0, y0, x1 - x0, 1.5);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x0, y1 - 1, x1 - x0, 2);
      ctx.fillStyle = gl(x0, 0, x1, 0, [[0, 'rgba(0,0,0,.45)'], [0.15, 'rgba(0,0,0,0)'], [0.85, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]); ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    grada(225, 735, 337, 354); grada(255, 705, 320, 337); grada(285, 675, 312, 320);
    ctx.fillStyle = gl(0, 312, 0, 354, [[0, '#7a1a26'], [1, '#4a0e16']]); ctx.fillRect(442, 312, 76, 42);
    ctx.fillStyle = ORO_H(442, 518); ctx.fillRect(442, 312, 76, 2); ctx.fillRect(442, 312, 2, 42); ctx.fillRect(516, 312, 2, 42);

    altar();

    // haces de luz de las vidrieras
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    [[220, 1, '255,170,120'], [740, -1, '150,180,255']].forEach(function (v) {
      var x = v[0], d = v[1];
      camino([[x - 30, 110], [x + 30, 110], [x + 30 + d * 190, 470], [x - 40 + d * 120, 470]]);
      ctx.fillStyle = gl(x, 110, x + d * 150, 470, [[0, 'rgba(' + v[2] + ',.16)'], [0.7, 'rgba(' + v[2] + ',.05)'], [1, 'rgba(' + v[2] + ',0)']]); ctx.fill();
      elipse(x + d * 120, 440, 90, 22, 'rgba(' + v[2] + ',.07)');
    });
    ctx.restore();
    // luz cálida sobre el altar
    halo(480, 250, 260, '255,190,110', 0.18);
  }

  function vidriera(x, y) {
    var x0 = x - 34, x1 = x + 34;
    // derrame de piedra
    arcoOjival(x0 - 10, x1 + 10, y + 10, y + 200); ctx.fillStyle = gl(x0 - 10, 0, x1 + 10, 0, [[0, '#1a1210'], [0.5, '#4a3a30'], [1, '#1a1210']]); ctx.fill();
    ctx.save(); arcoOjival(x0, x1, y + 10, y + 190); ctx.clip();
    var cols = ['#9a1a24', '#d2a636', '#1f4a9a', '#2a7a44', '#6a2a8a', '#c4562a', '#1a7a8a'];
    for (var j = -3; j < 14; j++) for (var i = 0; i < 6; i++) {
      var px0 = x0 + i * 12 + (j % 2) * 6 - 6, py0 = y - 50 + j * 17;
      ctx.fillStyle = cols[Math.floor(rnd() * cols.length)]; ctx.globalAlpha = 0.7 + rnd() * 0.3;
      camino([[px0, py0], [px0 + 12, py0 + 2], [px0 + 12, py0 + 17], [px0, py0 + 15]]); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // medallón con figura
    circ(x, y + 70, 20, '#2a3f7a'); circ(x, y + 70, 17, '#d6c08a'); circ(x, y + 61, 5, '#f0d9b0'); poly([[x - 8, y + 86], [x + 8, y + 86], [x + 5, y + 66], [x - 5, y + 66]], '#7a1a24'); circ(x, y + 61, 8, 'rgba(255,230,130,.35)');
    // emplomado
    ctx.strokeStyle = 'rgba(15,8,5,.85)'; ctx.lineWidth = 1.2;
    for (var k = 0; k < 14; k++) linea(x0, y - 40 + k * 17, x1, y - 38 + k * 17, 'rgba(15,8,5,.8)', 1);
    for (var q = 1; q < 6; q++) linea(x0 + q * 12, y - 60, x0 + q * 12, y + 200, 'rgba(15,8,5,.6)', 0.8);
    // brillo
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr(x, y + 40, 5, 120, [[0, 'rgba(255,230,200,.35)'], [1, 'rgba(255,230,200,0)']]); ctx.fillRect(x0, y - 60, 68, 260);
    ctx.restore();
    // parteluz y tracería
    ctx.strokeStyle = '#2a1e18'; ctx.lineWidth = 4; arcoOjival(x0, x1, y + 10, y + 190); ctx.stroke();
    linea(x, y + 100, x, y + 190, '#2a1e18', 3);
    ctx.strokeStyle = '#2a1e18'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y + 70, 20, 0, 7); ctx.stroke();
    ctx.fillStyle = gl(0, y + 188, 0, y + 200, [[0, '#6a5848'], [1, '#2a1e18']]); ctx.fillRect(x0 - 12, y + 188, 92, 12);
    halo(x, y + 80, 150, '255,215,170', 0.13);
  }

  function puertaSacristia() {
    ctx.save(); ctx.translate(85, 0); puertaSacristia0(); ctx.restore();
  }
  function puertaSacristia0() {
    var x0 = 28, x1 = 122;
    arcoOjival(x0 - 12, x1 + 12, 220, 340); ctx.fillStyle = gl(x0 - 12, 0, x1 + 12, 0, [[0, '#2a1e18'], [0.3, '#6a5646'], [0.7, '#4a3a30'], [1, '#1e1612']]); ctx.fill();
    arcoOjival(x0, x1, 220, 334); ctx.fillStyle = gl(x0, 0, x1, 0, [[0, '#2a160c'], [0.5, '#5a3418'], [1, '#26140a']]); ctx.fill();
    ctx.save(); arcoOjival(x0, x1, 220, 334); ctx.clip();
    for (var v = x0 + 6; v < x1; v += 9) linea(v, 150, v, 334, 'rgba(0,0,0,.25)', 1);
    [[x0 + 8, 234, 34, 40], [x0 + 52, 234, 34, 40], [x0 + 8, 284, 34, 42], [x0 + 52, 284, 34, 42]].forEach(function (p) {
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(p[0], p[1], p[2], p[3]); ctx.strokeStyle = 'rgba(255,200,140,.15)'; ctx.lineWidth = 1; ctx.strokeRect(p[0] + 0.5, p[1] + 0.5, p[2] - 1, p[3] - 1);
    });
    ctx.restore();
    linea(75, 170, 75, 334, 'rgba(0,0,0,.55)', 2);
    [250, 310].forEach(function (y) { linea(x0, y, x0 + 26, y, '#1a1a1a', 4); linea(x1 - 26, y, x1, y, '#1a1a1a', 4); });
    circ(68, 282, 3.5, '#d4b05a'); circ(82, 282, 3.5, '#d4b05a');
    ctx.fillStyle = ORO_H(38, 112); ctx.fillRect(38, 140, 74, 16); ctx.fillStyle = '#2a1a0c'; ctx.fillRect(40, 142, 70, 12);
    ctx.fillStyle = '#e8cd7a'; ctx.font = '600 9px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('SACRISTÍA', 75, 151.5);
  }

  function retablo() {
    // fondo de damasco
    ctx.fillStyle = gl(0, 60, 0, 270, [[0, '#3a0c14'], [1, '#6a1824']]); ctx.fillRect(345, 70, 270, 200);
    ctx.globalAlpha = 0.12; for (var dy = 76; dy < 266; dy += 18) for (var dx = 352 + ((dy / 18) % 2) * 9; dx < 610; dx += 18) { poly([[dx, dy - 5], [dx + 4, dy], [dx, dy + 5], [dx - 4, dy]], '#f0c860'); }
    ctx.globalAlpha = 1;
    // nicho central
    arcoOjival(400, 560, 120, 262); ctx.fillStyle = gr(480, 160, 10, 140, [[0, '#7a2a28'], [1, '#2a0a0c']]); ctx.fill(); ctx.strokeStyle = ORO(60, 260); ctx.lineWidth = 3; ctx.stroke();
    // resplandor
    ctx.save(); ctx.translate(480, 150); ctx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 24; k++) { ctx.rotate(Math.PI / 12); ctx.fillStyle = 'rgba(240,200,110,' + (k % 2 ? 0.06 : 0.1) + ')'; camino([[0, 0], [-5, -95], [5, -95]]); ctx.fill(); }
    ctx.restore();
    crucifijo(480, 92);
    // columnas salomónicas doradas
    [352, 382, 578, 608].forEach(function (x) {
      ctx.fillStyle = ORO_H(x - 8, x + 8); ctx.fillRect(x - 7, 84, 14, 178);
      ctx.strokeStyle = 'rgba(80,50,10,.55)'; ctx.lineWidth = 2;
      for (var y = 88; y < 258; y += 12) { ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.quadraticCurveTo(x, y + 9, x + 7, y + 4); ctx.stroke(); }
      ctx.fillStyle = ORO(70, 90); ctx.fillRect(x - 10, 74, 20, 12); ctx.fillRect(x - 10, 260, 20, 8);
    });
    // entablamento y frontón
    ctx.fillStyle = ORO(56, 76); ctx.fillRect(338, 62, 284, 14);
    ctx.beginPath(); ctx.moveTo(338, 62); ctx.quadraticCurveTo(480, -10, 622, 62); ctx.lineTo(600, 62); ctx.quadraticCurveTo(480, 8, 360, 62); ctx.closePath(); ctx.fillStyle = ORO(10, 62); ctx.fill();
    circ(480, 30, 12, ORO(18, 42)); ctx.fillStyle = '#5a1018'; ctx.font = '700 11px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('IHS', 480, 34);
  }

  function crucifijo(cx, top) {
    // cruz de madera
    ctx.fillStyle = gl(cx - 6, 0, cx + 6, 0, [[0, '#2a160a'], [0.5, '#6a4224'], [1, '#2a160a']]); ctx.fillRect(cx - 6, top, 12, 150);
    ctx.fillStyle = gl(0, top + 24, 0, top + 34, [[0, '#6a4224'], [1, '#2a160a']]); ctx.fillRect(cx - 50, top + 24, 100, 10);
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(cx - 9, top + 6, 18, 9); ctx.fillStyle = '#3a2412'; ctx.font = '700 6px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('INRI', cx, top + 13);
    var piel = gl(cx - 12, 0, cx + 12, 0, [[0, '#a87a5a'], [0.45, '#efd2b0'], [1, '#9a6c4c']]);
    // brazos
    ctx.strokeStyle = '#d9b892'; ctx.lineCap = 'round'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx - 6, top + 40); ctx.quadraticCurveTo(cx - 26, top + 33, cx - 46, top + 28); ctx.moveTo(cx + 6, top + 40); ctx.quadraticCurveTo(cx + 26, top + 33, cx + 46, top + 28); ctx.stroke(); ctx.lineCap = 'butt';
    // torso
    ctx.beginPath(); ctx.moveTo(cx - 8, top + 38); ctx.quadraticCurveTo(cx - 9, top + 58, cx - 6, top + 72); ctx.lineTo(cx + 6, top + 72); ctx.quadraticCurveTo(cx + 9, top + 58, cx + 8, top + 38); ctx.closePath(); ctx.fillStyle = piel; ctx.fill();
    linea(cx - 4, top + 48, cx + 4, top + 48, 'rgba(90,50,30,.35)', 0.8); linea(cx - 4, top + 54, cx + 4, top + 54, 'rgba(90,50,30,.35)', 0.8);
    // cabeza inclinada con corona
    elipse(cx + 3, top + 31, 5.5, 6.5, '#e2c09c'); elipse(cx + 1, top + 28, 6, 4, '#3a2412'); ctx.strokeStyle = '#5a4a2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx + 2, top + 27, 7, 2.5, 0.2, 0, 7); ctx.stroke();
    halo(cx + 2, top + 28, 18, '255,220,140', 0.35);
    // paño de pureza
    camino([[cx - 8, top + 70], [cx + 8, top + 70], [cx + 10, top + 84], [cx + 2, top + 82], [cx - 9, top + 86]]); ctx.fillStyle = gl(cx - 9, 0, cx + 10, 0, [[0, '#cfc6b0'], [0.5, '#fbf6ea'], [1, '#bfb6a0']]); ctx.fill();
    // piernas
    ctx.fillStyle = piel; camino([[cx - 6, top + 84], [cx + 6, top + 84], [cx + 3, top + 118], [cx - 2, top + 118]]); ctx.fill();
    linea(cx, top + 88, cx + 1, top + 117, 'rgba(90,50,30,.4)', 0.8);
  }

  function altar() {
    // gradillas
    ctx.fillStyle = gl(0, 246, 0, 270, [[0, '#e9dfca'], [1, '#a89a80']]); ctx.fillRect(362, 256, 236, 14); ctx.fillRect(380, 244, 200, 12);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(362, 268, 236, 2); ctx.fillRect(380, 254, 200, 2);
    // sagrario con conopeo
    ctx.fillStyle = ORO_H(452, 508); ctx.fillRect(452, 212, 56, 44);
    ctx.beginPath(); ctx.moveTo(452, 212); ctx.quadraticCurveTo(480, 190, 508, 212); ctx.fillStyle = ORO(190, 212); ctx.fill();
    camino([[448, 214], [470, 200], [490, 200], [512, 214], [514, 256], [446, 256]]); ctx.fillStyle = 'rgba(46,100,58,.86)'; ctx.fill();
    for (var k = 0; k < 7; k++) linea(452 + k * 9, 206, 450 + k * 10, 256, 'rgba(0,0,0,.18)', 1.2);
    ctx.fillStyle = ORO_H(468, 492); ctx.fillRect(468, 224, 24, 30); ctx.strokeStyle = '#6a4a14'; ctx.lineWidth = 1; ctx.strokeRect(468.5, 224.5, 23, 29);
    linea(480, 229, 480, 249, '#7a5418', 2); linea(474, 235, 486, 235, '#7a5418', 2);
    rect(478, 186, 4, 8, '#e8cd7a'); rect(474, 189, 12, 2.5, '#e8cd7a');
    // mesa del altar
    ctx.fillStyle = gl(0, 270, 0, 316, [[0, '#efe6d2'], [1, '#bdb096']]); ctx.fillRect(345, 276, 270, 40);
    // frontal verde con galón
    ctx.fillStyle = gl(352, 0, 608, 0, [[0, '#183a22'], [0.5, '#2f6b3e'], [1, '#183a22']]); ctx.fillRect(356, 288, 248, 26);
    ctx.globalAlpha = 0.2; for (var dx = 362; dx < 600; dx += 12) for (var dy = 292; dy < 312; dy += 10) circ(dx + ((dy / 10) % 2) * 6, dy, 1.6, '#e8cd7a'); ctx.globalAlpha = 1;
    ctx.strokeStyle = ORO(288, 314); ctx.lineWidth = 2.5; ctx.strokeRect(357, 289, 246, 24);
    ctx.fillStyle = ORO(290, 312); ctx.fillRect(477, 292, 6, 18); ctx.fillRect(471, 297, 18, 5);
    // mantel con encaje
    ctx.fillStyle = gl(0, 268, 0, 290, [[0, '#ffffff'], [1, '#e6dfcf']]); ctx.fillRect(341, 268, 278, 10); ctx.fillRect(341, 276, 278, 6);
    for (var e = 343; e < 617; e += 6) { elipse(e + 3, 283, 3, 2.5, 'rgba(250,246,236,.9)'); circ(e + 3, 283, 0.9, 'rgba(120,110,90,.4)'); }
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(341, 268, 278, 1);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(345, 316, 270, 3);
    // candeleros
    CANDELAS.forEach(function (c) {
      var x = c[0], b = c[1], h = c[2];
      ctx.fillStyle = ORO_H(x - 7, x + 7); camino([[x - 9, b], [x + 9, b], [x + 4, b - 6], [x - 4, b - 6]]); ctx.fill();
      ctx.fillRect(x - 2, b - h, 4, h - 4); elipse(x, b - h * 0.45, 4, 2.4, ORO(0, 300)); elipse(x, b - h, 6, 2, ORO(0, 300));
      ctx.fillStyle = gl(x - 3, 0, x + 3, 0, [[0, '#d8ceb8'], [0.5, '#fffaf0'], [1, '#cfc4ac']]); ctx.fillRect(x - 3, b - h - 26, 6, 26);
    });
  }
  // [x, base, alto del candelero]
  var CANDELAS = [[372, 256, 26], [402, 244, 30], [432, 244, 36], [528, 244, 36], [558, 244, 30], [588, 256, 26]];

  function pintarVelo() {
    ctx.fillStyle = gr(480, 280, 220, 640, [[0, 'rgba(0,0,0,0)'], [0.65, 'rgba(8,4,2,.32)'], [1, 'rgba(0,0,0,.78)']]); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = gl(0, 0, 0, 90, [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, 0, W, 90);
  }

  /* ---------- Luces vivas: velas, lamparilla y polvo en los haces ---------- */
  var MOTAS = []; for (var mi = 0; mi < 46; mi++) MOTAS.push({ v: mi % 2, a: Math.random(), b: Math.random(), s: 0.2 + Math.random() * 0.8, f: Math.random() * 7 });
  function luces(t) {
    CANDELAS.forEach(function (c, j) {
      var x = c[0], y = c[1] - c[2] - 26, fl = 1 + Math.sin(t / 90 + j * 1.7) * 0.12 + Math.sin(t / 37 + j) * 0.06, sway = Math.sin(t / 160 + j) * 0.8;
      halo(x, y - 6, 34 * fl, '255,170,70', 0.32);
      ctx.fillStyle = gr(x + sway * 0.4, y - 3, 0.5, 7 * fl, [[0, 'rgba(255,255,230,1)'], [0.4, 'rgba(255,210,110,.95)'], [1, 'rgba(255,120,30,0)']]);
      ctx.beginPath(); ctx.moveTo(x, y + 1); ctx.quadraticCurveTo(x - 3.4, y - 3, x + sway, y - 11 * fl); ctx.quadraticCurveTo(x + 3.4, y - 3, x, y + 1); ctx.fill();
      linea(x, y + 1, x, y - 1.5, '#2a1a10', 0.8);
    });
    // lamparilla del Santísimo
    linea(410, 0, 410, 196, 'rgba(160,120,50,.7)', 1);
    var pulso = 0.85 + Math.sin(t / 420) * 0.1 + Math.sin(t / 97) * 0.05;
    ctx.fillStyle = ORO_H(400, 420); camino([[401, 196], [419, 196], [415, 218], [405, 218]]); ctx.fill();
    elipse(410, 208, 4.5, 6, 'rgba(220,30,30,.95)'); halo(410, 207, 46 * pulso, '255,60,40', 0.4); elipse(410, 218, 6, 2, ORO(210, 222));
    // polvo flotando en la luz
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    MOTAS.forEach(function (m) {
      var tt = (m.b + t / 60000 * m.s) % 1, d = m.v ? -1 : 1, x0 = m.v ? 740 : 220;
      var y = 120 + tt * 330, x = x0 + d * tt * 150 + (m.a - 0.5) * (50 + tt * 70) + Math.sin(t / 1300 + m.f) * 6;
      ctx.fillStyle = 'rgba(255,235,200,' + (0.25 * Math.sin(tt * Math.PI)) + ')'; ctx.fillRect(x, y, 1.4, 1.4);
    });
    ctx.restore();
  }

  /* ---------- Muebles (se ordenan por y con los personajes) ---------- */
  var MADERA = function (x0, x1) { return gl(x0, 0, x1, 0, [[0, '#2a1508'], [0.3, '#6a3e1e'], [0.6, '#4e2c14'], [1, '#22110a']]); };
  function sedeDraw(x, y) {
    sombra(x, y, 26);
    ctx.fillStyle = MADERA(x - 24, x + 24); ctx.fillRect(x - 24, y - 84, 6, 84); ctx.fillRect(x + 18, y - 84, 6, 84);
    ctx.beginPath(); ctx.moveTo(x - 22, y - 80); ctx.quadraticCurveTo(x, y - 100, x + 22, y - 80); ctx.lineTo(x + 20, y - 44); ctx.lineTo(x - 20, y - 44); ctx.closePath();
    ctx.fillStyle = gl(x - 20, 0, x + 20, 0, [[0, '#4a0c16'], [0.45, '#9a2232'], [1, '#3a0810']]); ctx.fill(); ctx.strokeStyle = ORO(y - 100, y - 44); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = gl(0, y - 46, 0, y - 34, [[0, '#a02434'], [1, '#4a0c16']]); ctx.fillRect(x - 24, y - 46, 48, 12);
    ctx.fillStyle = MADERA(x - 26, x + 26); ctx.fillRect(x - 26, y - 34, 52, 5); ctx.fillRect(x - 22, y - 29, 4, 29); ctx.fillRect(x + 18, y - 29, 4, 29);
    circ(x - 21, y - 86, 3, ORO(y - 90, y - 82)); circ(x + 21, y - 86, 3, ORO(y - 90, y - 82));
  }
  function ambonDraw(x, y) {
    sombra(x, y, 28);
    ctx.fillStyle = MADERA(x - 26, x + 26); camino([[x - 26, y - 74], [x + 26, y - 74], [x + 22, y - 6], [x - 22, y - 6]]); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x - 18, y - 66, 15, 52); ctx.fillRect(x + 3, y - 66, 15, 52);
    ctx.strokeStyle = 'rgba(255,200,140,.18)'; ctx.lineWidth = 1; ctx.strokeRect(x - 17.5, y - 65.5, 14, 51); ctx.strokeRect(x + 3.5, y - 65.5, 14, 51);
    // paño verde con cruz
    camino([[x - 12, y - 74], [x + 12, y - 74], [x + 12, y - 36], [x, y - 30], [x - 12, y - 36]]); ctx.fillStyle = gl(x - 12, 0, x + 12, 0, [[0, '#183a22'], [0.5, '#336e40'], [1, '#183a22']]); ctx.fill();
    ctx.fillStyle = ORO(y - 70, y - 40); ctx.fillRect(x - 1.5, y - 68, 3, 26); ctx.fillRect(x - 7, y - 60, 14, 3); ctx.fillRect(x - 12, y - 74, 24, 2);
    ctx.fillStyle = MADERA(x - 30, x + 30); ctx.fillRect(x - 30, y - 80, 60, 7); ctx.fillRect(x - 28, y - 8, 56, 8);
    // leccionario abierto
    camino([[x - 20, y - 81], [x, y - 84], [x + 20, y - 81], [x + 22, y - 90], [x, y - 92], [x - 22, y - 90]]); ctx.fillStyle = '#f3ebd8'; ctx.fill();
    linea(x, y - 92, x, y - 84, 'rgba(0,0,0,.3)', 1); ctx.fillStyle = '#8a1e1e'; ctx.fillRect(x - 1, y - 84, 2, 10);
  }
  function mesaDraw(x, y, cing) {
    sombra(x, y, 56);
    ctx.fillStyle = MADERA(x - 56, x + 56); ctx.fillRect(x - 56, y - 38, 112, 6); ctx.fillRect(x - 52, y - 32, 6, 32); ctx.fillRect(x + 46, y - 32, 6, 32);
    ctx.fillStyle = gl(0, y - 38, 0, y - 18, [[0, '#fbf7ee'], [1, '#d6cdb8']]); ctx.fillRect(x - 57, y - 40, 114, 4); camino([[x - 57, y - 36], [x + 57, y - 36], [x + 57, y - 20], [x - 57, y - 20]]); ctx.fill();
    for (var e = x - 56; e < x + 56; e += 5) elipse(e + 2.5, y - 20, 2.5, 2, 'rgba(250,246,236,.9)');
    // casulla doblada y misal
    ctx.fillStyle = gl(x - 50, 0, x - 14, 0, [[0, '#1e4a2a'], [1, '#2f6b3e']]); ctx.fillRect(x - 50, y - 46, 34, 6); ctx.fillStyle = ORO(y - 46, y - 40); ctx.fillRect(x - 35, y - 46, 4, 6);
    ctx.fillStyle = '#5a1018'; ctx.fillRect(x + 26, y - 48, 18, 8); ctx.fillStyle = ORO(y - 48, y - 40); ctx.fillRect(x + 26, y - 48, 18, 1.5);
    if (cing) { ctx.strokeStyle = '#fbf6ea'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x - 10, y - 42); ctx.bezierCurveTo(x - 2, y - 52, x + 8, y - 36, x + 18, y - 46); ctx.stroke(); elipse(x - 10, y - 41, 2.6, 3.5, '#e8dcbc'); elipse(x + 18, y - 45, 2.6, 3.5, '#e8dcbc'); }
  }
  function credenciaDraw(x, y) {
    var it = ST;
    sombra(x, y, 62);
    ctx.fillStyle = MADERA(x - 62, x + 62); ctx.fillRect(x - 62, y - 46, 124, 6); ctx.fillRect(x - 58, y - 40, 6, 40); ctx.fillRect(x + 52, y - 40, 6, 40);
    ctx.fillStyle = gl(0, y - 46, 0, y - 24, [[0, '#fbf7ee'], [1, '#d6cdb8']]); ctx.fillRect(x - 63, y - 48, 126, 24);
    for (var e = x - 62; e < x + 62; e += 5) elipse(e + 2.5, y - 24, 2.5, 2, 'rgba(250,246,236,.9)');
    if (it && it.i <= 8) vinajeras(x - 40, y - 48);
    if (it && it.i <= 10) aguamanil(x + 6, y - 48);
    if (it && it.i <= 14) bandeja(x + 42, y - 50, 0);
  }
  function vinajeras(x, y) {
    [[x - 6, 'rgba(225,238,245,.55)'], [x + 8, 'rgba(120,14,34,.85)']].forEach(function (v, i) {
      var cx = v[0];
      camino([[cx - 4, y], [cx + 4, y], [cx + 5, y - 12], [cx + 2.5, y - 16], [cx + 2.5, y - 20], [cx - 2.5, y - 20], [cx - 2.5, y - 16], [cx - 5, y - 12]]);
      ctx.fillStyle = v[1]; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.8; ctx.stroke();
      linea(cx - 2.5, y - 2, cx - 2.5, y - 12, 'rgba(255,255,255,.8)', 1);
      circ(cx, y - 21, 1.6, '#c9a24a');
    });
  }
  function aguamanil(x, y) {
    elipse(x - 8, y - 1, 13, 3.4, ORO(y - 4, y + 2));
    camino([[x - 2, y - 2], [x + 8, y - 2], [x + 10, y - 12], [x + 7, y - 18], [x + 14, y - 20], [x + 1, y - 20], [x - 3, y - 12]]); ctx.fillStyle = ORO_H(x - 3, x + 12); ctx.fill();
    ctx.strokeStyle = '#b8923e'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x - 3, y - 11, 4.5, 1.6, 4.7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + 6, y - 15, 1.2, 10);
  }
  function bandeja(x, y, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
    ctx.fillStyle = '#6a4a14'; ctx.fillRect(-2, 0, 4, 10);
    elipse(0, 0, 15, 3.6, ORO_H(-15, 15)); elipse(-2, -0.6, 8, 1.4, 'rgba(255,245,200,.6)');
    ctx.restore();
  }
  function campanillaDraw(x, y, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
    ctx.fillStyle = gl(-3, 0, 3, 0, [[0, '#3a2010'], [1, '#7a4a24']]); ctx.fillRect(-1.6, -16, 3.2, 8);
    camino([[-3.5, -8], [3.5, -8], [5, -2], [9, 4], [-9, 4], [-5, -2]]); ctx.fillStyle = ORO_H(-9, 9); ctx.fill();
    elipse(0, 4, 9, 2.2, '#8a6420'); circ(0, 6, 1.8, '#6a4a14');
    ctx.restore();
  }

  /* ---------- Personajes ---------- */
  var PIEL = ['#e7bf9a', '#d9a77c', '#c18c62', '#f0cfb0', '#a8754e'];
  function escalaY(y) { return 0.86 + clamp((y - 318) / 150, 0, 1.4) * 0.24; }
  function conEscala(x, y, k, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); fn(); ctx.restore(); }
  function sombra(x, y, w) { ctx.fillStyle = gr(x, y, 1, w * 1.2, [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]); ctx.beginPath(); ctx.ellipse(x, y, w * 1.2, w * 0.32, 0, 0, 7); ctx.fill(); }
  function tela(pts, c1, c2, x0, x1) { camino(pts); ctx.fillStyle = gl(x0, 0, x1, 0, [[0, c2], [0.38, c1], [0.62, c1], [1, c2]]); ctx.fill(); }
  function pliegues(x, y0, y1, n, ancho, a) { for (var i = 0; i < n; i++) { var xx = x - ancho / 2 + (i + 0.5) * ancho / n; ctx.strokeStyle = 'rgba(0,0,0,' + (a || 0.12) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(xx, y0); ctx.quadraticCurveTo(xx + (i % 2 ? 2 : -2), (y0 + y1) / 2, xx + (xx - x) * 0.18, y1); ctx.stroke(); } }
  function mano(x, y, piel) { elipse(x, y, 3.1, 3.6, piel || '#e2b48a'); elipse(x - 0.8, y - 1, 1.4, 1.6, 'rgba(255,255,255,.18)'); }
  function cabeza(x, y, r, dir, pelo, piel, estilo) {
    piel = piel || '#e2b48a';
    // cuello
    ctx.fillStyle = piel; ctx.fillRect(x - r * 0.38, y + r * 0.6, r * 0.76, r * 0.6); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x - r * 0.38, y + r * 0.6, r * 0.76, r * 0.6);
    // orejas
    elipse(x - r * 0.98, y + r * 0.1, r * 0.2, r * 0.3, piel); elipse(x + r * 0.98, y + r * 0.1, r * 0.2, r * 0.3, piel);
    elipse(x, y, r * 0.92, r * 1.06, piel);
    ctx.fillStyle = gr(x - r * 0.3, y - r * 0.35, r * 0.3, r * 1.15, [[0, 'rgba(255,240,220,.18)'], [0.6, 'rgba(120,70,45,0)'], [1, 'rgba(110,60,40,.45)']]);
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.92, r * 1.06, 0, 0, 7); ctx.fill();
    var pg = gr(x - r * 0.3, y - r * 0.7, r * 0.1, r * 1.4, [[0, aclarar(pelo)], [1, pelo]]);
    ctx.fillStyle = pg;
    if (dir === 'back') {
      ctx.beginPath(); ctx.ellipse(x, y - r * 0.08, r * 0.98, r * 1.04, 0, 0, 7); ctx.fill();
      if (estilo === 'largo') { camino([[x - r, y], [x + r, y], [x + r * 1.05, y + r * 2.1], [x - r * 1.05, y + r * 2.1]]); ctx.fill(); }
      if (estilo === 'calvo') { ctx.fillStyle = gr(x, y - r * 0.5, 0, r * 0.8, [[0, piel], [1, 'rgba(0,0,0,0)']]); ctx.beginPath(); ctx.ellipse(x, y - r * 0.45, r * 0.7, r * 0.5, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 0.7; for (var k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * r * 0.25, y - r * 0.9); ctx.quadraticCurveTo(x + k * r * 0.35, y, x + k * r * 0.3, y + r * 0.8); ctx.stroke(); }
    } else {
      ctx.beginPath(); ctx.ellipse(x, y - r * 0.42, r * 0.98, r * 0.66, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(x - r * 0.98, y - r * 0.42, r * 0.22, r * 0.7); ctx.fillRect(x + r * 0.76, y - r * 0.42, r * 0.22, r * 0.7);
      elipse(x - r * 0.36, y + r * 0.08, r * 0.13, r * 0.16, '#2a1a10'); elipse(x + r * 0.36, y + r * 0.08, r * 0.13, r * 0.16, '#2a1a10');
      linea(x - r * 0.5, y - r * 0.18, x - r * 0.2, y - r * 0.2, 'rgba(50,30,15,.7)', 0.9); linea(x + r * 0.2, y - r * 0.2, x + r * 0.5, y - r * 0.18, 'rgba(50,30,15,.7)', 0.9);
      linea(x - r * 0.04, y + r * 0.15, x - r * 0.1, y + r * 0.42, 'rgba(120,60,40,.45)', 0.9);
      linea(x - r * 0.24, y + r * 0.62, x + r * 0.24, y + r * 0.62, 'rgba(140,60,50,.8)', 1.1);
      elipse(x - r * 0.55, y + r * 0.4, r * 0.18, r * 0.1, 'rgba(220,110,90,.25)'); elipse(x + r * 0.55, y + r * 0.4, r * 0.18, r * 0.1, 'rgba(220,110,90,.25)');
    }
  }
  function aclarar(c) {
    var n = parseInt(c.slice(1), 16), r = (n >> 16) + 40, g = ((n >> 8) & 255) + 34, b = (n & 255) + 28;
    return 'rgb(' + Math.min(255, r) + ',' + Math.min(255, g) + ',' + Math.min(255, b) + ')';
  }

  function drawMonaguillo(q) {
    conEscala(q.x, q.y, escalaY(q.y), function () { monaguillo(q); });
  }
  function monaguillo(q) {
    var gk = q.anim && q.anim.tipo === 'genu' ? Math.sin(q.anim.t / q.anim.dur * PI) : 0;
    var x = q.x, y = q.y, kn = q.kneel || gk > 0.35, bob = q.mov ? Math.abs(Math.sin(q.walk)) * 2 : 0, sw = q.mov ? Math.sin(q.walk) : 0;
    var bow = q.bow > 0 ? Math.sin(Math.min(1, q.bow / 400) * Math.PI) : 0;
    var Ht = kn ? 60 : 86, top = y - Ht - bob + bow * 6, piel = '#e7bf9a';
    sombra(x, y, 17);
    var hombro = top + 20, cad = kn ? y - 24 : y - 40;
    if (!q.traje) {
      if (!kn) {
        tela([[x - 11, cad], [x - 1, cad], [x - 2 + sw * 4, y - 3], [x - 10 + sw * 4, y - 3]], '#3c5a8a', '#1e2e4a', x - 12, x);
        tela([[x + 1, cad], [x + 11, cad], [x + 10 - sw * 4, y - 3], [x + 2 - sw * 4, y - 3]], '#3c5a8a', '#1e2e4a', x, x + 12);
        elipse(x - 6 + sw * 4, y - 2, 6.5, 3, '#f2f2f2'); elipse(x + 6 - sw * 4, y - 2, 6.5, 3, '#f2f2f2');
      } else { tela([[x - 12, cad], [x + 12, cad], [x + 13, y - 2], [x - 13, y - 2]], '#3c5a8a', '#1e2e4a', x - 13, x + 13); elipse(x - 8, y - 2, 6, 3, '#f2f2f2'); elipse(x + 8, y - 2, 6, 3, '#f2f2f2'); }
      tela([[x - 13, hombro], [x + 13, hombro], [x + 14, cad + 4], [x - 14, cad + 4]], '#b8463a', '#6a2018', x - 14, x + 14);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x - 14, cad, 28, 4);
      brazos(x, hombro, sw, '#b8463a', '#6a2018', piel, 13, q);
    } else {
      // sotana roja hasta los pies
      tela([[x - 12, hombro], [x + 12, hombro], [x + (kn ? 16 : 17), y - 2], [x - (kn ? 16 : 17), y - 2]], '#9a1e28', '#4a0a10', x - 17, x + 17);
      pliegues(x, cad, y - 3, 5, 26, 0.18);
      if (!kn) { elipse(x - 6 + sw * 3, y - 1.5, 6, 2.6, '#161010'); elipse(x + 6 - sw * 3, y - 1.5, 6, 2.6, '#161010'); }
      // roquete blanco con encaje
      var hem = kn ? y - 12 : y - 32;
      tela([[x - 13, hombro - 1], [x + 13, hombro - 1], [x + 21, hem], [x - 21, hem]], '#fbf8f0', '#cfc8b6', x - 21, x + 21);
      pliegues(x, hombro + 8, hem, 6, 34, 0.1);
      ctx.fillStyle = 'rgba(250,246,236,.85)'; for (var i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x - 20 + i * 5, hem, 2.6, 0, Math.PI); ctx.fill(); }
      ctx.fillStyle = 'rgba(154,30,40,.35)'; for (var j = 0; j < 9; j++) ctx.fillRect(x - 19 + j * 5, hem - 5, 2, 3);
      brazos(x, hombro, sw, '#fbf8f0', '#cfc8b6', piel, 13, q, true);
      // cuello de la sotana
      ctx.fillStyle = '#7a1018'; ctx.fillRect(x - 5, hombro - 3, 10, 4);
    }
    cabeza(x, top + 10, 9.5, q.dir, '#3a2616', piel);
    if (q.traje && q.dir !== 'back') { ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, hombro - 2.5, 6, 2); }
    // objeto en mano
    var it = q.item; if (it) {
      var hx = x + 17, hy = hombro + 22;
      if (it === 'cingulo') { ctx.strokeStyle = '#fbf6ea'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(hx - 4, hy); ctx.bezierCurveTo(hx + 2, hy + 14, hx + 8, hy + 2, hx + 6, hy + 16); ctx.stroke(); elipse(hx + 6, hy + 17, 2.4, 3.4, '#e8dcbc'); }
      if (it === 'vinajeras') vinajeras(hx, hy + 6);
      if (it === 'aguamanil') aguamanil(hx + 2, hy + 6);
      if (it === 'bandeja') bandeja(hx + 4, hy - 2, q.tend > 0 ? -0.15 : 0);
      if (it === 'campanilla') campanillaDraw(hx, hy - 2 - (q.ring > 0 ? 6 : 0), q.ring > 0 ? Math.sin(q.ring / 30) * 0.5 : 0);
    }
    if (q.ring > 0) { var a = q.ring / 500; ctx.strokeStyle = 'rgba(255,225,130,' + (a * 0.7) + ')'; ctx.lineWidth = 1.5; for (var w = 0; w < 3; w++) { ctx.beginPath(); ctx.arc(x + 17, hombro + 14, 8 + w * 7 + (1 - a) * 14, -0.9, 0.9); ctx.stroke(); } }
  }
  function brazos(x, hombro, sw, c1, c2, piel, ancho, q, mangaAncha) {
    var lleva = q && q.item, lx = x - ancho - 2, rx = x + ancho + 2;
    var ly = hombro + 26 + (q && q.mov ? sw * 3 : 0), ry = lleva ? hombro + 22 : hombro + 26 - (q && q.mov ? sw * 3 : 0), rxx = lleva ? rx + 3 : rx;
    var mw = mangaAncha ? 8 : 6;
    tela([[x - ancho + 1, hombro + 1], [x - ancho - 4, hombro + 4], [lx - mw / 2, ly - 4], [lx + mw / 2, ly - 4]], c1, c2, lx - 6, x - ancho + 2);
    tela([[x + ancho - 1, hombro + 1], [x + ancho + 4, hombro + 4], [rxx + mw / 2, ry - 4], [rxx - mw / 2, ry - 4]], c1, c2, x + ancho - 2, rxx + 6);
    mano(lx, ly, piel); mano(rxx, ry, piel);
  }

  function drawSacerdote(s, t) { conEscala(s.x, s.y, escalaY(s.y), function () { sacerdote(s, t); }); }
  function sacerdote(s, t) {
    var x = s.x, y = s.y, bob = s.mov ? Math.abs(Math.sin(s.walk)) * 2 : 0, Ht = 100, top = y - Ht - bob, piel = '#e2b48a', hombro = top + 22;
    sombra(x, y, 22);
    // alba con encaje
    tela([[x - 15, hombro], [x + 15, hombro], [x + 24, y - 2], [x - 24, y - 2]], '#fbf8f0', '#cdc5b0', x - 24, x + 24);
    pliegues(x, hombro + 30, y - 3, 7, 42, 0.12);
    ctx.fillStyle = 'rgba(250,246,236,.8)'; for (var i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(x - 22.5 + i * 5, y - 10, 2.5, 0, Math.PI); ctx.fill(); }
    ctx.globalAlpha = 0.22; ctx.fillStyle = '#7a6a50'; for (var j = 0; j < 20; j++) ctx.fillRect(x - 22 + j * 2.3, y - 22 + (j % 2) * 3, 1, 9); ctx.globalAlpha = 1;
    elipse(x - 8, y - 1, 7, 2.6, '#111'); elipse(x + 8, y - 1, 7, 2.6, '#111');
    var ph = s.pose, arriba = ph === 'hostia' || ph === 'caliz';
    // mangas del alba (detrás de la casulla)
    if (ph === 'manos') {
      tela([[x - 14, hombro + 4], [x - 14, hombro + 14], [x - 40, hombro + 14], [x - 40, hombro + 6]], '#fbf8f0', '#cdc5b0', x - 40, x - 14);
      tela([[x + 14, hombro + 4], [x + 14, hombro + 14], [x + 40, hombro + 14], [x + 40, hombro + 6]], '#fbf8f0', '#cdc5b0', x + 14, x + 40);
      mano(x - 42, hombro + 10, piel); mano(x + 42, hombro + 10, piel);
    } else if (arriba) {
      tela([[x - 14, hombro + 8], [x - 6, hombro + 4], [x - 6, top - 14], [x - 13, top - 12]], '#fbf8f0', '#cdc5b0', x - 14, x - 6);
      tela([[x + 14, hombro + 8], [x + 6, hombro + 4], [x + 6, top - 14], [x + 13, top - 12]], '#fbf8f0', '#cdc5b0', x + 6, x + 14);
    }
    if (s.vestido) {
      // casulla de guitarra con damasco y columna de oro
      var vs = [[-16, 0], [-20, 12], [-14, 30], [-13, 46], [-21, 62], [-23, 74], [0, 77], [23, 74], [21, 62], [13, 46], [14, 30], [20, 12], [16, 0]];
      var pts = vs.map(function (v) { return [x + v[0], hombro - 2 + v[1]]; });
      tela(pts, '#2f6e40', '#163a20', x - 23, x + 23);
      ctx.save(); camino(pts); ctx.clip(); ctx.globalAlpha = 0.16;
      for (var dy = hombro; dy < hombro + 80; dy += 7) for (var dx = x - 24 + ((dy - hombro) / 7 % 2) * 3.5; dx < x + 24; dx += 7) poly([[dx, dy - 2.4], [dx + 2.2, dy], [dx, dy + 2.4], [dx - 2.2, dy]], '#f0d070');
      ctx.globalAlpha = 1; ctx.restore();
      ctx.strokeStyle = ORO(hombro, hombro + 80); ctx.lineWidth = 1.8; camino(pts); ctx.stroke();
      ctx.fillStyle = ORO_H(x - 5, x + 5); ctx.fillRect(x - 5, hombro - 2, 10, 78); ctx.fillRect(x - 15, hombro + 10, 30, 8);
      ctx.fillStyle = 'rgba(122,30,40,.65)'; ctx.fillRect(x - 2, hombro + 2, 4, 70); ctx.fillRect(x - 12, hombro + 12.5, 24, 3);
    } else {
      ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x - 15, hombro + 34, 30, 3);
      if (!arriba && ph !== 'manos') brazos(x, hombro, 0, '#fbf8f0', '#cdc5b0', piel, 14, null, true);
    }
    if (s.vestido && !arriba && ph !== 'manos') { mano(x - 20, hombro + 52, piel); mano(x + 20, hombro + 52, piel); }
    // amito al cuello
    ctx.fillStyle = '#fbf8f0'; ctx.fillRect(x - 8, hombro - 6, 16, 6);
    cabeza(x, top + 10, 10, 'back', '#8a8580', piel, 'calvo');
    if (ph === 'hostia') {
      mano(x - 7, top - 16, piel); mano(x + 7, top - 16, piel);
      halo(x, top - 26, 46, '255,230,160', 0.5 + Math.sin(t / 150) * 0.08);
      circ(x, top - 26, 9.5, '#fffdf2'); ctx.strokeStyle = 'rgba(190,170,120,.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, top - 26, 7, 0, 7); ctx.stroke();
      linea(x, top - 31, x, top - 21, 'rgba(170,140,80,.7)', 1); linea(x - 4, top - 26, x + 4, top - 26, 'rgba(170,140,80,.7)', 1);
    } else if (ph === 'caliz') {
      mano(x - 6, top - 13, piel); mano(x + 6, top - 13, piel);
      halo(x, top - 30, 46, '255,230,160', 0.45 + Math.sin(t / 150) * 0.08);
      camino([[x - 9, top - 40], [x + 9, top - 40], [x + 7, top - 30], [x + 2, top - 26], [x - 2, top - 26], [x - 7, top - 30]]); ctx.fillStyle = ORO_H(x - 9, x + 9); ctx.fill();
      ctx.fillStyle = ORO_H(x - 2, x + 2); ctx.fillRect(x - 1.6, top - 26, 3.2, 10); elipse(x, top - 21, 3, 1.6, '#d8b860'); elipse(x, top - 15, 7, 2, ORO_H(x - 7, x + 7));
    }
  }

  function drawFiel(q) {
    var y0 = q.fila ? 528 : 488, k = q.fila ? 1.06 : 0.92, alz = q.h * 24 * k, cabY = y0 - 28 * k - alz, ancho = 16 * k;
    var cuerpoH = 24 * k + alz, top = y0 - cuerpoH, piel = PIEL[q.piel || 0];
    tela([[q.x - ancho, y0 + 6], [q.x - ancho + 1, top + 8], [q.x - ancho * 0.6, top + 2], [q.x + ancho * 0.6, top + 2], [q.x + ancho - 1, top + 8], [q.x + ancho, y0 + 6]], q.c, oscurecer(q.c), q.x - ancho, q.x + ancho);
    linea(q.x, top + 6, q.x, y0 + 6, 'rgba(0,0,0,.15)', 1);
    var bajo = q.h < -0.05 ? 4 : 0;
    cabeza(q.x, cabY + bajo, 8.5 * k, 'back', q.pelo, piel, q.sexo === 1 ? 'largo' : q.sexo === 2 && q.pelo === '#9a9a9a' ? 'calvo' : null);
    if (q.mantilla) {
      ctx.save(); ctx.globalAlpha = 0.82; var r = 9.5 * k, cy = cabY + bajo;
      ctx.beginPath(); ctx.moveTo(q.x - r * 1.0, cy + r * 1.7); ctx.quadraticCurveTo(q.x - r * 1.15, cy - r * 1.3, q.x, cy - r * 1.1); ctx.quadraticCurveTo(q.x + r * 1.15, cy - r * 1.3, q.x + r * 1.0, cy + r * 1.7); ctx.closePath();
      ctx.fillStyle = q.mantilla; ctx.fill(); ctx.globalAlpha = 0.3; ctx.strokeStyle = q.mantilla === '#111' ? '#555' : '#fff'; ctx.lineWidth = 0.6;
      for (var i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(q.x - r * 0.9 + i * r * 0.36, cy + r * 1.62, r * 0.18, 0, Math.PI); ctx.stroke(); }
      ctx.restore();
    }
  }
  function oscurecer(c) { var n = parseInt(c.slice(1), 16); return 'rgb(' + ((n >> 16) * 0.45 | 0) + ',' + (((n >> 8) & 255) * 0.45 | 0) + ',' + ((n & 255) * 0.45 | 0) + ')'; }
  function banco(y, alto) {
    ctx.fillStyle = gl(0, y, 0, y + alto, [[0, '#7a4a24'], [0.12, '#4a2810'], [1, '#1e0e06']]); ctx.fillRect(0, y, W, alto);
    ctx.fillStyle = 'rgba(255,210,150,.25)'; ctx.fillRect(0, y, W, 1.5);
    ctx.globalAlpha = 0.12; for (var v = 0; v < 6; v++) linea(0, y + 4 + v * 5, W, y + 5 + v * 5, '#000', 0.8); ctx.globalAlpha = 1;
    // pasillo central y remates tallados
    [[454, 506]].forEach(function (p) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(p[0], y, p[1] - p[0], alto); });
    [446, 514].forEach(function (x) {
      ctx.fillStyle = MADERA(x - 8, x + 8); ctx.beginPath(); ctx.moveTo(x - 8, y + alto); ctx.lineTo(x - 8, y - 6); ctx.quadraticCurveTo(x, y - 14, x + 8, y - 6); ctx.lineTo(x + 8, y + alto); ctx.fill();
      circ(x, y - 2, 3, 'rgba(255,210,150,.25)');
    });
  }
  function reclinatorioDraw(x, y) {
    conEscala(x, y, escalaY(y), function () {
      sombra(x, y + 6, 26);
      ctx.fillStyle = gl(x - 26, 0, x + 26, 0, [[0, '#2a1810'], [0.5, '#6a4026'], [1, '#2a1810']]); ctx.fillRect(x - 26, y - 34, 52, 6); ctx.fillRect(x - 24, y - 30, 4, 30); ctx.fillRect(x + 20, y - 30, 4, 30);
      ctx.fillStyle = '#4a2a1a'; ctx.fillRect(x - 22, y - 26, 44, 20);
      ctx.fillStyle = '#8a1c22'; ctx.fillRect(x - 25, y + 2, 50, 6);
    });
  }
  function drawNPC(n) {
    conEscala(n.x, n.y, escalaY(n.y), function () {
      var x = n.x, y = n.y, bob = (n.est === 'va' || n.est === 'vuelve') ? Math.abs(Math.sin(n.w / 120)) * 2 : 0, sw = (n.est === 'va' || n.est === 'vuelve') ? Math.sin(n.w / 120) * 3 : 0;
      var rec = n.est === 'recibe' || n.est === 'espera', top = y - 80 - bob + (rec ? 22 : 0), piel = PIEL[n.piel || 1];
      sombra(x, y, 14);
      if (!rec) tela([[x - 10, y - 34], [x - 1, y - 34], [x - 2 + sw, y - 2], [x - 9 + sw, y - 2]], '#3a3a44', '#16161c', x - 10, x);
      if (!rec) { tela([[x + 1, y - 34], [x + 10, y - 34], [x + 9 - sw, y - 2], [x + 2 - sw, y - 2]], '#3a3a44', '#16161c', x, x + 10);
      elipse(x - 5 + sw, y - 1.5, 5.5, 2.4, '#111'); elipse(x + 5 - sw, y - 1.5, 5.5, 2.4, '#111'); }
      tela([[x - 13, top + 20], [x + 13, top + 20], [x + 15, rec ? y - 4 : y - 30], [x - 15, rec ? y - 4 : y - 30]], n.c, oscurecer(n.c), x - 15, x + 15);
      if (rec) { mano(x - 3, top + 34, piel); mano(x + 3, top + 35, piel); tela([[x - 13, top + 22], [x - 16, top + 26], [x - 4, top + 36], [x - 2, top + 32]], n.c, oscurecer(n.c), x - 16, x); tela([[x + 13, top + 22], [x + 16, top + 26], [x + 4, top + 36], [x + 2, top + 32]], n.c, oscurecer(n.c), x, x + 16); }
      else brazos(x, top + 20, sw / 3, n.c, oscurecer(n.c), piel, 12, null);
      cabeza(x, top + 10, 9, rec ? 'front' : 'back', n.pelo, piel);
      if (n.est === 'recibe') { ctx.fillStyle = 'rgba(255,250,235,.9)'; ctx.font = 'italic 11px Literata, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('Amén', x, top - 6); }
    });
  }

  /* ---------- Bucle de dibujo ---------- */
  function listo(p, q) {
    if (!p) return false;
    if (p.tipo === 'ritmo') return true;
    if (p.tipo === 'comunion') return dentro(q, 'comulgatorio');
    if (p.tipo === 'salida') return dentro(q, 'puerta') && ST.s.x < 300;
    if (p.zona === 'sacerdote') return Math.abs(q.x - ST.s.x) < 90 && Math.abs(q.y - ST.s.y) < 60;
    return dentro(q, p.zona) && (!p.req || q.item === p.req);
  }
  // Etiqueta pequeña con la acción disponible, encima del monaguillo
  function ventana(p) {
    if (!p || p.tipo !== 'ritmo' || !ST.pst) return false;
    var now = performance.now() - ST.pst.t0;
    return p.cues.some(function (c, k) { return ST.pst.lh[k] === undefined && now >= c.t - 250 && now <= c.t + c.w; });
  }
  function etiqueta(p, q, ver, t, alto, cx) {
    if (!(p && ver && q.lock < 5000 && !(q.lock > 0 && p.tipo !== 'ritmo'))) return;
    var lab = p.tipo === 'ritmo' ? p.tecla : p.acc, ahora = ventana(p);
    if (p.tipo === 'ritmo') lab = ahora ? '¡Ahora! ' + lab : 'Espera el gesto… ' + lab;
    if (p.veces) lab = p.acc2[ST.pst.veces] || lab;
    ctx.font = '600 12px Literata, Georgia, serif'; var tw = ctx.measureText(lab).width, w = tw + 34;
    var bx = clamp((cx === undefined ? q.x : cx) - w / 2, 4, W - w - 4), by = clamp(alto, 4, H - 30) + Math.sin(t / 260) * 2;
    ctx.globalAlpha = p.tipo === 'ritmo' && !ahora ? 0.6 : 0.95; ctx.fillStyle = ahora ? 'rgba(120,70,10,.92)' : 'rgba(18,10,12,.78)';
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, w, 22, 11); else ctx.rect(bx, by, w, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(214,184,108,.8)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#d6b86c'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx + 4, by + 3, 17, 16, 4); else ctx.rect(bx + 4, by + 3, 17, 16); ctx.fill();
    ctx.fillStyle = '#1e1208'; ctx.textAlign = 'center'; ctx.font = '700 11px Literata, Georgia, serif'; ctx.fillText('E', bx + 12.5, by + 15);
    ctx.fillStyle = '#f4ead2'; ctx.textAlign = 'left'; ctx.font = '600 12px Literata, Georgia, serif'; ctx.fillText(lab, bx + 27, by + 15.5);
    ctx.globalAlpha = 1;
  }
  function dibujar(t) {
    if (r3d) {
      var p3 = (ST.i >= 0 && ST.i < PASOS.length && jugando) ? PASOS[ST.i] : null, v3 = listo(p3, ST.p);
      r3d.frame(ST, PASOS, ZONAS, t, { ver: v3, camara: p3 && p3.tipo === 'ritmo' ? 'altar' : null, sacristia: ST.p.x < MURO });
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      var pr = r3d.proyectar(ST.p.x, ST.p.y, ST.p.kneel ? 1.25 : 1.6);
      if (pr) etiqueta(p3, ST.p, v3, t, pr.y - 34, pr.x);
      return;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (bg) ctx.drawImage(bg, 0, 0);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    luces(t);
    // campanilla en la grada (si no la has cogido)
    if (!(ST && (ST.i > 12 || (ST.p.item === 'campanilla')))) campanillaDraw(318, 333, 0);
    var lista = [];
    lista.push({ y: 345, f: function () { sedeDraw(255, 345); } });
    lista.push({ y: 350, f: function () { ambonDraw(758, 350); } });
    lista.push({ y: 362, f: function () { mesaDraw(72, 362, ST.i <= 2); } });
    lista.push({ y: 362, f: function () { credenciaDraw(845, 362); } });
    if (ST.i >= 14 && ST.i <= 16) lista.push({ y: 362, f: function () { reclinatorioDraw(480, 362); } });
    lista.push({ y: ST.s.y, f: function () { drawSacerdote(ST.s, t); } });
    lista.push({ y: ST.p.y, f: function () { drawMonaguillo(ST.p); } });
    ST.npc.forEach(function (n) { lista.push({ y: n.y, f: function () { drawNPC(n); } }); });
    // indicador de destino: una luz suave en el suelo
    var p = (ST.i >= 0 && ST.i < PASOS.length && jugando) ? PASOS[ST.i] : null, q = ST.p, ver = listo(p, q);
    if (p) {
      var z = p.zona === 'sacerdote' ? { x0: ST.s.x - 40, x1: ST.s.x + 40, y0: ST.s.y - 10, y1: ST.s.y + 10 } : ZONAS[p.zona];
      if (z && p.tipo !== 'ritmo' && !ver) {
        var zx = (z.x0 + z.x1) / 2, zy = (z.y0 + z.y1) / 2 + 8, puls = 0.75 + Math.sin(t / 260) * 0.25;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = gr(zx, zy, 2, (z.x1 - z.x0) * 0.55, [[0, 'rgba(255,215,120,' + (0.32 * puls) + ')'], [1, 'rgba(255,215,120,0)']]);
        ctx.beginPath(); ctx.ellipse(zx, zy, (z.x1 - z.x0) * 0.55, (z.y1 - z.y0) * 0.38, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,225,150,' + (0.35 * puls) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(zx, zy, (z.x1 - z.x0) * 0.4, (z.y1 - z.y0) * 0.26, 0, 0, 7); ctx.stroke();
        ctx.restore();
      }
    }
    lista.sort(function (a, b) { return a.y - b.y; });
    lista.forEach(function (o) { o.f(); });
    // fieles y bancos al frente
    ST.fieles.filter(function (f) { return !f.fila; }).forEach(function (f) { drawFiel(f); });
    banco(494, 46);
    ST.fieles.filter(function (f) { return f.fila; }).forEach(function (f) { drawFiel(f); });
    banco(531, 12);
    // velo de luz (viñeta)
    if (velo) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(velo, 0, 0); ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); }
    etiqueta(p, q, ver, t, q.y - (q.kneel ? 66 : 92) * escalaY(q.y) - 30);
  }
  function ciclo(ts) {
    if (!jugando) return;
    var dt = Math.min(50, ts - ultimo); ultimo = ts;
    actualizar(dt); dibujar(ts);
    raf = requestAnimationFrame(ciclo);
  }

  /* ---------- Pantallas ---------- */
  function ajustarCanvas() {
    var dpr = Math.min(2, window.devicePixelRatio || 1), r = $('g-lienzo').getBoundingClientRect(), w = Math.max(320, Math.round(r.width));
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * 9 / 16 * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    if (r3d) r3d.resize(); else prepararEscena();
  }
  // El motor 3D (three.js) se descarga y prepara solo al pulsar «Comenzar» (o antes, en segundo plano,
  // cuando la página está tranquila): así la página abre ligera y el 2D no lo necesita nunca.
  var preparando = false;
  // Pantalla de carga: barra con el avance real de cada etapa. Tapa solo el lienzo mientras se
  // prepara (antes de empezar); durante la partida no hay nada encima de la escena.
  function avisarCarga(pct, texto) {
    var b = $('g-carga-barra'), t = $('g-carga-texto'), n = $('g-carga-pct');
    if (b) b.style.transform = 'scaleX(' + Math.max(0.02, pct / 100) + ')';
    if (t && texto) t.textContent = texto + '…';
    if (n) n.textContent = Math.round(pct) + ' %';
    var c = $('g-preparando'); if (c) c.setAttribute('aria-valuenow', Math.round(pct));
  }
  // Canto gregoriano (Salve Regina, Verbum Gloriae) mientras carga el juego; se apaga con fundido al terminar.
  var canto = null, cantoT = 0;
  function cantoCarga(on) {
    clearInterval(cantoT);
    if (on) {
      if (!sonido) return;
      try {
        if (!canto) { canto = new Audio('/apologetica/audio/salve-regina.mp3'); canto.loop = true; canto.preload = 'auto'; }
        canto.volume = 0.7; var pr = canto.play(); if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
    } else if (canto) {
      cantoT = setInterval(function () {
        if (canto.volume > 0.08) canto.volume = Math.max(0, canto.volume - 0.08);
        else { canto.pause(); canto.currentTime = 0; clearInterval(cantoT); }
      }, 90);
    }
  }
  function preparar3D() {
    if (r3d || pedir2D || !window.__cargar3d) return Promise.resolve(false);
    preparando = true; $('g-juego').classList.add('g-cargando'); cantoCarga(true);
    $('g-inicio').hidden = true; $('g-fin').hidden = true; $('g-juego').hidden = false; $('g-preparando').hidden = false;
    if (!pc) $('g-lienzo').scrollIntoView({ block: 'center' });
    avisarCarga(4, 'Descargando el motor 3D');
    nuevaPartida(); // la misma gente que habrá al empezar: así se prepara ya en la pantalla de carga
    return window.__cargar3d().then(function () {
      var R3 = window.__render3d;
      if (!R3 || !R3.soportado()) return false;
      avisarCarga(10, 'Abriendo la iglesia');
      return R3.initAsync($('g-lienzo'), ST, avisarCarga).then(function (ok) {
        if (ok) { r3d = R3; $('g-lienzo').classList.add('con-3d'); }
        return ok;
      });
    }).catch(function () { return false; }).then(function (ok) {
      preparando = false; $('g-preparando').hidden = true; $('g-juego').classList.remove('g-cargando'); cantoCarga(false); return ok;
    });
  }
  function empezar() {
    if (preparando) return;
    if (!r3d && !pedir2D && window.__cargar3d) { preparar3D().then(arrancar); return; }
    arrancar();
  }
  function arrancar() {
    nuevaPartida(); $('g-inicio').hidden = true; $('g-fin').hidden = true; $('g-juego').hidden = false;
    $('g-pts').textContent = '0'; $('g-voz').innerHTML = ''; $('g-avisos').innerHTML = '';
    $('g-graficos').textContent = 'Gráficos: ' + (r3d ? '3D' : '2D');
    ajustarCanvas(); jugando = true; ultimo = performance.now(); ac();
    iniciarPaso(0);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(ciclo);
    if (!pc) $('g-lienzo').scrollIntoView({ block: 'center' });
  }
  function terminar() {
    jugando = false; cancelAnimationFrame(raf); salirPC();
    var max = PASOS.length * 100 + 6 * 40 + 60, pct = ST.pts / max;
    var rango = pct > 0.9 ? 'Maestro de ceremonias' : pct > 0.7 ? 'Monaguillo ejemplar' : pct > 0.45 ? 'Aspirante' : 'Recién llegado';
    var nuevo = ST.pts > mejor; if (nuevo) { mejor = ST.pts; try { localStorage.setItem(KEY, String(mejor)); } catch (e) {} }
    $('g-juego').hidden = true; var f = $('g-fin'); f.hidden = false;
    f.innerHTML = '<h2>Misa terminada: ' + rango + '</h2><p class="g-big">' + ST.pts + ' puntos</p><p>' + ST.errores.length + ' fallos' + (nuevo ? ' · nueva mejor marca' : '') + '. Demos gracias a Dios.</p>' +
      (ST.errores.length ? '<h3>Para repasar</h3><ul class="g-res">' + ST.errores.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' : '<p>No has cometido ningún fallo. ¡Impecable!</p>') +
      '<div class="g-acc"><button class="boton" id="g-otra" type="button">Servir otra vez</button><a class="boton secundario" href="/apologetica/vivir-la-misa">Modo repaso (preguntas)</a><a class="boton secundario" href="/apologetica/monaguillos">Guía del monaguillo</a></div>';
    $('g-otra').addEventListener('click', empezar);
    f.scrollIntoView({ block: 'start' });
  }
  function salir() { salirPC(); jugando = false; cancelAnimationFrame(raf); $('g-juego').hidden = true; $('g-fin').hidden = true; $('g-inicio').hidden = false; }

  /* ---------- Pantalla completa ----------
     Con Fullscreen API (Android, ordenador, iPad) se oculta también la interfaz del navegador. En iPhone
     no existe para una página: el juego ocupa toda la ventana con CSS («casi pantalla completa»). */
  var pc = false;
  function elementoFS() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function marcarPC(on) {
    pc = on;
    $('g-juego').classList.toggle('g-pc', on);
    document.documentElement.classList.toggle('g-pc-activo', on);
    var b = $('g-pc'); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = on ? 'Salir de pantalla completa' : 'Pantalla completa';
    b.querySelector('.g-pc-txt').textContent = on ? ' Salir de pantalla completa' : ' Pantalla completa';
    if (jugando) ajustarCanvas();
  }
  function entrarPC() {
    if (pc) return;
    var el = $('g-juego'), pedir = el.requestFullscreen || el.webkitRequestFullscreen;
    marcarPC(true);
    if (pedir) {
      try { var pr = pedir.call(el, { navigationUI: 'hide' }); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
    } else {
      window.scrollTo(0, 0);
      toast('En iPhone, Safari no deja ocultar del todo su barra. Para verlo sin ella, añade la web a la pantalla de inicio (Compartir → Añadir a pantalla de inicio).');
    }
  }
  function salirPC() {
    if (!pc) return;
    marcarPC(false);
    if (elementoFS()) { var f = document.exitFullscreen || document.webkitExitFullscreen; try { var pr = f.call(document); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
  }
  function cambioFS() { if (!elementoFS() && pc) marcarPC(false); else if (jugando) ajustarCanvas(); }
  document.addEventListener('fullscreenchange', cambioFS);
  document.addEventListener('webkitfullscreenchange', cambioFS);
  $('g-pc').addEventListener('click', function () { if (pc) salirPC(); else entrarPC(); });
  $('g-empezar-pc').addEventListener('click', function () {
    // el elemento tiene que estar visible al pedir la pantalla completa (y dentro del mismo clic)
    $('g-inicio').hidden = true; $('g-fin').hidden = true; $('g-juego').hidden = false;
    entrarPC(); empezar();
  });
  document.addEventListener('keydown', function (e) { if (pc && e.key === 'Escape' && !elementoFS()) salirPC(); });

  /* ---------- Entrada ---------- */
  var MAPA = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', A: 'left', D: 'right', W: 'up', S: 'down' };
  function accion() { if (!jugando) return; ac(); if (PASOS[ST.i] && PASOS[ST.i].tipo === 'salida') actuarSalida(); else actuar(); }
  document.addEventListener('keydown', function (e) {
    if (!jugando || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = MAPA[e.key];
    if (k) { keys[k] = 1; e.preventDefault(); }
    else if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') { if (!e.repeat) accion(); e.preventDefault(); }
  });
  document.addEventListener('keyup', function (e) { var k = MAPA[e.key]; if (k) keys[k] = 0; });
  window.addEventListener('blur', function () { keys.left = keys.right = keys.up = keys.down = 0; });
  Array.prototype.forEach.call(document.querySelectorAll('#g-mando button'), function (b) {
    var k = b.dataset.k;
    var on = function (e) { e.preventDefault(); if (k === 'act') accion(); else keys[k] = 1; };
    var off = function (e) { e.preventDefault(); if (k !== 'act') keys[k] = 0; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  $('g-empezar').addEventListener('click', empezar);
  $('g-salir').addEventListener('click', salir);
  $('g-graficos').addEventListener('click', function () { location.search = pedir2D ? '' : '?graficos=2d'; });
  $('g-sonido').addEventListener('click', function () { sonido = !sonido; this.textContent = 'Sonido: ' + (sonido ? 'sí' : 'no'); this.setAttribute('aria-pressed', sonido); });
  window.addEventListener('resize', function () { if (jugando) ajustarCanvas(); });
  // El hueco de la escena puede cambiar sin que cambie la ventana (pantalla completa, giro del móvil).
  if (window.ResizeObserver) {
    var anchoPrevio = 0;
    new ResizeObserver(function (ent) {
      var w = Math.round(ent[0].contentRect.width);
      if (w !== anchoPrevio) { anchoPrevio = w; if (jugando) ajustarCanvas(); }
    }).observe($('g-lienzo'));
  }

  // Para pruebas automáticas
  window.__juego = { get tresD() { return !!r3d; }, get st() { return ST; }, PASOS: PASOS, ZONAS: ZONAS, accion: accion, get jugando() { return jugando; } };
})();
