/**
 * Ordinario de la Misa en la forma extraordinaria del rito romano
 * (Missale Romanum, editio typica 1962), en latín y castellano.
 *
 * Texto latino: Ordo Missae del Misal de 1962, cotejado con la transcripción
 * de Divinum Officium (github.com/DivinumOfficium/divinum-officium,
 * web/www/missa/Latin/Ordo). Con el «Communicantes» que nombra a san José
 * (decreto de la S. C. de Ritos de 13-XI-1962).
 * Traducción castellana: propia, ajustada al latín. La Salve y la oración a
 * san Miguel siguen la versión del devocionario de esta web.
 * Las rúbricas se resumen en castellano; no son traducción literal del Misal.
 */
import type { Postura } from './misa';

/**
 * Línea del texto. `r`: rúbrica (solo castellano, en rojo).
 * `q`: 'v' = versículo (℣, sacerdote), 'r' = respuesta (℟, ministro y fieles),
 * 'c' = palabras de la consagración; sin `q`, texto que dice el sacerdote.
 */
export type Linea = { r: string } | { q?: 'v' | 'r' | 'c'; la: string; es: string };

export interface ParteMisa1962 {
  id: string;
  parte: string;
  titulo: string;
  latin: string;
  postura: Postura;
  que: string;
  textos: Linea[];
  consejo?: string;
}

const r = (t: string): Linea => ({ r: t });
const s = (la: string, es: string): Linea => ({ la, es });
const v = (la: string, es: string): Linea => ({ q: 'v', la, es });
const R = (la: string, es: string): Linea => ({ q: 'r', la, es });
const C = (la: string, es: string): Linea => ({ q: 'c', la, es });

const DOMINUS = [v('Dóminus vobíscum.', 'El Señor esté con vosotros.'), R('Et cum spíritu tuo.', 'Y con tu espíritu.')];
const PER_OMNIA = [v('Per ómnia sǽcula sæculórum.', 'Por todos los siglos de los siglos.'), R('Amen.', 'Amén.')];
const NON_SUM = 'Dómine, non sum dignus, ut intres sub tectum meum: sed tantum dic verbo, et sanábitur ánima mea.';
const NON_SUM_ES = 'Señor, no soy digno de que entres bajo mi techo, pero di solo una palabra y mi alma será sana.';
const CONFITEOR = (a: string, b: string) => `Confíteor Deo omnipoténti, beátæ Maríæ semper Vírgini, beáto Michaéli Archángelo, beáto Joánni Baptístæ, sanctis Apóstolis Petro et Paulo, ómnibus Sanctis, et ${a}: quia peccávi nimis cogitatióne, verbo et ópere: mea culpa, mea culpa, mea máxima culpa. Ideo precor beátam Maríam semper Vírginem, beátum Michaélem Archángelum, beátum Joánnem Baptístam, sanctos Apóstolos Petrum et Paulum, omnes Sanctos, et ${b}, oráre pro me ad Dóminum, Deum nostrum.`;
const YO_CONFIESO = (a: string, b: string) => `Yo confieso a Dios todopoderoso, a la bienaventurada siempre Virgen María, al bienaventurado san Miguel Arcángel, al bienaventurado san Juan Bautista, a los santos apóstoles Pedro y Pablo, a todos los santos y ${a}, que he pecado mucho de pensamiento, palabra y obra: por mi culpa, por mi culpa, por mi gravísima culpa. Por tanto, ruego a la bienaventurada siempre Virgen María, al bienaventurado san Miguel Arcángel, al bienaventurado san Juan Bautista, a los santos apóstoles Pedro y Pablo, a todos los santos y ${b}, que roguéis por mí a Dios, nuestro Señor.`;

export const MISA_1962: ParteMisa1962[] = [
  // ——— Preces al pie del altar ———
  { id: 'eo-pie', parte: 'Preces al pie del altar', titulo: 'Señal de la cruz y salmo Júdica me', latin: 'Introibo ad altare Dei', postura: 'rodillas',
    que: 'El sacerdote, al pie del altar y vuelto hacia él como el pueblo, comienza la Misa santiguándose. Con el ministro reza en diálogo el salmo 42, preparación para subir al altar. En la Misa rezada los fieles pueden responder con el ministro o seguir en silencio.',
    textos: [
      r('El sacerdote se santigua de la frente al pecho y dice en voz clara:'),
      s('In nómine Patris, ✠ et Fílii, et Spíritus Sancti. Amen.', 'En el nombre del Padre, ✠ y del Hijo, y del Espíritu Santo. Amén.'),
      v('Introíbo ad altáre Dei.', 'Me acercaré al altar de Dios.'),
      R('Ad Deum, qui lætíficat juventútem meam.', 'A Dios, que alegra mi juventud.'),
      r('Salmo 42, 1-5, alternado con el ministro. Se omite en las Misas de difuntos y desde el domingo de Pasión hasta el Sábado Santo.'),
      v('Júdica me, Deus, et discérne causam meam de gente non sancta: ab hómine iníquo et dolóso érue me.', 'Hazme justicia, oh Dios, y defiende mi causa contra gente no santa; líbrame del hombre inicuo y engañoso.'),
      R('Quia tu es, Deus, fortitúdo mea: quare me repulísti, et quare tristis incédo, dum afflígit me inimícus?', 'Porque tú eres, oh Dios, mi fortaleza: ¿por qué me has rechazado?, ¿y por qué he de andar triste, mientras me aflige el enemigo?'),
      v('Emítte lucem tuam et veritátem tuam: ipsa me deduxérunt, et adduxérunt in montem sanctum tuum et in tabernácula tua.', 'Envía tu luz y tu verdad: ellas me guiaron y me condujeron a tu monte santo y a tus moradas.'),
      R('Et introíbo ad altáre Dei: ad Deum, qui lætíficat juventútem meam.', 'Y me acercaré al altar de Dios, a Dios, que alegra mi juventud.'),
      v('Confitébor tibi in cíthara, Deus, Deus meus: quare tristis es, ánima mea, et quare contúrbas me?', 'Te alabaré con la cítara, oh Dios, Dios mío: ¿por qué estás triste, alma mía, y por qué me turbas?'),
      R('Spera in Deo, quóniam adhuc confitébor illi: salutáre vultus mei, et Deus meus.', 'Espera en Dios, porque aún lo alabaré: él es la salvación de mi rostro y mi Dios.'),
      v('Glória Patri, et Fílio, et Spirítui Sancto.', 'Gloria al Padre, y al Hijo, y al Espíritu Santo.'),
      R('Sicut erat in princípio, et nunc, et semper: et in sǽcula sæculórum. Amen.', 'Como era en el principio, ahora y siempre, por los siglos de los siglos. Amén.'),
      v('Introíbo ad altáre Dei.', 'Me acercaré al altar de Dios.'),
      R('Ad Deum, qui lætíficat juventútem meam.', 'A Dios, que alegra mi juventud.'),
      r('Se santigua y dice:'),
      v('Adjutórium nostrum ✠ in nómine Dómini.', 'Nuestro auxilio ✠ está en el nombre del Señor.'),
      R('Qui fecit cælum et terram.', 'Que hizo el cielo y la tierra.'),
    ] },
  { id: 'eo-confiteor', parte: 'Preces al pie del altar', titulo: 'Confíteor', latin: 'Confiteor Deo omnipotenti', postura: 'rodillas',
    que: 'Antes de subir al altar, el sacerdote confiesa sus pecados ante Dios y ante los presentes; luego lo hacen el ministro y los fieles. Al «mea culpa» cada uno se golpea el pecho tres veces.',
    textos: [
      r('Profundamente inclinado, el sacerdote dice:'),
      s(CONFITEOR('vobis, fratres', 'vos, fratres'), YO_CONFIESO('a vosotros, hermanos', 'a vosotros, hermanos')),
      R('Misereátur tui omnípotens Deus, et, dimíssis peccátis tuis, perdúcat te ad vitam ætérnam.', 'Dios todopoderoso tenga misericordia de ti y, perdonados tus pecados, te lleve a la vida eterna.'),
      s('Amen.', 'Amén.'),
      r('El ministro, en nombre de los fieles, dice el Confíteor. Donde el sacerdote dijo «a vosotros, hermanos», dice «a ti, padre».'),
      R(CONFITEOR('tibi, pater', 'te, pater'), YO_CONFIESO('a ti, padre', 'a ti, padre').replace('que roguéis', 'que ruegues')),
      v('Misereátur vestri omnípotens Deus, et, dimíssis peccátis vestris, perdúcat vos ad vitam ætérnam.', 'Dios todopoderoso tenga misericordia de vosotros y, perdonados vuestros pecados, os lleve a la vida eterna.'),
      R('Amen.', 'Amén.'),
      r('Se santigua y dice:'),
      v('Indulgéntiam, ✠ absolutiónem et remissiónem peccatórum nostrórum tríbuat nobis omnípotens et miséricors Dóminus.', 'El Señor todopoderoso y misericordioso nos conceda el perdón, ✠ la absolución y la remisión de nuestros pecados.'),
      R('Amen.', 'Amén.'),
    ] },
  { id: 'eo-subida', parte: 'Preces al pie del altar', titulo: 'Versículos y subida al altar', latin: 'Aufer a nobis', postura: 'rodillas',
    que: 'Con unos versículos de los salmos se pide la misericordia de Dios. El sacerdote sube al altar rezando en secreto y lo besa en el lugar donde están las reliquias de los mártires.',
    textos: [
      r('Inclinado, prosigue:'),
      v('Deus, tu convérsus vivificábis nos.', 'Oh Dios, volviéndote a nosotros, nos darás vida.'),
      R('Et plebs tua lætábitur in te.', 'Y tu pueblo se alegrará en ti.'),
      v('Osténde nobis, Dómine, misericórdiam tuam.', 'Muéstranos, Señor, tu misericordia.'),
      R('Et salutáre tuum da nobis.', 'Y danos tu salvación.'),
      v('Dómine, exáudi oratiónem meam.', 'Señor, escucha mi oración.'),
      R('Et clamor meus ad te véniat.', 'Y llegue a ti mi clamor.'),
      ...DOMINUS,
      s('Orémus.', 'Oremos.'),
      r('Subiendo al altar, dice en secreto:'),
      s('Aufer a nobis, quǽsumus, Dómine, iniquitátes nostras: ut ad Sancta sanctórum puris mereámur méntibus introíre. Per Christum, Dóminum nostrum. Amen.', 'Aparta de nosotros, te rogamos, Señor, nuestras iniquidades, para que merezcamos entrar con alma pura en el Santo de los santos. Por Cristo, nuestro Señor. Amén.'),
      r('Inclinado, con las manos juntas sobre el altar, lo besa al decir «quorum relíquiæ hic sunt»:'),
      s('Orámus te, Dómine, per mérita Sanctórum tuórum, quorum relíquiæ hic sunt, et ómnium Sanctórum: ut indulgére dignéris ómnia peccáta mea. Amen.', 'Te rogamos, Señor, por los méritos de tus santos, cuyas reliquias están aquí, y de todos los santos, que te dignes perdonar todos mis pecados. Amén.'),
      r('En la Misa solemne se inciensa ahora el altar.'),
    ] },

  // ——— Misa de los catecúmenos ———
  { id: 'eo-introito', parte: 'Misa de los catecúmenos', titulo: 'Introito y Kýrie', latin: 'Introitus · Kyrie eleison', postura: 'rodillas',
    que: 'En el lado de la Epístola (a la derecha del altar) el sacerdote lee el Introito, propio de cada día: una antífona, un versículo de salmo y el Gloria Patri. Después, en el centro, se dice el Kýrie, nueve invocaciones en griego, alternadas con el ministro.',
    textos: [
      r('El Introito es propio del día: búsquese en el misal de los fieles.'),
      v('Kýrie, eléison.', 'Señor, ten piedad.'),
      R('Kýrie, eléison.', 'Señor, ten piedad.'),
      v('Kýrie, eléison.', 'Señor, ten piedad.'),
      R('Christe, eléison.', 'Cristo, ten piedad.'),
      v('Christe, eléison.', 'Cristo, ten piedad.'),
      R('Christe, eléison.', 'Cristo, ten piedad.'),
      v('Kýrie, eléison.', 'Señor, ten piedad.'),
      R('Kýrie, eléison.', 'Señor, ten piedad.'),
      v('Kýrie, eléison.', 'Señor, ten piedad.'),
    ] },
  { id: 'eo-gloria', parte: 'Misa de los catecúmenos', titulo: 'Glória in excélsis', latin: 'Gloria in excelsis Deo', postura: 'varia',
    que: 'Himno de alabanza a la Trinidad. Se dice en los domingos y fiestas; se omite en los domingos y ferias de Adviento y de Septuagésima a Pascua, en las Misas de difuntos y en la mayoría de las ferias. En la Misa rezada los fieles suelen seguir de rodillas; en la cantada, de pie, y sentados cuando el celebrante se sienta.',
    textos: [
      r('En el centro del altar, el sacerdote extiende y junta las manos. Inclina la cabeza al decir «Adorámus te», «Grátias ágimus tibi», «Jesu Christe» y «Súscipe deprecatiónem», y se santigua al final.'),
      s('Glória in excélsis Deo. Et in terra pax homínibus bonæ voluntátis. Laudámus te. Benedícimus te. Adorámus te. Glorificámus te. Grátias ágimus tibi propter magnam glóriam tuam. Dómine Deus, Rex cæléstis, Deus Pater omnípotens. Dómine Fili unigénite, Jesu Christe. Dómine Deus, Agnus Dei, Fílius Patris. Qui tollis peccáta mundi, miserére nobis. Qui tollis peccáta mundi, súscipe deprecatiónem nostram. Qui sedes ad déxteram Patris, miserére nobis. Quóniam tu solus Sanctus. Tu solus Dóminus. Tu solus Altíssimus, Jesu Christe. Cum Sancto Spíritu ✠ in glória Dei Patris. Amen.',
        'Gloria a Dios en las alturas, y en la tierra paz a los hombres de buena voluntad. Te alabamos. Te bendecimos. Te adoramos. Te glorificamos. Te damos gracias por tu inmensa gloria. Señor Dios, Rey celestial, Dios Padre todopoderoso. Señor, Hijo unigénito, Jesucristo. Señor Dios, Cordero de Dios, Hijo del Padre. Tú que quitas los pecados del mundo, ten piedad de nosotros. Tú que quitas los pecados del mundo, recibe nuestra súplica. Tú que estás sentado a la derecha del Padre, ten piedad de nosotros. Porque solo tú eres Santo, solo tú Señor, solo tú Altísimo, Jesucristo. Con el Espíritu Santo ✠ en la gloria de Dios Padre. Amén.'),
    ] },
  { id: 'eo-colecta', parte: 'Misa de los catecúmenos', titulo: 'Colecta', latin: 'Oratio', postura: 'varia',
    que: 'El sacerdote besa el altar, saluda al pueblo y, en el lado de la Epístola, reza la oración del día (a veces, varias). La primera recoge el sentido de la fiesta o del tiempo litúrgico.',
    textos: [
      ...DOMINUS,
      r('«Orémus» y la oración propia del día. Suele terminar así:'),
      s('Per Dóminum nostrum Jesum Christum, Fílium tuum: qui tecum vivit et regnat in unitáte Spíritus Sancti Deus,', 'Por nuestro Señor Jesucristo, tu Hijo, que contigo vive y reina en la unidad del Espíritu Santo, Dios,'),
      ...PER_OMNIA,
    ],
    consejo: 'En la Misa rezada es costumbre seguir de rodillas; en la cantada, los fieles están de pie durante las oraciones.' },
  { id: 'eo-epistola', parte: 'Misa de los catecúmenos', titulo: 'Epístola y gradual', latin: 'Lectio · Graduale', postura: 'sentado',
    que: 'El sacerdote lee la Epístola, propia del día, casi siempre de las cartas de los apóstoles. Siguen el Gradual y el Aleluya con su verso; desde Septuagésima hasta Pascua, en lugar del Aleluya, el Tracto, y en algunas fiestas la Secuencia.',
    textos: [
      r('Al terminar la Epístola, responde el ministro:'),
      R('Deo grátias.', 'Demos gracias a Dios.'),
    ],
    consejo: 'Muchas parroquias leen después la Epístola y el Evangelio en lengua vernácula, antes del sermón.' },
  { id: 'eo-evangelio', parte: 'Misa de los catecúmenos', titulo: 'Evangelio', latin: 'Evangelium', postura: 'pie',
    que: 'El misal se traslada al lado del Evangelio. El sacerdote pide a Dios que purifique sus labios, como los del profeta Isaías, y lee el Evangelio del día. Todos se ponen de pie y se santiguan en la frente, los labios y el pecho.',
    textos: [
      r('Inclinado en el centro del altar, dice en secreto:'),
      s('Munda cor meum ac lábia mea, omnípotens Deus, qui lábia Isaíæ Prophétæ cálculo mundásti igníto: ita me tua grata miseratióne dignáre mundáre, ut sanctum Evangélium tuum digne váleam nuntiáre. Per Christum, Dóminum nostrum. Amen.', 'Purifica mi corazón y mis labios, Dios todopoderoso, que purificaste los labios del profeta Isaías con un carbón encendido; dígnate, por tu benigna misericordia, purificarme de modo que pueda anunciar dignamente tu santo Evangelio. Por Cristo, nuestro Señor. Amén.'),
      s('Jube, Dómine, benedícere. Dóminus sit in corde meo et in lábiis meis: ut digne et competénter annúntiem Evangélium suum. Amen.', 'Dígnate, Señor, bendecirme. El Señor esté en mi corazón y en mis labios, para que anuncie digna y convenientemente su Evangelio. Amén.'),
      ...DOMINUS,
      v('Sequéntia sancti Evangélii secúndum N.', 'Continuación del santo Evangelio según san N.'),
      R('Glória tibi, Dómine.', 'Gloria a ti, Señor.'),
      r('Al terminar el Evangelio:'),
      R('Laus tibi, Christe.', 'Alabanza a ti, Cristo.'),
      r('El sacerdote besa el libro y dice:'),
      s('Per evangélica dicta deleántur nostra delícta.', 'Por las palabras del Evangelio sean borrados nuestros pecados.'),
    ] },
  { id: 'eo-sermon', parte: 'Misa de los catecúmenos', titulo: 'Sermón', latin: 'Homilia', postura: 'sentado',
    que: 'En los domingos y fiestas el sacerdote predica, normalmente desde el púlpito, tras leer en lengua vernácula la Epístola y el Evangelio. Se escucha sentado; los fieles se ponen de pie para el Evangelio en lengua vernácula.',
    textos: [] },
  { id: 'eo-credo', parte: 'Misa de los catecúmenos', titulo: 'Credo', latin: 'Credo in unum Deum', postura: 'pie',
    que: 'Profesión de fe del concilio de Nicea y Constantinopla. Se dice los domingos y en las fiestas de mayor rango. A las palabras «Et incarnátus est» todos se arrodillan (genuflexión) en honor de la Encarnación.',
    textos: [
      r('Inclina la cabeza a la cruz al decir «Deum», «Jesum Christum» y «simul adorátur»; genuflexión en «Et incarnátus est… et homo factus est»; se santigua al final.'),
      s('Credo in unum Deum, Patrem omnipoténtem, factórem cæli et terræ, visibílium ómnium et invisibílium. Et in unum Dóminum Jesum Christum, Fílium Dei unigénitum. Et ex Patre natum ante ómnia sǽcula. Deum de Deo, Lumen de Lúmine, Deum verum de Deo vero. Génitum, non factum, consubstantiálem Patri: per quem ómnia facta sunt. Qui propter nos hómines et propter nostram salútem descéndit de cælis.', 'Creo en un solo Dios, Padre todopoderoso, creador del cielo y de la tierra, de todas las cosas visibles e invisibles. Y en un solo Señor, Jesucristo, Hijo unigénito de Dios. Nacido del Padre antes de todos los siglos. Dios de Dios, Luz de Luz, Dios verdadero de Dios verdadero. Engendrado, no hecho, consustancial al Padre, por quien todas las cosas fueron hechas. Que por nosotros, los hombres, y por nuestra salvación bajó de los cielos.'),
      r('Aquí todos hacen genuflexión.'),
      s('Et incarnátus est de Spíritu Sancto ex María Vírgine: Et homo factus est.', 'Y se encarnó por obra del Espíritu Santo de María Virgen, y se hizo hombre.'),
      s('Crucifíxus étiam pro nobis: sub Póntio Piláto passus, et sepúltus est. Et resurréxit tértia die, secúndum Scriptúras. Et ascéndit in cælum: sedet ad déxteram Patris. Et íterum ventúrus est cum glória judicáre vivos et mórtuos: cujus regni non erit finis. Et in Spíritum Sanctum, Dóminum et vivificántem: qui ex Patre Filióque procédit. Qui cum Patre et Fílio simul adorátur et conglorificátur: qui locútus est per Prophétas. Et unam sanctam cathólicam et apostólicam Ecclésiam. Confíteor unum baptísma in remissiónem peccatórum. Et exspécto resurrectiónem mortuórum. Et vitam ✠ ventúri sǽculi. Amen.', 'Fue crucificado también por nosotros, bajo Poncio Pilato padeció y fue sepultado. Y resucitó al tercer día, según las Escrituras. Y subió al cielo, y está sentado a la derecha del Padre. Y de nuevo vendrá con gloria a juzgar a vivos y muertos, y su reino no tendrá fin. Y en el Espíritu Santo, Señor y dador de vida, que procede del Padre y del Hijo, que con el Padre y el Hijo recibe una misma adoración y gloria, y que habló por los profetas. Y en la Iglesia, que es una, santa, católica y apostólica. Confieso un solo bautismo para el perdón de los pecados. Y espero la resurrección de los muertos y la vida ✠ del siglo venidero. Amén.'),
    ] },

  // ——— Misa de los fieles: ofertorio ———
  { id: 'eo-ofertorio', parte: 'Ofertorio', titulo: 'Ofrecimiento del pan y del vino', latin: 'Offertorium', postura: 'sentado',
    que: 'Comienza la Misa de los fieles. El sacerdote ofrece a Dios la hostia sobre la patena y el cáliz con vino y unas gotas de agua, figura de la unión de nuestra humanidad con la divinidad de Cristo. Las oraciones se dicen en secreto.',
    textos: [
      ...DOMINUS,
      s('Orémus.', 'Oremos.'),
      r('Lee la antífona del Ofertorio, propia del día. Luego, ofreciendo la hostia sobre la patena:'),
      s('Súscipe, sancte Pater, omnípotens ætérne Deus, hanc immaculátam hóstiam, quam ego indígnus fámulus tuus óffero tibi Deo meo vivo et vero, pro innumerabílibus peccátis, et offensiónibus, et neglegéntiis meis, et pro ómnibus circumstántibus, sed et pro ómnibus fidélibus christiánis vivis atque defúnctis: ut mihi, et illis profíciat ad salútem in vitam ætérnam. Amen.', 'Recibe, Padre santo, Dios todopoderoso y eterno, esta hostia inmaculada que yo, tu indigno siervo, te ofrezco a ti, Dios mío, vivo y verdadero, por mis innumerables pecados, ofensas y negligencias, por todos los aquí presentes y también por todos los fieles cristianos vivos y difuntos, para que a mí y a ellos nos aproveche para la salvación en la vida eterna. Amén.'),
      r('Echa vino y agua en el cáliz, bendiciendo el agua:'),
      s('Deus, ✠ qui humánæ substántiæ dignitátem mirabíliter condidísti, et mirabílius reformásti: da nobis per hujus aquæ et vini mystérium, ejus divinitátis esse consórtes, qui humanitátis nostræ fíeri dignátus est párticeps, Jesus Christus, Fílius tuus, Dóminus noster: Qui tecum vivit et regnat in unitáte Spíritus Sancti Deus: per ómnia sǽcula sæculórum. Amen.', 'Oh Dios, ✠ que de modo admirable creaste la dignidad de la naturaleza humana y de modo más admirable aún la restauraste: concédenos, por el misterio de esta agua y de este vino, ser partícipes de la divinidad de aquel que se dignó hacerse partícipe de nuestra humanidad, Jesucristo, tu Hijo, Señor nuestro, que contigo vive y reina en la unidad del Espíritu Santo, Dios, por todos los siglos de los siglos. Amén.'),
      r('Ofrece el cáliz:'),
      s('Offérimus tibi, Dómine, cálicem salutáris, tuam deprecántes cleméntiam: ut in conspéctu divínæ majestátis tuæ, pro nostra et totíus mundi salúte, cum odóre suavitátis ascéndat. Amen.', 'Te ofrecemos, Señor, el cáliz de salvación, implorando tu clemencia, para que suba con suave olor ante tu divina majestad, por nuestra salvación y la del mundo entero. Amén.'),
      r('Inclinado, con las manos juntas sobre el altar:'),
      s('In spíritu humilitátis et in ánimo contríto suscipiámur a te, Dómine: et sic fiat sacrifícium nostrum in conspéctu tuo hódie, ut pláceat tibi, Dómine Deus.', 'Con espíritu humilde y corazón contrito seamos recibidos por ti, Señor; y que nuestro sacrificio se realice hoy en tu presencia de tal modo que te agrade, Señor Dios.'),
      r('Alza los ojos y las manos, y bendice las ofrendas:'),
      s('Veni, sanctificátor omnípotens ætérne Deus: et béne ✠ dic hoc sacrifícium, tuo sancto nómini præparátum.', 'Ven, santificador, Dios todopoderoso y eterno, y bendice ✠ este sacrificio preparado para gloria de tu santo nombre.'),
      r('En la Misa solemne se bendice el incienso y se inciensan las ofrendas, el altar, el celebrante y los fieles.'),
    ] },
  { id: 'eo-lavabo', parte: 'Ofertorio', titulo: 'Lavabo y Súscipe, sancta Trínitas', latin: 'Lavabo inter innocentes', postura: 'sentado',
    que: 'El sacerdote se lava los dedos en el lado de la Epístola, rezando el salmo 25, signo de la pureza interior con que debe acercarse al sacrificio. Después, en el centro, ofrece la oblación a la Santísima Trinidad.',
    textos: [
      r('Salmo 25, 6-12:'),
      s('Lavábo inter innocéntes manus meas: et circúmdabo altáre tuum, Dómine: Ut áudiam vocem laudis, et enárrem univérsa mirabília tua. Dómine, diléxi decórem domus tuæ et locum habitatiónis glóriæ tuæ. Ne perdas cum ímpiis, Deus, ánimam meam, et cum viris sánguinum vitam meam: In quorum mánibus iniquitátes sunt: déxtera eórum repléta est munéribus. Ego autem in innocéntia mea ingréssus sum: rédime me et miserére mei. Pes meus stetit in dirécto: in ecclésiis benedícam te, Dómine.', 'Lavaré mis manos entre los inocentes y andaré alrededor de tu altar, Señor, para oír la voz de tu alabanza y contar todas tus maravillas. Señor, he amado la hermosura de tu casa y el lugar donde habita tu gloria. No pierdas, oh Dios, mi alma con los impíos, ni mi vida con los hombres sanguinarios, en cuyas manos hay iniquidades y cuya diestra está llena de sobornos. Mas yo he caminado en mi inocencia: rescátame y ten piedad de mí. Mi pie se ha mantenido en el camino recto; en las asambleas te bendeciré, Señor.'),
      r('Gloria Patri (se omite en las Misas de difuntos y en el tiempo de Pasión):'),
      s('Glória Patri, et Fílio, et Spirítui Sancto. Sicut erat in princípio, et nunc, et semper: et in sǽcula sæculórum. Amen.', 'Gloria al Padre, y al Hijo, y al Espíritu Santo. Como era en el principio, ahora y siempre, por los siglos de los siglos. Amén.'),
      r('Inclinado en el centro del altar:'),
      s('Súscipe, sancta Trínitas, hanc oblatiónem, quam tibi offérimus ob memóriam passiónis, resurrectiónis, et ascensiónis Jesu Christi, Dómini nostri: et in honórem beátæ Maríæ semper Vírginis, et beáti Joánnis Baptístæ, et sanctórum Apostolórum Petri et Pauli, et istórum et ómnium Sanctórum: ut illis profíciat ad honórem, nobis autem ad salútem: et illi pro nobis intercédere dignéntur in cælis, quorum memóriam ágimus in terris. Per eúndem Christum, Dóminum nostrum. Amen.', 'Recibe, oh santa Trinidad, esta ofrenda que te presentamos en memoria de la pasión, resurrección y ascensión de Jesucristo, Señor nuestro, y en honor de la bienaventurada siempre Virgen María, de san Juan Bautista, de los santos apóstoles Pedro y Pablo, de estos y de todos los santos, para que a ellos les sirva de honra y a nosotros de salvación, y se dignen interceder por nosotros en el cielo aquellos cuya memoria celebramos en la tierra. Por el mismo Cristo, nuestro Señor. Amén.'),
    ] },
  { id: 'eo-orate', parte: 'Ofertorio', titulo: 'Oráte, fratres y secreta', latin: 'Orate fratres', postura: 'sentado',
    que: 'El sacerdote se vuelve al pueblo y le pide que ore para que el sacrificio, suyo y de los fieles, sea aceptable a Dios. Luego reza en voz baja la oración Secreta, propia del día.',
    textos: [
      r('Besa el altar y, vuelto al pueblo, dice en voz algo elevada:'),
      v('Oráte, fratres: ut meum ac vestrum sacrifícium acceptábile fiat apud Deum Patrem omnipoténtem.', 'Orad, hermanos, para que este sacrificio mío y vuestro sea aceptable ante Dios Padre todopoderoso.'),
      R('Suscípiat Dóminus sacrifícium de mánibus tuis ad laudem et glóriam nóminis sui, ad utilitátem quoque nostram, totiúsque Ecclésiæ suæ sanctæ.', 'El Señor reciba de tus manos este sacrificio, para alabanza y gloria de su nombre, para nuestro bien y el de toda su santa Iglesia.'),
      s('Amen.', 'Amén.'),
      r('Reza en secreto la Secreta, propia del día, y termina en voz alta:'),
      ...PER_OMNIA,
    ] },
  { id: 'eo-prefacio', parte: 'Ofertorio', titulo: 'Prefacio y Sanctus', latin: 'Praefatio · Sanctus', postura: 'varia',
    que: 'Diálogo de entrada a la gran acción de gracias. El prefacio cambia según el tiempo y la fiesta; en los domingos «después de Epifanía» y «después de Pentecostés» se dice el de la Santísima Trinidad, que se da aquí como ejemplo. Concluye con el Sanctus, el canto de los ángeles.',
    textos: [
      ...DOMINUS,
      v('Sursum corda.', 'Levantemos el corazón.'),
      R('Habémus ad Dóminum.', 'Lo tenemos levantado hacia el Señor.'),
      v('Grátias agámus Dómino, Deo nostro.', 'Demos gracias al Señor, nuestro Dios.'),
      R('Dignum et justum est.', 'Es digno y justo.'),
      r('Prefacio de la Santísima Trinidad:'),
      s('Vere dignum et justum est, æquum et salutáre, nos tibi semper et ubíque grátias ágere: Dómine sancte, Pater omnípotens, ætérne Deus: Qui cum unigénito Fílio tuo et Spíritu Sancto unus es Deus, unus es Dóminus: non in uníus singularitáte persónæ, sed in uníus Trinitáte substántiæ. Quod enim de tua glória, revelánte te, crédimus, hoc de Fílio tuo, hoc de Spíritu Sancto sine differéntia discretiónis sentímus. Ut in confessióne veræ sempiternǽque Deitátis, et in persónis propríetas, et in esséntia únitas, et in majestáte adorétur æquálitas. Quam laudant Angeli atque Archángeli, Chérubim quoque ac Séraphim: qui non cessant clamáre cotídie, una voce dicéntes:', 'Verdaderamente es digno y justo, equitativo y saludable, darte gracias siempre y en todo lugar, Señor santo, Padre todopoderoso, Dios eterno: que con tu Hijo unigénito y el Espíritu Santo eres un solo Dios, un solo Señor; no en la singularidad de una sola persona, sino en la Trinidad de una sola sustancia. Pues lo que por tu revelación creemos de tu gloria, eso mismo creemos de tu Hijo y del Espíritu Santo, sin diferencia ni distinción. De modo que, al confesar la verdadera y eterna Divinidad, se adore la propiedad en las personas, la unidad en la esencia y la igualdad en la majestad. A la cual alaban los ángeles y arcángeles, los querubines y serafines, que no cesan de aclamar cada día, diciendo a una voz:'),
      r('Suena la campanilla. Inclinado, el sacerdote dice; al «Benedíctus» se santigua:'),
      s('Sanctus, Sanctus, Sanctus Dóminus, Deus Sábaoth. Pleni sunt cæli et terra glória tua. Hosánna in excélsis. Benedíctus, qui venit in nómine Dómini. Hosánna in excélsis.', 'Santo, Santo, Santo es el Señor, Dios de los ejércitos. Llenos están el cielo y la tierra de tu gloria. Hosanna en las alturas. Bendito el que viene en nombre del Señor. Hosanna en las alturas.'),
    ],
    consejo: 'En la Misa rezada se sigue de rodillas; en la cantada, de pie durante el prefacio. Al Sanctus todos se arrodillan.' },

  // ——— Canon ———
  { id: 'eo-canon', parte: 'Canon', titulo: 'Canon romano hasta la consagración', latin: 'Te igitur', postura: 'rodillas',
    que: 'El Canon, la plegaria eucarística más antigua del rito romano, se reza en silencio. El sacerdote ruega por la Iglesia, el Papa y el obispo, recuerda a los vivos por quienes ofrece la Misa, se une a la Virgen, a san José y a los santos, y pide a Dios que acepte la ofrenda.',
    textos: [
      r('Inclinado ante el altar, lo besa y traza tres cruces sobre las ofrendas:'),
      s('Te ígitur, clementíssime Pater, per Jesum Christum, Fílium tuum, Dóminum nostrum, súpplices rogámus, ac pétimus, uti accépta hábeas et benedícas, hæc ✠ dona, hæc ✠ múnera, hæc ✠ sancta sacrifícia illibáta, in primis, quæ tibi offérimus pro Ecclésia tua sancta cathólica: quam pacificáre, custodíre, adunáre et régere dignéris toto orbe terrárum: una cum fámulo tuo Papa nostro N. et Antístite nostro N. et ómnibus orthodóxis, atque cathólicæ et apostólicæ fídei cultóribus.', 'A ti, pues, Padre clementísimo, por Jesucristo, tu Hijo, Señor nuestro, humildemente te rogamos y pedimos que aceptes y bendigas estos ✠ dones, estas ✠ ofrendas, estos ✠ santos sacrificios inmaculados, que te ofrecemos, ante todo, por tu santa Iglesia católica, para que te dignes pacificarla, guardarla, unirla y gobernarla en toda la tierra, juntamente con tu siervo nuestro Papa N., nuestro obispo N. y todos los que, fieles a la verdad, profesan la fe católica y apostólica.'),
      r('Memento de los vivos. Junta las manos y ora un momento por aquellos a quienes quiere encomendar:'),
      s('Meménto, Dómine, famulórum famularúmque tuárum N. et N. et ómnium circumstántium, quorum tibi fides cógnita est et nota devótio, pro quibus tibi offérimus: vel qui tibi ófferunt hoc sacrifícium laudis, pro se suísque ómnibus: pro redemptióne animárum suárum, pro spe salútis et incolumitátis suæ: tibíque reddunt vota sua ætérno Deo, vivo et vero.', 'Acuérdate, Señor, de tus siervos y siervas N. y N., y de todos los aquí presentes, cuya fe y devoción te son conocidas, por quienes te ofrecemos, o que ellos mismos te ofrecen, este sacrificio de alabanza por sí y por todos los suyos, por la redención de sus almas, por la esperanza de su salvación y bienestar, y rinden sus votos a ti, Dios eterno, vivo y verdadero.'),
      r('En algunas fiestas el comienzo del Communicántes varía. San José se nombra desde el 8 de diciembre de 1962.'),
      s('Communicántes, et memóriam venerántes, in primis gloriósæ semper Vírginis Maríæ, Genetrícis Dei et Dómini nostri Jesu Christi: sed et beáti Joseph, ejúsdem Vírginis Sponsi, et beatórum Apostolórum ac Mártyrum tuórum, Petri et Pauli, Andréæ, Jacóbi, Joánnis, Thomæ, Jacóbi, Philíppi, Bartholomǽi, Matthǽi, Simónis et Thaddǽi: Lini, Cleti, Cleméntis, Xysti, Cornélii, Cypriáni, Lauréntii, Chrysógoni, Joánnis et Pauli, Cosmæ et Damiáni: et ómnium Sanctórum tuórum; quorum méritis precibúsque concédas, ut in ómnibus protectiónis tuæ muniámur auxílio. Per eúndem Christum, Dóminum nostrum. Amen.', 'Unidos en una misma comunión, veneramos la memoria, ante todo, de la gloriosa siempre Virgen María, Madre de nuestro Dios y Señor Jesucristo; y también de san José, esposo de la misma Virgen, y de tus bienaventurados apóstoles y mártires Pedro y Pablo, Andrés, Santiago, Juan, Tomás, Santiago, Felipe, Bartolomé, Mateo, Simón y Tadeo; Lino, Cleto, Clemente, Sixto, Cornelio, Cipriano, Lorenzo, Crisógono, Juan y Pablo, Cosme y Damián, y de todos tus santos: por sus méritos y ruegos concédenos que en todo seamos defendidos con el auxilio de tu protección. Por el mismo Cristo, nuestro Señor. Amén.'),
      r('Extiende las manos sobre las ofrendas. Suena la campanilla:'),
      s('Hanc ígitur oblatiónem servitútis nostræ, sed et cunctæ famíliæ tuæ, quǽsumus, Dómine, ut placátus accípias: diésque nostros in tua pace dispónas, atque ab ætérna damnatióne nos éripi, et in electórum tuórum júbeas grege numerári. Per Christum, Dóminum nostrum. Amen.', 'Te rogamos, pues, Señor, que aceptes complacido esta ofrenda de nuestra servidumbre y de toda tu familia; dispón nuestros días en tu paz, líbranos de la condenación eterna y manda que seamos contados en la grey de tus elegidos. Por Cristo, nuestro Señor. Amén.'),
      s('Quam oblatiónem tu, Deus, in ómnibus, quǽsumus, bene ✠ díctam, adscríp ✠ tam, ra ✠ tam, rationábilem, acceptabilémque fácere dignéris: ut nobis Cor ✠ pus, et San ✠ guis fiat dilectíssimi Fílii tui, Dómini nostri Jesu Christi.', 'Te pedimos, oh Dios, que te dignes hacer esta ofrenda en todo bendita ✠, aprobada ✠, ratificada ✠, digna y aceptable, para que se convierta para nosotros en el Cuerpo ✠ y la Sangre ✠ de tu amadísimo Hijo, nuestro Señor Jesucristo.'),
    ] },
  { id: 'eo-consagracion', parte: 'Canon', titulo: 'Consagración', latin: 'Hoc est enim Corpus meum', postura: 'rodillas',
    que: 'El sacerdote, en la persona de Cristo, pronuncia las palabras del Señor en la Última Cena. El pan y el vino se convierten en el Cuerpo y la Sangre de Cristo. Tras cada consagración el sacerdote hace genuflexión, eleva la Hostia y el cáliz para que los fieles los adoren y vuelve a hacer genuflexión. Suena la campanilla y, en la Misa solemne, se inciensa el Santísimo.',
    textos: [
      s('Qui prídie quam paterétur, accépit panem in sanctas ac venerábiles manus suas, et elevátis óculis in cælum ad te Deum, Patrem suum omnipoténtem, tibi grátias agens, bene ✠ díxit, fregit, dedítque discípulis suis, dicens: Accípite, et manducáte ex hoc omnes.', 'El cual, la víspera de su pasión, tomó el pan en sus santas y venerables manos y, elevados los ojos al cielo, hacia ti, Dios, su Padre todopoderoso, dándote gracias, lo bendijo ✠, lo partió y lo dio a sus discípulos, diciendo: Tomad y comed todos de él.'),
      C('HOC EST ENIM CORPUS MEUM.', 'PORQUE ESTO ES MI CUERPO.'),
      r('Genuflexión, elevación de la Sagrada Hostia y nueva genuflexión. Suena la campanilla.'),
      s('Símili modo postquam cenátum est, accípiens et hunc præclárum Cálicem in sanctas ac venerábiles manus suas: item tibi grátias agens, bene ✠ díxit, dedítque discípulis suis, dicens: Accípite, et bíbite ex eo omnes.', 'Del mismo modo, acabada la cena, tomando también este glorioso cáliz en sus santas y venerables manos, dándote igualmente gracias, lo bendijo ✠ y lo dio a sus discípulos, diciendo: Tomad y bebed todos de él.'),
      C('HIC EST ENIM CALIX SANGUINIS MEI, NOVI ET ÆTERNI TESTAMENTI: MYSTERIUM FIDEI: QUI PRO VOBIS ET PRO MULTIS EFFUNDETUR IN REMISSIONEM PECCATORUM.', 'PORQUE ESTE ES EL CÁLIZ DE MI SANGRE, DE LA NUEVA Y ETERNA ALIANZA: MISTERIO DE FE: QUE SERÁ DERRAMADA POR VOSOTROS Y POR MUCHOS PARA EL PERDÓN DE LOS PECADOS.'),
      s('Hæc quotiescúmque fecéritis, in mei memóriam faciétis.', 'Cuantas veces hagáis esto, lo haréis en memoria mía.'),
      r('Genuflexión, elevación del cáliz y nueva genuflexión. Suena la campanilla.'),
    ],
    consejo: 'Mira la Hostia y el cáliz cuando se elevan e inclina después la cabeza. Es costumbre decir en silencio: «Señor mío y Dios mío» (Jn 20, 28).' },
  { id: 'eo-anamnesis', parte: 'Canon', titulo: 'Canon después de la consagración', latin: 'Unde et memores', postura: 'rodillas',
    que: 'La Iglesia ofrece al Padre la Víctima santa, recordando la pasión, la resurrección y la ascensión del Señor, y le pide que la acepte como aceptó los sacrificios de Abel, Abraham y Melquisedec. Siguen el recuerdo de los difuntos, la petición por los pecadores y la doxología final, que el sacerdote concluye en voz alta.',
    textos: [
      s('Unde et mémores, Dómine, nos servi tui, sed et plebs tua sancta, ejúsdem Christi Fílii tui, Dómini nostri, tam beátæ passiónis, nec non et ab ínferis resurrectiónis, sed et in cælos gloriósæ ascensiónis: offérimus præcláræ majestáti tuæ de tuis donis ac datis, hóstiam ✠ puram, hóstiam ✠ sanctam, hóstiam ✠ immaculátam, Panem ✠ sanctum vitæ ætérnæ, et Cálicem ✠ salútis perpétuæ.', 'Por eso, Señor, nosotros, tus siervos, y también tu pueblo santo, recordando la bienaventurada pasión del mismo Cristo, tu Hijo, Señor nuestro, así como su resurrección de entre los muertos y su gloriosa ascensión a los cielos, ofrecemos a tu excelsa majestad, de tus mismos dones y beneficios, la hostia ✠ pura, la hostia ✠ santa, la hostia ✠ inmaculada, el Pan ✠ santo de la vida eterna y el Cáliz ✠ de la salvación perpetua.'),
      s('Supra quæ propítio ac seréno vultu respícere dignéris: et accépta habére, sicúti accépta habére dignátus es múnera púeri tui justi Abel, et sacrifícium Patriárchæ nostri Abrahæ: et quod tibi óbtulit summus sacérdos tuus Melchísedech, sanctum sacrifícium, immaculátam hóstiam.', 'Dígnate mirarlos con rostro propicio y sereno, y aceptarlos, como te dignaste aceptar los dones de tu siervo, el justo Abel, el sacrificio de nuestro patriarca Abraham y el que te ofreció tu sumo sacerdote Melquisedec, sacrificio santo, hostia inmaculada.'),
      r('Profundamente inclinado:'),
      s('Súpplices te rogámus, omnípotens Deus: jube hæc perférri per manus sancti Angeli tui in sublíme altáre tuum, in conspéctu divínæ majestátis tuæ: ut, quotquot ex hac altáris participatióne sacrosánctum Fílii tui Cor ✠ pus, et Sán ✠ guinem sumpsérimus, omni benedictióne cælésti et grátia repleámur. Per eúndem Christum, Dóminum nostrum. Amen.', 'Humildemente te suplicamos, Dios todopoderoso, que mandes que estas ofrendas sean llevadas por manos de tu santo ángel a tu altar del cielo, ante tu divina majestad, para que cuantos, participando de este altar, recibamos el sacrosanto Cuerpo ✠ y Sangre ✠ de tu Hijo, seamos colmados de toda bendición celestial y gracia. Por el mismo Cristo, nuestro Señor. Amén.'),
      r('Memento de los difuntos. Ora un momento por aquellos a quienes quiere encomendar:'),
      s('Meménto étiam, Dómine, famulórum famularúmque tuárum N. et N., qui nos præcessérunt cum signo fídei, et dórmiunt in somno pacis. Ipsis, Dómine, et ómnibus in Christo quiescéntibus locum refrigérii, lucis, et pacis, ut indúlgeas, deprecámur. Per eúndem Christum, Dóminum nostrum. Amen.', 'Acuérdate también, Señor, de tus siervos y siervas N. y N., que nos han precedido con el signo de la fe y duermen el sueño de la paz. A ellos, Señor, y a todos los que descansan en Cristo, te suplicamos que les concedas el lugar del consuelo, de la luz y de la paz. Por el mismo Cristo, nuestro Señor. Amén.'),
      r('Se golpea el pecho y alza un poco la voz en las primeras palabras:'),
      s('Nobis quoque peccatóribus fámulis tuis, de multitúdine miseratiónum tuárum sperántibus, partem áliquam et societátem donáre dignéris, cum tuis sanctis Apóstolis et Martýribus: cum Joánne, Stéphano, Matthía, Bárnaba, Ignátio, Alexándro, Marcellíno, Petro, Felicitáte, Perpétua, Agatha, Lúcia, Agnéte, Cæcília, Anastásia, et ómnibus Sanctis tuis: intra quorum nos consórtium, non æstimátor mériti, sed véniæ, quǽsumus, largítor admítte. Per Christum, Dóminum nostrum.', 'También a nosotros, pecadores, siervos tuyos, que esperamos en la multitud de tus misericordias, dígnate concedernos alguna parte y compañía con tus santos apóstoles y mártires: con Juan, Esteban, Matías, Bernabé, Ignacio, Alejandro, Marcelino, Pedro, Felicidad, Perpetua, Águeda, Lucía, Inés, Cecilia, Anastasia y con todos tus santos; admítenos en su compañía, te rogamos, no mirando nuestros méritos, sino concediéndonos generosamente tu perdón. Por Cristo, nuestro Señor.'),
      s('Per quem hæc ómnia, Dómine, semper bona creas, sancti ✠ ficas, vivi ✠ ficas, bene ✠ dícis, et præstas nobis.', 'Por quien, Señor, creas siempre todos estos bienes, los santificas ✠, los vivificas ✠, los bendices ✠ y nos los das.'),
      r('Con la Hostia traza cinco cruces y eleva un poco la Hostia y el cáliz:'),
      s('Per ip ✠ sum, et cum ip ✠ so, et in ip ✠ so, est tibi Deo Patri ✠ omnipoténti, in unitáte Spíritus ✠ Sancti, omnis honor, et glória.', 'Por él ✠, y con él ✠, y en él ✠, a ti, Dios Padre ✠ todopoderoso, en la unidad del Espíritu ✠ Santo, todo honor y gloria.'),
      ...PER_OMNIA,
    ] },

  // ——— Comunión ———
  { id: 'eo-pater', parte: 'Comunión', titulo: 'Pater noster y fracción', latin: 'Pater noster · Libera nos', postura: 'rodillas',
    que: 'El sacerdote reza la oración del Señor; el ministro y los fieles responden la última petición. Después, en el «Líbera nos», pide la paz, parte la Sagrada Hostia y deja caer una partícula en el cáliz, signo de la unidad del Cuerpo y la Sangre de Cristo resucitado.',
    textos: [
      s('Orémus. Præcéptis salutáribus móniti, et divína institutióne formáti, audémus dícere:', 'Oremos. Amonestados por preceptos saludables y formados por la enseñanza divina, nos atrevemos a decir:'),
      s('Pater noster, qui es in cælis, sanctificétur nomen tuum. Advéniat regnum tuum. Fiat volúntas tua, sicut in cælo et in terra. Panem nostrum quotidiánum da nobis hódie. Et dimítte nobis débita nostra, sicut et nos dimíttimus debitóribus nostris. Et ne nos indúcas in tentatiónem.', 'Padre nuestro, que estás en los cielos, santificado sea tu nombre. Venga a nosotros tu reino. Hágase tu voluntad, así en la tierra como en el cielo. El pan nuestro de cada día dánosle hoy. Y perdónanos nuestras deudas, así como nosotros perdonamos a nuestros deudores. Y no nos dejes caer en la tentación.'),
      R('Sed líbera nos a malo.', 'Mas líbranos del mal.'),
      s('Amen.', 'Amén.'),
      r('En secreto, con la patena en la mano:'),
      s('Líbera nos, quǽsumus, Dómine, ab ómnibus malis, prætéritis, præséntibus et futúris: et intercedénte beáta et gloriósa semper Vírgine Dei Genetríce María, cum beátis Apóstolis tuis Petro et Paulo, atque Andréa, et ómnibus Sanctis, da propítius pacem in diébus nostris: ut, ope misericórdiæ tuæ adjúti, et a peccáto simus semper líberi et ab omni perturbatióne secúri. Per eúndem Dóminum nostrum Jesum Christum, Fílium tuum. Qui tecum vivit et regnat in unitáte Spíritus Sancti Deus.', 'Líbranos, te rogamos, Señor, de todos los males pasados, presentes y futuros; y por la intercesión de la bienaventurada y gloriosa siempre Virgen María, Madre de Dios, de tus bienaventurados apóstoles Pedro y Pablo, de Andrés y de todos los santos, concédenos propicio la paz en nuestros días, para que, ayudados por tu misericordia, vivamos siempre libres de pecado y seguros de toda perturbación. Por el mismo Señor nuestro Jesucristo, tu Hijo, que contigo vive y reina en la unidad del Espíritu Santo, Dios,'),
      r('Mientras tanto parte la Hostia en tres partes. Termina en voz alta:'),
      ...PER_OMNIA,
      r('Traza tres cruces con la partícula sobre el cáliz:'),
      v('Pax ✠ Dómini sit ✠ semper vobís ✠ cum.', 'La paz ✠ del Señor sea ✠ siempre con ✠ vosotros.'),
      R('Et cum spíritu tuo.', 'Y con tu espíritu.'),
      r('Deja caer la partícula en el cáliz, diciendo en secreto:'),
      s('Hæc commíxtio, et consecrátio Córporis et Sánguinis Dómini nostri Jesu Christi, fiat accipiéntibus nobis in vitam ætérnam. Amen.', 'Esta mezcla y consagración del Cuerpo y de la Sangre de nuestro Señor Jesucristo nos aproveche, a quienes la recibimos, para la vida eterna. Amén.'),
    ] },
  { id: 'eo-agnus', parte: 'Comunión', titulo: 'Agnus Dei y oraciones antes de la comunión', latin: 'Agnus Dei', postura: 'rodillas',
    que: 'Golpeándose el pecho, el sacerdote invoca al Cordero de Dios. Después se prepara para comulgar con tres oraciones en secreto: por la paz y la unidad de la Iglesia, por la propia santificación y para recibir dignamente el Cuerpo del Señor.',
    textos: [
      s('Agnus Dei, qui tollis peccáta mundi: miserére nobis. Agnus Dei, qui tollis peccáta mundi: miserére nobis. Agnus Dei, qui tollis peccáta mundi: dona nobis pacem.', 'Cordero de Dios, que quitas los pecados del mundo, ten piedad de nosotros. Cordero de Dios, que quitas los pecados del mundo, ten piedad de nosotros. Cordero de Dios, que quitas los pecados del mundo, danos la paz.'),
      r('En las Misas de difuntos se dice «dona eis réquiem» (dales el descanso) y, la tercera vez, «sempitérnam» (eterno); se omite la primera de las oraciones siguientes.'),
      s('Dómine Jesu Christe, qui dixísti Apóstolis tuis: Pacem relínquo vobis, pacem meam do vobis: ne respícias peccáta mea, sed fidem Ecclésiæ tuæ; eámque secúndum voluntátem tuam pacificáre et coadunáre dignéris: Qui vivis et regnas Deus per ómnia sǽcula sæculórum. Amen.', 'Señor Jesucristo, que dijiste a tus apóstoles: «La paz os dejo, mi paz os doy», no mires mis pecados, sino la fe de tu Iglesia, y dígnate pacificarla y unirla según tu voluntad. Tú que vives y reinas, Dios, por todos los siglos de los siglos. Amén.'),
      r('En la Misa solemne se da aquí la paz: «Pax tecum» (La paz sea contigo). ℟ «Et cum spíritu tuo».'),
      s('Dómine Jesu Christe, Fili Dei vivi, qui ex voluntáte Patris, cooperánte Spíritu Sancto, per mortem tuam mundum vivificásti: líbera me per hoc sacrosánctum Corpus et Sánguinem tuum ab ómnibus iniquitátibus meis, et univérsis malis: et fac me tuis semper inhærére mandátis, et a te numquam separári permíttas: Qui cum eódem Deo Patre et Spíritu Sancto vivis et regnas Deus in sǽcula sæculórum. Amen.', 'Señor Jesucristo, Hijo de Dios vivo, que por voluntad del Padre, con la cooperación del Espíritu Santo, diste con tu muerte la vida al mundo: líbrame, por este sacrosanto Cuerpo y Sangre tuyos, de todas mis iniquidades y de todos los males; haz que me adhiera siempre a tus mandamientos y no permitas que jamás me separe de ti. Tú que, con el mismo Dios Padre y el Espíritu Santo, vives y reinas, Dios, por los siglos de los siglos. Amén.'),
      s('Percéptio Córporis tui, Dómine Jesu Christe, quod ego indígnus súmere præsúmo, non mihi provéniat in judícium et condemnatiónem: sed pro tua pietáte prosit mihi ad tutaméntum mentis et córporis, et ad medélam percipiéndam: Qui vivis et regnas cum Deo Patre in unitáte Spíritus Sancti Deus, per ómnia sǽcula sæculórum. Amen.', 'Que la recepción de tu Cuerpo, Señor Jesucristo, que yo, indigno, me atrevo a tomar, no me sea motivo de juicio y condenación, sino que, por tu bondad, me sirva de defensa del alma y del cuerpo y de remedio saludable. Tú que vives y reinas con Dios Padre en la unidad del Espíritu Santo, Dios, por todos los siglos de los siglos. Amén.'),
    ] },
  { id: 'eo-comunion-sacerdote', parte: 'Comunión', titulo: 'Comunión del sacerdote', latin: 'Domine, non sum dignus', postura: 'rodillas',
    que: 'El sacerdote, golpeándose el pecho, repite tres veces las palabras del centurión del Evangelio (Mt 8, 8) y comulga con el Cuerpo y la Sangre del Señor.',
    textos: [
      s('Panem cæléstem accípiam, et nomen Dómini invocábo.', 'Tomaré el Pan del cielo e invocaré el nombre del Señor.'),
      r('Se golpea el pecho y dice tres veces, alzando un poco la voz en las primeras palabras (suena la campanilla):'),
      s(NON_SUM, NON_SUM_ES),
      s('Corpus Dómini nostri Jesu Christi custódiat ánimam meam in vitam ætérnam. Amen.', 'El Cuerpo de nuestro Señor Jesucristo guarde mi alma para la vida eterna. Amén.'),
      r('Tras unos momentos de recogimiento, recoge los fragmentos de la patena:'),
      s('Quid retríbuam Dómino pro ómnibus, quæ retríbuit mihi? Cálicem salutáris accípiam, et nomen Dómini invocábo. Laudans invocábo Dóminum, et ab inimícis meis salvus ero.', '¿Cómo pagaré al Señor todo el bien que me ha hecho? Tomaré el cáliz de la salvación e invocaré el nombre del Señor. Con alabanzas invocaré al Señor y quedaré libre de mis enemigos.'),
      s('Sanguis Dómini nostri Jesu Christi custódiat ánimam meam in vitam ætérnam. Amen.', 'La Sangre de nuestro Señor Jesucristo guarde mi alma para la vida eterna. Amén.'),
    ] },
  { id: 'eo-comunion-fieles', parte: 'Comunión', titulo: 'Comunión de los fieles', latin: 'Ecce Agnus Dei', postura: 'rodillas',
    que: 'El sacerdote muestra la Sagrada Hostia a los fieles. Quienes van a comulgar se acercan al comulgatorio y reciben la Comunión de rodillas y en la boca, sin responder nada: el «Amén» lo dice el propio sacerdote.',
    textos: [
      r('El Misal de 1962, según las rúbricas de 1960, omite aquí el Confíteor que antes se rezaba antes de la comunión de los fieles; en algunos lugares se conserva por costumbre.'),
      r('Vuelto al pueblo, con una Hostia elevada sobre el copón:'),
      s('Ecce Agnus Dei, ecce qui tollit peccáta mundi.', 'He aquí el Cordero de Dios, he aquí el que quita los pecados del mundo.'),
      r('Se dice tres veces (los fieles suelen decirlo con el sacerdote, golpeándose el pecho):'),
      R(NON_SUM, NON_SUM_ES),
      r('A cada fiel, trazando con la Hostia la señal de la cruz:'),
      s('Corpus Dómini nostri Jesu Christi custódiat ánimam tuam in vitam ætérnam. Amen.', 'El Cuerpo de nuestro Señor Jesucristo guarde tu alma para la vida eterna. Amén.'),
    ],
    consejo: 'Para comulgar hay que estar en gracia de Dios y guardar el ayuno eucarístico, que la ley vigente fija en una hora (CIC, can. 919). Tras comulgar, vuelve a tu sitio y da gracias en silencio.' },
  { id: 'eo-poscomunion', parte: 'Comunión', titulo: 'Abluciones y poscomunión', latin: 'Postcommunio', postura: 'varia',
    que: 'El sacerdote purifica el cáliz y sus dedos con vino y agua, rezando dos breves oraciones. Luego lee en el lado de la Epístola la antífona de Comunión y canta o reza la Poscomunión, propias del día.',
    textos: [
      s('Quod ore súmpsimus, Dómine, pura mente capiámus: et de múnere temporáli fiat nobis remédium sempitérnum.', 'Lo que hemos recibido con la boca, Señor, acojámoslo con alma pura, y que este don temporal se nos convierta en remedio eterno.'),
      s('Corpus tuum, Dómine, quod sumpsi, et Sanguis, quem potávi, adhǽreat viscéribus meis: et præsta; ut in me non remáneat scélerum mácula, quem pura et sancta refecérunt sacraménta: Qui vivis et regnas in sǽcula sæculórum. Amen.', 'Tu Cuerpo, Señor, que he recibido, y tu Sangre, que he bebido, se adhieran a mis entrañas; y haz que no quede en mí mancha de pecado, pues me han alimentado sacramentos puros y santos. Tú que vives y reinas por los siglos de los siglos. Amén.'),
      r('Lee la antífona de Comunión. Después, vuelto al pueblo:'),
      ...DOMINUS,
      r('«Orémus» y la Poscomunión, que termina:'),
      ...PER_OMNIA,
    ],
    consejo: 'En la Misa rezada es costumbre seguir de rodillas; en la cantada, de pie para la Poscomunión.' },

  // ——— Conclusión ———
  { id: 'eo-despedida', parte: 'Conclusión', titulo: 'Ite, missa est y bendición', latin: 'Ite, missa est', postura: 'rodillas',
    que: 'El diácono o el sacerdote despide al pueblo. El sacerdote pide a la Trinidad que acepte el sacrificio y bendice a los fieles, que la reciben de rodillas.',
    textos: [
      ...DOMINUS,
      v('Ite, missa est.', 'Podéis ir, la Misa ha terminado.'),
      R('Deo grátias.', 'Demos gracias a Dios.'),
      r('Si sigue inmediatamente otra acción litúrgica, como una procesión, se dice «Benedicámus Dómino» (Bendigamos al Señor). En las Misas de difuntos, «Requiéscant in pace» (Descansen en paz), ℟ «Amen», y no se da la bendición.'),
      r('Inclinado ante el altar, en secreto:'),
      s('Pláceat tibi, sancta Trínitas, obséquium servitútis meæ: et præsta; ut sacrifícium, quod óculis tuæ majestátis indígnus óbtuli, tibi sit acceptábile, mihíque et ómnibus, pro quibus illud óbtuli, sit, te miseránte, propitiábile. Per Christum, Dóminum nostrum. Amen.', 'Que te sea agradable, oh santa Trinidad, el homenaje de mi servidumbre; y haz que el sacrificio que yo, indigno, he ofrecido a los ojos de tu majestad, te sea aceptable y, por tu misericordia, sea propiciatorio para mí y para todos aquellos por quienes lo he ofrecido. Por Cristo, nuestro Señor. Amén.'),
      r('Besa el altar y, vuelto al pueblo, lo bendice:'),
      s('Benedícat vos omnípotens Deus, Pater, et Fílius, ✠ et Spíritus Sanctus.', 'Os bendiga Dios todopoderoso, Padre, Hijo ✠ y Espíritu Santo.'),
      R('Amen.', 'Amén.'),
    ] },
  { id: 'eo-ultimo-evangelio', parte: 'Conclusión', titulo: 'Último Evangelio', latin: 'In principio erat Verbum', postura: 'pie',
    que: 'En el lado del Evangelio el sacerdote lee el prólogo del Evangelio según san Juan (Jn 1, 1-14), que proclama la divinidad del Verbo encarnado. Todos de pie; a las palabras «Et Verbum caro factum est» se hace genuflexión.',
    textos: [
      ...DOMINUS,
      r('Se santigua en la frente, los labios y el pecho:'),
      v('Inítium sancti Evangélii secúndum Joánnem.', 'Comienzo del santo Evangelio según san Juan.'),
      R('Glória tibi, Dómine.', 'Gloria a ti, Señor.'),
      s('In princípio erat Verbum, et Verbum erat apud Deum, et Deus erat Verbum. Hoc erat in princípio apud Deum. Omnia per ipsum facta sunt: et sine ipso factum est nihil, quod factum est: in ipso vita erat, et vita erat lux hóminum: et lux in ténebris lucet, et ténebræ eam non comprehendérunt. Fuit homo missus a Deo, cui nomen erat Joánnes. Hic venit in testimónium, ut testimónium perhibéret de lúmine, ut omnes créderent per illum. Non erat ille lux, sed ut testimónium perhibéret de lúmine. Erat lux vera, quæ illúminat omnem hóminem veniéntem in hunc mundum. In mundo erat, et mundus per ipsum factus est, et mundus eum non cognóvit. In própria venit, et sui eum non recepérunt. Quotquot autem recepérunt eum, dedit eis potestátem fílios Dei fíeri, his, qui credunt in nómine ejus: qui non ex sanguínibus, neque ex voluntáte carnis, neque ex voluntáte viri, sed ex Deo nati sunt.', 'En el principio era el Verbo, y el Verbo estaba junto a Dios, y el Verbo era Dios. Él estaba en el principio junto a Dios. Todas las cosas fueron hechas por él, y sin él no se hizo nada de cuanto ha sido hecho. En él estaba la vida, y la vida era la luz de los hombres; y la luz brilla en las tinieblas, y las tinieblas no la comprendieron. Hubo un hombre enviado por Dios, que se llamaba Juan. Este vino como testigo, para dar testimonio de la luz, a fin de que todos creyeran por él. No era él la luz, sino que vino a dar testimonio de la luz. Era la luz verdadera, que ilumina a todo hombre que viene a este mundo. Estaba en el mundo, y el mundo fue hecho por él, y el mundo no lo conoció. Vino a los suyos, y los suyos no lo recibieron. Pero a cuantos lo recibieron les dio poder de llegar a ser hijos de Dios, a los que creen en su nombre; los cuales no nacieron de la sangre, ni de la voluntad de la carne, ni de la voluntad del varón, sino de Dios.'),
      r('Aquí todos hacen genuflexión.'),
      s('Et Verbum caro factum est, et habitávit in nobis: et vídimus glóriam ejus, glóriam quasi Unigéniti a Patre, plenum grátiæ et veritátis.', 'Y el Verbo se hizo carne, y habitó entre nosotros; y hemos visto su gloria, gloria como del Unigénito del Padre, lleno de gracia y de verdad.'),
      R('Deo grátias.', 'Demos gracias a Dios.'),
    ] },
  { id: 'eo-leoninas', parte: 'Conclusión', titulo: 'Oraciones después de la Misa rezada', latin: 'Preces Leoninae', postura: 'rodillas',
    que: 'León XIII prescribió en 1884 que, al terminar la Misa rezada, el sacerdote y los fieles rezaran de rodillas estas oraciones; la oración a san Miguel se añadió en 1886 y las invocaciones al Sagrado Corazón, con san Pío X. Seguían prescritas en 1962; la instrucción Inter Oecumenici (1964) las suprimió, pero en muchos lugares donde se celebra este Misal se siguen rezando, a menudo en lengua vernácula.',
    textos: [
      r('Tres veces:'),
      v('Ave María, grátia plena, Dóminus tecum; benedícta tu in muliéribus, et benedíctus fructus ventris tui, Jesus.', 'Dios te salve, María, llena eres de gracia, el Señor es contigo; bendita tú eres entre todas las mujeres, y bendito es el fruto de tu vientre, Jesús.'),
      R('Sancta María, Mater Dei, ora pro nobis peccatóribus, nunc et in hora mortis nostræ. Amen.', 'Santa María, Madre de Dios, ruega por nosotros, pecadores, ahora y en la hora de nuestra muerte. Amén.'),
      s('Salve, Regína, Mater misericórdiæ, vita, dulcédo, et spes nostra, salve. Ad te clamámus, éxsules fílii Evæ. Ad te suspirámus, geméntes et flentes in hac lacrimárum valle. Eia ergo, Advocáta nostra, illos tuos misericórdes óculos ad nos convérte. Et Jesum, benedíctum fructum ventris tui, nobis post hoc exsílium osténde. O clemens, o pia, o dulcis Virgo María.', 'Dios te salve, Reina y Madre de misericordia, vida, dulzura y esperanza nuestra; Dios te salve. A ti llamamos los desterrados hijos de Eva; a ti suspiramos, gimiendo y llorando en este valle de lágrimas. Ea, pues, Señora, abogada nuestra, vuelve a nosotros esos tus ojos misericordiosos; y después de este destierro muéstranos a Jesús, fruto bendito de tu vientre. ¡Oh clementísima, oh piadosa, oh dulce Virgen María!'),
      v('Ora pro nobis, sancta Dei Génetrix.', 'Ruega por nosotros, santa Madre de Dios.'),
      R('Ut digni efficiámur promissiónibus Christi.', 'Para que seamos dignos de alcanzar las promesas de Cristo.'),
      s('Orémus. Deus, refúgium nostrum et virtus, pópulum ad te clamántem propítius réspice; et intercedénte gloriósa et immaculáta Vírgine Dei Genetríce María, cum beáto Joseph, ejus Sponso, ac beátis Apóstolis tuis Petro et Paulo, et ómnibus Sanctis, quas pro conversióne peccatórum, pro libertáte et exaltatióne sanctæ Matris Ecclésiæ, preces effúndimus, miséricors et benígnus exáudi. Per eúndem Christum, Dóminum nostrum. Amen.', 'Oremos. Oh Dios, refugio y fortaleza nuestra, mira propicio al pueblo que clama a ti; y, por la intercesión de la gloriosa e inmaculada Virgen María, Madre de Dios, de san José, su esposo, de tus bienaventurados apóstoles Pedro y Pablo y de todos los santos, escucha misericordioso y benigno las súplicas que te dirigimos por la conversión de los pecadores y por la libertad y exaltación de la santa Madre Iglesia. Por el mismo Cristo, nuestro Señor. Amén.'),
      s('Sancte Míchaël Archángele, defénde nos in prǽlio; contra nequítiam et insídias diáboli esto præsídium. Ímperet illi Deus, súpplices deprecámur: tuque, Princeps milítiæ cæléstis, Sátanam aliósque spíritus malígnos, qui ad perditiónem animárum pervagántur in mundo, divína virtúte in inférnum detrúde. Amen.', 'San Miguel Arcángel, defiéndenos en la batalla; sé nuestro amparo contra la perversidad y asechanzas del demonio. Reprímale Dios, pedimos suplicantes; y tú, Príncipe de la milicia celestial, arroja al infierno con el divino poder a Satanás y a los otros espíritus malignos que andan dispersos por el mundo para la perdición de las almas. Amén.'),
      r('Tres veces:'),
      v('Cor Jesu sacratíssimum.', 'Sacratísimo Corazón de Jesús.'),
      R('Miserére nobis.', 'Ten piedad de nosotros.'),
    ] },
];

export interface Duda1962 { p: string; r: string }
export const DUDAS_1962: Duda1962[] = [
  { p: '¿Qué es la forma extraordinaria?', r: 'Es la Misa según el Misal Romano promulgado por san Juan XXIII en 1962, última edición del misal que, en lo sustancial, se remonta a la reforma de san Pío V (1570). Benedicto XVI la llamó «forma extraordinaria» del único rito romano en el motu proprio Summorum Pontificum (2007). Desde el motu proprio Traditionis custodes (2021) su celebración depende de la autorización del obispo diocesano.' },
  { p: '¿Por qué el sacerdote no mira al pueblo?', r: 'Sacerdote y fieles miran en la misma dirección, hacia el altar y la cruz (ad orientem): el sacerdote encabeza la oración del pueblo y ofrece el sacrificio en su nombre. Se vuelve hacia los fieles en los saludos y en la bendición.' },
  { p: '¿Hace falta saber latín?', r: 'No. Basta un misal bilingüe o una guía como esta. En la Misa rezada muchas oraciones se dicen en voz baja; los fieles pueden seguir el texto, rezar el rosario u otras oraciones, o simplemente unirse en silencio al sacrificio.' },
  { p: '¿Qué es una Misa rezada y una Misa cantada?', r: 'En la Misa rezada (missa lecta) el sacerdote dice todo en voz alta o baja, ayudado por uno o dos monaguillos. En la Misa cantada (missa cantata) canta las partes principales y el coro canta el propio y el ordinario (Kýrie, Gloria, Credo, Sanctus, Agnus Dei). La Misa solemne añade diácono y subdiácono, e incienso.' },
  { p: '¿Cuándo de pie, sentado o de rodillas?', r: 'El Misal no regula con detalle las posturas de los fieles, y la costumbre varía de un lugar a otro. En la Misa rezada se está de rodillas casi todo el tiempo, de pie en los Evangelios y el Credo, y sentado en la Epístola, el sermón y el Ofertorio. En la Misa cantada se está más tiempo de pie. Ante la duda, sigue lo que hagan los fieles del lugar.' },
];
