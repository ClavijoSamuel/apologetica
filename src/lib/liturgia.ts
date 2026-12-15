/**
 * «Hoy en la liturgia»: datos de cada día del calendario litúrgico de España (forma ordinaria).
 * Los datos salen del Calendario litúrgico-pastoral de la CEE (scripts/calendario/extraer.py);
 * los resúmenes de vidas y fiestas son propios (src/data/santoral.json) y las notas, de aquí.
 */
import calendario from '../data/calendario-liturgico.json';
import santoral from '../data/santoral.json';
import calendario1962 from '../data/calendario-1962.json';
import { normalizar } from './url';

export interface DiaBruto {
  titulo: string; opciones: string[]; colores: string[]; precepto: boolean; gloria: boolean; credo: boolean;
  lecturas: string[]; oficio: string; teDeum: boolean; antifonaO: string | null; jornadas: string[];
  salterio: number | null; elogio: boolean; penitencia: string | null; tiempo: string; semana: string;
  ciclo: string; anoFerial: string; nota: string | null;
}

export interface Celebracion { nombre: string; detalle: string; grado: string }
export interface DiaLiturgico {
  forma: 'ordinaria' | 'extraordinaria';
  fecha: string; fechaLarga: string; principal: Celebracion; opciones: (Celebracion & { color?: string })[];
  colores: string[]; semana: string; tiempo: string; etiquetas: string[]; lecturas: string[];
  resumen?: { tipo: 'vida' | 'fiesta' | 'breviario'; texto: string }; notas: string[]; latin?: string; conmemoraciones?: string[];
}

const CAL = calendario as Record<string, DiaBruto>;
export const COLOR_CSS: Record<string, string> = {
  morado: '#5b2a86', blanco: '#f7f2e4', rojo: '#b3121b', verde: '#2f6b33', rosa: '#d98aa6', azul: '#3a6db5', negro: '#1b1b1b',
};
const GRADOS = ['solemnidad trasladada', 'solemnidad', 'fiesta', 'memoria obligatoria', 'm. obligatoria', 'memoria libre', 'm. libre', 'conmemoración', 'feria', 'misa crismal'];
const ROMANO = ['', 'I', 'II', 'III', 'IV'];

const mayus = (s: string) => {
  const letras = s.replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, '');
  return letras.length > 0 && letras.replace(/[^A-ZÁÉÍÓÚÑÜ]/g, '').length / letras.length > 0.6;
};

/** «SAN JUAN DE LA CRUZ, presbítero y doctor de la Iglesia, memoria obligatoria» → nombre, detalle y grado. */
export function partir(titulo: string): Celebracion {
  const t = titulo.replace(/\bT\. ORDINARIO\b/g, 'TIEMPO ORDINARIO').replace(/, FERIA$/, ', feria').replace(/\bb\. Virgen\b/g, 'bienaventurada Virgen');
  const trozos = t.split(/,\s*/);
  let grado = '';
  const ultimo = trozos[trozos.length - 1].trim();
  if (trozos.length > 1 && GRADOS.includes(ultimo.toLowerCase())) {
    grado = trozos.pop()!.replace(/^m\. /, 'memoria ');
  }
  const nombre: string[] = [];
  while (trozos.length && (nombre.length === 0 || mayus(trozos[0]))) nombre.push(trozos.shift()!);
  return { nombre: nombre.join(', '), detalle: trozos.join(', '), grado };
}

const ENTRADAS = santoral.entradas as { clave: string; tipo: 'vida' | 'fiesta'; resumen: string }[];
function resumenDe(titulo: string) {
  const n = normalizar(titulo);
  const e = ENTRADAS.find((x) => new RegExp(`(^|[^a-z])${x.clave}`).test(n));
  return e && { tipo: e.tipo, texto: e.resumen };
}

const NOTAS_TIEMPO: Record<string, string[]> = {
  adviento: [
    'El morado del Adviento es el color de la espera y la preparación. Por eso los domingos no se canta el Gloria: se guarda para la Nochebuena, cuando lo cantaron los ángeles.',
    'La corona de Adviento enciende una vela más cada domingo: la luz crece a medida que se acerca Cristo, luz del mundo.',
    'El Adviento tiene dos partes: hasta el 16 de diciembre mira sobre todo a la segunda venida de Cristo; del 17 al 24, a la preparación inmediata de la Navidad.',
  ],
  navidad: [
    'La Navidad tiene octava: durante ocho días se celebra como un único día de fiesta y en la misa se canta el Gloria.',
    'El tiempo de Navidad no termina el 6 de enero, sino con la fiesta del Bautismo del Señor.',
  ],
  ordinario: [
    'El verde del Tiempo Ordinario es el color de la esperanza y de la vida que crece: es el tiempo de seguir a Cristo en su vida pública, semana a semana.',
    'El Tiempo Ordinario tiene 33 o 34 semanas repartidas en dos tramos: entre la Navidad y la Cuaresma, y entre Pentecostés y el Adviento.',
    'Los sábados sin memoria obligatoria puede celebrarse la memoria de santa María en sábado, una antigua costumbre de honrar a la Virgen ese día.',
  ],
  cuaresma: [
    'En Cuaresma no se canta el Aleluya y, salvo en solemnidades y fiestas, tampoco el Gloria. El altar no se adorna con flores, excepto el IV domingo, «Laetare».',
    'La Cuaresma dura cuarenta días, como el ayuno de Jesús en el desierto, y prepara la Pascua y la renovación de las promesas del bautismo.',
    'Todos los viernes de Cuaresma son de abstinencia de carne, a partir de los 14 años.',
  ],
  triduo: ['El Triduo pascual, desde la misa de la Cena del Señor hasta las Vísperas del Domingo de Resurrección, es el centro de todo el año litúrgico.'],
  pascua: [
    'La Pascua dura cincuenta días, que se celebran como un único gran domingo: se canta el Aleluya y arde el cirio pascual.',
    'En el tiempo pascual, en lugar del Ángelus se reza el Regina Caeli.',
    'En la octava de Pascua cada día se celebra como el mismo Domingo de Resurrección, y en la misa se canta el Gloria.',
  ],
};

function notas(d: DiaBruto, fecha: Date, principal: Celebracion): string[] {
  const out: string[] = [];
  if (d.nota) out.push(d.nota);
  if (d.antifonaO) out.push(`En Vísperas se canta la antífona «${d.antifonaO}» del Magníficat, una de las siete «antífonas O» con las que la Iglesia clama por la venida del Mesías del 17 al 23 de diciembre.`);
  if (d.precepto) out.push('Es día de precepto: los fieles tienen obligación de participar en la misa.');
  if (d.penitencia === 'Ayuno y abstinencia') out.push('Es día de ayuno (de los 18 a los 59 años) y de abstinencia de carne (desde los 14).');
  else if (d.penitencia === 'Abstinencia') out.push('Es día de abstinencia de carne (desde los 14 años).');
  else if (d.penitencia?.startsWith('Ayuno')) out.push('Se recomienda prolongar el ayuno del Viernes Santo hasta la Vigilia pascual.');
  else if (fecha.getUTCDay() === 5 && !/solemnidad/i.test(principal.grado) && d.tiempo !== 'navidad' && d.tiempo !== 'pascua')
    out.push('Los viernes son días penitenciales. En España la abstinencia de carne de los viernes fuera de Cuaresma puede cambiarse por otra obra de piedad, mortificación o caridad.');
  if (d.colores.includes('rosa')) out.push('Hoy puede usarse el color rosa: el morado se aclara porque la fiesta está ya cerca y la liturgia invita a la alegría.');
  if (d.colores.includes('azul')) out.push('En España puede usarse el color azul en la Inmaculada, un privilegio que concedió la Santa Sede.');
  if (/TÉMPORAS/.test(d.titulo)) out.push('Las Témporas son días de acción de gracias a Dios por los frutos de la tierra y el trabajo humano, y de petición por las necesidades de los hombres.');
  if (out.length < 2) {
    const lista = NOTAS_TIEMPO[d.tiempo] ?? [];
    const dia = Math.floor(fecha.valueOf() / 86_400_000);
    if (lista.length) out.push(lista[dia % lista.length]);
  }
  return out.slice(0, 3);
}

function fechaLarga(f: Date) {
  const s = f.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function diaLiturgico(fecha: string): DiaLiturgico | undefined {
  const d = CAL[fecha];
  if (!d) return undefined;
  const f = new Date(`${fecha}T00:00:00Z`);
  const principal = partir(d.titulo);
  const opciones = d.opciones.map((o, i) => ({ ...partir(o), color: d.colores[i + 1] }));
  const etiquetas: string[] = [];
  if (d.precepto) etiquetas.push('Día de precepto');
  if (d.gloria) etiquetas.push('Gloria');
  if (d.credo) etiquetas.push('Credo');
  if (d.salterio) etiquetas.push(`Salterio: semana ${ROMANO[d.salterio]}`);
  etiquetas.push(`Ciclo ${d.ciclo} · año ${d.anoFerial === 'I' ? 'impar' : 'par'}`);
  return {
    forma: 'ordinaria', fecha, fechaLarga: fechaLarga(f), principal, opciones, colores: d.colores, semana: d.semana, tiempo: d.tiempo,
    etiquetas: [...etiquetas, ...d.jornadas], lecturas: d.lecturas,
    resumen: resumenDe(d.titulo), notas: notas(d, f, principal),
  };
}

/** Fecha (AAAA-MM-DD) de hoy en España. */
export function hoyEnEspana(ahora = new Date()): string {
  return ahora.toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
}

/** Días desde `desde` (incluido) en adelante, para que la página siga valiendo si un día no se reconstruye. */
export function ventana(desde: string, antes = 1, despues = 10): DiaLiturgico[] {
  const base = new Date(`${desde}T00:00:00Z`).valueOf();
  const out: DiaLiturgico[] = [];
  for (let i = -antes; i <= despues; i++) {
    const f = new Date(base + i * 86_400_000).toISOString().slice(0, 10);
    for (const d of [diaLiturgico(f), diaTradicional(f)]) if (d) out.push(d);
  }
  return out;
}

/* ---------- Forma extraordinaria (Misal de 1962) ---------- */

interface Dia1962 {
  titulo: string; latin: string; clase: string; colores: string[]; conmemoraciones: string[];
  gloria: boolean; credo: boolean; lecturas: string[]; vida?: string; precepto?: boolean;
}
const CAL62 = calendario1962 as Record<string, Dia1962>;
const D = (s: string) => new Date(`${s}T00:00:00Z`).valueOf();

/** Tiempos del año litúrgico tradicional 2026-2027 (Pascua: 28-III-2027). */
function tiempo1962(fecha: string): { id: string; nombre: string } {
  const t = D(fecha);
  if (t < D('2026-12-25') || (t >= D('2027-11-28') && t < D('2027-12-25'))) return { id: 'adviento', nombre: 'Tiempo de Adviento' };
  if (t <= D('2027-01-13') || t >= D('2027-12-25')) return { id: 'navidad', nombre: 'Tiempo de Navidad' };
  if (t < D('2027-01-24')) return { id: 'epifania', nombre: 'Tiempo después de Epifanía' };
  if (t < D('2027-02-10')) return { id: 'septuagesima', nombre: 'Tiempo de Septuagésima' };
  if (t < D('2027-03-14')) return { id: 'cuaresma', nombre: 'Tiempo de Cuaresma' };
  if (t < D('2027-03-21')) return { id: 'pasion', nombre: 'Tiempo de Pasión' };
  if (t < D('2027-03-28')) return { id: 'pasion', nombre: 'Semana Santa' };
  if (t < D('2027-05-16')) return { id: 'pascua', nombre: 'Tiempo pascual' };
  if (t < D('2027-05-23')) return { id: 'pascua', nombre: 'Octava de Pentecostés' };
  return { id: 'pentecostes', nombre: 'Tiempo después de Pentecostés' };
}

function antifonaMariana(fecha: string): string {
  const t = D(fecha);
  if (t < D('2027-02-02') || t >= D('2027-11-28')) return 'Alma Redemptoris Mater';
  if (t < D('2027-03-27')) return 'Ave Regina cælorum';
  if (t < D('2027-05-23')) return 'Regina cæli';
  return 'Salve Regina';
}

const NOTAS_1962: Record<string, string[]> = {
  adviento: ['En Adviento los ornamentos son morados, no se dice el Gloria y el órgano calla salvo el domingo Gaudete; las Témporas de diciembre son días de oración y penitencia.'],
  navidad: ['En el tiempo de Navidad la Iglesia celebra el misterio de la Encarnación desde la Natividad hasta el 13 de enero, día en que se conmemora el Bautismo del Señor.'],
  epifania: ['Los domingos después de Epifanía muestran a Cristo manifestando su divinidad con sus milagros; el color es el verde.'],
  septuagesima: ['Con la Septuagésima empieza la preparación de la Cuaresma: se dejan el Aleluya y el Gloria y se visten ornamentos morados.'],
  cuaresma: ['En Cuaresma la misa de cada día tiene su propio formulario, herencia de las antiguas estaciones romanas.'],
  pasion: ['Desde el domingo de Pasión se cubren las cruces y las imágenes con velos morados y se omite el salmo Iudica me al pie del altar.'],
  pascua: ['En el tiempo pascual se canta el Aleluya en abundancia y el cirio pascual arde hasta la Ascensión.'],
  pentecostes: ['El tiempo después de Pentecostés, de color verde, representa la vida de la Iglesia guiada por el Espíritu Santo hasta la segunda venida de Cristo.'],
};

const LIBROS: Record<string, string> = {
  Matt: 'Mt', Marc: 'Mc', Luc: 'Lc', Ioann: 'Jn', Ioannes: 'Jn', Eccli: 'Eclo', Sap: 'Sab', Is: 'Is', Isa: 'Is', Prov: 'Prov',
  Phil: 'Flp', Philipp: 'Flp', Act: 'Hch', Acts: 'Hch', Apoc: 'Ap', Hebr: 'Heb', Heb: 'Heb', Ezech: 'Ez', Ier: 'Jer',
  Ephes: 'Ef', Eph: 'Ef', Exod: 'Ex', Exodus: 'Ex', Lev: 'Lev', Levit: 'Lev', Deut: 'Dt', Ias: 'Sant', Iac: 'Sant', Ic: 'Sant',
  Malach: 'Mal', Ioel: 'Jl', Osee: 'Os', Iudith: 'Jdt', Amos: 'Am', Cant: 'Cant', Num: 'Num', Gen: 'Gen', Dan: 'Dan',
  '1 Pet': '1 Pe', '1 Petri': '1 Pe', '2 Petri': '2 Pe', '1 Ioannes': '1 Jn', '1 Ioann': '1 Jn', '1 Iohn': '1 Jn', '1 Ioannnes': '1 Jn',
  '1 Thess': '1 Tes', '3 Reg': '1 Re', '4 Reg': '2 Re',
};
const cita = (c: string) => c.replace(/^((?:\d )?[A-Za-z]+)\.?/, (m, l) => LIBROS[l] ?? l).replace(/\.$/, '');

const CLASE: Record<string, string> = { I: 'I clase', II: 'II clase', III: 'III clase', IV: 'IV clase' };

export function diaTradicional(fecha: string): DiaLiturgico | undefined {
  const d = CAL62[fecha];
  if (!d) return undefined;
  const f = new Date(`${fecha}T00:00:00Z`);
  const tiempo = tiempo1962(fecha);
  const precepto = Boolean(d.precepto || CAL[fecha]?.precepto);
  const etiquetas: string[] = [];
  if (precepto) etiquetas.push('Día de precepto');
  if (d.gloria) etiquetas.push('Gloria');
  if (d.credo) etiquetas.push('Credo');
  etiquetas.push(`Antífona mariana: ${antifonaMariana(fecha)}`);
  const notas: string[] = [];
  if (d.conmemoraciones.length) notas.push(`Conmemoración: ${d.conmemoraciones.join('; ')}.`);
  if (precepto) notas.push('Es día de precepto: los fieles tienen obligación de participar en la misa.');
  if (fecha === '2027-02-10' || fecha === '2027-03-26') notas.push('Es día de ayuno y de abstinencia de carne.');
  else if (fecha === '2027-03-27') notas.push('Se recomienda guardar el ayuno y la abstinencia hasta la Vigilia pascual.');
  else if (/Témporas|Vigilia/.test(d.titulo) && !/Pascua/.test(d.titulo)) notas.push('En los días de Témporas y en las vigilias se recomiendan el ayuno y la abstinencia.');
  if (f.getUTCDay() === 5 && !precepto && fecha !== '2027-03-26') notas.push('La ley de la Iglesia pide abstinencia de carne los viernes.');
  if (d.colores.includes('rosa')) notas.push('Puede usarse el color rosa, signo de alegría a mitad del tiempo penitencial.');
  if (d.colores.includes('azul')) notas.push('En España, por privilegio singular, se permite el color azul en la fiesta de la Inmaculada Concepción.');
  if (notas.length < 2) notas.push(...(NOTAS_1962[tiempo.id] ?? []));
  return {
    forma: 'extraordinaria', fecha, fechaLarga: fechaLarga(f),
    principal: { nombre: d.titulo.replace(/, en la noche$/, ''), detalle: '', grado: CLASE[d.clase] ?? '' },
    latin: d.latin, conmemoraciones: d.conmemoraciones, opciones: [], colores: d.colores,
    semana: /semana|Domingo|Témporas|Octava|Pascua/i.test(d.titulo) ? '' : tiempo.nombre,
    tiempo: tiempo.id, etiquetas, lecturas: d.lecturas.map(cita),
    resumen: d.vida ? { tipo: 'breviario', texto: d.vida } : undefined, notas: notas.slice(0, 3),
  };
}
