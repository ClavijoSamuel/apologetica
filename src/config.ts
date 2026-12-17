/**
 * Ajustes generales de la web. Todo lo que diga PENDIENTE está a la espera
 * de que Samuel lo confirme.
 */
export const SITE = {
  nombre: 'Arriba los corazones',
  autor: 'Samuel Clavijo',
  subtitulo: 'Apologética Católica',
  lema: 'Descubriendo el Sagrado Depósito de la Fe de la Iglesia.',
  descripcion:
    'Arriba los corazones, la web de apologética católica de Samuel Clavijo: biblioteca de documentos doctrinales, libros, artículos e infografías, devocionario, Liturgia de las Horas y canto gregoriano.',

  youtube: {
    url: 'https://www.youtube.com/@samuelclavijoapologetica',
    channelId: 'UCmk4k96FgEviy5r1J-NPntw',
    // Vídeo destacado de la portada (de momento, el más visto del canal).
    // Para cambiarlo, pegar aquí el id (lo que va tras «watch?v=») y el título.
    // Series del canal. Para que salga su estante de vídeos, pegar el id de la lista
    // de reproducción (lo que va tras «list=» en su enlace de YouTube).
    series: [
      { titulo: 'Respuestas a objeciones', texto: 'Las preguntas más frecuentes contra la fe católica, respondidas con la Escritura, la Tradición y la razón.', playlistId: '' },
      { titulo: 'Los Padres de la Iglesia', texto: 'Qué creían los primeros cristianos, en sus propias palabras.', playlistId: '' },
      { titulo: 'Doctrina y Magisterio', texto: 'Encíclicas, concilios y catecismos explicados con sencillez.', playlistId: '' },
      { titulo: 'Directos y preguntas', texto: 'Encuentros en directo para resolver vuestras dudas.', playlistId: '' },
    ],
    destacado: { id: 'gbdJslmm_yM', titulo: 'PROTESTANTES 🇪🇸 OLEADA DE CONVERSIONES' },
  },

  contacto: {
    // Sin formulario: los botones de «Escríbeme» abren el correo del visitante.
    email: 'samuelclavijo.apologetica@gmail.com',
  },

  gregoriano: 'https://breviariumgregorianum.com/?lang=es',
};

export const NAV = [
  { href: '/', label: 'Inicio' },
  { href: '/biblioteca', label: 'Biblioteca' },
  { href: '/biblioteca/biblia-apologetica', label: 'Biblia Apologética' },
  { href: '/biblioteca/doctrinas-explicadas', label: 'Doctrinas explicadas' },
  { href: '/historia', label: 'Historia de la Iglesia' },
  { href: '/temas', label: 'Temas' },
  { href: '/preguntas', label: 'Preguntas frecuentes' },
  { href: '/canal', label: 'El Canal' },
  { href: '/devocionario', label: 'Devocionario' },
  { href: '/misa', label: 'La Santa Misa' },
  { href: '/monaguillos', label: 'Monaguillos' },
  { href: '/liturgia-de-las-horas', label: 'Liturgia de las Horas' },
  { href: '/gregoriano', label: 'Gregoriano' },
  { href: '/biblia-en-un-ano', label: 'La Biblia en un año' },
  { href: '/biblia-straubinger', label: 'Biblia Straubinger con comentarios' },
  { href: '/vocacion', label: '¿Dudas vocacionales?' },
  { href: '/acerca-de-mi', label: 'Acerca de mí' },
];

/** Menú superior agrupado. Un elemento con `grupo` se despliega. */
export const MENU: ({ label: string; href: string } | { label: string; grupo: { label: string; href: string }[] })[] = [
  { label: 'Doctrina', grupo: [
    { href: '/temas', label: 'Temas' },
    { href: '/preguntas', label: 'Preguntas frecuentes' },
    { href: '/biblioteca', label: 'Biblioteca' },
    { href: '/biblioteca/doctrinas-explicadas', label: 'Doctrinas explicadas' },
    { href: '/historia', label: 'Historia de la Iglesia' },
  ] },
  { label: 'Biblia', grupo: [
    { href: '/biblia-straubinger', label: 'Biblia Straubinger con comentarios' },
    { href: '/biblioteca/biblia-apologetica', label: 'Biblia Apologética' },
    { href: '/biblia-en-un-ano', label: 'La Biblia en un año' },
  ] },
  { label: 'Misa', grupo: [
    { href: '/misa', label: 'La Santa Misa' },
    { href: '/monaguillos', label: 'Monaguillos' },
    { href: '/servir-la-misa', label: 'Servir la Misa (juego)' },
    { href: '/vivir-la-misa', label: 'Vivir la Misa (repaso)' },
  ] },
  { label: 'Orar', grupo: [
    { href: '/devocionario', label: 'Devocionario' },
    { href: '/liturgia-de-las-horas', label: 'Liturgia de las Horas' },
    { href: '/gregoriano', label: 'Canto gregoriano' },
  ] },
  { href: '/canal', label: 'El canal' },
  { href: '/vocacion', label: '¿Dudas vocacionales?' },
  { href: '/acerca-de-mi', label: 'Acerca de mí' },
];
