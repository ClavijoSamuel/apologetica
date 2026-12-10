/**
 * Datos de la infografía «Cismas y Reformas», a partir del original de
 * Ignacio Torres Solís. Cada nodo puede tener fecha, nota, descripción e hijos.
 */
export interface Nodo {
  id?: string;
  nombre: string;
  fecha?: string;
  nota?: string;
  desc?: string;
  color?: string;
  hijos?: (Nodo | string)[];
}

export interface Bloque {
  id: string;
  titulo: string;
  familias: Nodo[];
}

export const BLOQUES: Bloque[] = [
  {
    id: 'oriente',
    titulo: 'Cismas orientales',
    familias: [
      {
        id: 'asiria',
        nombre: 'Iglesia Asiria de Oriente',
        fecha: '431',
        color: '#a3326a',
        desc: 'Se separó tras el Concilio de Éfeso (431) al rechazar la condena de Nestorio, que enseñaba que en Cristo había dos personas distintas, una divina y otra humana. En el Sínodo de Bet Lapat (484) los obispos persas adoptaron oficialmente esa doctrina, quedando fuera de la comunión con Roma y Constantinopla. Con el tiempo desarrolló una tradición propia que se expandió hasta la India, Asia Central y China.',
        hijos: ['Iglesia Asiria de Oriente (Iglesia «nestoriana»)'],
      },
      {
        id: 'orientales',
        nombre: 'Iglesias Ortodoxas Orientales',
        fecha: '451',
        color: '#24427a',
        desc: 'Se separaron tras el Concilio de Calcedonia (451) por rechazar su definición de las dos naturalezas de Cristo, divina y humana, en una sola Persona. Defendían una única naturaleza divino-humana (miafisismo). Influyeron también las tensiones políticas con el Imperio bizantino y las rivalidades culturales entre las regiones helenizadas y los pueblos semitas y africanos.',
        hijos: [
          'Iglesia Copta Ortodoxa de Alejandría (Egipto)',
          'Iglesia Ortodoxa Siria (también llamada jacobita)',
          'Iglesia Apostólica Armenia',
          'Iglesia Ortodoxa Etíope Tewahedo',
          'Iglesia Ortodoxa Eritrea Tewahedo',
          'Iglesia Ortodoxa Siro-Malankar de la India',
        ],
      },
      {
        id: 'ortodoxa',
        nombre: 'Iglesia Ortodoxa',
        fecha: '1054',
        color: '#2b8a6b',
        desc: 'El Cisma de Oriente (1054) separó a la Iglesia bizantina, encabezada por Constantinopla, de la Iglesia de Roma, por disputas doctrinales (como el Filioque) y rivalidades políticas. Esta división selló la fractura entre Oriente y Occidente. Hoy la forman Iglesias autocéfalas (con gobierno propio) unidas en la fe y los sacramentos, pero sin la comunión con el sucesor de Pedro.',
        hijos: [
          { nombre: 'Patriarcado Ecuménico de Constantinopla', nota: 'Una de las Iglesias antiguas (Pentarquía)' },
          { nombre: 'Patriarcado de Alejandría y de toda África', nota: 'Una de las Iglesias antiguas (Pentarquía)' },
          { nombre: 'Patriarcado de Antioquía y de todo el Oriente', nota: 'Una de las Iglesias antiguas (Pentarquía)' },
          { nombre: 'Patriarcado de Jerusalén', nota: 'Una de las Iglesias antiguas (Pentarquía)' },
          { nombre: 'Patriarcado de Moscú', nota: 'Declaró autocefalia propia en 1448, reconocida en 1589' },
          { nombre: 'Patriarcado de Serbia', nota: 'Autocefalia otorgada en 1219; varias restauraciones' },
          { nombre: 'Patriarcado de Rumanía', nota: 'Autocefalia reconocida en 1885, patriarcado desde 1925' },
          { nombre: 'Patriarcado de Bulgaria', nota: 'Autocefalia reconocida en 1945; patriarcado desde 1961' },
          { nombre: 'Iglesia Ortodoxa de Georgia', nota: 'Autocefalia en 1917; patriarcado reconocido más tarde' },
          { nombre: 'Iglesia de Chipre', nota: 'Una de las Iglesias autocéfalas más tempranas' },
          { nombre: 'Iglesia de Grecia', nota: 'Autocefalia declarada en 1833, reconocida en 1850' },
          { nombre: 'Iglesia Ortodoxa de Polonia', nota: 'Autocefalia reconocida en 1924' },
          { nombre: 'Iglesia Ortodoxa de Albania', nota: 'Autocefalia reconocida en 1937' },
          { nombre: 'Iglesia Ortodoxa de las Tierras Checas y Eslovaquia', nota: 'Concedida por Moscú en 1951 y por Constantinopla en 1998' },
          { nombre: 'Iglesia Ortodoxa en América', nota: 'Concedida por Moscú en 1970; el reconocimiento completo es disputado' },
          { nombre: 'Iglesia Ortodoxa de Ucrania', nota: 'Otorgada por Constantinopla en 2018-2019; reconocida solo por algunas Iglesias' },
        ],
      },
      {
        id: 'husita',
        nombre: 'Iglesia Husita Checoslovaca',
        fecha: '1920',
        color: '#c0392b',
        desc: 'Fundada en 1920 por sacerdotes católicos disidentes en Checoslovaquia. Continúa activa en la República Checa y Eslovaquia como heredera del movimiento de Jan Hus.',
        hijos: ['Czechoslovak Hussite Church (CCH)'],
      },
    ],
  },
  {
    id: 'reforma',
    titulo: 'La Reforma protestante (s. XVI)',
    familias: [
      {
        id: 'luteranismo',
        nombre: 'Luteranismo',
        fecha: '1517',
        color: '#1f9fd0',
        desc: 'Nace con Martín Lutero, que en 1517 publicó sus 95 tesis en Wittenberg. Sostiene la justificación por la sola fe y la Escritura como única regla de fe. Su doctrina se fijó en la Confesión de Augsburgo (1530) y se extendió como Iglesias nacionales en Alemania y Escandinavia.',
        hijos: [
          { nombre: 'Iglesias nacionales luteranas', hijos: ['Iglesia Evangélica Luterana de Dinamarca', 'Iglesia de Suecia', 'Iglesia de Noruega', 'Iglesia de Finlandia'] },
          { nombre: 'Iglesia Evangélica en Alemania', hijos: ['Iglesia Evangélica en Sajonia', 'Iglesia Evangélica en Baviera', 'Iglesia Evangélica en Württemberg', 'Hasta 20 Iglesias regionales luteranas, reformadas o unidas alemanas'] },
          { nombre: 'Iglesias luteranas fuera de Europa', hijos: ['Iglesia Evangélica Luterana en América (ELCA)', 'Iglesia Luterana–Sínodo de Misuri (LCMS)', 'Unas 60 a 70 Iglesias luteranas distintas en EE. UU.', 'Alrededor de 30 Iglesias luteranas nacionales en América Latina', 'En África, unas 30 Iglesias miembro de la Federación en 22 países', 'En Asia, unas 55 Iglesias miembro repartidas en 19 países'] },
        ],
      },
      {
        id: 'zwinglianismo',
        nombre: 'Zwinglianismo',
        fecha: '1525',
        color: '#1b4f72',
        desc: 'Ulrico Zuinglio impulsó la reforma en Zúrich desde 1519 y abolió la Misa en 1525. Negaba la presencia real de Cristo en la Eucaristía, que entendía como simple memorial. Tras su muerte (1531), su corriente se fundió con el calvinismo.',
        hijos: ['Iglesias incorporadas a muchas reformadas suizas, entre otras'],
      },
      {
        id: 'calvinismo',
        nombre: 'Calvinismo',
        fecha: '1536',
        color: '#1d8a2a',
        desc: 'Juan Calvino organizó en Ginebra una reforma más radical que la luterana, expuesta en su Institución de la religión cristiana (1536). Destaca la soberanía absoluta de Dios y la doble predestinación. De él proceden las Iglesias reformadas y presbiterianas, y de su ámbito surgieron puritanos, congregacionalistas y bautistas.',
        hijos: [
          { nombre: 'Iglesias reformadas históricas', hijos: ['Iglesia Reformada de Suiza', 'Iglesia Protestante Unida de Francia (une calvinistas y luteranos)', 'Iglesia Reformada de los Países Bajos', 'Iglesia Reformada de Hungría', 'Iglesia Reformada de Alemania'] },
          { nombre: 'Iglesias reformadas en América y otras regiones', hijos: ['Reformed Church in America (RCA), una de las más antiguas de EE. UU.', 'Christian Reformed Church in North America (CRCNA), más conservadora, de origen neerlandés', 'Reformed Church of South Africa (NGK), principal Iglesia calvinista del país', 'Iglesias reformadas de Corea, Nigeria, Indonesia, Taiwán, etc.'] },
          { nombre: 'Iglesias presbiterianas', color: '#e0911a', desc: 'Organizadas por John Knox en Escocia (1560): gobierno por presbíteros (ancianos) en lugar de obispos.', hijos: ['Presbyterian Church (USA)', 'Presbyterian Church in America', 'Orthodox Presbyterian Church (EE. UU.)', 'Presbyterian Church of Brazil', 'Presbyterian Church of Korea (HapDong)', 'Presbyterian Church of Nigeria', 'Presbyterian Church of East Africa', 'Presbyterian Church in India', 'Church of Scotland', 'Presbyterian Church in Taiwan'] },
          {
            nombre: 'Puritanismo',
            fecha: 's. XVI-XVII',
            color: '#7b1e2b',
            desc: 'Movimiento calvinista dentro de la Iglesia de Inglaterra que quería «purificarla» de todo resto católico.',
            hijos: [
              { nombre: 'Congregacionalismo', fecha: '1600s', color: '#6c2a8a', desc: 'Cada congregación local se gobierna con total autonomía. Llegó a América con los Padres Peregrinos (1620).', hijos: ['Hoy quedan minorías autónomas que mantienen el gobierno local independiente y la herencia puritana calvinista'] },
              { nombre: 'Bautistas', fecha: '1609', color: '#5a2bd4', desc: 'Surgen en 1609 en Ámsterdam con John Smyth, separatista inglés: solo bautizan a creyentes adultos, por inmersión.', hijos: ['Bautistas del Sur (Southern Baptists)', 'Bautistas del Norte o American Baptists', 'Bautistas Generales (arminianos)', 'Bautistas Particulares (calvinistas o reformados)', 'Bautistas del Séptimo Día', 'Bautistas del Libre Albedrío (Free Will)', 'Bautistas Independientes o Fundamentalistas', 'Bautistas Nacionales (por países o regiones)'] },
            ],
          },
          { nombre: 'Anabaptistas', fecha: '1525', color: '#d4249c', desc: 'La «Reforma radical» nacida en Zúrich (1525) en torno a Conrad Grebel: rechazan el bautismo de niños y rebautizan a los adultos; muchos abrazan el pacifismo y la separación del mundo.', hijos: ['Huteritas (Moravia, 1528)', 'Menonitas (Países Bajos, 1536)', 'Amish (Suiza, 1693)', 'Hermanos en Cristo / Brethren (s. XVIII)'] },
        ],
      },
      {
        id: 'anglicanismo',
        nombre: 'Anglicanismo',
        fecha: '1534',
        color: '#e5502a',
        desc: 'Enrique VIII rompió con Roma en 1534 (Acta de Supremacía) al no obtener la nulidad de su matrimonio, y se proclamó cabeza de la Iglesia en Inglaterra. Con Eduardo VI e Isabel I adoptó doctrinas protestantes (Libro de Oración Común, Treinta y Nueve Artículos).',
        hijos: [
          { nombre: 'Comunión Anglicana oficial (42 provincias)', hijos: ['42 provincias autónomas (Inglaterra, EE. UU., Canadá, Nigeria, Kenia, Australia, etc.)'] },
          { nombre: 'Iglesias anglicanas independientes', hijos: ['Anglican Church in North America (ACNA)', 'Reformed Episcopal Church (REC)', 'Traditional Anglican Communion (TAC)', 'Anglican Province of America (APA)', 'Free Church of England'] },
        ],
      },
    ],
  },
  {
    id: 'posteriores',
    titulo: 'Movimientos posteriores (s. XVIII-XX)',
    familias: [
      {
        id: 'metodismo',
        nombre: 'Metodismo',
        fecha: '1700s',
        color: '#23256e',
        desc: 'Surge en el siglo XVIII dentro del anglicanismo con John y Charles Wesley: predicación al aire libre, conversión personal y búsqueda de la santidad, con teología arminiana. Acabó constituyéndose en Iglesias separadas.',
        hijos: ['Methodist Church of Great Britain (Reino Unido)', 'United Methodist Church (UMC), la mayor del mundo, con sede en EE. UU.', 'African Methodist Episcopal Church (AME), fundada en 1816 por afroamericanos', 'Free Methodist Church, s. XIX, con énfasis en la santidad personal', 'Wesleyan Church, fiel al arminianismo original', 'Evangelical Methodist Church, Primitive Methodist Church, entre otras'],
      },
      {
        id: 'millerismo',
        nombre: 'Millerismo y adventismo',
        fecha: '1800s',
        color: '#6d2f8e',
        desc: 'El predicador baptista William Miller anunció la segunda venida de Cristo para 1843-1844. Tras el «Gran Chasco» de 1844, sus seguidores se dividieron en varias corrientes adventistas.',
        hijos: [
          { nombre: 'Adventistas sabatistas', color: '#3a9a2a', hijos: ['Iglesia de Dios (7.º Día)', 'Adventistas del 7.º Día (Ellen G. White)', 'Reformistas del 7.º Día', 'Davidianos / Rama Davidiana'] },
          { nombre: 'Adventistas del 1.er día', color: '#2a8f9a', hijos: ['Advent Christian Church (Iglesia Cristiana Adventista)', 'Church of God (Abrahamic Faith)', 'Primitive Advent Christian Church', 'Testigos de Jehová (1870)'] },
        ],
      },
      {
        id: 'restauracionistas',
        nombre: 'Avivamientos restauracionistas',
        fecha: 's. XIX',
        color: '#b09a14',
        desc: 'Movimientos del siglo XIX que pretenden «restaurar» una supuesta Iglesia primitiva perdida, y que en varios casos niegan doctrinas centrales como la Trinidad.',
        hijos: ['Cristadelfianos', 'La Iglesia de Jesucristo de los Santos de los Últimos Días (mormones)'],
      },
      {
        id: 'pentecostalismo',
        nombre: 'Movimiento de santidad y pentecostalismo',
        fecha: '1901-1906',
        color: '#d22020',
        desc: 'El movimiento de santidad (s. XIX), salido del metodismo, buscaba una «segunda bendición». De él nace el pentecostalismo en Topeka (1901) y en la calle Azusa de Los Ángeles (1906), centrado en el bautismo en el Espíritu y el don de lenguas.',
        hijos: [
          { nombre: 'Pentecostales clásicos trinitarios', hijos: ['Asambleas de Dios', 'Iglesia de Dios (Cleveland, Tennessee)', 'Iglesia del Evangelio Cuadrangular', 'Pentecostal Holiness Church (de orientación trinitaria)'] },
          { nombre: 'Pentecostales unicitarios', hijos: ['United Pentecostal Church International (UPCI)', 'Asamblea Apostólica de la Fe en Cristo Jesús', 'Iglesia Pentecostal de la Unicidad de Dios'] },
          { nombre: 'Pentecostales de santidad', hijos: ['International Pentecostal Holiness Church (IPHC)', 'Church of God of Prophecy', 'Free Pentecostal Holiness Church'] },
        ],
      },
      {
        id: 'evangelicalismo',
        nombre: 'Evangelicalismo',
        fecha: 's. XVIII-XX',
        color: '#4d6b12',
        desc: 'Corriente transversal nacida de los «Grandes Despertares» de los siglos XVIII y XIX: conversión personal, autoridad de la Biblia y evangelización. En el siglo XX se multiplica en miles de denominaciones independientes.',
        hijos: ['Evangelicalismo histórico o clásico', 'Evangelicalismo fundamentalista', 'Neoevangelicalismo o evangelicalismo moderno', 'Evangelicalismo carismático / pentecostal', 'Evangelicalismo bautista', 'Evangelicalismo metodista y de santidad', 'Evangelicalismo reformado / calvinista contemporáneo', 'Evangelicalismo anabautista y comunitario', 'Evangelicalismo liberal o progresista', 'Evangelicalismo político y social', 'Evangelicalismo global y regional'],
      },
    ],
  },
];

/** Cronología del original. `ir` apunta a la familia correspondiente. */
export const CRONOLOGIA = [
  { fecha: '431', texto: 'Concilio de Éfeso: separación de la Iglesia de Oriente (asiria o «nestoriana»).', ir: 'asiria' },
  { fecha: '451', texto: 'Concilio de Calcedonia: separación de las Iglesias ortodoxas orientales (copta, siríaca, armenia, etíope, eritrea y malankar).', ir: 'orientales' },
  { fecha: '1054', texto: 'Cisma de Oriente: separación de la Iglesia ortodoxa bizantina (patriarcados de Constantinopla, Alejandría, Antioquía y Jerusalén).', ir: 'ortodoxa' },
  { fecha: '1517', texto: 'Reforma protestante: separación de la Iglesia luterana (Martín Lutero).', ir: 'luteranismo' },
  { fecha: '1525', texto: 'Reforma suiza: separación del movimiento zwingliano, base del calvinismo posterior.', ir: 'zwinglianismo' },
  { fecha: '1534', texto: 'Cisma anglicano: separación de la Iglesia de Inglaterra (Enrique VIII).', ir: 'anglicanismo' },
  { fecha: '1609', texto: 'Movimiento bautista: surge dentro del calvinismo inglés.', ir: 'calvinismo' },
  { fecha: '1600s', texto: 'Movimiento congregacionalista y puritano: separación del anglicanismo.', ir: 'calvinismo' },
  { fecha: '1700s', texto: 'Metodismo: surge como reforma dentro del anglicanismo.', ir: 'metodismo' },
  { fecha: '1800s', texto: 'Movimiento adventista y restauracionista: surgen los adventistas, mormones y Testigos de Jehová.', ir: 'millerismo' },
  { fecha: '1901-1906', texto: 'Pentecostalismo: surge del movimiento de santidad metodista.', ir: 'pentecostalismo' },
  { fecha: 'S. XX', texto: 'Evangelicalismo moderno y neopentecostalismo: multiplicación en miles de denominaciones independientes.', ir: 'evangelicalismo' },
];
