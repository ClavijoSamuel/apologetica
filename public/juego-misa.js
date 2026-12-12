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
  function sCampana() { tono(1320, 1.2, 'sine', 0.14); tono(1980, 0.9, 'sine', 0.06); tono(2640, 0.5, 'sine', 0.03); }
  function sPaso() { tono(500, 0.07, 'square', 0.04); }

  /* ---------- Estado ---------- */
  var ST = null;          // partida
  var keys = { left: 0, right: 0, up: 0, down: 0 };
  var raf = 0, ultimo = 0, jugando = false;

  var ZONAS = {
    frente:     { x0: 380, x1: 580, y0: 385, y1: 452, nom: 'ante el altar' },
    puerta:     { x0: 30,  x1: 150, y0: 330, y1: 420, nom: 'la puerta de la sacristía' },
    mesa:       { x0: 150, x1: 280, y0: 330, y1: 420, nom: 'la mesa de la sacristía' },
    credencia:  { x0: 760, x1: 925, y0: 330, y1: 430, nom: 'la credencia' },
    ambon:      { x0: 610, x1: 720, y0: 350, y1: 450, nom: 'el ambón' },
    altar_der:  { x0: 545, x1: 640, y0: 350, y1: 450, nom: 'el lado derecho del altar' },
    grada:      { x0: 250, x1: 380, y0: 330, y1: 430, nom: 'la grada de la campanilla' },
    comulgatorio: { x0: 380, x1: 600, y0: 395, y1: 452, nom: 'el comulgatorio' }
  };
  var POS = { sacristia: [150, 400], altar: [480, 340], ambon: [745, 346] };
  function dentro(p, z) { z = ZONAS[z]; return p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1; }

  var OBJ_NOM = { cingulo: 'el cíngulo', vinajeras: 'las vinajeras', aguamanil: 'el aguamanil y la jofaina', campanilla: 'la campanilla', bandeja: 'la bandeja de comunión' };

  /* ---------- Guion ---------- */
  function Paso(o) { return o; }
  var PASOS = [
    Paso({ fase: 'Antes de la Misa', obj: 'Llegas a la iglesia. Ve ante el altar y haz genuflexión al sagrario.', zona: 'frente', acc: 'Genuflexión', voz: ['Narrador', 'Llegas con tiempo. En el sagrario, la lamparilla roja indica que Jesús está presente.'], porque: 'Saludamos a Jesús en el sagrario con genuflexión al llegar.', fin: function () { ST.p.lock = 900; ST.p.kneel = true; } }),
    Paso({ fase: 'Antes de la Misa', obj: 'Entra en la sacristía (a la izquierda) y ponte el traje de monaguillo.', zona: 'puerta', acc: 'Ponerte el traje', porque: 'Llegas pronto y te vistes con el traje de monaguillo, limpio y con las manos lavadas.', fin: function () { ST.p.traje = true; } }),
    Paso({ fase: 'Antes de la Misa', obj: 'Coge el cíngulo de la mesa de la sacristía.', zona: 'mesa', acc: 'Coger el cíngulo', da: 'cingulo', porque: 'El cíngulo es el cordón que ajusta el alba a la cintura.', voz: ['Sacerdote', 'Se está poniendo el alba. ¿Me pasas el cíngulo?'] }),
    Paso({ fase: 'Antes de la Misa', obj: 'Acércate al sacerdote y pásale el cíngulo doblado por la mitad.', zona: 'sacerdote', acc: 'Pasar el cíngulo', req: 'cingulo', quita: 'cingulo', porque: 'Se pasa doblado por la mitad, por la espalda, a la altura de la cintura. Después se coloca la estola y la casulla.', fin: function () { ST.s.vestido = true; ST.s.pose = 'normal'; } }),
    Paso({ fase: 'Ritos iniciales', obj: 'Procesión de entrada: camina delante del sacerdote hasta el altar y haz inclinación profunda.', zona: 'frente', acc: 'Inclinación profunda', sigue: true, porque: 'Los monaguillos preceden al sacerdote. Al llegar al altar, inclinación profunda a la vez que él.', voz: ['Pueblo', 'Canto de entrada… (todos de pie)'], ini: function () { setFieles('pie'); }, fin: function () { ST.p.bow = 700; ST.s.destino = POS.altar; ST.s.sigue = false; } }),
    Paso({ fase: 'Ritos iniciales', obj: 'Gloria: inclina la cabeza cada vez que se diga «Jesucristo».', tipo: 'ritmo', tecla: 'Inclinar la cabeza', porque: 'En el Gloria se inclina la cabeza al nombre de Jesús.',
      lineas: [[0, 'Pueblo', 'Gloria a Dios en el cielo, y en la tierra paz a los hombres que ama el Señor…'], [3800, 'Pueblo', 'Señor, Hijo único, <mark>Jesucristo</mark>…'], [7600, 'Pueblo', '…Tú solo Santo, tú solo Señor, tú solo Altísimo, <mark>Jesucristo</mark>, con el Espíritu Santo…']],
      cues: [{ t: 3800, w: 1700, anim: function () {}, hit: 'Bien: inclinación de cabeza al nombre de Jesús.', tarde: 'Has llegado tarde al nombre de Jesús.' }, { t: 7600, w: 1700, anim: function () {}, hit: 'Muy bien, otra vez al nombre de Jesús.', tarde: 'Se te pasó el segundo «Jesucristo».' }],
      onHit: function () { ST.p.bow = 600; } }),
    Paso({ fase: 'Liturgia de la Palabra', obj: 'Aleluya: el sacerdote va al ambón. Colócate a su lado y gírate hacia él.', zona: 'ambon', acc: 'Girarte hacia el ambón', porque: 'Con el Aleluya nos ponemos de pie y nos giramos hacia el ambón, donde se proclama el Evangelio.', voz: ['Pueblo', 'Aleluya, aleluya… (de pie)'], ini: function () { ST.s.destino = POS.ambon; setFieles('pie'); }, fin: function () { toast('El sacerdote proclama el Evangelio. Después, homilía (sentados).'); setFieles('sentado'); } }),
    Paso({ fase: 'Liturgia de la Palabra', obj: 'Credo: haz inclinación profunda en «y por obra del Espíritu Santo».', tipo: 'ritmo', tecla: 'Inclinación profunda', porque: 'En el Credo se hace inclinación profunda en «y por obra del Espíritu Santo se encarnó…»: Dios se hizo hombre.',
      ini: function () { setFieles('pie'); ST.s.destino = POS.altar; },
      lineas: [[0, 'Pueblo', 'Creo en un solo Dios, Padre todopoderoso, creador del cielo y de la tierra…'], [3600, 'Pueblo', '…que por nosotros, los hombres, y por nuestra salvación bajó del cielo, <mark>y por obra del Espíritu Santo se encarnó de María, la Virgen, y se hizo hombre</mark>.']],
      cues: [{ t: 3600, w: 2600, anim: function () {}, hit: 'Muy bien: inclinación profunda ante la Encarnación.', tarde: 'Se te pasó la inclinación profunda.' }],
      onHit: function () { ST.p.bow = 1200; } }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Presentación de los dones: coge las vinajeras en la credencia (a la derecha).', zona: 'credencia', acc: 'Coger las vinajeras', da: 'vinajeras', porque: 'Para el ofertorio llevas al altar el vino y el agua en las vinajeras.', ini: function () { setFieles('sentado'); } }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Ve al lado derecho del altar y sirve el vino; después, una gota de agua.', zona: 'altar_der', acc: 'Servir', req: 'vinajeras', quita: 'vinajeras', veces: 2, acc2: ['Servir el vino', 'Servir el agua'], porque: 'Se sirve primero el vino y luego una gota de agua, sujetando la vinajera por el lado contrario al asa.' }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Lavabo: coge el aguamanil y la jofaina en la credencia.', zona: 'credencia', acc: 'Coger aguamanil', da: 'aguamanil', porque: 'El sacerdote se lava las manos pidiendo ser purificado.' }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Ve al altar y vierte agua sobre las manos del sacerdote.', zona: 'altar_der', acc: 'Lavabo', req: 'aguamanil', quita: 'aguamanil', porque: 'Con la mano derecha viertes el agua sobre sus manos y con la izquierda sostienes la jofaina; luego le das el manutergio.' }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Santo: coge la campanilla de la grada, a la izquierda del altar.', zona: 'grada', acc: 'Coger la campanilla', da: 'campanilla', porque: 'La campanilla se prepara durante el Santo, para tocarla en la consagración.', ini: function () { setFieles('pie'); }, fin: function () { ST.p.x = 330; ST.p.y = 415; ST.p.kneel = true; ST.p.lock = 99999; setFieles('rodillas'); } }),
    Paso({ fase: 'Liturgia Eucarística', obj: 'Consagración. Fíjate en el sacerdote: toca la campanilla en cada gesto que te indique.', tipo: 'ritmo', tecla: 'Tocar la campanilla', campana: true, porque: 'Se toca la campanilla cuando el sacerdote extiende las manos sobre las ofrendas y en cada elevación, para que todos adoren.',
      lineas: [[600, 'Sacerdote', '…Por eso te pedimos que santifiques estos dones con la efusión de tu Espíritu…'], [3800, 'Sacerdote', '…Tomad y comed todos de él, porque esto es mi Cuerpo…'], [7800, 'Sacerdote', '…Tomad y bebed todos de él, porque este es el cáliz de mi Sangre…']],
      cues: [
        { t: 1200, w: 1800, anim: function () { ST.s.pose = 'manos'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Epíclesis: la campanilla avisa de que se arrodillen y atiendan.', tarde: 'No tocaste en la epíclesis (cuando extiende las manos).' },
        { t: 4600, w: 2000, anim: function () { ST.s.pose = 'hostia'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Elevación del Cuerpo de Cristo: ¡adoramos!', tarde: 'Se te pasó la elevación de la Hostia.' },
        { t: 8600, w: 2000, anim: function () { ST.s.pose = 'caliz'; }, fin: function () { ST.s.pose = 'normal'; }, hit: 'Elevación del cáliz: ¡adoramos!', tarde: 'Se te pasó la elevación del cáliz.' }],
      onHit: function () { ST.p.ring = 500; }, fin: function () { ST.p.kneel = false; ST.p.lock = 0; ST.p.item = null; } }),
    Paso({ fase: 'Rito de la comunión', obj: 'Comunión: coge la bandeja de comunión en la credencia.', zona: 'credencia', acc: 'Coger la bandeja', da: 'bandeja', porque: 'La bandeja se coloca bajo la boca o las manos de quien comulga para que no caiga el Cuerpo de Cristo.', ini: function () { setFieles('pie'); } }),
    Paso({ fase: 'Rito de la comunión', obj: 'Ponte ante el altar y sostén la bandeja a cada fiel que se acerque.', tipo: 'comunion', zona: 'comulgatorio', acc: 'Sostener la bandeja', porque: 'Acompañas al sacerdote con la bandeja bajo la boca o las manos de cada fiel, atento por si algo cae.' }),
    Paso({ fase: 'Rito de la comunión', obj: 'Deja la bandeja en la credencia.', zona: 'credencia', acc: 'Dejar la bandeja', req: 'bandeja', quita: 'bandeja', porque: 'Tras la comunión se recoge todo y se purifican los vasos.', ini: function () { setFieles('rodillas'); } }),
    Paso({ fase: 'Ritos de conclusión', obj: 'Bendición. Ve ante el altar y haz inclinación profunda.', zona: 'frente', acc: 'Inclinación profunda', porque: 'Antes de retirarse, inclinación profunda ante el altar junto con el sacerdote.', voz: ['Sacerdote', 'La bendición de Dios todopoderoso, Padre, Hijo + y Espíritu Santo, descienda sobre vosotros. — Podéis ir en paz.'], ini: function () { setFieles('pie'); }, fin: function () { ST.p.bow = 800; ST.s.sigue = true; ST.s.pose = 'normal'; } }),
    Paso({ fase: 'Ritos de conclusión', obj: 'Procesión de salida: guía al sacerdote hasta la sacristía.', tipo: 'salida', zona: 'puerta', acc: 'Entrar en la sacristía', sigue: true, porque: 'La Misa termina con una misión: «Demos gracias a Dios». Los monaguillos preceden al sacerdote en la salida.', voz: ['Pueblo', 'Demos gracias a Dios.'] })
  ];

  /* ---------- Entidades ---------- */
  var COL = ['#6b4a3a', '#3e5a7a', '#7a3e5a', '#4a6b4a', '#8a7a3a', '#5a4a7a', '#7a5a3a', '#3a6b6b', '#6b3a3a', '#555a66'];
  function nuevaPartida() {
    var f = [];
    for (var r = 0; r < 2; r++) for (var i = 0; i < (r ? 9 : 8); i++) {
      f.push({ x: (r ? 70 : 105) + i * (r ? 100 : 108) + (i > 3 ? 30 : 0), fila: r, c: COL[(i * 3 + r * 5) % COL.length], pelo: ['#2a1a10', '#6b4a22', '#9a9a9a', '#1a1a1a', '#b88a4a'][(i + r) % 5], h: 0, th: 0, sexo: (i + r) % 3 });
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
  function setFieles(est) {
    ST.fieles.forEach(function (q) { q.est = est; });
  }

  /* ---------- HUD ---------- */
  var toastT = 0, vozT = [];
  function toast(txt, tipo) {
    var t = $('g-toast'); t.className = 'g-toast' + (tipo ? ' ' + tipo : ''); t.innerHTML = txt; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3600);
  }
  function voz(q, tx) { $('g-voz').innerHTML = '<b>' + esc(q) + ':</b> ' + tx; }
  function puntos(n) { ST.pts = Math.max(0, ST.pts + n); $('g-pts').textContent = ST.pts; }
  function fallo(txt, porque) { puntos(-15); ST.errores.push(txt + ' ' + porque); toast(txt, 'mal'); sMal(); }

  /* ---------- Lógica de pasos ---------- */
  function iniciarPaso(n) {
    ST.i = n;
    if (n >= PASOS.length) return terminar();
    var p = PASOS[n]; ST.pst = { veces: 0, t0: performance.now(), ci: 0, lh: [], cd: [], fin: 0, npcs: 0, servidos: 0, fallosRit: 0 };
    $('g-fase').textContent = p.fase + ' · ' + (n + 1) + ' de ' + PASOS.length;
    $('g-obj').textContent = p.obj;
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
    if (q.lock > 5000) { if (p.tipo !== 'ritmo') return; }
    else if (q.lock > 0 && p.tipo !== 'ritmo') return;
    if (p.tipo === 'ritmo') return actuarRitmo(p);
    if (p.tipo === 'comunion') return actuarComunion(p);
    var ok;
    if (p.zona === 'sacerdote') ok = Math.abs(q.x - ST.s.x) < 90 && Math.abs(q.y - ST.s.y) < 60;
    else ok = dentro(q, p.zona);
    if (!ok) { toast('Todavía no: ve a ' + ZONAS[p.zona === 'sacerdote' ? 'puerta' : p.zona].nom.replace('la puerta de la sacristía', 'la sacristía, junto al sacerdote') + '.'); return; }
    if (p.req && q.item !== p.req) { toast('Te falta ' + OBJ_NOM[p.req] + '.'); return; }
    if (p.veces) { s.veces++; sPaso(); if (s.veces < p.veces) { toast(p.acc2[s.veces - 1] + ': hecho. Ahora: ' + p.acc2[s.veces].toLowerCase() + '.'); return; } }
    completar();
  }
  function actuarRitmo(p) {
    var now = performance.now() - ST.pst.t0, s = ST.pst, ac = null, i;
    for (i = 0; i < p.cues.length; i++) { var c = p.cues[i]; if (s.lh[i] === undefined && now >= c.t && now <= c.t + c.w) { ac = i; break; } }
    if (p.campana) { ST.p.ring = 500; sCampana(); }
    if (ac !== null) { s.lh[ac] = true; puntos(30); toast('✓ ' + p.cues[ac].hit, 'bien'); if (!p.campana) sBien(); if (p.onHit) p.onHit(); }
    else if (now - (s.ult || -9999) > 500) { s.ult = now; var pre = p.cues.some(function (c, k) { return s.lh[k] === undefined && now < c.t; }); puntos(-10); toast(pre ? 'Demasiado pronto: espera al gesto.' : 'Ahora no toca.', 'mal'); sMal(); }
  }
  function actuarComunion() {
    var s = ST.pst, q = ST.p;
    if (!dentro(q, 'comulgatorio')) { toast('Colócate en el comulgatorio, ante el altar.'); return; }
    var cand = null, d = 999;
    ST.npc.forEach(function (n) { if (n.est === 'espera') { var dd = Math.abs(n.x - q.x) + Math.abs(n.y - q.y) * 0.6; if (dd < d) { d = dd; cand = n; } } });
    if (cand && d < 90) { cand.est = 'recibe'; cand.t = 0; s.servidos++; puntos(40); sBien(); toast('✓ «El Cuerpo de Cristo.» — «Amén.»', 'bien'); q.ring = 0; q.tend = 600; }
    else toast('Colócate junto al fiel que espera, bajo su boca.', 'mal');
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
      if (s.npcs < 3 && (s.npcs === 0 ? now > 800 : ST.npc.every(function (n) { return n.est === 'vuelve' || n.est === 'fuera'; }) && now - (s.ultSpawn || 0) > 1200)) {
        var f = ST.fieles[[2, 11, 5][s.npcs]]; s.ultSpawn = now;
        ST.npc.push({ x: f.x, y: 470, tx: [440, 530, 490][s.npcs], ty: 418, est: 'va', c: f.c, pelo: f.pelo, w: 0, ori: f.x, t: 0, espera: 0 }); s.npcs++;
        voz('Sacerdote', 'El Cuerpo de Cristo. <i>(Se acerca un fiel: pon la bandeja y pulsa Actuar.)</i>');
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
    if (p.lock > 0) { p.lock -= dt; if (p.lock <= 0) { p.lock = 0; if (p.kneel && ST.i !== 13) p.kneel = false; } }
    else if (dx || dy) {
      var m = Math.hypot(dx, dy), v = 190; p.x = clamp(p.x + dx / m * v * f, 40, 920); p.y = clamp(p.y + dy / m * v * f * 0.8, 318, 450); p.mov = true;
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
    } else if (s.destino) { tx = s.destino[0]; ty = s.destino[1]; if (Math.hypot(tx - s.x, ty - s.y) < 4) { s.destino = null; tx = null; } }
    if (tx !== null) { var ddx = tx - s.x, ddy = ty - s.y, dd = Math.hypot(ddx, ddy), sp = s.sigue ? 175 : 110; if (dd > 1) { s.x += ddx / dd * Math.min(sp * f, dd); s.y += ddy / dd * Math.min(sp * f, dd); s.mov = true; s.walk += f * 8; } }
    // fieles
    ST.fieles.forEach(function (q) { q.th = q.est === 'pie' ? 1 : q.est === 'rodillas' ? -0.15 : 0; q.h = lerp(q.h, q.th, Math.min(1, f * 6)); });
    if (ST.i >= 0 && ST.i < PASOS.length) actualizarPaso(dt);
  }

  /* ---------- Dibujo: escenario ---------- */
  var cacheBG = null;
  function dibujarFondo(t) {
    ctx.save();
    // pared
    var g = ctx.createLinearGradient(0, 0, 0, 350); g.addColorStop(0, '#1d1317'); g.addColorStop(1, '#3d2629'); rect(0, 0, W, 350, g);
    ctx.strokeStyle = 'rgba(255,240,220,.05)'; ctx.lineWidth = 1;
    for (var y = 24, r = 0; y < 350; y += 38, r++) { linea(0, y, W, y, 'rgba(255,240,220,.05)'); for (var x = (r % 2) * 40; x < W; x += 80) linea(x, y, x, y + 38, 'rgba(255,240,220,.04)'); }
    // vidrieras laterales
    [[225, 70], [800, 70]].forEach(function (w) { vidriera(w[0], w[1], t); });
    // retablo central
    var cx = 480;
    rect(335, 60, 290, 255, '#4a1824');
    for (var i = 0; i < 12; i++) rect(335 + i * 24.2 + 4, 66, 8, 244, 'rgba(201,162,74,.10)');
    poly([[325, 315], [325, 80], [350, 40], [480, 14], [610, 40], [635, 80], [635, 315]], null, '#c9a24a', 4);
    rect(322, 70, 18, 250, '#a8822f'); rect(620, 70, 18, 250, '#a8822f');
    rect(322, 70, 4, 250, '#e8cd7a'); rect(620, 70, 4, 250, '#e8cd7a');
    // rayos
    ctx.save(); ctx.translate(cx, 150); ctx.globalAlpha = 0.14 + Math.sin(t / 900) * 0.03;
    for (var k = 0; k < 16; k++) { ctx.rotate(Math.PI / 8); poly([[0, 0], [-8, -120], [8, -120]], '#e8cd7a'); }
    ctx.restore();
    // crucifijo
    rect(cx - 7, 78, 14, 170, '#3a2415'); rect(cx - 52, 112, 104, 13, '#3a2415');
    rect(cx - 7, 78, 3, 170, '#6a4528'); rect(cx - 52, 112, 104, 3, '#6a4528');
    circ(cx, 106, 9, '#e8d2b0'); linea(cx - 5, 100, cx + 5, 100, '#5a3a22', 3);
    rect(cx - 5, 115, 10, 34, '#e8d2b0'); rect(cx - 50, 114, 100, 7, '#e8d2b0'); rect(cx - 7, 146, 14, 18, '#f1ead8');
    rect(cx - 4, 164, 3, 22, '#e8d2b0'); rect(cx + 1, 164, 3, 22, '#e8d2b0');
    // lamparilla del sagrario (colgada a la izquierda)
    linea(405, 60, 405, 196, '#8a6a2a', 1.5);
    var pulso = 0.6 + Math.sin(t / 500) * 0.15; circ(405, 212, 22, 'rgba(255,60,40,' + (pulso * 0.25) + ')');
    poly([[398, 198], [412, 198], [409, 224], [401, 224]], '#a8822f'); circ(405, 214, 4.5, 'rgba(255,90,60,' + (0.7 + pulso * 0.3) + ')');
    // sagrario
    rect(448, 232, 64, 42, '#b8923e'); rect(448, 232, 64, 4, '#e8cd7a'); rect(454, 240, 52, 30, '#caa650');
    linea(480, 240, 480, 270, '#8a6a2a', 2); circ(480, 255, 3, '#8a6a2a'); rect(476, 222, 8, 10, '#e8cd7a'); rect(472, 226, 16, 3, '#e8cd7a');
    // altar
    rect(345, 270, 270, 12, '#f3ecda'); rect(345, 282, 270, 34, '#ebe3cf');
    for (var m = 0; m < 14; m++) rect(350 + m * 19, 282, 1.5, 34, 'rgba(0,0,0,.06)');
    rect(345, 282, 270, 4, '#c9a24a'); rect(345, 312, 270, 4, '#c9a24a');
    rect(345, 316, 270, 3, 'rgba(0,0,0,.35)');
    // cruz frontal del mantel
    rect(477, 292, 6, 18, '#c9a24a'); rect(470, 298, 20, 5, '#c9a24a');
    // candeleros
    [370, 402, 434, 526, 558, 590].forEach(function (x, j) {
      rect(x - 3, 244, 6, 26, '#f3ecda'); rect(x - 6, 266, 12, 6, '#b8923e');
      var fl = 4 + Math.sin(t / 110 + j * 2) * 1.2; ctx.fillStyle = 'rgba(255,200,90,.9)'; ctx.beginPath(); ctx.ellipse(x, 240, 2.6, fl, 0, 0, 7); ctx.fill();
      circ(x, 238, 9, 'rgba(255,190,80,.12)');
    });
    // gradas y alfombra
    rect(255, 320, 450, 17, '#6a5848'); rect(255, 320, 450, 3, '#8a7660');
    rect(225, 337, 510, 17, '#5b4a3c'); rect(225, 337, 510, 3, '#7a6650');
    rect(440, 319, 80, 35, '#7a1e2e');
    // suelo
    var fy = [354, 376, 402, 434, 474, 540];
    for (var b = 0; b < 5; b++) {
      var y0 = fy[b], y1 = fy[b + 1], n = 14;
      for (var c = 0; c < n; c++) rect(c * (W / n), y0, W / n + 1, y1 - y0, ((c + b) % 2) ? '#43363c' : '#382d33');
      linea(0, y0, W, y0, 'rgba(0,0,0,.3)', 1);
    }
    var lg = ctx.createLinearGradient(0, 354, 0, 540); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.35)'); rect(0, 354, W, 186, lg);
    // luz de vidriera en el suelo
    ctx.globalAlpha = 0.07; poly([[100, 354], [200, 354], [250, 470], [110, 470]], '#e06060'); poly([[800, 354], [880, 354], [800, 470], [700, 470]], '#6090e0'); ctx.globalAlpha = 1;
    // puerta de la sacristía
    rect(25, 180, 100, 175, '#2a1a10'); poly([[25, 355], [25, 215], [45, 185], [75, 172], [105, 185], [125, 215], [125, 355]], '#120a08', '#7a5a2a', 4);
    rect(34, 215, 82, 140, '#1a0f0b'); rect(40, 225, 70, 125, '#241610');
    linea(75, 225, 75, 350, '#3a2616', 2); circ(66, 295, 3, '#c9a24a'); circ(84, 295, 3, '#c9a24a');
    ctx.fillStyle = '#c9a24a'; ctx.font = '600 11px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('SACRISTÍA', 75, 166);
    // campanilla en la grada (si no la has cogido)
    if (!(ST && (ST.i > 12 || (ST.p.item === 'campanilla')))) { poly([[312, 333], [328, 333], [326, 321], [314, 321]], '#d4a62a', '#8a6a2a', 1); circ(320, 335, 2.5, '#8a6a2a'); }
    ctx.restore();
  }
  function vidriera(x, y, t) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(x - 38, y + 170); ctx.lineTo(x - 38, y + 60); ctx.quadraticCurveTo(x - 38, y, x, y - 34); ctx.quadraticCurveTo(x + 38, y, x + 38, y + 60); ctx.lineTo(x + 38, y + 170); ctx.closePath(); ctx.clip();
    var cols = ['#7a1e2e', '#c9a24a', '#2d4f8a', '#2f6b3a', '#6a2d7a', '#b84a2a'];
    for (var j = 0; j < 8; j++) for (var i = 0; i < 4; i++) { ctx.fillStyle = cols[(i * 2 + j * 3) % 6]; ctx.globalAlpha = 0.75 + Math.sin(t / 1500 + i + j) * 0.08; ctx.fillRect(x - 40 + i * 20, y - 36 + j * 26, 20, 26); }
    ctx.globalAlpha = 1; circ(x, y + 60, 16, '#f4ead2'); circ(x, y + 60, 10, '#c9a24a');
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x - 38, y + 170); ctx.lineTo(x - 38, y + 60); ctx.quadraticCurveTo(x - 38, y, x, y - 34); ctx.quadraticCurveTo(x + 38, y, x + 38, y + 60); ctx.lineTo(x + 38, y + 170); ctx.closePath(); ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 4; ctx.stroke();
    for (var k = 0; k < 4; k++) linea(x - 40 + k * 20, y - 30, x - 40 + k * 20, y + 170, 'rgba(20,10,5,.55)', 1.5);
  }

  /* Muebles (se ordenan por y con los personajes) */
  function sedeDraw(x, y) { rect(x - 22, y - 50, 44, 8, '#5a3a22'); rect(x - 20, y - 70, 40, 26, '#7a1e2e'); rect(x - 22, y - 74, 44, 6, '#c9a24a'); rect(x - 20, y - 44, 40, 14, '#6a1a28'); rect(x - 20, y - 30, 4, 30, '#4a2f1a'); rect(x + 16, y - 30, 4, 30, '#4a2f1a'); }
  function ambonDraw(x, y) { rect(x - 8, y - 32, 16, 32, '#6a4528'); rect(x - 22, y - 70, 44, 38, '#7a5530'); rect(x - 22, y - 70, 44, 4, '#c9a24a'); poly([[x - 18, y - 70], [x + 18, y - 70], [x + 22, y - 82], [x - 22, y - 82]], '#f1ead8', '#c9a24a', 1); rect(x - 18, y - 60, 36, 20, '#5a3a22'); rect(x - 4, y - 56, 8, 12, '#c9a24a'); rect(x - 14, y - 4, 28, 4, '#4a2f1a'); }
  function mesaDraw(x, y, cing) { rect(x - 54, y - 36, 108, 8, '#8a6a42'); rect(x - 54, y - 36, 108, 2, '#b08a56'); rect(x - 50, y - 28, 5, 28, '#5a3a22'); rect(x + 45, y - 28, 5, 28, '#5a3a22'); rect(x - 54, y - 28, 108, 12, '#f3ecda'); if (cing) { ctx.strokeStyle = '#f1ead8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 20, y - 40); ctx.bezierCurveTo(x - 4, y - 52, x + 8, y - 36, x + 22, y - 44); ctx.stroke(); circ(x - 20, y - 39, 3, '#c9a24a'); circ(x + 22, y - 43, 3, '#c9a24a'); } rect(x + 28, y - 50, 14, 14, '#555'); }
  function credenciaDraw(x, y) {
    var it = ST ? ST : null, hay = function (n, p) { return it && it.i < p; };
    rect(x - 62, y - 46, 124, 8, '#8a6a42'); rect(x - 62, y - 46, 124, 2, '#b08a56'); rect(x - 58, y - 38, 5, 38, '#5a3a22'); rect(x + 53, y - 38, 5, 38, '#5a3a22'); rect(x - 62, y - 38, 124, 14, '#f3ecda');
    // vinajeras (hasta que las cojas, y vuelven vacías: simplificado)
    if (it && it.i <= 8) { poly([[x - 52, y - 46], [x - 44, y - 46], [x - 42, y - 66], [x - 54, y - 66]], '#d8e6ee', '#7a8a96', 1); poly([[x - 36, y - 46], [x - 28, y - 46], [x - 26, y - 66], [x - 38, y - 66]], '#8a1e3a', '#5a1020', 1); }
    if (it && it.i <= 10) { rect(x - 8, y - 58, 20, 12, '#c9a24a'); ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 14, y - 52, 5, -1.4, 1.4); ctx.stroke(); ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.ellipse(x - 20 + 40, y - 48, 12, 3, 0, 0, 7); ctx.fill(); }
    if (it && it.i <= 14) { ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.ellipse(x + 40, y - 50, 16, 4, 0, 0, 7); ctx.fill(); rect(x + 34, y - 54, 12, 2, '#8a6a2a'); }
  }

  /* ---------- Dibujo: personajes ---------- */
  function sombra(x, y, w) { ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(x, y, w, 5, 0, 0, 7); ctx.fill(); }
  function cabeza(x, y, r, dir, pelo, piel, sexo, inc) {
    circ(x, y + (inc || 0), r, piel || '#e2b48a');
    if (dir === 'back') { ctx.fillStyle = pelo; ctx.beginPath(); ctx.arc(x, y + (inc || 0), r + 0.5, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = pelo; ctx.beginPath(); ctx.arc(x, y + (inc || 0) - 1, r + 0.5, Math.PI, 0); ctx.fill(); rect(x - 3.5, y + (inc || 0) - 0.5, 2, 2, '#2a1a10'); rect(x + 1.5, y + (inc || 0) - 0.5, 2, 2, '#2a1a10'); }
  }
  function drawMonaguillo(q) {
    var x = q.x, y = q.y, kn = q.kneel, bob = q.mov ? Math.abs(Math.sin(q.walk)) * 2.5 : 0, sw = q.mov ? Math.sin(q.walk) * 5 : 0;
    var Ht = kn ? 58 : 84, bow = q.bow > 0 ? Math.sin(Math.min(1, q.bow / 400) * Math.PI) * 5 : 0;
    sombra(x, y, 17);
    var top = y - Ht - bob;
    if (!q.traje) {
      if (!kn) { rect(x - 11, y - 34, 9, 34 + sw * 0.4, '#2c3e66'); rect(x + 2, y - 34, 9, 34 - sw * 0.4, '#2c3e66'); rect(x - 12, y - 3, 11, 3, '#1a1a1a'); rect(x + 1, y - 3, 11, 3, '#1a1a1a'); }
      else { rect(x - 11, y - 20, 22, 20, '#2c3e66'); }
      rect(x - 14, top + 20 + bow, 28, 30, '#c0533f'); rect(x - 17, top + 22 + bow, 4, 20, '#c0533f'); rect(x + 13, top + 22 + bow, 4, 20, '#c0533f');
      circ(x - 15, top + 44 + bow, 3.2, '#e2b48a'); circ(x + 15, top + 44 + bow, 3.2, '#e2b48a');
    } else {
      poly([[x - 14, top + 20 + bow], [x + 14, top + 20 + bow], [x + 20, y], [x - 20, y]], '#1a1416');
      var hem = y - (kn ? 14 : 34);
      poly([[x - 14, top + 20 + bow], [x + 14, top + 20 + bow], [x + 22, hem], [x - 22, hem]], '#f6f0e2', '#cfc6b0', 1);
      for (var i = 0; i < 9; i++) rect(x - 22 + i * 5, hem - 1, 4, 4, '#f6f0e2');
      rect(x - 22, top + 24 + bow, 8, 16, '#f6f0e2'); rect(x + 14, top + 24 + bow, 8, 16, '#f6f0e2');
      circ(x - 14, top + 44 + bow, 3.2, '#e2b48a'); circ(x + 14, top + 44 + bow, 3.2, '#e2b48a');
      if (!kn && !q.mov) { rect(x - 9, y - 3, 8, 3, '#111'); rect(x + 1, y - 3, 8, 3, '#111'); } else if (!kn) { rect(x - 10 + sw * 0.5, y - 3, 8, 3, '#111'); rect(x + 2 - sw * 0.5, y - 3, 8, 3, '#111'); }
    }
    cabeza(x, top + 9 + bow, 9.5, q.dir, '#3a2616', '#e2b48a', 0, 0);
    // objeto en mano
    var it = q.item; if (it) { var hx = x + 18, hy = top + 40;
      if (it === 'cingulo') { ctx.strokeStyle = '#f1ead8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx - 6, hy); ctx.bezierCurveTo(hx, hy - 12, hx + 6, hy + 4, hx + 10, hy - 6); ctx.stroke(); circ(hx - 6, hy, 2.5, '#c9a24a'); }
      if (it === 'vinajeras') { poly([[hx - 12, hy + 6], [hx - 6, hy + 6], [hx - 5, hy - 10], [hx - 13, hy - 10]], '#d8e6ee', '#7a8a96', 1); poly([[hx - 2, hy + 6], [hx + 4, hy + 6], [hx + 5, hy - 10], [hx - 3, hy - 10]], '#8a1e3a', '#5a1020', 1); }
      if (it === 'aguamanil') { rect(hx - 10, hy - 8, 14, 14, '#c9a24a'); ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(hx + 6, hy - 1, 5, -1.4, 1.4); ctx.stroke(); ctx.fillStyle = '#d6b86c'; ctx.beginPath(); ctx.ellipse(hx - 14, hy + 8, 10, 3, 0, 0, 7); ctx.fill(); }
      if (it === 'bandeja') { ctx.fillStyle = '#d6b86c'; ctx.beginPath(); ctx.ellipse(hx, hy, 16, 4, 0, 0, 7); ctx.fill(); rect(hx - 3, hy, 6, 8, '#b8923e'); }
      if (it === 'campanilla') { var ang = q.ring > 0 ? Math.sin(q.ring / 30) * 0.5 : 0; ctx.save(); ctx.translate(hx, hy - 10 - (q.ring > 0 ? 6 : 0)); ctx.rotate(ang); poly([[-8, 8], [8, 8], [6, -6], [-6, -6]], '#e0b52a', '#8a6a2a', 1); circ(0, 9, 2.5, '#8a6a2a'); rect(-1.5, -12, 3, 7, '#6a4528'); ctx.restore(); }
    }
    if (q.ring > 0) { ctx.fillStyle = 'rgba(255,220,100,.8)'; ctx.font = '16px serif'; ctx.textAlign = 'center'; ctx.fillText('♪ ♫', x + 30, top + 12 - (500 - q.ring) / 25); }
  }
  function drawSacerdote(s, t) {
    var x = s.x, y = s.y, bob = s.mov ? Math.abs(Math.sin(s.walk)) * 2.5 : 0, Ht = 98, top = y - Ht - bob;
    sombra(x, y, 22);
    // alba (túnica blanca hasta los pies)
    poly([[x - 17, top + 22], [x + 17, top + 22], [x + 24, y - 1], [x - 24, y - 1]], '#f6f0e2', '#cfc6b0', 1);
    for (var i = 0; i < 10; i++) rect(x - 24 + i * 5, y - 4, 4, 4, '#f6f0e2');
    if (s.vestido) {
      // casulla de guitarra (fiddleback): hombros anchos, cintura estrecha, ensanche inferior
      var vs = [[-16, 0], [-19, 12], [-13, 30], [-12, 44], [-20, 60], [-22, 72], [22, 72], [20, 60], [12, 44], [13, 30], [19, 12], [16, 0]];
      var pts = vs.map(function (v) { return [x + v[0], top + 20 + v[1]]; });
      poly(pts, '#2f6b3a', '#d6b86c', 2);
      // columna de oro y cruz de espaldas
      rect(x - 4, top + 20, 8, 72, '#d6b86c'); rect(x - 4, top + 20, 8, 72, 'rgba(255,255,255,.05)');
      rect(x - 14, top + 30, 28, 8, '#d6b86c');
      ctx.strokeStyle = '#e8cd7a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 13, top + 52); ctx.lineTo(x - 11, top + 70); ctx.moveTo(x + 13, top + 52); ctx.lineTo(x + 11, top + 70); ctx.stroke();
      rect(x - 8, top + 17, 16, 4, '#2f6b3a');
    } else { rect(x - 17, top + 24, 34, 4, '#cfc6b0'); }
    // cuello/amito
    rect(x - 8, top + 14, 16, 8, '#f6f0e2');
    cabeza(x, top + 8, 10, 'back', '#8a8a8a', '#e2b48a', 0, 0);
    // brazos según pose
    var ph = s.pose;
    if (ph === 'manos') { linea(x - 16, top + 28, x - 38, top + 28, '#f6f0e2', 7); linea(x + 16, top + 28, x + 38, top + 28, '#f6f0e2', 7); circ(x - 41, top + 28, 4, '#e2b48a'); circ(x + 41, top + 28, 4, '#e2b48a'); }
    else if (ph === 'hostia') { linea(x - 14, top + 28, x - 10, top - 18, '#f6f0e2', 7); linea(x + 14, top + 28, x + 10, top - 18, '#f6f0e2', 7); circ(x, top - 22, 9, '#fffdf4'); ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, top - 22, 9, 0, 7); ctx.stroke(); linea(x, top - 28, x, top - 16, '#c9a24a', 1.5); linea(x - 5, top - 22, x + 5, top - 22, '#c9a24a', 1.5); ctx.globalAlpha = 0.25 + Math.sin(t / 150) * 0.1; circ(x, top - 22, 22, '#ffe9a0'); ctx.globalAlpha = 1; }
    else if (ph === 'caliz') { linea(x - 14, top + 28, x - 9, top - 14, '#f6f0e2', 7); linea(x + 14, top + 28, x + 9, top - 14, '#f6f0e2', 7); poly([[x - 9, top - 34], [x + 9, top - 34], [x + 6, top - 22], [x - 6, top - 22]], '#d6b86c', '#8a6a2a', 1); rect(x - 2, top - 22, 4, 8, '#d6b86c'); rect(x - 7, top - 14, 14, 3, '#d6b86c'); ctx.globalAlpha = 0.25 + Math.sin(t / 150) * 0.1; circ(x, top - 26, 22, '#ffe9a0'); ctx.globalAlpha = 1; }
    else { circ(x - 19, top + 50, 4, '#e2b48a'); circ(x + 19, top + 50, 4, '#e2b48a'); }
  }
  function drawFiel(q, base) {
    var y0 = q.fila ? 528 : 488, esc = q.fila ? 1 : 0.88; var alz = q.h * 24 * esc; var cabY = y0 - 26 * esc - alz;
    var cuerpoH = 22 * esc + alz;
    ctx.fillStyle = q.c; ctx.beginPath(); ctx.moveTo(q.x - 15 * esc, y0); ctx.lineTo(q.x - 14 * esc, y0 - cuerpoH + 6); ctx.quadraticCurveTo(q.x, y0 - cuerpoH - 4, q.x + 14 * esc, y0 - cuerpoH + 6); ctx.lineTo(q.x + 15 * esc, y0); ctx.closePath(); ctx.fill();
    var bajo = q.h < -0.05 ? 4 : 0;
    cabeza(q.x, cabY + bajo, 8.5 * esc, 'back', q.pelo, '#d9a77c', q.sexo);
    if (q.sexo === 1) { rect(q.x - 9 * esc, cabY + bajo, 18 * esc, 10 * esc, q.pelo); }
  }
  function drawBancos() {
    // fila lejana
    rect(0, 494, W, 10, '#4a2f1a'); rect(0, 494, W, 2, '#7a5530'); rect(0, 504, W, 40, '#3a2414');
    // fila cercana
    rect(0, 534, W, 6, '#4a2f1a');
  }
  function drawNPC(n) {
    var x = n.x, y = n.y; sombra(x, y, 14); var bob = (n.est === 'va' || n.est === 'vuelve') ? Math.abs(Math.sin(n.w / 120)) * 2 : 0;
    var rec = n.est === 'recibe' || n.est === 'espera';
    rect(x - 10, y - 26 - bob, 9, 26, '#2a2a33'); rect(x + 1, y - 26 - bob, 9, 26, '#2a2a33');
    rect(x - 13, y - 60 - bob, 26, 36, n.c); rect(x - 16, y - 58 - bob, 4, 18, n.c); rect(x + 12, y - 58 - bob, 4, 18, n.c);
    cabeza(x, y - 68 - bob, 9, rec ? 'front' : 'back', n.pelo, '#d9a77c', 0, rec ? -2 : 0);
    if (rec) { rect(x - 3, y - 64 - bob, 6, 2, '#a05050'); }
    if (n.est === 'recibe') { ctx.fillStyle = '#fff'; ctx.font = '12px serif'; ctx.textAlign = 'center'; ctx.fillText('Amén', x, y - 90 - bob); }
  }

  /* ---------- Bucle de dibujo ---------- */
  function dibujar(t) {
    ctx.clearRect(0, 0, W, H);
    dibujarFondo(t);
    var lista = [];
    lista.push({ y: 345, f: function () { sedeDraw(255, 345); } });
    lista.push({ y: 350, f: function () { ambonDraw(758, 350); } });
    lista.push({ y: 362, f: function () { mesaDraw(215, 362, ST.i <= 2); } });
    lista.push({ y: 362, f: function () { credenciaDraw(845, 362); } });
    lista.push({ y: ST.s.y, f: function () { drawSacerdote(ST.s, t); } });
    lista.push({ y: ST.p.y, f: function () { drawMonaguillo(ST.p); } });
    ST.npc.forEach(function (n) { lista.push({ y: n.y, f: function () { drawNPC(n); } }); });
    lista.sort(function (a, b) { return a.y - b.y; });
    lista.forEach(function (o) { o.f(); });
    // fieles y bancos al frente
    ST.fieles.filter(function (q) { return !q.fila; }).forEach(function (q) { drawFiel(q); });
    rect(0, 494, W, 10, '#4a2f1a'); rect(0, 494, W, 2, '#7a5530'); rect(0, 504, W, 40, '#3a2414');
    ST.fieles.filter(function (q) { return q.fila; }).forEach(function (q) { drawFiel(q); });
    rect(0, 531, W, 3, '#7a5530'); rect(0, 534, W, 6, '#4a2f1a');
    // globo de acción
    if (ST.i >= 0 && ST.i < PASOS.length && jugando) {
      var p = PASOS[ST.i], q = ST.p, ver = false, lab = p.acc;
      if (p.tipo === 'ritmo') { ver = true; lab = p.tecla; }
      else if (p.tipo === 'comunion') ver = dentro(q, 'comulgatorio');
      else if (p.tipo === 'salida') ver = dentro(q, 'puerta') && ST.s.x < 300;
      else if (p.zona === 'sacerdote') ver = Math.abs(q.x - ST.s.x) < 90 && Math.abs(q.y - ST.s.y) < 60;
      else ver = dentro(q, p.zona) && (!p.req || q.item === p.req);
      if (p.veces && ver) lab = p.acc2[ST.pst.veces] || lab;
      if (ver && q.lock < 5000 && !(q.lock > 0 && p.tipo !== 'ritmo')) {
        var txt = 'E · ' + lab; ctx.font = '600 14px Literata, Georgia, serif'; var w = ctx.measureText(txt).width + 18, bx = clamp(q.x - w / 2, 4, W - w - 4), by = q.y - (q.kneel ? 90 : 118) + Math.sin(t / 220) * 3;
        ctx.fillStyle = 'rgba(20,10,14,.92)'; ctx.fillRect(bx, by, w, 26); ctx.strokeStyle = '#d6b86c'; ctx.lineWidth = 1.5; ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 25);
        ctx.fillStyle = '#f4ead2'; ctx.textAlign = 'left'; ctx.fillText(txt, bx + 9, by + 18);
        poly([[q.x - 5, by + 26], [q.x + 5, by + 26], [q.x, by + 32]], '#d6b86c');
      }
      // indicador de destino cuando hay zona
      if (p.zona && p.zona !== 'sacerdote' && ZONAS[p.zona] && !ver) {
        var z = ZONAS[p.zona]; ctx.globalAlpha = 0.28 + Math.sin(t / 300) * 0.1; ctx.strokeStyle = '#ffd966'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.strokeRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); ctx.setLineDash([]); ctx.fillStyle = '#ffd966'; ctx.globalAlpha = 0.07; ctx.fillRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); ctx.globalAlpha = 1;
      }
      if (p.tipo === 'ritmo' && p.campana) { /* hint visual: nada, mira al sacerdote */ }
    }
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
  }
  function empezar() {
    nuevaPartida(); $('g-inicio').hidden = true; $('g-fin').hidden = true; $('g-juego').hidden = false;
    $('g-pts').textContent = '0'; $('g-voz').innerHTML = '';
    ajustarCanvas(); jugando = true; ultimo = performance.now(); ac();
    iniciarPaso(0);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(ciclo);
    $('g-lienzo').scrollIntoView({ block: 'center' });
  }
  function terminar() {
    jugando = false; cancelAnimationFrame(raf);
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
  function salir() { jugando = false; cancelAnimationFrame(raf); $('g-juego').hidden = true; $('g-fin').hidden = true; $('g-inicio').hidden = false; }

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
  $('g-sonido').addEventListener('click', function () { sonido = !sonido; this.textContent = 'Sonido: ' + (sonido ? 'sí' : 'no'); this.setAttribute('aria-pressed', sonido); });
  window.addEventListener('resize', function () { if (jugando) ajustarCanvas(); });

  // Para pruebas automáticas
  window.__juego = { get st() { return ST; }, PASOS: PASOS, ZONAS: ZONAS, accion: accion, get jugando() { return jugando; } };
})();
