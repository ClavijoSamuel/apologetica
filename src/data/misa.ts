/** Guía de la Santa Misa (forma ordinaria del rito romano) para los fieles. */

export type Postura = 'pie' | 'sentado' | 'rodillas' | 'varia';

export interface Dialogo { s: string; p?: string }

export interface ParteMisa {
  id: string;
  parte: string;
  titulo: string;
  postura: Postura;
  que: string;
  dialogo?: Dialogo[];
  consejo?: string;
}

export const POSTURAS: Record<Postura, string> = { pie: 'De pie', sentado: 'Sentados', rodillas: 'De rodillas', varia: 'Según el momento' };

export const MISA: ParteMisa[] = [
  { id: 'entrada', parte: 'Ritos iniciales', titulo: 'Procesión de entrada', postura: 'pie',
    que: 'El sacerdote entra con los ministros mientras se canta. Es el momento de dejar lo que traías y reunirte como comunidad ante Dios. El sacerdote besa el altar, signo de Cristo.',
    consejo: 'Llega unos minutos antes, haz genuflexión ante el sagrario si lo hay y silencia el móvil.' },
  { id: 'saludo', parte: 'Ritos iniciales', titulo: 'Señal de la cruz y saludo', postura: 'pie',
    que: 'La Misa comienza en el nombre de la Trinidad. El sacerdote saluda al pueblo.',
    dialogo: [{ s: 'En el nombre del Padre, y del Hijo, y del Espíritu Santo.', p: 'Amén.' }, { s: 'El Señor esté con vosotros.', p: 'Y con tu espíritu.' }] },
  { id: 'penitencial', parte: 'Ritos iniciales', titulo: 'Acto penitencial', postura: 'pie',
    que: 'Reconocemos nuestros pecados para celebrar dignamente los misterios. Las faltas graves se confiesan en el sacramento de la penitencia, no basta con este acto.',
    dialogo: [{ s: 'Yo confieso ante Dios todopoderoso y ante vosotros, hermanos, que he pecado mucho de pensamiento, palabra, obra y omisión,' }, { s: 'por mi culpa, por mi culpa, por mi gran culpa (golpe de pecho).' }, { s: 'Por eso ruego a santa María, siempre Virgen, a los ángeles, a los santos y a vosotros, hermanos, que intercedáis por mí ante Dios, nuestro Señor.', p: 'Amén.' }, { s: 'Dios todopoderoso tenga misericordia de nosotros, perdone nuestros pecados y nos lleve a la vida eterna.' }, { s: 'Señor, ten piedad.', p: 'Señor, ten piedad.' }, { s: 'Cristo, ten piedad.', p: 'Cristo, ten piedad.' }] },
  { id: 'gloria', parte: 'Ritos iniciales', titulo: 'Gloria y oración colecta', postura: 'pie',
    que: 'El Gloria es un himno de alabanza a la Trinidad; se omite en Adviento y Cuaresma. La colecta recoge las intenciones de todos y concluye con el Amén del pueblo.',
    dialogo: [{ s: 'Oremos… (oración colecta)', p: 'Amén.' }] },
  { id: 'lecturas', parte: 'Liturgia de la Palabra', titulo: 'Primera lectura y salmo', postura: 'sentado',
    que: 'Dios nos habla. La primera lectura suele ser del Antiguo Testamento (en Pascua, de los Hechos) y el salmo es nuestra respuesta orante.',
    dialogo: [{ s: 'Palabra de Dios.', p: 'Te alabamos, Señor.' }],
    consejo: 'Escucha con atención. Si lo deseas, puedes leer antes las lecturas del día en tu Biblia.' },
  { id: 'segunda', parte: 'Liturgia de la Palabra', titulo: 'Segunda lectura (domingos y solemnidades)', postura: 'sentado',
    que: 'Una lectura del Nuevo Testamento, normalmente de las cartas de los apóstoles.',
    dialogo: [{ s: 'Palabra de Dios.', p: 'Te alabamos, Señor.' }] },
  { id: 'evangelio', parte: 'Liturgia de la Palabra', titulo: 'Aleluya y Evangelio', postura: 'pie',
    que: 'Nos ponemos de pie para recibir a Cristo, que nos habla en el Evangelio. Al comienzo se hacen tres cruces pequeñas con el pulgar: en la frente, en los labios y en el pecho. El Aleluya se omite en Cuaresma.',
    dialogo: [{ s: 'El Señor esté con vosotros.', p: 'Y con tu espíritu.' }, { s: 'Lectura del santo Evangelio según san N.', p: 'Gloria a ti, Señor.' }, { s: 'Palabra del Señor.', p: 'Gloria a ti, Señor Jesús.' }] },
  { id: 'homilia', parte: 'Liturgia de la Palabra', titulo: 'Homilía', postura: 'sentado',
    que: 'El sacerdote explica las lecturas y aplica la Palabra a nuestra vida. Es parte de la Misa y se escucha con respeto.' },
  { id: 'credo', parte: 'Liturgia de la Palabra', titulo: 'Credo', postura: 'pie',
    que: 'Los domingos y solemnidades profesamos juntos nuestra fe. Se hace inclinación profunda a las palabras «y por obra del Espíritu Santo…» (en Navidad y la Anunciación, genuflexión).',
    consejo: 'Puedes rezarlo con calma en nuestro devocionario.' },
  { id: 'fieles', parte: 'Liturgia de la Palabra', titulo: 'Oración de los fieles', postura: 'pie',
    que: 'Pedimos por la Iglesia, por los gobernantes, por los necesitados y por la comunidad.',
    dialogo: [{ s: 'Oremos al Señor (petición).', p: 'Te rogamos, óyenos.' }] },
  { id: 'ofertorio', parte: 'Liturgia Eucarística', titulo: 'Presentación de los dones', postura: 'sentado',
    que: 'Se llevan al altar el pan y el vino, que serán el Cuerpo y la Sangre de Cristo. Es también el momento de la colecta: nuestra ayuda a la Iglesia. Con el pan y el vino ofrecemos nuestra vida.',
    dialogo: [{ s: 'Bendito seas, Señor, Dios del universo, por este pan, fruto de la tierra y del trabajo del hombre…', p: 'Bendito seas por siempre, Señor.' }, { s: 'Orad, hermanos, para que este sacrificio mío y vuestro sea agradable a Dios, Padre todopoderoso.', p: 'El Señor reciba de tus manos este sacrificio para alabanza y gloria de su nombre, para nuestro bien y el de toda su santa Iglesia.' }] },
  { id: 'prefacio', parte: 'Liturgia Eucarística', titulo: 'Prefacio y Santo', postura: 'pie',
    que: 'Comienza la plegaria eucarística, el centro de la Misa. Elevamos el corazón y damos gracias. Nos unimos al canto de los ángeles.',
    dialogo: [{ s: 'El Señor esté con vosotros.', p: 'Y con tu espíritu.' }, { s: 'Levantemos el corazón.', p: 'Lo tenemos levantado hacia el Señor.' }, { s: 'Demos gracias al Señor, nuestro Dios.', p: 'Es justo y necesario.' }, { s: 'Santo, Santo, Santo es el Señor, Dios del universo. Llenos están el cielo y la tierra de tu gloria. Hosanna en el cielo. Bendito el que viene en nombre del Señor. Hosanna en el cielo.' }] },
  { id: 'consagracion', parte: 'Liturgia Eucarística', titulo: 'Consagración', postura: 'rodillas',
    que: 'El sacerdote, en la persona de Cristo, repite sus palabras de la Última Cena. El pan y el vino se convierten en el Cuerpo y la Sangre del Señor. Suena la campanilla en las elevaciones: es el momento de adorar.',
    dialogo: [{ s: 'Este es el sacramento de nuestra fe.', p: 'Anunciamos tu muerte, proclamamos tu resurrección. ¡Ven, Señor Jesús!' }],
    consejo: 'Mira la Hostia y el cáliz cuando se elevan. Puedes decir en silencio: «Señor mío y Dios mío».' },
  { id: 'doxologia', parte: 'Liturgia Eucarística', titulo: 'Doxología final', postura: 'rodillas',
    que: 'La plegaria eucarística termina con una alabanza a la Trinidad. El Amén del pueblo es el más solemne de la Misa.',
    dialogo: [{ s: 'Por Cristo, con él y en él, a ti, Dios Padre omnipotente, en la unidad del Espíritu Santo, todo honor y toda gloria por los siglos de los siglos.', p: 'Amén.' }] },
  { id: 'padrenuestro', parte: 'Rito de la comunión', titulo: 'Padrenuestro', postura: 'pie',
    que: 'Rezamos la oración que Jesús nos enseñó, pidiendo el pan de cada día y el perdón.',
    dialogo: [{ s: 'Líbranos, Señor, de todos los males, concédenos la paz en nuestros días…', p: 'Tuyo es el reino, tuyo el poder y la gloria, por siempre, Señor.' }] },
  { id: 'paz', parte: 'Rito de la comunión', titulo: 'Rito de la paz y Cordero de Dios', postura: 'pie',
    que: 'Pedimos la paz de Cristo y nos la damos con un gesto sencillo. Mientras el sacerdote parte el pan, se canta el Cordero de Dios.',
    dialogo: [{ s: 'La paz del Señor esté siempre con vosotros.', p: 'Y con tu espíritu.' }, { s: 'Cordero de Dios, que quitas el pecado del mundo,', p: 'ten piedad de nosotros. (dos veces) … danos la paz.' }] },
  { id: 'comunion', parte: 'Rito de la comunión', titulo: 'Comunión', postura: 'varia',
    que: 'El sacerdote muestra la Hostia y los fieles nos disponemos a recibir a Cristo. Quien comulga debe estar en gracia de Dios y haber guardado el ayuno eucarístico de una hora.',
    dialogo: [{ s: 'Este es el Cordero de Dios que quita el pecado del mundo. Dichosos los invitados a la cena del Señor.', p: 'Señor, no soy digno de que entres en mi casa, pero una palabra tuya bastará para sanarme.' }, { s: 'El Cuerpo de Cristo.', p: 'Amén.' }],
    consejo: 'Después de comulgar, vuelve a tu sitio y dedica unos minutos a la acción de gracias, de rodillas o sentado en silencio. Si no estás en gracia de Dios, no comulgues: confiésate antes.' },
  { id: 'poscomunion', parte: 'Rito de la comunión', titulo: 'Oración después de la comunión', postura: 'pie',
    que: 'El sacerdote reza por los frutos de la comunión.',
    dialogo: [{ s: 'Oremos… (oración)', p: 'Amén.' }] },
  { id: 'conclusion', parte: 'Ritos de conclusión', titulo: 'Bendición y despedida', postura: 'pie',
    que: 'El sacerdote nos bendice y nos envía a vivir lo que hemos celebrado. Quédate hasta el final de la Misa.',
    dialogo: [{ s: 'El Señor esté con vosotros.', p: 'Y con tu espíritu.' }, { s: 'La bendición de Dios todopoderoso, Padre, Hijo + y Espíritu Santo, descienda sobre vosotros.', p: 'Amén.' }, { s: 'Podéis ir en paz.', p: 'Demos gracias a Dios.' }] },
];

export interface Duda { p: string; r: string }
export const DUDAS: Duda[] = [
  { p: '¿Es obligatorio ir a Misa?', r: 'Sí. Los católicos tenemos obligación de participar en la Misa los domingos y las fiestas de precepto, salvo por una causa grave (como enfermedad) o dispensa. Faltar sin motivo grave es pecado grave.' },
  { p: '¿Cuándo puedo comulgar?', r: 'Cuando se está en gracia de Dios, es decir, sin pecado grave sin confesar, y habiendo guardado una hora de ayuno de comida y bebida (el agua y las medicinas no cuentan). Si tienes conciencia de pecado grave, primero debes confesarte.' },
  { p: '¿Qué hago con el pecado venial?', r: 'Se perdona con el acto penitencial, la comunión bien hecha y las buenas obras, aunque se recomienda confesarlo.' },
  { p: '¿Cómo recibo la Comunión?', r: 'Puedes recibirla en la boca o en la mano, según lo permita la norma de tu diócesis. Responde «Amén» al «El Cuerpo de Cristo». Si la recibes en la mano, consume la Hostia delante del ministro.' },
  { p: '¿Cuándo me siento, me pongo de pie o me arrodillo?', r: 'Sigue la indicación de cada parte en esta guía. De pie, para escuchar el Evangelio, el Credo y la oración; sentado, para las lecturas y la homilía; de rodillas, en la consagración. Si hay costumbre local distinta, sigue la de tu parroquia.' },
  { p: '¿Y la forma extraordinaria (Misa tradicional)?', r: 'Usa el selector de arriba: «Forma extraordinaria» muestra el Ordinario del Misal de 1962 en latín y castellano, con las rúbricas y las respuestas del ministro y de los fieles.' },
];
