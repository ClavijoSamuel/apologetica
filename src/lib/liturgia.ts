/**
 * «Hoy en la liturgia»: datos de cada día del calendario litúrgico de España (forma ordinaria).
 * Los datos salen del Calendario litúrgico-pastoral de la CEE (scripts/calendario/extraer.py);
 * los resúmenes de vidas y fiestas son propios (src/data/santoral.json) y las notas, de aquí.
 */
import calendario from '../data/calendario-liturgico.json';
import santoral from '../data/santoral.json';
import { normalizar } from './url';

export interface DiaBruto {
  titulo: string; opciones: string[]; colores: string[]; precepto: boolean; gloria: boolean; credo: boolean;
  lecturas: string[]; oficio: string; teDeum: boolean; antifonaO: string | null; jornadas: string[];
  salterio: number | null; elogio: boolean; penitencia: string | null; tiempo: string; semana: string;
  ciclo: string; anoFerial: string; nota: string | null;
}

export interface Celebracion { nombre: string; detalle: string; grado: string }
export interface DiaLiturgico {
  fecha: string; fechaLarga: string; principal: Celebracion; opciones: (Celebracion & { color?: string })[];
  colores: string[]; semana: string; tiempo: string; etiquetas: string[]; lecturas: string[];
  resumen?: { tipo: 'vida' | 'fiesta'; texto: string }; notas: string[];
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
    fecha, fechaLarga: fechaLarga(f), principal, opciones, colores: d.colores, semana: d.semana, tiempo: d.tiempo,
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
    const d = diaLiturgico(new Date(base + i * 86_400_000).toISOString().slice(0, 10));
    if (d) out.push(d);
  }
  return out;
}
