/* ==========================================================================
   Notes Ale — Módulo Biblia Reina Valera 1960 (Temática Flores: Blanco y Rosa)
   ========================================================================== */

const AleBible = (() => {
  let subTab = 'read'; // 'read' | 'search' | 'colors' | 'notes'
  let testamentFilter = 'ALL';
  let bookSearch = '';
  let selectedColorBrush = ''; // '' = abrir modal; 'rosa'..'cielo' = subrayado rápido
  let filterColor = 'ALL';
  let notesSearch = '';
  let wordSearch = '';
  let wordResults = [];
  let wordSearching = false;
  let dailyOffset = 0;

  const FLORAL_CORNER_SVG = `
    <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke="#ec407a" stroke-width="1.5">
        <path d="M110 10 C80 20, 60 40, 20 15" />
        <path d="M105 28 C85 45, 70 70, 95 105" />
      </g>
      <circle cx="90" cy="28" r="14" fill="#f8bbd0" />
      <circle cx="90" cy="28" r="8" fill="#f48fb1" />
      <circle cx="90" cy="28" r="3.5" fill="#fff" />
      <circle cx="62" cy="22" r="10" fill="#fce4ec" stroke="#f48fb1" />
      <circle cx="62" cy="22" r="4" fill="#ec407a" />
      <circle cx="98" cy="60" r="11" fill="#fce4ec" stroke="#f48fb1" />
      <circle cx="98" cy="60" r="4.5" fill="#f06292" />
      <ellipse cx="75" cy="45" rx="9" ry="4" transform="rotate(-35 75 45)" fill="#f8bbd0" />
      <ellipse cx="42" cy="18" rx="8" ry="3.5" transform="rotate(15 42 18)" fill="#f8bbd0" />
    </svg>
  `;

  function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = String(html || '');
    return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
  }

  async function loadChapterVerses(bookId, chapter) {
    const key = `${bookId}-${chapter}`;

    // 1. Biblia RVR 1960 completa alojada offline en la app
    if (window.AleBibleRVR60 && Array.isArray(window.AleBibleRVR60[key])) {
      const verses = window.AleBibleRVR60[key].map(([v, text]) => ({ v, text }));
      return { verses, source: 'bundled-rvr60' };
    }

    // 2. Revisar caché local IndexedDB
    const cached = await AleDB.idbGet('bibleChapters', key);
    if (cached && Array.isArray(cached.verses) && cached.verses.length > 0) {
      return { verses: cached.verses, source: 'offline-cache' };
    }

    // 3. Fallback a base offline reducida
    if (AleBibleData.OFFLINE_CHAPTERS[key]) {
      return { verses: AleBibleData.OFFLINE_CHAPTERS[key], source: 'offline-core' };
    }

    return { verses: [], source: 'unavailable' };
  }

  async function render(container, app) {
    const bibleState = app.state.bible;
    const bookId = bibleState.lastBook || 19;
    const chapter = bibleState.lastChapter || 23;
    const currentBook = AleBibleData.getBook(bookId);
    const daily = AleBibleData.getDailyVerse(AleDB.todayISO(), dailyOffset);

    const isLight = (app.state.profile && app.state.profile.themeMode) === 'light';
    const notifCfg = (bibleState.dailyVerseNotif) || { enabled: true, time: '08:00' };
    const notifLabel = notifCfg.enabled !== false ? `🔔 Aviso ${notifCfg.time || '08:00'}` : '🔕 Aviso OFF';

    container.innerHTML = `
      <!-- Versículo Aleatorio Diario Floral -->
      <div class="bible-floral-hero">
        <div class="floral-corner-svg floral-corner-tr">${FLORAL_CORNER_SVG}</div>
        <div class="floral-corner-svg floral-corner-bl">${FLORAL_CORNER_SVG}</div>
        <div style="position:relative; z-index:1;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <span class="character-tag" style="margin:0;">🌸 Versículo Diario • Reina Valera 1960</span>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn-secondary" id="bib-theme-toggle">${isLight ? '🌙 Modo Oscuro' : '☀️ Modo Claro'}</button>
              <button class="btn-secondary" id="bib-notif-cfg">${notifLabel}</button>
              <button class="btn-secondary" id="bib-another-daily">🌷 Otro versículo</button>
              <button class="btn-primary" id="bib-go-daily">Leer capítulo</button>
            </div>
          </div>
          <p class="bible-daily-verse-text">“${app.escapeHtml(daily.text)}”</p>
          <span class="bible-ref-accent">— ${app.escapeHtml(daily.ref)}</span>
        </div>
      </div>

      <!-- Navegación interna de la Biblia -->
      <div class="pill-tabs">
        <button class="pill-tab ${subTab === 'read' ? 'active' : ''}" data-btab="read">📖 Leer Biblia</button>
        <button class="pill-tab ${subTab === 'search' ? 'active' : ''}" data-btab="search">🔍 Palabra &amp; Concordancia</button>
        <button class="pill-tab ${subTab === 'colors' ? 'active' : ''}" data-btab="colors">🎨 Buscar por Colores</button>
        <button class="pill-tab ${subTab === 'notes' ? 'active' : ''}" data-btab="notes">📝 Buscar por Notas</button>
      </div>

      <div id="bible-subview"></div>
    `;

    container.querySelector('#bib-theme-toggle').addEventListener('click', () => {
      app.toggleThemeMode();
    });
    container.querySelector('#bib-notif-cfg').addEventListener('click', () => {
      const cfg = bibleState.dailyVerseNotif || { enabled: true, time: '08:00', lastSentDate: '' };
      app.openModal(`
        <h3 class="card-title" style="margin-bottom:8px;">🔔 Versículo Diario en Notificaciones</h3>
        <p class="muted" style="font-size:0.86rem; margin-bottom:14px;">
          Recibe cada día un versículo aleatorio de la Biblia Reina Valera 1960 en tu teléfono, aunque Notes Ale esté cerrada o en segundo plano.
        </p>
        <form id="bib-notif-form">
          <div class="form-group" style="display:flex; align-items:center; gap:10px;">
            <input type="checkbox" id="bib-notif-enabled" ${cfg.enabled !== false ? 'checked' : ''} style="width:18px; height:18px;" />
            <label for="bib-notif-enabled" style="font-weight:700; cursor:pointer;">Activar notificación diaria automática</label>
          </div>
          <div class="form-group">
            <label class="form-label" for="bib-notif-time">Hora del aviso diario</label>
            <input type="time" id="bib-notif-time" class="input" value="${cfg.time || '08:00'}" required />
          </div>
          <div class="modal-actions" style="flex-wrap:wrap; justify-content:space-between;">
            <button type="button" class="btn-outline-magic" id="bib-notif-test">🔔 Probar aviso ahora</button>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn-secondary" id="bib-notif-cancel">Cancelar</button>
              <button type="submit" class="btn-primary">Guardar</button>
            </div>
          </div>
        </form>
      `);
      document.getElementById('bib-notif-cancel').onclick = app.closeModal;
      document.getElementById('bib-notif-test').onclick = async () => {
        await AleNotifications.requestPermission();
        const sent = await AleNotifications.showDailyVerseNow(AleDB.todayISO(), dailyOffset);
        if (sent) {
          app.toast('🌸 ¡Notificación del versículo enviada!');
        } else {
          app.toast(`🌸 ${daily.ref}: “${daily.text.slice(0, 70)}...”`);
        }
      };
      document.getElementById('bib-notif-form').onsubmit = async (e) => {
        e.preventDefault();
        const enabled = document.getElementById('bib-notif-enabled').checked;
        const time = document.getElementById('bib-notif-time').value || '08:00';
        bibleState.dailyVerseNotif = {
          ...(bibleState.dailyVerseNotif || {}),
          enabled,
          time
        };
        app.persist();
        if (enabled) {
          await AleNotifications.requestPermission();
        }
        await AleNotifications.syncAllSchedules(app.state);
        app.closeModal();
        app.toast(enabled ? `🔔 Versículo diario programado a las ${time}` : '🔕 Aviso diario desactivado');
        render(container, app);
      };
    });
    container.querySelector('#bib-another-daily').addEventListener('click', () => {
      dailyOffset++;
      render(container, app);
    });
    container.querySelector('#bib-go-daily').addEventListener('click', () => {
      bibleState.lastBook = daily.bookId;
      bibleState.lastChapter = daily.ch;
      subTab = 'read';
      app.persist();
      render(container, app);
    });
    container.querySelectorAll('[data-btab]').forEach(btn => {
      btn.addEventListener('click', () => {
        subTab = btn.dataset.btab;
        render(container, app);
      });
    });

    const subEl = container.querySelector('#bible-subview');
    if (subTab === 'read') {
      await renderReader(subEl, container, app, currentBook, chapter);
    } else if (subTab === 'search') {
      renderSearchConcordance(subEl, container, app);
    } else if (subTab === 'colors') {
      renderColorsSearch(subEl, container, app);
    } else {
      renderNotesSearch(subEl, container, app);
    }
  }

  async function renderReader(subEl, rootContainer, app, currentBook, chapter) {
    const bibleState = app.state.bible;
    const filteredBooks = AleBibleData.BOOKS.filter(b => {
      if (testamentFilter !== 'ALL' && b.t !== testamentFilter) return false;
      if (bookSearch.trim() && !b.name.toLowerCase().includes(bookSearch.toLowerCase())) return false;
      return true;
    });
    const isNarrow = window.innerWidth <= 960;

    subEl.innerHTML = `
      <div class="bible-layout">
        <!-- Selector de Libros y Capítulos (desplegable en móvil para llegar directo a los versículos) -->
        <details class="card" ${isNarrow ? '' : 'open'}>
          <summary class="card-title" style="cursor:pointer; list-style:none; justify-content:space-between;">
            <span>🌺 Explorar 66 Libros y Capítulos</span>
            <span style="font-size:0.82rem;">(${currentBook.name} ${chapter}) ▾</span>
          </summary>
          <div style="margin-top:12px;">
            <div class="pill-tabs" style="margin-bottom:10px;">
              <button class="pill-tab ${testamentFilter === 'ALL' ? 'active' : ''}" data-tf="ALL">Todos</button>
              <button class="pill-tab ${testamentFilter === 'AT' ? 'active' : ''}" data-tf="AT">A.T.</button>
              <button class="pill-tab ${testamentFilter === 'NT' ? 'active' : ''}" data-tf="NT">N.T.</button>
            </div>
            <div class="form-group">
              <input type="search" id="bib-book-filter" class="input" placeholder="Filtrar libro..." value="${app.escapeHtml(bookSearch)}" />
            </div>
            <div class="bible-book-list">
              ${filteredBooks.map(b => `
                <button class="bible-book-btn ${b.id === currentBook.id ? 'active' : ''}" data-bid="${b.id}">
                  <span>${b.name}</span>
                  <span style="font-size:0.75rem; opacity:0.8;">${b.ch} cap.</span>
                </button>
              `).join('')}
            </div>

            <h4 class="card-title" style="margin-top:16px; margin-bottom:6px; font-size:0.95rem;">Capítulos de ${currentBook.name}</h4>
            <div class="chapter-grid">
              ${Array.from({ length: currentBook.ch }, (_, i) => i + 1).map(c => `
                <button class="chapter-btn ${c === chapter ? 'active' : ''}" data-ch="${c}">${c}</button>
              `).join('')}
            </div>
          </div>
        </details>

        <!-- Lector de Capítulo con Selector Rápido, Subrayado y Notas -->
        <div class="bible-chapter-reader">
          <div class="bible-quick-pick">
            <select id="bib-quick-book" class="select" aria-label="Elegir libro de la Biblia">
              ${AleBibleData.BOOKS.map(b => `<option value="${b.id}" ${b.id === currentBook.id ? 'selected' : ''}>${b.name}</option>`).join('')}
            </select>
            <select id="bib-quick-ch" class="select" aria-label="Elegir capítulo">
              ${Array.from({ length: currentBook.ch }, (_, i) => i + 1).map(c => `<option value="${c}" ${c === chapter ? 'selected' : ''}>Cap. ${c}</option>`).join('')}
            </select>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
            <div>
              <h3 class="card-title" style="font-size:1.3rem;">🌸 ${currentBook.name} ${chapter} <span class="bible-ref-accent" style="font-size:0.8rem;">(RVR 1960)</span></h3>
              <p class="muted" style="font-size:0.82rem;">Toca cualquier versículo para subrayar o escribir una nota personal.</p>
            </div>
            <div style="display:flex; gap:6px;">
              <button class="btn-secondary" id="bib-prev-ch" ${chapter <= 1 ? 'disabled' : ''}>◀ Cap.</button>
              <button class="btn-secondary" id="bib-next-ch" ${chapter >= currentBook.ch ? 'disabled' : ''}>Cap. ▶</button>
            </div>
          </div>

          <!-- Paleta rápida de subrayado -->
          <div class="bible-palette-box">
            <div class="bible-palette-label">🎨 Pincel rápido (o elige "Nota / Detalle" al tocar un versículo):</div>
            <div style="display:flex; flex-wrap:wrap; gap:8px;">
              <button class="palette-swatch swatch-neutral ${selectedColorBrush === '' ? 'selected' : ''}" data-brush="">📝 Nota / Opciones</button>
              ${AleBibleData.PALETTES.map(p => `
                <button class="palette-swatch ${selectedColorBrush === p.id ? 'selected' : ''}" data-brush="${p.id}" style="background:${p.hex};">
                  <span class="swatch-dot" style="background:${p.hex};"></span>
                  ${p.label.split(' ')[0]}
                </button>
              `).join('')}
            </div>
          </div>

          <div id="bib-verses-wrap">
            <p class="muted">Cargando capítulo...</p>
          </div>
        </div>
      </div>
    `;

    subEl.querySelector('#bib-quick-book').addEventListener('change', (e) => {
      bibleState.lastBook = Number(e.target.value);
      bibleState.lastChapter = 1;
      app.persist();
      render(rootContainer, app);
    });

    subEl.querySelector('#bib-quick-ch').addEventListener('change', (e) => {
      bibleState.lastChapter = Number(e.target.value);
      app.persist();
      render(rootContainer, app);
    });

    subEl.querySelectorAll('[data-tf]').forEach(btn => {
      btn.addEventListener('click', () => {
        testamentFilter = btn.dataset.tf;
        renderReader(subEl, rootContainer, app, currentBook, chapter);
      });
    });

    subEl.querySelector('#bib-book-filter').addEventListener('input', (e) => {
      bookSearch = e.target.value;
      renderReader(subEl, rootContainer, app, currentBook, chapter);
      const inp = subEl.querySelector('#bib-book-filter');
      inp.focus();
      inp.setSelectionRange(bookSearch.length, bookSearch.length);
    });

    subEl.querySelectorAll('.bible-book-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        bibleState.lastBook = Number(btn.dataset.bid);
        bibleState.lastChapter = 1;
        app.persist();
        render(rootContainer, app);
      });
    });

    subEl.querySelectorAll('.chapter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        bibleState.lastChapter = Number(btn.dataset.ch);
        app.persist();
        render(rootContainer, app);
      });
    });

    subEl.querySelector('#bib-prev-ch').addEventListener('click', () => {
      if (chapter > 1) {
        bibleState.lastChapter = chapter - 1;
        app.persist();
        render(rootContainer, app);
      }
    });

    subEl.querySelector('#bib-next-ch').addEventListener('click', () => {
      if (chapter < currentBook.ch) {
        bibleState.lastChapter = chapter + 1;
        app.persist();
        render(rootContainer, app);
      }
    });

    subEl.querySelectorAll('[data-brush]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedColorBrush = btn.dataset.brush;
        subEl.querySelectorAll('[data-brush]').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // Cargar versículos del capítulo
    const versesWrap = subEl.querySelector('#bib-verses-wrap');
    const result = await loadChapterVerses(currentBook.id, chapter);
    if (result.verses.length === 0) {
      versesWrap.innerHTML = `
        <div style="padding:18px; background:#fff5f8; border-radius:14px; border:1px dashed #ec407a;">
          <p style="font-weight:700; color:#ad1457; margin-bottom:6px;">No se pudo descargar ${currentBook.name} ${chapter} sin conexión.</p>
          <p class="muted">Conéctate a internet para cargar cualquier capítulo de los 66 libros de la RVR 1960 (una vez abierto, queda guardado offline en tu dispositivo).</p>
        </div>
      `;
      return;
    }

    const renderVersesList = () => {
      versesWrap.innerHTML = result.verses.map(vObj => {
        const key = `${currentBook.id}-${chapter}-${vObj.v}`;
        const hl = bibleState.highlights[key];
        const note = bibleState.notes[key];
        const hlClass = hl ? `hl-${hl.color}` : '';
        return `
          <div class="verse-row ${hlClass}" data-v="${vObj.v}">
            <span class="verse-num">${vObj.v}</span>
            <div class="verse-body">
              <span>${app.escapeHtml(vObj.text)}</span>
              ${note ? `<div class="verse-note-preview">📝 <strong>Mi nota:</strong> ${app.escapeHtml(note.text)}</div>` : ''}
            </div>
            <div class="verse-badges">
              ${hl ? '<span title="Subrayado">🎨</span>' : ''}
              ${note ? '<span title="Tiene nota">📝</span>' : ''}
            </div>
          </div>
        `;
      }).join('');

      versesWrap.querySelectorAll('.verse-row').forEach(row => {
        row.addEventListener('click', () => {
          const vNum = Number(row.dataset.v);
          const vObj = result.verses.find(x => x.v === vNum);
          if (!vObj) return;
          const key = `${currentBook.id}-${chapter}-${vNum}`;

          if (selectedColorBrush) {
            const existing = bibleState.highlights[key];
            if (existing && existing.color === selectedColorBrush) {
              delete bibleState.highlights[key];
            } else {
              bibleState.highlights[key] = {
                color: selectedColorBrush,
                bookId: currentBook.id,
                bookName: currentBook.name,
                chapter,
                verse: vNum,
                text: vObj.text,
                updatedAt: new Date().toISOString()
              };
            }
            app.persist();
            renderVersesList();
          } else {
            openVerseModal(currentBook, chapter, vObj, app, () => renderVersesList());
          }
        });
      });
    };

    renderVersesList();
  }

  function openVerseModal(book, chapter, vObj, app, onDone) {
    const bibleState = app.state.bible;
    const key = `${book.id}-${chapter}-${vObj.v}`;
    const existingHl = bibleState.highlights[key];
    const existingNote = bibleState.notes[key];
    let chosenColor = existingHl ? existingHl.color : '';

    app.openModal(`
      <h3 class="card-title" style="margin-bottom:10px;">🌸 ${book.name} ${chapter}:${vObj.v}</h3>
      <p class="bible-modal-verse">
        “${app.escapeHtml(vObj.text)}”
      </p>

      <div class="form-group">
        <label class="form-label bible-ref-accent">🎨 Subrayar con color</label>
        <div style="display:flex; flex-wrap:wrap; gap:8px;" id="vm-palettes">
          <button type="button" class="palette-swatch swatch-neutral ${chosenColor === '' ? 'selected' : ''}" data-col="">Sin color</button>
          ${AleBibleData.PALETTES.map(p => `
            <button type="button" class="palette-swatch ${chosenColor === p.id ? 'selected' : ''}" data-col="${p.id}" style="background:${p.hex};">
              ${p.label}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label bible-ref-accent">📝 Nota personal para este versículo</label>
        <textarea id="vm-note-text" class="textarea" rows="4" placeholder="Escribe qué te habló Dios en este versículo...">${app.escapeHtml(existingNote ? existingNote.text : '')}</textarea>
      </div>

      <div class="modal-actions">
        <button class="btn-secondary" id="vm-cancel">Cerrar</button>
        <button class="btn-primary" id="vm-save">Guardar</button>
      </div>
    `);

    document.querySelectorAll('#vm-palettes [data-col]').forEach(btn => {
      btn.addEventListener('click', () => {
        chosenColor = btn.dataset.col;
        document.querySelectorAll('#vm-palettes [data-col]').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    document.getElementById('vm-cancel').onclick = app.closeModal;
    document.getElementById('vm-save').onclick = () => {
      if (chosenColor) {
        bibleState.highlights[key] = {
          color: chosenColor,
          bookId: book.id,
          bookName: book.name,
          chapter,
          verse: vObj.v,
          text: vObj.text,
          updatedAt: new Date().toISOString()
        };
      } else {
        delete bibleState.highlights[key];
      }

      const noteTxt = document.getElementById('vm-note-text').value.trim();
      if (noteTxt) {
        bibleState.notes[key] = {
          text: noteTxt,
          bookId: book.id,
          bookName: book.name,
          chapter,
          verse: vObj.v,
          verseText: vObj.text,
          updatedAt: new Date().toISOString()
        };
      } else {
        delete bibleState.notes[key];
      }

      app.persist();
      app.closeModal();
      app.toast('🌸 Versículo actualizado');
      onDone();
    };
  }

  function normText(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  async function runWordSearch(query) {
    const q = normText(query.trim());
    if (!q) return [];
    const results = [];
    const MAX_RESULTS = 80;

    if (window.AleBibleRVR60) {
      for (const book of AleBibleData.BOOKS) {
        for (let ch = 1; ch <= book.ch; ch++) {
          const arr = window.AleBibleRVR60[`${book.id}-${ch}`];
          if (!arr) continue;
          for (const [v, text] of arr) {
            if (normText(text).includes(q)) {
              results.push({
                bookId: book.id,
                ch,
                v,
                ref: `${book.name} ${ch}:${v}`,
                text
              });
              if (results.length >= MAX_RESULTS) return results;
            }
          }
        }
      }
      return results;
    }

    // Fallback si no cargara el archivo completo
    Object.entries(AleBibleData.OFFLINE_CHAPTERS).forEach(([k, verses]) => {
      const [bookId, ch] = k.split('-').map(Number);
      const book = AleBibleData.getBook(bookId);
      verses.forEach(v => {
        if (normText(v.text).includes(q)) {
          results.push({ bookId, ch, v: v.v, ref: `${book.name} ${ch}:${v.v}`, text: v.text });
        }
      });
    });

    return results;
  }

  function renderSearchConcordance(subEl, rootContainer, app) {
    const topics = Object.keys(AleBibleData.CONCORDANCE);
    subEl.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">🔍 Buscar por Palabra en RVR 1960</h3>
          <form id="bib-word-form" style="display:flex; gap:8px; margin-bottom:14px;">
            <input type="search" id="bib-word-input" class="input" placeholder="Ej. amor, pastor, paz, fortaleza..." value="${app.escapeHtml(wordSearch)}" />
            <button type="submit" class="btn-primary">Buscar</button>
          </form>

          <div id="bib-word-results">
            ${wordSearching ? '<p class="muted">Buscando versículos...</p>' :
              wordResults.length === 0
                ? `<p class="muted">${wordSearch ? 'No se encontraron versículos con esa palabra.' : 'Escribe una palabra clave para buscar en toda la Biblia.'}</p>`
                : wordResults.map(r => `
                  <div class="bible-result-card bib-jump-ref" data-b="${r.bookId}" data-c="${r.ch}">
                    <span class="bible-ref-accent">${app.escapeHtml(r.ref)}</span>
                    <p style="font-family:var(--font-serif); font-size:1.05rem; margin-top:3px;">${app.escapeHtml(r.text)}</p>
                  </div>
                `).join('')}
          </div>
        </div>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">🌷 Concordancia Temática</h3>
          <p class="muted" style="margin-bottom:12px;">Toca un tema para ver versículos clave o buscarlo al instante:</p>
          <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px;">
            ${topics.map(t => `<button class="concordance-chip" data-topic="${t}">${t}</button>`).join('')}
          </div>
          <div id="bib-concordance-list">
            ${topics.slice(0, 3).map(t => `
              <div style="margin-bottom:14px;">
                <span class="bible-ref-accent">🌸 ${t}</span>
                ${AleBibleData.CONCORDANCE[t].map(item => `
                  <div class="bible-concordance-item bib-jump-ref" data-b="${item.bookId}" data-c="${item.ch}">
                    <span class="bible-ref-accent" style="font-size:0.86rem;">${item.ref}</span>
                    <div style="font-family:var(--font-serif); font-size:1rem;">${app.escapeHtml(item.text)}</div>
                  </div>
                `).join('')}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    subEl.querySelector('#bib-word-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      wordSearch = subEl.querySelector('#bib-word-input').value;
      if (!wordSearch.trim()) return;
      wordSearching = true;
      renderSearchConcordance(subEl, rootContainer, app);
      wordResults = await runWordSearch(wordSearch);
      wordSearching = false;
      renderSearchConcordance(subEl, rootContainer, app);
    });

    subEl.querySelectorAll('[data-topic]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.topic;
        const list = AleBibleData.CONCORDANCE[t] || [];
        const box = subEl.querySelector('#bib-concordance-list');
        box.innerHTML = `
          <span class="bible-ref-accent">🌸 Tema: ${t}</span>
          ${list.map(item => `
            <div class="bible-concordance-item bib-jump-ref" data-b="${item.bookId}" data-c="${item.ch}">
              <span class="bible-ref-accent">${item.ref}</span>
              <div style="font-family:var(--font-serif); font-size:1.05rem;">${app.escapeHtml(item.text)}</div>
            </div>
          `).join('')}
        `;
        attachJumpHandlers(box, rootContainer, app);
      });
    });

    attachJumpHandlers(subEl, rootContainer, app);
  }

  function renderColorsSearch(subEl, rootContainer, app) {
    const highlights = Object.entries(app.state.bible.highlights || {});
    const filtered = highlights.filter(([, h]) => filterColor === 'ALL' || h.color === filterColor);

    subEl.innerHTML = `
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;">
          <h3 class="card-title">🎨 Versículos Subrayados por Color (${filtered.length})</h3>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px;">
          <button class="palette-swatch swatch-neutral ${filterColor === 'ALL' ? 'selected' : ''}" data-fcol="ALL">Todos (${highlights.length})</button>
          ${AleBibleData.PALETTES.map(p => `
            <button class="palette-swatch ${filterColor === p.id ? 'selected' : ''}" data-fcol="${p.id}" style="background:${p.hex};">${p.label}</button>
          `).join('')}
        </div>

        ${filtered.length === 0 ? '<p class="muted">No hay versículos subrayados con este color todavía.</p>' : filtered.map(([key, h]) => `
          <div class="verse-row hl-${h.color}" style="justify-content:space-between; align-items:center;">
            <div class="bib-jump-ref" data-b="${h.bookId}" data-c="${h.chapter}" style="flex:1;">
              <span class="bible-ref-accent">${app.escapeHtml(h.bookName)} ${h.chapter}:${h.verse}</span>
              <p style="font-family:var(--font-serif); font-size:1.08rem; margin-top:3px;">${app.escapeHtml(h.text)}</p>
            </div>
            <button class="btn-danger-sm bib-del-hl" data-key="${key}">Quitar</button>
          </div>
        `).join('')}
      </div>
    `;

    subEl.querySelectorAll('[data-fcol]').forEach(btn => {
      btn.addEventListener('click', () => {
        filterColor = btn.dataset.fcol;
        renderColorsSearch(subEl, rootContainer, app);
      });
    });

    subEl.querySelectorAll('.bib-del-hl').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        delete app.state.bible.highlights[btn.dataset.key];
        app.persist();
        renderColorsSearch(subEl, rootContainer, app);
      });
    });

    attachJumpHandlers(subEl, rootContainer, app);
  }

  function renderNotesSearch(subEl, rootContainer, app) {
    const notes = Object.entries(app.state.bible.notes || {});
    const filtered = notes.filter(([, n]) => {
      if (!notesSearch.trim()) return true;
      const q = notesSearch.toLowerCase();
      return (
        (n.text || '').toLowerCase().includes(q) ||
        (n.bookName || '').toLowerCase().includes(q) ||
        (n.verseText || '').toLowerCase().includes(q)
      );
    });

    subEl.innerHTML = `
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;">
          <h3 class="card-title">📝 Mis Notas Versículo por Versículo (${filtered.length})</h3>
          <input type="search" id="bib-notes-q" class="input" style="width:100%; max-width:240px;" placeholder="Buscar en mis notas..." value="${app.escapeHtml(notesSearch)}" />
        </div>

        ${filtered.length === 0 ? '<p class="muted">No hay notas que coincidan todavía. Toca cualquier versículo al leer la Biblia para escribir una nota.</p>' : filtered.map(([key, n]) => `
          <div class="bible-note-card">
            <div class="bib-jump-ref" data-b="${n.bookId}" data-c="${n.chapter}" style="flex:1; cursor:pointer;">
              <span class="bible-ref-accent">🌸 ${app.escapeHtml(n.bookName)} ${n.chapter}:${n.verse}</span>
              <p class="muted" style="font-family:var(--font-serif); font-style:italic; margin:4px 0;">“${app.escapeHtml(n.verseText || '')}”</p>
              <div class="bible-note-box">
                ${app.escapeHtml(n.text)}
              </div>
            </div>
            <button class="btn-danger-sm bib-del-note" data-key="${key}" style="align-self:flex-start;">✕</button>
          </div>
        `).join('')}
      </div>
    `;

    subEl.querySelector('#bib-notes-q').addEventListener('input', (e) => {
      notesSearch = e.target.value;
      renderNotesSearch(subEl, rootContainer, app);
      const inp = subEl.querySelector('#bib-notes-q');
      inp.focus();
      inp.setSelectionRange(notesSearch.length, notesSearch.length);
    });

    subEl.querySelectorAll('.bib-del-note').forEach(btn => {
      btn.addEventListener('click', () => {
        delete app.state.bible.notes[btn.dataset.key];
        app.persist();
        renderNotesSearch(subEl, rootContainer, app);
      });
    });

    attachJumpHandlers(subEl, rootContainer, app);
  }

  function attachJumpHandlers(scope, rootContainer, app) {
    scope.querySelectorAll('.bib-jump-ref').forEach(el => {
      el.addEventListener('click', () => {
        app.state.bible.lastBook = Number(el.dataset.b);
        app.state.bible.lastChapter = Number(el.dataset.c);
        subTab = 'read';
        app.persist();
        render(rootContainer, app);
      });
    });
  }

  return { render };
})();
