/** Contenido del apartado «Monaguillos». Basado en el Manual del monaguillo de liturgiapapal.org (forma ordinaria del rito romano). */

export type Cat = 'Ornamentos' | 'Vasos sagrados' | 'Objetos' | 'Lienzos' | 'Libros';

export interface Objeto { id: string; nombre: string; cat: Cat; texto: string; tarea?: string }

export const CATEGORIAS: Cat[] = ['Ornamentos', 'Vasos sagrados', 'Objetos', 'Lienzos', 'Libros'];

export const GLOSARIO: Objeto[] = [
  // Ornamentos
  { id: 'amito', nombre: 'Amito', cat: 'Ornamentos', texto: 'Lienzo blanco cuadrado con dos cintas. Se coloca en el cuello para cubrir la ropa ordinaria. No es obligatorio.', tarea: 'Si el sacerdote lo usa, es lo primero que se pone al revestirse.' },
  { id: 'alba', nombre: 'Alba', cat: 'Ornamentos', texto: 'Túnica blanca larga hasta los pies, parecida a una camisa. La usan obispos, sacerdotes y diáconos.' },
  { id: 'sobrepelliz', nombre: 'Sobrepelliz (cota)', cat: 'Ornamentos', texto: 'Prenda blanca parecida al alba pero más corta. Se usa en celebraciones distintas de la Misa.' },
  { id: 'cingulo', nombre: 'Cíngulo', cat: 'Ornamentos', texto: 'Cordón largo con borlas en los extremos que ajusta el alba a la cintura. Se usa doblado por la mitad.', tarea: 'Mientras el sacerdote se pone el alba, tomas el cíngulo doblado por el centro (el doblez a la izquierda, las borlas a la derecha) y se lo pasas por la espalda, a la altura de la cintura.' },
  { id: 'estola', nombre: 'Estola', cat: 'Ornamentos', texto: 'Franja de tela que se coloca sobre los hombros. Obispos y sacerdotes la llevan con los extremos cayendo por delante; el diácono, cruzada desde el hombro izquierdo y sujeta con el cíngulo.' },
  { id: 'dalmatica', nombre: 'Dalmática', cat: 'Ornamentos', texto: 'Ornamento amplio con mangas, propio del diácono. También puede usarla el obispo bajo la casulla. Es del color del día.' },
  { id: 'casulla', nombre: 'Casulla', cat: 'Ornamentos', texto: 'Prenda amplia con una abertura para la cabeza, propia del sacerdote y del obispo en la Misa. Es del color litúrgico del día.' },
  { id: 'capa', nombre: 'Capa pluvial', cat: 'Ornamentos', texto: 'Capa larga que se sujeta por delante con un broche. Se usa poco en la Misa y más en otras celebraciones. Es del color del día.' },
  { id: 'mitra', nombre: 'Mitra', cat: 'Ornamentos', texto: 'Sombrero alto y apuntado propio de los obispos.', tarea: 'Un monaguillo se encarga de sostenerla cuando el obispo no la lleva puesta.' },
  { id: 'baculo', nombre: 'Báculo', cat: 'Ornamentos', texto: 'Bastón largo con la parte superior curva. Es el signo del obispo como pastor.', tarea: 'Un monaguillo lo sostiene cuando el obispo no lo usa.' },
  { id: 'solideo', nombre: 'Solideo', cat: 'Ornamentos', texto: 'Pequeño casquete circular que llevan los obispos en la cabeza cuando no tienen la mitra.' },
  { id: 'anillo', nombre: 'Anillo y cruz pectoral', cat: 'Ornamentos', texto: 'Insignias del obispo: el anillo en la mano derecha y la cruz colgada del cuello.' },
  { id: 'palio', nombre: 'Palio', cat: 'Ornamentos', texto: 'Franja blanca con cruces negras que llevan los arzobispos sobre los hombros, encima de la casulla. Lo concede el papa y simboliza al pastor que carga la oveja.' },
  { id: 'humeral', nombre: 'Paño de hombros (humeral)', cat: 'Ornamentos', texto: 'Tela rectangular blanca que se usa para sostener el Santísimo Sacramento.' },
  { id: 'vimpas', nombre: 'Vimpas', cat: 'Ornamentos', texto: 'Parecidas al paño de hombros, sirven para sostener la mitra y el báculo del obispo sin tocarlos directamente. Algunos lugares usan guantes blancos.' },
  // Vasos sagrados
  { id: 'caliz', nombre: 'Cáliz', cat: 'Vasos sagrados', texto: 'Copa, generalmente de metal, donde se pone el vino y el agua que se convertirán en la Sangre de Cristo.', tarea: 'Lo llevas al altar en la presentación de los dones y lo recoges después de las purificaciones. Tócalo con mucho respeto.' },
  { id: 'patena', nombre: 'Patena', cat: 'Vasos sagrados', texto: 'Plato metálico donde se coloca la hostia grande que, tras la consagración, será el Cuerpo de Cristo.' },
  { id: 'copon', nombre: 'Copón', cat: 'Vasos sagrados', texto: 'Parecido al cáliz pero más abierto. Contiene las hostias pequeñas para la comunión de los fieles.' },
  { id: 'custodia', nombre: 'Custodia', cat: 'Vasos sagrados', texto: 'Objeto alto y metálico con un cristal en el centro, para exponer el Cuerpo de Cristo fuera de la Misa.' },
  // Objetos
  { id: 'vinajeras', nombre: 'Vinajeras', cat: 'Objetos', texto: 'Dos jarritas, una con vino y otra con agua, que se sirven en el cáliz.', tarea: 'Las pasas al sacerdote sujetándolas por el lado contrario al asa y con el asa girada unos 45 grados, para que la tome con facilidad.' },
  { id: 'campanilla', nombre: 'Campanilla', cat: 'Objetos', texto: 'Instrumento metálico en forma de copa invertida que suena al golpearse. Llama la atención de los presentes en momentos concretos.', tarea: 'Tocarla es tu tarea: al comenzar la epíclesis y en cada elevación.' },
  { id: 'bandeja', nombre: 'Bandeja de comunión', cat: 'Objetos', texto: 'Plato alargado, a menudo con mango, que se coloca bajo quien comulga para que el Cuerpo de Cristo no caiga al suelo.', tarea: 'La colocas bajo la boca o las manos de cada fiel, acompañando el movimiento del sacerdote.' },
  { id: 'aguamanil', nombre: 'Aguamanil', cat: 'Objetos', texto: 'Jarra con asa grande con el agua para lavar las manos del sacerdote.', tarea: 'Con la mano derecha viertes el agua sobre las manos del sacerdote hasta que las levanta.' },
  { id: 'jofaina', nombre: 'Jofaina', cat: 'Objetos', texto: 'Recipiente que recoge el agua que cae de las manos del sacerdote.', tarea: 'La sostienes con la mano izquierda para que no se moje el suelo.' },
  { id: 'acetre', nombre: 'Acetre', cat: 'Objetos', texto: 'Recipiente del agua bendita.', tarea: 'En el rito de aspersión lo sostienes junto al sacerdote, caminando a su derecha.' },
  { id: 'hisopo', nombre: 'Hisopo', cat: 'Objetos', texto: 'Vara metálica que el sacerdote moja en el acetre para rociar a los fieles y a los objetos.' },
  { id: 'incienso', nombre: 'Incienso', cat: 'Objetos', texto: 'Resina en forma de polvo o granos que se quema sobre un carbón. Su humo simboliza la adoración y la oración que sube a Dios.' },
  { id: 'naveta', nombre: 'Naveta', cat: 'Objetos', texto: 'Recipiente metálico, antes con forma de barquita, que guarda el incienso. Tiene una cucharilla para ponerlo en el incensario.', tarea: 'La sostienes abierta con la mano derecha, con la izquierda sobre el pecho, mientras el sacerdote pone incienso.' },
  { id: 'incensario', nombre: 'Incensario (turíbulo)', cat: 'Objetos', texto: 'Recipiente colgado de tres cadenas, con tapa de otra cadena, donde se pone el carbón y se quema el incienso.', tarea: 'Es la función del turiferario: mantenerlo encendido, entregarlo e incensar.' },
  { id: 'cruz', nombre: 'Cruz procesional', cat: 'Objetos', texto: 'Crucifijo en un asta alta que se lleva en las procesiones. Cuando no se usa, se apoya en una base.', tarea: 'La lleva el cruciferario.' },
  { id: 'ciriales', nombre: 'Ciriales', cat: 'Objetos', texto: 'Candeleros con vela que se llevan en procesión flanqueando la cruz y el ambón durante el Evangelio.', tarea: 'Los llevan los ceroferarios.' },
  { id: 'crismeras', nombre: 'Crismeras', cat: 'Objetos', texto: 'Recipientes de los tres óleos que bendice el obispo el Jueves Santo: óleo de los catecúmenos, óleo de los enfermos y santo crisma.' },
  // Lienzos
  { id: 'mantel', nombre: 'Mantel', cat: 'Lienzos', texto: 'Tela grande que cubre el altar para celebrar la Misa. Suele estar siempre puesto, aunque en algunas iglesias se retira y se coloca antes de la Misa.' },
  { id: 'corporal', nombre: 'Corporal', cat: 'Lienzos', texto: 'Tela cuadrada, doblada en nueve partes, que se extiende sobre el altar para colocar encima el cáliz, la patena y los copones. A veces se guarda en una bolsa rígida.' },
  { id: 'purificador', nombre: 'Purificador', cat: 'Lienzos', texto: 'Pequeña tela rectangular con la que el sacerdote limpia los vasos sagrados.' },
  { id: 'manutergio', nombre: 'Manutergio', cat: 'Lienzos', texto: 'Toalla con la que el sacerdote se seca las manos tras lavárselas.', tarea: 'Lo llevas sobre el antebrazo izquierdo y se lo ofreces; luego lo recoges.' },
  { id: 'palia', nombre: 'Palia', cat: 'Lienzos', texto: 'Tela cuadrada con un cartón o madera en su interior, por eso es rígida. Cubre el cáliz para protegerlo del polvo y los insectos.' },
  { id: 'velo-caliz', nombre: 'Velo del cáliz', cat: 'Lienzos', texto: 'Tela del mismo material que la casulla que cubre el cáliz cuando no se usa. No es obligatorio y casi no se emplea.', tarea: 'Si se usa, tras llevar el cáliz el sacerdote te lo entrega y lo dejas en la credencia.' },
  { id: 'velo-copon', nombre: 'Velo del copón', cat: 'Lienzos', texto: 'Tela circular que cubre el copón cuando contiene hostias consagradas. Indica que dentro está el Cuerpo de Cristo.' },
  // Libros
  { id: 'misal', nombre: 'Misal', cat: 'Libros', texto: 'Libro con todas las oraciones del sacerdote en la Misa, salvo las lecturas y la homilía.', tarea: 'Está en la sede; en la Liturgia Eucarística pasa al altar, sobre un atril o directamente.' },
  { id: 'leccionario', nombre: 'Leccionario', cat: 'Libros', texto: 'Libro con todas las lecturas de la Misa. Se coloca siempre en el ambón.' },
  { id: 'evangeliario', nombre: 'Evangeliario', cat: 'Libros', texto: 'Libro que contiene solo los Evangelios, más adornado por llevar las palabras de Jesús. Se usa en ocasiones solemnes. Se coloca sobre el altar hasta el Evangelio, pasa al ambón durante su proclamación y después va a la credencia.' },
  { id: 'fieles', nombre: 'Oración de los fieles', cat: 'Libros', texto: 'Libro con las peticiones que se hacen antes de la Liturgia Eucarística. Suele estar en el ambón.' },
  { id: 'rituales', nombre: 'Rituales', cat: 'Libros', texto: 'Libros con las oraciones de celebraciones distintas de la Misa: bautismo, matrimonio, bendiciones…' },
];

export interface Zona { id: string; nombre: string; texto: string }
export const ZONAS: Zona[] = [
  { id: 'nave', nombre: 'Nave', texto: 'La parte grande de la iglesia, con los bancos, donde están los fieles.' },
  { id: 'presbiterio', nombre: 'Presbiterio', texto: 'Zona elevada, a la que se sube por escalones, donde está el sacerdote. Tu lugar de servicio está aquí; el sacerdote te dirá cuál es, porque cambia de una iglesia a otra.' },
  { id: 'altar', nombre: 'Altar', texto: 'La mesa donde el sacerdote ofrece la Misa. Lleva un mantel y, sobre él o a su lado, velas y un crucifijo. Al pasar delante durante la Misa se hace inclinación profunda.' },
  { id: 'ambon', nombre: 'Ambón', texto: 'El atril desde donde se proclaman las lecturas. Allí está siempre el Leccionario.' },
  { id: 'sede', nombre: 'Sede', texto: 'El asiento del sacerdote. Allí se coloca el Misal hasta la Liturgia Eucarística.' },
  { id: 'credencia', nombre: 'Credencia', texto: 'La mesita junto al altar donde se colocan los objetos que sirven para ayudar a la Misa: cáliz, vinajeras, aguamanil, jofaina, manutergio, campanilla, bandeja de comunión…' },
  { id: 'sagrario', nombre: 'Sagrario', texto: 'La caja donde se guardan las hostias consagradas. Allí está realmente presente Jesús. Una lamparita encendida junto a él indica que está el Santísimo. Fuera de la Misa, haz genuflexión siempre que pases delante.' },
  { id: 'bautisterio', nombre: 'Bautisterio', texto: 'Zona de la pila bautismal, el gran recipiente de agua que solo se usa para bautizar. No lo confundas con las pilas de agua bendita de la entrada. No todas las iglesias tienen bautisterio.' },
  { id: 'confesionario', nombre: 'Confesionarios', texto: 'Lugares con puertas, en la nave, donde los fieles se confiesan.' },
];

export interface Color { id: string; nombre: string; hex: string; significado: string; cuando: string }
export const COLORES: Color[] = [
  { id: 'blanco', nombre: 'Blanco', hex: '#f4f0e4', significado: 'Pureza', cuando: 'Navidad, Pascua y fiestas de los santos que no son mártires.' },
  { id: 'morado', nombre: 'Morado', hex: '#6a3d8f', significado: 'Penitencia y espera', cuando: 'Adviento, Cuaresma y Misas de difuntos.' },
  { id: 'rojo', nombre: 'Rojo', hex: '#a3201c', significado: 'Sangre y fuego', cuando: 'Domingo de Ramos, Viernes Santo, Pentecostés y fiestas de los mártires.' },
  { id: 'verde', nombre: 'Verde', hex: '#3d7a45', significado: 'Esperanza', cuando: 'Tiempo Ordinario.' },
];

export interface Gesto { id: string; titulo: string; texto: string; cuando?: string[] }
export const GESTOS: Gesto[] = [
  { id: 'manos', titulo: 'Manos juntas', texto: 'De pie o de rodillas, siempre las dos manos juntas: yemas de los dedos unidas, pulgar izquierdo sobre la mano derecha y el derecho encima, y pegadas al pecho. Si llevas un objeto con las dos manos, no las juntes. Si llevas algo con una sola, usa la derecha y deja la izquierda extendida sobre el pecho. Sentado: manos sobre las rodillas.' },
  { id: 'pie', titulo: 'Estar de pie', texto: 'Derecho y sin moverte, con las piernas a la altura de los hombros para cansarte menos.' },
  { id: 'caminar', titulo: 'Caminar', texto: 'Con paso normal, ni rápido ni lento. Si acompañas al sacerdote, a su paso. Si hay que retroceder, no camines hacia atrás: gira y luego camina. Dos acólitos van parejos, con el mismo paso.' },
  { id: 'sentado', titulo: 'Estar sentado', texto: 'Espalda derecha, aunque no haya respaldo, y manos sobre las rodillas.' },
  { id: 'genuflexion', titulo: 'Genuflexión', texto: 'Bajar la rodilla derecha hasta el suelo, con el tronco derecho y la cabeza alta. Fuera de la Misa, siempre que pases ante el sagrario. En la Misa, solo ante el sagrario al llegar al presbiterio con el sacerdote y al retirarte con él. Si vais dos, a la vez.', cuando: ['Al llegar a la iglesia: saludar a Jesús en el sagrario', 'Al llegar al presbiterio con el sacerdote (si el sagrario está allí)', 'Al retirarte con el sacerdote al final'] },
  { id: 'profunda', titulo: 'Inclinación profunda', texto: 'Bajar el tronco desde la cintura hacia delante.', cuando: ['Al llegar al altar con el sacerdote, al comienzo', 'Cada vez que pases ante el altar durante la Misa', 'En el Credo, a «y por obra del Espíritu Santo…»', 'Al terminar, junto con el sacerdote, tras besar el altar'] },
  { id: 'cabeza', titulo: 'Inclinación de cabeza', texto: 'Bajar solo la cabeza, desde el cuello.', cuando: ['Cada vez que el sacerdote diga «Jesús», «Jesucristo» o «María»', 'En el Gloria, las dos veces que se dice «Jesucristo»', 'En la colecta, al decir «Jesucristo»', 'Antes y después del lavabo de manos'] },
  { id: 'pecho', titulo: 'Golpe de pecho', texto: 'En el «Yo confieso», tres golpes con la mano derecha y los dedos extendidos, mientras la izquierda queda sobre el pecho. No lo haces si sostienes el Misal.' },
  { id: 'vista', titulo: 'La vista', texto: 'No mires a los asistentes. Mira la acción que se realiza: el ambón mientras se lee el Evangelio, el altar durante la Plegaria Eucarística.' },
  { id: 'misal', titulo: 'Sostener el Misal', texto: 'Con las dos manos, apoyando el centro en tu pecho (o en la frente si eres pequeño). Mientras lo sostienes, no hagas otra cosa con las manos: ni santiguarte ni golpearte el pecho.' },
];

export type Rol = 'monaguillo' | 'turiferario' | 'cruz' | 'obispo';
export const ROLES: { id: Rol; nombre: string; resumen: string }[] = [
  { id: 'monaguillo', nombre: 'Monaguillo', resumen: 'La Misa habitual: lo que haces desde que llegas hasta que ayudas a recoger.' },
  { id: 'turiferario', nombre: 'Turiferario', resumen: 'Quien lleva el incensario. Hacen falta al menos dos monaguillos.' },
  { id: 'cruz', nombre: 'Cruciferario y ceroferarios', resumen: 'Misa solemne: cruz y ciriales. Hacen falta al menos cuatro monaguillos.' },
  { id: 'obispo', nombre: 'Mitra y báculo', resumen: 'Misa con el obispo: dos monaguillos más, con vimpas o guantes blancos.' },
];

export interface Paso {
  fase: string;
  titulo: string;
  pos?: 'pie' | 'sentado' | 'rodillas' | 'mov';
  campana?: boolean;
  acciones: Partial<Record<Rol, string[]>>;
}

export const PASOS: Paso[] = [
  { fase: 'Antes de la Misa', titulo: 'Llegada', pos: 'mov', acciones: {
    monaguillo: ['Llega un rato antes para ayudar en la preparación.', 'Ve bien vestido y peinado, con zapatos (no deportivas), y con las manos limpias. Lávatelas de nuevo al llegar.', 'Haz genuflexión ante el sagrario para saludar a Jesús.', 'Ponte tu traje de monaguillo.'],
  } },
  { fase: 'Antes de la Misa', titulo: 'Preparar sacristía, credencia y presbiterio', pos: 'mov', acciones: {
    monaguillo: ['Ayuda al sacristán a colocar los ornamentos del color del día: casulla, estola, cíngulo, alba y amito (si lo usa).', 'Prepara el cáliz: purificador, patena con la hostia grande, palia y corporal. Pon el vino y el agua en las vinajeras, el agua en el aguamanil y las hostias en el copón.', 'Credencia: acetre e hisopo (si hay aspersión), cáliz preparado, jofaina, aguamanil y manutergio, campanilla (salvo que esté fija), bandeja de comunión, atril del Misal y, si los fieles no traen las ofrendas, copón y vinajeras.', 'Junto a la sede, el Misal; en el ambón, el Leccionario y el libro de la oración de los fieles.', 'Enciende las velas: primero las del lado derecho del altar y luego las del izquierdo, empezando por la más cercana al centro.'],
    turiferario: ['Con ayuda del sacristán, enciende el carbón: sujétalo con pinzas, acércalo a la llama de una vela hasta que una parte esté roja y colócalo en el incensario.', 'Sostén el incensario con la mano derecha, por el disco, con la izquierda extendida sobre el pecho, y muévelo suavemente para que entre aire y no se apague.'],
    cruz: ['Los ceroferarios encienden en la sacristía las velas de los ciriales.', 'El cruciferario sostiene la naveta si solo sois cuatro monaguillos, y ayuda al sacerdote a revestirse.'],
  } },
  { fase: 'Antes de la Misa', titulo: 'Esperar y revestir al sacerdote', pos: 'pie', acciones: {
    monaguillo: ['Guarda silencio: no charles con otros monaguillos. El sacerdote se prepara rezando; tú también puedes rezar.', 'Cuando se ponga el alba, toma el cíngulo doblado por la mitad y pásaselo por la espalda a la altura de la cintura.'],
    turiferario: ['Acércate con otro monaguillo para que el sacerdote ponga el incienso. Abre el incensario: pásalo a la mano izquierda, tira un poco de la cadena de la tapa, dobla esa cadena y sujétala con los dedos de la izquierda junto con las demás. Con la derecha toma las cadenas bajo la tapa y levanta el incensario a la altura de la cara.', 'El otro monaguillo (o el diácono) sostiene la naveta abierta. El sacerdote pone incienso y lo bendice; tú sueltas la cadena para cerrar la tapa.'],
  } },
  { fase: 'Ritos iniciales', titulo: 'Procesión de entrada', pos: 'mov', acciones: {
    monaguillo: ['Haced juntos una reverencia ante la imagen sagrada de la sacristía.', 'Camina siempre delante del sacerdote. Si es costumbre en tu iglesia, toca la campanilla al salir para que todos se pongan de pie.', 'Si el sagrario está en el presbiterio, colócate delante y haz genuflexión a la vez que el sacerdote.', 'Al llegar al altar, inclinación profunda junto con el sacerdote.'],
    turiferario: ['Vas siempre el primero, solo, balanceando el incensario. Al llegar al presbiterio no haces genuflexión ni inclinación: vas directo a tu lugar.'],
    cruz: ['Orden de la procesión: turiferario, después el cruciferario entre los dos ceroferarios, y luego los demás monaguillos de dos en dos. El turiferario marca el paso y nadie se adelanta.', 'Al llegar al presbiterio solo hacen inclinación o genuflexión los que no llevan nada en las manos. La cruz y los ciriales se colocan en sus bases (junto a la credencia, lo más común).'],
    obispo: ['Los monaguillos de la mitra y el báculo no van con los demás: caminan detrás del obispo, el de la mitra a la derecha y el del báculo a la izquierda.', 'Antes de que el obispo bese el altar, recoged la mitra y el báculo.'],
  } },
  { fase: 'Ritos iniciales', titulo: 'Señal de la cruz, acto penitencial y oraciones', pos: 'pie', acciones: {
    monaguillo: ['Cuando el sacerdote diga «En el nombre del Padre…», santíguate con la derecha, con la izquierda sobre el pecho.', 'En el «Yo confieso», golpéate el pecho tres veces (no si estás sosteniendo el Misal).', 'Gloria (salvo en Adviento y Cuaresma): inclinación de cabeza las dos veces que se dice «Jesucristo». Lo mismo en la colecta.', 'Si no hay base para el Misal, acompaña al sacerdote a la sede y sostén el Misal.'],
    turiferario: ['Cuando el sacerdote besa el altar, acércate y entrégale el incensario (al diácono, si lo hay). Al terminar él de incensar, recógelo y vuelve a tu lugar balanceándolo.'],
    obispo: ['Tras la oración colecta, el monaguillo de la mitra se acerca para entregarla al obispo (a través del sacerdote, diácono o ceremoniero).'],
  } },
  { fase: 'Ritos iniciales', titulo: 'Aspersión del agua (algunos domingos)', pos: 'mov', acciones: {
    monaguillo: ['Mientras el sacerdote comienza la Misa, ve a la credencia por el acetre y el hisopo y acércate a él.', 'Tras bendecir el agua, se santigua con el hisopo y te toca la frente a ti.', 'Camina a su derecha con el acetre mientras recorre el templo rociando.', 'Al terminar, deja el acetre y el hisopo en la credencia. A continuación se canta el Gloria y se dice la colecta.'],
  } },
  { fase: 'Liturgia de la Palabra', titulo: 'Lecturas y salmo', pos: 'sentado', acciones: {
    monaguillo: ['Siéntate con la espalda derecha y las manos sobre las rodillas.', 'Cuando empiece el Aleluya, ponte de pie. El sacerdote se inclina ante el altar y va al ambón: gírate hacia el ambón.'],
    turiferario: ['Al empezar el Aleluya (o la aclamación al Evangelio), acércate a la sede con otro monaguillo. Abre el incensario como antes, mientras el otro sostiene la naveta; el sacerdote pone incienso y lo bendice.', 'Ve al ambón y colócate a un lado. Cuando el sacerdote o diácono anuncie el Evangelio, entrégale el incensario; lo devolverá tras incensar el libro. Permanece junto al ambón hasta que acabe el Evangelio.'],
    cruz: ['Con el Aleluya, los ceroferarios toman los ciriales. Van a derecha e izquierda del turiferario y del monaguillo de la naveta. Si hay diácono, queda en el centro de los cuatro mientras el sacerdote lo bendice.', 'Procesión hasta el ambón: naveta y turiferario, luego los ceroferarios y por último el que proclamará el Evangelio. Si el Evangeliario está en el altar, la procesión se detiene un momento para que lo tome.', 'En el ambón, los ceroferarios se sitúan a ambos lados, mirando hacia él. Al terminar, dejan los ciriales donde los colocaron.'],
    obispo: ['El monaguillo del báculo se acerca antes del Evangelio para entregarlo y lo recoge cuando termina. El de la mitra la recoge antes del Evangelio.', 'Si el obispo pone el incienso sentado, arrodíllate ante él con el incensario y la naveta.'],
  } },
  { fase: 'Liturgia de la Palabra', titulo: 'Homilía, Credo y oración de los fieles', pos: 'sentado', acciones: {
    monaguillo: ['Escucha la homilía sentado.', 'Domingos y solemnidades: Credo de pie, en tu lugar. Inclinación profunda en «y por obra del Espíritu Santo…» (o «que fue concebido por obra y gracia del Espíritu Santo…» en el Credo de los Apóstoles).', 'Si no hay base para el Misal, sostén el libro de la oración de los fieles al sacerdote.'],
    obispo: ['El monaguillo de la mitra se la entrega antes de la homilía y la recoge al terminar. Cuando concluye la oración de los fieles, vuelve a entregársela.'],
  } },
  { fase: 'Liturgia Eucarística', titulo: 'Presentación de los dones', pos: 'mov', acciones: {
    monaguillo: ['Si los fieles llevan las ofrendas: acompaña al sacerdote, que recibe el copón y las vinajeras; llévalas al altar, y después trae el cáliz de la credencia. Si no, lleva el cáliz, luego los copones y por último las vinajeras.', 'Colócate al extremo derecho del altar. Cuando el sacerdote haya extendido el corporal y presentado el pan, destapa las vinajeras y pásale la del vino: sujétala por el lado contrario al asa y gírala unos 45 grados. Recíbela por el mismo lugar y déjala. Haz lo mismo con el agua (una gota). Si hay diácono, se las das a él.', 'Retira las vinajeras a la credencia. Ponte el manutergio en el antebrazo izquierdo y toma la jofaina con la izquierda y el aguamanil con la derecha.', 'Cuando el sacerdote se acerque, inclinación de cabeza. Extiende la mano izquierda con la jofaina, vierte agua sobre sus manos hasta que las levante, ofrece el manutergio, recógelo y haz otra inclinación de cabeza. Deja todo en la credencia.', 'Permanece de pie en tu lugar, con las manos juntas, mientras el sacerdote invita a orar y dice la oración sobre las ofrendas.'],
    turiferario: ['Acércate al sacerdote, abre el incensario y presénteselo (otro monaguillo o el diácono sostiene la naveta). Cuando haya bendecido el incienso, entrégale el incensario (al diácono, si lo hay).', 'Cuando el sacerdote termine de incensar el altar, recoge el incensario e inciensa al sacerdote con tres movimientos dobles. Después, en el centro del presbiterio, inciensa a la asamblea: un movimiento doble al centro, otro a la derecha y otro a la izquierda. Si hay diácono, él inciensa y tú recoges el incensario después.'],
    cruz: ['El turiferario no interviene aquí; el resto de monaguillos ayuda a preparar el altar y las ofrendas, repartiéndose las tareas.'],
    obispo: ['Cuando el obispo va de la sede al altar para empezar la Liturgia Eucarística, el monaguillo del báculo se acerca para entregárselo; al llegar al altar, se acerca otra vez para recogerlo. El de la mitra también la recoge al llegar al altar.'],
  } },
  { fase: 'Liturgia Eucarística', titulo: 'Prefacio y Santo', pos: 'pie', acciones: {
    monaguillo: ['Cuando el sacerdote diga «Levantemos el corazón», eleva tu corazón y concéntrate en cada palabra y gesto.', 'Únete al canto de los ángeles en el Santo. Mientras se canta o se dice, toma la campanilla (si no está fija en el presbiterio).'],
    cruz: ['Cuando empiece el Santo, los ceroferarios toman los ciriales y se colocan ante el altar, mirando al celebrante. Allí permanecen hasta el Padrenuestro, y se arrodillan cuando suene la campanilla, hasta que termine la consagración del vino.'],
    obispo: ['El obispo se quita el solideo al comenzar el prefacio hasta después de la comunión. Según se acuerde antes de la Misa, lo guarda el de la mitra o se deja en la credencia.'],
  } },
  { fase: 'Liturgia Eucarística', titulo: 'Consagración', pos: 'rodillas', campana: true, acciones: {
    monaguillo: ['Fíjate mucho en los gestos del sacerdote. Toca la campanilla cuando extienda las manos sobre las ofrendas (epíclesis), que además avisa a todos de que deben arrodillarse.', 'En la Plegaria Eucarística I, el sacerdote hace antes la señal de la cruz sobre las ofrendas: ahí no se toca. Se toca poco después, cuando extiende las manos.', 'Toca la campanilla de nuevo en cada elevación: la del Cuerpo de Cristo y la del cáliz, para que todos vuelvan la mirada a Jesús, que está ahí aunque oculto.', 'Mira hacia el altar.'],
    turiferario: ['Arrodíllate delante del altar, en el centro del presbiterio, mirando al altar, durante la epíclesis.', 'En la elevación del Cuerpo de Cristo inciénsalo con tres movimientos dobles. Haz lo mismo en la elevación del cáliz. Después ya no intervienes: cuelga el incensario y puedes ayudar con la bandeja de comunión.'],
    cruz: ['Los ceroferarios, de rodillas con los ciriales, hasta que termine la consagración del vino.'],
  } },
  { fase: 'Rito de la comunión', titulo: 'Padrenuestro, paz y Cordero de Dios', pos: 'pie', acciones: {
    monaguillo: ['Reza el Padrenuestro. Si el sacerdote invita a darse la paz, acércate y dásela.', 'Mientras el sacerdote parte el pan y deja caer un fragmento en el cáliz, di el «Cordero de Dios…» con los fieles.'],
    cruz: ['Durante el Padrenuestro los ceroferarios dejan los ciriales en sus bases; ya no se usarán hasta el final. Pueden ayudar como en la Misa habitual.'],
  } },
  { fase: 'Rito de la comunión', titulo: 'Comunión', pos: 'mov', acciones: {
    monaguillo: ['Mientras el sacerdote comulga, toma la bandeja de la comunión de la credencia.', 'Si estás preparado y en gracia de Dios, comulga primero, con la bandeja bajo tu boca. No tienes obligación de comulgar y nadie debe presionarte.', 'Acompaña al sacerdote y sostén la bandeja bajo la boca o las manos de cada fiel. Si eres diestro, ponte a su derecha; si eres zurdo, a la izquierda. Mejor de lado que de frente: cansa menos.', 'Acompaña con la bandeja el movimiento del sacerdote, para que si cae la Hostia lo haga sobre ella.'],
  } },
  { fase: 'Rito de la comunión', titulo: 'Purificaciones', pos: 'mov', acciones: {
    monaguillo: ['Al volver al altar, deja la bandeja y trae las vinajeras de la credencia.', 'El sacerdote (o el diácono) purifica la bandeja, la patena y el copón. Cuando te los entregue, llévalos a la credencia y vuelve enseguida.', 'Echa agua de la vinajera en el cáliz (a veces también en el copón; algunos sacerdotes piden primero vino). Lleva las vinajeras a la credencia.', 'Vuelve al altar y recoge el cáliz con el purificador, la patena, la palia y el corporal.', 'En algunas iglesias las purificaciones se hacen después de la Misa: entonces dejas la bandeja en la credencia y ayudas al sacerdote al terminar.'],
  } },
  { fase: 'Ritos de conclusión', titulo: 'Oración después de la comunión y bendición', pos: 'pie', acciones: {
    monaguillo: ['Si el sacerdote va a la sede, retira el Misal y su atril a la credencia, toma el Misal y llévaselo (déjalo en el atril alto si lo hay; si no, sostenlo mientras lee).', 'En la bendición, santíguate (salvo que estés sosteniendo el Misal).'],
    obispo: ['El monaguillo de la mitra se la entrega al terminar la oración después de la comunión. El del báculo se acerca antes de la bendición final para entregarlo.'],
  } },
  { fase: 'Ritos de conclusión', titulo: 'Procesión de salida', pos: 'mov', acciones: {
    monaguillo: ['El sacerdote besa el altar e inclina. Haz la inclinación con él y, si el sagrario está en el presbiterio, la genuflexión.', 'Camina delante hasta la sacristía (si saluda a los fieles en la puerta, ve delante por el pasillo central).', 'En la sacristía, inclinación ante el crucifijo. Ayuda al sacerdote a quitarse los ornamentos y déjalos donde estaban.', 'Sigue rezando: da gracias a Dios por permitirte servirle tan de cerca y, si comulgaste, por haberlo recibido.'],
    turiferario: ['Ya no balancea el incensario: lo lleva quieto en la mano derecha, o lo deja colgado en la peana.'],
    cruz: ['Al final, los ceroferarios toman los ciriales, el cruciferario la cruz y el turiferario el incensario. Salen en procesión como a la entrada.'],
    obispo: ['Los monaguillos de la mitra y el báculo van detrás del obispo, igual que en la entrada.'],
  } },
];

export interface Pregunta { p: string; o: string[]; c: number; e: string }
export const QUIZ: Pregunta[] = [
  { p: '¿Cómo se llama la mesita junto al altar donde se colocan los objetos que ayudan a la Misa?', o: ['Credencia', 'Ambón', 'Sede', 'Sagrario'], c: 0, e: 'La credencia es la mesita auxiliar. El ambón es el atril de las lecturas y la sede el asiento del sacerdote.' },
  { p: '¿Cuándo tocas la campanilla durante la Plegaria Eucarística?', o: ['Solo al empezar el Prefacio', 'En la epíclesis y en cada elevación', 'En el Padrenuestro', 'Cada vez que el sacerdote dice «Amén»'], c: 1, e: 'Se toca al extender las manos sobre las ofrendas (epíclesis, también para arrodillarse) y en la elevación del Cuerpo y del cáliz.' },
  { p: 'Pasas las vinajeras al sacerdote. ¿Cómo las sujetas?', o: ['Por el asa', 'Por el pico', 'Por el lado contrario al asa, con el asa a unos 45 grados', 'Con las dos manos por la base, sin asa'], c: 2, e: 'Así el sacerdote puede tomarlas por el asa con facilidad, y tú las recoges por el mismo lugar.' },
  { p: '¿Qué color litúrgico se usa en Adviento y Cuaresma?', o: ['Blanco', 'Verde', 'Rojo', 'Morado'], c: 3, e: 'El morado simboliza la penitencia y la espera. También se usa en las Misas de difuntos.' },
  { p: 'Tienes que retroceder durante la Misa. ¿Qué haces?', o: ['Caminas hacia atrás con cuidado', 'Te giras y luego caminas', 'Das pasos laterales', 'Esperas a que el sacerdote avance'], c: 1, e: 'Nunca se camina hacia atrás: te giras y caminas.' },
  { p: '¿Cuándo haces inclinación de cabeza?', o: ['Cada vez que el sacerdote dice «Jesús», «Jesucristo» o «María»', 'Cada vez que pasas ante el altar', 'Solo en el Credo', 'Nunca, solo genuflexión'], c: 0, e: 'Ante el altar, en cambio, la inclinación es profunda. La de cabeza acompaña los nombres de Jesús y de María.' },
  { p: 'Estás sosteniendo el Misal y el sacerdote dice «Yo confieso». ¿Qué haces?', o: ['Te golpeas el pecho como todos', 'Te santiguas', 'No haces otra cosa con las manos: sigues sosteniendo el Misal', 'Sueltas el Misal un momento'], c: 2, e: 'Mientras sostienes el Misal, no te santiguas ni te golpeas el pecho.' },
  { p: '¿Cómo se llama el monaguillo que lleva el incensario?', o: ['Cruciferario', 'Ceroferario', 'Turiferario', 'Acólito mayor'], c: 2, e: 'Turíbulo es otro nombre del incensario. El cruciferario lleva la cruz y los ceroferarios, los ciriales.' },
  { p: 'Al incensar hay que dar…', o: ['Un golpe', 'Dos golpes seguidos', 'Tres movimientos dobles', 'Cinco golpes'], c: 2, e: 'Tres movimientos dobles: dos golpes seguidos, pausa, dos golpes, pausa y dos golpes más.' },
  { p: '¿Qué tela cubre el cáliz y es rígida porque lleva cartón o madera dentro?', o: ['Purificador', 'Palia', 'Corporal', 'Manutergio'], c: 1, e: 'La palia protege el cáliz del polvo y los insectos. El purificador limpia los vasos sagrados y el manutergio seca las manos.' },
  { p: 'Un monaguillo no está seguro de estar en gracia de Dios. ¿Puede ayudar a Misa?', o: ['No, nunca', 'Sí, pero no debe comulgar', 'Sí, y debe comulgar para ser buen ejemplo', 'Solo si nadie lo nota'], c: 1, e: 'Puede servir, pero no debe comulgar con un pecado grave sin confesar. Tampoco está obligado a comulgar en la Misa en que sirve.' },
  { p: '¿Cuántos monaguillos hacen falta como mínimo para una Misa solemne con cruz, ciriales e incienso?', o: ['Dos', 'Tres', 'Cuatro', 'Seis'], c: 2, e: 'Cruciferario, dos ceroferarios y turiferario.' },
  { p: 'Al pasar ante el sagrario fuera de la Misa, ¿qué haces?', o: ['Una inclinación de cabeza', 'Una genuflexión', 'Nada, si estás ocupado', 'La señal de la cruz'], c: 1, e: 'La genuflexión se hace con la rodilla derecha hasta el suelo, con el tronco derecho.' },
  { p: '¿Qué indica una lamparita encendida junto al sagrario?', o: ['Que hay Misa', 'Que está presente el Santísimo', 'Que es una fiesta', 'Que hay que encender las velas'], c: 1, e: 'Es la señal de que ahí están guardadas las hostias consagradas y, por tanto, Jesús.' },
];

export interface Tarea { id: string; grupo: string; texto: string }
export const LISTA: Tarea[] = [
  { id: 'a1', grupo: 'Yo', texto: 'Llegar con tiempo' },
  { id: 'a2', grupo: 'Yo', texto: 'Ropa limpia, zapatos (no deportivas), pelo peinado' },
  { id: 'a3', grupo: 'Yo', texto: 'Manos y cara limpias, uñas cortas; lavarse las manos al llegar' },
  { id: 'a4', grupo: 'Yo', texto: 'Genuflexión al sagrario y ponerse el traje' },
  { id: 'b1', grupo: 'Ornamentos', texto: 'Casulla y estola del color del día' },
  { id: 'b2', grupo: 'Ornamentos', texto: 'Alba, cíngulo y amito (si lo usa)' },
  { id: 'c1', grupo: 'Sacristía', texto: 'Cáliz preparado: purificador, patena con hostia grande, palia y corporal' },
  { id: 'c2', grupo: 'Sacristía', texto: 'Vinajeras con vino y agua; aguamanil con agua' },
  { id: 'c3', grupo: 'Sacristía', texto: 'Hostias pequeñas en el copón' },
  { id: 'd1', grupo: 'Credencia', texto: 'Cáliz, jofaina, aguamanil y manutergio' },
  { id: 'd2', grupo: 'Credencia', texto: 'Campanilla (si no está fija) y bandeja de comunión' },
  { id: 'd3', grupo: 'Credencia', texto: 'Acetre e hisopo, si hay aspersión' },
  { id: 'd4', grupo: 'Credencia', texto: 'Atril del Misal; copón y vinajeras si los fieles no traen las ofrendas' },
  { id: 'e1', grupo: 'Libros', texto: 'Misal junto a la sede' },
  { id: 'e2', grupo: 'Libros', texto: 'Leccionario y libro de la oración de los fieles en el ambón' },
  { id: 'f1', grupo: 'Velas', texto: 'Encender primero las del lado derecho y luego las del izquierdo' },
  { id: 'g1', grupo: 'Incienso (si lo hay)', texto: 'Carbón encendido en el incensario, naveta con cucharilla' },
  { id: 'g2', grupo: 'Incienso (si lo hay)', texto: 'Cruz procesional y ciriales encendidos' },
];
