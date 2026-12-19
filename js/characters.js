/* ==========================================================================
   Notes Ale — Personajes Realistas de Harry Potter (Retratos, Cameos y Tutorial)
   ========================================================================== */

const AleCharacters = (() => {
  const DATA = {
    dashboard: {
      id: 'dashboard',
      name: 'Harry Potter',
      img: 'assets/characters/harry.jpg',
      tag: 'El Niño Que Vivió • Inicio',
      quote: '“¡Hola, {name}! Sé por experiencia que algunos días traen demasiadas cosas encima, pero tranquila: desde aquí tienes todo bajo control.”',
      tutorialTitle: '¡Hola, {name}! Soy Harry Potter ⚡',
      tutorialDesc: 'Pasa a la Sala Común. Yo me encargo de darte el resumen de tu día para que no tengas que enfrentar nada sin preparación.',
      tutorialBullets: [
        '📊 Tu mapa del día: de un vistazo ves cuántas tareas faltan, qué alarmas están activas, tus eventos de hoy y tus fotos.',
        '🌸 Versículo del Día (RVR 1960): como un buen Patronus para el corazón, cada día aparece una promesa nueva.',
        '📸 Recuerdo Mágico de Hoy: el espejo te muestra al azar una foto especial de las que hayas guardado.',
        '🎨 Si quieres cambiar entre Modo Claro y Oscuro, arriba tienes el botón; y si quieres ver cómo queda en celular, usa Vista Teléfono.'
      ],
      randomTips: [
        '¡Eh, {name}! Antes de salir corriendo, echa un vistazo rápido a tu Agenda en Inicio.',
        'No hace falta ser perfecto hoy; basta con dar un paso valiente y confiar en Dios.',
        'Cuando el día se ponga pesado, abre un momento el Versículo del Día o tus recuerdos en Inicio.'
      ]
    },
    diary: {
      id: 'diary',
      name: 'Hermione Granger',
      img: 'assets/characters/hermione.jpg',
      tag: 'Sabiduría y Pergaminos • Diario Personal',
      quote: '“¡De verdad, {name}, no sé cómo alguien pretende acordarse de todo sin anotarlo! Ordenar tus días en pergamino es simplemente brillantísimo.”',
      tutorialTitle: 'Tu Diario Personal — Hermione Granger ✒️',
      tutorialDesc: 'Por supuesto que te voy a ayudar a mantener esto impecable. Hasta con un Giratiempo hace falta anotar lo que pasa cada día.',
      tutorialBullets: [
        '📅 Archivo por fecha exacta: puedes volver a ayer, avanzar a mañana o ir a cualquier día que necesites consultar.',
        '😊 Registro emocional: anota cómo te sientes — Inspirada, Feliz, En paz o incluso Cansada; todo cuenta.',
        '✨ Gratitud del día: ¡esto es fundamental! Escribir algo por lo que agradeces cambia por completo la perspectiva.',
        '🔍 Buscador inteligente: escribe cualquier palabra o estado de ánimo y encontrarás ese día en segundos. ¡Es magia pura, bueno… casi!'
      ],
      randomTips: [
        '¡{name}! Cinco minutos escribiendo tu diario antes de dormir ordenan la mente muchísimo mejor.',
        'No dejes la línea de gratitud en blanco, ¿sí? Hasta un detalle pequeño merece ser recordado.',
        'Si buscas algo que pasó hace semanas, usa el buscador de la izquierda; ¡lo encuentra al instante!'
      ]
    },
    alarms: {
      id: 'alarms',
      name: 'Hedwig',
      img: 'assets/characters/hedwig.jpg',
      tag: 'Mensajera Leal • Recordatorios y Alarmas',
      quote: '“¡Uhu!” (Hedwig sacude sus plumas blancas con orgullo y sostiene el sobre en su pico: jamás ha llegado tarde a una entrega).',
      tutorialTitle: 'Recordatorios y Alarmas — Hedwig 🦉',
      tutorialDesc: '¡Uhu! No te preocupes por la hora: vigilo el reloj por ti y te entrego cada aviso con puntualidad británica.',
      tutorialBullets: [
        '⏰ Alarmas y lechuzas puntuales: elige la hora exacta, una fecha concreta o qué días de la semana repetir.',
        '🎵 Mis melodías: prueba nuestra celesta mágica (Melodía de Hedwig), Campanillas o Despertar Suave antes de guardar.',
        '🔔 Si pospones 5 minutos: te daré un suave picotazo en el hombro cinco minutos después para que no te duermas.',
        '📲 Activa "Avisos" arriba si quieres que el navegador también te muestre la carta cuando suene.'
      ],
      randomTips: [
        '¡Uhu! (Hedwig inclina la cabeza vigilando el reloj: revisa si tus alarmas de mañana están encendidas).',
        'Ni la lluvia ni el viento frenan un recado importante, {name}. ¡Programa ese recordatorio ahora!',
        'Un suave hoot para recordarte: descansa un momento, toma agua y estira los brazos.'
      ]
    },
    calendar: {
      id: 'calendar',
      name: 'Albus Dumbledore',
      img: 'assets/characters/dumbledore.jpg',
      tag: 'Guardián del Tiempo • Calendario',
      quote: '“¡Ah, {name}! Pasa, ¿gustas un caramelo de limón? Las fechas importantes son como recuerdos luminosos guardados en un Pensadero.”',
      tutorialTitle: 'El Calendario — Albus Dumbledore 🗓️',
      tutorialDesc: 'El tiempo es curioso, querida {name}. Solemos olvidar sus hilos salvo cuando los guardamos con cuidado y algo de previsión.',
      tutorialBullets: [
        '🗓️ El Pensadero mensual: toca cualquier día del calendario para contemplar o añadir tus compromisos.',
        '🎨 Luces de colores: distingue Cumpleaños, Escuela o Universidad, Hogar, Fe y Fechas Especiales.',
        '🔄 Memoria eterna: marca "Repetir cada año" en cumpleaños y aniversarios para no volver a perderte uno.',
        '⏳ Mirada al futuro: la lista lateral te susurra cuántos días faltan para cada gran momento.'
      ],
      randomTips: [
        'Un caramelo de limón y un calendario bien cuidado ahorran muchos sobresaltos, {name}.',
        'Los cumpleaños de quienes amamos merecen brillar cada año; recuerda marcar la casilla anual.',
        'Importa mucho más cómo elegimos vivir nuestros días que la prisa con la que pasan.'
      ]
    },
    tasks: {
      id: 'tasks',
      name: 'Minerva McGonagall',
      img: 'assets/characters/mcgonagall.jpg',
      tag: 'Orden y Disciplina • Tareas Diarias',
      quote: '“Siéntese derecha y preste atención, {name}. La buena magia —y el buen estudio— exigen orden y constancia. ¡Cinco puntos para Ravenclaw!”',
      tutorialTitle: 'Tareas Diarias — Profesora McGonagall 📜',
      tutorialDesc: 'Ya sea ordenar su habitación o preparar un examen difícil, aquí no toleraremos el caos. Organícese como corresponde.',
      tutorialBullets: [
        '🏡🎓 Clasificación estricta: separe sus deberes del Hogar, Escuela/Secundaria, Universidad y asuntos Personales.',
        '🚦 Materia y prioridad: anote la asignatura o detalle, la fecha límite y marque si es prioridad Alta, Media o Baja.',
        '🔄 Hábitos diarios: si es una tarea de todos los días en casa, marque "Repetir todos los días" y se reiniciará sola.',
        '📈 Medidor de progreso: observe cómo avanza su barra de cumplimiento. ¡Cada tarea terminada honra a Ravenclaw!'
      ],
      randomTips: [
        'Ejemplar, señorita {name}. Cada deber completado hoy le ahorrará apuros mañana.',
        'No deje sus trabajos de secundaria o universidad para la víspera; divídalos aquí en pasos claros.',
        'Ajustándose los anteojos: la disciplina diaria es la forma más elegante de cuidar su paz.'
      ]
    },
    gallery: {
      id: 'gallery',
      name: 'Luna Lovegood',
      img: 'assets/characters/luna.jpg',
      tag: 'Mirada Soñadora • Galería de Recuerdos',
      quote: '“Hola, {name}... Qué colores tan bonitos tienen tus recuerdos hoy. Me parece que los Nargles no se acercan cuando guardas tus fotos aquí.”',
      tutorialTitle: 'Galería de Recuerdos — Luna Lovegood 📸',
      tutorialDesc: 'Mis gafas Spectrespecs dicen que cada foto guarda un poco de luz. Las cosas que amamos siempre vuelven a nosotras, ¿sabes?',
      tutorialBullets: [
        '📱 Fotos reales del teléfono: se muestran directo sin subirlas una por una, organizadas por fecha como Google Fotos.',
        '📁 Carpetas y álbumes: filtra por Cámara, WhatsApp, Momentos, Personas, Familia o crea tus propios álbumes.',
        '⭐ Momentos Importantes: ponle una estrella a las fotos que más hacen sonreír a tu corazón.',
        '✨ Sorpresa diaria: cada mañana elegiré una foto al azar para recordarte lo bonito que ya has vivido.'
      ],
      randomTips: [
        'Creo que hoy es un buen día para mirar una foto vieja y sonreír sin motivo, {name}.',
        'Si etiquetas a las personas en tus fotos, luego podrás encontrarlas rapidísimo... aunque no tengas Spectrespecs.',
        'No importa si una foto es sencilla; si te dio alegría, merece su estrellita de ⭐ Importante.'
      ]
    },
    music: {
      id: 'music',
      name: 'Ron Weasley • Sala de Música',
      img: 'assets/characters/ron.jpg',
      tag: 'Música Local del Teléfono • Sin Subir Archivos',
      quote: '“¡Eh, {name}! Hasta la radio mágica suena mejor cuando pones tus propias canciones del teléfono mientras haces tareas o lees un rato.”',
      tutorialTitle: 'Reproductor de Música — Ron Weasley 🎵',
      tutorialDesc: 'Aquí puedes escuchar toda la música guardada en tu celular sin tener que subir ninguna canción.',
      tutorialBullets: [
        '🎧 Canciones del teléfono: muestra tus MP3 y audios directo desde el almacenamiento del dispositivo.',
        '🔀 Controles completos: reproduce, pausa, adelanta, activa modo Aleatorio, Repetir y marca tus ⭐ Favoritas.',
        '✨ Música mientras usas la app: puedes seguir navegando por tu Diario o la Biblia con la mini barra abajo.'
      ],
      randomTips: [
        '¡Pon una buena canción de tu teléfono en Música mientras escribes en tu diario o estudias, {name}!'
      ]
    },
    bible: {
      id: 'bible',
      name: 'Lily Potter • Edición Floral',
      img: 'assets/characters/lily.jpg',
      tag: 'Gracia, Fe y Flores • Biblia RVR 1960',
      quote: '“Querida {name}, qué paz encontrarte aquí entre rosas y lirios. El amor verdadero protege incluso cuando todo parece oscuro; guarda Su Palabra en tu corazón.”',
      tutorialTitle: 'Biblia RVR 1960 — Lily Potter 🌸',
      tutorialDesc: 'Un jardín tranquilo blanco y rosa dentro de tu mundo mágico, con toda la Escritura lista para acompañarte siempre.',
      tutorialBullets: [
        '📖 Los 66 libros completos sin conexión: desde Génesis hasta Apocalipsis, siempre disponibles para ti.',
        '🎨 Pinceles de colores: subraya tus versículos favoritos con 6 tonos suaves según lo que signifique para ti.',
        '📝 Notas versículo por versículo: toca cualquier cita y escribe tu oración o reflexión personal.',
        '🔍 Concordancia y filtros: busca por palabra, por color de subrayado o por tus propias notas en segundos.'
      ],
      randomTips: [
        'Querida {name}, nunca subestimes cuánto puede sostenerte un solo versículo en medio del día.',
        'Subraya tus promesas favoritas de rosa o lavanda para volver a ellas cada vez que necesites paz.',
        'Cuando no sepas qué leer, busca un tema en la Concordancia como Paz, Amor o Fortaleza.'
      ]
    },
    'hp-books': {
      id: 'hp-books',
      name: 'Ginny Weasley',
      img: 'assets/characters/ginny.jpg',
      tag: 'Biblioteca Encantada • Los 7 Libros',
      quote: '“¡Ey, {name}! Créeme, sé lo que es meterse de lleno en un libro... aunque estos 7 de aquí son infinitamente más seguros que cierto diario de segundo año.”',
      tutorialTitle: 'Biblioteca de Harry Potter — Ginny Weasley 📚',
      tutorialDesc: 'Con seis hermanos en casa aprendí que nunca sobra una buena historia. Aquí tienes la saga entera escrita dentro de la app.',
      tutorialBullets: [
        '📕 Portada e Índice: entra a cualquiera de los 7 tomos y salta directo al capítulo o página que prefieras.',
        '🔖 Marcador automático: no pierdas nunca tu página aunque cierres la app; siempre recuerda dónde quedaste.',
        '🌙 Modo Pergamino o Nocturno: cambia el tamaño de letra y lee cómodo incluso tapada bajo las sábanas.',
        '✒️ Tus propias notas: anota tus frases o escenas favoritas de cada libro sin preocuparte por diarios malditos.'
      ],
      randomTips: [
        '¡Oye, {name}! Si te apetece escapar un rato al Expreso de Hogwarts, tu marcador de página te está esperando.',
        'Todo es posible si tienes suficiente valor… y un buen libro abierto en el modo Nocturno.',
        'Si encuentras una frase genial en los libros, guárdala en "Mis Notas de este Libro" antes de olvidarla.'
      ]
    },
    ron: {
      id: 'ron',
      gotoSection: 'hp-books',
      name: 'Ron Weasley',
      img: 'assets/characters/ron.jpg',
      tag: 'El Mejor Amigo del Trío • Compañero Mágico',
      quote: '“¡Por las barbas de Merlín, {name}! Casi me dejan fuera del recorrido, y eso que siempre estoy aquí para apoyar a Harry y a Hermione.”',
      tutorialTitle: '¡Ey, {name}! Soy Ron Weasley ♟️',
      tutorialDesc: '¡Por fin llego! Si alguna vez te agobian los deberes o te cansas de estudiar, aquí estoy yo para recordarte que también hace falta reír y descansar.',
      tutorialBullets: [
        '🍫 Pausas necesarias: ¡nadie puede pensar bien con el estómago vacío! Tómate un respiro cuando termines tus tareas.',
        '♟️ Estrategia de ajedrez mágico: si tienes un examen difícil, ve paso a paso en Tareas y pon una alarma con Hedwig.',
        '📚 Tarde de cuentos: cuando quieras desconectar un rato, pásate por los Libros de Harry Potter o mira tus fotos en Galería.',
        '🦁🦅 ¡Aunque estés en Ravenclaw, cuentas con un amigo leal para todo el año!'
      ],
      randomTips: [
        '¡Por las barbas de Merlín, {name}! ¿Ya descansaste un poco hoy o sigues estudiando como Hermione?',
        'Si alguna tarea parece imposible, tómala como una partida de ajedrez mágico: una jugada a la vez.',
        'Oye… entre nosotros, las galletas de mamá ayudan más que cualquier poción cuando el día se complica.'
      ]
    },
    josue: {
      id: 'josue',
      name: 'Nota de Josué 🎂',
      img: 'assets/icons/icon-192.png',
      tag: 'Regalo de Cumpleaños • Alejandra y Yo',
      quote: '“Un recuerdo especial guardado con todo cariño para ti, {name}, con promesas de Dios y momentos inolvidables juntos.”',
      tutorialTitle: 'Sección Especial: Josué 💌',
      tutorialDesc: 'Aquí encontrarás una carta dedicada especialmente para ti y todas las fotos de Alejandra y Yo.',
      tutorialBullets: [
        '🎂 Carta personal de cumpleaños escrita con cariño.',
        '📖 Versículos dedicados en cursiva: Miqueas 7:8-10, 1 Juan 1:9 y Jeremías 29:11-14.',
        '📸 Galería completa con las 23 fotos de Alejandra y Yo listas para ver en grande.'
      ],
      randomTips: [
        '¡No olvides pasarte por la sección de Josué cuando quieras leer su nota y ver sus recuerdos!'
      ]
    }
  };

  const ORDERED_KEYS = ['dashboard', 'diary', 'alarms', 'calendar', 'tasks', 'gallery', 'bible', 'hp-books'];
  const CAMEO_KEYS = [...ORDERED_KEYS, 'ron'];
  const TUTORIAL_KEYS = [...ORDERED_KEYS, 'ron'];
  let lastCameoKey = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatName(text, userName) {
    return String(text || '').replace(/\{name\}/g, escapeHtml(userName || 'Ale'));
  }

  function renderBanner(sectionId, userName = 'Ale') {
    const ch = DATA[sectionId] || DATA.dashboard;
    const quote = formatName(ch.quote, userName);
    return `
      <div class="character-avatar-wrap">
        <img src="${ch.img}" alt="${escapeHtml(ch.name)}" class="character-portrait-img" />
      </div>
      <div class="character-info">
        <span class="character-tag">${ch.tag}</span>
        <h3 class="character-name">${ch.name}</h3>
        <p class="character-quote">${quote}</p>
      </div>
    `;
  }

  function pickRandomCompanion(excludeSectionId) {
    const pool = CAMEO_KEYS.filter(k => k !== excludeSectionId && k !== lastCameoKey);
    const chosenKey = pool[Math.floor(Math.random() * pool.length)] || 'ron';
    lastCameoKey = chosenKey;
    const ch = DATA[chosenKey];
    const tips = ch.randomTips || [ch.quote];
    const tip = tips[Math.floor(Math.random() * tips.length)];
    return { key: chosenKey, char: ch, tip };
  }

  function renderRandomCameo(excludeSectionId, userName = 'Ale') {
    const { key, char, tip } = pickRandomCompanion(excludeSectionId);
    const targetSec = char.gotoSection || key;
    return `
      <div class="cameo-card" data-cameo-section="${key}">
        <div class="cameo-avatar-ring">
          <img src="${char.img}" alt="${escapeHtml(char.name)}" class="cameo-img" />
        </div>
        <div class="cameo-body">
          <div class="cameo-header-row">
            <span class="cameo-badge">✨ Aparición Mágica</span>
            <strong class="cameo-name">${escapeHtml(char.name)}</strong>
          </div>
          <p class="cameo-tip">${formatName(tip, userName)}</p>
        </div>
        <div class="cameo-actions">
          <button type="button" class="btn-secondary cameo-goto" data-goto="${targetSec}" title="Ir a su sección">Visitar</button>
          <button type="button" class="btn-outline-magic cameo-shuffle" title="Ver otro personaje">🎲</button>
        </div>
      </div>
    `;
  }

  const SORTING_HAT_IMG = 'assets/characters/sorting_hat.jpg';

  const RAVENCLAW_CREST_SVG = `
    <svg viewBox="0 0 100 116" xmlns="http://www.w3.org/2000/svg" aria-label="Escudo de Ravenclaw">
      <defs>
        <linearGradient id="rcBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e4d9b"/>
          <stop offset="55%" stop-color="#102b63"/>
          <stop offset="100%" stop-color="#091a3f"/>
        </linearGradient>
        <linearGradient id="rcBronze" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e2b472"/>
          <stop offset="50%" stop-color="#b67d3b"/>
          <stop offset="100%" stop-color="#7c4f1e"/>
        </linearGradient>
      </defs>
      <!-- Marco del escudo -->
      <path d="M10 8 H90 V58 C90 86 50 108 50 108 C50 108 10 86 10 58 Z" fill="url(#rcBlue)" stroke="url(#rcBronze)" stroke-width="5"/>
      <!-- Borde interior -->
      <path d="M17 15 H83 V57 C83 79 50 98 50 98 C50 98 17 79 17 57 Z" fill="none" stroke="rgba(226,180,114,0.55)" stroke-width="1.5"/>
      <!-- Estrellas de sabiduría -->
      <circle cx="28" cy="26" r="1.8" fill="#e2b472"/>
      <circle cx="72" cy="26" r="1.8" fill="#e2b472"/>
      <circle cx="50" cy="21" r="2.2" fill="#fff3d6"/>
      <!-- Águila de Ravenclaw estilizada -->
      <path d="M50 30 L56 38 L74 34 L63 49 L70 61 L55 57 L50 73 L45 57 L30 61 L37 49 L26 34 L44 38 Z" fill="url(#rcBronze)" stroke="#fff3d6" stroke-width="1"/>
      <circle cx="50" cy="40" r="3" fill="#fff3d6"/>
      <!-- Cinta inferior -->
      <rect x="20" y="77" width="60" height="14" rx="4" fill="#0b1d45" stroke="url(#rcBronze)" stroke-width="1.8"/>
      <text x="50" y="87" text-anchor="middle" fill="#f7dba7" font-size="8.2" font-weight="700" font-family="Cinzel, Georgia, serif" letter-spacing="0.8">RAVENCLAW</text>
    </svg>
  `;

  return {
    DATA,
    ORDERED_KEYS,
    CAMEO_KEYS,
    TUTORIAL_KEYS,
    SORTING_HAT_IMG,
    RAVENCLAW_CREST_SVG,
    renderBanner,
    pickRandomCompanion,
    renderRandomCameo,
    formatName
  };
})();
