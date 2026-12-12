#!/usr/bin/env node
/**
 * Genera la Liturgia de las Horas (forma ordinaria, en castellano) de los
 * próximos días con la librería libre de Breviarium (https://breviarium.es,
 * paquete npm «breviarium», licencia MIT).
 *
 * Uso: node scripts/oficio-novus.mjs [días]
 * Escribe public/oficio-novus/AAAA-MM-DD/<hora>.html y public/oficio-novus/indice.json.
 */
import Breviarium from 'breviarium';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dias = Number(process.argv[2] ?? 10);
const salida = resolve('public/oficio-novus');

const HORAS = [
  { id: 'officium', nombre: 'Oficio de lectura' },
  { id: 'laudes', nombre: 'Laudes' },
  { id: 'tertia', nombre: 'Tercia' },
  { id: 'sexta', nombre: 'Sexta' },
  { id: 'nona', nombre: 'Nona' },
  { id: 'vesperae', nombre: 'Vísperas' },
  { id: 'completorium', nombre: 'Completas' },
];

// ---------- Formato de los textos de Breviarium ----------
const ok = (v) => typeof v === 'string' && v.trim() !== '';
const inline = (s) =>
  String(s)
    .replace(/\$([^$]*)\$/g, '<span class="r">$1</span>')
    .replace(/(^|[\s(«"¡¿—-])_([^_\n]+?)_(?=$|[\s.,;:!?)»"—-])/gm, '$1<em>$2</em>')
    .replace(/<span class='title-color'>/g, '<span class="r">');
const parrafos = (s) =>
  ok(s) ? String(s).trim().split(/\n\s*\n/).map((p) => `<p>${inline(p).replace(/\n/g, '<br/>')}</p>`).join('') : '';
const lista = (a) => (Array.isArray(a) ? a : [a]).filter(ok).map((x) => `<p>${inline(x)}</p>`).join('');
const sec = (titulo, cuerpo, cls = '') => (cuerpo ? `<section class="bloque-hora ${cls}"><h4>${titulo}</h4>${cuerpo}</section>` : '');
const ant = (a) => (ok(a) ? `<p class="ant"><span class="r">Ant.</span> ${inline(a)}</p>` : '');

const GLORIA = '<p class="gloria">Gloria al Padre, y al Hijo, y al Espíritu Santo.<br/>Como era en el principio, ahora y siempre, por los siglos de los siglos. Amén.</p>';
const inicio = (aleluya, invitatorio = false) =>
  invitatorio
    ? ''
    : `<section class="bloque-hora"><p><span class="r">℣.</span> Dios mío, ven en mi auxilio.<br/><span class="r">℟.</span> Señor, date prisa en socorrerme.</p>${GLORIA}${aleluya ? '<p>Aleluya.</p>' : ''}</section>`;

function salmodia(o) {
  const ps = ['primer', 'segundo', 'tercer']
    .map((n) => ({ cita: o[`${n}_salmo_cita`], texto: o[`${n}_salmo_texto`], ant: ok(o[`${n}_salmo_antifona`]) ? o[`${n}_salmo_antifona`] : '' }))
    .filter((p) => ok(p.texto));
  let vigente = '';
  const out = ps.map((p, i) => {
    if (p.ant) vigente = p.ant;
    const siguiente = ps[i + 1];
    // La antífona se repite al final si el siguiente salmo tiene la suya o si es el último
    const cierre = !siguiente || siguiente.ant ? vigente : '';
    return `<div class="salmo">${ant(p.ant)}${ok(p.cita) ? `<p class="cita">${inline(p.cita)}</p>` : ''}${parrafos(p.texto)}${GLORIA}${ant(cierre)}</div>`;
  }).join('');
  return sec('Salmodia', out);
}

const BENEDICTUS = `Bendito sea el Señor, Dios de Israel,\nporque ha visitado y redimido a su pueblo,\nsuscitándonos una fuerza de salvación\nen la casa de David, su siervo,\nsegún lo había predicho desde antiguo\npor boca de sus santos profetas.\n\nEs la salvación que nos libra de nuestros enemigos\ny de la mano de todos los que nos odian;\nrealizando la misericordia\nque tuvo con nuestros padres,\nrecordando su santa alianza\ny el juramento que juró a nuestro padre Abrahán.\n\nPara concedernos que, libres de temor,\narrancados de la mano de los enemigos,\nle sirvamos con santidad y justicia,\nen su presencia, todos nuestros días.\n\nY a ti, niño, te llamarán profeta del Altísimo,\nporque irás delante del Señor\na preparar sus caminos,\nanunciando a su pueblo la salvación,\nel perdón de sus pecados.\n\nPor la entrañable misericordia de nuestro Dios,\nnos visitará el sol que nace de lo alto,\npara iluminar a los que viven en tinieblas\ny en sombra de muerte,\npara guiar nuestros pasos\npor el camino de la paz.`;
const MAGNIFICAT = `Proclama mi alma la grandeza del Señor,\nse alegra mi espíritu en Dios, mi salvador;\nporque ha mirado la humillación de su esclava.\n\nDesde ahora me felicitarán todas las generaciones,\nporque el Poderoso ha hecho obras grandes por mí:\nsu nombre es santo,\ny su misericordia llega a sus fieles\nde generación en generación.\n\nÉl hace proezas con su brazo:\ndispersa a los soberbios de corazón,\nderriba del trono a los poderosos\ny enaltece a los humildes,\na los hambrientos los colma de bienes\ny a los ricos los despide vacíos.\n\nAuxilia a Israel, su siervo,\nacordándose de la misericordia\n—como lo había prometido a nuestros padres—\nen favor de Abrahán y su descendencia por siempre.`;
const NUNC = `Ahora, Señor, según tu promesa,\npuedes dejar a tu siervo irse en paz.\nPorque mis ojos han visto a tu Salvador,\na quien has presentado ante todos los pueblos:\nluz para alumbrar a las naciones\ny gloria de tu pueblo Israel.`;
const PADRENUESTRO = '<p>Padre nuestro, que estás en el cielo, santificado sea tu Nombre; venga a nosotros tu reino; hágase tu voluntad en la tierra como en el cielo. Danos hoy nuestro pan de cada día; perdona nuestras ofensas, como también nosotros perdonamos a los que nos ofenden; no nos dejes caer en la tentación, y líbranos del mal.</p>';
const CONCLUSION = '<p>El Señor nos bendiga, nos guarde de todo mal y nos lleve a la vida eterna.<br/><span class="r">℟.</span> Amén.</p>';

// Textos latinos de los cánticos evangélicos (Liturgia Horarum, Nova Vulgata)
const BENEDICTUS_LA = `Benedíctus Dóminus, Deus Ísrael, *\nquia visitávit et fecit redemptiónem plebi suæ,\net eréxit cornu salútis nobis *\nin domo David púeri sui,\nsicut locútus est per os sanctórum, *\nqui a sǽculo sunt, prophetárum eius,\nsalútem ex inimícis nostris *\net de manu ómnium, qui odérunt nos;\n\nad faciéndam misericórdiam cum pátribus nostris *\net memorári testaménti sui sancti,\niusiurándum, quod iurávit ad Ábraham patrem nostrum, *\ndatúrum se nobis,\nut sine timóre, de manu inimicórum liberáti, *\nserviámus illi\nin sanctitáte et iustítia coram ipso *\nómnibus diébus nostris.\n\nEt tu, puer, prophéta Altíssimi vocáberis: *\npræíbis enim ante fáciem Dómini paráre vias eius,\nad dandam sciéntiam salútis plebi eius *\nin remissiónem peccatórum eórum,\nper víscera misericórdiæ Dei nostri, *\nin quibus visitábit nos óriens ex alto,\nillumináre his, qui in ténebris et in umbra mortis sedent, *\nad dirigéndos pedes nostros in viam pacis.`;
const MAGNIFICAT_LA = `Magníficat *\nánima mea Dóminum,\net exsultávit spíritus meus *\nin Deo salvatóre meo,\nquia respéxit humilitátem ancíllæ suæ. *\nEcce enim ex hoc beátam me dicent omnes generatiónes,\nquia fecit mihi magna, qui potens est, *\net sanctum nomen eius,\net misericórdia eius in progénies et progénies *\ntiméntibus eum.\n\nFecit poténtiam in bráchio suo, *\ndispérsit supérbos mente cordis sui;\ndepósuit poténtes de sede *\net exaltávit húmiles.\nEsuriéntes implévit bonis *\net dívites dimísit inánes.\nSuscépit Ísrael púerum suum, *\nrecordátus misericórdiæ,\nsicut locútus est ad patres nostros, *\nÁbraham et sémini eius in sǽcula.`;
const NUNC_LA = `Nunc dimíttis servum tuum, Dómine, *\nsecúndum verbum tuum in pace,\nquia vidérunt óculi mei *\nsalutáre tuum,\nquod parásti *\nante fáciem ómnium populórum,\nlumen ad revelatiónem géntium *\net glóriam plebis tuæ Ísrael.`;
const GLORIA_LA = '<p class="gloria">Glória Patri, et Fílio, <span class="r">*</span> et Spirítui Sancto.<br/>Sicut erat in princípio, et nunc et semper, <span class="r">*</span> et in sǽcula sæculórum. Amen.</p>';
const estrofasLa = (s) => parrafos(s).replace(/ \*/g, ' <span class="r">*</span>');

// Cántico con las dos lenguas; el visitante elige con los botones (la
// página guarda la elección y la aplica con html[data-cantico]).
const canticoEv = (titulo, cita, antifona, texto, latin) =>
  sec(
    `${titulo} <span class="cita-t">${cita}</span>`,
    `<p class="lengua-cantico" role="group" aria-label="Lengua del cántico"><button type="button" data-cantico="es">Castellano</button><button type="button" data-cantico="la">Latín</button></p>` +
      `${ant(antifona)}<div class="ce-es">${parrafos(texto)}${GLORIA}</div><div class="ce-la">${estrofasLa(latin)}${GLORIA_LA}</div>${ant(antifona)}`,
  );

function laudesVisperas(o, esLaudes, aleluya) {
  return [
    inicio(aleluya),
    sec('Himno', parrafos(o.himno), 'himno'),
    salmodia(o),
    sec(`Lectura breve${ok(o.lectura_biblica_cita) ? ` <span class="cita-t">${inline(o.lectura_biblica_cita)}</span>` : ''}`, parrafos(o.lectura_biblica)),
    sec('Responsorio breve', lista(o.responsorios)),
    esLaudes ? canticoEv('Cántico evangélico', 'Benedictus · Lc 1, 68-79', o.cantico_evangelico_antifona, BENEDICTUS, BENEDICTUS_LA) : canticoEv('Cántico evangélico', 'Magníficat · Lc 1, 46-55', o.cantico_evangelico_antifona, MAGNIFICAT, MAGNIFICAT_LA),
    sec('Preces', `${parrafos(o.preces_intro)}${ok(o.preces_respuesta) ? `<p class="resp"><em>${inline(o.preces_respuesta)}</em></p>` : ''}${(o.preces_contenido ?? []).filter(ok).map((p) => `<p class="prez">${inline(p).replace(/\n/g, '<br/>')}</p>`).join('')}`),
    sec('Padre nuestro', `${parrafos(o.invitacion_padrenuestro)}${PADRENUESTRO}`),
    sec('Oración', parrafos(o.oracion_final)),
    sec('Conclusión', CONCLUSION),
  ].join('');
}

function intermedia(o, aleluya) {
  return [
    inicio(aleluya),
    sec('Himno', parrafos(o.himno), 'himno'),
    salmodia(o),
    sec(`Lectura breve${ok(o.lectura_biblica_cita) ? ` <span class="cita-t">${inline(o.lectura_biblica_cita)}</span>` : ''}`, parrafos(o.lectura_biblica)),
    sec('Versículo', lista(o.responsorios)),
    sec('Oración', parrafos(o.oracion_final)),
    sec('Conclusión', '<p><span class="r">℣.</span> Bendigamos al Señor.<br/><span class="r">℟.</span> Demos gracias a Dios.</p>'),
  ].join('');
}

function officium(o, aleluya, invit, salmoInv) {
  const s = 'a'; // ciclo anual de lecturas
  return [
    invitatorio(invit, salmoInv),
    inicio(aleluya),
    sec('Himno', parrafos(o.himno), 'himno'),
    salmodia(o),
    sec('Versículo', lista(o.responsorio1)),
    sec('Primera lectura', `${ok(o[`lectura_biblica_cita_${s}`]) ? `<p class="cita">${inline(o[`lectura_biblica_cita_${s}`])}</p>` : ''}${ok(o[`lectura_biblica_titulo_${s}`]) ? `<p class="tit">${inline(o[`lectura_biblica_titulo_${s}`])}</p>` : ''}${parrafos(o[`lectura_biblica_texto_${s}`])}`),
    sec('Responsorio', lista(o[`responsorio2_${s}`])),
    sec('Segunda lectura', `${ok(o[`lectura_patristica_cita_${s}`]) ? `<p class="cita">${inline(o[`lectura_patristica_cita_${s}`])}</p>` : ''}${ok(o[`lectura_patristica_titulo_${s}`]) ? `<p class="tit">${inline(o[`lectura_patristica_titulo_${s}`])}</p>` : ''}${parrafos(o[`lectura_patristica_texto_${s}`])}`),
    sec('Responsorio', lista(o[`responsorio3_${s}`])),
    sec('Oración', parrafos(o.oracion_final)),
  ].join('');
}

function invitatorio(inv, salmo) {
  if (!inv?.val) return '';
  return `<details class="invitatorio"><summary>Invitatorio <span class="cita-t">si es la primera oración del día</span></summary>
<p><span class="r">℣.</span> Señor, ábreme los labios.<br/><span class="r">℟.</span> Y mi boca proclamará tu alabanza.</p>
${ant(inv.val)}${salmo ? `<p class="cita">${inline(salmo.title)}</p>${salmo.psalm}` : ''}${GLORIA}${ant(inv.val)}</details>`;
}

function completorium(o, aleluya, pascua) {
  return [
    inicio(aleluya),
    sec('Examen de conciencia', '<p class="nota">Breve pausa en silencio para examinar la conciencia y pedir perdón a Dios.</p>'),
    sec('Himno', parrafos(o.himno), 'himno'),
    salmodia(o),
    sec(`Lectura breve${ok(o.lectura_biblica_cita) ? ` <span class="cita-t">${inline(o.lectura_biblica_cita)}</span>` : ''}`, parrafos(o.lectura_biblica_texto)),
    sec('Responsorio breve', lista(pascua ? o.responsorio_pascua : o.responsorio)),
    canticoEv('Cántico evangélico', 'Nunc dimittis · Lc 2, 29-32', o.cantico_evangelico_antifona, NUNC, NUNC_LA),
    sec('Oración', parrafos(o.final)),
    sec('Bendición', '<p>El Señor todopoderoso nos conceda una noche tranquila y una santa muerte.<br/><span class="r">℟.</span> Amén.</p>'),
    sec('Antífona final a la Virgen', '<p>Dios te salve, Reina y Madre de misericordia, vida, dulzura y esperanza nuestra; Dios te salve. A ti llamamos los desterrados hijos de Eva; a ti suspiramos, gimiendo y llorando en este valle de lágrimas. Ea, pues, Señora, abogada nuestra, vuelve a nosotros esos tus ojos misericordiosos; y después de este destierro muéstranos a Jesús, fruto bendito de tu vientre. ¡Oh clementísima, oh piadosa, oh dulce Virgen María!</p>'),
  ].join('');
}

// ---------- Generación ----------
const b = new Breviarium();
const datos = await b.getDataset();
const salmosInv = await b.getInvitatoriumPsalms().catch(() => []);
const hoy = new Date();
rmSync(salida, { recursive: true, force: true });
const indice = { generado: hoy.toISOString(), fuente: 'Breviarium (breviarium.es)', horas: HORAS, dias: {}, santoral: [] };

// Instancia que reza la feria en lugar de la memoria: cambia las entradas del propio por las de la feria.
function instanciaFeria(idPropio, idFeria) {
  const sch = {};
  for (const [k, v] of Object.entries(datos.schedules)) {
    if (!Array.isArray(v)) { sch[k] = v; continue; }
    const feriales = v.filter((e) => e.id === idFeria);
    sch[k] = feriales.length ? [...v.filter((e) => e.id !== idPropio), ...feriales.map((e) => ({ ...e, id: idPropio }))] : v;
  }
  return new Breviarium(undefined, { dataset: { ...datos, schedules: sch } });
}

async function escribirDia(bx, dl, dir, info, cabecera) {
  mkdirSync(dir, { recursive: true });
  const temporadas = info.seasons ?? [];
  const cuaresma = temporadas.includes('LENT') || temporadas.includes('PASCHAL_TRIDUUM');
  const pascua = temporadas.includes('EASTER_TIME') || temporadas.includes('EASTER');
  const aleluya = !cuaresma;
  const inv = await bx.getInvitatorium(dl).catch(() => undefined);
  const salmoInv = salmosInv[0];
  const generar = {
    officium: async () => { const o = await bx.getOfficium(dl); return o && officium(o, aleluya, inv, salmoInv); },
    laudes: async () => {
      const op = (await bx.getLaudes(dl)) ?? [];
      return op.length ? invitatorio(inv, salmoInv) + op.map((o, k) => (op.length > 1 ? `<details class="opcion" ${k ? '' : 'open'}><summary>Opción ${k + 1}</summary>${laudesVisperas(o, true, aleluya)}</details>` : laudesVisperas(o, true, aleluya))).join('') : '';
    },
    tertia: async () => { const o = await bx.getTertia(dl); return o && intermedia(o, aleluya); },
    sexta: async () => { const o = await bx.getSexta(dl); return o && intermedia(o, aleluya); },
    nona: async () => { const o = await bx.getNona(dl); return o && intermedia(o, aleluya); },
    vesperae: async () => {
      const op = (await bx.getVesperae(dl)) ?? [];
      return op.map((o, k) => {
        const t = o.primeras_visperas ? 'I Vísperas' : `Opción ${k + 1}`;
        const html = laudesVisperas(o, false, aleluya);
        return op.length > 1 ? `<details class="opcion" ${k ? '' : 'open'}><summary>${t}</summary>${html}</details>` : html;
      }).join('');
    },
    completorium: async () => { const o = await bx.getCompletorium(dl); return o && completorium(o, aleluya, pascua); },
  };
  for (const h of HORAS) {
    try {
      const cuerpo = await generar[h.id]();
      if (!cuerpo) throw new Error('sin contenido');
      writeFileSync(join(dir, `${h.id}.html`), `<header class="dia">${cabecera}</header>\n${cuerpo}\n`);
    } catch (e) {
      console.warn(`[oficio-novus] ${dir.slice(-18)} ${h.nombre}: ${e.message}`);
    }
  }
}

const RANGOS = { SOLEMNITY: 'Solemnidad', FEAST: 'Fiesta', MEMORIAL: 'Memoria', OPTIONAL_MEMORIAL: 'Memoria libre', SUNDAY: 'Domingo' };
const ferial = /^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Feria)\b/;

for (let i = -1; i < 366; i++) {
  const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() + i, 12));
  const fecha = d.toISOString().slice(0, 10);
  const dl = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12);
  const enVentana = i < dias;
  try {
    const info = await b.getLiturgyInformation(dl);
    const nombre = info.celebration ?? '';
    const especial = info.rank && info.rank !== 'WEEKDAY';
    if (!enVentana && !especial) continue;
    const cabecera = `<span class="celebracion" style="--color-lit:${info.color_hex ?? '#6e1423'}">${nombre}</span>${info.psaltery_week ? ` <span class="peq">· Semana ${info.psaltery_week} del salterio</span>` : ''}`;
    indice.dias[fecha] = { nombre, rango: RANGOS[info.rank] ?? '' };
    await escribirDia(b, dl, join(salida, fecha), info, cabecera);
    if (!existsSync(join(salida, fecha, 'laudes.html'))) { delete indice.dias[fecha]; continue; }
    if (especial && info.rank !== 'SUNDAY' && !enVentana) indice.santoral.push({ fecha, nombre, rango: RANGOS[info.rank] ?? info.rank });
    // Variante: rezar la feria en un día de memoria (la memoria libre es opcional; la obligatoria, también puede sustituirse por la feria en el rezo privado)
    if (info.rank === 'MEMORIAL' || info.rank === 'OPTIONAL_MEMORIAL') {
      const propio = await b.getOfficium(dl);
      const opciones = (await b.getLaudes(dl)) ?? [];
      const fer = opciones.find((o) => o.id !== propio?.id);
      if (propio && fer) {
        indice.dias[fecha].variantes = [{ id: 'propio', nombre: nombre }, { id: 'feria', nombre: 'Feria (sin la memoria)' }];
        const cab2 = `<span class="celebracion" style="--color-lit:${info.color_hex ?? '#6e1423'}">Feria${info.psaltery_week ? '' : ''} · sin la memoria</span>${info.psaltery_week ? ` <span class="peq">· Semana ${info.psaltery_week} del salterio</span>` : ''}`;
        await escribirDia(instanciaFeria(propio.id, fer.id), dl, join(salida, fecha, 'feria'), info, cab2);
      }
    }
  } catch (e) {
    console.warn(`[oficio-novus] ${fecha}: ${e.message}`);
  }
}
writeFileSync(join(salida, 'indice.json'), JSON.stringify(indice, null, 1));
console.log(`[oficio-novus] Generados ${Object.keys(indice.dias).length} días en ${salida}`);
