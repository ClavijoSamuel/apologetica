/**
 * Ajustes generales de la web. Todo lo que diga PENDIENTE está a la espera
 * de que Samuel lo confirme.
 */
export const SITE = {
  nombre: 'Samuel Clavijo',
  subtitulo: 'Apologética Católica',
  lema: 'Descubriendo el Sagrado Depósito de la Fe de la Iglesia. ¡Arriba los corazones!',
  descripcion:
    'Web personal de Samuel Clavijo, apologeta católico: biblioteca de documentos doctrinales, libros, artículos e infografías, devocionario, Liturgia de las Horas y canto gregoriano.',

  youtube: {
    url: 'https://www.youtube.com/@samuelclavijoapologetica',
    channelId: 'UCmk4k96FgEviy5r1J-NPntw',
  },

  contacto: {
    // PENDIENTE: correo de contacto real.
    email: 'contacto@ejemplo.com',
    // PENDIENTE: si se quiere un formulario que envíe correos sin abrir el
    // programa de correo, crear un formulario gratis en https://formspree.io
    // y pegar aquí su dirección (p. ej. 'https://formspree.io/f/abcdwxyz').
    // Si se deja vacío, el formulario abre el correo del visitante.
    formAction: '',
  },

  gregoriano: 'https://breviariumgregorianum.com/?lang=es',
};

export const NAV = [
  { href: '/', label: 'Inicio' },
  { href: '/biblioteca', label: 'Biblioteca' },
  { href: '/canal', label: 'El Canal' },
  { href: '/devocionario', label: 'Devocionario' },
  { href: '/liturgia-de-las-horas', label: 'Liturgia de las Horas' },
  { href: '/gregoriano', label: 'Gregoriano' },
  { href: '/vocacion', label: '¿Dudas vocacionales?' },
  { href: '/acerca-de-mi', label: 'Acerca de mí' },
];
