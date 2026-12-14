/* ==========================================================================
   Notes Ale — Biblioteca Interna de Harry Potter (Los 7 Libros en la App)
   ========================================================================== */

const AleHPBooksData = [
  {
    id: 'hp1',
    number: 'Libro I',
    title: 'Harry Potter y la piedra filosofal',
    year: 1997,
    color: 'linear-gradient(155deg, #7f1d1d 0%, #b91c1c 55%, #d97706 100%)',
    emblem: '⚡',
    quote: '“No es bueno dejarse arrastrar por los sueños y olvidarse de vivir.”',
    synopsis: 'A sus once años, Harry descubre que es un mago, recibe su carta de Hogwarts y conoce a Ron Weasley y Hermione Granger mientras protege la Piedra Filosofal.',
    spells: ['Alohomora (abrir cerraduras)', 'Wingardium Leviosa (hacer levitar objetos)', 'Lumos (encender la varita)'],
    chapters: [
      { title: 'Cap. 1–4: El niño que vivió y las cartas de Hogwarts', text: 'Harry crece en Privet Drive bajo las escaleras hasta que cientos de cartas enviadas por lechuza irrumpen en casa de los Dursley. En una cabaña en medio del mar, Rubeus Hagrid le revela su verdadera historia: sus padres fueron magos y él sobrevivió al ataque de Lord Voldemort.' },
      { title: 'Cap. 5–7: El Callejón Diagon y el Sombrero Seleccionador', text: 'En el Callejón Diagon, Harry compra su varita de acebo y pluma de fénix en Ollivanders y conoce a Hedwig. En el Expreso de Hogwarts entabla amistad con Ron Weasley y Hermione Granger. Ya en el Gran Comedor, el Sombrero Seleccionador lo envía a Gryffindor.' },
      { title: 'Cap. 8–12: Clases de magia, Quidditch y el Espejo de Oesed', text: 'Entre pociones con Snape, vuelos en escoba y el rescate de Hermione frente a un trol en Halloween, el trío descubre al perro de tres cabezas Fluffy custodiando una trampilla. En Navidad, Harry recibe la Capa de Invisibilidad y contempla a su familia en el Espejo de Oesed.' },
      { title: 'Cap. 13–17: La cámara subterránea y la Piedra Filosofal', text: 'Sospechando que alguien intenta robar la Piedra Filosofal de Nicolas Flamel, Harry, Ron y Hermione superan el Lazo del Diablo, las llaves aladas, el ajedrez mágico gigante y el acertijo de las pociones. Harry enfrenta al profesor Quirrell y salva la piedra gracias a la protección del amor de su madre.' }
    ]
  },
  {
    id: 'hp2',
    number: 'Libro II',
    title: 'Harry Potter y la cámara secreta',
    year: 1998,
    color: 'linear-gradient(155deg, #14532d 0%, #15803d 55%, #84cc16 100%)',
    emblem: '🐍',
    quote: '“Son nuestras elecciones las que muestran lo que somos, mucho más que nuestras habilidades.”',
    synopsis: 'En su segundo año en Hogwarts, un antiguo diario encantado desata ataques misteriosos contra estudiantes y reabre la legendaria Cámara Secreta.',
    spells: ['Expelliarmus (desarmar al oponente)', 'Rictusempra (hechizo de cosquillas)', 'Obliviate (borrar memoria)'],
    chapters: [
      { title: 'Cap. 1–5: La advertencia de Dobby y La Madriguera', text: 'El elfo doméstico Dobby advierte a Harry que no regrese a Hogwarts. Tras ser rescatado por los gemelos Weasley y Ron en un coche volador, Harry pasa días felices en La Madriguera antes de iniciar el curso.' },
      { title: 'Cap. 6–11: Voces en las paredes y la Cámara Secreta', text: 'Una voz helada recorre los muros del castillo y los primeros alumnos aparecen petrificados junto a un mensaje pintado en la pared. En el club de duelo, Harry descubre con asombro que puede hablar pársel, el idioma de las serpientes.' },
      { title: 'Cap. 12–15: La Poción Multijugos y el diario de Tom Riddle', text: 'Hermione prepara Poción Multijugos para investigar a Draco Malfoy. Poco después, Harry encuentra un diario en blanco perteneciente a Tom Riddle que responde escribiendo y le muestra recuerdos de cincuenta años atrás.' },
      { title: 'Cap. 16–18: El Basilisco y la espada de Gryffindor', text: 'Cuando Ginny Weasley es secuestrada en la Cámara Secreta, Harry desciende bajo los baños de Myrtle la Llorona. Con la ayuda de Fawkes, el fénix de Dumbledore, saca la espada de Godric Gryffindor del Sombrero Seleccionador, vence al basilisco y destruye el diario.' }
    ]
  },
  {
    id: 'hp3',
    number: 'Libro III',
    title: 'Harry Potter y el prisionero de Azkaban',
    year: 1999,
    color: 'linear-gradient(155deg, #312e81 0%, #4338ca 55%, #38bdf8 100%)',
    emblem: '🦌',
    quote: '“Los que nos quieren nunca nos dejan del todo.”',
    synopsis: 'Sirius Black escapa de Azkaban mientras los dementores vigilan Hogwarts. Harry aprende a conjurar un Patronus y descubre la verdad sobre sus padres.',
    spells: ['Expecto Patronum (invocar Patronus)', 'Riddikulus (transformar un Boggart)', 'Lumos Maxima'],
    chapters: [
      { title: 'Cap. 1–5: El Autobús Noctámbulo y los Dementores', text: 'Tras huir de casa de los Dursley en el Autobús Noctámbulo, Harry conoce al nuevo profesor de Defensa Contra las Artes Oscuras, Remus Lupin, quien lo protege de los escalofriantes dementores en el tren.' },
      { title: 'Cap. 6–12: El Mapa del Merodeador y el Patronus', text: 'Fred y George regalan a Harry el Mapa del Merodeador, que muestra a cada persona dentro de Hogwarts. El profesor Lupin enseña a Harry el difícil encantamiento Expecto Patronum para enfrentar su mayor miedo: el miedo mismo.' },
      { title: 'Cap. 13–17: La Casa de los Gritos y la verdad', text: 'El trío sigue a Scabbers hasta la Casa de los Gritos y descubre que el supuesto traidor Sirius Black es en realidad el padrino inocente de Harry, mientras la rata de Ron ocultaba a Peter Pettigrew.' },
      { title: 'Cap. 18–22: El Giratiempo de Hermione', text: 'Usando el Giratiempo secreto de Hermione, ambos retroceden tres horas en el tiempo para salvar al hipogrifo Buckbeak y rescatar a Sirius. Junto al lago, Harry conjura un majestuoso Patronus en forma de ciervo.' }
    ]
  },
  {
    id: 'hp4',
    number: 'Libro IV',
    title: 'Harry Potter y el cáliz de fuego',
    year: 2000,
    color: 'linear-gradient(155deg, #7c2d12 0%, #c2410c 55%, #f59e0b 100%)',
    emblem: '🏆',
    quote: '“Llegará un momento en que tengamos que elegir entre lo que es fácil y lo que es correcto.”',
    synopsis: 'Hogwarts acoge el Torneo de los Tres Magos junto a Beauxbatons y Durmstrang. El Cáliz de Fuego selecciona inesperadamente a Harry como cuarto campeón.',
    spells: ['Accio (hechizo convocador)', 'Impedimenta (frenar al rival)', 'Priori Incantatem'],
    chapters: [
      { title: 'Cap. 1–12: Los Mundiales de Quidditch y el Cáliz', text: 'La Copa Mundial de Quidditch termina con la aparición de la Marca Tenebrosa en el cielo. Al volver a Hogwarts, se anuncia el Torneo de los Tres Magos y el Cáliz de Fuego arroja el nombre de Harry contra toda regla.' },
      { title: 'Cap. 13–23: La primera prueba y el Baile de Navidad', text: 'Con ayuda de Hagrid y Alastor Moody, Harry invoca su Saeta de Fuego con el hechizo Accio para superar al Colacuerno Húngaro y recuperar el huevo dorado. En invierno se celebra el inolvidable Baile de Navidad.' },
      { title: 'Cap. 24–28: El Lago Negro y el misterio del huevo', text: 'Siguiendo la pista de Cedric Diggory en el baño de prefectos, Harry descifra el canto de las sirenas y utiliza branquialgas para rescatar a Ron del fondo del Lago Negro en la segunda prueba.' },
      { title: 'Cap. 29–37: El laberinto y el regreso del Señor Tenebroso', text: 'Harry y Cedric llegan juntos a la Copa de los Tres Magos, que resulta ser un Traslador hacia un cementerio. Tras la trágica pérdida de Cedric y el renacimiento de Voldemort, Harry logra escapar gracias a la conexión de sus varitas gemelas.' }
    ]
  },
  {
    id: 'hp5',
    number: 'Libro V',
    title: 'Harry Potter y la Orden del Fénix',
    year: 2003,
    color: 'linear-gradient(155deg, #701a75 0%, #a21caf 55%, #f472b6 100%)',
    emblem: '🔥',
    quote: '“El mundo no se divide en gente buena y mortífagos; todos tenemos luz y oscuridad dentro.”',
    synopsis: 'Mientras el Ministerio niega el retorno de Voldemort, Harry funda el Ejército de Dumbledore para enseñar defensa real y descubre la profecía que une su destino.',
    spells: ['Protego (encantamiento escudo)', 'Desmaius / Stupefy (aturdir)', 'Reducto'],
    chapters: [
      { title: 'Cap. 1–11: Grimmauld Place y la audiencia', text: 'Tras defenderse de dementores en Little Whinging, Harry es llevado al cuartel secreto de la Orden del Fénix en el número 12 de Grimmauld Place y supera un juicio injusto en el Ministerio.' },
      { title: 'Cap. 12–21: Dolores Umbridge y el Ejército de Dumbledore', text: 'Umbridge prohíbe practicar hechizos defensivos en Hogwarts. Por iniciativa de Hermione, los estudiantes forman en secreto el Ejército de Dumbledore dentro de la Sala de los Menesteres.' },
      { title: 'Cap. 22–31: Oclumancia y la huida de los Weasley', text: 'Harry tiene visiones inquietantes y toma clases de Oclumancia con Snape mientras la tensión en el castillo crece hasta que Fred y George protagonizan una salida épica con fuegos artificiales.' },
      { title: 'Cap. 32–38: El Departamento de Misterios', text: 'Engañado por una visión falsa sobre Sirius, Harry viaja con el E.D. al Ministerio de Magia. En la batalla final, la Orden acude al rescate, Sirius cae tras el velo y Dumbledore revela a Harry el texto completo de la profecía.' }
    ]
  },
  {
    id: 'hp6',
    number: 'Libro VI',
    title: 'Harry Potter y el misterio del príncipe',
    year: 2005,
    color: 'linear-gradient(155deg, #115e59 0%, #0f766e 55%, #a7f3d0 100%)',
    emblem: '🧪',
    quote: '“La grandeza inspira envidia, la envidia engendra rencor y el rencor produce mentiras.”',
    synopsis: 'Dumbledore guía a Harry por el Pensadero para conocer el pasado de Voldemort y el secreto de los Horrocruxes, mientras un libro anotado por el Príncipe Mestizo ayuda en Pociones.',
    spells: ['Felix Felicis (poción de la suerte)', 'Sectumsempra', 'Aguamenti'],
    chapters: [
      { title: 'Cap. 1–10: El Príncipe Mestizo y el Pensadero', text: 'Horace Slughorn regresa a Hogwarts y Harry recibe un viejo libro de Pociones con anotaciones brillantes firmadas por el “Príncipe Mestizo”. Paralelamente, Dumbledore empieza a mostrarle recuerdos del joven Tom Riddle.' },
      { title: 'Cap. 11–20: Amor en Hogwarts y recuerdos clave', text: 'Entre partidos de Quidditch, romances y el uso de la poción Felix Felicis, Harry obtiene el recuerdo verdadero de Slughorn: Voldemort dividió su alma en siete partes mediante Horrocruxes.' },
      { title: 'Cap. 21–26: La cueva junto al mar', text: 'Harry y Dumbledore viajan a una cueva oculta para recuperar el guardapelo de Slytherin. Tras una prueba devastadora para el director, logran regresar a Hogsmeade con el objeto.' },
      { title: 'Cap. 27–30: La Torre de Astronomía', text: 'Los mortífagos se infiltran en Hogwarts. En lo alto de la torre, Dumbledore muere a manos de Severus Snape, quien se revela como el Príncipe Mestizo. Harry decide abandonar la escuela para buscar los Horrocruxes restantes.' }
    ]
  },
  {
    id: 'hp7',
    number: 'Libro VII',
    title: 'Harry Potter y las Reliquias de la Muerte',
    year: 2007,
    color: 'linear-gradient(155deg, #1e1b4b 0%, #581c87 55%, #e5be67 100%)',
    emblem: '⚯͛',
    quote: '“Las palabras son, en mi no tan humilde opinión, nuestra más inagotable fuente de magia.”',
    synopsis: 'Harry, Ron y Hermione emprenden la búsqueda de los Horrocruxes y descubren la leyenda de las Reliquias de la Muerte rumbo a la batalla definitiva en Hogwarts.',
    spells: ['Fianto Duri & Protego Maxima', 'Piertotum Locomotor', 'Expelliarmus'],
    chapters: [
      { title: 'Cap. 1–12: La boda y la fuga del Ministerio', text: 'Tras los testamentos de Dumbledore, los mortífagos interrumpen la boda de Bill y Fleur. El trío huye a Grimmauld Place y se infiltra en el Ministerio de Magia para recuperar el guardapelo real.' },
      { title: 'Cap. 13–22: El Valle de Godric y las Reliquias', text: 'En un invierno difícil, destruyen el guardapelo con la espada de Gryffindor y conocen el cuento de los Tres Hermanos sobre la Varita de Saúco, la Piedra de la Resurrección y la Capa de Invisibilidad.' },
      { title: 'Cap. 23–29: La Mansión Malfoy y Gringotts', text: 'Dobby rescata al grupo de la Mansión Malfoy sacrificando su vida. Más tarde entran en la cámara de Bellatrix en Gringotts sobre un dragón ciego para tomar la copa de Hufflepuff y regresan a Hogwarts.' },
      { title: 'Cap. 30–36 + Epílogo: La Batalla de Hogwarts', text: 'El castillo se defiende unido. Harry descubre los recuerdos de Snape, comprende que debe entregarse y sobrevive gracias a la lealtad de la Varita de Saúco. Diecinueve años después, todo está bien.' }
    ]
  }
];
