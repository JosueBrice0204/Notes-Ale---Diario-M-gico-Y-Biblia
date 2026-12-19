/* ==========================================================================
   Notes Ale — Datos de la Biblia Reina Valera 1960 (66 Libros + Base Offline + Concordancia)
   ========================================================================== */

const AleBibleData = (() => {
  const BOOKS = [
    // Antiguo Testamento (1 - 39)
    { id: 1, name: 'Génesis', t: 'AT', ch: 50 },
    { id: 2, name: 'Éxodo', t: 'AT', ch: 40 },
    { id: 3, name: 'Levítico', t: 'AT', ch: 27 },
    { id: 4, name: 'Números', t: 'AT', ch: 36 },
    { id: 5, name: 'Deuteronomio', t: 'AT', ch: 34 },
    { id: 6, name: 'Josué', t: 'AT', ch: 24 },
    { id: 7, name: 'Jueces', t: 'AT', ch: 21 },
    { id: 8, name: 'Rut', t: 'AT', ch: 4 },
    { id: 9, name: '1 Samuel', t: 'AT', ch: 31 },
    { id: 10, name: '2 Samuel', t: 'AT', ch: 24 },
    { id: 11, name: '1 Reyes', t: 'AT', ch: 22 },
    { id: 12, name: '2 Reyes', t: 'AT', ch: 25 },
    { id: 13, name: '1 Crónicas', t: 'AT', ch: 29 },
    { id: 14, name: '2 Crónicas', t: 'AT', ch: 36 },
    { id: 15, name: 'Esdras', t: 'AT', ch: 10 },
    { id: 16, name: 'Nehemías', t: 'AT', ch: 13 },
    { id: 17, name: 'Ester', t: 'AT', ch: 10 },
    { id: 18, name: 'Job', t: 'AT', ch: 42 },
    { id: 19, name: 'Salmos', t: 'AT', ch: 150 },
    { id: 20, name: 'Proverbios', t: 'AT', ch: 31 },
    { id: 21, name: 'Eclesiastés', t: 'AT', ch: 12 },
    { id: 22, name: 'Cantares', t: 'AT', ch: 8 },
    { id: 23, name: 'Isaías', t: 'AT', ch: 66 },
    { id: 24, name: 'Jeremías', t: 'AT', ch: 52 },
    { id: 25, name: 'Lamentaciones', t: 'AT', ch: 5 },
    { id: 26, name: 'Ezequiel', t: 'AT', ch: 48 },
    { id: 27, name: 'Daniel', t: 'AT', ch: 12 },
    { id: 28, name: 'Oseas', t: 'AT', ch: 14 },
    { id: 29, name: 'Joel', t: 'AT', ch: 3 },
    { id: 30, name: 'Amós', t: 'AT', ch: 9 },
    { id: 31, name: 'Abdías', t: 'AT', ch: 1 },
    { id: 32, name: 'Jonás', t: 'AT', ch: 4 },
    { id: 33, name: 'Miqueas', t: 'AT', ch: 7 },
    { id: 34, name: 'Nahúm', t: 'AT', ch: 3 },
    { id: 35, name: 'Habacuc', t: 'AT', ch: 3 },
    { id: 36, name: 'Sofonías', t: 'AT', ch: 3 },
    { id: 37, name: 'Hageo', t: 'AT', ch: 2 },
    { id: 38, name: 'Zacarías', t: 'AT', ch: 14 },
    { id: 39, name: 'Malaquías', t: 'AT', ch: 4 },
    // Nuevo Testamento (40 - 66)
    { id: 40, name: 'Mateo', t: 'NT', ch: 28 },
    { id: 41, name: 'Marcos', t: 'NT', ch: 16 },
    { id: 42, name: 'Lucas', t: 'NT', ch: 24 },
    { id: 43, name: 'Juan', t: 'NT', ch: 21 },
    { id: 44, name: 'Hechos', t: 'NT', ch: 28 },
    { id: 45, name: 'Romanos', t: 'NT', ch: 16 },
    { id: 46, name: '1 Corintios', t: 'NT', ch: 16 },
    { id: 47, name: '2 Corintios', t: 'NT', ch: 13 },
    { id: 48, name: 'Gálatas', t: 'NT', ch: 6 },
    { id: 49, name: 'Efesios', t: 'NT', ch: 6 },
    { id: 50, name: 'Filipenses', t: 'NT', ch: 4 },
    { id: 51, name: 'Colosenses', t: 'NT', ch: 4 },
    { id: 52, name: '1 Tesalonicenses', t: 'NT', ch: 5 },
    { id: 53, name: '2 Tesalonicenses', t: 'NT', ch: 3 },
    { id: 54, name: '1 Timoteo', t: 'NT', ch: 6 },
    { id: 55, name: '2 Timoteo', t: 'NT', ch: 4 },
    { id: 56, name: 'Tito', t: 'NT', ch: 3 },
    { id: 57, name: 'Filemón', t: 'NT', ch: 1 },
    { id: 58, name: 'Hebreos', t: 'NT', ch: 13 },
    { id: 59, name: 'Santiago', t: 'NT', ch: 5 },
    { id: 60, name: '1 Pedro', t: 'NT', ch: 5 },
    { id: 61, name: '2 Pedro', t: 'NT', ch: 3 },
    { id: 62, name: '1 Juan', t: 'NT', ch: 5 },
    { id: 63, name: '2 Juan', t: 'NT', ch: 1 },
    { id: 64, name: '3 Juan', t: 'NT', ch: 1 },
    { id: 65, name: 'Judas', t: 'NT', ch: 1 },
    { id: 66, name: 'Apocalipsis', t: 'NT', ch: 22 }
  ];

  // Capítulos completos clave integrados offline (Reina Valera 1960)
  const OFFLINE_CHAPTERS = {
    '1-1': [
      { v: 1, text: 'En el principio creó Dios los cielos y la tierra.' },
      { v: 2, text: 'Y la tierra estaba desordenada y vacía, y las tinieblas estaban sobre la faz del abismo, y el Espíritu de Dios se movía sobre la faz de las aguas.' },
      { v: 3, text: 'Y dijo Dios: Sea la luz; y fue la luz.' },
      { v: 4, text: 'Y vio Dios que la luz era buena; y separó Dios la luz de las tinieblas.' },
      { v: 5, text: 'Y llamó Dios a la luz Día, y a las tinieblas llamó Noche. Y fue la tarde y la mañana un día.' },
      { v: 27, text: 'Y creó Dios al hombre a su imagen, a imagen de Dios lo creó; varón y hembra los creó.' },
      { v: 31, text: 'Y vio Dios todo lo que había hecho, y he aquí que era bueno en gran manera. Y fue la tarde y la mañana el día sexto.' }
    ],
    '19-1': [
      { v: 1, text: 'Bienaventurado el varón que no anduvo en consejo de malos, ni estuvo en camino de pecadores, ni en silla de escarnecedores se ha sentado;' },
      { v: 2, text: 'sino que en la ley de Jehová está su delicia, y en su ley medita de día y de noche.' },
      { v: 3, text: 'Será como árbol plantado junto a corrientes de aguas, que da su fruto en su tiempo, y su hoja no cae; y todo lo que hace, prosperará.' },
      { v: 4, text: 'No así los malos, que son como el tamo que arrebata el viento.' },
      { v: 5, text: 'Por tanto, no se levantarán los malos en el juicio, ni los pecadores en la congregación de los justos.' },
      { v: 6, text: 'Porque Jehová conoce el camino de los justos; mas la senda de los malos perecerá.' }
    ],
    '19-23': [
      { v: 1, text: 'Jehová es mi pastor; nada me faltará.' },
      { v: 2, text: 'En lugares de delicados pastos me hará descansar; junto a aguas de reposo me pastoreará.' },
      { v: 3, text: 'Confortará mi alma; me guiará por sendas de justicia por amor de su nombre.' },
      { v: 4, text: 'Aunque ande en valle de sombra de muerte, no temeré mal alguno, porque tú estarás conmigo; tu vara y tu cayado me infundirán aliento.' },
      { v: 5, text: 'Aderezas mesa delante de mí en presencia de mis angustiadores; unges mi cabeza con aceite; mi copa está rebosando.' },
      { v: 6, text: 'Ciertamente el bien y la misericordia me seguirán todos los días de mi vida, y en la casa de Jehová moraré por largos días.' }
    ],
    '19-91': [
      { v: 1, text: 'El que habita al abrigo del Altísimo morará bajo la sombra del Omnipotente.' },
      { v: 2, text: 'Diré yo a Jehová: Esperanza mía, y castillo mío; mi Dios, en quien confiaré.' },
      { v: 4, text: 'Con sus plumas te cubrirá, y debajo de sus alas estarás seguro; escudo y adarga es su verdad.' },
      { v: 11, text: 'Pues a sus ángeles mandará acerca de ti, que te guarden en todos tus caminos.' },
      { v: 15, text: 'Me invocará, y yo le responderé; con él estaré yo en la angustia; lo libraré y le glorificaré.' }
    ],
    '19-121': [
      { v: 1, text: 'Alzaré mis ojos a los montes; ¿de dónde vendrá mi socorro?' },
      { v: 2, text: 'Mi socorro viene de Jehová, que hizo los cielos y la tierra.' },
      { v: 3, text: 'No dará tu pie al resbaladero, ni se dormirá el que te guarda.' },
      { v: 4, text: 'He aquí, no se adormecerá ni dormirá el que guarda a Israel.' },
      { v: 5, text: 'Jehová es tu guardador; Jehová es tu sombra a tu mano derecha.' },
      { v: 6, text: 'El sol no te fatigará de día, ni la luna de noche.' },
      { v: 7, text: 'Jehová te guardará de todo mal; él guardará tu alma.' },
      { v: 8, text: 'Jehová guardará tu salida y tu entrada desde ahora y para siempre.' }
    ],
    '20-3': [
      { v: 1, text: 'Hijo mío, no te olvides de mi ley, y tu corazón guarde mis mandamientos;' },
      { v: 3, text: 'Nunca se aparten de ti la misericordia y la verdad; átalas a tu cuello, escríbelas en la tabla de tu corazón;' },
      { v: 4, text: 'y hallarás gracia y buena opinión ante los ojos de Dios y de los hombres.' },
      { v: 5, text: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia.' },
      { v: 6, text: 'Reconócelo en todos tus caminos, y él enderezará tus veredas.' }
    ],
    '23-41': [
      { v: 10, text: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.' },
      { v: 13, text: 'Porque yo Jehová soy tu Dios, quien te sostiene de tu mano derecha, y te dice: No temas, yo te ayudo.' }
    ],
    '24-29': [
      { v: 11, text: 'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.' },
      { v: 12, text: 'Entonces me invocaréis, y vendréis y oraréis a mí, y yo os oiré;' },
      { v: 13, text: 'y me buscaréis y me hallaréis, porque me buscaréis de todo vuestro corazón.' }
    ],
    '43-3': [
      { v: 16, text: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.' },
      { v: 17, text: 'Porque no envió Dios a su Hijo al mundo para condenar al mundo, sino para que el mundo sea salvo por él.' }
    ],
    '43-14': [
      { v: 1, text: 'No se turbe vuestro corazón; creéis en Dios, creed también en mí.' },
      { v: 6, text: 'Jesús le dijo: Yo soy el camino, y la verdad, y la vida; nadie viene al Padre, sino por mí.' },
      { v: 27, text: 'La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da. No se turbe vuestro corazón, ni tenga miedo.' }
    ],
    '45-8': [
      { v: 1, text: 'Ahora, pues, ninguna condenación hay para los que están en Cristo Jesús, los que no andan conforme a la carne, sino conforme al Espíritu.' },
      { v: 28, text: 'Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien, esto es, a los que conforme a su propósito son llamados.' },
      { v: 31, text: '¿Qué, pues, diremos a esto? Si Dios es por nosotros, ¿quién contra nosotros?' },
      { v: 37, text: 'Antes, en todas estas cosas somos más que vencedores por medio de aquel que nos amó.' },
      { v: 38, text: 'Por lo cual estoy seguro de que ni la muerte, ni la vida, ni ángeles, ni principados, ni potestades, ni lo presente, ni lo por venir,' },
      { v: 39, text: 'ni lo alto, ni lo profundo, ni ninguna otra cosa creada nos podrá separar del amor de Dios, que es en Cristo Jesús Señor nuestro.' }
    ],
    '46-13': [
      { v: 4, text: 'El amor es sufrido, es benigno; el amor no tiene envidia, el amor no es jactancioso, no se envanece;' },
      { v: 5, text: 'no hace nada indebido, no busca lo suyo, no se irrita, no guarda rencor;' },
      { v: 6, text: 'no se goza de la injusticia, mas se goza de la verdad.' },
      { v: 7, text: 'Todo lo sufre, todo lo cree, todo lo espera, todo lo soporta.' },
      { v: 8, text: 'El amor nunca deja de ser; pero las profecías se acabarán, y cesarán las lenguas, y la ciencia acabará.' },
      { v: 13, text: 'Y ahora permanecen la fe, la esperanza y el amor, estos tres; pero el mayor de ellos es el amor.' }
    ],
    '50-4': [
      { v: 4, text: 'Regocijaos en el Señor siempre. Otra vez digo: ¡Regocijaos!' },
      { v: 6, text: 'Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias.' },
      { v: 7, text: 'Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús.' },
      { v: 8, text: 'Por lo demás, hermanos, todo lo que es verdadero, todo lo honesto, todo lo justo, todo lo puro, todo lo amable, todo lo que es de buen nombre; si hay virtud alguna, si algo digno de alabanza, en esto pensad.' },
      { v: 13, text: 'Todo lo puedo en Cristo que me fortalece.' },
      { v: 19, text: 'Mi Dios, pues, suplirá todo lo que os falta conforme a sus riquezas en gloria en Cristo Jesús.' }
    ]
  };

  const DAILY_VERSES = [
    { bookId: 19, ch: 23, v: 1, ref: 'Salmos 23:1', text: 'Jehová es mi pastor; nada me faltará.' },
    { bookId: 20, ch: 3, v: 5, ref: 'Proverbios 3:5-6', text: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas.' },
    { bookId: 23, ch: 41, v: 10, ref: 'Isaías 41:10', text: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.' },
    { bookId: 24, ch: 29, v: 11, ref: 'Jeremías 29:11', text: 'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.' },
    { bookId: 50, ch: 4, v: 13, ref: 'Filipenses 4:13', text: 'Todo lo puedo en Cristo que me fortalece.' },
    { bookId: 50, ch: 4, v: 7, ref: 'Filipenses 4:7', text: 'Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús.' },
    { bookId: 45, ch: 8, v: 28, ref: 'Romanos 8:28', text: 'Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien, esto es, a los que conforme a su propósito son llamados.' },
    { bookId: 43, ch: 14, v: 27, ref: 'Juan 14:27', text: 'La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da. No se turbe vuestro corazón, ni tenga miedo.' },
    { bookId: 19, ch: 121, v: 1, ref: 'Salmos 121:1-2', text: 'Alzaré mis ojos a los montes; ¿de dónde vendrá mi socorro? Mi socorro viene de Jehová, que hizo los cielos y la tierra.' },
    { bookId: 46, ch: 13, v: 13, ref: '1 Corintios 13:13', text: 'Y ahora permanecen la fe, la esperanza y el amor, estos tres; pero el mayor de ellos es el amor.' },
    { bookId: 19, ch: 91, v: 1, ref: 'Salmos 91:1', text: 'El que habita al abrigo del Altísimo morará bajo la sombra del Omnipotente.' },
    { bookId: 43, ch: 3, v: 16, ref: 'Juan 3:16', text: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.' },
    { bookId: 6, ch: 1, v: 9, ref: 'Josué 1:9', text: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.' },
    { bookId: 19, ch: 1, v: 3, ref: 'Salmos 1:3', text: 'Será como árbol plantado junto a corrientes de aguas, Que da su fruto en su tiempo, Y su hoja no cae; Y todo lo que hace, prosperará.' },
    { bookId: 19, ch: 27, v: 1, ref: 'Salmos 27:1', text: 'Jehová es mi luz y mi salvación; ¿de quién temeré? Jehová es la fortaleza de mi vida; ¿de quién he de atemorizarme?' },
    { bookId: 19, ch: 34, v: 8, ref: 'Salmos 34:8', text: 'Gustad, y ved que es bueno Jehová; Dichoso el hombre que confía en él.' },
    { bookId: 19, ch: 37, v: 4, ref: 'Salmos 37:4', text: 'Deléitate asimismo en Jehová, Y él te concederá las peticiones de tu corazón.' },
    { bookId: 19, ch: 46, v: 1, ref: 'Salmos 46:1', text: 'Dios es nuestro amparo y fortaleza, Nuestro pronto auxilio en las tribulaciones.' },
    { bookId: 19, ch: 55, v: 22, ref: 'Salmos 55:22', text: 'Echa sobre Jehová tu carga, y él te sustentará; No dejará para siempre caído al justo.' },
    { bookId: 19, ch: 118, v: 24, ref: 'Salmos 118:24', text: 'Este es el día que hizo Jehová; Nos gozaremos y alegraremos en él.' },
    { bookId: 19, ch: 119, v: 105, ref: 'Salmos 119:105', text: 'Lámpara es a mis pies tu palabra, Y lumbrera a mi camino.' },
    { bookId: 19, ch: 139, v: 14, ref: 'Salmos 139:14', text: 'Te alabaré; porque formidables, maravillosas son tus obras; Estoy maravillado, Y mi alma lo sabe muy bien.' },
    { bookId: 20, ch: 4, v: 23, ref: 'Proverbios 4:23', text: 'Sobre toda cosa guardada, guarda tu corazón; Porque de él mana la vida.' },
    { bookId: 20, ch: 16, v: 3, ref: 'Proverbios 16:3', text: 'Encomienda a Jehová tus obras, Y tus pensamientos serán afirmados.' },
    { bookId: 20, ch: 31, v: 25, ref: 'Proverbios 31:25', text: 'Fuerza y honor son su vestidura; Y se ríe de lo por venir.' },
    { bookId: 23, ch: 40, v: 31, ref: 'Isaías 40:31', text: 'pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán.' },
    { bookId: 23, ch: 43, v: 2, ref: 'Isaías 43:2', text: 'Cuando pases por las aguas, yo estaré contigo; y si por los ríos, no te anegarán. Cuando pases por el fuego, no te quemarás, ni la llama arderá en ti.' },
    { bookId: 25, ch: 3, v: 22, ref: 'Lamentaciones 3:22-23', text: 'Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.' },
    { bookId: 33, ch: 7, v: 8, ref: 'Miqueas 7:8', text: 'Tú, enemiga mía, no te alegres de mí, porque aunque caí, me levantaré; aunque more en tinieblas, Jehová será mi luz.' },
    { bookId: 40, ch: 6, v: 33, ref: 'Mateo 6:33', text: 'Mas buscad primeramente el reino de Dios y su justicia, y todas estas cosas os serán añadidas.' },
    { bookId: 40, ch: 11, v: 28, ref: 'Mateo 11:28', text: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.' },
    { bookId: 43, ch: 8, v: 12, ref: 'Juan 8:12', text: 'Otra vez Jesús les habló, diciendo: Yo soy la luz del mundo; el que me sigue, no andará en tinieblas, sino que tendrá la luz de la vida.' },
    { bookId: 45, ch: 12, v: 12, ref: 'Romanos 12:12', text: 'gozosos en la esperanza; sufridos en la tribulación; constantes en la oración;' },
    { bookId: 45, ch: 15, v: 13, ref: 'Romanos 15:13', text: 'Y el Dios de esperanza os llene de todo gozo y paz en el creer, para que abundéis en esperanza por el poder del Espíritu Santo.' },
    { bookId: 47, ch: 5, v: 17, ref: '2 Corintios 5:17', text: 'De modo que si alguno está en Cristo, nueva criatura es; las cosas viejas pasaron; he aquí todas son hechas nuevas.' },
    { bookId: 49, ch: 2, v: 10, ref: 'Efesios 2:10', text: 'Porque somos hechura suya, creados en Cristo Jesús para buenas obras, las cuales Dios preparó de antemano para que anduviésemos en ellas.' },
    { bookId: 55, ch: 1, v: 7, ref: '2 Timoteo 1:7', text: 'Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.' },
    { bookId: 58, ch: 11, v: 1, ref: 'Hebreos 11:1', text: 'Es, pues, la fe la certeza de lo que se espera, la convicción de lo que no se ve.' },
    { bookId: 59, ch: 1, v: 5, ref: 'Santiago 1:5', text: 'Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente y sin reproche, y le será dada.' },
    { bookId: 60, ch: 5, v: 7, ref: '1 Pedro 5:7', text: 'echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.' },
    { bookId: 62, ch: 1, v: 9, ref: '1 Juan 1:9', text: 'Si confesamos nuestros pecados, él es fiel y justo para perdonar nuestros pecados, y limpiarnos de toda maldad.' },
    { bookId: 62, ch: 4, v: 19, ref: '1 Juan 4:19', text: 'Nosotros le amamos a él, porque él nos amó primero.' }
  ];

  // Concordancia temática rápida RVR1960
  const CONCORDANCE = {
    'Amor': [
      { bookId: 43, ch: 3, v: 16, ref: 'Juan 3:16', text: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito...' },
      { bookId: 46, ch: 13, v: 4, ref: '1 Corintios 13:4', text: 'El amor es sufrido, es benigno; el amor no tiene envidia...' },
      { bookId: 45, ch: 8, v: 39, ref: 'Romanos 8:39', text: 'Nada nos podrá separar del amor de Dios, que es en Cristo Jesús Señor nuestro.' }
    ],
    'Paz': [
      { bookId: 43, ch: 14, v: 27, ref: 'Juan 14:27', text: 'La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da...' },
      { bookId: 50, ch: 4, v: 7, ref: 'Filipenses 4:7', text: 'Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones...' },
      { bookId: 24, ch: 29, v: 11, ref: 'Jeremías 29:11', text: 'Pensamientos de paz, y no de mal, para daros el fin que esperáis.' }
    ],
    'Fortaleza': [
      { bookId: 50, ch: 4, v: 13, ref: 'Filipenses 4:13', text: 'Todo lo puedo en Cristo que me fortalece.' },
      { bookId: 23, ch: 41, v: 10, ref: 'Isaías 41:10', text: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo...' },
      { bookId: 19, ch: 23, v: 4, ref: 'Salmos 23:4', text: 'Aunque ande en valle de sombra de muerte, no temeré mal alguno...' }
    ],
    'Sabiduría': [
      { bookId: 20, ch: 3, v: 5, ref: 'Proverbios 3:5', text: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia.' },
      { bookId: 59, ch: 1, v: 5, ref: 'Santiago 1:5', text: 'Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente...' }
    ],
    'Oración': [
      { bookId: 50, ch: 4, v: 6, ref: 'Filipenses 4:6', text: 'Sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias.' },
      { bookId: 24, ch: 29, v: 12, ref: 'Jeremías 29:12', text: 'Entonces me invocaréis, y vendréis y oraréis a mí, y yo os oiré.' }
    ],
    'Protección': [
      { bookId: 19, ch: 91, v: 1, ref: 'Salmos 91:1', text: 'El que habita al abrigo del Altísimo morará bajo la sombra del Omnipotente.' },
      { bookId: 19, ch: 121, v: 7, ref: 'Salmos 121:7', text: 'Jehová te guardará de todo mal; él guardará tu alma.' }
    ],
    'Fe y Esperanza': [
      { bookId: 45, ch: 8, v: 28, ref: 'Romanos 8:28', text: 'Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien...' },
      { bookId: 58, ch: 11, v: 1, ref: 'Hebreos 11:1', text: 'Es, pues, la fe la certeza de lo que se espera, la convicción de lo que no se ve.' }
    ],
    'Alegría': [
      { bookId: 50, ch: 4, v: 4, ref: 'Filipenses 4:4', text: 'Regocijaos en el Señor siempre. Otra vez digo: ¡Regocijaos!' },
      { bookId: 19, ch: 1, v: 2, ref: 'Salmos 1:2', text: 'Sino que en la ley de Jehová está su delicia, y en su ley medita de día y de noche.' }
    ]
  };

  const PALETTES = [
    { id: 'rosa', label: 'Rosa Pétalo (Promesas)', hex: '#ffd6e7' },
    { id: 'lavanda', label: 'Lavanda (Oración)', hex: '#efe2ff' },
    { id: 'miel', label: 'Dorado Miel (Sabiduría)', hex: '#fff3c4' },
    { id: 'menta', label: 'Menta Suave (Paz)', hex: '#dcf7ea' },
    { id: 'durazno', label: 'Durazno (Fortaleza)', hex: '#ffe3d3' },
    { id: 'cielo', label: 'Celeste (Fe y Amor)', hex: '#dff2ff' }
  ];

  function getBook(bookId) {
    return BOOKS.find(b => b.id === Number(bookId)) || BOOKS[0];
  }

  function addDaysISO(baseISO, days) {
    const [y, m, d] = baseISO.split('-').map(Number);
    const dt = new Date(y, m - 1, d + days);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  function getDailyVerse(dateISO, offset = 0) {
    let h = 0;
    for (let i = 0; i < dateISO.length; i++) {
      h = (h * 31 + dateISO.charCodeAt(i)) >>> 0;
    }
    return DAILY_VERSES[(h + offset) % DAILY_VERSES.length];
  }

  return {
    BOOKS,
    OFFLINE_CHAPTERS,
    DAILY_VERSES,
    CONCORDANCE,
    PALETTES,
    getBook,
    addDaysISO,
    getDailyVerse
  };
})();
