/* ==========================================================================
   Notes Ale — Persistencia (localStorage + IndexedDB para fotos/libros/Biblia)
   ========================================================================== */

const AleDB = (() => {
  const STORAGE_KEY = 'notes_ale_state_v1';
  const IDB_NAME = 'notes_ale_idb';
  const IDB_VERSION = 1;
  const AUDIO_IDB_NAME = 'notes_ale_audio_v1';

  let idbPromise = null;
  let audioIdbPromise = null;

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultState() {
    const today = todayISO();
    return {
      profile: {
        firstName: 'Ale',
        lastName: '',
        name: 'Ale',
        house: '',
        themeMode: 'dark',
        tutorialDone: false
      },
      diary: {
        [today]: {
          date: today,
          mood: '✨ Inspirada',
          title: 'Primer día en mi Diario Mágico',
          content: 'Hoy estreno Notes Ale para guardar mis pensamientos, organizar mis estudios, atesorar fotos especiales y leer mi Biblia cada día.',
          gratitude: 'Agradecida por un nuevo comienzo lleno de propósito.',
          updatedAt: new Date().toISOString()
        }
      },
      alarms: [
        {
          id: 'alm-sample-1',
          type: 'alarm',
          time: '07:00',
          date: today,
          title: 'Despertar mágico & Devocional',
          note: 'Leer el versículo del día y agradecer',
          days: [1, 2, 3, 4, 5],
          sound: 'hedwig',
          enabled: false,
          lastTriggered: ''
        },
        {
          id: 'rem-sample-1',
          type: 'reminder',
          time: '18:00',
          date: today,
          title: 'Revisar tareas de clase',
          note: 'Ordenar apuntes y mochila para mañana',
          days: [],
          sound: 'chime',
          enabled: true,
          lastTriggered: ''
        }
      ],
      events: [
        {
          id: 'evt-sample-1',
          date: today,
          title: 'Estreno de Notes Ale ✨',
          category: 'especial',
          repeatYearly: false,
          notes: 'Mi rincón personal organizado.'
        }
      ],
      tasks: [
        {
          id: 'tsk-1',
          title: 'Tender la cama y ordenar el escritorio',
          category: 'hogar',
          level: 'Hogar',
          dueDate: today,
          priority: 'media',
          dailyRepeat: true,
          done: false,
          lastDoneDate: ''
        },
        {
          id: 'tsk-2',
          title: 'Repasar apuntes de la semana',
          category: 'universidad',
          level: 'Universidad / Secundaria',
          dueDate: today,
          priority: 'alta',
          dailyRepeat: false,
          done: false,
          lastDoneDate: ''
        }
      ],
      galleryAlbums: ['Momentos', 'Personas', 'Familia', 'Amigas', 'Otros'],
      galleryMeta: {},  // key "photoId": { title, album, people, important } sin duplicar la foto del teléfono
      music: {
        favorites: [],
        shuffle: false,
        repeat: 'all'
      },
      bible: {
        highlights: {}, // key "bookId-chapter-verse": { color: 'rosa', bookId, chapter, verse, bookName, text, updatedAt }
        notes: {},      // key "bookId-chapter-verse": { text, bookId, chapter, verse, bookName, verseText, updatedAt }
        lastBook: 19,   // Salmos
        lastChapter: 23,
        dailyVerseNotif: {
          enabled: true,
          time: '08:00',
          lastSentDate: ''
        }
      },
      hpBooks: {
        progress: {},   // bookId: { readChapters: [1,2], notes: '', currentChapter: 0 }
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = defaultState();
        saveState(init);
        return init;
      }
      const parsed = JSON.parse(raw);
      const def = defaultState();
      const parsedBible = parsed.bible || {};
      return {
        ...def,
        ...parsed,
        profile: { ...def.profile, ...(parsed.profile || {}) },
        galleryMeta: { ...(parsed.galleryMeta || {}) },
        music: { ...def.music, ...(parsed.music || {}) },
        bible: {
          ...def.bible,
          ...parsedBible,
          dailyVerseNotif: {
            ...def.bible.dailyVerseNotif,
            ...(parsedBible.dailyVerseNotif || {})
          }
        },
        hpBooks: { ...def.hpBooks, ...(parsed.hpBooks || {}) }
      };
    } catch (e) {
      console.error('Error cargando estado:', e);
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Error guardando estado:', e);
    }
  }

  function openIDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        idbPromise = null;
        reject(new Error('IndexedDB timeout'));
      }, 2000);
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains('photos')) {
          db.createObjectStore('photos', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('bibleChapters')) {
          db.createObjectStore('bibleChapters', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('hpImportedBooks')) {
          db.createObjectStore('hpImportedBooks', { keyPath: 'bookId' });
        }
      };
      req.onblocked = () => {
        clearTimeout(timer);
        idbPromise = null;
        reject(new Error('IndexedDB bloqueado por otra pestaña'));
      };
      req.onsuccess = () => {
        clearTimeout(timer);
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          idbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        clearTimeout(timer);
        idbPromise = null;
        reject(req.error);
      };
    });
    return idbPromise;
  }

  function openAudioIDB() {
    if (audioIdbPromise) return audioIdbPromise;
    audioIdbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(AUDIO_IDB_NAME, 1);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains('customAudio')) {
          db.createObjectStore('customAudio', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          audioIdbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        audioIdbPromise = null;
        reject(req.error);
      };
    });
    return audioIdbPromise;
  }

  function getDBForStore(storeName) {
    return storeName === 'customAudio' ? openAudioIDB() : openIDB();
  }

  async function idbGetAll(storeName) {
    const db = await getDBForStore(storeName);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(storeName, key) {
    const db = await getDBForStore(storeName);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(storeName, item) {
    const db = await getDBForStore(storeName);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(item);
      req.onsuccess = () => resolve(item);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbDelete(storeName, key) {
    const db = await getDBForStore(storeName);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  return {
    todayISO,
    loadState,
    saveState,
    idbGetAll,
    idbGet,
    idbPut,
    idbDelete
  };
})();
